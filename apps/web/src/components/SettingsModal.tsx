import React from 'react';
import { Keyboard, RotateCcw, Trash2, X } from 'lucide-react';
import type { ExplanationMode } from '@calculus-studio/curriculum';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  theme: 'dark' | 'light';
  onSetTheme: (t: 'dark' | 'light') => void;
  explanationMode: ExplanationMode;
  onSetMode: (m: ExplanationMode) => void;
  onResetProgress: () => void;
  completedCount: number;
  savedEqCount: number;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  theme,
  onSetTheme,
  explanationMode,
  onSetMode,
  onResetProgress,
  completedCount,
  savedEqCount,
}) => {
  if (!open) return null;
  const isDark = theme === 'dark';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
          isDark
            ? 'border-slate-800 bg-slate-900 text-slate-100'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Studio Preferences</h2>
          <button
            onClick={onClose}
            className={`rounded-lg p-1.5 ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Theme */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Appearance Theme
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(['dark', 'light'] as const).map((th) => (
                <button
                  key={th}
                  onClick={() => onSetTheme(th)}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium capitalize transition ${
                    theme === th
                      ? 'border-blue-500 bg-blue-600/15 text-blue-400'
                      : isDark
                      ? 'border-slate-700 hover:border-slate-600'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {th} Studio
                </button>
              ))}
            </div>
          </div>

          {/* Default Explanation Mode */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Default Explanation Style
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'kid', label: 'Kid Mode (Intuition)' },
                  { id: 'exam', label: 'Exam Mode (Formal)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => onSetMode(m.id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    explanationMode === m.id
                      ? 'border-blue-500 bg-blue-600/15 text-blue-400'
                      : isDark
                      ? 'border-slate-700 hover:border-slate-600'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Keyboard Shortcuts */}
          <div
            className={`rounded-xl border p-3.5 ${
              isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
              <Keyboard className="h-3.5 w-3.5 text-blue-400" />
              Keyboard Shortcuts
            </div>
            <div className="grid grid-cols-2 gap-y-1.5 text-xs">
              <span className="text-slate-400">Play / Pause</span>
              <span className="text-right font-mono">Space</span>
              <span className="text-slate-400">Reset Camera / Time</span>
              <span className="text-right font-mono">R</span>
              <span className="text-slate-400">Scrub Time</span>
              <span className="text-right font-mono">← / →</span>
              <span className="text-slate-400">Fine Scrub</span>
              <span className="text-right font-mono">Shift + ← / →</span>
            </div>
          </div>

          {/* Local Storage Summary & Reset */}
          <div className="flex items-center justify-between border-t border-slate-700/40 pt-4">
            <div className="text-xs text-slate-400">
              Offline storage: <strong className="text-slate-200">{completedCount}</strong> badges,{' '}
              <strong className="text-slate-200">{savedEqCount}</strong> saved equations
            </div>
            <button
              onClick={() => {
                onResetProgress();
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-2.5 py-1.5 text-xs font-medium text-rose-400 transition hover:bg-rose-500/15"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Reset Data
            </button>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
          >
            <RotateCcw className="hidden h-3.5 w-3.5" />
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
