import React, { useEffect, useMemo, useRef, useState } from 'react';
import { evaluateLogistic } from '@calculus-studio/math-engine';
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

interface GridSlot {
  gx: number;
  gy: number;
  order: number;
}

export const PopulationVisualizer: React.FC<VisualizerProps> = ({
  t,
  params,
  toggles,
  theme,
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });

  // Pre-shuffled deterministic habitat grid (20 x 15 = 300 slots)
  const slots = useMemo<GridSlot[]>(() => {
    const arr: GridSlot[] = [];
    const cols = 16;
    const rows = 15;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const s = Math.sin((r * cols + c + 1) * 91.3458) * 47453.5453;
        arr.push({ gx: c, gy: r, order: s - Math.floor(s) });
      }
    }
    return arr.sort((a, b) => a.order - b.order);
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
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDPICanvas(canvas, size.w, size.h);
    if (!ctx) return;

    const palette = getPalette(theme);
    const lp = {
      p0: params.p0 ?? 12,
      k: params.k ?? 240,
      r: params.r ?? 0.32,
    };
    const showInflect = toggles.showInflection ?? true;
    const showRate = toggles.showRateCurve ?? true;
    const showCap = toggles.showCapacity ?? true;

    const cur = evaluateLogistic(t, lp);
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, size.w, size.h);

    const pad = 16;
    const leftW = Math.min(315, size.w * 0.39);
    const habPanel = { x: pad, y: pad, w: leftW, h: size.h - pad * 2 };

    // --- Left Stage: Habitat Population Grid ---
    ctx.save();
    ctx.fillStyle = palette.panelBg;
    ctx.strokeStyle = palette.border;
    roundRect(ctx, habPanel.x, habPanel.y, habPanel.w, habPanel.h, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Habitat Simulation', habPanel.x + 14, habPanel.y + 22);
    ctx.fillStyle = palette.textMuted;
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(
      `P = ${Math.round(cur.P)} / K=${lp.k} (${(cur.growthRatio * 100).toFixed(0)}%)`,
      habPanel.x + 14,
      habPanel.y + 42
    );

    const gridPad = 18;
    const gridW = habPanel.w - gridPad * 2;
    const gridH = habPanel.h - 135;
    const gridX = habPanel.x + gridPad;
    const gridY = habPanel.y + 62;
    const cols = 16;
    const rows = 15;
    const cellW = gridW / cols;
    const cellH = gridH / rows;
    const activeCount = Math.min(slots.length, Math.round((cur.P / lp.k) * slots.length));

    // Background grid box
    ctx.fillStyle = theme === 'dark' ? 'rgba(2, 6, 23, 0.55)' : 'rgba(226, 232, 240, 0.55)';
    roundRect(ctx, gridX - 6, gridY - 6, gridW + 12, gridH + 12, 10);
    ctx.fill();

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const cx = gridX + slot.gx * cellW + cellW / 2;
      const cy = gridY + slot.gy * cellH + cellH / 2;
      const rad = Math.min(cellW, cellH) * 0.34;
      if (i < activeCount) {
        ctx.fillStyle = cur.isPastInflection ? '#10b981' : '#34d399';
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rad * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Habitat footer metrics
    ctx.fillStyle = palette.text;
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillText(`dP/dt = ${cur.dPdt.toFixed(1)} /day`, habPanel.x + 14, habPanel.y + habPanel.h - 42);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(
      `Peak growth at t* = ${cur.inflectionTime.toFixed(1)}d (P = ${(lp.k / 2).toFixed(0)})`,
      habPanel.x + 14,
      habPanel.y + habPanel.h - 22
    );
    ctx.restore();

    // --- Right Stage: Logistic S-curve & dP/dt Bell Curve ---
    const rightX = habPanel.x + habPanel.w + 14;
    const rightW = size.w - rightX - pad;
    const gap = 12;
    const pRectH = showRate ? (size.h - pad * 2 - gap) * 0.60 : size.h - pad * 2;
    const pRect: PlotRect = {
      x: rightX,
      y: pad,
      w: rightW,
      h: pRectH,
      xMin: 0,
      xMax: 30,
      yMin: 0,
      yMax: Math.max(lp.k, lp.p0) * 1.18,
    };
    drawPlotFrame(ctx, pRect, palette, 'Population P(t) — Logistic S-Curve', 't (days)', 'ind.');

    if (showCap) {
      ctx.save();
      ctx.strokeStyle = '#64748b';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.6;
      const ky = mapY(lp.k, pRect);
      ctx.beginPath();
      ctx.moveTo(pRect.x, ky);
      ctx.lineTo(pRect.x + pRect.w, ky);
      ctx.stroke();
      ctx.fillStyle = palette.textMuted;
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`Carrying Capacity K = ${lp.k}`, pRect.x + pRect.w - 10, ky - 6);
      ctx.restore();
    }

    drawCurve(ctx, pRect, (u) => evaluateLogistic(u, lp).P, '#10b981', 3);

    if (showInflect && lp.p0 < lp.k && cur.inflectionTime > 0 && cur.inflectionTime < 30) {
      const ix = mapX(cur.inflectionTime, pRect);
      const iy = mapY(lp.k / 2, pRect);
      ctx.save();
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ix, iy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Inflection (${cur.inflectionTime.toFixed(1)}d, K/2)`, ix + 8, iy + 4);
      ctx.restore();
    }

    drawTimeMarker(ctx, pRect, t, cur.P, '#10b981');

    if (showRate) {
      const rTop = pad + pRectH + gap;
      const rH = size.h - pad - rTop;
      const maxRate = Math.max(4, (lp.r * lp.k) / 4 * 1.25);
      const rRect: PlotRect = {
        x: rightX,
        y: rTop,
        w: rightW,
        h: rH,
        xMin: 0,
        xMax: 30,
        yMin: 0,
        yMax: maxRate,
      };
      drawPlotFrame(ctx, rRect, palette, 'Growth Rate dP/dt (Epidemic Wave)', 't (days)', '/day');
      drawCurve(ctx, rRect, (u) => evaluateLogistic(u, lp).dPdt, '#f59e0b', 2.6);
      drawTimeMarker(ctx, rRect, t, cur.dPdt, '#f59e0b');
    }
  }, [t, params, toggles, theme, size, slots]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
