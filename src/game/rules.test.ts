import assert from 'node:assert/strict';
import test from 'node:test';
import { JUMP_METRICS, PHYSICS } from './constants';
import { getDifficultyTier, levelManager } from './levelManager';
import { createSimState, respawnSim, stepSim } from './physics';
import { getDifficultyProfile } from './rng';
import {
  AD_NO_REWARD_CALLBACK_MESSAGE,
  AD_NOT_VALUED_MESSAGE,
  AD_UNAVAILABLE_MESSAGE,
  MONETAG_SKIP_TAG_SCRIPT_URL,
  MONETAG_SKIP_TAG_ZONE_ID,
  MONETAG_VIGNETTE_SCRIPT_URL,
  MONETAG_VIGNETTE_ZONE_ID,
  MonetagAdService,
} from './ads';
import { shouldTriggerInterstitial, SkipAdController } from './skipController';
import { TEMPLATE_LIBRARY } from './templates';
import type { InputState } from './types';
import { validateLevel } from './validator';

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

test('template library contains all 12 requested categories', () => {
  const expected = [
    'basic_jump',
    'hidden_trap',
    'disappearing_floor',
    'moving_platform',
    'falling_object',
    'fake_safe_path',
    'spike_maze',
    'collapsing_platform',
    'fake_exit',
    'combination_trap',
    'precision_jump',
    'endless_challenge',
  ];
  assert.ok(TEMPLATE_LIBRARY.length >= 12);
  const ids = new Set(TEMPLATE_LIBRARY.map((t) => t.id));
  for (const id of expected) {
    assert.ok(ids.has(id as (typeof TEMPLATE_LIBRARY)[number]['id']), `Missing template category: ${id}`);
  }
});

test('difficulty tiers scale across all infinite progression brackets', () => {
  const checks: Array<[number, string]> = [
    [1, 'Easy'],
    [10, 'Easy'],
    [11, 'Medium'],
    [25, 'Medium'],
    [26, 'Advanced'],
    [50, 'Advanced'],
    [51, 'Hard'],
    [100, 'Hard'],
    [101, 'Expert'],
    [250, 'Expert'],
    [251, 'Very Challenging'],
    [500, 'Very Challenging'],
    [501, 'Endless'],
    [1000, 'Endless'],
  ];

  for (const [levelNumber, expectedTier] of checks) {
    assert.equal(getDifficultyProfile(levelNumber).tier, expectedTier, `Level ${levelNumber} tier mismatch`);
    assert.equal(getDifficultyTier(levelNumber - 1), expectedTier, `getDifficultyTier(${levelNumber - 1}) mismatch`);
  }

  // Higher levels escalate trap density / speed over early levels
  const easy = getDifficultyProfile(1);
  const endless = getDifficultyProfile(600);
  assert.ok(endless.segmentCount > easy.segmentCount, 'Endless levels should chain more segments');
  assert.ok(endless.speedScale > easy.speedScale, 'Endless levels should move faster');
});

test('seeded generation is deterministic per level and varied across levels', () => {
  const runA = levelManager.generateLevel(42);
  const runB = levelManager.generateLevel(42);
  assert.deepEqual(runA, runB, 'Same level index must reproduce the exact same level');

  const other = levelManager.generateLevel(43);
  assert.notEqual(
    JSON.stringify({ w: runA.worldWidth, p: runA.platforms.length, s: runA.spikes.length, t: runA.title }),
    JSON.stringify({ w: other.worldWidth, p: other.platforms.length, s: other.spikes.length, t: other.title }),
    'Adjacent generated levels should vary meaningfully'
  );
});

test('level manager metadata matches generated primary template title across pagination', () => {
  const indices = [0, 1, 7, 9, 10, 14, 19, 25, 49, 100, 500];
  for (const idx of indices) {
    const meta = levelManager.getLevelMeta(idx);
    const level = levelManager.generateLevel(idx);
    assert.equal(meta.levelNumber, idx + 1);
    assert.equal(meta.tier, getDifficultyTier(idx));
    assert.ok(
      level.title === meta.title || level.title === 'Safe Passage',
      `Meta title "${meta.title}" mismatch for level ${idx + 1} ("${level.title}")`
    );
  }
});

test('generated levels across every difficulty tier pass validation and survive 3s idle on spawn', () => {
  const sampleIndices = [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
    10, 24, 25, 49, 50, 99, 100, 249, 250, 499, 500, 999,
  ];

  for (const idx of sampleIndices) {
    const level = levelManager.generateLevel(idx);
    const validation = validateLevel(level);
    assert.equal(
      validation.valid,
      true,
      `Level ${idx + 1} (${level.title}) failed validation: ${validation.reason ?? 'unknown'}`
    );
    assert.ok(level.doors.some((d) => !d.fake), `Level ${idx + 1} must have a real exit door`);

    const sim = createSimState(level);
    for (let i = 0; i < 180; i++) {
      stepSim(sim, IDLE, 1 / 60);
    }
    assert.equal(
      sim.status,
      'playing',
      `Level ${idx + 1} (${level.title}) failed idle spawn check: ${sim.status} (${sim.player.deathCause})`
    );
    assert.equal(sim.player.onGround, true, `Level ${idx + 1} player should settle solidly on ground`);
  }
});

test('jump metrics match playable reachability bounds', () => {
  assert.ok(JUMP_METRICS.MAX_HEIGHT >= 85 && JUMP_METRICS.MAX_HEIGHT <= 115);
  assert.ok(JUMP_METRICS.MAX_FLAT_GAP >= 165 && JUMP_METRICS.MAX_FLAT_GAP <= 215);
});

test('horizontal movement and jumping work crisply with variable jump cut', () => {
  const sim = createSimState(levelManager.generateLevel(0));
  stepSim(sim, IDLE, 1 / 60);
  const startX = sim.player.x;
  const startY = sim.player.y;

  for (let i = 0; i < 21; i++) {
    stepSim(sim, RIGHT, 1 / 60);
  }
  assert.ok(sim.player.x > startX + 60, 'Player should move right smoothly');

  stepSim(sim, { ...RIGHT, jumpHeld: true, jumpJustPressed: true }, 1 / 60);
  assert.ok(sim.player.vy < -400, 'Player should launch upward on jump');

  for (let i = 0; i < 6; i++) {
    stepSim(sim, { ...RIGHT, jumpHeld: true }, 1 / 60);
  }
  assert.ok(sim.player.y < startY - 25, 'Player should rise off the floor');

  const vyBeforeCut = sim.player.vy;
  stepSim(sim, { ...RIGHT, jumpHeld: false, jumpJustReleased: true }, 1 / 60);
  assert.ok(sim.player.vy > vyBeforeCut, 'Releasing jump early should damp upward velocity');
});

test('collision prevents tunneling through solid floor at max fall speed', () => {
  const sim = createSimState(levelManager.generateLevel(0));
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

test('fake door triggers trap instead of completing level; real door completes level', () => {
  const fakeExitLevel = levelManager.generateLevel(7); // Level 8 introduces fake_exit template
  const sim = createSimState(fakeExitLevel);
  const fakeDoor = sim.doors.find((d) => d.fake);

  if (fakeDoor) {
    sim.player.x = fakeDoor.x + 8;
    sim.player.y = fakeDoor.y + 16;
    sim.player.invulnTimer = 0;
    stepSim(sim, IDLE, 1 / 60);
    assert.equal(sim.status, 'dying', 'Fake door must kill/troll player instead of winning');
    assert.equal(fakeDoor.revealFake, true);
  }

  respawnSim(sim);
  const refreshedRealDoor = sim.doors.find((d) => !d.fake)!;
  refreshedRealDoor.dodged = true;
  refreshedRealDoor.triggered = true;
  refreshedRealDoor.curX = refreshedRealDoor.dodgeToX ?? refreshedRealDoor.x;
  refreshedRealDoor.curY = refreshedRealDoor.dodgeToY ?? refreshedRealDoor.y;
  sim.player.x = refreshedRealDoor.curX + 8;
  sim.player.y = refreshedRealDoor.curY + 16;
  sim.player.invulnTimer = 0;
  stepSim(sim, IDLE, 1 / 60);
  assert.equal(sim.status, 'levelcomplete', 'Real exit door should complete level');
});

test('losing all hearts transitions cleanly to gameover', () => {
  const sim = createSimState(levelManager.generateLevel(0), { hearts: 1 });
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

test('automatic interstitial frequency triggers strictly after every 2 completed levels', () => {
  assert.equal(shouldTriggerInterstitial(0), false);
  assert.equal(shouldTriggerInterstitial(1), false); // Level 1 complete
  assert.equal(shouldTriggerInterstitial(2), true);  // Level 2 complete
  assert.equal(shouldTriggerInterstitial(3), true);  // Threshold met
});

test('MonetagAdService In-App Interstitial uses official inAppSettings and prevents duplicate triggers', async () => {
  const calls: unknown[] = [];
  const fakeWindow: Record<string, unknown> = {
    show_900001: async (opts: unknown) => {
      calls.push(opts);
      return {};
    },
  };
  const service = new MonetagAdService(
    {
      enabled: true,
      scriptUrl: 'https://example.invalid/sdk.js',
      mainZoneId: '900001',
      sdkFunctionName: 'show_900001',
      interstitialZoneId: '900001',
      rewardedZoneId: '900002',
      inPagePushZoneId: '',
    },
    fakeWindow
  );

  const first = await service.showInterstitialAd('evt-lvl2');
  assert.equal(first.completed, true);
  assert.equal(first.rewarded, false);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], {
    type: 'inApp',
    inAppSettings: {
      frequency: 1,
      capping: 0.1,
      interval: 30,
      timeout: 0,
      everyPage: false,
    },
  });

  // Duplicate event must NOT trigger another ad
  const dup = await service.showInterstitialAd('evt-lvl2');
  assert.equal(dup.completed, false);
  assert.equal(dup.reason, 'duplicate');
  assert.equal(calls.length, 1);

  // Separate failure event must fail cleanly without retry loop
  fakeWindow.show_900001 = async () => {
    throw new Error('blocked');
  };
  const failed = await service.showInterstitialAd('evt-lvl4');
  assert.equal(failed.completed, false);
  assert.equal(failed.reason, 'failed');
  const retrySame = await service.showInterstitialAd('evt-lvl4');
  assert.equal(retrySame.reason, 'duplicate');
});

test('MonetagAdService rewarded skip grants reward ONLY when reward_event_type === "valued"', async () => {
  let nextResp: unknown = { reward_event_type: 'non_valued' };
  const fakeWindow: Record<string, unknown> = {
    show_900002: async () => nextResp,
  };
  const service = new MonetagAdService(
    {
      enabled: true,
      scriptUrl: 'https://example.invalid/sdk.js',
      mainZoneId: '900001',
      sdkFunctionName: 'show_900001',
      interstitialZoneId: '900001',
      rewardedZoneId: '900002',
      inPagePushZoneId: '',
    },
    fakeWindow
  );

  const nonValued = await service.showRewardedAd('skip_level');
  assert.equal(nonValued.completed, false);
  assert.equal(nonValued.rewarded, false);
  assert.equal(nonValued.reason, 'not_valued');
  assert.equal(nonValued.message, AD_NOT_VALUED_MESSAGE);

  nextResp = undefined;
  const earlyClose = await service.showRewardedAd('skip_level');
  assert.equal(earlyClose.completed, false);
  assert.equal(earlyClose.rewarded, false);

  nextResp = { reward_event_type: 'valued' };
  const valued = await service.showRewardedAd('skip_level');
  assert.equal(valued.completed, true);
  assert.equal(valued.rewarded, true);
  assert.equal(valued.rewardEventType, 'valued');

  // Unconfigured / disabled service returns standard unavailable message
  const disabledService = new MonetagAdService({
    enabled: false,
    scriptUrl: '',
    mainZoneId: '',
    sdkFunctionName: '',
    interstitialZoneId: '',
    rewardedZoneId: '',
    inPagePushZoneId: '',
  });
  const disabled = await disabledService.showRewardedAd();
  assert.equal(disabled.completed, false);
  assert.equal(disabled.rewarded, false);
  assert.equal(disabled.message, AD_UNAVAILABLE_MESSAGE);
});

test('SkipAdController never skips on failed, unavailable, or unvalued ads, and skips only on verified valued completion', async () => {
  const failController = new SkipAdController(async () => ({
    completed: false,
    rewarded: false,
    reason: 'unavailable',
    message: AD_UNAVAILABLE_MESSAGE,
  }));
  const failed = await failController.attemptSkip(2);
  assert.equal(failed.skipped, false);
  assert.equal(failed.nextState.step, 'error');
  if (failed.nextState.step === 'error') {
    assert.equal(failed.nextState.message, AD_UNAVAILABLE_MESSAGE);
  }

  const unvaluedController = new SkipAdController(async () => ({
    completed: true,
    rewarded: false,
    reason: 'not_valued',
    message: AD_NOT_VALUED_MESSAGE,
  }));
  const unvalued = await unvaluedController.attemptSkip(2);
  assert.equal(unvalued.skipped, false);
  assert.equal(unvalued.nextState.step, 'error');
  if (unvalued.nextState.step === 'error') {
    assert.equal(unvalued.nextState.message, AD_NOT_VALUED_MESSAGE);
  }

  const okController = new SkipAdController(async () => ({
    completed: true,
    rewarded: true,
    rewardEventType: 'valued',
  }));
  const succeeded = await okController.attemptSkip(2);
  assert.equal(succeeded.skipped, true);
  assert.equal(succeeded.nextState.step, 'idle');
});

test('Vignette Banner zone 12547327 is kept separate and never grants Skip Level rewards', async () => {
  const vignetteService = new MonetagAdService({
    enabled: true,
    scriptUrl: MONETAG_VIGNETTE_SCRIPT_URL,
    mainZoneId: MONETAG_VIGNETTE_ZONE_ID,
    sdkFunctionName: `show_${MONETAG_VIGNETTE_ZONE_ID}`,
    interstitialZoneId: '',
    rewardedZoneId: MONETAG_VIGNETTE_ZONE_ID,
    inPagePushZoneId: '',
  });
  assert.equal(vignetteService.isRewardedConfigured(), false);
  const res = await vignetteService.showRewardedAd('skip_level');
  assert.equal(res.completed, false);
  assert.equal(res.rewarded, false);
  assert.equal(res.message, AD_UNAVAILABLE_MESSAGE);
});

test('Skip Tag zone 12547659 loads on demand without faking reward callbacks and handles blockers gracefully', async () => {
  let loaderOutcome: 'loaded' | 'already_loaded' | 'blocked_or_failed' = 'loaded';
  const tagService = new MonetagAdService(
    {
      enabled: true,
      scriptUrl: MONETAG_SKIP_TAG_SCRIPT_URL,
      mainZoneId: MONETAG_SKIP_TAG_ZONE_ID,
      sdkFunctionName: `show_${MONETAG_SKIP_TAG_ZONE_ID}`,
      interstitialZoneId: MONETAG_SKIP_TAG_ZONE_ID,
      rewardedZoneId: MONETAG_SKIP_TAG_ZONE_ID,
      inPagePushZoneId: '',
    },
    undefined,
    async () => loaderOutcome
  );

  // Never misclassified as a rewarded or Promise-interstitial SDK zone
  assert.equal(tagService.isRewardedConfigured(), false);
  assert.equal(tagService.isInterstitialConfigured(), false);

  // Loaded successfully -> honest no_reward_callback, NEVER skips!
  const loaded = await tagService.triggerSkipAd();
  assert.equal(loaded.completed, true);
  assert.equal(loaded.rewarded, false);
  assert.equal(loaded.reason, 'no_reward_callback');
  assert.equal(loaded.message, AD_NO_REWARD_CALLBACK_MESSAGE);

  const controller = new SkipAdController(() => tagService.triggerSkipAd());
  const noticeRes = await controller.attemptSkip(0);
  assert.equal(noticeRes.skipped, false);
  assert.equal(noticeRes.nextState.step, 'notice');

  // Blocked by ad/popup blocker -> clean error state with retry option
  loaderOutcome = 'blocked_or_failed';
  const blockedRes = await controller.attemptSkip(0);
  assert.equal(blockedRes.skipped, false);
  assert.equal(blockedRes.nextState.step, 'error');
  if (blockedRes.nextState.step === 'error') {
    assert.equal(blockedRes.nextState.message, AD_UNAVAILABLE_MESSAGE);
  }
});
