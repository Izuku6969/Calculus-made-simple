import React, { useEffect, useRef, useState } from 'react';
import {
  computeRiemannSum,
  evaluateTank,
  tankRateFunction,
  type RiemannMethod,
} from '@calculus-studio/math-engine';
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

export const TankVisualizer: React.FC<VisualizerProps> = ({
  t,
  params,
  toggles,
  options,
  theme,
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });
  const flowPhaseRef = useRef(0);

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
      flowPhaseRef.current += 0.14;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDPICanvas(canvas, size.w, size.h);
        if (ctx) {
          const palette = getPalette(theme);
          const tp = {
            inflow: params.inflow ?? 6,
            amplitude: params.amplitude ?? 4,
            frequency: params.frequency ?? 0.9,
            drainRate: params.drainRate ?? 3.5,
            initialVolume: params.initialVolume ?? 10,
            capacity: 100,
          };
          const nRects = Math.round(params.nRects ?? 8);
          const method = (options.riemannMethod as RiemannMethod) || 'midpoint';
          const showRiemann = toggles.showRiemann ?? true;
          const showExactFill = toggles.showExactFill ?? true;
          const showPipes = toggles.showPipes ?? true;

          const rateFn = tankRateFunction(tp);
          const cur = evaluateTank(t, tp);
          const fullRiemann = computeRiemannSum(rateFn, 0, 12, nRects, method);

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, size.w, size.h);

          const pad = 16;
          const leftW = Math.min(285, size.w * 0.35);
          const tankPanel = { x: pad, y: pad, w: leftW, h: size.h - pad * 2 };

          // --- Left Stage: Animated Water Tank ---
          ctx.save();
          ctx.fillStyle = palette.panelBg;
          ctx.strokeStyle = palette.border;
          roundRect(ctx, tankPanel.x, tankPanel.y, tankPanel.w, tankPanel.h, 14);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = palette.text;
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('Accumulation Tank', tankPanel.x + 14, tankPanel.y + 22);
          ctx.fillStyle = palette.textMuted;
          ctx.font = '11px ui-monospace, monospace';
          ctx.fillText(
            `V(t) = ${cur.volume.toFixed(1)} / ${tp.capacity} L`,
            tankPanel.x + 14,
            tankPanel.y + 42
          );

          const tw = Math.min(162, tankPanel.w - 64);
          const th = Math.min(230, tankPanel.h - 175);
          const tx = tankPanel.x + (tankPanel.w - tw) / 2;
          const ty = tankPanel.y + 92;

          // Animated inflow pipe
          const currentInflow = Math.max(0, tp.inflow + tp.amplitude * Math.sin(tp.frequency * t));
          if (showPipes) {
            ctx.fillStyle = theme === 'dark' ? '#334155' : '#94a3b8';
            roundRect(ctx, tx - 26, ty - 28, 56, 12, 4);
            ctx.fill();
            // Stream pouring down
            if (currentInflow > 0.2) {
              const streamW = Math.max(3, Math.min(14, currentInflow * 1.1));
              ctx.fillStyle = 'rgba(20, 184, 166, 0.72)';
              const streamX = tx + 24 - streamW / 2;
              const waterSurfaceY = ty + th - cur.fillFraction * th;
              ctx.fillRect(streamX, ty - 16, streamW, Math.max(10, waterSurfaceY - (ty - 16)));
              // Droplets
              ctx.fillStyle = '#5eead4';
              for (let d = 0; d < 5; d++) {
                const dy = ((flowPhaseRef.current * 14 + d * 36) % Math.max(20, waterSurfaceY - ty)) + ty - 12;
                ctx.beginPath();
                ctx.arc(streamX + streamW / 2 + Math.sin(d * 2) * 1.5, dy, 2, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            // Outflow pipe on bottom-right
            ctx.fillStyle = theme === 'dark' ? '#334155' : '#94a3b8';
            roundRect(ctx, tx + tw - 2, ty + th - 20, 32, 12, 3);
            ctx.fill();
            if (tp.drainRate > 0.2 && cur.volume > 0.5) {
              const dW = Math.max(2.5, Math.min(10, tp.drainRate * 0.9));
              ctx.fillStyle = 'rgba(244, 63, 94, 0.72)';
              ctx.fillRect(tx + tw + 24, ty + th - 14, dW, 38);
            }
          }

          // Tank water body with animated wave top
          const fillH = cur.fillFraction * th;
          const surfaceY = ty + th - fillH;
          if (fillH > 1) {
            ctx.save();
            roundRect(ctx, tx + 2, ty + 2, tw - 4, th - 4, 10);
            ctx.clip();
            const wg = ctx.createLinearGradient(tx, surfaceY, tx, ty + th);
            wg.addColorStop(0, cur.rate >= 0 ? 'rgba(45,212,191,0.8)' : 'rgba(251,113,133,0.75)');
            wg.addColorStop(1, cur.rate >= 0 ? 'rgba(13,148,136,0.92)' : 'rgba(225,29,72,0.88)');
            ctx.fillStyle = wg;
            ctx.beginPath();
            ctx.moveTo(tx, ty + th);
            ctx.lineTo(tx, surfaceY);
            for (let wx = 0; wx <= tw; wx += 8) {
              const wave = Math.sin(wx * 0.08 + flowPhaseRef.current) * (Math.abs(cur.rate) > 0.5 ? 3.5 : 1.2);
              ctx.lineTo(tx + wx, surfaceY + wave);
            }
            ctx.lineTo(tx + tw, ty + th);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Tank frame + ticks
          ctx.strokeStyle = theme === 'dark' ? 'rgba(226,232,240,0.6)' : 'rgba(51,65,85,0.6)';
          ctx.lineWidth = 3;
          roundRect(ctx, tx, ty, tw, th, 12);
          ctx.stroke();

          ctx.fillStyle = palette.textMuted;
          ctx.font = '9px ui-monospace, monospace';
          ctx.textAlign = 'right';
          for (let lv = 25; lv <= 100; lv += 25) {
            const ly = ty + th - (lv / 100) * th;
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(tx, ly);
            ctx.lineTo(tx + 12, ly);
            ctx.stroke();
            ctx.fillText(`${lv}L`, tx - 5, ly + 3);
          }

          // Error readout card at bottom of left panel
          const cardY = tankPanel.y + tankPanel.h - 94;
          ctx.fillStyle = theme === 'dark' ? 'rgba(15,23,42,0.85)' : 'rgba(241,245,249,0.95)';
          ctx.strokeStyle = fullRiemann.relativeErrorPercent < 1 ? '#10b981' : palette.border;
          ctx.lineWidth = 1.4;
          roundRect(ctx, tankPanel.x + 12, cardY, tankPanel.w - 24, 80, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = palette.text;
          ctx.font = '600 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(`Riemann (${method}, n=${nRects})`, tankPanel.x + 22, cardY + 18);
          ctx.font = '11px ui-monospace, monospace';
          ctx.fillStyle = palette.textMuted;
          ctx.fillText(`Approx: ${fullRiemann.approximation.toFixed(2)} L`, tankPanel.x + 22, cardY + 37);
          ctx.fillText(`Exact:  ${fullRiemann.exact.toFixed(2)} L`, tankPanel.x + 22, cardY + 53);
          ctx.fillStyle = fullRiemann.relativeErrorPercent < 1 ? '#10b981' : '#f59e0b';
          ctx.fillText(`Error:  ${fullRiemann.relativeErrorPercent.toFixed(2)}%`, tankPanel.x + 22, cardY + 69);
          ctx.restore();

          // --- Right Stage: Rate r(t) + Riemann Overlay & Cumulative V(t) ---
          const rightX = tankPanel.x + tankPanel.w + 14;
          const rightW = size.w - rightX - pad;
          const gap = 12;
          const rH = (size.h - pad * 2 - gap) * 0.56;

          let rMin = -2,
            rMax = 4;
          for (let i = 0; i <= 100; i++) {
            const val = rateFn((i / 100) * 12);
            rMin = Math.min(rMin, val);
            rMax = Math.max(rMax, val);
          }
          const rPad = Math.max(1.5, (rMax - rMin) * 0.16);
          const rRect: PlotRect = {
            x: rightX,
            y: pad,
            w: rightW,
            h: rH,
            xMin: 0,
            xMax: 12,
            yMin: Math.min(-1, rMin - rPad),
            yMax: Math.max(2, rMax + rPad),
          };
          drawPlotFrame(ctx, rRect, palette, 'Net Flow Rate r(t) & Riemann Sum [0, 12]', 't (s)', 'L/s');

          // Exact shaded signed integral up to t
          if (showExactFill && t > 0.05) {
            ctx.save();
            ctx.beginPath();
            roundRect(ctx, rRect.x + 1, rRect.y + 1, rRect.w - 2, rRect.h - 2, 11);
            ctx.clip();
            const y0 = mapY(0, rRect);
            const steps = 80;
            for (let i = 0; i < steps; i++) {
              const x0 = (i / steps) * t;
              const x1 = ((i + 1) / steps) * t;
              const ym = rateFn((x0 + x1) / 2);
              ctx.fillStyle =
                ym >= 0 ? 'rgba(20, 184, 166, 0.24)' : 'rgba(244, 63, 94, 0.24)';
              const px0 = mapX(x0, rRect);
              const px1 = mapX(x1, rRect);
              const py = mapY(ym, rRect);
              ctx.fillRect(px0, Math.min(y0, py), px1 - px0 + 0.5, Math.abs(py - y0));
            }
            ctx.restore();
          }

          // Riemann rectangles / trapezoids
          if (showRiemann) {
            ctx.save();
            ctx.beginPath();
            roundRect(ctx, rRect.x + 1, rRect.y + 1, rRect.w - 2, rRect.h - 2, 11);
            ctx.clip();
            const y0 = mapY(0, rRect);
            for (const part of fullRiemann.partitions) {
              const px0 = mapX(part.x0, rRect);
              const px1 = mapX(part.x1, rRect);
              const isPos = part.area >= 0;
              ctx.fillStyle = isPos
                ? 'rgba(56, 189, 248, 0.22)'
                : 'rgba(251, 113, 133, 0.22)';
              ctx.strokeStyle = isPos
                ? 'rgba(56, 189, 248, 0.78)'
                : 'rgba(251, 113, 133, 0.78)';
              ctx.lineWidth = nRects > 40 ? 0.8 : 1.3;

              if (method === 'trapezoid') {
                ctx.beginPath();
                ctx.moveTo(px0, y0);
                ctx.lineTo(px0, mapY(part.heightLeft, rRect));
                ctx.lineTo(px1, mapY(part.heightRight, rRect));
                ctx.lineTo(px1, y0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              } else {
                const py = mapY(part.sampleHeight, rRect);
                ctx.fillRect(px0, Math.min(y0, py), px1 - px0, Math.abs(py - y0));
                ctx.strokeRect(px0, Math.min(y0, py), px1 - px0, Math.abs(py - y0));
              }
            }
            ctx.restore();
          }

          drawCurve(ctx, rRect, rateFn, '#14b8a6', 2.8);
          drawTimeMarker(ctx, rRect, t, cur.rate, '#14b8a6');

          // Cumulative Volume V(t)
          const vTop = pad + rH + gap;
          const vH = size.h - pad - vTop;
          const vRect: PlotRect = {
            x: rightX,
            y: vTop,
            w: rightW,
            h: vH,
            xMin: 0,
            xMax: 12,
            yMin: 0,
            yMax: tp.capacity,
          };
          drawPlotFrame(ctx, vRect, palette, 'Cumulative Volume V(t) = V₀ + ∫ r(τ)dτ', 't (s)', 'L');
          drawCurve(ctx, vRect, (u) => evaluateTank(u, tp).volume, '#0ea5e9', 2.8);
          drawTimeMarker(ctx, vRect, t, cur.volume, '#0ea5e9');
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [t, params, toggles, options, theme, size]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
