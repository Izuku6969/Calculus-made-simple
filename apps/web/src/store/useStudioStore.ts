import { useCallback, useEffect, useState } from 'react';
import type { ExplanationMode, ModuleId } from '@calculus-studio/curriculum';
import {
  DEFAULT_STUDIO_STATE,
  type SavedEquation,
  type StudioPersistedState,
} from '../types/app';
import { loadStudioState, saveStudioState } from '../lib/storage';

export function useStudioStore() {
  const [state, setState] = useState<StudioPersistedState>(DEFAULT_STUDIO_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    loadStudioState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void saveStudioState(state);
  }, [state, hydrated]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.theme]);

  const setTheme = useCallback((theme: 'dark' | 'light') => {
    setState((s) => ({ ...s, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const setExplanationMode = useCallback((explanationMode: ExplanationMode) => {
    setState((s) => ({ ...s, explanationMode }));
  }, []);

  const markChallengeCompleted = useCallback((challengeId: string) => {
    setState((s) => {
      if (s.completedChallenges.includes(challengeId)) return s;
      return {
        ...s,
        completedChallenges: [...s.completedChallenges, challengeId],
      };
    });
  }, []);

  const toggleBookmark = useCallback((moduleId: ModuleId) => {
    setState((s) => {
      const exists = s.bookmarks.includes(moduleId);
      return {
        ...s,
        bookmarks: exists
          ? s.bookmarks.filter((id) => id !== moduleId)
          : [...s.bookmarks, moduleId],
      };
    });
  }, []);

  const recordModuleVisit = useCallback((moduleId: ModuleId) => {
    setState((s) => ({
      ...s,
      lastModuleId: moduleId,
      visitedModules: s.visitedModules.includes(moduleId)
        ? s.visitedModules
        : [...s.visitedModules, moduleId],
    }));
  }, []);

  const saveEquation = useCallback((eq: Omit<SavedEquation, 'id' | 'createdAt'>) => {
    const entry: SavedEquation = {
      ...eq,
      id: `eq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    };
    setState((s) => ({
      ...s,
      savedEquations: [entry, ...s.savedEquations],
    }));
    return entry;
  }, []);

  const deleteEquation = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      savedEquations: s.savedEquations.filter((e) => e.id !== id),
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setState((s) => ({
      ...DEFAULT_STUDIO_STATE,
      theme: s.theme,
      explanationMode: s.explanationMode,
    }));
  }, []);

  return {
    state,
    hydrated,
    setTheme,
    toggleTheme,
    setExplanationMode,
    markChallengeCompleted,
    toggleBookmark,
    recordModuleVisit,
    saveEquation,
    deleteEquation,
    resetProgress,
  };
}
