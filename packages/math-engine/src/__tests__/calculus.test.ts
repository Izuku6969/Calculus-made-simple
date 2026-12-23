import { describe, expect, it } from 'vitest';
import {
  compileFunction1D,
  compileFunction2D,
  computeGradientDescentPath,
  computeRiemannSum,
  integrateSimpson,
  numericalDerivative,
} from '../calculus';

describe('symbolic & numerical calculus', () => {
  it('computes accurate 1D derivatives symbolically and numerically', () => {
    const { fn, error } = compileFunction1D('x^3 - 2*x + 5', 'x');
    expect(error).toBeUndefined();
    expect(fn).not.toBeNull();
    expect(fn!.evaluate(2)).toBeCloseTo(9, 6);
    expect(fn!.evaluateDerivative(2)).toBeCloseTo(10, 5); // 3x^2 - 2 at x=2 -> 10
    expect(fn!.evaluateSecondDerivative(2)).toBeCloseTo(12, 3); // 6x at x=2 -> 12
    expect(numericalDerivative((x) => Math.sin(x), Math.PI / 3)).toBeCloseTo(0.5, 6);
  });

  it('computes accurate 2D partial derivatives and gradients', () => {
    const { fn } = compileFunction2D('x^2 + 3*x*y + y^2');
    expect(fn).not.toBeNull();
    expect(fn!.evaluate(1, 2)).toBeCloseTo(11, 6);
    expect(fn!.evaluatePartialX(1, 2)).toBeCloseTo(8, 5); // 2x + 3y
    expect(fn!.evaluatePartialY(1, 2)).toBeCloseTo(7, 5); // 3x + 2y
    const grad = fn!.evaluateGradient(1, 2);
    expect(grad.magnitude).toBeCloseTo(Math.hypot(8, 7), 5);
  });

  it('computes Simpson definite integral accurately', () => {
    const area = integrateSimpson((x) => x * x, 0, 3, 200);
    expect(area).toBeCloseTo(9, 6);
    const sineArea = integrateSimpson((x) => Math.sin(x), 0, Math.PI, 200);
    expect(sineArea).toBeCloseTo(2, 6);
  });

  it('computes Riemann sums with shrinking error as n increases', () => {
    const f = (x: number) => x * x;
    const coarse = computeRiemannSum(f, 0, 2, 4, 'left');
    const fine = computeRiemannSum(f, 0, 2, 80, 'left');
    const mid = computeRiemannSum(f, 0, 2, 40, 'midpoint');
    const trap = computeRiemannSum(f, 0, 2, 40, 'trapezoid');

    expect(coarse.exact).toBeCloseTo(8 / 3, 5);
    expect(fine.relativeErrorPercent).toBeLessThan(coarse.relativeErrorPercent);
    expect(mid.relativeErrorPercent).toBeLessThan(0.1);
    expect(trap.relativeErrorPercent).toBeLessThan(0.2);
  });

  it('traces gradient descent strictly downhill on a convex bowl', () => {
    const { fn } = compileFunction2D('x^2 + y^2');
    expect(fn).not.toBeNull();
    const path = computeGradientDescentPath(fn!, 3, 2, 0.1, 40, 5);
    expect(path.length).toBeGreaterThan(10);
    expect(path[path.length - 1].z).toBeLessThan(path[0].z * 0.01);
  });
});
