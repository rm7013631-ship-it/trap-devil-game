export type GameMode =
  | 'title'
  | 'playing'
  | 'paused'
  | 'levelcomplete'
  | 'gameover'
  | 'victory';

export type PlatformKind =
  | 'solid'
  | 'vanish'       // Disappears abruptly on trigger
  | 'collapse'     // Shakes when stepped on, then falls away
  | 'fake'         // Looks solid, drops/fades the instant player touches it (with subtle tell)
  | 'falling'      // Falling ceiling / crusher slab
  | 'moving'       // Oscillating moving platform
  | 'wall'         // Sudden moving wall / piston that slides into place
  | 'invisible_hole'; // Looks solid until triggered, then reveals an empty pit

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  /** Optional trigger threshold: when player's center X passes triggerX (or enters triggerRect) */
  triggerX?: number;
  triggerRect?: { x: number; y: number; w: number; h: number };
  /** Delay before collapse/drop after trigger (seconds) */
  delay?: number;
  /** Movement target or patrol offset */
  dx?: number;
  dy?: number;
  speed?: number;
  /** For falling ceilings: wait at bottom, then optional reset? */
  fallSpeed?: number;
  /** Optional visual tell override (subtle crack/pebble/glint) */
  tell?: 'crack' | 'shimmer' | 'pebble' | 'seam' | 'none';
}

export interface PlatformRuntime extends PlatformDef {
  curX: number;
  curY: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  active: boolean;      // Whether solid collision is enabled
  visible: boolean;
  triggered: boolean;
  triggerTimer: number;
  shakeTimer: number;
  alpha: number;
  phase: number;        // For moving oscillation
  completed: boolean;   // For one-shot sliding walls/ceilings
}

export type SpikeDir = 'up' | 'down' | 'left' | 'right';

export interface SpikeDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  dir: SpikeDir;
  /** Hidden initially until triggered? */
  hidden?: boolean;
  triggerX?: number;
  triggerRect?: { x: number; y: number; w: number; h: number };
  delay?: number;
  /** Pop-up animation distance (defaults to h or w) */
  popDistance?: number;
  /** Patrol / moving spike */
  dx?: number;
  dy?: number;
  speed?: number;
}

export interface SpikeRuntime extends SpikeDef {
  curX: number;
  curY: number;
  revealed: boolean;
  triggered: boolean;
  triggerTimer: number;
  popProgress: number; // 0 = retracted, 1 = fully extended
  phase: number;
}

export interface DoorDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fake?: boolean;
  /** When player gets within triggerDistance of the door, trigger troll action */
  triggerX?: number;
  /** Shift real door slightly to dodge player once! */
  dodgeToX?: number;
  dodgeToY?: number;
  /** Trigger other platform/spike ids when approaching this door */
  triggersIds?: string[];
}

export interface DoorRuntime extends DoorDef {
  curX: number;
  curY: number;
  triggered: boolean;
  dodged: boolean;
  openAnim: number; // 0..1
  laughTimer: number; // For fake door smirk flash
  revealFake: boolean;
}

export interface SignDef {
  x: number;
  y: number;
  text: string;
}

export interface TorchDef {
  x: number;
  y: number;
}

export interface LevelDef {
  index: number; // 0-based
  title: string;
  subtitle: string;
  worldWidth: number;
  worldHeight: number;
  spawnX: number;
  spawnY: number;
  killY: number;
  platforms: PlatformDef[];
  spikes: SpikeDef[];
  doors: DoorDef[];
  signs?: SignDef[];
  torches?: TorchDef[];
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  scaleX: number;
  scaleY: number;
  walkDist: number;
  blinkTimer: number;
  dead: boolean;
  deathTimer: number;
  deathCause: string;
  won: boolean;
  wasOnGround: boolean;
  platformCarryVx: number;
  platformCarryVy: number;
  invulnTimer: number;
  scarfTrail: Array<{ x: number; y: number }>;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
}

export type SoundEvent =
  | 'jump'
  | 'land'
  | 'death'
  | 'trap'
  | 'collapse'
  | 'fake_door'
  | 'complete'
  | 'thud'
  | 'button';

export interface SimState {
  level: LevelDef;
  player: PlayerState;
  platforms: PlatformRuntime[];
  spikes: SpikeRuntime[];
  doors: DoorRuntime[];
  particles: Particle[];
  particleCursor: number;
  cameraX: number;
  cameraY: number;
  shakeTrauma: number;
  hitstopTimer: number;
  flashTimer: number;
  time: number;
  levelTimer: number;
  hearts: number;
  maxHearts: number;
  deathsThisLevel: number;
  progress: number; // 0..100
  status: 'playing' | 'dying' | 'respawning' | 'levelcomplete' | 'gameover';
  toastText: string;
  toastTimer: number;
  pendingSounds: SoundEvent[];
  lastTrollId: string;
}

export interface SaveProgress {
  unlockedLevel: number; // highest 0-based level index unlocked
  completedLevels: number[];
  bestDeaths: Record<number, number>;
  bestTimes: Record<number, number>;
  totalDeaths: number;
  muted: boolean;
}

export interface GameSnapshot {
  mode: GameMode;
  levelIndex: number;
  levelCount: number;
  levelTitle: string;
  levelSubtitle: string;
  hearts: number;
  maxHearts: number;
  deathsThisLevel: number;
  totalDeaths: number;
  levelTime: number;
  progress: number;
  muted: boolean;
  unlockedLevel: number;
  completedLevels: number[];
  bestDeaths: Record<number, number>;
  bestTimes: Record<number, number>;
  deathCause: string;
  toastText: string;
  isTouchDevice: boolean;
  hasNextLevel: boolean;
}
