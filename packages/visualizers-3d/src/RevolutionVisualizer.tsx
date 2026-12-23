import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  compileFunction1D,
  computeRevolutionMetrics,
} from '@calculus-studio/math-engine';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Visualizer3DProps } from './types';

function CameraController({ resetKey }: { resetKey?: number }) {
  const ref = useRef<OrbitControlsImpl | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.object.position.set(5.5, 3.8, 6.2);
    ref.current.target.set(0, 0, 0);
    ref.current.update();
  }, [resetKey]);
  return <OrbitControls ref={ref} makeDefault enableDamping dampingFactor={0.08} />;
}

interface SolidProps {
  formula: string;
  a: number;
  b: number;
  nSlices: number;
  axis: 'x' | 'y';
  sweep: number; // 0..1
  showSmooth: boolean;
  showSlices: boolean;
  showProfile: boolean;
  wireframe: boolean;
}

const RevolutionScene: React.FC<SolidProps> = ({
  formula,
  a,
  b,
  nSlices,
  axis,
  sweep,
  showSmooth,
  showSlices,
  showProfile,
  wireframe,
}) => {
  const compiled = useMemo(() => compileFunction1D(formula, 'x'), [formula]);
  const safeA = Math.min(a, b - 0.1);
  const safeB = Math.max(b, safeA + 0.1);
  const angle = Math.max(0.05, Math.min(1, sweep)) * Math.PI * 2;
  const centerOffset = (safeA + safeB) / 2;

  // Build smooth revolved BufferGeometry
  const smoothGeom = useMemo(() => {
    if (!compiled.fn) return null;
    const f = compiled.fn.evaluate;
    const segU = 56;
    const segV = Math.max(8, Math.round(48 * Math.max(0.15, sweep)));
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const cLow = new THREE.Color('#8b5cf6');
    const cHigh = new THREE.Color('#ec4899');
    const tmpColor = new THREE.Color();

    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const x = safeA + u * (safeB - safeA);
      const rawY = f(x);
      const y = Number.isFinite(rawY) ? Math.max(-4, Math.min(4, rawY)) : 0;

      for (let j = 0; j <= segV; j++) {
        const theta = (j / segV) * angle;
        if (axis === 'x') {
          const r = Math.abs(y);
          positions.push(
            x - centerOffset,
            r * Math.cos(theta),
            r * Math.sin(theta)
          );
          tmpColor.copy(cLow).lerp(cHigh, Math.min(1, r / 2.2));
        } else {
          const r = Math.abs(x);
          positions.push(
            r * Math.cos(theta),
            y - 1.0,
            r * Math.sin(theta)
          );
          tmpColor.copy(cLow).lerp(cHigh, u);
        }
        colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      }
    }

    const row = segV + 1;
    for (let i = 0; i < segU; i++) {
      for (let j = 0; j < segV; j++) {
        const aIdx = i * row + j;
        const bIdx = (i + 1) * row + j;
        const cIdx = (i + 1) * row + (j + 1);
        const dIdx = i * row + (j + 1);
        indices.push(aIdx, bIdx, dIdx);
        indices.push(bIdx, cIdx, dIdx);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }, [compiled, safeA, safeB, axis, angle, sweep, centerOffset]);

  useEffect(() => {
    return () => {
      smoothGeom?.dispose();
    };
  }, [smoothGeom]);

  // Discrete disk / cylindrical shell slices
  const slices = useMemo(() => {
    if (!compiled.fn || !showSlices) return [];
    const f = compiled.fn.evaluate;
    const count = Math.max(1, Math.min(48, Math.round(nSlices)));
    const dx = (safeB - safeA) / count;
    const arr: { key: number; x: number; r: number; h: number; dx: number }[] = [];
    for (let i = 0; i < count; i++) {
      const xm = safeA + (i + 0.5) * dx;
      const ym = f(xm);
      if (!Number.isFinite(ym)) continue;
      arr.push({
        key: i,
        x: xm,
        r: Math.max(0.03, Math.min(4, Math.abs(axis === 'x' ? ym : xm))),
        h: Math.max(0.03, Math.min(4, Math.abs(ym))),
        dx,
      });
    }
    return arr;
  }, [compiled, safeA, safeB, nSlices, axis, showSlices]);

  // Profile generator curve line
  const profilePoints = useMemo<[number, number, number][]>(() => {
    if (!compiled.fn) return [];
    const f = compiled.fn.evaluate;
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 80; i++) {
      const x = safeA + (i / 80) * (safeB - safeA);
      const rawY = f(x);
      if (!Number.isFinite(rawY)) continue;
      const y = Math.max(-4, Math.min(4, rawY));
      if (axis === 'x') pts.push([x - centerOffset, y, 0]);
      else pts.push([x, y - 1.0, 0]);
    }
    return pts;
  }, [compiled, safeA, safeB, axis, centerOffset]);

  return (
    <group>
      {/* Rotation axis line */}
      {axis === 'x' ? (
        <Line points={[[-3.5, 0, 0], [3.5, 0, 0]]} color="#f59e0b" lineWidth={2} />
      ) : (
        <Line points={[[0, -2.5, 0], [0, 3.2, 0]]} color="#f59e0b" lineWidth={2} />
      )}

      {/* Smooth revolved solid mesh */}
      {showSmooth && smoothGeom && (
        <mesh geometry={smoothGeom}>
          <meshStandardMaterial
            vertexColors
            side={THREE.DoubleSide}
            transparent
            opacity={showSlices ? 0.52 : 0.88}
            roughness={0.28}
            metalness={0.2}
            wireframe={wireframe}
          />
        </mesh>
      )}

      {/* Discrete Disk / Shell slices */}
      {showSlices &&
        slices.map((sl) => {
          if (axis === 'x') {
            return (
              <mesh
                key={sl.key}
                position={[sl.x - centerOffset, 0, 0]}
                rotation={[0, 0, Math.PI / 2]}
              >
                <cylinderGeometry
                  args={[sl.r, sl.r, sl.dx * 0.9, 32, 1, false, 0, angle]}
                />
                <meshStandardMaterial
                  color="#38bdf8"
                  transparent
                  opacity={0.42}
                  roughness={0.35}
                  side={THREE.DoubleSide}
                />
              </mesh>
            );
          }
          // Y-Axis cylindrical shell
          return (
            <mesh key={sl.key} position={[0, sl.h / 2 - 1.0, 0]}>
              <cylinderGeometry
                args={[sl.r, sl.r, sl.h, 36, 1, true, 0, angle]}
              />
              <meshStandardMaterial
                color="#2dd4bf"
                transparent
                opacity={0.45}
                roughness={0.35}
                side={THREE.DoubleSide}
              />
            </mesh>
          );
        })}

      {/* Highlighted generator curve */}
      {showProfile && profilePoints.length > 1 && (
        <Line points={profilePoints} color="#fef08a" lineWidth={3.2} />
      )}

      {/* Axis label badge */}
      <Html position={axis === 'x' ? [3.7, 0.25, 0] : [0, 3.4, 0]} center>
        <div className="rounded bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300 shadow">
          {axis === 'x' ? 'X-Axis' : 'Y-Axis'}
        </div>
      </Html>
    </group>
  );
};

export const RevolutionVisualizer: React.FC<Visualizer3DProps> = ({
  t,
  params,
  toggles,
  options,
  textParams,
  theme,
  cameraResetKey,
  onCanvasReady,
}) => {
  const formula = textParams.formula || '1.1 + 0.45*sin(1.8*x)';
  const a = params.a ?? 0.2;
  const b = params.b ?? 3.6;
  const nSlices = Math.round(params.nSlices ?? 12);
  const axis = (options.axis as 'x' | 'y') || 'x';

  const metrics = useMemo(
    () => computeRevolutionMetrics(formula, a, b, nSlices, axis),
    [formula, a, b, nSlices, axis]
  );

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        shadows
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ position: [5.5, 3.8, 6.2], fov: 42 }}
        onCreated={({ gl }) => onCanvasReady?.(gl.domElement)}
        style={{ background: theme === 'dark' ? '#090d16' : '#f1f5f9' }}
      >
        <ambientLight intensity={0.65} />
        <directionalLight position={[6, 8, 5]} intensity={1.1} />
        <directionalLight position={[-5, -4, -5]} intensity={0.4} color="#a78bfa" />
        <Grid
          position={[0, -2.5, 0]}
          args={[14, 14]}
          cellSize={0.5}
          sectionSize={2}
          cellColor={theme === 'dark' ? '#1e293b' : '#cbd5e1'}
          sectionColor={theme === 'dark' ? '#334155' : '#94a3b8'}
          fadeDistance={16}
        />
        <RevolutionScene
          formula={formula}
          a={a}
          b={b}
          nSlices={nSlices}
          axis={axis}
          sweep={t}
          showSmooth={toggles.showSmoothSolid ?? true}
          showSlices={toggles.showSlices ?? true}
          showProfile={toggles.showProfile ?? true}
          wireframe={toggles.wireframe ?? false}
        />
        <CameraController resetKey={cameraResetKey} />
      </Canvas>

      {/* Live HUD overlay */}
      <div
        className={`pointer-events-none absolute left-4 top-4 rounded-xl border px-3.5 py-2.5 text-xs backdrop-blur-md ${
          theme === 'dark'
            ? 'border-slate-700/70 bg-slate-900/75 text-slate-100'
            : 'border-slate-300 bg-white/85 text-slate-900'
        }`}
      >
        <div className="font-semibold text-pink-400">
          {axis === 'x' ? 'Disk Method (X-Axis)' : 'Shell Method (Y-Axis)'} • n = {nSlices}
        </div>
        {metrics ? (
          <div className="mt-1 space-y-0.5 font-mono text-[11px]">
            <div>Exact V = {metrics.volumeExact.toFixed(3)} units³</div>
            <div>Approx  = {metrics.volumeApprox.toFixed(3)} units³</div>
            <div className={metrics.relativeErrorPercent < 1 ? 'text-emerald-400' : 'text-amber-400'}>
              Error   = {metrics.relativeErrorPercent.toFixed(2)}%
            </div>
            <div>Area S  = {metrics.surfaceAreaApprox.toFixed(2)} units²</div>
          </div>
        ) : (
          <div className="mt-1 text-rose-400">Invalid curve formula</div>
        )}
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 text-[10px] text-slate-400">
        Drag to orbit • Scroll to zoom • Right-drag to pan • Scrub t to revolve 0°–360°
      </div>
    </div>
  );
};
