import { SoundEngine } from './audio';
import { PHYSICS } from './constants';
import { getLevel, getLevelCount } from './levels';
import { createSimState, respawnSim, stepSim } from './physics';
import { renderGame } from './renderer';
import { loadProgress, resetProgress, saveProgress } from './storage';
import type { GameMode, GameSnapshot, InputState, SaveProgress, SimState } from './types';

type SnapshotListener = (snapshot: GameSnapshot) => void;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private listener: SnapshotListener;
  private sound: SoundEngine;
  private progress: SaveProgress;
  private sim: SimState;
  private mode: GameMode = 'title';
  private levelIndex = 0;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private resizeObserver: ResizeObserver | null = null;
  private width = 960;
  private height = 540;
  private lastEmittedKey = '';
  private isTouchDevice = false;
  private modalFrameDirty = true;

  // Unified input hub (keyboard + touch buttons)
  private keysHeld = new Set<string>();
  private touchHeld = { left: false, right: false, jump: false };
  private jumpQueuedPress = false;
  private jumpQueuedRelease = false;
  private prevJumpHeld = false;

  constructor(canvas: HTMLCanvasElement, listener: SnapshotListener) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.listener = listener;
    this.progress = loadProgress();
    this.sound = new SoundEngine(this.progress.muted);
    this.isTouchDevice = this.detectTouch();

    this.levelIndex = Math.min(this.progress.unlockedLevel, getLevelCount() - 1);
    this.sim = createSimState(getLevel(0));

    // Check ?autostart=1 for instant gameplay entry
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      this.mode = 'playing';
      this.sim = createSimState(getLevel(0));
      this.levelIndex = 0;
    }

    this.syncBodyState();
    this.bindEvents();
    this.setupResize();
    this.emitSnapshot(true);
    this.startLoop();
  }

  private detectTouch(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      window.innerWidth <= 900
    );
  }

  private syncBodyState(): void {
    if (typeof document === 'undefined') return;
    if (this.mode === 'title') document.body.dataset.state = 'title';
    else if (this.mode === 'playing') document.body.dataset.state = 'playing';
    else if (this.mode === 'paused') document.body.dataset.state = 'paused';
    else document.body.dataset.state = 'gameover';
  }

  private setupResize(): void {
    const updateSize = () => {
      const parent = this.canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, w);
      this.height = Math.max(1, h);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.isTouchDevice = this.detectTouch();
      this.modalFrameDirty = true;
      this.emitSnapshot(false);
    };

    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(updateSize);
      this.resizeObserver.observe(this.canvas.parentElement ?? document.body);
    }
    window.addEventListener('resize', updateSize);
    this.cleanupResize = () => {
      window.removeEventListener('resize', updateSize);
      this.resizeObserver?.disconnect();
    };
  }
  private cleanupResize = () => {};

  private clearInputs(): void {
    this.keysHeld.clear();
    this.touchHeld.left = false;
    this.touchHeld.right = false;
    this.touchHeld.jump = false;
    this.jumpQueuedPress = false;
    this.jumpQueuedRelease = false;
    this.prevJumpHeld = false;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.sound.unlock();

    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown'
    ) {
      e.preventDefault();
    }

    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (this.mode === 'title') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        this.startPlay(0);
      }
      return;
    }

    if (this.mode === 'levelcomplete') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        this.nextLevel();
      } else if (code === 'KeyR' && !e.repeat) {
        this.restartLevel();
      }
      return;
    }

    if (this.mode === 'gameover') {
      if ((code === 'Enter' || code === 'Space' || code === 'KeyR') && !e.repeat) {
        this.restartLevel();
      }
      return;
    }

    if (this.mode === 'victory') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        this.startPlay(0);
      }
      return;
    }

    if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
      this.togglePause();
      return;
    }

    if (code === 'KeyR' && !e.repeat) {
      this.restartLevel();
      return;
    }

    if (this.mode !== 'playing') return;

    const wasHeld = this.keysHeld.has(code);
    this.keysHeld.add(code);
    if (!wasHeld && (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')) {
      this.jumpQueuedPress = true;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keysHeld.delete(code);
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      this.jumpQueuedRelease = true;
    }
  };

  private onBlur = (): void => {
    this.clearInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.cleanupResize();
  }

  private sampleInput(): InputState {
    const left = this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA') || this.touchHeld.left;
    const right = this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD') || this.touchHeld.right;
    const jumpHeld =
      this.keysHeld.has('Space') ||
      this.keysHeld.has('ArrowUp') ||
      this.keysHeld.has('KeyW') ||
      this.touchHeld.jump;

    const jumpJustPressed = this.jumpQueuedPress || (jumpHeld && !this.prevJumpHeld);
    const jumpJustReleased = this.jumpQueuedRelease || (!jumpHeld && this.prevJumpHeld);

    this.jumpQueuedPress = false;
    this.jumpQueuedRelease = false;
    this.prevJumpHeld = jumpHeld;

    return { left, right, jumpHeld, jumpJustPressed, jumpJustReleased };
  }

  public setTouchControl(control: 'left' | 'right' | 'jump', pressed: boolean): void {
    this.sound.unlock();
    if (control === 'jump') {
      if (pressed && !this.touchHeld.jump) this.jumpQueuedPress = true;
      if (!pressed && this.touchHeld.jump) this.jumpQueuedRelease = true;
    }
    this.touchHeld[control] = pressed;
  }

  public startPlay(levelIdx?: number): void {
    this.sound.unlock();
    this.sound.play('button');
    const target = levelIdx !== undefined ? Math.max(0, Math.min(getLevelCount() - 1, levelIdx)) : this.levelIndex;
    this.levelIndex = target;
    this.sim = createSimState(getLevel(target));
    this.mode = 'playing';
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.canvas.focus?.();
  }

  public restartLevel(): void {
    this.sound.unlock();
    this.sound.play('button');
    this.sim = createSimState(getLevel(this.levelIndex));
    this.mode = 'playing';
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  public quickRespawn(): void {
    respawnSim(this.sim);
    this.mode = 'playing';
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public nextLevel(): void {
    this.sound.unlock();
    this.sound.play('button');
    if (this.levelIndex + 1 >= getLevelCount()) {
      this.mode = 'victory';
      this.syncBodyState();
      this.emitSnapshot(true);
      return;
    }
    this.startPlay(this.levelIndex + 1);
  }

  public goToTitle(): void {
    this.sound.unlock();
    this.sound.play('button');
    this.mode = 'title';
    this.sim = createSimState(getLevel(0));
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public togglePause(): void {
    this.sound.unlock();
    if (this.mode === 'playing') {
      this.sound.play('button');
      this.mode = 'paused';
      this.clearInputs();
    } else if (this.mode === 'paused') {
      this.sound.play('button');
      this.mode = 'playing';
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public toggleMute(): void {
    this.sound.unlock();
    const muted = this.sound.toggleMute();
    this.progress.muted = muted;
    saveProgress(this.progress);
    this.emitSnapshot(true);
  }

  public resetAllProgress(): void {
    this.sound.unlock();
    this.sound.play('button');
    this.progress = resetProgress();
    this.progress.muted = this.sound.isMuted();
    saveProgress(this.progress);
    this.levelIndex = 0;
    this.emitSnapshot(true);
  }

  private flushSounds(): void {
    if (this.sim.pendingSounds.length === 0) return;
    while (this.sim.pendingSounds.length > 0) {
      const ev = this.sim.pendingSounds.shift();
      if (ev) {
        this.sound.play(ev);
        if (ev === 'death') {
          this.progress.totalDeaths += 1;
          saveProgress(this.progress);
        }
      }
    }
  }

  private recordLevelComplete(): void {
    const idx = this.levelIndex;
    if (!this.progress.completedLevels.includes(idx)) {
      this.progress.completedLevels.push(idx);
    }
    if (idx + 1 < getLevelCount() && this.progress.unlockedLevel < idx + 1) {
      this.progress.unlockedLevel = idx + 1;
    }
    const deaths = this.sim.deathsThisLevel;
    const prevBestDeaths = this.progress.bestDeaths[idx];
    if (prevBestDeaths === undefined || deaths < prevBestDeaths) {
      this.progress.bestDeaths[idx] = deaths;
    }
    const secs = Math.round(this.sim.levelTimer * 10) / 10;
    const prevBestTime = this.progress.bestTimes[idx];
    if (prevBestTime === undefined || secs < prevBestTime) {
      this.progress.bestTimes[idx] = secs;
    }
    saveProgress(this.progress);
  }

  private emitSnapshot(force: boolean): void {
    const roundedTime = Math.floor(this.sim.levelTimer);
    const key = [
      this.mode,
      this.levelIndex,
      this.sim.hearts,
      this.sim.deathsThisLevel,
      this.progress.totalDeaths,
      this.sim.progress,
      roundedTime,
      this.sound.isMuted() ? 1 : 0,
      this.progress.unlockedLevel,
      this.progress.completedLevels.length,
      this.isTouchDevice ? 1 : 0,
      this.sim.toastText,
    ].join('|');

    if (!force && key === this.lastEmittedKey) return;
    this.lastEmittedKey = key;

    this.listener({
      mode: this.mode,
      levelIndex: this.levelIndex,
      levelCount: getLevelCount(),
      levelTitle: this.sim.level.title,
      levelSubtitle: this.sim.level.subtitle,
      hearts: this.sim.hearts,
      maxHearts: this.sim.maxHearts,
      deathsThisLevel: this.sim.deathsThisLevel,
      totalDeaths: this.progress.totalDeaths,
      levelTime: this.sim.levelTimer,
      progress: this.sim.progress,
      muted: this.sound.isMuted(),
      unlockedLevel: this.progress.unlockedLevel,
      completedLevels: [...this.progress.completedLevels],
      bestDeaths: { ...this.progress.bestDeaths },
      bestTimes: { ...this.progress.bestTimes },
      deathCause: this.sim.player.deathCause,
      toastText: this.sim.toastText,
      isTouchDevice: this.isTouchDevice,
      hasNextLevel: this.levelIndex + 1 < getLevelCount(),
    });
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(PHYSICS.MAX_DT, Math.max(0, rawDt));

      if (this.mode === 'title') {
        // Diegetic idle world animation behind the title overlay
        this.sim.time += dt;
        this.sim.player.blinkTimer -= dt;
        if (this.sim.player.blinkTimer < -0.11) {
          this.sim.player.blinkTimer = 2.6 + Math.random() * 2;
        }
        // Subtle idle camera sway toward the glowing exit door
        this.sim.cameraX = Math.max(0, Math.sin(this.sim.time * 0.28) * 18 + 18);
        renderGame(this.ctx, this.sim, this.width, this.height);
      } else if (this.mode === 'playing') {
        const input = this.sampleInput();
        stepSim(this.sim, input, dt);
        this.flushSounds();

        if (this.sim.status === 'levelcomplete') {
          this.recordLevelComplete();
          this.mode = this.levelIndex + 1 >= getLevelCount() ? 'victory' : 'levelcomplete';
          this.modalFrameDirty = true;
          this.syncBodyState();
          this.emitSnapshot(true);
        } else if (this.sim.status === 'gameover') {
          this.mode = 'gameover';
          this.modalFrameDirty = true;
          this.syncBodyState();
          this.emitSnapshot(true);
        } else {
          this.emitSnapshot(false);
        }
        renderGame(this.ctx, this.sim, this.width, this.height);
      } else if (this.modalFrameDirty) {
        renderGame(this.ctx, this.sim, this.width, this.height);
        this.modalFrameDirty = false;
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }
}
