import type { ExplanationMode, ModuleId } from '@calculus-studio/curriculum';

export type RouteView =
  | { page: 'dashboard' }
  | { page: 'lab'; moduleId: ModuleId }
  | { page: 'sandbox' };

export interface SavedEquation {
  id: string;
  name: string;
  mode: '2D' | '3D';
  expression: string;
  createdAt: number;
}

export interface StudioPersistedState {
  theme: 'dark' | 'light';
  explanationMode: ExplanationMode;
  completedChallenges: string[];
  bookmarks: ModuleId[];
  lastModuleId: ModuleId | null;
  savedEquations: SavedEquation[];
  visitedModules: ModuleId[];
}

export const DEFAULT_STUDIO_STATE: StudioPersistedState = {
  theme: 'dark',
  explanationMode: 'kid',
  completedChallenges: [],
  bookmarks: [],
  lastModuleId: 'motion',
  savedEquations: [
    {
      id: 'preset-damped-wave',
      name: 'Damped Sine Wave',
      mode: '2D',
      expression: '2.5 * exp(-0.18*x) * sin(2*x)',
      createdAt: 1700000000000,
    },
    {
      id: 'preset-ripple-3d',
      name: 'Gaussian Ripple',
      mode: '3D',
      expression: '2.2 * cos(1.6*sqrt(x^2 + y^2)) * exp(-0.16*(x^2 + y^2))',
      createdAt: 1700000000001,
    },
  ],
  visitedModules: [],
};
