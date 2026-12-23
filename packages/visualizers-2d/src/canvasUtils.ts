import type { Palette } from './types';

export interface PlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export function setupHiDPICanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number
): CanvasRenderingContext2D | null {
  const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  const targetW = Math.max(1, Math.floor(width * dpr));
  const targetH = Math.max(1, Math.floor(height * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

export function mapX(val: number, rect: PlotRect): number {
  return rect.x + ((val - rect.xMin) / (rect.xMax - rect.xMin)) * rect.w;
}

export function mapY(val: number, rect: PlotRect): number {
  return rect.y + rect.h - ((val - rect.yMin) / (rect.yMax - rect.yMin)) * rect.h;
}

export function unmapX(px: number, rect: PlotRect): number {
  return rect.xMin + ((px - rect.x) / rect.w) * (rect.xMax - rect.xMin);
}

export function unmapY(py: number, rect: PlotRect): number {
  return rect.yMin + ((rect.y + rect.h - py) / rect.h) * (rect.yMax - rect.yMin);
}

export function niceStep(range: number, targetTicks = 6): number {
  const rough = Math.max(range, 1e-6) / targetTicks;
  const pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
  const frac = rough / pow10;
  if (frac <= 1) return pow10;
  if (frac <= 2) return 2 * pow10;
  if (frac <= 5) return 5 * pow10;
  return 10 * pow10;
}

export function drawPlotFrame(
  ctx: CanvasRenderingContext2D,
  rect: PlotRect,
  palette: Palette,
  label: string,
  unitX?: string,
  unitY?: string
) {
  ctx.save();
  ctx.fillStyle = palette.panelBg;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.stroke();

  // Clip interior grid
  ctx.beginPath();
  roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 11);
  ctx.clip();

  const xStep = niceStep(rect.xMax - rect.xMin, 6);
  const yStep = niceStep(rect.yMax - rect.yMin, 5);

  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = Math.ceil(rect.xMin / xStep) * xStep; gx <= rect.xMax; gx += xStep) {
    const px = mapX(gx, rect);
    ctx.moveTo(px, rect.y);
    ctx.lineTo(px, rect.y + rect.h);
  }
  for (let gy = Math.ceil(rect.yMin / yStep) * yStep; gy <= rect.yMax; gy += yStep) {
    const py = mapY(gy, rect);
    ctx.moveTo(rect.x, py);
    ctx.lineTo(rect.x + rect.w, py);
  }
  ctx.stroke();

  // Axes through 0 if visible
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (rect.yMin <= 0 && rect.yMax >= 0) {
    const y0 = mapY(0, rect);
    ctx.moveTo(rect.x, y0);
    ctx.lineTo(rect.x + rect.w, y0);
  }
  if (rect.xMin <= 0 && rect.xMax >= 0) {
    const x0 = mapX(0, rect);
    ctx.moveTo(x0, rect.y);
    ctx.lineTo(x0, rect.y + rect.h);
  }
  ctx.stroke();

  // Tick labels
  ctx.fillStyle = palette.textMuted;
  ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  for (let gx = Math.ceil(rect.xMin / xStep) * xStep; gx <= rect.xMax; gx += xStep) {
    const px = mapX(gx, rect);
    if (px < rect.x + 20 || px > rect.x + rect.w - 18) continue;
    ctx.fillText(formatNum(gx), px, rect.y + rect.h - 4);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let gy = Math.ceil(rect.yMin / yStep) * yStep; gy <= rect.yMax; gy += yStep) {
    const py = mapY(gy, rect);
    if (py < rect.y + 18 || py > rect.y + rect.h - 18) continue;
    ctx.fillText(formatNum(gy), rect.x + 6, py);
  }

  // Title label
  ctx.fillStyle = palette.text;
  ctx.font = '600 11px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(label, rect.x + 12, rect.y + 8);

  if (unitX) {
    ctx.fillStyle = palette.textMuted;
    ctx.font = '10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(unitX, rect.x + rect.w - 10, rect.y + rect.h - 14);
  }
  if (unitY) {
    ctx.fillStyle = palette.textMuted;
    ctx.font = '10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(unitY, rect.x + rect.w - 10, rect.y + 9);
  }

  ctx.restore();
}

export function drawCurve(
  ctx: CanvasRenderingContext2D,
  rect: PlotRect,
  fn: (x: number) => number,
  color: string,
  lineWidth = 2.4,
  samples = 220,
  dashed = false
) {
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 11);
  ctx.clip();

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([6, 5]);

  let started = false;
  let prevPy = 0;
  for (let i = 0; i <= samples; i++) {
    const x = rect.xMin + (i / samples) * (rect.xMax - rect.xMin);
    const y = fn(x);
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) {
      started = false;
      continue;
    }
    const px = mapX(x, rect);
    const py = mapY(y, rect);
    // Break discontinuity jumps
    if (started && Math.abs(py - prevPy) > rect.h * 1.4) {
      started = false;
    }
    if (!started) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      started = true;
    } else {
      ctx.lineTo(px, py);
    }
    prevPy = py;
    if (i === samples && started) ctx.stroke();
    else if (i < samples) {
      const nextX = rect.xMin + ((i + 1) / samples) * (rect.xMax - rect.xMin);
      const nextY = fn(nextX);
      if (!Number.isFinite(nextY) || Math.abs(nextY) > 1e6) {
        ctx.stroke();
        started = false;
      }
    }
  }
  ctx.restore();
}

export function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 2.5,
  label?: string
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const angle = Math.atan2(dy, dx);
  const headLen = Math.min(10, Math.max(6, len * 0.35));

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - 0.45), y2 - headLen * Math.sin(angle - 0.45));
  ctx.lineTo(x2 - headLen * Math.cos(angle + 0.45), y2 - headLen * Math.sin(angle + 0.45));
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, (x1 + x2) / 2, Math.min(y1, y2) - 4);
  }
  ctx.restore();
}

export function drawTimeMarker(
  ctx: CanvasRenderingContext2D,
  rect: PlotRect,
  t: number,
  yVal: number,
  color: string
) {
  const px = mapX(t, rect);
  if (px < rect.x || px > rect.x + rect.w) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.35;
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(px, rect.y);
  ctx.lineTo(px, rect.y + rect.h);
  ctx.stroke();
  ctx.restore();

  if (Number.isFinite(yVal)) {
    const py = mapY(yVal, rect);
    if (py >= rect.y - 4 && py <= rect.y + rect.h + 4) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function formatNum(n: number): string {
  if (Math.abs(n) < 1e-9) return '0';
  if (Math.abs(n) >= 100 || Number.isInteger(n)) return Math.round(n).toString();
  if (Math.abs(n) >= 10) return n.toFixed(1);
  return n.toFixed(2).replace(/\.?0+$/, '');
}
