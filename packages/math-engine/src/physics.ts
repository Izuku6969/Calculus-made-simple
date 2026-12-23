import { compileFunction1D, integrateSimpson } from './calculus';
import type {
  CoolingState,
  LogisticState,
  MotionState,
  PendulumState,
  RevolutionMetrics,
  SolubilityState,
  TankState,
} from './types';

/**
 * Module 1: 1D Kinematics — Motion & Road Trip
 * s(t) = s0 + v0*t + 0.5*a0*t^2 + jerkBoost*sin(omega*t)
 */
export interface MotionParams {
  s0: number;
  v0: number;
  a0: number;
  oscillation: number;
}

export function evaluateMotion(t: number, p: MotionParams): MotionState {
  const omega = 1.2;
  const s =
    p.s0 +
    p.v0 * t +
    0.5 * p.a0 * t * t +
    p.oscillation * Math.sin(omega * t);
  const v =
    p.v0 +
    p.a0 * t +
    p.oscillation * omega * Math.cos(omega * t);
  const a =
    p.a0 -
    p.oscillation * omega * omega * Math.sin(omega * t);
  return { t, s, v, a };
}

/**
 * Module 2: Newton's Law of Cooling — Cooling Coffee
 * T(t) = T_env + (T_0 - T_env) * exp(-k * t)
 */
export interface CoolingParams {
  t0: number;
  tEnv: number;
  k: number;
}

export function evaluateCooling(t: number, p: CoolingParams): CoolingState {
  const safeT = Math.max(0, t);
  const delta = p.t0 - p.tEnv;
  const expFactor = Math.exp(-p.k * safeT);
  const T = p.tEnv + delta * expFactor;
  const dTdt = -p.k * delta * expFactor;
  const maxRate = Math.max(Math.abs(p.k * delta), 1e-6);
  const steamIntensity =
    T > p.tEnv + 2 ? Math.min(1, Math.abs(dTdt) / Math.max(maxRate * 0.6, 2)) : 0;
  const normalizedHeat = Math.max(0, Math.min(1, (T - 10) / 90));
  return { t: safeT, T, dTdt, steamIntensity, normalizedHeat };
}

/**
 * Module 3: Dissolving Sugar & Solubility Kinetics
 * First-order Noyes-Whitney style dissolution:
 * dC/dt = k * (C_sat - C)  =>  C(t) = C_sat - (C_sat - C0) * exp(-k * t)
 */
export interface SolubilityParams {
  c0: number;
  cSat: number;
  k: number;
}

export function evaluateSolubility(t: number, p: SolubilityParams): SolubilityState {
  const safeT = Math.max(0, t);
  const effectiveC0 = Math.min(p.c0, p.cSat);
  const gap = p.cSat - effectiveC0;
  const expFactor = Math.exp(-p.k * safeT);
  const C = p.cSat - gap * expFactor;
  const dCdt = p.k * (p.cSat - C);
  const saturationRatio = p.cSat > 0 ? Math.max(0, Math.min(1, C / p.cSat)) : 1;
  const undissolvedFraction = Math.max(0, Math.min(1, expFactor));
  return { t: safeT, C, dCdt, undissolvedFraction, saturationRatio };
}

/**
 * Module 4: Filling & Draining a Tank (Integrals & Riemann Sums)
 * Flow rate r(t) = inflow - outflow * cos(freq * t) - drainBias
 */
export interface TankParams {
  inflow: number;
  amplitude: number;
  frequency: number;
  drainRate: number;
  initialVolume: number;
  capacity: number;
}

export function tankRateFunction(p: TankParams): (t: number) => number {
  return (t: number) => p.inflow + p.amplitude * Math.sin(p.frequency * t) - p.drainRate;
}

export function evaluateTank(t: number, p: TankParams): TankState {
  const safeT = Math.max(0, t);
  const rateFn = tankRateFunction(p);
  const rate = rateFn(safeT);
  // Closed-form exact integral from 0 to t
  const netLinear = (p.inflow - p.drainRate) * safeT;
  const oscIntegral =
    Math.abs(p.frequency) > 1e-6
      ? (p.amplitude / p.frequency) * (1 - Math.cos(p.frequency * safeT))
      : 0;
  const rawVolume = p.initialVolume + netLinear + oscIntegral;
  const isOverflowing = rawVolume > p.capacity;
  const isEmpty = rawVolume < 0;
  const volume = Math.max(0, Math.min(p.capacity, rawVolume));
  const fillFraction = p.capacity > 0 ? volume / p.capacity : 0;
  return { t: safeT, rate, volume, fillFraction, isOverflowing, isEmpty };
}

/**
 * Module 5: Pendulum & Simple Harmonic Motion (Chain Rule & Trig Derivatives)
 * x(t) = A * cos(omega * t + phase) * exp(-damping * t)
 */
export interface PendulumParams {
  amplitude: number;
  omega: number;
  phase: number;
  damping: number;
}

export function evaluatePendulum(t: number, p: PendulumParams): PendulumState {
  const safeT = Math.max(0, t);
  const env = Math.exp(-p.damping * safeT);
  const angle = p.omega * safeT + p.phase;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const x = p.amplitude * env * cosA;
  // Product + chain rule: dx/dt = -A * e^(-bt) * (b*cos + omega*sin)
  const v = -p.amplitude * env * (p.damping * cosA + p.omega * sinA);
  // Second derivative d2x/dt2
  const a =
    p.amplitude *
    env *
    ((p.damping * p.damping - p.omega * p.omega) * cosA + 2 * p.damping * p.omega * sinA);

  // Interpret displacement x as angle theta (radians scaled gently for visual swing)
  const theta = Math.max(-1.35, Math.min(1.35, x * 0.45));
  const kinetic = 0.5 * v * v;
  const potential = 0.5 * p.omega * p.omega * x * x;
  return {
    t: safeT,
    x,
    v,
    a,
    theta,
    energy: {
      kinetic,
      potential,
      total: kinetic + potential,
    },
  };
}

/**
 * Module 6: Population Growth & Epidemic Curve (Logistic ODE)
 * dP/dt = r * P * (1 - P / K)
 * Exact solution: P(t) = K / (1 + ((K - P0) / P0) * exp(-r * t))
 */
export interface LogisticParams {
  p0: number;
  k: number;
  r: number;
}

export function evaluateLogistic(t: number, p: LogisticParams): LogisticState {
  const safeT = Math.max(0, t);
  const safeP0 = Math.max(1, Math.min(p.p0, p.k * 1.5));
  const safeK = Math.max(10, p.k);
  const ratio = (safeK - safeP0) / safeP0;
  const expTerm = Math.exp(-p.r * safeT);
  const P = safeK / (1 + ratio * expTerm);
  const dPdt = p.r * P * (1 - P / safeK);
  const growthRatio = Math.max(0, Math.min(1.5, P / safeK));
  const inflectionTime =
    p.r > 1e-6 && safeP0 < safeK ? Math.log(ratio) / p.r : 0;
  return {
    t: safeT,
    P,
    dPdt,
    growthRatio,
    inflectionTime: Math.max(0, inflectionTime),
    isPastInflection: P >= safeK * 0.5,
  };
}

/**
 * Module 7: Solids of Revolution volume & surface area metrics
 */
export function computeRevolutionMetrics(
  expr: string,
  a: number,
  b: number,
  nSlices: number,
  axis: 'x' | 'y'
): RevolutionMetrics | null {
  const compiled = compileFunction1D(expr, 'x');
  if (!compiled.fn) return null;
  const f = compiled.fn.evaluate;
  const fd = compiled.fn.evaluateDerivative;

  const safeA = Math.min(a, b - 0.1);
  const safeB = Math.max(b, safeA + 0.1);
  const n = Math.max(1, Math.min(120, Math.round(nSlices)));
  const dx = (safeB - safeA) / n;

  // Exact volume via high-order Simpson's rule
  const volumeExact =
    axis === 'x'
      ? Math.PI * integrateSimpson((x) => {
          const y = f(x);
          return Number.isFinite(y) ? y * y : 0;
        }, safeA, safeB, 240)
      : 2 *
        Math.PI *
        integrateSimpson((x) => {
          const y = f(x);
          return Number.isFinite(y) ? Math.abs(x * y) : 0;
        }, safeA, safeB, 240);

  // Discrete slice approximation (disk/shell midpoint sum)
  let volumeApprox = 0;
  for (let i = 0; i < n; i++) {
    const xm = safeA + (i + 0.5) * dx;
    const ym = f(xm);
    if (!Number.isFinite(ym)) continue;
    if (axis === 'x') {
      volumeApprox += Math.PI * ym * ym * dx;
    } else {
      volumeApprox += 2 * Math.PI * Math.abs(xm * ym) * dx;
    }
  }

  // Lateral surface area approximation around axis
  const surfaceAreaApprox =
    axis === 'x'
      ? 2 *
        Math.PI *
        integrateSimpson((x) => {
          const y = Math.abs(f(x));
          const dy = fd(x);
          return Number.isFinite(y) && Number.isFinite(dy)
            ? y * Math.sqrt(1 + dy * dy)
            : 0;
        }, safeA, safeB, 200)
      : 2 *
        Math.PI *
        integrateSimpson((x) => {
          const r = Math.abs(x);
          const dy = fd(x);
          return Number.isFinite(dy) ? r * Math.sqrt(1 + dy * dy) : 0;
        }, safeA, safeB, 200);

  const relativeErrorPercent =
    Math.abs(volumeExact) > 1e-6
      ? (Math.abs(volumeApprox - volumeExact) / Math.abs(volumeExact)) * 100
      : 0;

  return {
    axis,
    a: safeA,
    b: safeB,
    volumeExact,
    volumeApprox,
    surfaceAreaApprox,
    relativeErrorPercent,
  };
}
