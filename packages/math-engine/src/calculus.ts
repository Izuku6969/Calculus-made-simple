import { compileNode, parseAndValidate, safeToTex, symbolicDerivative } from './parser';
import type {
  CompiledFunction1D,
  CompiledFunction2D,
  EvalScope,
  GradientStep,
  RiemannMethod,
  RiemannRect,
  RiemannResult,
} from './types';

function clampFinite(val: number, fallback = NaN): number {
  return Number.isFinite(val) ? val : fallback;
}

/**
 * Compile a 1D user function f(x) or r(t) with both symbolic (when available)
 * and high-accuracy central-difference numerical derivatives.
 */
export function compileFunction1D(
  rawExpr: string,
  primaryVar: 'x' | 't' = 'x',
  extraAllowedVars: string[] = ['a', 'b', 'c', 'k', 'A', 'w', 'phi']
): { fn: CompiledFunction1D | null; error?: string; hint?: string } {
  const parsed = parseAndValidate(rawExpr, [primaryVar, ...extraAllowedVars]);
  if (!parsed.valid) {
    return { fn: null, error: parsed.error, hint: parsed.hint };
  }

  const compiled = compileNode(parsed.sanitized);
  const derivExpr = symbolicDerivative(parsed.sanitized, primaryVar);
  const compiledDeriv = derivExpr ? compileNode(derivExpr) : null;

  const evaluate = (val: number, extraScope: EvalScope = {}): number => {
    try {
      const res = Number(compiled.evaluate({ ...extraScope, [primaryVar]: val }));
      return clampFinite(res);
    } catch {
      return NaN;
    }
  };

  const evaluateDerivative = (val: number, extraScope: EvalScope = {}): number => {
    if (compiledDeriv) {
      try {
        const res = Number(compiledDeriv.evaluate({ ...extraScope, [primaryVar]: val }));
        if (Number.isFinite(res)) return res;
      } catch {
        // fall through to numerical derivative
      }
    }
    return numericalDerivative(
      (u) => evaluate(u, extraScope),
      val
    );
  };

  const evaluateSecondDerivative = (val: number, extraScope: EvalScope = {}): number => {
    const h = Math.max(1e-4, Math.abs(val) * 1e-4);
    const fm = evaluate(val - h, extraScope);
    const f0 = evaluate(val, extraScope);
    const fp = evaluate(val + h, extraScope);
    if (!Number.isFinite(fm) || !Number.isFinite(f0) || !Number.isFinite(fp)) return NaN;
    return (fp - 2 * f0 + fm) / (h * h);
  };

  return {
    fn: {
      expression: parsed.sanitized,
      latex: parsed.latex,
      evaluate,
      derivativeExpression: derivExpr,
      derivativeLatex: derivExpr ? safeToTex(derivExpr) : null,
      evaluateDerivative,
      evaluateSecondDerivative,
    },
  };
}

/**
 * Compile a 2D multivariable function z = f(x, y) with symbolic & numerical partials.
 */
export function compileFunction2D(
  rawExpr: string,
  extraAllowedVars: string[] = ['a', 'b', 'c', 'k', 't']
): { fn: CompiledFunction2D | null; error?: string; hint?: string } {
  const parsed = parseAndValidate(rawExpr, ['x', 'y', ...extraAllowedVars]);
  if (!parsed.valid) {
    return { fn: null, error: parsed.error, hint: parsed.hint };
  }

  const compiled = compileNode(parsed.sanitized);
  const dxExpr = symbolicDerivative(parsed.sanitized, 'x');
  const dyExpr = symbolicDerivative(parsed.sanitized, 'y');
  const compiledDx = dxExpr ? compileNode(dxExpr) : null;
  const compiledDy = dyExpr ? compileNode(dyExpr) : null;

  const evaluate = (x: number, y: number, extraScope: EvalScope = {}): number => {
    try {
      const res = Number(compiled.evaluate({ ...extraScope, x, y }));
      return clampFinite(res);
    } catch {
      return NaN;
    }
  };

  const evaluatePartialX = (x: number, y: number, extraScope: EvalScope = {}): number => {
    if (compiledDx) {
      try {
        const res = Number(compiledDx.evaluate({ ...extraScope, x, y }));
        if (Number.isFinite(res)) return res;
      } catch {
        // fallback below
      }
    }
    return numericalDerivative((u) => evaluate(u, y, extraScope), x);
  };

  const evaluatePartialY = (x: number, y: number, extraScope: EvalScope = {}): number => {
    if (compiledDy) {
      try {
        const res = Number(compiledDy.evaluate({ ...extraScope, x, y }));
        if (Number.isFinite(res)) return res;
      } catch {
        // fallback below
      }
    }
    return numericalDerivative((v) => evaluate(x, v, extraScope), y);
  };

  const evaluateGradient = (x: number, y: number, extraScope: EvalScope = {}) => {
    const dx = evaluatePartialX(x, y, extraScope);
    const dy = evaluatePartialY(x, y, extraScope);
    return {
      dx,
      dy,
      magnitude: Math.hypot(dx, dy),
    };
  };

  return {
    fn: {
      expression: parsed.sanitized,
      latex: parsed.latex,
      evaluate,
      dxExpression: dxExpr,
      dyExpression: dyExpr,
      dxLatex: dxExpr ? safeToTex(dxExpr) : null,
      dyLatex: dyExpr ? safeToTex(dyExpr) : null,
      evaluatePartialX,
      evaluatePartialY,
      evaluateGradient,
    },
  };
}

/**
 * 4th-order central-difference numerical derivative for high accuracy.
 */
export function numericalDerivative(f: (x: number) => number, x: number, h = 1e-4): number {
  const step = Math.max(h, Math.abs(x) * 1e-5);
  const f1 = f(x - 2 * step);
  const f2 = f(x - step);
  const f3 = f(x + step);
  const f4 = f(x + 2 * step);
  if ([f1, f2, f3, f4].every(Number.isFinite)) {
    return (f1 - 8 * f2 + 8 * f3 - f4) / (12 * step);
  }
  const fp = f(x + step);
  const fm = f(x - step);
  if (Number.isFinite(fp) && Number.isFinite(fm)) {
    return (fp - fm) / (2 * step);
  }
  return NaN;
}

/**
 * Composite Simpson's rule for accurate definite integration (handles sign flips smoothly).
 */
export function integrateSimpson(
  f: (x: number) => number,
  a: number,
  b: number,
  subintervals = 200
): number {
  if (a === b) return 0;
  const n = subintervals % 2 === 0 ? subintervals : subintervals + 1;
  const h = (b - a) / n;
  let sum = 0;

  for (let i = 0; i <= n; i++) {
    const x = a + i * h;
    const val = f(x);
    if (!Number.isFinite(val)) continue;
    if (i === 0 || i === n) {
      sum += val;
    } else if (i % 2 === 1) {
      sum += 4 * val;
    } else {
      sum += 2 * val;
    }
  }
  return (sum * h) / 3;
}

/**
 * Compute Riemann sum partitions + exact value + absolute/relative errors.
 */
export function computeRiemannSum(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number,
  method: RiemannMethod
): RiemannResult {
  const safeN = Math.max(1, Math.min(200, Math.round(n)));
  const dx = (b - a) / safeN;
  const partitions: RiemannRect[] = [];
  let approximation = 0;

  for (let i = 0; i < safeN; i++) {
    const x0 = a + i * dx;
    const x1 = x0 + dx;
    const hL = Number.isFinite(f(x0)) ? f(x0) : 0;
    const hR = Number.isFinite(f(x1)) ? f(x1) : 0;

    let sampleX = x0;
    let sampleHeight = hL;
    let area = 0;

    if (method === 'left') {
      sampleX = x0;
      sampleHeight = hL;
      area = hL * dx;
    } else if (method === 'right') {
      sampleX = x1;
      sampleHeight = hR;
      area = hR * dx;
    } else if (method === 'midpoint') {
      sampleX = (x0 + x1) / 2;
      const hM = Number.isFinite(f(sampleX)) ? f(sampleX) : 0;
      sampleHeight = hM;
      area = hM * dx;
    } else {
      sampleX = (x0 + x1) / 2;
      sampleHeight = (hL + hR) / 2;
      area = sampleHeight * dx;
    }

    approximation += area;
    partitions.push({
      x0,
      x1,
      width: dx,
      heightLeft: hL,
      heightRight: hR,
      sampleX,
      sampleHeight,
      area,
    });
  }

  const exact = integrateSimpson(f, a, b, Math.max(200, safeN * 4));
  const absoluteError = Math.abs(approximation - exact);
  const denom = Math.max(Math.abs(exact), 1e-6);
  const relativeErrorPercent =
    Math.abs(exact) < 1e-6 ? (absoluteError < 1e-6 ? 0 : 100) : (absoluteError / denom) * 100;

  return {
    method,
    a,
    b,
    n: safeN,
    dx,
    approximation,
    exact,
    absoluteError,
    relativeErrorPercent,
    partitions,
  };
}

/**
 * Trace gradient descent path along -∇f from (startX, startY).
 */
export function computeGradientDescentPath(
  fn: CompiledFunction2D,
  startX: number,
  startY: number,
  learningRate: number,
  steps: number,
  bounds: number = 4
): GradientStep[] {
  const path: GradientStep[] = [];
  let x = startX;
  let y = startY;

  for (let i = 0; i <= steps; i++) {
    const z = fn.evaluate(x, y);
    const g = fn.evaluateGradient(x, y);
    path.push({
      step: i,
      x,
      y,
      z: Number.isFinite(z) ? z : 0,
      dx: Number.isFinite(g.dx) ? g.dx : 0,
      dy: Number.isFinite(g.dy) ? g.dy : 0,
      gradMag: Number.isFinite(g.magnitude) ? g.magnitude : 0,
    });

    if (!Number.isFinite(g.dx) || !Number.isFinite(g.dy) || g.magnitude < 1e-4) {
      break;
    }

    // Gentle step clamp to avoid exploding on steep walls
    const maxMove = 0.25;
    const stepX = Math.max(-maxMove, Math.min(maxMove, learningRate * g.dx));
    const stepY = Math.max(-maxMove, Math.min(maxMove, learningRate * g.dy));

    x = Math.max(-bounds, Math.min(bounds, x - stepX));
    y = Math.max(-bounds, Math.min(bounds, y - stepY));
  }

  return path;
}
