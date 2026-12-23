import { describe, expect, it } from 'vitest';
import { normalizeExpression, parseAndValidate } from '../parser';

describe('math parser & safety sanitizer', () => {
  it('normalizes common user notation', () => {
    expect(normalizeExpression('f(x) = x² + 2×x − π')).toBe('x^2 + 2*x - pi');
    expect(normalizeExpression('ln(x) + |x - 1|')).toBe('log(x) + abs(x - 1)');
    expect(normalizeExpression('y = √(x) + 3')).toBe('sqrt(x) + 3');
  });

  it('validates safe expressions and extracts variables', () => {
    const r1 = parseAndValidate('sin(x) + 0.5*x^2', ['x']);
    expect(r1.valid).toBe(true);
    expect(r1.variables).toEqual(['x']);
    expect(r1.latex.length).toBeGreaterThan(0);

    const r2 = parseAndValidate('sin(x) * cos(y) + exp(-0.1*(x^2+y^2))', ['x', 'y']);
    expect(r2.valid).toBe(true);
    expect(r2.variables.sort()).toEqual(['x', 'y']);
  });

  it('rejects forbidden or dangerous tokens', () => {
    expect(parseAndValidate('import("fs")').valid).toBe(false);
    expect(parseAndValidate('evaluate("1+1")').valid).toBe(false);
    expect(parseAndValidate('x = 5').valid).toBe(false);
    expect(parseAndValidate('x; y').valid).toBe(false);
  });

  it('provides friendly hints on syntax errors', () => {
    const res = parseAndValidate('sin(2*x + 1', ['x']);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('parenthesis');
    expect(res.hint).toBeDefined();

    const trailing = parseAndValidate('x^2 +', ['x']);
    expect(trailing.valid).toBe(false);
    expect(trailing.error).toContain('operator');
  });
});
