import { createRng, getDifficultyProfile, hashSeed } from './rng';
import type { DifficultyTierName } from './rng';
import { buildLevelFromTemplates, choosePrimaryTemplate, TEMPLATE_MAP } from './templates';
import type { TemplateCategory } from './templates';
import type { LevelDef } from './types';
import { validateLevel } from './validator';

export interface GeneratedLevelMeta {
  levelNumber: number;
  title: string;
  tier: DifficultyTierName;
  template: TemplateCategory;
}

/**
 * Lightweight on-demand infinite Level Manager.
 * Generates ONLY the current level (and pre-caches the next level), never allocating thousands upfront.
 * Uses seeded PRNG + automated validation + retry regeneration so every level is reproducible & completable.
 */
class InfiniteLevelManager {
  private currentIndex = -1;
  private currentLevel: LevelDef | null = null;
  private nextIndex = -1;
  private nextLevel: LevelDef | null = null;

  public generateLevel(levelIndex: number): LevelDef {
    const safeIdx = Math.max(0, Math.floor(levelIndex));
    const levelNumber = safeIdx + 1;
    const diff = getDifficultyProfile(levelNumber);

    // Retry with deterministic attempt seed until validator confirms level is safe & reachable
    for (let attempt = 0; attempt < 18; attempt++) {
      const rng = createRng(hashSeed(levelNumber, attempt));
      const { level } = buildLevelFromTemplates(safeIdx, rng, diff);
      if (validateLevel(level).valid) {
        return level;
      }
    }

    // Guaranteed safe fallback layout if every random attempt failed validation
    return this.buildSafeFallback(safeIdx, diff.tier);
  }

  private buildSafeFallback(levelIndex: number, tier: DifficultyTierName): LevelDef {
    const y = 410;
    return {
      index: levelIndex,
      title: 'Safe Passage',
      subtitle: `${tier} · Jump cleanly to the door.`,
      worldWidth: 960,
      worldHeight: 540,
      spawnX: 80,
      spawnY: y - 30,
      killY: 600,
      platforms: [
        { id: 'fb-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
        { id: 'fb-wr', x: 960, y: -120, w: 24, h: 720, kind: 'solid' },
        { id: 'fb-a', x: 0, y, w: 300, h: 200, kind: 'solid' },
        { id: 'fb-b', x: 380, y, w: 240, h: 200, kind: 'solid' },
        { id: 'fb-c', x: 700, y, w: 260, h: 200, kind: 'solid' },
      ],
      spikes: [
        { id: 'fb-sp', x: 486, y: y - 24, w: 28, h: 24, dir: 'up' },
      ],
      doors: [
        { id: 'fb-door', x: 860, y: y - 58, w: 40, h: 58 },
      ],
    };
  }

  /** Gets the requested level (cached current/next) and pre-generates only the immediate next level */
  public getLevel(levelIndex: number): LevelDef {
    const idx = Math.max(0, Math.floor(levelIndex));

    if (this.currentIndex === idx && this.currentLevel) {
      return this.currentLevel;
    }

    if (this.nextIndex === idx && this.nextLevel) {
      this.currentIndex = idx;
      this.currentLevel = this.nextLevel;
    } else {
      this.currentIndex = idx;
      this.currentLevel = this.generateLevel(idx);
    }

    // Pre-generate strictly the next level only (memory-friendly for low-end Android)
    this.nextIndex = idx + 1;
    this.nextLevel = this.generateLevel(idx + 1);

    return this.currentLevel;
  }

  /** Lightweight metadata preview for Level Select pagination without building full geometry */
  public getLevelMeta(levelIndex: number): GeneratedLevelMeta {
    const idx = Math.max(0, Math.floor(levelIndex));
    const levelNumber = idx + 1;
    const diff = getDifficultyProfile(levelNumber);
    const rng = createRng(hashSeed(levelNumber, 0));
    const template = choosePrimaryTemplate(levelNumber, rng);

    return {
      levelNumber,
      title: TEMPLATE_MAP[template].label,
      tier: diff.tier,
      template,
    };
  }

  public clearCache(): void {
    this.currentIndex = -1;
    this.currentLevel = null;
    this.nextIndex = -1;
    this.nextLevel = null;
  }
}

export const levelManager = new InfiniteLevelManager();

export function getLevel(index: number): LevelDef {
  return levelManager.getLevel(index);
}

export function getDifficultyTier(index: number): DifficultyTierName {
  return getDifficultyProfile(index + 1).tier;
}
