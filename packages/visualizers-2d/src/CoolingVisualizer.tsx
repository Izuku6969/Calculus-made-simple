import React, { useEffect, useRef, useState } from 'react';
import { evaluateCooling } from '@calculus-studio/math-engine';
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

function heatColor(norm: number): string {
  // Smooth blend: cool cyan/blue -> amber -> hot red-orange
  const h = Math.max(0, Math.min(1, norm));
  const r = Math.round(59 + h * 190);
  const g = Math.round(130 + (1 - Math.abs(h - 0.5) * 2) * 70 - h * 50);
  const b = Math.round(246 - h * 210);
  return `rgb(${r}, ${g}, ${b})`;
}

export const CoolingVisualizer: React.FC<VisualizerProps> = ({
  t,
  params,
  toggles,
  theme,
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });
  const phaseRef = useRef(0);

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
      phaseRef.current += 0.035;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDPICanvas(canvas, size.w, size.h);
        if (ctx) {
          const palette = getPalette(theme);
          const cp = {
            t0: params.t0 ?? 92,
            tEnv: params.tEnv ?? 22,
            k: params.k ?? 0.11,
          };
          const showRate = toggles.showRateCurve ?? true;
          const showTangent = toggles.showTangent ?? true;
          const showAsym = toggles.showAsymptote ?? true;

          const cur = evaluateCooling(t, cp);
          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, size.w, size.h);

          const pad = 16;
          const leftW = Math.min(310, size.w * 0.38);
          const mugPanel = { x: pad, y: pad, w: leftW, h: size.h - pad * 2 };

          // --- Left Stage: Animated Coffee Mug & Thermometer ---
          ctx.save();
          ctx.fillStyle = palette.panelBg;
          ctx.strokeStyle = palette.border;
          roundRect(ctx, mugPanel.x, mugPanel.y, mugPanel.w, mugPanel.h, 14);
          ctx.fill();
          ctx.stroke();

          const cx = mugPanel.x + mugPanel.w * 0.44;
          const mugW = Math.min(132, mugPanel.w * 0.48);
          const mugH = Math.min(148, mugPanel.h * 0.34);
          const mugY = mugPanel.y + mugPanel.h * 0.50;

          // Steam plumes driven by |dT/dt|
          const steamCount = Math.round(2 + cur.steamIntensity * 12);
          for (let i = 0; i < steamCount; i++) {
            const seed = i * 1.71;
            const life = (phaseRef.current * (0.45 + cur.steamIntensity * 0.5) + i / steamCount) % 1;
            const sx = cx + Math.sin(life * 5 + seed) * (10 + life * 24) + ((i % 3) - 1) * 18;
            const sy = mugY - 10 - life * (75 + cur.steamIntensity * 75);
            const alpha = (1 - life) * cur.steamIntensity * 0.48;
            const rad = 8 + life * 22;
            const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
            grad.addColorStop(0, `rgba(226, 232, 240, ${alpha})`);
            grad.addColorStop(1, 'rgba(226, 232, 240, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sx, sy, rad, 0, Math.PI * 2);
            ctx.fill();
          }

          // Thermal glow under mug
          const liquidColor = heatColor(cur.normalizedHeat);
          const glow = ctx.createRadialGradient(cx, mugY + mugH * 0.5, 10, cx, mugY + mugH * 0.5, mugW * 1.1);
          glow.addColorStop(0, theme === 'dark' ? 'rgba(249,115,22,0.22)' : 'rgba(249,115,22,0.14)');
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, mugY + mugH * 0.5, mugW * 1.1, 0, Math.PI * 2);
          ctx.fill();

          // Saucer
          ctx.fillStyle = theme === 'dark' ? '#1e293b' : '#e2e8f0';
          ctx.beginPath();
          ctx.ellipse(cx, mugY + mugH + 4, mugW * 0.72, 11, 0, 0, Math.PI * 2);
          ctx.fill();

          // Mug handle
          ctx.strokeStyle = theme === 'dark' ? '#475569' : '#94a3b8';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(cx + mugW * 0.5, mugY + mugH * 0.5, mugH * 0.28, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.stroke();

          // Mug body
          ctx.fillStyle = theme === 'dark' ? '#1e293b' : '#ffffff';
          ctx.strokeStyle = theme === 'dark' ? '#475569' : '#94a3b8';
          ctx.lineWidth = 2.5;
          roundRect(ctx, cx - mugW / 2, mugY, mugW, mugH, 16);
          ctx.fill();
          ctx.stroke();

          // Thermal liquid inside cutaway window
          const winPad = 12;
          ctx.fillStyle = liquidColor;
          roundRect(ctx, cx - mugW / 2 + winPad, mugY + 26, mugW - winPad * 2, mugH - 42, 10);
          ctx.fill();

          // Top surface ellipse
          ctx.fillStyle = liquidColor;
          ctx.beginPath();
          ctx.ellipse(cx, mugY + 14, mugW * 0.42, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.35)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Temp badge on mug
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 22px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${cur.T.toFixed(1)}°C`, cx, mugY + mugH * 0.56);

          // Live Thermometer on right side of mug panel
          const thermX = mugPanel.x + mugPanel.w - 46;
          const thermTop = mugPanel.y + 72;
          const thermH = Math.min(200, mugPanel.h - 140);
          ctx.fillStyle = theme === 'dark' ? '#0f172a' : '#e2e8f0';
          roundRect(ctx, thermX - 8, thermTop, 16, thermH, 8);
          ctx.fill();
          const fillFrac = Math.max(0, Math.min(1, cur.T / 100));
          const fillH = fillFrac * thermH;
          ctx.fillStyle = liquidColor;
          roundRect(ctx, thermX - 5, thermTop + thermH - fillH, 10, fillH, 5);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(thermX, thermTop + thermH + 4, 13, 0, Math.PI * 2);
          ctx.fill();

          // Ambient marker on thermometer
          const envY = thermTop + thermH - (Math.max(0, Math.min(100, cp.tEnv)) / 100) * thermH;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(thermX - 16, envY);
          ctx.lineTo(thermX + 16, envY);
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.font = '600 9px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Room ${cp.tEnv}°`, thermX, envY - 8);

          // Header stats
          ctx.fillStyle = palette.text;
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('Thermal Chamber', mugPanel.x + 14, mugPanel.y + 22);
          ctx.fillStyle = palette.textMuted;
          ctx.font = '11px ui-monospace, monospace';
          ctx.fillText(`Cooling rate: ${cur.dTdt.toFixed(2)} °C/min`, mugPanel.x + 14, mugPanel.y + 42);
          ctx.fillText(`Half-life t½ = ${(Math.log(2) / cp.k).toFixed(1)} min`, mugPanel.x + 14, mugPanel.y + mugPanel.h - 22);
          ctx.restore();

          // --- Right Stage: Curves ---
          const rightX = mugPanel.x + mugPanel.w + 14;
          const rightW = size.w - rightX - pad;
          const gap = 12;
          const tRectH = showRate ? (size.h - pad * 2 - gap) * 0.62 : size.h - pad * 2;

          const tRect: PlotRect = {
            x: rightX,
            y: pad,
            w: rightW,
            h: tRectH,
            xMin: 0,
            xMax: 30,
            yMin: Math.min(0, cp.tEnv - 5),
            yMax: Math.max(100, cp.t0 + 6),
          };
          drawPlotFrame(ctx, tRect, palette, 'Temperature T(t)', 't (min)', '°C');

          if (showAsym) {
            ctx.save();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 5]);
            const yEnv = mapY(cp.tEnv, tRect);
            ctx.beginPath();
            ctx.moveTo(tRect.x, yEnv);
            ctx.lineTo(tRect.x + tRect.w, yEnv);
            ctx.stroke();
            ctx.fillStyle = '#38bdf8';
            ctx.font = '600 10px ui-monospace, monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`T_env = ${cp.tEnv}°C`, tRect.x + tRect.w - 10, yEnv - 6);
            ctx.restore();
          }

          drawCurve(ctx, tRect, (u) => evaluateCooling(u, cp).T, '#f97316', 2.8);

          if (showTangent) {
            const x0 = Math.max(0, t - 4);
            const x1 = Math.min(30, t + 4);
            ctx.save();
            ctx.beginPath();
            roundRect(ctx, tRect.x + 1, tRect.y + 1, tRect.w - 2, tRect.h - 2, 11);
            ctx.clip();
            ctx.strokeStyle = '#eab308';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(mapX(x0, tRect), mapY(cur.T + cur.dTdt * (x0 - t), tRect));
            ctx.lineTo(mapX(x1, tRect), mapY(cur.T + cur.dTdt * (x1 - t), tRect));
            ctx.stroke();
            ctx.restore();
          }

          drawTimeMarker(ctx, tRect, t, cur.T, '#f97316');

          if (showRate) {
            const rTop = pad + tRectH + gap;
            const rH = size.h - pad - rTop;
            const maxRate = Math.max(2, Math.abs(evaluateCooling(0, cp).dTdt) * 1.15);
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
            drawPlotFrame(ctx, rRect, palette, 'Cooling Speed |dT/dt|', 't (min)', '°C/min');
            drawCurve(ctx, rRect, (u) => Math.abs(evaluateCooling(u, cp).dTdt), '#ef4444', 2.4);
            drawTimeMarker(ctx, rRect, t, Math.abs(cur.dTdt), '#ef4444');
          }
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [t, params, toggles, theme, size]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
