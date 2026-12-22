/**
 * Single source of truth for Trap Devil physics and layout constants.
 * Adjustable movement and jump speeds live here so physics feel crisp and predictable.
 */
export const PHYSICS = {
  // Player hitbox (world pixels)
  PLAYER_W: 24,
  PLAYER_H: 30,

  // Horizontal movement (tight, snappy, zero ice-skating)
  MOVE_SPEED: 268,
  GROUND_ACCEL: 2500,
  GROUND_DECEL: 2800,
  AIR_ACCEL: 1750,
  AIR_DECEL: 950,

  // Vertical jump & gravity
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
  DEATH_DURATION: 0.62,

  // Hearts per level attempt before Game Over screen (instant respawn on deaths 1..4)
  MAX_HEARTS: 5,

  // Camera framing
  VIEW_WORLD_W: 960,
  VIEW_WORLD_H: 540,
  CAMERA_LERP_X: 7.5,
  CAMERA_LERP_Y: 6.0,

  // Pooled particle ring buffer size
  MAX_PARTICLES: 128,
} as const;

/** Derived jump metrics (used by unit tests to ensure level solvability) */
export const JUMP_METRICS = {
  // Peak height = v^2 / (2g) ~ 94px
  MAX_HEIGHT: (PHYSICS.JUMP_VELOCITY * PHYSICS.JUMP_VELOCITY) / (2 * PHYSICS.GRAVITY),
  // Airtime on flat ground = 2 * |v| / g ~ 0.69s
  FLAT_AIRTIME: (2 * Math.abs(PHYSICS.JUMP_VELOCITY)) / PHYSICS.GRAVITY,
  // Max flat horizontal jump distance ~ 185px
  MAX_FLAT_GAP: PHYSICS.MOVE_SPEED * ((2 * Math.abs(PHYSICS.JUMP_VELOCITY)) / PHYSICS.GRAVITY),
} as const;

export const PALETTE = {
  bgDeep: '#13111c',
  bgMid: '#1a1726',
  bgArch: '#221e33',
  bgMist: 'rgba(19, 17, 28, 0.35)',
  stoneBody: '#34304a',
  stoneTop: '#565078',
  stoneBottom: '#201c2e',
  stoneMortar: '#262238',
  stoneCrack: '#d97706',
  ironBody: '#3f3d56',
  ironHighlight: '#6b6891',
  ironRivet: '#9a96ba',
  fakeTint: '#3b3556',
  impBody: '#f59e0b',
  impShade: '#b45309',
  impCream: '#fef3c7',
  impEye: '#14111c',
  impScarf: '#f97316',
  spikeFill: '#ff3b5c',
  spikeTip: '#ff9eb0',
  spikeDark: '#991b33',
  doorFrame: '#064e3b',
  doorInner: '#10b981',
  doorGlow: '#34d399',
  doorFakeFrame: '#581c2b',
  doorFakeInner: '#be123c',
  torchGlow: 'rgba(251, 191, 36, 0.16)',
  torchCore: '#fde68a',
  torchFlame: '#f59e0b',
} as const;
