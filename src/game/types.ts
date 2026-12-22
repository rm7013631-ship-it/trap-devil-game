export type GameMode =
  | 'title'
  | 'playing'
  | 'paused'
  | 'levelcomplete'
  | 'gameover'
  | 'victory';

export type PlatformKind =
  | 'solid'
  | 'vanish'
  | 'collapse'
  | 'fake'
  | 'falling'
  | 'moving'
  | 'wall'
  | 'invisible_hole';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  triggerX?: number;
  triggerRect?: { x: number; y: number; w: number; h: number };
  delay?: number;
  dx?: number;
  dy?: number;
  speed?: number;
  fallSpeed?: number;
  tell?: 'crack' | 'shimmer' | 'pebble' | 'seam' | 'none';
}

export interface PlatformRuntime extends PlatformDef {
  curX: number;
  curY: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  active: boolean;
  visible: boolean;
  triggered: boolean;
  triggerTimer: number;
  shakeTimer: number;
  alpha: number;
  phase: number;
  completed: boolean;
}

export type SpikeDir = 'up' | 'down' | 'left' | 'right';

export interface SpikeDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  dir: SpikeDir;
  hidden?: boolean;
  triggerX?: number;
  triggerRect?: { x: number; y: number; w: number; h: number };
  delay?: number;
  popDistance?: number;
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
  popProgress: number;
  phase: number;
}

export interface DoorDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fake?: boolean;
  triggerX?: number;
  dodgeToX?: number;
  dodgeToY?: number;
  triggersIds?: string[];
}

export interface DoorRuntime extends DoorDef {
  curX: number;
  curY: number;
  triggered: boolean;
  dodged: boolean;
  openAnim: number;
  laughTimer: number;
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
  index: number;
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
  | 'button'
  | 'skip';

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
  progress: number;
  status: 'playing' | 'dying' | 'respawning' | 'levelcomplete' | 'gameover';
  toastText: string;
  toastTimer: number;
  pendingSounds: SoundEvent[];
  lastTrollId: string;
}

export interface SaveProgress {
  unlockedLevel: number;
  completedLevels: number[];
  skippedLevels: number[];
  bestDeaths: Record<number, number>;
  bestTimes: Record<number, number>;
  totalDeaths: number;
  completedSinceLastAd: number;
  lastInterstitialEventId: string;
  sfxEnabled: boolean;
  musicEnabled: boolean;
  sfxVolume: number;   // 0..1
  musicVolume: number; // 0..1
}

export interface GameSnapshot {
  mode: GameMode;
  levelIndex: number;
  levelTitle: string;
  levelSubtitle: string;
  difficultyTier: string;
  hearts: number;
  maxHearts: number;
  deathsThisLevel: number;
  totalDeaths: number;
  levelTime: number;
  progress: number;
  sfxEnabled: boolean;
  musicEnabled: boolean;
  sfxVolume: number;
  musicVolume: number;
  unlockedLevel: number;
  completedLevels: number[];
  skippedLevels: number[];
  bestDeaths: Record<number, number>;
  bestTimes: Record<number, number>;
  deathCause: string;
  toastText: string;
  bannerNotice: string;
  isTouchDevice: boolean;
  skipAdConfigured: boolean;
  interstitialConfigured: boolean;
  interstitialAdActive: boolean;
  completedSinceLastAd: number;
}
