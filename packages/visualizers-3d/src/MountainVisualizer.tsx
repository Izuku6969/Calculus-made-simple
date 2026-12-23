import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line, Grid } from '@react-three/drei';
import * as THREE from 'three';
import {
  compileFunction2D,
  computeGradientDescentPath,
} from '@calculus-studio/math-engine';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Visualizer3DProps } from './types';

function CameraRig({ resetKey }: { resetKey?: number }) {
  const ref = useRef<OrbitControlsImpl | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.object.position.set(6.8, 5.8, 7.2);
    ref.current.target.set(0, 0.2, 0);
    ref.current.update();
  }, [resetKey]);
  return <OrbitControls ref={ref} makeDefault enableDamping dampingFactor={0.08} />;
}

function heightColor(t: number): THREE.Color {
  const c = new THREE.Color();
  const h = Math.max(0, Math.min(1, t));
  // Terrain palette: deep indigo -> teal -> emerald -> amber -> warm coral peak
  if (h < 0.35) {
    c.lerpColors(new THREE.Color('#1e3a8a'), new THREE.Color('#0891b2'), h / 0.35);
  } else if (h < 0.65) {
    c.lerpColors(new THREE.Color('#0891b2'), new THREE.Color('#10b981'), (h - 0.35) / 0.3);
  } else {
    c.lerpColors(new THREE.Color('#10b981'), new THREE.Color('#f59e0b'), (h - 0.65) / 0.35);
  }
  return c;
}

interface MountainSceneProps {
  formula: string;
  startX: number;
  startY: number;
  learningRate: number;
  stepT: number;
  showContours: boolean;
  showGradientArrow: boolean;
  showSliceX: boolean;
  showSliceY: boolean;
  theme: 'dark' | 'light';
}

const MountainScene: React.FC<MountainSceneProps> = ({
  formula,
  startX,
  startY,
  learningRate,
  stepT,
  showContours,
  showGradientArrow,
  showSliceX,
  showSliceY,
  theme,
}) => {
  const range = 3.8;
  const compiled = useMemo(() => compileFunction2D(formula), [formula]);

  const { geometry, zMin, zMax } = useMemo(() => {
    const seg = 56;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    let minZ = Infinity;
    let maxZ = -Infinity;
    const gridZ: number[] = [];

    for (let i = 0; i <= seg; i++) {
      for (let j = 0; j <= seg; j++) {
        const x = -range + (i / seg) * range * 2;
        const y = -range + (j / seg) * range * 2;
        const raw = compiled.fn ? compiled.fn.evaluate(x, y) : 0;
        const z = Number.isFinite(raw) ? Math.max(-3.5, Math.min(4.5, raw)) : 0;
        gridZ.push(z);
        minZ = Math.min(minZ, z);
        maxZ = Math.max(maxZ, z);
      }
    }

    const spanZ = Math.max(0.5, maxZ - minZ);
    for (let i = 0; i <= seg; i++) {
      for (let j = 0; j <= seg; j++) {
        const x = -range + (i / seg) * range * 2;
        const y = -range + (j / seg) * range * 2;
        const z = gridZ[i * (seg + 1) + j];
        // Map math (x, y, z) -> Three.js (x, z_up, y)
        positions.push(x, z * 0.85, y);
        const c = heightColor((z - minZ) / spanZ);
        colors.push(c.r, c.g, c.b);
      }
    }

    const row = seg + 1;
    for (let i = 0; i < seg; i++) {
      for (let j = 0; j < seg; j++) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + (j + 1);
        const d = i * row + (j + 1);
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return { geometry: g, zMin: minZ, zMax: maxZ };
  }, [compiled]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  const path = useMemo(() => {
    if (!compiled.fn) return [];
    return computeGradientDescentPath(compiled.fn, startX, startY, learningRate, 30, range - 0.1);
  }, [compiled, startX, startY, learningRate]);

  const activeIdx = Math.min(path.length - 1, Math.max(0, Math.round(stepT)));
  const current = path[activeIdx] ?? { x: startX, y: startY, z: 0, dx: 0, dy: 0, gradMag: 0, step: 0 };

  const pathPoints = useMemo<[number, number, number][]>(() => {
    return path.slice(0, Math.max(2, activeIdx + 1)).map((p) => [p.x, p.z * 0.85 + 0.09, p.y]);
  }, [path, activeIdx]);

  // Contour floor rings texture generated via canvas
  const contourTex = useMemo(() => {
    if (!compiled.fn || !showContours) return null;
    const size = 256;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(size, size);
    const span = Math.max(0.5, zMax - zMin);
    const levels = 12;

    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const x = -range + (px / size) * range * 2;
        const y = -range + (py / size) * range * 2;
        const z = compiled.fn.evaluate(x, y);
        const norm = (Math.max(zMin, Math.min(zMax, z)) - zMin) / span;
        const band = (norm * levels) % 1;
        const isLine = band < 0.08 || band > 0.92;
        const idx = (py * size + px) * 4;
        const c = heightColor(norm);
        img.data[idx] = Math.round(c.r * 255 * (isLine ? 1.35 : 0.42));
        img.data[idx + 1] = Math.round(c.g * 255 * (isLine ? 1.35 : 0.42));
        img.data[idx + 2] = Math.round(c.b * 255 * (isLine ? 1.35 : 0.42));
        img.data[idx + 3] = isLine ? 245 : 175;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }, [compiled, showContours, zMin, zMax]);

  useEffect(() => {
    return () => contourTex?.dispose();
  }, [contourTex]);

  // Partial derivative slice lines
  const sliceXCurve = useMemo<[number, number, number][]>(() => {
    if (!compiled.fn || !showSliceX) return [];
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 60; i++) {
      const x = -range + (i / 60) * range * 2;
      const z = compiled.fn.evaluate(x, current.y);
      if (Number.isFinite(z)) pts.push([x, Math.max(-3.5, Math.min(4.5, z)) * 0.85 + 0.04, current.y]);
    }
    return pts;
  }, [compiled, showSliceX, current.y]);

  const sliceYCurve = useMemo<[number, number, number][]>(() => {
    if (!compiled.fn || !showSliceY) return [];
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 60; i++) {
      const y = -range + (i / 60) * range * 2;
      const z = compiled.fn.evaluate(current.x, y);
      if (Number.isFinite(z)) pts.push([current.x, Math.max(-3.5, Math.min(4.5, z)) * 0.85 + 0.04, y]);
    }
    return pts;
  }, [compiled, showSliceY, current.x]);

  // Gradient arrows (uphill orange, downhill cyan)
  const gLen = Math.min(1.6, Math.max(0.3, current.gradMag * 0.65));
  const gx = current.gradMag > 1e-4 ? (current.dx / current.gradMag) * gLen : 0;
  const gy = current.gradMag > 1e-4 ? (current.dy / current.gradMag) * gLen : 0;
  const hikerPos: [number, number, number] = [current.x, current.z * 0.85 + 0.14, current.y];

  return (
    <group>
      {/* Terrain mesh */}
      <mesh geometry={geometry}>
        <meshStandardMaterial
          vertexColors
          side={THREE.DoubleSide}
          roughness={0.55}
          metalness={0.08}
          transparent
          opacity={showSliceX || showSliceY ? 0.78 : 0.96}
        />
      </mesh>

      {/* Contour floor projection */}
      {showContours && contourTex && (
        <mesh position={[0, -2.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[range * 2, range * 2]} />
          <meshBasicMaterial map={contourTex} transparent opacity={0.9} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Descent trail */}
      {pathPoints.length >= 2 && (
        <Line points={pathPoints} color="#22d3ee" lineWidth={3.2} />
      )}

      {/* Hiker / rolling ball */}
      <mesh position={hikerPos}>
        <sphereGeometry args={[0.18, 24, 24]} />
        <meshStandardMaterial
          color="#f43f5e"
          emissive="#f43f5e"
          emissiveIntensity={0.65}
          roughness={0.2}
        />
      </mesh>

      {/* Drop line from hiker to contour floor */}
      {showContours && (
        <Line
          points={[hikerPos, [current.x, -2.35, current.y]]}
          color="#f43f5e"
          lineWidth={1.2}
          dashed
          dashSize={0.18}
          gapSize={0.12}
        />
      )}

      {/* Gradient arrows */}
      {showGradientArrow && current.gradMag > 1e-4 && (
        <>
          {/* Steepest Ascent (+∇f) */}
          <Line
            points={[hikerPos, [hikerPos[0] + gx, hikerPos[1] + 0.15, hikerPos[2] + gy]]}
            color="#f59e0b"
            lineWidth={3.5}
          />
          {/* Steepest Descent (−∇f) */}
          <Line
            points={[hikerPos, [hikerPos[0] - gx, hikerPos[1] - 0.1, hikerPos[2] - gy]]}
            color="#22d3ee"
            lineWidth={3.5}
          />
        </>
      )}

      {/* Vertical Partial Slice Plane ∂z/∂x (fixed y) */}
      {showSliceX && (
        <group>
          <mesh position={[0, 0.2, current.y]}>
            <planeGeometry args={[range * 2, 5.2]} />
            <meshBasicMaterial
              color="#3b82f6"
              transparent
              opacity={0.16}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {sliceXCurve.length > 1 && (
            <Line points={sliceXCurve} color="#60a5fa" lineWidth={3} />
          )}
        </group>
      )}

      {/* Vertical Partial Slice Plane ∂z/∂y (fixed x) */}
      {showSliceY && (
        <group>
          <mesh position={[current.x, 0.2, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[range * 2, 5.2]} />
            <meshBasicMaterial
              color="#a855f7"
              transparent
              opacity={0.16}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {sliceYCurve.length > 1 && (
            <Line points={sliceYCurve} color="#c084fc" lineWidth={3} />
          )}
        </group>
      )}

      <Grid
        position={[0, -2.38, 0]}
        args={[12, 12]}
        cellSize={1}
        sectionSize={2}
        cellColor={theme === 'dark' ? '#1e293b' : '#cbd5e1'}
        sectionColor={theme === 'dark' ? '#334155' : '#94a3b8'}
      />
    </group>
  );
};

export const MountainVisualizer: React.FC<Visualizer3DProps> = ({
  t,
  params,
  toggles,
  textParams,
  theme,
  cameraResetKey,
  onCanvasReady,
}) => {
  const formula = textParams.formula || '0.18*(x^2 + y^2) + 0.8*sin(x)*cos(y)';
  const startX = params.startX ?? 2.2;
  const startY = params.startY ?? 1.8;
  const learningRate = params.learningRate ?? 0.12;

  const currentInfo = useMemo(() => {
    const c = compileFunction2D(formula);
    if (!c.fn) return null;
    const p = computeGradientDescentPath(c.fn, startX, startY, learningRate, 30, 3.7);
    const idx = Math.min(p.length - 1, Math.max(0, Math.round(t)));
    return { step: p[idx], totalSteps: p.length - 1 };
  }, [formula, startX, startY, learningRate, t]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ position: [6.8, 5.8, 7.2], fov: 42 }}
        onCreated={({ gl }) => onCanvasReady?.(gl.domElement)}
        style={{ background: theme === 'dark' ? '#090d16' : '#f1f5f9' }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[7, 10, 6]} intensity={1.15} />
        <directionalLight position={[-6, 4, -5]} intensity={0.45} color="#38bdf8" />
        <MountainScene
          formula={formula}
          startX={startX}
          startY={startY}
          learningRate={learningRate}
          stepT={t}
          showContours={toggles.showContours ?? true}
          showGradientArrow={toggles.showGradientArrow ?? true}
          showSliceX={toggles.showSliceX ?? false}
          showSliceY={toggles.showSliceY ?? false}
          theme={theme}
        />
        <CameraRig resetKey={cameraResetKey} />
      </Canvas>

      {/* Live Gradient Telemetry HUD */}
      <div
        className={`pointer-events-none absolute left-4 top-4 rounded-xl border px-3.5 py-2.5 text-xs backdrop-blur-md ${
          theme === 'dark'
            ? 'border-slate-700/70 bg-slate-900/75 text-slate-100'
            : 'border-slate-300 bg-white/85 text-slate-900'
        }`}
      >
        <div className="font-semibold text-amber-400">
          Gradient Descent • Step {currentInfo?.step.step ?? 0}
        </div>
        {currentInfo ? (
          <div className="mt-1 space-y-0.5 font-mono text-[11px]">
            <div>
              (x, y) = ({currentInfo.step.x.toFixed(2)}, {currentInfo.step.y.toFixed(2)})
            </div>
            <div>z = f(x, y) = {currentInfo.step.z.toFixed(3)}</div>
            <div>
              ∇f = ⟨{currentInfo.step.dx.toFixed(2)}, {currentInfo.step.dy.toFixed(2)}⟩
            </div>
            <div className={currentInfo.step.gradMag < 0.15 ? 'text-emerald-400' : 'text-cyan-400'}>
              ||∇f|| = {currentInfo.step.gradMag.toFixed(3)}
            </div>
          </div>
        ) : (
          <div className="mt-1 text-rose-400">Invalid terrain formula</div>
        )}
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 text-[10px] text-slate-400">
        Orange arrow: +∇f uphill • Cyan arrow: −∇f downhill • Drag to orbit
      </div>
    </div>
  );
};
