import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Sliders,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  ChallengeDefinition,
  ChallengeState,
  ExplanationMode,
  ModuleDefinition,
} from '@calculus-studio/curriculum';
import { parseAndValidate } from '@calculus-studio/math-engine';
import { KaTeXView } from './KaTeXView';
import { ChallengePanel } from './ChallengePanel';

interface InspectorPanelProps {
  module: ModuleDefinition;
  params: Record<string, number>;
  toggles: Record<string, boolean>;
  options: Record<string, string>;
  textParams: Record<string, string>;
  t: number;
  explanationMode: ExplanationMode;
  challenges: ChallengeDefinition[];
  completedChallenges: string[];
  theme: 'dark' | 'light';
  onChangeParam: (key: string, val: number) => void;
  onChangeToggle: (key: string, val: boolean) => void;
  onChangeOption: (key: string, val: string) => void;
  onChangeTextParam: (key: string, val: string) => void;
  onChangeExplanationMode: (mode: ExplanationMode) => void;
  onCompleteChallenge: (id: string) => void;
}

type TabId = 'controls' | 'learn' | 'challenges';

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  module,
  params,
  toggles,
  options,
  textParams,
  t,
  explanationMode,
  challenges,
  completedChallenges,
  theme,
  onChangeParam,
  onChangeToggle,
  onChangeOption,
  onChangeTextParam,
  onChangeExplanationMode,
  onCompleteChallenge,
}) => {
  const isDark = theme === 'dark';
  const [tab, setTab] = useState<TabId>('controls');

  const doneCount = challenges.filter((c) => completedChallenges.includes(c.id)).length;
  const challengeState: ChallengeState = { params, toggles, options, textParams, t };

  const formulaValidation = useMemo(() => {
    const out: Record<string, ReturnType<typeof parseAndValidate>> = {};
    for (const tp of module.textParams ?? []) {
      const allowed = module.id === 'mountain' ? ['x', 'y'] : ['x'];
      out[tp.key] = parseAndValidate(textParams[tp.key] ?? tp.defaultValue, allowed);
    }
    return out;
  }, [module, textParams]);

  const explanation = explanationMode === 'kid' ? module.kidMode : module.examMode;

  const tabBtn = (id: TabId, icon: React.ReactNode, label: string) => (
    <button
      onClick={() => setTab(id)}
      data-testid={`inspector-tab-${id}`}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
        tab === id
          ? 'bg-blue-600 text-white shadow-sm'
          : isDark
          ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          : 'text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  return (
    <aside
      className={`flex h-full w-full flex-col border-l lg:w-96 ${
        isDark
          ? 'border-slate-800 bg-slate-950/90 text-slate-100'
          : 'border-slate-200 bg-white text-slate-900'
      }`}
    >
      {/* Equation Header */}
      <div className={`border-b p-4 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
        <div className="flex items-center justify-between">
          <span
            className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
            style={{ backgroundColor: module.accentColor }}
          >
            Module 0{module.number} • {module.dimension}
          </span>
          <span className="text-[11px] font-medium text-slate-400">{module.difficulty}</span>
        </div>
        <h2 className="mt-2 text-base font-bold leading-tight">{module.title}</h2>

        <div
          className={`mt-2.5 overflow-x-auto rounded-xl border px-3 py-2 text-center text-sm ${
            isDark
              ? 'border-slate-800 bg-slate-900/90 text-slate-100'
              : 'border-slate-200 bg-slate-50 text-slate-900'
          }`}
        >
          <KaTeXView math={module.equationLatex} displayMode={false} />
          <div className={`mt-1 border-t pt-1 text-xs ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
            <KaTeXView math={module.secondaryLatex} />
          </div>
        </div>

        {/* Tab Bar */}
        <div
          className={`mt-3 flex gap-1 rounded-xl p-1 ${
            isDark ? 'bg-slate-900' : 'bg-slate-100'
          }`}
        >
          {tabBtn('controls', <Sliders className="h-3.5 w-3.5" />, 'Controls')}
          {tabBtn('learn', <BookOpen className="h-3.5 w-3.5" />, 'Explain')}
          {tabBtn(
            'challenges',
            <Trophy className="h-3.5 w-3.5" />,
            `${doneCount}/${challenges.length}`
          )}
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="studio-scroll flex-1 overflow-y-auto p-4">
        {tab === 'controls' && (
          <div className="space-y-5">
            {/* Editable Formulas (3D Modules) */}
            {(module.textParams ?? []).map((tp) => {
              const val = textParams[tp.key] ?? tp.defaultValue;
              const check = formulaValidation[tp.key];
              return (
                <div key={tp.key} className="space-y-2">
                  <label className="text-xs font-semibold">{tp.label}</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => onChangeTextParam(tp.key, e.target.value)}
                      placeholder={tp.placeholder}
                      className={`w-full rounded-xl border px-3 py-2 pr-8 font-mono text-xs outline-none transition ${
                        check && !check.valid
                          ? 'border-rose-500 bg-rose-500/5'
                          : isDark
                          ? 'border-slate-700 bg-slate-900 focus:border-blue-500'
                          : 'border-slate-300 bg-slate-50 focus:border-blue-500'
                      }`}
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
                      {check?.valid ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-rose-500" />
                      )}
                    </span>
                  </div>
                  {check && !check.valid && (
                    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-[11px] text-rose-300">
                      <div className="font-semibold">{check.error}</div>
                      {check.hint && <div className="mt-0.5 text-rose-200/80">{check.hint}</div>}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {tp.presets.map((pr) => (
                      <button
                        key={pr.label}
                        onClick={() => onChangeTextParam(tp.key, pr.value)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          val === pr.value
                            ? 'bg-blue-600 text-white'
                            : isDark
                            ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Option Pickers (e.g. Riemann Method / Revolution Axis) */}
            {(module.options ?? []).map((opt) => (
              <div key={opt.key} className="space-y-1.5">
                <label className="text-xs font-semibold">{opt.label}</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {opt.choices.map((ch) => {
                    const active = (options[opt.key] ?? opt.defaultValue) === ch.value;
                    return (
                      <button
                        key={ch.value}
                        onClick={() => onChangeOption(opt.key, ch.value)}
                        data-testid={`opt-${opt.key}-${ch.value}`}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'border-blue-500 bg-blue-600/20 text-blue-400'
                            : isDark
                            ? 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Numeric Parameter Sliders */}
            <div className="space-y-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Parameters
              </div>
              {module.parameters.map((p) => {
                const value = params[p.key] ?? p.defaultValue;
                return (
                  <div key={p.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-xs font-medium">
                        <span>{p.label}</span>
                        <span className="text-blue-400">
                          <KaTeXView math={p.symbolLatex} />
                        </span>
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={Number(value.toFixed(3))}
                          min={p.min}
                          max={p.max}
                          step={p.step}
                          data-testid={`param-input-${p.key}`}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            if (Number.isFinite(next)) {
                              onChangeParam(p.key, Math.max(p.min, Math.min(p.max, next)));
                            }
                          }}
                          className={`w-16 rounded-md border px-1.5 py-0.5 text-right font-mono text-xs outline-none ${
                            isDark
                              ? 'border-slate-700 bg-slate-900 text-slate-100 focus:border-blue-500'
                              : 'border-slate-300 bg-slate-50 text-slate-900 focus:border-blue-500'
                          }`}
                        />
                        {p.unit && <span className="w-8 text-[10px] text-slate-400">{p.unit}</span>}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={p.min}
                      max={p.max}
                      step={p.step}
                      value={value}
                      data-testid={`param-slider-${p.key}`}
                      onChange={(e) => onChangeParam(p.key, Number(e.target.value))}
                      className={`studio-slider w-full ${isDark ? 'bg-slate-800' : 'bg-slate-300'}`}
                    />
                    <p className="text-[10px] leading-snug text-slate-400">{p.description}</p>
                  </div>
                );
              })}
            </div>

            {/* Visual Overlays Toggles */}
            <div className="space-y-2 border-t border-slate-700/30 pt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Visual Layers
              </div>
              {module.toggles.map((tg) => {
                const checked = toggles[tg.key] ?? tg.defaultValue;
                return (
                  <button
                    key={tg.key}
                    onClick={() => onChangeToggle(tg.key, !checked)}
                    data-testid={`toggle-${tg.key}`}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition ${
                      checked
                        ? isDark
                          ? 'border-blue-500/40 bg-blue-500/10'
                          : 'border-blue-300 bg-blue-50'
                        : isDark
                        ? 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">{tg.label}</div>
                      <div className="text-[10px] text-slate-400">{tg.description}</div>
                    </div>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition ${
                        checked ? 'bg-blue-600' : isDark ? 'bg-slate-700' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow transition ${
                          checked ? 'translate-x-4' : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'learn' && (
          <div className="space-y-4">
            {/* Kid Mode vs Exam Mode Switch */}
            <div
              className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${
                isDark ? 'bg-slate-900' : 'bg-slate-100'
              }`}
            >
              <button
                onClick={() => onChangeExplanationMode('kid')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  explanationMode === 'kid'
                    ? 'bg-emerald-600 text-white'
                    : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Kid Mode
              </button>
              <button
                onClick={() => onChangeExplanationMode('exam')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  explanationMode === 'exam'
                    ? 'bg-indigo-600 text-white'
                    : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                Exam Mode
              </button>
            </div>

            <div
              className={`rounded-2xl border p-4 ${
                isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <h3 className="text-sm font-bold">{explanation.headline}</h3>
              <p className={`mt-2 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {explanation.summary}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                What This Means
              </h4>
              {explanation.analogies.map((item, i) => (
                <div
                  key={i}
                  className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                    isDark
                      ? 'border-slate-800 bg-slate-900/50 text-slate-300'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Key Takeaways
              </h4>
              <ul className="space-y-1.5">
                {explanation.keyTakeaways.map((kt, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs leading-relaxed">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: module.accentColor }}
                    />
                    <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{kt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === 'challenges' && (
          <ChallengePanel
            challenges={challenges}
            challengeState={challengeState}
            completedIds={completedChallenges}
            onComplete={onCompleteChallenge}
            theme={theme}
          />
        )}
      </div>
    </aside>
  );
};
