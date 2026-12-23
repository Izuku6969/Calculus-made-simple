import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Bookmark,
  Box,
  Clock,
  FlaskConical,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  getChallengesForModule,
  MODULES,
  type Difficulty,
  type ModuleId,
  type TopicCategory,
} from '@calculus-studio/curriculum';
import { MiniPreview } from './MiniPreview';
import { KaTeXView } from './KaTeXView';

interface DashboardProps {
  theme: 'dark' | 'light';
  completedChallenges: string[];
  bookmarks: ModuleId[];
  lastModuleId: ModuleId | null;
  onOpenModule: (id: ModuleId) => void;
  onOpenSandbox: () => void;
  onToggleBookmark: (id: ModuleId) => void;
}

const CATEGORIES: ('All' | TopicCategory)[] = [
  'All',
  'Derivatives',
  'Integrals',
  'Diff Eq',
  'Multivariable',
];
const DIFFICULTIES: ('All' | Difficulty)[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export const Dashboard: React.FC<DashboardProps> = ({
  theme,
  completedChallenges,
  bookmarks,
  lastModuleId,
  onOpenModule,
  onOpenSandbox,
  onToggleBookmark,
}) => {
  const isDark = theme === 'dark';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | TopicCategory>('All');
  const [difficulty, setDifficulty] = useState<'All' | Difficulty>('All');

  const totalChallenges = MODULES.reduce(
    (sum, m) => sum + getChallengesForModule(m.id).length,
    0
  );
  const overallPct = Math.round((completedChallenges.length / Math.max(1, totalChallenges)) * 100);
  const continueModule = MODULES.find((m) => m.id === lastModuleId) ?? MODULES[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MODULES.filter((m) => {
      if (category !== 'All' && m.category !== category) return false;
      if (difficulty !== 'All' && m.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.subtitle.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [query, category, difficulty]);

  return (
    <div className="studio-scroll h-full overflow-y-auto px-5 py-6 md:px-8">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* Hero Banner */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className={`relative overflow-hidden rounded-3xl border p-6 md:p-8 ${
            isDark
              ? 'border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/60'
              : 'border-slate-200 bg-gradient-to-br from-white via-blue-50/50 to-cyan-50/70'
          }`}
        >
          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-400">
                <Sparkles className="h-3.5 w-3.5" />
                100% Offline • Interactive 2D & 3D Calculus Studio
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">
                See Every Equation Move in Real Time
              </h1>
              <p className={`mt-2 text-sm leading-relaxed md:text-base ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Drag sliders, scrub time, roll hikers down gradients, and sculpt 3D solids of
                revolution—paired with Kid Mode intuition and Exam Mode rigor.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  onClick={() => onOpenModule(continueModule.id)}
                  data-testid="continue-learning-btn"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:bg-blue-500"
                >
                  Continue: {continueModule.shortTitle}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={onOpenSandbox}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                    isDark
                      ? 'border-slate-700 bg-slate-800/70 text-slate-100 hover:bg-slate-800'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <FlaskConical className="h-4 w-4 text-cyan-400" />
                  Equation Sandbox
                </button>
              </div>
            </div>

            {/* Mastery Overview Card */}
            <div
              className={`w-full shrink-0 rounded-2xl border p-5 lg:w-72 ${
                isDark
                  ? 'border-slate-800 bg-slate-950/70'
                  : 'border-slate-200 bg-white/85'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Studio Mastery
                </span>
                <Award className="h-5 w-5 text-amber-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold">{overallPct}%</span>
                <span className="text-xs text-slate-400">
                  ({completedChallenges.length}/{totalChallenges} badges)
                </span>
              </div>
              <div className={`mt-3 h-2 overflow-hidden rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Complete guided hands-on challenges inside every module to unlock mastery badges locally.
              </p>
            </div>
          </div>
        </motion.section>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search modules, topics, equations..."
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 ${
                isDark
                  ? 'border-slate-800 bg-slate-900 text-slate-100 placeholder:text-slate-500'
                  : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  category === cat
                    ? 'bg-blue-600 text-white'
                    : isDark
                    ? 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                    : 'bg-slate-200/80 text-slate-700 hover:bg-slate-300/70'
                }`}
              >
                {cat}
              </button>
            ))}

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'All' | Difficulty)}
              className={`rounded-full border px-3 py-1 text-xs font-medium outline-none ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-200'
                  : 'border-slate-300 bg-white text-slate-800'
              }`}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Levels' : d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Module Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((mod, idx) => {
            const modCh = getChallengesForModule(mod.id);
            const doneCount = modCh.filter((c) => completedChallenges.includes(c.id)).length;
            const pct = Math.round((doneCount / modCh.length) * 100);
            const bookmarked = bookmarks.includes(mod.id);

            return (
              <motion.article
                key={mod.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.035, duration: 0.28 }}
                data-testid={`module-card-${mod.id}`}
                onClick={() => onOpenModule(mod.id)}
                className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border transition hover:-translate-y-0.5 hover:shadow-xl ${
                  isDark
                    ? 'border-slate-800 bg-slate-900/80 hover:border-slate-600'
                    : 'border-slate-200 bg-white hover:border-blue-300'
                }`}
              >
                {/* Live Mini Preview */}
                <div
                  className={`relative h-28 border-b p-3 ${
                    isDark ? 'border-slate-800 bg-slate-950/80' : 'border-slate-100 bg-slate-50'
                  }`}
                >
                  <MiniPreview moduleId={mod.id} accent={mod.accentColor} />
                  <div className="absolute left-3 top-2.5 flex items-center gap-1.5">
                    <span
                      className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                      style={{ backgroundColor: mod.accentColor }}
                    >
                      0{mod.number}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                        mod.dimension === '3D'
                          ? 'bg-pink-500/20 text-pink-400'
                          : isDark
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {mod.dimension === '3D' && <Box className="h-2.5 w-2.5" />}
                      {mod.dimension}
                    </span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmark(mod.id);
                    }}
                    aria-label="Bookmark module"
                    className={`absolute right-2.5 top-2.5 rounded-lg p-1.5 transition ${
                      bookmarked
                        ? 'text-amber-400'
                        : 'text-slate-500 opacity-0 hover:text-amber-400 group-hover:opacity-100'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" fill={bookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span className="text-blue-400">{mod.category}</span>
                    <span className="text-slate-400">{mod.difficulty}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold leading-snug group-hover:text-blue-400">
                    {mod.title}
                  </h3>
                  <p className={`mt-1 line-clamp-2 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {mod.subtitle}
                  </p>

                  {/* Mini equation */}
                  <div
                    className={`mt-3 overflow-x-auto rounded-lg px-2 py-1.5 text-[11px] ${
                      isDark ? 'bg-slate-950/70 text-slate-300' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <KaTeXView math={mod.equationLatex} />
                  </div>

                  {/* Progress footer */}
                  <div className="mt-auto pt-3">
                    <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {mod.estimatedMinutes} min
                      </span>
                      <span className="font-mono">
                        {doneCount}/{modCh.length} ({pct}%)
                      </span>
                    </div>
                    <div className={`h-1.5 overflow-hidden rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: mod.accentColor }}
                      />
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="py-16 text-center text-sm text-slate-400">
            No modules match your current search or filter. Try clearing the search box.
          </div>
        )}
      </div>
    </div>
  );
};
