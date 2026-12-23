import React, { useEffect, useRef, useState } from 'react';
import { evaluatePendulum } from '@calculus-studio/math-engine';
import {
  drawCurve,
  drawPlotFrame,
  drawTimeMarker,
  mapX,
  mapY,
  roundRect,
  setupHiDPICanvas,
  type PlotRect,
} from './canvasUtils';
import { getPalette, type VisualizerProps } from './types';

export const PendulumVisualizer: React.FC<VisualizerProps> = ({
  t,
  params,
  toggles,
  theme,
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });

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
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDPICanvas(canvas, size.w, size.h);
    if (!ctx) return;

    const palette = getPalette(theme);
    const pp = {
      amplitude: params.amplitude ?? 2.0,
      omega: params.omega ?? 2.0,
      phase: params.phase ?? 0,
      damping: params.damping ?? 0.06,
    };
    const showPhase = toggles.showPhaseSpace ?? true;
    const showDerivs = toggles.showDerivOverlays ?? true;
    const showEnergy = toggles.showEnergyBar ?? true;

    const cur = evaluatePendulum(t, pp);
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, size.w, size.h);

    const pad = 16;
    const topH = size.h * 0.48 - pad;
    const gap = 12;

    // --- Top Left: Swinging Pendulum ---
    const pendW = showPhase ? (size.w - pad * 2 - gap) * 0.5 : size.w - pad * 2;
    const pendPanel = { x: pad, y: pad, w: pendW, h: topH };
    ctx.save();
    ctx.fillStyle = palette.panelBg;
    ctx.strokeStyle = palette.border;
    roundRect(ctx, pendPanel.x, pendPanel.y, pendPanel.w, pendPanel.h, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Harmonic Pendulum', pendPanel.x + 14, pendPanel.y + 22);

    const pivotX = pendPanel.x + pendPanel.w * 0.5;
    const pivotY = pendPanel.y + 44;
    const armLen = Math.min(pendPanel.h - 90, pendPanel.w * 0.42);
    const bobX = pivotX + Math.sin(cur.theta) * armLen;
    const bobY = pivotY + Math.cos(cur.theta) * armLen;

    // Arc guide
    ctx.strokeStyle = palette.gridMajor;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, armLen, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pivot bar
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX - 42, pivotY);
    ctx.lineTo(pivotX + 42, pivotY);
    ctx.stroke();

    // Rod
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Velocity tangent indicator on bob
    const vVec = cur.v * 6;
    const tx = Math.cos(cur.theta) * vVec;
    const ty = -Math.sin(cur.theta) * vVec;
    if (Math.abs(vVec) > 3) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bobX, bobY);
      ctx.lineTo(bobX + tx, bobY + ty);
      ctx.stroke();
    }

    // Glowing bob
    ctx.fillStyle = '#a855f7';
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(bobX, bobY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Energy bars
    if (showEnergy) {
      const eTotal = Math.max(0.1, 0.5 * pp.omega * pp.omega * pp.amplitude * pp.amplitude);
      const keRatio = Math.min(1, cur.energy.kinetic / eTotal);
      const peRatio = Math.min(1, cur.energy.potential / eTotal);
      const barY = pendPanel.y + pendPanel.h - 28;
      const barW = Math.min(115, pendPanel.w * 0.34);

      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = palette.textMuted;
      ctx.fillText('KE', pendPanel.x + 14, barY - 4);
      ctx.fillStyle = theme === 'dark' ? '#1e293b' : '#e2e8f0';
      roundRect(ctx, pendPanel.x + 34, barY - 12, barW, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#10b981';
      roundRect(ctx, pendPanel.x + 34, barY - 12, Math.max(2, barW * keRatio), 8, 4);
      ctx.fill();

      const peX = pendPanel.x + pendPanel.w - barW - 14;
      ctx.fillStyle = palette.textMuted;
      ctx.fillText('PE', peX - 20, barY - 4);
      ctx.fillStyle = theme === 'dark' ? '#1e293b' : '#e2e8f0';
      roundRect(ctx, peX, barY - 12, barW, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      roundRect(ctx, peX, barY - 12, Math.max(2, barW * peRatio), 8, 4);
      ctx.fill();
    }
    ctx.restore();

    // --- Top Right: Phase Space (x, v) ---
    if (showPhase) {
      const psX = pendPanel.x + pendW + gap;
      const psW = size.w - psX - pad;
      const vBound = Math.max(2, pp.amplitude * pp.omega * 1.2);
      const xBound = Math.max(1, pp.amplitude * 1.25);
      const psRect: PlotRect = {
        x: psX,
        y: pad,
        w: psW,
        h: topH,
        xMin: -xBound,
        xMax: xBound,
        yMin: -vBound,
        yMax: vBound,
      };
      drawPlotFrame(ctx, psRect, palette, 'Phase Space (x, v)', 'x (m)', 'v (m/s)');

      ctx.save();
      ctx.beginPath();
      roundRect(ctx, psRect.x + 1, psRect.y + 1, psRect.w - 2, psRect.h - 2, 11);
      ctx.clip();
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const maxTrace = 14;
      for (let i = 0; i <= 260; i++) {
        const u = (i / 260) * maxTrace;
        const st = evaluatePendulum(u, pp);
        const px = mapX(st.x, psRect);
        const py = mapY(st.v, psRect);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Current point dot
      ctx.fillStyle = '#f43f5e';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(mapX(cur.x, psRect), mapY(cur.v, psRect), 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    // --- Bottom: Wave & Derivative Overlays ---
    const botY = pad + topH + gap;
    const botH = size.h - botY - pad;
    const yPeak = Math.max(
      pp.amplitude * 1.2,
      showDerivs ? pp.amplitude * pp.omega * 1.15 : 0
    );
    const waveRect: PlotRect = {
      x: pad,
      y: botY,
      w: size.w - pad * 2,
      h: botH,
      xMin: 0,
      xMax: 14,
      yMin: -yPeak,
      yMax: yPeak,
    };
    drawPlotFrame(
      ctx,
      waveRect,
      palette,
      showDerivs ? 'x(t) position  •  v(t) velocity  •  a(t) accel' : 'Displacement x(t)',
      't (s)',
      ''
    );

    drawCurve(ctx, waveRect, (u) => evaluatePendulum(u, pp).x, '#a855f7', 2.8);
    if (showDerivs) {
      drawCurve(ctx, waveRect, (u) => evaluatePendulum(u, pp).v, '#10b981', 2.0, 220, false);
      drawCurve(
        ctx,
        waveRect,
        (u) => evaluatePendulum(u, pp).a / Math.max(1, pp.omega),
        '#f59e0b',
        1.7,
        220,
        true
      );
    }
    drawTimeMarker(ctx, waveRect, t, cur.x, '#a855f7');

    // Compact legend
    ctx.save();
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a855f7';
    ctx.fillText(`x=${cur.x.toFixed(2)}`, waveRect.x + waveRect.w - 14, waveRect.y + 20);
    if (showDerivs) {
      ctx.fillStyle = '#10b981';
      ctx.fillText(`v=${cur.v.toFixed(2)}`, waveRect.x + waveRect.w - 92, waveRect.y + 20);
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(`a/ω=${(cur.a / Math.max(1, pp.omega)).toFixed(2)}`, waveRect.x + waveRect.w - 172, waveRect.y + 20);
    }
    ctx.restore();
  }, [t, params, toggles, theme, size]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
