import type { SaveProgress } from './types';

const STORAGE_KEY = 'trap_devil_progress_v1';

export const DEFAULT_SAVE: SaveProgress = {
  unlockedLevel: 0,
  completedLevels: [],
  bestDeaths: {},
  bestTimes: {},
  totalDeaths: 0,
  muted: false,
};

export function loadProgress(): SaveProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_SAVE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveProgress>;
    return {
      unlockedLevel: typeof parsed.unlockedLevel === 'number' ? Math.max(0, Math.floor(parsed.unlockedLevel)) : 0,
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels.filter((n) => typeof n === 'number') : [],
      bestDeaths: parsed.bestDeaths && typeof parsed.bestDeaths === 'object' ? parsed.bestDeaths : {},
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      totalDeaths: typeof parsed.totalDeaths === 'number' ? Math.max(0, Math.floor(parsed.totalDeaths)) : 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function saveProgress(progress: SaveProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function resetProgress(): SaveProgress {
  const clean: SaveProgress = { ...DEFAULT_SAVE, completedLevels: [], bestDeaths: {}, bestTimes: {} };
  saveProgress(clean);
  return clean;
}
