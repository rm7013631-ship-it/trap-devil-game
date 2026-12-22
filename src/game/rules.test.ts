import assert from 'node:assert/strict';
import test from 'node:test';
import { JUMP_METRICS, PHYSICS } from './constants';
import { getLevelCount, LEVELS } from './levels';
import { createSimState, respawnSim, stepSim } from './physics';
import type { InputState } from './types';

const IDLE: InputState = {
  left: false,
  right: false,
  jumpHeld: false,
  jumpJustPressed: false,
  jumpJustReleased: false,
};

const RIGHT: InputState = {
  left: false,
  right: true,
  jumpHeld: false,
  jumpJustPressed: false,
  jumpJustReleased: false,
};

test('there are at least 10 unique handcrafted levels', () => {
  assert.ok(getLevelCount() >= 10, `Expected >= 10 levels, got ${getLevelCount()}`);
  const titles = new Set(LEVELS.map((l) => l.title));
  assert.equal(titles.size, LEVELS.length, 'Level titles should be unique');
});

test('every level survives 3 seconds without input on spawn and has a real exit door', () => {
  for (const level of LEVELS) {
    assert.ok(
      level.doors.some((d) => !d.fake),
      `Level ${level.index + 1} (${level.title}) must have at least one real exit door`
    );

    const sim = createSimState(level);
    for (let i = 0; i < 180; i++) {
      stepSim(sim, IDLE, 1 / 60);
    }
    assert.equal(
      sim.status,
      'playing',
      `Level ${level.index + 1} (${level.title}) failed idle spawn check: ${sim.status} (${sim.player.deathCause})`
    );
    assert.equal(sim.player.onGround, true, `Level ${level.index + 1} player should settle solidly on ground`);
  }
});

test('jump metrics match playable reachability bounds', () => {
  assert.ok(JUMP_METRICS.MAX_HEIGHT >= 85 && JUMP_METRICS.MAX_HEIGHT <= 115);
  assert.ok(JUMP_METRICS.MAX_FLAT_GAP >= 165 && JUMP_METRICS.MAX_FLAT_GAP <= 215);
});

test('horizontal movement and jumping work crisply with variable jump cut', () => {
  const sim = createSimState(LEVELS[0]);
  stepSim(sim, IDLE, 1 / 60);
  const startX = sim.player.x;
  const startY = sim.player.y;

  // Move right for 0.35s
  for (let i = 0; i < 21; i++) {
    stepSim(sim, RIGHT, 1 / 60);
  }
  assert.ok(sim.player.x > startX + 60, 'Player should move right smoothly');

  // Press jump on ground
  stepSim(sim, { ...RIGHT, jumpHeld: true, jumpJustPressed: true }, 1 / 60);
  assert.ok(sim.player.vy < -400, 'Player should launch upward on jump');

  // Continue rising a bit
  for (let i = 0; i < 6; i++) {
    stepSim(sim, { ...RIGHT, jumpHeld: true }, 1 / 60);
  }
  assert.ok(sim.player.y < startY - 25, 'Player should rise off the floor');

  // Early release cuts upward velocity
  const vyBeforeCut = sim.player.vy;
  stepSim(sim, { ...RIGHT, jumpHeld: false, jumpJustReleased: true }, 1 / 60);
  assert.ok(sim.player.vy > vyBeforeCut, 'Releasing jump early should damp upward velocity');
});

test('collision prevents tunneling through solid floor at max fall speed', () => {
  const sim = createSimState(LEVELS[0]);
  sim.player.x = 100;
  sim.player.y = 320;
  sim.player.vy = PHYSICS.MAX_FALL_SPEED;

  for (let i = 0; i < 40; i++) {
    stepSim(sim, IDLE, 1 / 60);
  }
  assert.equal(sim.status, 'playing');
  assert.equal(sim.player.onGround, true);
  assert.equal(Math.round(sim.player.y + sim.player.h), 410);
});

test('coyote time lets player jump briefly after walking off a ledge', () => {
  const sim = createSimState(LEVELS[0]);
  sim.player.x = 300;
  sim.player.y = 410 - PHYSICS.PLAYER_H;
  sim.player.onGround = true;
  sim.player.coyoteTimer = PHYSICS.COYOTE_TIME;

  // Step off ground without landing
  sim.player.onGround = false;
  sim.player.coyoteTimer = 0.05;
  stepSim(sim, { ...IDLE, jumpHeld: true, jumpJustPressed: true }, 1 / 60);
  assert.ok(sim.player.vy < -400, 'Coyote jump should trigger cleanly');
});

test('level 1 vanishing floor triggers on approach and resets on respawn', () => {
  const sim = createSimState(LEVELS[0]);
  const vanishPlat = sim.platforms.find((p) => p.id === 'l1-vanish')!;
  assert.ok(vanishPlat.active);

  sim.player.x = 305;
  stepSim(sim, RIGHT, 1 / 60);
  assert.equal(vanishPlat.triggered, true);

  for (let i = 0; i < 10; i++) {
    stepSim(sim, RIGHT, 1 / 60);
  }
  assert.equal(vanishPlat.active, false, 'Vanishing floor should disable collision after delay');

  respawnSim(sim);
  const resetPlat = sim.platforms.find((p) => p.id === 'l1-vanish')!;
  assert.equal(resetPlat.triggered, false);
  assert.equal(resetPlat.active, true, 'Respawn must restore triggered traps cleanly');
});

test('fake door triggers trap instead of completing level; real door completes level', () => {
  const sim = createSimState(LEVELS[4]); // Level 5 has fake & real doors
  const fakeDoor = sim.doors.find((d) => d.fake)!;

  // Walk into fake door
  sim.player.x = fakeDoor.x + 8;
  sim.player.y = fakeDoor.y + 16;
  sim.player.invulnTimer = 0;
  stepSim(sim, IDLE, 1 / 60);
  assert.equal(sim.status, 'dying', 'Fake door must kill/troll player instead of winning');
  assert.equal(fakeDoor.revealFake, true);

  // Respawn and touch real door
  respawnSim(sim);
  const refreshedRealDoor = sim.doors.find((d) => !d.fake)!;
  sim.player.x = refreshedRealDoor.x + 8;
  sim.player.y = refreshedRealDoor.y + 16;
  sim.player.invulnTimer = 0;
  // Bypass dodge trigger by moving straight onto dodged pos if any
  if (refreshedRealDoor.dodgeToX !== undefined) {
    refreshedRealDoor.dodged = true;
    refreshedRealDoor.triggered = true;
    refreshedRealDoor.curX = refreshedRealDoor.dodgeToX;
    refreshedRealDoor.curY = refreshedRealDoor.dodgeToY ?? refreshedRealDoor.y;
    sim.player.x = refreshedRealDoor.curX + 8;
    sim.player.y = refreshedRealDoor.curY + 16;
  }
  stepSim(sim, IDLE, 1 / 60);
  assert.equal(sim.status, 'levelcomplete', 'Real exit door should complete level');
});

test('losing all hearts transitions cleanly to gameover', () => {
  const sim = createSimState(LEVELS[0], { hearts: 1 });
  sim.player.x = 360;
  sim.player.y = sim.level.killY + 20;
  stepSim(sim, IDLE, 1 / 60);
  assert.equal(sim.status, 'dying');
  assert.equal(sim.hearts, 0);

  for (let i = 0; i < 60; i++) {
    stepSim(sim, IDLE, 1 / 60);
  }
  assert.equal(sim.status, 'gameover', 'Running out of hearts must show Game Over state');
});
