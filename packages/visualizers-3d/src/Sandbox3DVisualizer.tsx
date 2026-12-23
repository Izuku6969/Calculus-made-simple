import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { compileFunction2D } from '@calculus-studio/math-engine';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

export interface Sandbox3DProps {
  expression: string;
  wireframe: boolean;
  showContours: boolean;
  range?: number;
  theme: 'dark' | 'light';
  cameraResetKey?: number;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

function SandboxCamera({ resetKey }: { resetKey?: number }) {
  const ref = useRef<OrbitControlsImpl | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.object.position.set(6.5, 5.2, 6.5);
    ref.current.target.set(0, 0, 0);
    ref.current.update();
  }, [resetKey]);
  return <OrbitControls ref={ref} makeDefault enableDamping dampingFactor={0.08} />;
}

const SurfaceMesh: React.FC<{ expression: string; wireframe: boolean; range: number; showContours: boolean }> = ({
  expression,
  wireframe,
  range,
  showContours,
}) => {
  const compiled = useMemo(() => compileFunction2D(expression), [expression]);

  const { geometry, zMin, zMax } = useMemo(() => {
    const seg = 52;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const rawVals: number[] = [];
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (let i = 0; i <= seg; i++) {
      for (let j = 0; j <= seg; j++) {
        const x = -range + (i / seg) * range * 2;
        const y = -range + (j / seg) * range * 2;
        const raw = compiled.fn ? compiled.fn.evaluate(x, y) : 0;
        const z = Number.isFinite(raw) ? Math.max(-5, Math.min(5, raw)) : 0;
        rawVals.push(z);
        minZ = Math.min(minZ, z);
        maxZ = Math.max(maxZ, z);
      }
    }

    const span = Math.max(0.5, maxZ - minZ);
    const c1 = new THREE.Color('#2563eb');
    const c2 = new THREE.Color('#10b981');
    const c3 = new THREE.Color('#f59e0b');
    const tmp = new THREE.Color();

    for (let i = 0; i <= seg; i++) {
      for (let j = 0; j <= seg; j++) {
        const x = -range + (i / seg) * range * 2;
        const y = -range + (j / seg) * range * 2;
        const z = rawVals[i * (seg + 1) + j];
        const norm = (z - minZ) / span;
        if (norm < 0.5) tmp.lerpColors(c1, c2, norm * 2);
        else tmp.lerpColors(c2, c3, (norm - 0.5) * 2);
        positions.push(x, z * 0.75, y);
        colors.push(tmp.r, tmp.g, tmp.b);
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
  }, [compiled, range]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  const contourTex = useMemo(() => {
    if (!compiled.fn || !showContours) return null;
    const size = 200;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(size, size);
    const span = Math.max(0.5, zMax - zMin);
    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const x = -range + (px / size) * range * 2;
        const y = -range + (py / size) * range * 2;
        const z = compiled.fn.evaluate(x, y);
        const norm = (Math.max(zMin, Math.min(zMax, z)) - zMin) / span;
        const band = (norm * 10) % 1;
        const line = band < 0.09 || band > 0.91;
        const idx = (py * size + px) * 4;
        img.data[idx] = line ? 56 : 15;
        img.data[idx + 1] = line ? 189 : 23;
        img.data[idx + 2] = line ? 248 : 42;
        img.data[idx + 3] = line ? 210 : 90;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }, [compiled, showContours, range, zMin, zMax]);

  useEffect(() => {
    return () => contourTex?.dispose();
  }, [contourTex]);

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          vertexColors
          side={THREE.DoubleSide}
          roughness={0.42}
          metalness={0.12}
          wireframe={wireframe}
        />
      </mesh>
      {showContours && contourTex && (
        <mesh position={[0, -2.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[range * 2, range * 2]} />
          <meshBasicMaterial map={contourTex} transparent side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};

export const Sandbox3DVisualizer: React.FC<Sandbox3DProps> = ({
  expression,
  wireframe,
  showContours,
  range = 3.6,
  theme,
  cameraResetKey,
  onCanvasReady,
}) => {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ position: [6.5, 5.2, 6.5], fov: 42 }}
        onCreated={({ gl }) => onCanvasReady?.(gl.domElement)}
        style={{ background: theme === 'dark' ? '#090d16' : '#f1f5f9' }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[6, 9, 5]} intensity={1.15} />
        <directionalLight position={[-5, 3, -5]} intensity={0.4} color="#818cf8" />
        <Grid
          position={[0, -2.55, 0]}
          args={[12, 12]}
          cellSize={1}
          sectionSize={2}
          cellColor={theme === 'dark' ? '#1e293b' : '#cbd5e1'}
          sectionColor={theme === 'dark' ? '#334155' : '#94a3b8'}
        />
        <SurfaceMesh
          expression={expression}
          wireframe={wireframe}
          range={range}
          showContours={showContours}
        />
        <SandboxCamera resetKey={cameraResetKey} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-4 left-4 text-[10px] text-slate-400">
        Drag to orbit • Scroll to zoom • Right-drag to pan
      </div>
    </div>
  );
};
