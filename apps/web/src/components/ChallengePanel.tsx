import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, ChevronDown, ChevronUp, Lightbulb, Target } from 'lucide-react';
import type { ChallengeDefinition, ChallengeState } from '@calculus-studio/curriculum';

interface ChallengePanelProps {
  challenges: ChallengeDefinition[];
  challengeState: ChallengeState;
  completedIds: string[];
  onComplete: (id: string) => void;
  theme: 'dark' | 'light';
}

export const ChallengePanel: React.FC<ChallengePanelProps> = ({
  challenges,
  challengeState,
  completedIds,
  onComplete,
  theme,
}) => {
  const isDark = theme === 'dark';
  const [expandedHint, setExpandedHint] = useState<string | null>(null);

  // Auto-mark newly passed challenges in real time
  useEffect(() => {
    for (const ch of challenges) {
      if (!completedIds.includes(ch.id)) {
        const res = ch.validate(challengeState);
        if (res.passed) onComplete(ch.id);
      }
    }
  }, [challenges, challengeState, completedIds, onComplete]);

  return (
    <div className="space-y-3">
      {challenges.map((ch) => {
        const res = ch.validate(challengeState);
        const alreadyDone = completedIds.includes(ch.id);
        const isDone = alreadyDone || res.passed;
        const hintOpen = expandedHint === ch.id;

        return (
          <div
            key={ch.id}
            data-testid={`challenge-${ch.id}`}
            className={`rounded-xl border p-3 transition ${
              isDone
                ? isDark
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-emerald-300 bg-emerald-50'
                : isDark
                ? 'border-slate-800 bg-slate-900/70'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {isDone ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                ) : (
                  <Target className="h-4 w-4 shrink-0 text-blue-500" />
                )}
                <h4 className="text-xs font-semibold">{ch.title}</h4>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  isDone
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : isDark
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isDone ? ch.badgeName : ch.difficulty}
              </span>
            </div>

            <p className={`mt-1.5 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {ch.prompt}
            </p>

            {/* Live Progress Bar */}
            <div className="mt-2.5">
              <div className="mb-1 flex items-center justify-between font-mono text-[10px]">
                <span className={isDone ? 'text-emerald-400' : isDark ? 'text-slate-400' : 'text-slate-500'}>
                  {res.currentValueLabel}
                </span>
                <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>
                  Goal: {res.targetLabel}
                </span>
              </div>
              <div className={`h-1.5 w-full overflow-hidden rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isDone ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${Math.round(res.progress * 100)}%` }}
                />
              </div>
            </div>

            <p
              className={`mt-2 text-[11px] leading-snug ${
                isDone ? 'text-emerald-400 font-medium' : isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {isDone && (
                <Award className="mr-1 inline h-3.5 w-3.5 align-text-bottom text-amber-400" />
              )}
              {res.feedback}
            </p>

            {!isDone && (
              <button
                onClick={() => setExpandedHint(hintOpen ? null : ch.id)}
                className={`mt-2 flex items-center gap-1 text-[11px] font-medium transition ${
                  isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-500'
                }`}
              >
                <Lightbulb className="h-3 w-3" />
                <span>{hintOpen ? 'Hide hint' : 'Show hint'}</span>
                {hintOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            )}
            {hintOpen && !isDone && (
              <div
                className={`mt-1.5 rounded-lg border p-2 text-[11px] ${
                  isDark
                    ? 'border-blue-500/20 bg-blue-500/10 text-blue-200'
                    : 'border-blue-200 bg-blue-50 text-blue-800'
                }`}
              >
                {ch.hint}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
