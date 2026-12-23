import { describe, expect, it } from 'vitest';
import {
  computeRevolutionMetrics,
  evaluateCooling,
  evaluateLogistic,
  evaluateMotion,
  evaluatePendulum,
  evaluateSolubility,
  evaluateTank,
} from '../physics';

describe('physics & differential equation models', () => {
  it('evaluates 1D kinematics consistently', () => {
    const m = evaluateMotion(2, { s0: 1, v0: 3, a0: 2, oscillation: 0 });
    expect(m.s).toBeCloseTo(1 + 6 + 4, 6);
    expect(m.v).toBeCloseTo(3 + 4, 6);
    expect(m.a).toBeCloseTo(2, 6);
  });

  it('evaluates Newton cooling toward ambient temperature', () => {
    const start = evaluateCooling(0, { t0: 90, tEnv: 20, k: 0.1 });
    const later = evaluateCooling(10, { t0: 90, tEnv: 20, k: 0.1 });
    const far = evaluateCooling(200, { t0: 90, tEnv: 20, k: 0.1 });
    expect(start.T).toBeCloseTo(90, 6);
    expect(start.dTdt).toBeCloseTo(-7, 6);
    expect(later.T).toBeLessThan(start.T);
    expect(far.T).toBeCloseTo(20, 4);
  });

  it('evaluates solubility approaching saturation', () => {
    const s0 = evaluateSolubility(0, { c0: 0, cSat: 100, k: 0.2 });
    const sEnd = evaluateSolubility(60, { c0: 0, cSat: 100, k: 0.2 });
    expect(s0.C).toBeCloseTo(0, 6);
    expect(s0.dCdt).toBeCloseTo(20, 6);
    expect(sEnd.C).toBeCloseTo(100, 2);
  });

  it('evaluates tank cumulative integral volume accurately', () => {
    const t0 = evaluateTank(0, {
      inflow: 6,
      amplitude: 0,
      frequency: 1,
      drainRate: 2,
      initialVolume: 10,
      capacity: 100,
    });
    const t5 = evaluateTank(5, {
      inflow: 6,
      amplitude: 0,
      frequency: 1,
      drainRate: 2,
      initialVolume: 10,
      capacity: 100,
    });
    expect(t0.volume).toBeCloseTo(10, 6);
    expect(t5.volume).toBeCloseTo(30, 6);
  });

  it('evaluates harmonic pendulum derivatives & energy conservation', () => {
    const p0 = evaluatePendulum(0, { amplitude: 2, omega: 2, phase: 0, damping: 0 });
    const pQuarter = evaluatePendulum(Math.PI / 4, { amplitude: 2, omega: 2, phase: 0, damping: 0 });
    expect(p0.x).toBeCloseTo(2, 6);
    expect(p0.v).toBeCloseTo(0, 6);
    expect(pQuarter.x).toBeCloseTo(0, 5);
    expect(pQuarter.v).toBeCloseTo(-4, 5);
    expect(p0.energy.total).toBeCloseTo(pQuarter.energy.total, 4);
  });

  it('evaluates logistic growth inflection and carrying capacity plateau', () => {
    const params = { p0: 10, k: 200, r: 0.5 };
    const start = evaluateLogistic(0, params);
    const inflect = evaluateLogistic(start.inflectionTime, params);
    const late = evaluateLogistic(40, params);
    expect(inflect.P).toBeCloseTo(100, 4); // P = K/2 at inflection
    expect(late.P).toBeCloseTo(200, 2);
  });

  it('computes solid of revolution cylinder volume accurately', () => {
    // Rotating y = 2 from x = 0 to x = 3 around x-axis gives cylinder V = pi * 4 * 3 = 12*pi
    const metrics = computeRevolutionMetrics('2', 0, 3, 20, 'x');
    expect(metrics).not.toBeNull();
    expect(metrics!.volumeExact).toBeCloseTo(12 * Math.PI, 4);
    expect(metrics!.relativeErrorPercent).toBeLessThan(0.5);
  });
});
