import { PALETTE, PHYSICS } from './constants';
import type {
  DoorRuntime,
  InputState,
  LevelDef,
  Particle,
  PlatformRuntime,
  PlayerState,
  SimState,
  SpikeRuntime,
} from './types';

function createParticlePool(): Particle[] {
  const pool: Particle[] = new Array(PHYSICS.MAX_PARTICLES);
  for (let i = 0; i < PHYSICS.MAX_PARTICLES; i++) {
    pool[i] = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: PALETTE.playerBody,
      life: 0,
      maxLife: 0.4,
      gravity: 500,
    };
  }
  return pool;
}

function createPlayer(level: LevelDef): PlayerState {
  const scarfTrail = Array.from({ length: 5 }, () => ({
    x: level.spawnX + PHYSICS.PLAYER_W / 2,
    y: level.spawnY + 14,
  }));
  return {
    x: level.spawnX,
    y: level.spawnY,
    w: PHYSICS.PLAYER_W,
    h: PHYSICS.PLAYER_H,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    scaleX: 1,
    scaleY: 1,
    walkDist: 0,
    blinkTimer: 2.2,
    dead: false,
    deathTimer: 0,
    deathCause: '',
    won: false,
    wasOnGround: false,
    platformCarryVx: 0,
    platformCarryVy: 0,
    invulnTimer: 0.2,
    scarfTrail,
  };
}

function buildPlatforms(level: LevelDef): PlatformRuntime[] {
  return level.platforms.map((p) => ({
    ...p,
    curX: p.x,
    curY: p.y,
    prevX: p.x,
    prevY: p.y,
    vx: 0,
    vy: 0,
    active: true,
    visible: true,
    triggered: false,
    triggerTimer: 0,
    shakeTimer: 0,
    alpha: 1,
    phase: 0,
    completed: false,
  }));
}

function buildSpikes(level: LevelDef): SpikeRuntime[] {
  return level.spikes.map((s) => ({
    ...s,
    curX: s.x,
    curY: s.y,
    revealed: !s.hidden,
    triggered: !s.hidden,
    triggerTimer: 0,
    popProgress: s.hidden ? 0 : 1,
    phase: 0,
  }));
}

function buildDoors(level: LevelDef): DoorRuntime[] {
  return level.doors.map((d) => ({
    ...d,
    curX: d.x,
    curY: d.y,
    triggered: false,
    dodged: false,
    openAnim: 0,
    laughTimer: 0,
    revealFake: false,
  }));
}

export function createSimState(
  level: LevelDef,
  options?: { hearts?: number; deathsThisLevel?: number }
): SimState {
  const player = createPlayer(level);
  const startCamX = Math.max(0, Math.min(Math.max(0, level.worldWidth - PHYSICS.VIEW_WORLD_W), player.x - PHYSICS.VIEW_WORLD_W * 0.28));
  return {
    level,
    player,
    platforms: buildPlatforms(level),
    spikes: buildSpikes(level),
    doors: buildDoors(level),
    particles: createParticlePool(),
    particleCursor: 0,
    cameraX: startCamX,
    cameraY: 0,
    shakeTrauma: 0,
    hitstopTimer: 0,
    flashTimer: 0,
    time: 0,
    levelTimer: 0,
    hearts: options?.hearts ?? PHYSICS.MAX_HEARTS,
    maxHearts: PHYSICS.MAX_HEARTS,
    deathsThisLevel: options?.deathsThisLevel ?? 0,
    progress: 0,
    status: 'playing',
    toastText: '',
    toastTimer: 0,
    pendingSounds: [],
    lastTrollId: '',
  };
}

/**
 * Reset traps, platforms, player position, and spikes cleanly on respawn
 * while preserving hearts, death counter, and level timer.
 */
export function respawnSim(sim: SimState): void {
  sim.player = createPlayer(sim.level);
  sim.platforms = buildPlatforms(sim.level);
  sim.spikes = buildSpikes(sim.level);
  sim.doors = buildDoors(sim.level);
  sim.hitstopTimer = 0;
  sim.flashTimer = 0;
  sim.shakeTrauma = 0;
  sim.status = 'playing';
  sim.toastText = '';
  sim.toastTimer = 0;
  sim.lastTrollId = '';
  sim.progress = 0;
  sim.cameraX = Math.max(
    0,
    Math.min(
      Math.max(0, sim.level.worldWidth - PHYSICS.VIEW_WORLD_W),
      sim.player.x - PHYSICS.VIEW_WORLD_W * 0.28
    )
  );
  sim.cameraY = 0;
}

export function spawnBurst(
  sim: SimState,
  x: number,
  y: number,
  count: number,
  color: string,
  speedMin: number,
  speedMax: number,
  gravity = 640,
  sizeMin = 3,
  sizeMax = 6,
  lifeMin = 0.28,
  lifeMax = 0.65
): void {
  const pool = sim.particles;
  const max = pool.length;
  for (let i = 0; i < count; i++) {
    const p = pool[sim.particleCursor];
    sim.particleCursor = (sim.particleCursor + 1) % max;
    const angle = Math.random() * Math.PI * 2;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed - 60;
    p.size = sizeMin + Math.random() * (sizeMax - sizeMin);
    p.color = color;
    p.life = 0;
    p.maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);
    p.gravity = gravity;
  }
}

export function spawnDirectionalDust(sim: SimState, x: number, y: number, count: number, color: string): void {
  const pool = sim.particles;
  const max = pool.length;
  for (let i = 0; i < count; i++) {
    const p = pool[sim.particleCursor];
    sim.particleCursor = (sim.particleCursor + 1) % max;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 14;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 90;
    p.vy = -25 - Math.random() * 55;
    p.size = 3 + Math.random() * 3;
    p.color = color;
    p.life = 0;
    p.maxLife = 0.22 + Math.random() * 0.22;
    p.gravity = 160;
  }
}

export function aabbOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function showToast(sim: SimState, text: string, duration = 1.2): void {
  sim.toastText = text;
  sim.toastTimer = duration;
}

function triggerIds(sim: SimState, ids: string[] | undefined): void {
  if (!ids) return;
  for (const id of ids) {
    const sp = sim.spikes.find((s) => s.id === id);
    if (sp && !sp.triggered) {
      sp.triggered = true;
      sp.revealed = true;
      sp.triggerTimer = 0;
      sim.pendingSounds.push('trap');
    }
    const plat = sim.platforms.find((p) => p.id === id);
    if (plat && !plat.triggered) {
      plat.triggered = true;
      plat.triggerTimer = 0;
      sim.pendingSounds.push('trap');
    }
  }
}

function isRectTriggered(
  player: PlayerState,
  triggerX?: number,
  triggerRect?: { x: number; y: number; w: number; h: number }
): boolean {
  const cx = player.x + player.w * 0.5;
  if (triggerX !== undefined && cx >= triggerX) return true;
  if (triggerRect && aabbOverlap(player.x, player.y, player.w, player.h, triggerRect.x, triggerRect.y, triggerRect.w, triggerRect.h)) {
    return true;
  }
  return false;
}

function killPlayer(sim: SimState, cause: string): void {
  const p = sim.player;
  if (p.dead || p.won) return;
  p.dead = true;
  p.deathTimer = 0;
  p.deathCause = cause;
  sim.status = 'dying';
  sim.deathsThisLevel += 1;
  sim.hearts = Math.max(0, sim.hearts - 1);
  sim.hitstopTimer = PHYSICS.HITSTOP_DEATH;
  sim.flashTimer = 0.09;
  sim.shakeTrauma = 0.85;
  sim.pendingSounds.push('death');

  const cx = p.x + p.w * 0.5;
  const cy = p.y + p.h * 0.5;
  spawnBurst(sim, cx, cy, 18, PALETTE.playerBody, 90, 290, 720, 4, 8, 0.35, 0.72);
  spawnBurst(sim, cx, cy, 10, PALETTE.playerHighlight, 60, 210, 620, 3, 6, 0.28, 0.58);
  spawnBurst(sim, cx, cy, 8, PALETTE.spikeFill, 80, 250, 700, 3, 5, 0.25, 0.52);
}

function updateParticles(sim: SimState, dt: number): void {
  const pool = sim.particles;
  for (let i = 0; i < pool.length; i++) {
    const pt = pool[i];
    if (!pt.active) continue;
    pt.life += dt;
    if (pt.life >= pt.maxLife) {
      pt.active = false;
      continue;
    }
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }
}

function updateCamera(sim: SimState, dt: number): void {
  const targetX = Math.max(
    0,
    Math.min(
      Math.max(0, sim.level.worldWidth - PHYSICS.VIEW_WORLD_W),
      sim.player.x + sim.player.w * 0.5 - PHYSICS.VIEW_WORLD_W * 0.38
    )
  );
  const targetY = Math.max(
    -80,
    Math.min(
      Math.max(0, sim.level.worldHeight - PHYSICS.VIEW_WORLD_H),
      sim.player.y - PHYSICS.VIEW_WORLD_H * 0.58
    )
  );

  const fx = 1 - Math.exp(-PHYSICS.CAMERA_LERP_X * dt);
  const fy = 1 - Math.exp(-PHYSICS.CAMERA_LERP_Y * dt);
  sim.cameraX += (targetX - sim.cameraX) * fx;
  sim.cameraY += (targetY - sim.cameraY) * fy;
}

function updatePlatforms(sim: SimState, dt: number): void {
  const player = sim.player;
  for (const plat of sim.platforms) {
    plat.prevX = plat.curX;
    plat.prevY = plat.curY;
    plat.vx = 0;
    plat.vy = 0;

    if (plat.kind === 'solid') continue;

    if (plat.kind === 'moving') {
      const speed = plat.speed ?? 1.5;
      plat.phase += dt * speed;
      const offset = (1 - Math.cos(plat.phase)) * 0.5;
      plat.curX = plat.x + (plat.dx ?? 0) * offset;
      plat.curY = plat.y + (plat.dy ?? 0) * offset;
      plat.vx = dt > 0 ? (plat.curX - plat.prevX) / dt : 0;
      plat.vy = dt > 0 ? (plat.curY - plat.prevY) / dt : 0;
      continue;
    }

    if (plat.kind === 'vanish' || plat.kind === 'invisible_hole') {
      if (!plat.triggered && isRectTriggered(player, plat.triggerX, plat.triggerRect)) {
        plat.triggered = true;
        plat.triggerTimer = 0;
        sim.lastTrollId = plat.id;
        sim.pendingSounds.push('trap');
        sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.28);
        if (plat.kind === 'invisible_hole') {
          showToast(sim, 'Oops, floor!', 1.0);
        }
      }
      if (plat.triggered) {
        plat.triggerTimer += dt;
        const delay = plat.delay ?? 0.04;
        if (plat.triggerTimer >= delay) {
          if (plat.active) {
            plat.active = false;
            spawnBurst(sim, plat.curX + plat.w * 0.5, plat.curY + 18, 12, PALETTE.platformBody, 40, 150, 420, 3, 6, 0.25, 0.5);
          }
          plat.alpha = Math.max(0, plat.alpha - dt * 5.2);
          plat.visible = plat.alpha > 0.02;
        }
      }
      continue;
    }

    if (plat.kind === 'collapse') {
      // Trigger when player stands directly on top of the platform
      if (!plat.triggered) {
        const feetY = player.y + player.h;
        const standingOn =
          player.onGround &&
          Math.abs(feetY - plat.curY) <= 4 &&
          player.x + player.w > plat.curX + 2 &&
          player.x < plat.curX + plat.w - 2;
        if (standingOn) {
          plat.triggered = true;
          plat.triggerTimer = 0;
          plat.shakeTimer = plat.delay ?? 0.22;
          sim.pendingSounds.push('collapse');
        }
      } else {
        plat.triggerTimer += dt;
        const delay = plat.delay ?? 0.22;
        if (plat.triggerTimer < delay) {
          plat.shakeTimer = Math.max(0, delay - plat.triggerTimer);
        } else {
          if (plat.active) {
            plat.active = false;
            sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.25);
            spawnBurst(sim, plat.curX + plat.w * 0.5, plat.curY + plat.h * 0.5, 10, PALETTE.platformBody, 40, 140, 500, 3, 5, 0.25, 0.5);
          }
          plat.vy = 540;
          plat.curY += plat.vy * dt;
          plat.alpha = Math.max(0, plat.alpha - dt * 1.9);
          plat.visible = plat.alpha > 0.02;
        }
      }
      continue;
    }

    if (plat.kind === 'fake') {
      // Looks solid until player steps near/touches top
      if (!plat.triggered) {
        const touchesTop =
          player.x + player.w > plat.curX + 2 &&
          player.x < plat.curX + plat.w - 2 &&
          player.y + player.h >= plat.curY - 2 &&
          player.y + player.h <= plat.curY + 14;
        if (touchesTop) {
          plat.triggered = true;
          plat.active = false;
          sim.pendingSounds.push('fake_door');
          sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.35);
          showToast(sim, 'Fake floor!', 1.0);
          spawnBurst(sim, plat.curX + plat.w * 0.5, plat.curY + 10, 14, PALETTE.platformTop, 60, 190, 480, 3, 6, 0.25, 0.55);
        }
      } else {
        plat.alpha = Math.max(0, plat.alpha - dt * 4.2);
        plat.curY += 260 * dt;
        plat.visible = plat.alpha > 0.02;
      }
      continue;
    }

    if (plat.kind === 'falling') {
      if (!plat.triggered && isRectTriggered(player, plat.triggerX, plat.triggerRect)) {
        plat.triggered = true;
        plat.triggerTimer = 0;
        sim.pendingSounds.push('trap');
        sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.2);
      }
      if (plat.triggered && !plat.completed) {
        plat.triggerTimer += dt;
        const delay = plat.delay ?? 0.03;
        if (plat.triggerTimer >= delay) {
          const targetY = plat.y + (plat.dy ?? 260);
          const fallSpeed = plat.fallSpeed ?? 720;
          const nextY = plat.curY + fallSpeed * dt;
          if (nextY >= targetY) {
            plat.curY = targetY;
            plat.completed = true;
            plat.vy = 0;
            sim.pendingSounds.push('thud');
            sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.58);
            spawnBurst(sim, plat.curX + plat.w * 0.5, plat.curY + plat.h, 14, PALETTE.platformBody, 60, 220, 420, 3, 6, 0.25, 0.5);
          } else {
            plat.vy = fallSpeed;
            plat.curY = nextY;
          }
          // Crush player if falling slab hits player while descending
          if (!player.dead && plat.vy > 0 && aabbOverlap(player.x + 2, player.y + 2, player.w - 4, player.h - 4, plat.curX, plat.curY, plat.w, plat.h)) {
            killPlayer(sim, 'Squished by a ceiling');
          }
        }
      }
      continue;
    }

    if (plat.kind === 'wall') {
      if (!plat.triggered && isRectTriggered(player, plat.triggerX, plat.triggerRect)) {
        plat.triggered = true;
        plat.triggerTimer = 0;
        sim.pendingSounds.push('trap');
        sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.28);
      }
      if (plat.triggered && !plat.completed) {
        const targetX = plat.x + (plat.dx ?? 0);
        const targetY = plat.y + (plat.dy ?? 0);
        const speed = plat.speed ?? 480;
        const ddx = targetX - plat.curX;
        const ddy = targetY - plat.curY;
        const dist = Math.hypot(ddx, ddy);
        if (dist <= speed * dt || dist < 1) {
          plat.curX = targetX;
          plat.curY = targetY;
          plat.completed = true;
          sim.pendingSounds.push('thud');
          sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.36);
        } else {
          plat.vx = (ddx / dist) * speed;
          plat.vy = (ddy / dist) * speed;
          plat.curX += plat.vx * dt;
          plat.curY += plat.vy * dt;
        }
      }
    }
  }
}

function updateSpikes(sim: SimState, dt: number): void {
  const player = sim.player;
  for (const sp of sim.spikes) {
    if (sp.hidden && !sp.triggered && isRectTriggered(player, sp.triggerX, sp.triggerRect)) {
      sp.triggered = true;
      sp.triggerTimer = 0;
      sim.pendingSounds.push('trap');
      sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.22);
    }

    if (sp.hidden && sp.triggered) {
      sp.triggerTimer += dt;
      if (sp.triggerTimer >= (sp.delay ?? 0)) {
        sp.revealed = true;
        sp.popProgress = Math.min(1, sp.popProgress + dt * 11.5);
      }
    }

    if (sp.dx || sp.dy) {
      const speed = sp.speed ?? 2.0;
      sp.phase += dt * speed;
      const offset = (1 - Math.cos(sp.phase)) * 0.5;
      sp.curX = sp.x + (sp.dx ?? 0) * offset;
      sp.curY = sp.y + (sp.dy ?? 0) * offset;
    }

    // Check lethal spike collision (generous forgiving inset so near-misses feel fair!)
    if (!player.dead && !player.won && player.invulnTimer <= 0 && sp.revealed && sp.popProgress > 0.35) {
      const padX = 5;
      const padTop = 7;
      const activeH = sp.h * sp.popProgress;
      const sx = sp.curX + padX;
      const sy = sp.curY + (sp.h - activeH) + padTop;
      const sw = Math.max(4, sp.w - padX * 2);
      const sh = Math.max(4, activeH - padTop);
      if (aabbOverlap(player.x + 2, player.y + 2, player.w - 4, player.h - 2, sx, sy, sw, sh)) {
        killPlayer(sim, 'Impaled by spikes');
      }
    }
  }
}

function updateDoors(sim: SimState, dt: number): void {
  const player = sim.player;
  const cx = player.x + player.w * 0.5;
  for (const door of sim.doors) {
    if (door.laughTimer > 0) {
      door.laughTimer = Math.max(0, door.laughTimer - dt);
    }

    // Door troll triggers (fake door spring or real door hop!)
    if (!door.triggered && door.triggerX !== undefined && cx >= door.triggerX) {
      door.triggered = true;
      if (door.fake) {
        door.revealFake = true;
        door.laughTimer = 1.6;
        sim.pendingSounds.push('fake_door');
        sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.45);
        showToast(sim, 'Wrong door!', 1.2);
        triggerIds(sim, door.triggersIds);
        spawnBurst(sim, door.curX + door.w * 0.5, door.curY + door.h * 0.5, 16, PALETTE.spikeFill, 60, 200, 380, 3, 6, 0.3, 0.65);
      } else if (door.dodgeToX !== undefined && !door.dodged) {
        door.dodged = true;
        sim.pendingSounds.push('trap');
        sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.32);
        showToast(sim, 'Not so fast!', 1.0);
        spawnBurst(sim, door.curX + door.w * 0.5, door.curY + door.h * 0.5, 12, PALETTE.doorGlow, 50, 160, 180, 3, 6, 0.25, 0.5);
      }
    }

    // Smoothly scoot dodging real door to its new resting spot
    if (door.dodged && door.dodgeToX !== undefined) {
      const targetY = door.dodgeToY ?? door.y;
      door.curX += (door.dodgeToX - door.curX) * Math.min(1, dt * 14);
      door.curY += (targetY - door.curY) * Math.min(1, dt * 14);
    }

    // Check reaching exit door
    if (!player.dead && !player.won) {
      const hitDoor = aabbOverlap(
        player.x + 2,
        player.y + 2,
        player.w - 4,
        player.h - 4,
        door.curX + 6,
        door.curY + 8,
        door.w - 12,
        door.h - 8
      );
      if (hitDoor) {
        if (door.fake) {
          door.revealFake = true;
          door.laughTimer = 1.6;
          triggerIds(sim, door.triggersIds);
          killPlayer(sim, 'Tricked by a fake exit');
        } else {
          player.won = true;
          door.openAnim = 1;
          sim.status = 'levelcomplete';
          sim.progress = 100;
          sim.pendingSounds.push('complete');
          spawnBurst(sim, door.curX + door.w * 0.5, door.curY + door.h * 0.4, 24, PALETTE.doorInner, 80, 260, 260, 3, 7, 0.4, 0.85);
          spawnBurst(sim, door.curX + door.w * 0.5, door.curY + door.h * 0.4, 14, PALETTE.primary, 60, 210, 200, 3, 6, 0.35, 0.7);
        }
      }
    }
  }
}

function updatePlayerPhysics(sim: SimState, input: InputState, dt: number): void {
  const p = sim.player;
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

  // Horizontal velocity with crisp acceleration / deceleration
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    p.facing = moveDir > 0 ? 1 : -1;
    const accel = p.onGround ? PHYSICS.GROUND_ACCEL : PHYSICS.AIR_ACCEL;
    const targetVx = moveDir * PHYSICS.MOVE_SPEED;
    if (p.vx < targetVx) {
      p.vx = Math.min(targetVx, p.vx + accel * dt);
    } else if (p.vx > targetVx) {
      p.vx = Math.max(targetVx, p.vx - accel * dt);
    }
  } else {
    const decel = p.onGround ? PHYSICS.GROUND_DECEL : PHYSICS.AIR_DECEL;
    if (p.vx > 0) {
      p.vx = Math.max(0, p.vx - decel * dt);
    } else if (p.vx < 0) {
      p.vx = Math.min(0, p.vx + decel * dt);
    }
  }

  // Coyote time & jump buffer
  if (p.onGround) {
    p.coyoteTimer = PHYSICS.COYOTE_TIME;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    p.jumpBufferTimer = PHYSICS.JUMP_BUFFER;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  // Execute buffered jump if grounded or in coyote window
  if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
    p.vy = PHYSICS.JUMP_VELOCITY;
    p.onGround = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.scaleX = 0.82;
    p.scaleY = 1.22;
    sim.pendingSounds.push('jump');
    spawnDirectionalDust(sim, p.x + p.w * 0.5, p.y + p.h, 5, '#BBBBBB');
  }

  // Variable jump height cut on early release
  if (input.jumpJustReleased && p.vy < -120) {
    p.vy *= PHYSICS.JUMP_CUT_MULT;
  }

  // Apply gravity (clamped to MAX_FALL_SPEED so player can never tunnel)
  p.vy = Math.min(PHYSICS.MAX_FALL_SPEED, p.vy + PHYSICS.GRAVITY * dt);

  // Move horizontally (carry moving platform displacement too)
  p.x += (p.vx + p.platformCarryVx) * dt;
  p.platformCarryVx = 0;

  // Resolve horizontal collisions
  for (const plat of sim.platforms) {
    if (!plat.active) continue;
    if (aabbOverlap(p.x, p.y + 1, p.w, p.h - 2, plat.curX, plat.curY, plat.w, plat.h)) {
      if (p.x + p.w * 0.5 < plat.curX + plat.w * 0.5) {
        p.x = plat.curX - p.w;
      } else {
        p.x = plat.curX + plat.w;
      }
      p.vx = 0;
    }
  }

  // Move vertically
  p.wasOnGround = p.onGround;
  p.onGround = false;
  p.y += (p.vy + p.platformCarryVy) * dt;
  p.platformCarryVy = 0;

  // Resolve vertical collisions
  let ridingPlatform: PlatformRuntime | null = null;
  for (const plat of sim.platforms) {
    if (!plat.active) continue;
    if (aabbOverlap(p.x + 1, p.y, p.w - 2, p.h, plat.curX, plat.curY, plat.w, plat.h)) {
      if (p.vy >= 0 && p.y + p.h - p.vy * dt <= plat.curY + 14) {
        p.y = plat.curY - p.h;
        if (!p.wasOnGround && p.vy > 140) {
          p.scaleX = 1.24;
          p.scaleY = 0.76;
          sim.pendingSounds.push('land');
          spawnDirectionalDust(sim, p.x + p.w * 0.5, p.y + p.h, 4, '#BBBBBB');
        }
        p.vy = 0;
        p.onGround = true;
        ridingPlatform = plat;
      } else if (p.vy < 0) {
        p.y = plat.curY + plat.h;
        p.vy = 0;
      }
    }
  }

  // Carry velocity from moving platform underneath feet
  if (ridingPlatform && ridingPlatform.kind === 'moving') {
    p.platformCarryVx = ridingPlatform.vx;
    p.platformCarryVy = ridingPlatform.vy;
  }

  // Walk cycle synced to actual distance traveled
  if (p.onGround && Math.abs(p.vx) > 8) {
    p.walkDist += Math.abs(p.vx) * dt;
  }

  // Smooth squash-and-stretch recovery
  const spring = 1 - Math.exp(-16 * dt);
  p.scaleX += (1 - p.scaleX) * spring;
  p.scaleY += (1 - p.scaleY) * spring;

  // Idle blinking
  p.blinkTimer -= dt;
  if (p.blinkTimer < -0.11) {
    p.blinkTimer = 2.4 + Math.random() * 2.2;
  }

  // Scarf trail follow
  const anchorX = p.x + p.w * 0.5 - p.facing * 7;
  const anchorY = p.y + 16;
  p.scarfTrail[0].x = anchorX;
  p.scarfTrail[0].y = anchorY;
  for (let i = 1; i < p.scarfTrail.length; i++) {
    const prev = p.scarfTrail[i - 1];
    const curr = p.scarfTrail[i];
    curr.x += (prev.x - p.facing * 3 - curr.x) * Math.min(1, dt * 18);
    curr.y += (prev.y + Math.sin(sim.time * 9 + i) * 1.1 - curr.y) * Math.min(1, dt * 18);
  }

  // Fall off world check
  if (p.y > sim.level.killY) {
    killPlayer(sim, 'Fell into the abyss');
  }
}

/**
 * Main deterministic simulation step. Safe to call from requestAnimationFrame
 * or headless Node unit tests!
 */
export function stepSim(sim: SimState, input: InputState, rawDt: number): void {
  const dt = Math.min(PHYSICS.MAX_DT, Math.max(0, rawDt));
  sim.time += dt;

  // Decay camera shake and flash even during hitstop
  sim.shakeTrauma = Math.max(0, sim.shakeTrauma - dt * 2.3);
  sim.flashTimer = Math.max(0, sim.flashTimer - dt);
  if (sim.toastTimer > 0) {
    sim.toastTimer = Math.max(0, sim.toastTimer - dt);
    if (sim.toastTimer === 0) sim.toastText = '';
  }

  // Always animate particles
  updateParticles(sim, dt);

  // Brief hitstop freeze for juicy death impact
  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return;
  }

  if (sim.status === 'dying') {
    sim.player.deathTimer += dt;
    if (sim.player.deathTimer >= PHYSICS.DEATH_DURATION) {
      if (sim.hearts <= 0) {
        sim.status = 'gameover';
      } else {
        respawnSim(sim);
      }
    }
    return;
  }

  if (sim.status !== 'playing') {
    return;
  }

  sim.levelTimer += dt;

  // Sub-stepped physics so fast falls never tunnel thin platforms
  const steps = Math.max(1, Math.ceil(dt / PHYSICS.FIXED_DT));
  const subDt = dt / steps;

  for (let s = 0; s < steps; s++) {
    const stepInput: InputState =
      s === 0
        ? input
        : {
            left: input.left,
            right: input.right,
            jumpHeld: input.jumpHeld,
            jumpJustPressed: false,
            jumpJustReleased: false,
          };

    updatePlatforms(sim, subDt);
    updatePlayerPhysics(sim, stepInput, subDt);
    updateSpikes(sim, subDt);
    updateDoors(sim, subDt);
    if (sim.status !== 'playing') break;
  }

  // Update progress % toward real exit door
  const realDoor = sim.doors.find((d) => !d.fake);
  if (realDoor) {
    const span = Math.max(1, realDoor.curX - sim.level.spawnX);
    const pct = Math.round(Math.max(0, Math.min(100, ((sim.player.x - sim.level.spawnX) / span) * 100)));
    if (sim.status === 'playing') {
      sim.progress = Math.min(99, pct);
    }
  }

  updateCamera(sim, dt);
}
