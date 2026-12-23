import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  compileFunction1D,
  computeRiemannSum,
  type RiemannMethod,
} from '@calculus-studio/math-engine';
import {
  drawCurve,
  drawPlotFrame,
  mapX,
  mapY,
  roundRect,
  setupHiDPICanvas,
  unmapX,
  unmapY,
  type PlotRect,
} from './canvasUtils';
import { getPalette } from './types';

export interface Sandbox2DProps {
  expression: string;
  variable?: 'x' | 't';
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  showDerivative: boolean;
  showSecondDerivative: boolean;
  showIntegral: boolean;
  integralA: number;
  integralB: number;
  riemannN: number;
  riemannMethod: RiemannMethod;
  tangentX: number;
  showTangent: boolean;
  theme: 'dark' | 'light';
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

export const Sandbox2DVisualizer: React.FC<Sandbox2DProps> = ({
  expression,
  variable = 'x',
  xMin,
  xMax,
  yMin,
  yMax,
  showDerivative,
  showSecondDerivative,
  showIntegral,
  integralA,
  integralB,
  riemannN,
  riemannMethod,
  tangentX,
  showTangent,
  theme,
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });
  const [pan, setPan] = useState({ dx: 0, dy: 0 });
  const [zoom, setZoom] = useState(1);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; pdx: number; pdy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    pdx: 0,
    pdy: 0,
  });

  const compiled = useMemo(() => compileFunction1D(expression, variable), [expression, variable]);

  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
  }, [onCanvasReady]);

  useEffect(() => {
    setPan({ dx: 0, dy: 0 });
    setZoom(1);
  }, [xMin, xMax, yMin, yMax]);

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

  const currentRect = useMemo<PlotRect>(() => {
    const cx = (xMin + xMax) / 2 + pan.dx;
    const cy = (yMin + yMax) / 2 + pan.dy;
    const halfW = ((xMax - xMin) / 2) * zoom;
    const halfH = ((yMax - yMin) / 2) * zoom;
    return {
      x: 16,
      y: 16,
      w: Math.max(40, size.w - 32),
      h: Math.max(40, size.h - 32),
      xMin: cx - halfW,
      xMax: cx + halfW,
      yMin: cy - halfH,
      yMax: cy + halfH,
    };
  }, [xMin, xMax, yMin, yMax, pan, zoom, size]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDPICanvas(canvas, size.w, size.h);
    if (!ctx) return;

    const palette = getPalette(theme);
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, size.w, size.h);

    drawPlotFrame(
      ctx,
      currentRect,
      palette,
      `f(${variable}) = ${expression || '—'}`,
      variable,
      `f(${variable})`
    );

    if (!compiled.fn) return;
    const fn = compiled.fn;

    // Integral shaded area & Riemann overlay
    if (showIntegral && integralB > integralA) {
      const riemann = computeRiemannSum(fn.evaluate, integralA, integralB, riemannN, riemannMethod);
      ctx.save();
      ctx.beginPath();
      roundRect(ctx, currentRect.x + 1, currentRect.y + 1, currentRect.w - 2, currentRect.h - 2, 11);
      ctx.clip();
      const y0 = mapY(0, currentRect);
      for (const p of riemann.partitions) {
        const px0 = mapX(p.x0, currentRect);
        const px1 = mapX(p.x1, currentRect);
        const pos = p.area >= 0;
        ctx.fillStyle = pos ? 'rgba(16,185,129,0.22)' : 'rgba(244,63,94,0.22)';
        ctx.strokeStyle = pos ? 'rgba(16,185,129,0.7)' : 'rgba(244,63,94,0.7)';
        ctx.lineWidth = riemannN > 40 ? 0.8 : 1.2;
        if (riemannMethod === 'trapezoid') {
          ctx.beginPath();
          ctx.moveTo(px0, y0);
          ctx.lineTo(px0, mapY(p.heightLeft, currentRect));
          ctx.lineTo(px1, mapY(p.heightRight, currentRect));
          ctx.lineTo(px1, y0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          const py = mapY(p.sampleHeight, currentRect);
          ctx.fillRect(px0, Math.min(y0, py), px1 - px0, Math.abs(py - y0));
          ctx.strokeRect(px0, Math.min(y0, py), px1 - px0, Math.abs(py - y0));
        }
      }
      ctx.restore();
    }

    // Curves
    if (showSecondDerivative) {
      drawCurve(ctx, currentRect, fn.evaluateSecondDerivative, '#f59e0b', 1.8, 280, true);
    }
    if (showDerivative) {
      drawCurve(ctx, currentRect, fn.evaluateDerivative, '#10b981', 2.2, 280);
    }
    drawCurve(ctx, currentRect, fn.evaluate, '#3b82f6', 3.0, 320);

    // Tangent line at tangentX
    if (showTangent) {
      const yT = fn.evaluate(tangentX);
      const slope = fn.evaluateDerivative(tangentX);
      if (Number.isFinite(yT) && Number.isFinite(slope)) {
        const span = (currentRect.xMax - currentRect.xMin) * 0.25;
        const x0 = tangentX - span;
        const x1 = tangentX + span;
        ctx.save();
        ctx.beginPath();
        roundRect(ctx, currentRect.x + 1, currentRect.y + 1, currentRect.w - 2, currentRect.h - 2, 11);
        ctx.clip();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(mapX(x0, currentRect), mapY(yT + slope * (x0 - tangentX), currentRect));
        ctx.lineTo(mapX(x1, currentRect), mapY(yT + slope * (x1 - tangentX), currentRect));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(mapX(tangentX, currentRect), mapY(yT, currentRect), 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Hover crosshair & coordinate inspection
    if (hover) {
      const hx = mapX(hover.x, currentRect);
      const hy = mapY(hover.y, currentRect);
      const fy = fn.evaluate(hover.x);
      ctx.save();
      ctx.strokeStyle = palette.textMuted;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, currentRect.y);
      ctx.lineTo(hx, currentRect.y + currentRect.h);
      ctx.moveTo(currentRect.x, hy);
      ctx.lineTo(currentRect.x + currentRect.w, hy);
      ctx.stroke();
      ctx.restore();

      const info = `${variable}=${hover.x.toFixed(2)}, f=${Number.isFinite(fy) ? fy.toFixed(3) : '—'}, f'=${Number.isFinite(fn.evaluateDerivative(hover.x)) ? fn.evaluateDerivative(hover.x).toFixed(3) : '—'}`;
      ctx.save();
      ctx.font = '11px ui-monospace, monospace';
      const tw = ctx.measureText(info).width + 16;
      const bx = currentRect.x + currentRect.w - tw - 12;
      const by = currentRect.y + 30;
      ctx.fillStyle = theme === 'dark' ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = palette.border;
      roundRect(ctx, bx, by, tw, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(info, bx + 8, by + 12);
      ctx.restore();
    }
  }, [
    compiled,
    expression,
    variable,
    currentRect,
    showDerivative,
    showSecondDerivative,
    showIntegral,
    integralA,
    integralB,
    riemannN,
    riemannMethod,
    tangentX,
    showTangent,
    theme,
    size,
    hover,
  ]);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    setZoom((z) => Math.max(0.15, Math.min(8, z * factor)));
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      sx: e.clientX,
      sy: e.clientY,
      pdx: pan.dx,
      pdy: pan.dy,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (dragRef.current.active) {
      const dxPx = e.clientX - dragRef.current.sx;
      const dyPx = e.clientY - dragRef.current.sy;
      const scaleX = (currentRect.xMax - currentRect.xMin) / currentRect.w;
      const scaleY = (currentRect.yMax - currentRect.yMin) / currentRect.h;
      setPan({
        dx: dragRef.current.pdx - dxPx * scaleX,
        dy: dragRef.current.pdy + dyPx * scaleY,
      });
    }
    setHover({
      x: unmapX(px, currentRect),
      y: unmapY(py, currentRect),
    });
  };

  const stopDrag = () => {
    dragRef.current.active = false;
  };

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-grab active:cursor-grabbing"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={() => {
          stopDrag();
          setHover(null);
        }}
      />
      <div className="pointer-events-none absolute bottom-5 left-6 text-[10px] text-slate-400">
        Scroll to zoom • Drag to pan • Hover to inspect
      </div>
    </div>
  );
};
