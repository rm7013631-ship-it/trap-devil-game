import type { DifficultyProfile, SeededRng } from './rng';
import type { DoorDef, LevelDef, PlatformDef, SignDef, SpikeDef } from './types';

export type TemplateCategory =
  | 'basic_jump'
  | 'hidden_trap'
  | 'disappearing_floor'
  | 'moving_platform'
  | 'falling_object'
  | 'fake_safe_path'
  | 'spike_maze'
  | 'collapsing_platform'
  | 'fake_exit'
  | 'combination_trap'
  | 'precision_jump'
  | 'endless_challenge';

export interface TemplateMeta {
  id: TemplateCategory;
  label: string;
  description: string;
  minLevel: number;
}

/**
 * Reusable library of all 12 requested level template categories.
 */
export const TEMPLATE_LIBRARY: readonly TemplateMeta[] = [
  { id: 'basic_jump', label: 'Basic Jump', description: 'Clean platforms and crisp jumping rhythm.', minLevel: 1 },
  { id: 'hidden_trap', label: 'Hidden Trap', description: 'Invisible holes and surprise pop-up spikes.', minLevel: 2 },
  { id: 'collapsing_platform', label: 'Collapsing Platforms', description: 'Ledges tremble and fall after touch.', minLevel: 3 },
  { id: 'moving_platform', label: 'Moving Platforms', description: 'Horizontal and vertical moving rides.', minLevel: 4 },
  { id: 'fake_safe_path', label: 'Fake Safe Path', description: 'Decoy platforms hiding real routes.', minLevel: 5 },
  { id: 'falling_object', label: 'Falling Objects', description: 'Overhead ceilings and blocks crash down.', minLevel: 6 },
  { id: 'spike_maze', label: 'Spike Maze', description: 'Timed gaps between crisp crimson spikes.', minLevel: 7 },
  { id: 'fake_exit', label: 'Fake Exit', description: 'Misleading doors trigger sudden surprises.', minLevel: 8 },
  { id: 'disappearing_floor', label: 'Disappearing Floor', description: 'Floor slabs vanish as you approach.', minLevel: 9 },
  { id: 'combination_trap', label: 'Combination Traps', description: 'Multiple trap families chained together.', minLevel: 9 },
  { id: 'precision_jump', label: 'Precision Jump', description: 'Narrow ledges and tight landings.', minLevel: 11 },
  { id: 'endless_challenge', label: 'Endless Challenge', description: 'Escalating mix of every trap mechanic.', minLevel: 20 },
];

export const TEMPLATE_MAP: Record<TemplateCategory, TemplateMeta> = TEMPLATE_LIBRARY.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TemplateCategory, TemplateMeta>
);

const DOOR_W = 40;
const DOOR_H = 58;
const BASE_FLOOR_Y = 410;

interface BuildCursor {
  x: number;
  y: number;
  idCounter: number;
  platforms: PlatformDef[];
  spikes: SpikeDef[];
  doors: DoorDef[];
  signs: SignDef[];
  hasCeilingCap: boolean;
  mirrored: boolean;
}

function nextId(cur: BuildCursor, prefix: string): string {
  cur.idCounter += 1;
  return `${prefix}-${cur.idCounter}`;
}

function clampFloorY(y: number): number {
  return Math.max(260, Math.min(430, Math.round(y)));
}

function pickGap(rng: SeededRng, diff: DifficultyProfile, tightBonus = 0): number {
  const lo = Math.max(48, diff.minGap + tightBonus);
  const hi = Math.min(140, diff.maxGap + tightBonus);
  return rng.int(lo, Math.max(lo, hi));
}

function addSegment(
  category: TemplateCategory,
  cur: BuildCursor,
  rng: SeededRng,
  diff: DifficultyProfile
): void {
  const dyStep = () => (diff.variationFactor > 0.3 && rng.chance(0.6) ? rng.pick([-42, -28, 0, 26, 38]) : 0);

  switch (category) {
    case 'basic_jump': {
      const gap = pickGap(rng, diff, -10);
      cur.x += gap;
      const nextY = clampFloorY(cur.y + dyStep());
      const w = rng.int(128, 200);
      cur.platforms.push({ id: nextId(cur, 'bj'), x: cur.x, y: nextY, w, h: 200, kind: 'solid' });
      if (rng.chance(0.55)) {
        cur.spikes.push({
          id: nextId(cur, 'sp'),
          x: cur.x + Math.round(w * 0.45),
          y: nextY - 24,
          w: 24,
          h: 24,
          dir: 'up',
        });
      }
      cur.x += w;
      cur.y = nextY;
      break;
    }

    case 'hidden_trap': {
      const solidW = rng.int(90, 130);
      const holeW = rng.int(72, Math.min(110, diff.maxGap));
      const trailW = rng.int(110, 150);
      const y = cur.y;
      cur.platforms.push({ id: nextId(cur, 'ht-a'), x: cur.x, y, w: solidW, h: 200, kind: 'solid' });
      cur.platforms.push({
        id: nextId(cur, 'ht-hole'),
        x: cur.x + solidW,
        y,
        w: holeW,
        h: 200,
        kind: 'invisible_hole',
        triggerX: cur.x + solidW - 14,
        delay: 0.02,
        tell: 'pebble',
      });
      cur.platforms.push({ id: nextId(cur, 'ht-b'), x: cur.x + solidW + holeW, y, w: trailW, h: 200, kind: 'solid' });
      if (rng.chance(0.85)) {
        cur.spikes.push({
          id: nextId(cur, 'ht-sp'),
          x: cur.x + solidW + holeW + rng.int(34, 62),
          y: y - 24,
          w: rng.pick([28, 36]),
          h: 24,
          dir: 'up',
          hidden: true,
          triggerX: cur.x + solidW + holeW - 8,
          delay: 0.03,
        });
      }
      cur.x += solidW + holeW + trailW;
      break;
    }

    case 'disappearing_floor': {
      const lead = rng.int(64, 96);
      const vanishW = rng.int(80, Math.min(112, diff.maxGap));
      const safeW = rng.int(96, 140);
      const y = cur.y;
      cur.platforms.push({ id: nextId(cur, 'df-a'), x: cur.x, y, w: lead, h: 200, kind: 'solid' });
      cur.platforms.push({
        id: nextId(cur, 'df-van'),
        x: cur.x + lead,
        y,
        w: vanishW,
        h: 200,
        kind: 'vanish',
        triggerX: cur.x + lead - 22,
        delay: Math.max(0.02, 0.06 - diff.intensity * 0.03),
        tell: 'seam',
      });
      cur.platforms.push({ id: nextId(cur, 'df-b'), x: cur.x + lead + vanishW, y, w: safeW, h: 200, kind: 'solid' });
      cur.x += lead + vanishW + safeW;
      break;
    }

    case 'collapsing_platform': {
      const count = rng.int(2, diff.intensity > 0.5 ? 3 : 2);
      for (let i = 0; i < count; i++) {
        cur.x += pickGap(rng, diff, -14);
        const ny = clampFloorY(cur.y + rng.pick([-34, -18, 0, 22]));
        const cw = rng.int(82, 108);
        cur.platforms.push({
          id: nextId(cur, 'cp'),
          x: cur.x,
          y: ny,
          w: cw,
          h: 24,
          kind: 'collapse',
          delay: Math.max(0.14, diff.collapseDelay + rng.range(-0.02, 0.04)),
          tell: 'crack',
        });
        cur.x += cw;
        cur.y = ny;
      }
      // Anchor landing
      cur.x += pickGap(rng, diff, -16);
      cur.platforms.push({ id: nextId(cur, 'cp-end'), x: cur.x, y: cur.y, w: 96, h: 200, kind: 'solid' });
      cur.x += 96;
      break;
    }

    case 'moving_platform': {
      const vertical = rng.chance(0.42);
      const startGap = rng.int(44, 70);
      cur.x += startGap;
      const pitStart = cur.x - startGap;
      const mw = rng.int(92, 114);
      const travel = vertical ? -rng.int(58, 76) : rng.int(90, 128);
      const my = vertical ? clampFloorY(cur.y + 8) : cur.y;

      cur.platforms.push({
        id: nextId(cur, 'mp'),
        x: cur.x,
        y: my,
        w: mw,
        h: 24,
        kind: 'moving',
        dx: vertical ? 0 : travel,
        dy: vertical ? travel : 0,
        speed: (1.45 + rng.range(0, 0.45)) * diff.speedScale,
      });

      const spanEnd = cur.x + mw + (vertical ? 0 : travel) + rng.int(44, 68);
      const pitW = spanEnd - pitStart;
      if (pitW > 120) {
        cur.spikes.push({ id: nextId(cur, 'mp-pit'), x: pitStart + 8, y: 500, w: Math.max(48, pitW - 16), h: 24, dir: 'up' });
      }
      const nextY = vertical ? clampFloorY(my + travel + 14) : cur.y;
      cur.platforms.push({ id: nextId(cur, 'mp-land'), x: spanEnd, y: nextY, w: 108, h: 200, kind: 'solid' });
      cur.x = spanEnd + 108;
      cur.y = nextY;
      break;
    }

    case 'falling_object': {
      cur.hasCeilingCap = true;
      const segW = rng.int(230, 300);
      const y = cur.y;
      cur.platforms.push({ id: nextId(cur, 'fo-fl'), x: cur.x, y, w: segW, h: 200, kind: 'solid' });
      const fw = rng.int(86, 112);
      const fx = cur.x + rng.int(48, Math.max(52, segW - fw - 44));
      cur.platforms.push({
        id: nextId(cur, 'fo-blk'),
        x: fx,
        y: 46,
        w: fw,
        h: 92,
        kind: 'falling',
        triggerX: fx - rng.int(24, 44),
        fallSpeed: (660 + rng.int(0, 120)) * Math.min(1.35, diff.speedScale),
        dy: Math.max(120, y - 46 - 92),
        tell: 'crack',
      });
      if (rng.chance(0.55)) {
        cur.spikes.push({
          id: nextId(cur, 'fo-sp'),
          x: Math.min(cur.x + segW - 44, fx + fw + 22),
          y: y - 24,
          w: 28,
          h: 24,
          dir: 'up',
          hidden: true,
          triggerX: fx + fw - 12,
          delay: 0.05,
        });
      }
      cur.x += segW;
      break;
    }

    case 'fake_safe_path': {
      const gap = pickGap(rng, diff, -10);
      cur.x += gap;
      const highReal = rng.chance(0.55);
      const fakeW = rng.int(92, 114);
      const fakeY = highReal ? cur.y : clampFloorY(cur.y - 66);
      const realY = highReal ? clampFloorY(cur.y - 64) : cur.y;

      cur.platforms.push({
        id: nextId(cur, 'fs-fake'),
        x: cur.x,
        y: fakeY,
        w: fakeW,
        h: 24,
        kind: 'fake',
        tell: 'shimmer',
      });
      cur.platforms.push({
        id: nextId(cur, 'fs-real'),
        x: cur.x,
        y: realY,
        w: fakeW,
        h: 24,
        kind: 'solid',
      });
      cur.x += fakeW + pickGap(rng, diff, -14);
      const landY = clampFloorY(cur.y);
      cur.platforms.push({ id: nextId(cur, 'fs-land'), x: cur.x, y: landY, w: 112, h: 200, kind: 'solid' });
      cur.x += 112;
      cur.y = landY;
      break;
    }

    case 'spike_maze': {
      const w = rng.int(270, 350);
      const y = cur.y;
      cur.platforms.push({ id: nextId(cur, 'sm-fl'), x: cur.x, y, w, h: 200, kind: 'solid' });
      const sp1X = cur.x + rng.int(44, 68);
      cur.spikes.push({ id: nextId(cur, 'sm-s1'), x: sp1X, y: y - 24, w: 28, h: 24, dir: 'up' });
      const sp2X = sp1X + rng.int(84, 110);
      if (diff.intensity > 0.35 && rng.chance(0.6)) {
        cur.spikes.push({
          id: nextId(cur, 'sm-ms'),
          x: sp2X,
          y: y - 24,
          w: 28,
          h: 24,
          dir: 'up',
          dx: Math.min(64, cur.x + w - sp2X - 48),
          speed: 1.9 * Math.min(1.4, diff.speedScale),
        });
      } else {
        cur.spikes.push({
          id: nextId(cur, 'sm-s2'),
          x: sp2X,
          y: y - 24,
          w: 32,
          h: 24,
          dir: 'up',
          hidden: rng.chance(0.5),
          triggerX: sp2X - 54,
          delay: 0.03,
        });
      }
      cur.x += w;
      break;
    }

    case 'fake_exit': {
      // Bait ledge with fake exit door + safe elevated real bridge passing overhead!
      const baseY = cur.y;
      const baitW = 230;
      cur.platforms.push({ id: nextId(cur, 'fe-bait'), x: cur.x, y: baseY, w: baitW, h: 200, kind: 'solid' });
      const spId = nextId(cur, 'fe-sp');
      const fakeX = cur.x + baitW - 76;
      cur.spikes.push({
        id: spId,
        x: fakeX - 42,
        y: baseY - 24,
        w: 62,
        h: 24,
        dir: 'up',
        hidden: true,
        triggerX: fakeX - 64,
        delay: 0.01,
      });
      cur.doors.push({
        id: nextId(cur, 'fe-door'),
        x: fakeX,
        y: baseY - DOOR_H,
        w: DOOR_W,
        h: DOOR_H,
        fake: true,
        triggerX: fakeX - 64,
        triggersIds: [spId],
      });
      cur.signs.push({ x: fakeX - 38, y: baseY, text: 'EXIT?' });

      // Safe elevated detour above the prank door
      const highY = clampFloorY(baseY - 72);
      cur.platforms.push({ id: nextId(cur, 'fe-up1'), x: cur.x + 28, y: highY, w: 96, h: 22, kind: 'solid' });
      cur.platforms.push({
        id: nextId(cur, 'fe-up2'),
        x: cur.x + 170,
        y: clampFloorY(highY - 24),
        w: 94,
        h: 22,
        kind: rng.chance(0.5) ? 'collapse' : 'solid',
        delay: 0.34,
        tell: rng.chance(0.5) ? 'crack' : 'none',
      });
      cur.x += baitW + 64;
      cur.y = clampFloorY(highY);
      cur.platforms.push({ id: nextId(cur, 'fe-out'), x: cur.x, y: cur.y, w: 100, h: 240, kind: 'solid' });
      cur.x += 100;
      break;
    }

    case 'precision_jump': {
      const steps = rng.int(2, 3);
      for (let i = 0; i < steps; i++) {
        cur.x += pickGap(rng, diff, 8);
        const ny = clampFloorY(cur.y + rng.pick([-38, -22, 0, 28]));
        const pw = rng.int(58, 76);
        cur.platforms.push({ id: nextId(cur, 'pj'), x: cur.x, y: ny, w: pw, h: 24, kind: 'solid' });
        cur.x += pw;
        cur.y = ny;
      }
      cur.x += pickGap(rng, diff, -4);
      cur.platforms.push({ id: nextId(cur, 'pj-end'), x: cur.x, y: cur.y, w: 100, h: 200, kind: 'solid' });
      cur.x += 100;
      break;
    }

    case 'combination_trap': {
      // Floor + sudden rising wall + vanishing lip
      const w = 180;
      const y = cur.y;
      cur.platforms.push({ id: nextId(cur, 'ct-a'), x: cur.x, y, w, h: 200, kind: 'solid' });
      cur.platforms.push({
        id: nextId(cur, 'ct-wall'),
        x: cur.x + 96,
        y,
        w: 28,
        h: 62,
        kind: 'wall',
        triggerX: cur.x + 36,
        dy: -62,
        speed: 480 * Math.min(1.4, diff.speedScale),
        tell: 'seam',
      });
      const vw = rng.int(72, 92);
      cur.platforms.push({
        id: nextId(cur, 'ct-van'),
        x: cur.x + w,
        y,
        w: vw,
        h: 200,
        kind: 'vanish',
        triggerX: cur.x + w - 18,
        delay: 0.04,
        tell: 'seam',
      });
      const landW = 108;
      cur.platforms.push({ id: nextId(cur, 'ct-b'), x: cur.x + w + vw, y, w: landW, h: 200, kind: 'solid' });
      cur.spikes.push({
        id: nextId(cur, 'ct-sp'),
        x: cur.x + w + vw + 26,
        y: y - 24,
        w: 28,
        h: 24,
        dir: 'up',
        hidden: true,
        triggerX: cur.x + w + vw - 10,
        delay: 0.03,
      });
      cur.x += w + vw + landW;
      break;
    }

    case 'endless_challenge': {
      // Remix two distinct segment patterns dynamically
      const subPool: TemplateCategory[] = [
        'hidden_trap',
        'collapsing_platform',
        'moving_platform',
        'falling_object',
        'fake_safe_path',
        'combination_trap',
        'precision_jump',
      ];
      addSegment(rng.pick(subPool), cur, rng, diff);
      break;
    }
  }
}

export function choosePrimaryTemplate(levelNumber: number, rng: SeededRng): TemplateCategory {
  // Levels 1–10 introduce distinct template families so the first 10 stages showcase variety
  const introOrder: TemplateCategory[] = [
    'basic_jump',
    'hidden_trap',
    'collapsing_platform',
    'moving_platform',
    'fake_safe_path',
    'falling_object',
    'spike_maze',
    'fake_exit',
    'combination_trap',
    'endless_challenge',
  ];
  if (levelNumber >= 1 && levelNumber <= introOrder.length) {
    return introOrder[levelNumber - 1];
  }

  // Levels 11+: select from all unlocked templates using seeded variation
  const unlocked = TEMPLATE_LIBRARY.filter((t) => t.minLevel <= levelNumber).map((t) => t.id);
  return rng.pick(unlocked);
}

/**
 * Builds a complete, playable LevelDef from the reusable template library using seeded randomness.
 */
export function buildLevelFromTemplates(
  levelIndex: number,
  rng: SeededRng,
  diff: DifficultyProfile
): { level: LevelDef; primaryTemplate: TemplateCategory } {
  const levelNumber = levelIndex + 1;
  const primaryTemplate = choosePrimaryTemplate(levelNumber, rng);
  const meta = TEMPLATE_MAP[primaryTemplate];
  const mirrored = levelNumber > 10 && rng.chance(0.4);

  const cur: BuildCursor = {
    x: 0,
    y: BASE_FLOOR_Y,
    idCounter: 0,
    platforms: [],
    spikes: [],
    doors: [],
    signs: [],
    hasCeilingCap: false,
    mirrored,
  };

  // Safe starting platform (guaranteed spawn safety!)
  const startW = levelNumber === 1 ? 260 : rng.int(176, 224);
  cur.platforms.push({
    id: 'spawn-floor',
    x: 0,
    y: BASE_FLOOR_Y,
    w: startW,
    h: 220,
    kind: 'solid',
  });
  const spawnX = 76;
  const spawnY = BASE_FLOOR_Y - 30;
  if (levelNumber === 1) {
    cur.signs.push({ x: 158, y: BASE_FLOOR_Y, text: 'MOVE' });
    cur.signs.push({ x: 226, y: BASE_FLOOR_Y, text: 'JUMP' });
  }
  cur.x = startW;

  // Chain segments: always include primary template first, then varied complementary templates!
  const mixPool: TemplateCategory[] =
    levelNumber <= 2
      ? [primaryTemplate, 'basic_jump']
      : levelNumber <= 10
        ? [primaryTemplate, 'basic_jump', 'hidden_trap', 'disappearing_floor', 'spike_maze']
        : TEMPLATE_LIBRARY.filter((t) => t.minLevel <= levelNumber).map((t) => t.id);

  for (let s = 0; s < diff.segmentCount; s++) {
    const pick = s === 0 ? primaryTemplate : rng.pick(mixPool);
    // Avoid nesting fake_exit twice in one level
    const chosen = pick === 'fake_exit' && cur.doors.length > 0 ? 'combination_trap' : pick;
    addSegment(chosen, cur, rng, diff);
  }

  // Optional decoy fake exit near late segments on advanced levels
  if (cur.doors.length === 0 && rng.chance(diff.fakeExitChance)) {
    addSegment('fake_exit', cur, rng, diff);
  }

  // Solid exit room with optional cheeky surprise spike or dodging door!
  const endGap = rng.chance(0.45) ? pickGap(rng, diff, -16) : 0;
  cur.x += endGap;
  const endY = cur.y;
  const endW = rng.int(220, 290);
  cur.platforms.push({
    id: 'exit-floor',
    x: cur.x,
    y: endY,
    w: endW,
    h: 240,
    kind: 'solid',
  });

  if (rng.chance(diff.exitSurpriseChance)) {
    cur.spikes.push({
      id: 'exit-surprise-sp',
      x: cur.x + 56,
      y: endY - 24,
      w: 28,
      h: 24,
      dir: 'up',
      hidden: true,
      triggerX: cur.x + 8,
      delay: 0.04,
    });
  }

  const doorDodge = levelNumber >= 5 && rng.chance(0.32);
  const doorBaseX = doorDodge ? cur.x + endW - 144 : cur.x + endW - 86;
  const realDoor: DoorDef = {
    id: 'real-exit-door',
    x: doorBaseX,
    y: endY - DOOR_H,
    w: DOOR_W,
    h: DOOR_H,
    ...(doorDodge
      ? {
          triggerX: doorBaseX - 54,
          dodgeToX: cur.x + endW - 64,
          dodgeToY: endY - DOOR_H,
        }
      : {}),
  };
  cur.doors.push(realDoor);

  const worldWidth = cur.x + endW;

  // Boundary walls & optional top ceiling cap for falling-object levels
  const boundaries: PlatformDef[] = [
    { id: 'wall-left', x: -24, y: -160, w: 24, h: 800, kind: 'solid' },
    { id: 'wall-right', x: worldWidth, y: -160, w: 24, h: 800, kind: 'solid' },
  ];
  if (cur.hasCeilingCap) {
    boundaries.push({ id: 'ceil-cap', x: 0, y: 0, w: worldWidth, h: 46, kind: 'solid' });
  }

  return {
    primaryTemplate,
    level: {
      index: levelIndex,
      title: meta.label,
      subtitle: `${diff.tier} · ${meta.description}`,
      worldWidth,
      worldHeight: 540,
      spawnX,
      spawnY,
      killY: 600,
      platforms: [...boundaries, ...cur.platforms],
      spikes: cur.spikes,
      doors: cur.doors,
      signs: cur.signs.length > 0 ? cur.signs : undefined,
    },
  };
}
