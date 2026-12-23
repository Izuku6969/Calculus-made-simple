import { create, all, type MathNode, type EvalFunction } from 'mathjs';
import type { ParseResult } from './types';

// Create an isolated mathjs instance so we can keep evaluation deterministic & safe.
const math = create(all, {});

// Strictly forbid mutating or dangerous constructs in user-typed formulas.
const FORBIDDEN_TOKENS = [
  'import',
  'createUnit',
  'evaluate',
  'parse',
  'simplify',
  'derivative',
  'compile',
  'resolve',
  'help',
  'constructor',
  'prototype',
  '__proto__',
  'window',
  'document',
  'globalThis',
  'process',
  'function',
];

const ALLOWED_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'sec',
  'csc',
  'cot',
  'asin',
  'acos',
  'atan',
  'atan2',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
  'exp',
  'log',
  'log10',
  'log2',
  'ln',
  'sqrt',
  'cbrt',
  'abs',
  'sign',
  'floor',
  'ceil',
  'round',
  'min',
  'max',
  'pow',
  'mod',
  'erf',
]);

const BUILTIN_CONSTANTS = new Set(['e', 'pi', 'tau', 'phi']);

/**
 * Normalize common human-friendly math input:
 * - Unicode superscripts/symbols (×, ÷, −, π, ², ³, etc.)
 * - `ln(...)` mapped to `log(...)` (natural log in mathjs)
 */
export function normalizeExpression(raw: string): string {
  let s = raw.trim();
  if (!s) return '';

  // Remove leading "y =", "f(x) =", "f(x,y) =", "z =", "r(t) ="
  s = s.replace(/^\s*(?:[a-zA-Z]\s*\(\s*[a-zA-Z,\s]+\s*\)|[yzsrYZSR])\s*=\s*/, '');

  // Replace unicode operators and symbols
  s = s
    .replace(/[−–—]/g, '-')
    .replace(/[×·⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/τ/g, 'tau')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁵/g, '^5')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√([a-zA-Z0-9.]+)/g, 'sqrt($1)');

  // Map ln( -> log( safely on word boundaries
  s = s.replace(/\bln\s*\(/g, 'log(');

  // Convert |expr| single vertical bars into abs(expr) carefully (non-nested pairs)
  let guard = 0;
  while (s.includes('|') && guard < 10) {
    const next = s.replace(/\|([^|]+)\|/g, 'abs($1)');
    if (next === s) break;
    s = next;
    guard++;
  }

  return s.trim();
}

/**
 * Friendly error hints for learners when parsing fails.
 */
function diagnoseParseError(expr: string, errMessage: string): { error: string; hint: string } {
  const openCount = (expr.match(/\(/g) ?? []).length;
  const closeCount = (expr.match(/\)/g) ?? []).length;
  if (openCount > closeCount) {
    return {
      error: `Missing ${openCount - closeCount} closing parenthesis ")".`,
      hint: 'Check that every "(" has a matching ")". Example: sin(2*x) + 1',
    };
  }
  if (closeCount > openCount) {
    return {
      error: `Extra ${closeCount - openCount} closing parenthesis ")".`,
      hint: 'Remove the unmatched ")" at the end or middle of your formula.',
    };
  }
  if (/[+\-*/^]\s*$/.test(expr)) {
    return {
      error: 'The expression ends with an operator.',
      hint: 'Add a number or variable after the last +, -, *, /, or ^.',
    };
  }
  if (errMessage.toLowerCase().includes('unexpected')) {
    return {
      error: 'Syntax error in expression.',
      hint: 'Use "*" for multiplication (like 2*x), "^" for powers (x^2), and standard functions like sin(x), cos(x), exp(x), sqrt(x).',
    };
  }
  return {
    error: errMessage || 'Could not parse mathematical expression.',
    hint: 'Try a formula like sin(x) + 0.5*x^2 or exp(-0.2*x)*cos(x).',
  };
}

/**
 * Validate and sanitize a mathematical expression AST.
 */
export function parseAndValidate(
  raw: string,
  allowedVars: string[] = ['x', 'y', 't', 'a', 'b', 'c', 'k', 'n', 'r', 'A', 'w', 'phi']
): ParseResult {
  const sanitized = normalizeExpression(raw);
  if (!sanitized) {
    return {
      valid: false,
      sanitized: '',
      latex: '',
      variables: [],
      error: 'Please enter a mathematical expression.',
      hint: 'Example: x^2 - 2*x + 1 or sin(x) * cos(y)',
    };
  }

  if (sanitized.length > 260) {
    return {
      valid: false,
      sanitized,
      latex: '',
      variables: [],
      error: 'Expression is too long (max 260 characters).',
      hint: 'Try simplifying your expression into fewer terms.',
    };
  }

  const lower = sanitized.toLowerCase();
  for (const token of FORBIDDEN_TOKENS) {
    const regex = new RegExp(`\\b${token.toLowerCase()}\\b`);
    if (regex.test(lower)) {
      return {
        valid: false,
        sanitized,
        latex: '',
        variables: [],
        error: `Unsupported keyword "${token}".`,
        hint: 'Only mathematical operators, numbers, variables, and standard functions are allowed.',
      };
    }
  }

  // Block assignments, semicolons, brackets, braces
  if (/[;[\]{}]/.test(sanitized)) {
    return {
      valid: false,
      sanitized,
      latex: '',
      variables: [],
      error: 'Unsupported syntax characters detected (; [ ] { }).',
      hint: 'Use parentheses ( ) for grouping terms.',
    };
  }

  let node: MathNode;
  try {
    node = math.parse(sanitized);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Parse error';
    const diagnosis = diagnoseParseError(sanitized, message);
    return {
      valid: false,
      sanitized,
      latex: '',
      variables: [],
      error: diagnosis.error,
      hint: diagnosis.hint,
    };
  }

  const foundVars = new Set<string>();
  let disallowedSymbol: string | null = null;
  let disallowedFunction: string | null = null;
  const allowedVarSet = new Set(allowedVars);

  node.traverse((n: MathNode, _path: string, parent: MathNode | null) => {
    if (n.type === 'AssignmentNode' || n.type === 'FunctionAssignmentNode') {
      disallowedSymbol = '=';
      return;
    }
    if (n.type === 'FunctionNode') {
      const fnName = (n as unknown as { fn?: { name?: string } }).fn?.name ?? '';
      if (fnName && !ALLOWED_FUNCTIONS.has(fnName)) {
        disallowedFunction = fnName;
      }
      return;
    }
    if (n.type === 'SymbolNode') {
      const symName = (n as unknown as { name: string }).name;
      const isFunctionCallName =
        parent?.type === 'FunctionNode' &&
        (parent as unknown as { fn?: { name?: string } }).fn?.name === symName;
      if (isFunctionCallName) return;
      if (BUILTIN_CONSTANTS.has(symName)) return;
      if (!allowedVarSet.has(symName)) {
        disallowedSymbol = symName;
      } else {
        foundVars.add(symName);
      }
    }
  });

  if (disallowedFunction) {
    return {
      valid: false,
      sanitized,
      latex: '',
      variables: [],
      error: `Unknown function "${disallowedFunction}".`,
      hint: 'Supported functions include sin, cos, tan, exp, ln/log, sqrt, abs, sinh, cosh, tanh, atan.',
    };
  }

  if (disallowedSymbol) {
    const allowedList = allowedVars.join(', ');
    return {
      valid: false,
      sanitized,
      latex: '',
      variables: [],
      error: `Unexpected variable or symbol "${disallowedSymbol}".`,
      hint: `Allowed variables in this mode: ${allowedList}. Check for missing "*" (e.g., 2*x instead of 2x).`,
    };
  }

  let latex = sanitized;
  try {
    latex = node.toTex({ parenthesis: 'auto', implicit: 'hide' });
    // Nicer natural log formatting
    latex = latex.replace(/\\log\s*\\left/g, '\\ln\\left').replace(/\\log\(/g, '\\ln(');
  } catch {
    latex = sanitized;
  }

  return {
    valid: true,
    sanitized,
    latex,
    variables: Array.from(foundVars),
  };
}

export function compileNode(expr: string): EvalFunction {
  return math.parse(expr).compile();
}

export function safeToTex(expr: string): string {
  try {
    return math
      .parse(expr)
      .toTex({ parenthesis: 'auto', implicit: 'hide' })
      .replace(/\\log/g, '\\ln');
  } catch {
    return expr;
  }
}

export function symbolicDerivative(expr: string, variable: string): string | null {
  try {
    const d = math.derivative(expr, variable);
    const simplified = math.simplify(d);
    return simplified.toString();
  } catch {
    return null;
  }
}

export { math };
