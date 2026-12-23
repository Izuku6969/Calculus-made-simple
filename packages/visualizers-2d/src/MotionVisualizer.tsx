import React, { useEffect, useRef, useState } from 'react';
import { evaluateMotion } from '@calculus-studio/math-engine';
import {
  drawArrow,
  drawCurve,
  drawPlotFrame,
  drawTimeMarker,
  mapX,
  mapY,
  roundRect,
  setupHiDPICanvas,
  unmapX,
  type PlotRect,
} from './canvasUtils';
import { getPalette, type VisualizerProps } from './types';

export const MotionVisualizer: React.FC<VisualizerProps> = ({
  t,
  params,
  toggles,
  theme,
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverT, setHoverT] = useState<number | null>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });

  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
  }, [onCanvasReady]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      if (r.width > 10 && r.height > 10) {
        setSize({ w: r.width, h: r.height });
      }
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
    const mp = {
      s0: params.s0 ?? 0,
      v0: params.v0 ?? 4,
      a0: params.a0 ?? 0.6,
      oscillation: params.oscillation ?? 2,
    };
    const showV = toggles.showVelocity ?? true;
    const showA = toggles.showAcceleration ?? true;
    const showSecant = toggles.showSecant ?? false;
    const showVectors = toggles.showVectors ?? true;

    const tMin = 0;
    const tMax = 12;

    // Sample ranges
    let sMin = Infinity,
      sMax = -Infinity;
    let vMin = Infinity,
      vMax = -Infinity;
    let aMin = Infinity,
      aMax = -Infinity;
    for (let i = 0; i <= 120; i++) {
      const st = evaluateMotion(tMin + (i / 120) * (tMax - tMin), mp);
      sMin = Math.min(sMin, st.s);
      sMax = Math.max(sMax, st.s);
      vMin = Math.min(vMin, st.v);
      vMax = Math.max(vMax, st.v);
      aMin = Math.min(aMin, st.a);
      aMax = Math.max(aMax, st.a);
    }
    const sPad = Math.max(4, (sMax - sMin) * 0.16);
    const vPad = Math.max(2, (vMax - vMin) * 0.2);
    const aPad = Math.max(1.5, (aMax - aMin) * 0.25);
    sMin -= sPad;
    sMax += sPad;
    vMin -= vPad;
    vMax += vPad;
    aMin -= aPad;
    aMax += aPad;

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, size.w, size.h);

    const pad = 16;
    const trackH = 104;
    const trackRect = { x: pad, y: pad, w: size.w - pad * 2, h: trackH };

    // --- 1. Animated Vehicle Road Track ---
    ctx.save();
    ctx.fillStyle = palette.panelBg;
    ctx.strokeStyle = palette.border;
    roundRect(ctx, trackRect.x, trackRect.y, trackRect.w, trackRect.h, 14);
    ctx.fill();
    ctx.stroke();

    const roadY = trackRect.y + trackRect.h * 0.62;
    const roadLeft = trackRect.x + 28;
    const roadRight = trackRect.x + trackRect.w - 28;
    ctx.strokeStyle = theme === 'dark' ? '#334155' : '#cbd5e1';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(roadLeft, roadY);
    ctx.lineTo(roadRight, roadY);
    ctx.stroke();

    ctx.strokeStyle = theme === 'dark' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(roadLeft, roadY);
    ctx.lineTo(roadRight, roadY);
    ctx.stroke();
    ctx.setLineDash([]);

    const cur = evaluateMotion(t, mp);
    const carNorm = Math.max(0, Math.min(1, (cur.s - sMin) / (sMax - sMin)));
    const carX = roadLeft + carNorm * (roadRight - roadLeft);

    // Distance markers
    ctx.fillStyle = palette.textMuted;
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 5; i++) {
      const mVal = sMin + (i / 5) * (sMax - sMin);
      const mx = roadLeft + (i / 5) * (roadRight - roadLeft);
      ctx.fillText(`${mVal.toFixed(0)}m`, mx, roadY + 22);
    }

    // Car body
    ctx.save();
    ctx.translate(carX, roadY - 12);
    const dir = cur.v >= -0.05 ? 1 : -1;
    ctx.fillStyle = '#3b82f6';
    roundRect(ctx, -20, -10, 40, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#60a5fa';
    roundRect(ctx, -11, -18, 22, 10, 4);
    ctx.fill();
    // Windshield
    ctx.fillStyle = theme === 'dark' ? '#0f172a' : '#e0f2fe';
    roundRect(ctx, dir > 0 ? 1 : -9, -16, 8, 6, 2);
    ctx.fill();
    // Wheels
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-11, 5, 5, 0, Math.PI * 2);
    ctx.arc(11, 5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(-11, 5, 2, 0, Math.PI * 2);
    ctx.arc(11, 5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Live vector arrows
    if (showVectors) {
      const vLen = Math.max(-90, Math.min(90, cur.v * 5.2));
      const aLen = Math.max(-75, Math.min(75, cur.a * 14));
      drawArrow(ctx, carX, roadY - 38, carX + vLen, roadY - 38, '#10b981', 2.8, `v = ${cur.v.toFixed(1)}`);
      drawArrow(ctx, carX, roadY - 54, carX + aLen, roadY - 54, '#f97316', 2.4, `a = ${cur.a.toFixed(1)}`);
    }

    // Track readout pill
    ctx.fillStyle = palette.text;
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `t = ${t.toFixed(2)}s   s(t) = ${cur.s.toFixed(2)} m   v(t) = ${cur.v.toFixed(2)} m/s   a(t) = ${cur.a.toFixed(2)} m/s²`,
      trackRect.x + 14,
      trackRect.y + 18
    );
    ctx.restore();

    // --- 2. Stacked Synced Graphs ---
    const graphAreaTop = trackRect.y + trackH + 12;
    const graphAreaH = size.h - graphAreaTop - pad;
    const activePlots = 1 + (showV ? 1 : 0) + (showA ? 1 : 0);
    const gap = 10;
    const eachH = (graphAreaH - gap * (activePlots - 1)) / activePlots;

    let cursorY = graphAreaTop;
    const sRect: PlotRect = {
      x: pad,
      y: cursorY,
      w: size.w - pad * 2,
      h: eachH,
      xMin: tMin,
      xMax: tMax,
      yMin: sMin,
      yMax: sMax,
    };
    drawPlotFrame(ctx, sRect, palette, 'Position s(t)', 't (s)', 'm');
    drawCurve(ctx, sRect, (u) => evaluateMotion(u, mp).s, '#3b82f6', 2.8);

    // Secant -> Tangent limit visualization
    if (showSecant) {
      const h = Math.max(0.12, 2.2 * Math.pow(0.5, (t % 4)));
      const t2 = Math.min(tMax, t + h);
      const s1 = evaluateMotion(t, mp).s;
      const s2 = evaluateMotion(t2, mp).s;
      const secSlope = t2 > t + 1e-4 ? (s2 - s1) / (t2 - t) : cur.v;

      ctx.save();
      ctx.beginPath();
      roundRect(ctx, sRect.x + 1, sRect.y + 1, sRect.w - 2, sRect.h - 2, 11);
      ctx.clip();
      // Exact tangent
      const tx0 = Math.max(tMin, t - 1.6);
      const tx1 = Math.min(tMax, t + 1.6);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mapX(tx0, sRect), mapY(s1 + cur.v * (tx0 - t), sRect));
      ctx.lineTo(mapX(tx1, sRect), mapY(s1 + cur.v * (tx1 - t), sRect));
      ctx.stroke();

      // Secant chord
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(mapX(t, sRect), mapY(s1, sRect));
      ctx.lineTo(mapX(t2, sRect), mapY(s2, sRect));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(mapX(t2, sRect), mapY(s2, sRect), 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillText(
        `Δt=${(t2 - t).toFixed(2)}s  secant=${secSlope.toFixed(2)}  tangent=${cur.v.toFixed(2)}`,
        sRect.x + 130,
        sRect.y + 18
      );
      ctx.restore();
    }

    drawTimeMarker(ctx, sRect, t, cur.s, '#3b82f6');
    cursorY += eachH + gap;

    if (showV) {
      const vRect: PlotRect = {
        x: pad,
        y: cursorY,
        w: size.w - pad * 2,
        h: eachH,
        xMin: tMin,
        xMax: tMax,
        yMin: vMin,
        yMax: vMax,
      };
      drawPlotFrame(ctx, vRect, palette, "Velocity v(t) = s'(t)", 't (s)', 'm/s');
      drawCurve(ctx, vRect, (u) => evaluateMotion(u, mp).v, '#10b981', 2.5);
      drawTimeMarker(ctx, vRect, t, cur.v, '#10b981');
      cursorY += eachH + gap;
    }

    if (showA) {
      const aRect: PlotRect = {
        x: pad,
        y: cursorY,
        w: size.w - pad * 2,
        h: eachH,
        xMin: tMin,
        xMax: tMax,
        yMin: aMin,
        yMax: aMax,
      };
      drawPlotFrame(ctx, aRect, palette, "Acceleration a(t) = s''(t)", 't (s)', 'm/s²');
      drawCurve(ctx, aRect, (u) => evaluateMotion(u, mp).a, '#f97316', 2.5);
      drawTimeMarker(ctx, aRect, t, cur.a, '#f97316');
    }

    // Hover crosshair readout
    if (hoverT !== null && hoverT >= tMin && hoverT <= tMax) {
      const hSt = evaluateMotion(hoverT, mp);
      const hx = mapX(hoverT, sRect);
      ctx.save();
      ctx.strokeStyle = palette.textMuted;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, graphAreaTop);
      ctx.lineTo(hx, size.h - pad);
      ctx.stroke();
      ctx.restore();

      const label = `Hover t=${hoverT.toFixed(2)}s | s=${hSt.s.toFixed(1)} | v=${hSt.v.toFixed(1)} | a=${hSt.a.toFixed(1)}`;
      ctx.save();
      ctx.font = '11px ui-monospace, monospace';
      const tw = ctx.measureText(label).width + 16;
      const bx = Math.min(size.w - pad - tw, Math.max(pad, hx - tw / 2));
      const by = graphAreaTop + 6;
      ctx.fillStyle = theme === 'dark' ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = palette.border;
      roundRect(ctx, bx, by, tw, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + 8, by + 11);
      ctx.restore();
    }
  }, [t, params, toggles, theme, size, hoverT]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const plotRect: PlotRect = {
      x: 16,
      y: 0,
      w: size.w - 32,
      h: 100,
      xMin: 0,
      xMax: 12,
      yMin: 0,
      yMax: 1,
    };
    const nextT = unmapX(px, plotRect);
    if (nextT >= 0 && nextT <= 12) setHoverT(nextT);
    else setHoverT(null);
  };

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverT(null)}
      />
    </div>
  );
};
