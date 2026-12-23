export interface ParseResult {
  valid: boolean;
  sanitized: string;
  latex: string;
  variables: string[];
  error?: string;
  hint?: string;
}

export interface EvalScope {
  [key: string]: number;
}

export interface CompiledFunction1D {
  expression: string;
  latex: string;
  evaluate: (x: number, extraScope?: EvalScope) => number;
  derivativeExpression: string | null;
  derivativeLatex: string | null;
  evaluateDerivative: (x: number, extraScope?: EvalScope) => number;
  evaluateSecondDerivative: (x: number, extraScope?: EvalScope) => number;
}

export interface CompiledFunction2D {
  expression: string;
  latex: string;
  evaluate: (x: number, y: number, extraScope?: EvalScope) => number;
  dxExpression: string | null;
  dyExpression: string | null;
  dxLatex: string | null;
  dyLatex: string | null;
  evaluatePartialX: (x: number, y: number, extraScope?: EvalScope) => number;
  evaluatePartialY: (x: number, y: number, extraScope?: EvalScope) => number;
  evaluateGradient: (
    x: number,
    y: number,
    extraScope?: EvalScope
  ) => { dx: number; dy: number; magnitude: number };
}

export type RiemannMethod = 'left' | 'right' | 'midpoint' | 'trapezoid';

export interface RiemannRect {
  x0: number;
  x1: number;
  width: number;
  heightLeft: number;
  heightRight: number;
  sampleX: number;
  sampleHeight: number;
  area: number;
}

export interface RiemannResult {
  method: RiemannMethod;
  a: number;
  b: number;
  n: number;
  dx: number;
  approximation: number;
  exact: number;
  absoluteError: number;
  relativeErrorPercent: number;
  partitions: RiemannRect[];
}

export interface MotionState {
  t: number;
  s: number;
  v: number;
  a: number;
}

export interface CoolingState {
  t: number;
  T: number;
  dTdt: number;
  steamIntensity: number;
  normalizedHeat: number;
}

export interface SolubilityState {
  t: number;
  C: number;
  dCdt: number;
  undissolvedFraction: number;
  saturationRatio: number;
}

export interface TankState {
  t: number;
  rate: number;
  volume: number;
  fillFraction: number;
  isOverflowing: boolean;
  isEmpty: boolean;
}

export interface PendulumState {
  t: number;
  x: number;
  v: number;
  a: number;
  theta: number;
  energy: {
    kinetic: number;
    potential: number;
    total: number;
  };
}

export interface LogisticState {
  t: number;
  P: number;
  dPdt: number;
  growthRatio: number;
  inflectionTime: number;
  isPastInflection: boolean;
}

export interface RevolutionMetrics {
  axis: 'x' | 'y';
  a: number;
  b: number;
  volumeExact: number;
  volumeApprox: number;
  surfaceAreaApprox: number;
  relativeErrorPercent: number;
}

export interface GradientStep {
  step: number;
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  gradMag: number;
}
