/**
 * Fast deterministic Mulberry32 seeded PRNG.
 * Guarantees that any level number always generates the exact same reproducible layout.
 */
export interface SeededRng {
  next: () => number; // [0, 1)
  range: (min: number, max: number) => number;
  int: (min: number, max: number) => number;
  chance: (probability: number) => boolean;
  pick: <T>(items: readonly T[]) => T;
}

export function hashSeed(levelNumber: number, attempt = 0): number {
  let h = (levelNumber * 374761393 + attempt * 668265263 + 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function createRng(seed: number): SeededRng {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => {
      const lo = Math.ceil(min);
      const hi = Math.floor(max);
      if (hi <= lo) return lo;
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    chance: (probability) => next() < probability,
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)],
  };
}

export type DifficultyTierName =
  | 'Easy'
  | 'Medium'
  | 'Advanced'
  | 'Hard'
  | 'Expert'
  | 'Very Challenging'
  | 'Endless';

export interface DifficultyProfile {
  levelNumber: number; // 1-based
  tier: DifficultyTierName;
  /** Normalized progression intensity 0..1 */
  intensity: number;
  /** Number of template segments chained together */
  segmentCount: number;
  /** Safe jump gap multiplier (always kept physically jumpable!) */
  minGap: number;
  maxGap: number;
  /** Moving platform/spike speed multiplier */
  speedScale: number;
  /** Collapse delay (seconds) */
  collapseDelay: number;
  /** Chance of adding a cheeky surprise spike near the exit */
  exitSurpriseChance: number;
  /** Chance of adding a fake exit decoy */
  fakeExitChance: number;
  /** Chance of horizontally/vertically varying segment rhythm */
  variationFactor: number;
}

export function getDifficultyProfile(levelNumber: number): DifficultyProfile {
  const n = Math.max(1, Math.floor(levelNumber));

  if (n <= 10) {
    const t = (n - 1) / 9;
    return {
      levelNumber: n,
      tier: 'Easy',
      intensity: 0.08 + t * 0.14,
      segmentCount: n <= 2 ? 2 : 3,
      minGap: 58,
      maxGap: Math.round(86 + t * 18),
      speedScale: 0.85 + t * 0.18,
      collapseDelay: 0.34 - t * 0.06,
      exitSurpriseChance: n === 1 ? 0.25 : 0.45 + t * 0.15,
      fakeExitChance: n === 8 ? 1.0 : 0,
      variationFactor: 0.35,
    };
  }

  if (n <= 25) {
    const t = (n - 11) / 14;
    return {
      levelNumber: n,
      tier: 'Medium',
      intensity: 0.24 + t * 0.16,
      segmentCount: n < 18 ? 3 : 4,
      minGap: 68,
      maxGap: Math.round(104 + t * 18),
      speedScale: 1.02 + t * 0.2,
      collapseDelay: 0.28 - t * 0.04,
      exitSurpriseChance: 0.65,
      fakeExitChance: 0.22,
      variationFactor: 0.55,
    };
  }

  if (n <= 50) {
    const t = (n - 26) / 24;
    return {
      levelNumber: n,
      tier: 'Advanced',
      intensity: 0.4 + t * 0.16,
      segmentCount: 4,
      minGap: 76,
      maxGap: Math.round(114 + t * 18),
      speedScale: 1.18 + t * 0.22,
      collapseDelay: 0.24 - t * 0.03,
      exitSurpriseChance: 0.72,
      fakeExitChance: 0.3,
      variationFactor: 0.7,
    };
  }

  if (n <= 100) {
    const t = (n - 51) / 49;
    return {
      levelNumber: n,
      tier: 'Hard',
      intensity: 0.56 + t * 0.16,
      segmentCount: n < 75 ? 4 : 5,
      minGap: 82,
      maxGap: Math.round(122 + t * 14),
      speedScale: 1.35 + t * 0.25,
      collapseDelay: 0.21 - t * 0.025,
      exitSurpriseChance: 0.78,
      fakeExitChance: 0.35,
      variationFactor: 0.8,
    };
  }

  if (n <= 250) {
    const t = (n - 101) / 149;
    return {
      levelNumber: n,
      tier: 'Expert',
      intensity: 0.72 + t * 0.12,
      segmentCount: 5,
      minGap: 86,
      maxGap: Math.round(128 + t * 12),
      speedScale: 1.55 + t * 0.28,
      collapseDelay: 0.185 - t * 0.02,
      exitSurpriseChance: 0.82,
      fakeExitChance: 0.4,
      variationFactor: 0.9,
    };
  }

  if (n <= 500) {
    const t = (n - 251) / 249;
    return {
      levelNumber: n,
      tier: 'Very Challenging',
      intensity: 0.84 + t * 0.1,
      segmentCount: n < 380 ? 5 : 6,
      minGap: 90,
      maxGap: Math.round(134 + t * 10),
      speedScale: 1.75 + t * 0.3,
      collapseDelay: 0.165 - t * 0.015,
      exitSurpriseChance: 0.86,
      fakeExitChance: 0.45,
      variationFactor: 0.95,
    };
  }

  // Levels 501+: Advanced Endless Mode (scales asymptotically, stays physically fair forever!)
  const extra = Math.min(1, (n - 500) / 1000);
  return {
    levelNumber: n,
    tier: 'Endless',
    intensity: 0.94 + extra * 0.06,
    segmentCount: 6,
    minGap: 92,
    maxGap: Math.round(138 + extra * 8), // strictly below MAX_FLAT_GAP (~185px)
    speedScale: 1.95 + extra * 0.35,
    collapseDelay: Math.max(0.14, 0.155 - extra * 0.015),
    exitSurpriseChance: 0.9,
    fakeExitChance: 0.5,
    variationFactor: 1.0,
  };
}
