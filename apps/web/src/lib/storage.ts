import { DEFAULT_STUDIO_STATE, type StudioPersistedState } from '../types/app';

const STORAGE_KEY = 'calculus-studio-state-v1';

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/**
 * Load persisted learner state from tauri-plugin-store (desktop .exe)
 * or localStorage (web browser / fallback). Works 100% offline.
 */
export async function loadStudioState(): Promise<StudioPersistedState> {
  if (isTauriRuntime()) {
    try {
      const { load } = await import('@tauri-apps/plugin-store');
      const store = await load('calculus-studio.json', { autoSave: true });
      const saved = await store.get<Partial<StudioPersistedState>>(STORAGE_KEY);
      if (saved && typeof saved === 'object') {
        return { ...DEFAULT_STUDIO_STATE, ...saved };
      }
    } catch {
      // Fallback cleanly to localStorage
    }
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_STATE;
    const parsed = JSON.parse(raw) as Partial<StudioPersistedState>;
    return { ...DEFAULT_STUDIO_STATE, ...parsed };
  } catch {
    return DEFAULT_STUDIO_STATE;
  }
}

export async function saveStudioState(state: StudioPersistedState): Promise<void> {
  if (isTauriRuntime()) {
    try {
      const { load } = await import('@tauri-apps/plugin-store');
      const store = await load('calculus-studio.json', { autoSave: true });
      await store.set(STORAGE_KEY, state);
      await store.save();
    } catch {
      // Keep going with localStorage mirror
    }
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
