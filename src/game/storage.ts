import type { SaveProgress } from './types';

const STORAGE_KEY = 'trap_devil_save_v2';

export const DEFAULT_SAVE: SaveProgress = {
  unlockedLevel: 0,
  completedLevels: [],
  skippedLevels: [],
  bestDeaths: {},
  bestTimes: {},
  totalDeaths: 0,
  completedSinceLastAd: 0,
  lastInterstitialEventId: '',
  sfxEnabled: true,
  musicEnabled: true,
  sfxVolume: 0.85,
  musicVolume: 0.35,
};

/** Safe in-memory fallback when LocalStorage is blocked or unavailable */
let memoryFallback: SaveProgress | null = null;

function clamp01(n: unknown, fallback: number): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function normalize(raw: Partial<SaveProgress>): SaveProgress {
  return {
    unlockedLevel: typeof raw.unlockedLevel === 'number' ? Math.max(0, Math.floor(raw.unlockedLevel)) : 0,
    completedLevels: Array.isArray(raw.completedLevels)
      ? Array.from(new Set(raw.completedLevels.filter((n) => typeof n === 'number')))
      : [],
    skippedLevels: Array.isArray(raw.skippedLevels)
      ? Array.from(new Set(raw.skippedLevels.filter((n) => typeof n === 'number')))
      : [],
    bestDeaths: raw.bestDeaths && typeof raw.bestDeaths === 'object' ? { ...raw.bestDeaths } : {},
    bestTimes: raw.bestTimes && typeof raw.bestTimes === 'object' ? { ...raw.bestTimes } : {},
    totalDeaths: typeof raw.totalDeaths === 'number' ? Math.max(0, Math.floor(raw.totalDeaths)) : 0,
    completedSinceLastAd:
      typeof raw.completedSinceLastAd === 'number' && Number.isFinite(raw.completedSinceLastAd)
        ? Math.max(0, Math.floor(raw.completedSinceLastAd))
        : 0,
    lastInterstitialEventId:
      typeof raw.lastInterstitialEventId === 'string' ? raw.lastInterstitialEventId : '',
    sfxEnabled: typeof raw.sfxEnabled === 'boolean' ? raw.sfxEnabled : DEFAULT_SAVE.sfxEnabled,
    musicEnabled: typeof raw.musicEnabled === 'boolean' ? raw.musicEnabled : DEFAULT_SAVE.musicEnabled,
    sfxVolume: clamp01(raw.sfxVolume, DEFAULT_SAVE.sfxVolume),
    musicVolume: clamp01(raw.musicVolume, DEFAULT_SAVE.musicVolume),
  };
}

export function loadProgress(): SaveProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_SAVE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return memoryFallback ? { ...memoryFallback } : { ...DEFAULT_SAVE };
    }
    return normalize(JSON.parse(raw) as Partial<SaveProgress>);
  } catch {
    return memoryFallback ? { ...memoryFallback } : { ...DEFAULT_SAVE };
  }
}

export function saveProgress(progress: SaveProgress): void {
  const safe = normalize(progress);
  memoryFallback = safe;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Gracefully keep memoryFallback if LocalStorage is unavailable or full
  }
}

export function resetProgress(preserveAudio?: Partial<SaveProgress>): SaveProgress {
  const clean: SaveProgress = {
    ...DEFAULT_SAVE,
    completedLevels: [],
    skippedLevels: [],
    bestDeaths: {},
    bestTimes: {},
    sfxEnabled: preserveAudio?.sfxEnabled ?? DEFAULT_SAVE.sfxEnabled,
    musicEnabled: preserveAudio?.musicEnabled ?? DEFAULT_SAVE.musicEnabled,
    sfxVolume: preserveAudio?.sfxVolume ?? DEFAULT_SAVE.sfxVolume,
    musicVolume: preserveAudio?.musicVolume ?? DEFAULT_SAVE.musicVolume,
  };
  saveProgress(clean);
  return clean;
}
