import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Camera,
  CheckCircle2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  compileFunction1D,
  compileFunction2D,
  computeRiemannSum,
  type RiemannMethod,
} from '@calculus-studio/math-engine';
import { Sandbox2DVisualizer } from '@calculus-studio/visualizers-2d';
import { Sandbox3DVisualizer } from '@calculus-studio/visualizers-3d';
import { KaTeXView } from './KaTeXView';
import { exportCanvasPng } from '../lib/exportPng';
import type { SavedEquation } from '../types/app';

interface SandboxLabProps {
  theme: 'dark' | 'light';
  savedEquations: SavedEquation[];
  onSaveEquation: (eq: Omit<SavedEquation, 'id' | 'createdAt'>) => void;
  onDeleteEquation: (id: string) => void;
}

const PRESETS_2D = [
  { label: 'Cubic', expr: '0.2*x^3 - 1.5*x' },
  { label: 'Damped Wave', expr: '2.5*exp(-0.18*x)*sin(2*x)' },
  { label: 'Bell Curve', expr: '3*exp(-0.4*x^2)' },
  { label: 'Abs V', expr: 'abs(x - 1) - 1' },
];

const PRESETS_3D = [
  { label: 'Ripple', expr: '2.2*cos(1.6*sqrt(x^2 + y^2))*exp(-0.16*(x^2 + y^2))' },
  { label: 'Saddle', expr: '0.25*(x^2 - y^2)' },
  { label: 'Egg Crate', expr: 'sin(x)*cos(y)' },
  { label: 'Paraboloid', expr: '0.2*(x^2 + y^2) - 1.5' },
];

export const SandboxLab: React.FC<SandboxLabProps> = ({
  theme,
  savedEquations,
  onSaveEquation,
  onDeleteEquation,
}) => {
  const isDark = theme === 'dark';
  const [mode, setMode] = useState<'2D' | '3D'>('2D');
  const [expr2D, setExpr2D] = useState('0.2*x^3 - 1.5*x + sin(x)');
  const [expr3D, setExpr3D] = useState('sin(x)*cos(y) + 0.08*(x^2 + y^2)');
  const [eqName, setEqName] = useState('');

  // 2D Analysis options
  const [showDeriv, setShowDeriv] = useState(true);
  const [showDeriv2, setShowDeriv2] = useState(false);
  const [showTangent, setShowTangent] = useState(true);
  const [tangentX, setTangentX] = useState(1.0);
  const [showIntegral, setShowIntegral] = useState(false);
  const [intA, setIntA] = useState(-2);
  const [intB, setIntB] = useState(2);
  const [riemannN, setRiemannN] = useState(16);
  const [riemannMethod, setRiemannMethod] = useState<RiemannMethod>('midpoint');

  // 3D options
  const [wireframe, setWireframe] = useState(false);
  const [showContours, setShowContours] = useState(true);
  const [cameraResetKey, setCameraResetKey] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeExpr = mode === '2D' ? expr2D : expr3D;
  const compiled1D = useMemo(() => compileFunction1D(expr2D, 'x'), [expr2D]);
  const compiled2D = useMemo(() => compileFunction2D(expr3D), [expr3D]);
  const isValid = mode === '2D' ? Boolean(compiled1D.fn) : Boolean(compiled2D.fn);
  const errorMsg = mode === '2D' ? compiled1D.error : compiled2D.error;
  const hintMsg = mode === '2D' ? compiled1D.hint : compiled2D.hint;

  const integralInfo = useMemo(() => {
    if (mode !== '2D' || !compiled1D.fn || !showIntegral || intB <= intA) return null;
    return computeRiemannSum(compiled1D.fn.evaluate, intA, intB, riemannN, riemannMethod);
  }, [mode, compiled1D, showIntegral, intA, intB, riemannN, riemannMethod]);

  const handleSave = () => {
    if (!isValid) return;
    onSaveEquation({
      name: eqName.trim() || `${mode} Equation`,
      mode,
      expression: activeExpr,
    });
    setEqName('');
  };

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Main Viewport */}
      <div className="relative min-h-[300px] flex-1 overflow-hidden">
        {mode === '2D' ? (
          <Sandbox2DVisualizer
            expression={expr2D}
            xMin={-6}
            xMax={6}
            yMin={-5}
            yMax={5}
            showDerivative={showDeriv}
            showSecondDerivative={showDeriv2}
            showIntegral={showIntegral}
            integralA={intA}
            integralB={intB}
            riemannN={riemannN}
            riemannMethod={riemannMethod}
            tangentX={tangentX}
            showTangent={showTangent}
            theme={theme}
            onCanvasReady={(c) => {
              canvasRef.current = c;
            }}
          />
        ) : (
          <Sandbox3DVisualizer
            expression={expr3D}
            wireframe={wireframe}
            showContours={showContours}
            theme={theme}
            cameraResetKey={cameraResetKey}
            onCanvasReady={(c) => {
              canvasRef.current = c;
            }}
          />
        )}

        {/* Floating Viewport Actions */}
        <div className="absolute right-6 top-6 flex gap-2">
          {mode === '3D' && (
            <button
              onClick={() => setCameraResetKey((k) => k + 1)}
              title="Reset camera"
              className={`rounded-lg border p-2 backdrop-blur-md transition ${
                isDark
                  ? 'border-slate-700 bg-slate-900/75 text-slate-200 hover:bg-slate-800'
                  : 'border-slate-300 bg-white/85 text-slate-700 hover:bg-white'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => exportCanvasPng(canvasRef.current, `calculus-sandbox-${mode}.png`)}
            title="Export PNG"
            className={`rounded-lg border p-2 backdrop-blur-md transition ${
              isDark
                ? 'border-slate-700 bg-slate-900/75 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 bg-white/85 text-slate-700 hover:bg-white'
            }`}
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Right Equation Inspector */}
      <aside
        className={`studio-scroll h-[45vh] w-full shrink-0 overflow-y-auto border-l p-4 lg:h-full lg:w-96 ${
          isDark
            ? 'border-slate-800 bg-slate-950/90 text-slate-100'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="space-y-4">
          {/* 2D / 3D Switch */}
          <div className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${isDark ? 'bg-slate-900' : 'bg-slate-100'}`}>
            {(['2D', '3D'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                data-testid={`sandbox-mode-${m}`}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  mode === m
                    ? 'bg-blue-600 text-white shadow'
                    : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === '2D' ? '2D Curve f(x)' : '3D Surface f(x, y)'}
              </button>
            ))}
          </div>

          {/* Formula Input */}
          <div className="space-y-2">
            <label className="text-xs font-semibold">
              {mode === '2D' ? 'Enter y = f(x)' : 'Enter z = f(x, y)'}
            </label>
            <div className="relative">
              <input
                type="text"
                value={activeExpr}
                data-testid="sandbox-equation-input"
                onChange={(e) => (mode === '2D' ? setExpr2D(e.target.value) : setExpr3D(e.target.value))}
                placeholder={mode === '2D' ? 'sin(x) + 0.5*x^2' : 'sin(x)*cos(y)'}
                className={`w-full rounded-xl border px-3 py-2.5 pr-9 font-mono text-sm outline-none transition ${
                  !isValid
                    ? 'border-rose-500 bg-rose-500/5'
                    : isDark
                    ? 'border-slate-700 bg-slate-900 focus:border-blue-500'
                    : 'border-slate-300 bg-slate-50 focus:border-blue-500'
                }`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                {isValid ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-500" />
                )}
              </span>
            </div>

            {!isValid && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                <div className="font-semibold">{errorMsg}</div>
                {hintMsg && <div className="mt-0.5 text-[11px] opacity-85">{hintMsg}</div>}
              </div>
            )}

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5">
              {(mode === '2D' ? PRESETS_2D : PRESETS_3D).map((p) => (
                <button
                  key={p.label}
                  onClick={() => (mode === '2D' ? setExpr2D(p.expr) : setExpr3D(p.expr))}
                  className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                    activeExpr === p.expr
                      ? 'bg-blue-600 text-white'
                      : isDark
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Symbolic Calculus Output */}
          {isValid && mode === '2D' && compiled1D.fn && (
            <div className={`space-y-2 rounded-xl border p-3 text-xs ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-slate-50'}`}>
              <div className="overflow-x-auto">
                <span className="mr-2 font-semibold text-blue-400">f(x):</span>
                <KaTeXView math={compiled1D.fn.latex} />
              </div>
              {compiled1D.fn.derivativeLatex && (
                <div className="overflow-x-auto border-t border-slate-700/30 pt-2">
                  <span className="mr-2 font-semibold text-emerald-400">f'(x):</span>
                  <KaTeXView math={compiled1D.fn.derivativeLatex} />
                </div>
              )}
            </div>
          )}

          {isValid && mode === '3D' && compiled2D.fn && (
            <div className={`space-y-2 rounded-xl border p-3 text-xs ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-slate-50'}`}>
              <div className="overflow-x-auto">
                <span className="mr-2 font-semibold text-blue-400">f(x,y):</span>
                <KaTeXView math={compiled2D.fn.latex} />
              </div>
              {compiled2D.fn.dxLatex && (
                <div className="overflow-x-auto border-t border-slate-700/30 pt-1.5">
                  <span className="mr-2 font-semibold text-cyan-400">∂f/∂x:</span>
                  <KaTeXView math={compiled2D.fn.dxLatex} />
                </div>
              )}
              {compiled2D.fn.dyLatex && (
                <div className="overflow-x-auto border-t border-slate-700/30 pt-1.5">
                  <span className="mr-2 font-semibold text-purple-400">∂f/∂y:</span>
                  <KaTeXView math={compiled2D.fn.dyLatex} />
                </div>
              )}
            </div>
          )}

          {/* Mode-Specific Controls */}
          {mode === '2D' ? (
            <div className="space-y-3 border-t border-slate-700/30 pt-3">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={showDeriv} onChange={(e) => setShowDeriv(e.target.checked)} />
                  <span>Show f'(x)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={showDeriv2} onChange={(e) => setShowDeriv2(e.target.checked)} />
                  <span>Show f''(x)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={showTangent} onChange={(e) => setShowTangent(e.target.checked)} />
                  <span>Tangent line</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={showIntegral} onChange={(e) => setShowIntegral(e.target.checked)} />
                  <span>Definite ∫</span>
                </label>
              </div>

              {showTangent && (
                <div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span>Tangent point x₀</span>
                    <span>{tangentX.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-5}
                    max={5}
                    step={0.1}
                    value={tangentX}
                    onChange={(e) => setTangentX(Number(e.target.value))}
                    className={`studio-slider mt-1 w-full ${isDark ? 'bg-slate-800' : 'bg-slate-300'}`}
                  />
                </div>
              )}

              {showIntegral && (
                <div className={`space-y-2 rounded-xl border p-3 text-xs ${isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-50'}`}>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-slate-400">Lower a</span>
                      <input
                        type="number"
                        step={0.5}
                        value={intA}
                        onChange={(e) => setIntA(Number(e.target.value))}
                        className={`rounded border px-2 py-1 font-mono text-xs ${isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-300 bg-white'}`}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-slate-400">Upper b</span>
                      <input
                        type="number"
                        step={0.5}
                        value={intB}
                        onChange={(e) => setIntB(Number(e.target.value))}
                        className={`rounded border px-2 py-1 font-mono text-xs ${isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-300 bg-white'}`}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-slate-400">Slices n = {riemannN}</span>
                      <input
                        type="range"
                        min={2}
                        max={80}
                        value={riemannN}
                        onChange={(e) => setRiemannN(Number(e.target.value))}
                        className={`studio-slider mt-1 w-full ${isDark ? 'bg-slate-800' : 'bg-slate-300'}`}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-slate-400">Rule</span>
                      <select
                        value={riemannMethod}
                        onChange={(e) => setRiemannMethod(e.target.value as RiemannMethod)}
                        className={`rounded border px-1.5 py-1 text-xs ${isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-300 bg-white'}`}
                      >
                        <option value="left">Left</option>
                        <option value="right">Right</option>
                        <option value="midpoint">Midpoint</option>
                        <option value="trapezoid">Trapezoid</option>
                      </select>
                    </label>
                  </div>
                  {integralInfo && (
                    <div className="space-y-0.5 border-t border-slate-700/30 pt-2 font-mono text-[11px]">
                      <div>Exact ∫ = {integralInfo.exact.toFixed(4)}</div>
                      <div>Approx  = {integralInfo.approximation.toFixed(4)}</div>
                      <div className={integralInfo.relativeErrorPercent < 1 ? 'text-emerald-400' : 'text-amber-400'}>
                        Error   = {integralInfo.relativeErrorPercent.toFixed(2)}%
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex gap-4 border-t border-slate-700/30 pt-3 text-xs">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={showContours} onChange={(e) => setShowContours(e.target.checked)} />
                <span>Contour Map</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={wireframe} onChange={(e) => setWireframe(e.target.checked)} />
                <span>Wireframe</span>
              </label>
            </div>
          )}

          {/* Save to Local Library */}
          <div className="space-y-2 border-t border-slate-700/30 pt-3">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Save to Local Library
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={eqName}
                onChange={(e) => setEqName(e.target.value)}
                placeholder="Label (e.g. Exam Wave)"
                className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none ${
                  isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-300 bg-slate-50'
                }`}
              />
              <button
                onClick={handleSave}
                disabled={!isValid}
                className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-40"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                Save
              </button>
            </div>

            {/* Saved Equation Cards */}
            <div className="space-y-1.5 pt-1">
              {savedEquations.map((eq) => (
                <div
                  key={eq.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${
                    isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <button
                    onClick={() => {
                      setMode(eq.mode);
                      if (eq.mode === '2D') setExpr2D(eq.expression);
                      else setExpr3D(eq.expression);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-blue-500/20 px-1 py-0.5 font-mono text-[9px] font-bold text-blue-400">
                        {eq.mode}
                      </span>
                      <span className="truncate text-xs font-semibold">{eq.name}</span>
                    </div>
                    <div className="truncate font-mono text-[10px] text-slate-400">{eq.expression}</div>
                  </button>
                  <button
                    onClick={() => onDeleteEquation(eq.id)}
                    aria-label="Delete saved equation"
                    className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
