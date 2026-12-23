import React from 'react';
import {
  Compass,
  FlaskConical,
  Home,
  Moon,
  Settings,
  Sun,
  Award,
} from 'lucide-react';
import type { RouteView } from '../types/app';

interface NavbarProps {
  route: RouteView;
  onNavigate: (view: RouteView) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  completedCount: number;
  totalChallenges: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  route,
  onNavigate,
  theme,
  onToggleTheme,
  onOpenSettings,
  completedCount,
  totalChallenges,
}) => {
  const isDark = theme === 'dark';
  const navBtn = (active: boolean) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      active
        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
        : isDark
        ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
        : 'text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
    }`;

  return (
    <header
      className={`flex h-14 shrink-0 items-center justify-between border-b px-4 backdrop-blur-md ${
        isDark
          ? 'border-slate-800 bg-slate-950/90 text-slate-100'
          : 'border-slate-200 bg-white/90 text-slate-900'
      }`}
    >
      {/* Brand */}
      <button
        onClick={() => onNavigate({ page: 'dashboard' })}
        className="flex items-center gap-2.5 text-left focus:outline-none"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-cyan-500 to-emerald-500 text-sm font-bold text-white shadow-md shadow-blue-500/20">
          ∫
        </div>
        <div className="leading-tight">
          <div className="text-sm font-bold tracking-tight">Calculus Studio</div>
          <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Interactive Visual Lab
          </div>
        </div>
      </button>

      {/* Primary Nav */}
      <nav className="flex items-center gap-1.5">
        <button
          onClick={() => onNavigate({ page: 'dashboard' })}
          className={navBtn(route.page === 'dashboard')}
          data-testid="nav-dashboard"
        >
          <Home className="h-4 w-4" />
          <span className="hidden sm:inline">Modules</span>
        </button>
        <button
          onClick={() => onNavigate({ page: 'lab', moduleId: route.page === 'lab' ? route.moduleId : 'motion' })}
          className={navBtn(route.page === 'lab')}
          data-testid="nav-lab"
        >
          <Compass className="h-4 w-4" />
          <span className="hidden sm:inline">Lab Studio</span>
        </button>
        <button
          onClick={() => onNavigate({ page: 'sandbox' })}
          className={navBtn(route.page === 'sandbox')}
          data-testid="nav-sandbox"
        >
          <FlaskConical className="h-4 w-4" />
          <span className="hidden sm:inline">Equation Sandbox</span>
        </button>
      </nav>

      {/* Right Utilities */}
      <div className="flex items-center gap-2">
        <div
          className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium md:flex ${
            isDark
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              : 'border-amber-300 bg-amber-50 text-amber-700'
          }`}
          title="Completed interactive mastery challenges"
        >
          <Award className="h-3.5 w-3.5" />
          <span>
            {completedCount}/{totalChallenges}
          </span>
        </div>

        <button
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          data-testid="theme-toggle"
          className={`rounded-lg p-2 transition ${
            isDark
              ? 'text-slate-300 hover:bg-slate-800 hover:text-amber-300'
              : 'text-slate-600 hover:bg-slate-200 hover:text-blue-600'
          }`}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          onClick={onOpenSettings}
          aria-label="Open settings"
          className={`rounded-lg p-2 transition ${
            isDark
              ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
              : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900'
          }`}
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
