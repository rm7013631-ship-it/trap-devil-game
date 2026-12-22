import { JUMP_METRICS, PHYSICS } from './constants';
import { aabbOverlap } from './physics';
import type { LevelDef, PlatformDef } from './types';

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

const MAX_SAFE_FLAT_GAP = Math.min(156, JUMP_METRICS.MAX_FLAT_GAP * 0.84);
const MAX_SAFE_STEP_UP = Math.min(82, JUMP_METRICS.MAX_HEIGHT * 0.87);

function isWalkableKind(kind: PlatformDef['kind']): boolean {
  return (
    kind === 'solid' ||
    kind === 'collapse' ||
    kind === 'moving' ||
    kind === 'vanish' ||
    kind === 'invisible_hole'
  );
}

/**
 * Validates that a procedurally generated level is safe on spawn, has a real reachable exit,
 * respects physical jump bounds, and contains no unfair solid overlaps blocking the door.
 */
export function validateLevel(level: LevelDef): ValidationResult {
  if (!level.platforms || level.platforms.length === 0) {
    return { valid: false, reason: 'Level has no platforms' };
  }

  // 1. Must have exactly one real exit door inside world bounds
  const realDoors = level.doors.filter((d) => !d.fake);
  if (realDoors.length === 0) {
    return { valid: false, reason: 'Missing real exit door' };
  }
  const realDoor = realDoors[0];
  if (
    realDoor.x < 120 ||
    realDoor.x + realDoor.w > level.worldWidth ||
    realDoor.y < 30 ||
    realDoor.y + realDoor.h > level.killY - 40
  ) {
    return { valid: false, reason: 'Real exit door is out of bounds' };
  }

  // 2. Spawn must sit cleanly above a SOLID platform with no immediate spikes/traps
  const spawnFloor = level.platforms.find(
    (p) =>
      p.kind === 'solid' &&
      level.spawnX + PHYSICS.PLAYER_W > p.x + 2 &&
      level.spawnX < p.x + p.w - 2 &&
      Math.abs(level.spawnY + PHYSICS.PLAYER_H - p.y) <= 6
  );
  if (!spawnFloor) {
    return { valid: false, reason: 'Spawn point is not anchored on a solid platform' };
  }

  // Ensure safe idle zone around spawn (>= 70px clear of static/hidden spikes)
  for (const sp of level.spikes) {
    const distX = Math.abs((sp.x + sp.w * 0.5) - (level.spawnX + PHYSICS.PLAYER_W * 0.5));
    const sameBand = sp.y + sp.h >= level.spawnY - 20 && sp.y <= level.spawnY + PHYSICS.PLAYER_H + 20;
    if (distX < 74 && sameBand) {
      return { valid: false, reason: `Spike ${sp.id} is too close to spawn` };
    }
    if (sp.triggerX !== undefined && sp.triggerX <= level.spawnX + PHYSICS.PLAYER_W + 18) {
      return { valid: false, reason: `Spike ${sp.id} triggers on spawn` };
    }
  }

  // Ensure no falling/vanishing/wall trap activates at spawn
  for (const p of level.platforms) {
    if (p.kind === 'falling' || p.kind === 'vanish' || p.kind === 'invisible_hole' || p.kind === 'wall') {
      if (p.triggerX !== undefined && p.triggerX <= level.spawnX + PHYSICS.PLAYER_W + 24) {
        return { valid: false, reason: `Trap platform ${p.id} triggers too close to spawn` };
      }
    }
  }

  // 3. Real door must rest on a solid floor platform and never be entombed inside a solid block
  const doorFloor = level.platforms.find(
    (p) =>
      p.kind === 'solid' &&
      realDoor.x + realDoor.w * 0.5 >= p.x &&
      realDoor.x + realDoor.w * 0.5 <= p.x + p.w &&
      Math.abs(realDoor.y + realDoor.h - p.y) <= 4
  );
  if (!doorFloor) {
    return { valid: false, reason: 'Exit door is not supported by a solid floor' };
  }

  for (const p of level.platforms) {
    if (p.kind !== 'solid') continue;
    if (p.w <= 30 && p.h > 400) continue; // ignore side boundary walls
    if (aabbOverlap(realDoor.x + 2, realDoor.y + 4, realDoor.w - 4, realDoor.h - 6, p.x, p.y, p.w, p.h)) {
      return { valid: false, reason: `Exit door overlaps solid block ${p.id}` };
    }
  }

  // 4. Forward horizontal reachability check across walkable platforms
  // Collect effective reachable x-spans (including moving platform horizontal sweep!)
  const walkable = level.platforms
    .filter((p) => isWalkableKind(p.kind) && !(p.w <= 30 && p.h > 400) && p.y > 100)
    .map((p) => ({
      id: p.id,
      minX: p.x + Math.min(0, p.dx ?? 0),
      maxX: p.x + p.w + Math.max(0, p.dx ?? 0),
      topY: p.y + Math.min(0, p.dy ?? 0),
      lowY: p.y + Math.max(0, p.dy ?? 0),
      kind: p.kind,
    }))
    .sort((a, b) => a.minX - b.minX);

  let reachableMaxX = spawnFloor.x + spawnFloor.w;
  let lastY = spawnFloor.y;
  let progressed = true;

  while (progressed) {
    progressed = false;
    for (const seg of walkable) {
      if (seg.maxX <= reachableMaxX) continue;
      const gap = seg.minX - reachableMaxX;
      const stepUp = lastY - seg.topY; // positive when target is higher
      if (gap <= MAX_SAFE_FLAT_GAP && stepUp <= MAX_SAFE_STEP_UP) {
        reachableMaxX = Math.max(reachableMaxX, seg.maxX);
        lastY = seg.lowY;
        progressed = true;
      }
    }
  }

  if (reachableMaxX < realDoor.x) {
    return {
      valid: false,
      reason: `Exit door at x=${realDoor.x} is unreachable (max reachable x=${reachableMaxX})`,
    };
  }

  return { valid: true };
}
