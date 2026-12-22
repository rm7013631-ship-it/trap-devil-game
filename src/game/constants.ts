/**
 * Single source of truth for Trap Devil physics constants and Pure White Theme palette.
 */
export const PHYSICS = {
  // Player hitbox (world pixels)
  PLAYER_W: 24,
  PLAYER_H: 30,

  // Adjustable horizontal movement (snappy, responsive, zero ice-skating)
  MOVE_SPEED: 268,
  GROUND_ACCEL: 2550,
  GROUND_DECEL: 2850,
  AIR_ACCEL: 1750,
  AIR_DECEL: 950,

  // Adjustable vertical jump & gravity
  GRAVITY: 1580,
  JUMP_VELOCITY: -545,
  JUMP_CUT_MULT: 0.46,
  MAX_FALL_SPEED: 780,

  // Forgiving platformer feel
  COYOTE_TIME: 0.105,
  JUMP_BUFFER: 0.125,

  // Simulation timing
  MAX_DT: 0.05,
  FIXED_DT: 1 / 120,
  HITSTOP_DEATH: 0.065,
  DEATH_DURATION: 0.58,

  // Hearts per level attempt before Game Over screen (fast respawn on deaths 1..4)
  MAX_HEARTS: 5,

  // Camera framing
  VIEW_WORLD_W: 960,
  VIEW_WORLD_H: 540,
  CAMERA_LERP_X: 7.5,
  CAMERA_LERP_Y: 6.0,

  // Pooled particle ring buffer size
  MAX_PARTICLES: 128,
} as const;

export const JUMP_METRICS = {
  MAX_HEIGHT: (PHYSICS.JUMP_VELOCITY * PHYSICS.JUMP_VELOCITY) / (2 * PHYSICS.GRAVITY),
  FLAT_AIRTIME: (2 * Math.abs(PHYSICS.JUMP_VELOCITY)) / PHYSICS.GRAVITY,
  MAX_FLAT_GAP: PHYSICS.MOVE_SPEED * ((2 * Math.abs(PHYSICS.JUMP_VELOCITY)) / PHYSICS.GRAVITY),
} as const;

/** Strict PURE WHITE minimalist color palette */
export const PALETTE = {
  bgPure: '#FFFFFF',
  bgParallaxFar: '#F3F3F5',
  bgParallaxMid: '#ECECEF',
  bgMote: 'rgba(23, 23, 23, 0.08)',

  platformBody: '#222222',
  platformTop: '#3A3A3A',
  platformBottom: '#141414',
  platformMortar: '#191919',
  platformShadow: 'rgba(0, 0, 0, 0.08)',
  platformCrack: '#F4B942',
  platformFake: '#2B2B2B',

  ironBody: '#333333',
  ironHighlight: '#4E4E4E',
  ironRivet: '#9A9A9A',

  playerBody: '#2563EB',
  playerShade: '#1D4ED8',
  playerHighlight: '#60A5FA',
  playerFace: '#EFF6FF',
  playerEye: '#171717',
  playerScarf: '#F4B942',

  spikeFill: '#FF3333',
  spikeTip: '#FF8E8E',
  spikeDark: '#C81E1E',

  doorFrame: '#15803D',
  doorInner: '#20B86A',
  doorDeep: '#126434',
  doorGlow: 'rgba(32, 184, 106, 0.14)',

  doorFakeFrame: '#B91C1C',
  doorFakeInner: '#FF3333',
  doorFakeDeep: '#7F1D1D',
  doorFakeGlow: 'rgba(255, 51, 51, 0.14)',

  primary: '#F4B942',
  text: '#171717',
  textMuted: '#777777',
  border: '#E5E5E5',
} as const;
