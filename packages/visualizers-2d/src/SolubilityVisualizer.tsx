import React, { useEffect, useMemo, useRef, useState } from 'react';
import { evaluateSolubility } from '@calculus-studio/math-engine';
import {
  drawCurve,
  drawPlotFrame,
  drawTimeMarker,
  mapY,
  roundRect,
  setupHiDPICanvas,
  type PlotRect,
} from './canvasUtils';
import { getPalette, type VisualizerProps } from './types';

interface SoluteParticle {
  seedX: number;
  seedY: number;
  speedX: number;
  speedY: number;
  phase: number;
  radius: number;
}

export const SolubilityVisualizer: React.FC<VisualizerProps> = ({
  t,
  params,
  toggles,
  theme,
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });
  const clockRef = useRef(0);

  const particles = useMemo<SoluteParticle[]>(() => {
    const arr: SoluteParticle[] = [];
    for (let i = 0; i < 95; i++) {
      // Deterministic pseudo-random distribution so particles never flicker
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const frac = (v: number) => v - Math.floor(v);
      arr.push({
        seedX: frac(s1),
        seedY: frac(s2),
        speedX: 0.4 + frac(s3) * 0.9,
        speedY: 0.35 + frac(s1 + s2) * 0.85,
        phase: frac(s2 + s3) * Math.PI * 2,
        radius: 2.3 + frac(s3) * 2.2,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
  }, [onCanvasReady]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      if (r.width > 10 && r.height > 10) setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let rafId = 0;
    const render = () => {
      clockRef.current += 0.025;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDPICanvas(canvas, size.w, size.h);
        if (ctx) {
          const palette = getPalette(theme);
          const sp = {
            c0: params.c0 ?? 0,
            cSat: params.cSat ?? 100,
            k: params.k ?? 0.22,
          };
          const showRate = toggles.showRate ?? true;
          const showCrystals = toggles.showCrystals ?? true;
          const showSatLine = toggles.showSaturationLine ?? true;

          const cur = evaluateSolubility(t, sp);
          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, size.w, size.h);

          const pad = 16;
          const leftW = Math.min(310, size.w * 0.38);
          const beakerPanel = { x: pad, y: pad, w: leftW, h: size.h - pad * 2 };

          // --- Left Stage: Animated Chemistry Beaker ---
          ctx.save();
          ctx.fillStyle = palette.panelBg;
          ctx.strokeStyle = palette.border;
          roundRect(ctx, beakerPanel.x, beakerPanel.y, beakerPanel.w, beakerPanel.h, 14);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = palette.text;
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('Dissolution Beaker', beakerPanel.x + 14, beakerPanel.y + 22);
          ctx.fillStyle = palette.textMuted;
          ctx.font = '11px ui-monospace, monospace';
          ctx.fillText(
            `C = ${cur.C.toFixed(1)} / ${sp.cSat} g/L (${(cur.saturationRatio * 100).toFixed(0)}%)`,
            beakerPanel.x + 14,
            beakerPanel.y + 42
          );

          const bw = Math.min(188, beakerPanel.w - 48);
          const bh = Math.min(250, beakerPanel.h - 140);
          const bx = beakerPanel.x + (beakerPanel.w - bw) / 2;
          const by = beakerPanel.y + 78;

          // Liquid background grows slightly richer with concentration
          const waterTop = by + bh * 0.16;
          const waterH = bh * 0.84;
          const waterGrad = ctx.createLinearGradient(bx, waterTop, bx, by + bh);
          waterGrad.addColorStop(0, `rgba(6, 182, 212, ${0.18 + cur.saturationRatio * 0.25})`);
          waterGrad.addColorStop(1, `rgba(14, 116, 144, ${0.32 + cur.saturationRatio * 0.35})`);
          ctx.fillStyle = waterGrad;
          roundRect(ctx, bx + 2, waterTop, bw - 4, waterH - 2, 12);
          ctx.fill();

          // Diffusing dissolved solute particles
          const dissolvedCount = Math.round(cur.saturationRatio * particles.length);
          const clk = clockRef.current;
          for (let i = 0; i < dissolvedCount; i++) {
            const p = particles[i];
            const px =
              bx +
              12 +
              ((Math.sin(clk * p.speedX + p.phase) * 0.5 + 0.5) * 0.85 + p.seedX * 0.15) *
                (bw - 24);
            const py =
              waterTop +
              12 +
              ((Math.cos(clk * p.speedY + p.phase * 1.3) * 0.5 + 0.5) * 0.85 + p.seedY * 0.15) *
                (waterH - 34);
            ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#67e8f9';
            ctx.globalAlpha = 0.82;
            ctx.beginPath();
            ctx.arc(px, py, p.radius, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Undissolved sugar crystal bed shrinking with exp(-kt)
          if (showCrystals && cur.undissolvedFraction > 0.02) {
            const crystalCount = Math.ceil(cur.undissolvedFraction * 28);
            const pileBaseY = by + bh - 10;
            for (let i = 0; i < crystalCount; i++) {
              const fracX = (i % 10) / 9;
              const row = Math.floor(i / 10);
              const cx = bx + 20 + fracX * (bw - 40) + Math.sin(i * 3) * 5;
              const cy = pileBaseY - row * 10 - (1 - Math.abs(fracX - 0.5) * 2) * 8 * cur.undissolvedFraction;
              const sz = 6 + (i % 3) * 2.5;
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate((i % 5) * 0.25);
              ctx.fillStyle = theme === 'dark' ? '#e2e8f0' : '#f8fafc';
              ctx.strokeStyle = '#94a3b8';
              ctx.lineWidth = 1;
              ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
              ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
              ctx.restore();
            }
          }

          // Glass beaker outline
          ctx.strokeStyle = theme === 'dark' ? 'rgba(226,232,240,0.55)' : 'rgba(51,65,85,0.55)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(bx - 6, by);
          ctx.lineTo(bx, by + 10);
          ctx.lineTo(bx, by + bh - 12);
          ctx.quadraticCurveTo(bx, by + bh, bx + 12, by + bh);
          ctx.lineTo(bx + bw - 12, by + bh);
          ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw, by + bh - 12);
          ctx.lineTo(bx + bw, by + 10);
          ctx.lineTo(bx + bw + 6, by);
          ctx.stroke();

          // Progress bar inside panel footer
          ctx.fillStyle = palette.textMuted;
          ctx.font = '11px ui-monospace, monospace';
          ctx.fillText(
            `dC/dt = ${cur.dCdt.toFixed(2)} g/(L·s)`,
            beakerPanel.x + 14,
            beakerPanel.y + beakerPanel.h - 38
          );
          ctx.fillText(
            `Time const τ = ${(1 / sp.k).toFixed(2)} s (63% full)`,
            beakerPanel.x + 14,
            beakerPanel.y + beakerPanel.h - 20
          );
          ctx.restore();

          // --- Right Stage: C(t) and dC/dt Curves ---
          const rightX = beakerPanel.x + beakerPanel.w + 14;
          const rightW = size.w - rightX - pad;
          const gap = 12;
          const cRectH = showRate ? (size.h - pad * 2 - gap) * 0.62 : size.h - pad * 2;

          const cRect: PlotRect = {
            x: rightX,
            y: pad,
            w: rightW,
            h: cRectH,
            xMin: 0,
            xMax: 25,
            yMin: 0,
            yMax: sp.cSat * 1.18,
          };
          drawPlotFrame(ctx, cRect, palette, 'Concentration C(t)', 't (s)', 'g/L');

          if (showSatLine) {
            ctx.save();
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 5]);
            const sy = mapY(sp.cSat, cRect);
            ctx.beginPath();
            ctx.moveTo(cRect.x, sy);
            ctx.lineTo(cRect.x + cRect.w, sy);
            ctx.stroke();
            ctx.fillStyle = '#10b981';
            ctx.font = '600 10px ui-monospace, monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`C_sat = ${sp.cSat} g/L`, cRect.x + cRect.w - 10, sy - 6);
            ctx.restore();
          }

          drawCurve(ctx, cRect, (u) => evaluateSolubility(u, sp).C, '#06b6d4', 2.8);
          drawTimeMarker(ctx, cRect, t, cur.C, '#06b6d4');

          if (showRate) {
            const rTop = pad + cRectH + gap;
            const rH = size.h - pad - rTop;
            const maxR = Math.max(5, evaluateSolubility(0, sp).dCdt * 1.15);
            const rRect: PlotRect = {
              x: rightX,
              y: rTop,
              w: rightW,
              h: rH,
              xMin: 0,
              xMax: 25,
              yMin: 0,
              yMax: maxR,
            };
            drawPlotFrame(ctx, rRect, palette, 'Dissolution Rate dC/dt', 't (s)', 'g/(L·s)');
            drawCurve(ctx, rRect, (u) => evaluateSolubility(u, sp).dCdt, '#3b82f6', 2.4);
            drawTimeMarker(ctx, rRect, t, cur.dCdt, '#3b82f6');
          }
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [t, params, toggles, theme, size, particles]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
