import { monetagAds } from './ads';
import { SoundEngine } from './audio';
import { PHYSICS } from './constants';
import { getDifficultyTier, getLevel, levelManager } from './levelManager';
import { createSimState, respawnSim, stepSim } from './physics';
import { renderGame } from './renderer';
import { shouldTriggerInterstitial } from './skipController';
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
  private bannerNotice = '';
  private bannerTimer: number | null = null;
  private interstitialAdActive = false;
  private inputLocked = false;
  private levelRunSerial = 1;
  private sessionId = Date.now().toString(36);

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
    this.sound = new SoundEngine({
      sfxEnabled: this.progress.sfxEnabled,
      musicEnabled: this.progress.musicEnabled,
      sfxVolume: this.progress.sfxVolume,
      musicVolume: this.progress.musicVolume,
    });
    this.isTouchDevice = this.detectTouch();

    // Infinite progression — never clamps to a hardcoded maximum level!
    this.levelIndex = Math.max(0, this.progress.unlockedLevel);
    this.sim = createSimState(getLevel(this.levelIndex));

    void monetagAds.loadOfficialScript();

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const requested = Number(params.get('level'));
      const startIdx = Number.isFinite(requested) && requested >= 1 ? Math.floor(requested) - 1 : 0;
      this.mode = 'playing';
      this.levelIndex = startIdx;
      this.sim = createSimState(getLevel(startIdx));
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

  private showBannerNotice(text: string): void {
    this.bannerNotice = text;
    if (this.bannerTimer !== null) window.clearTimeout(this.bannerTimer);
    this.emitSnapshot(true);
    this.bannerTimer = window.setTimeout(() => {
      this.bannerNotice = '';
      this.bannerTimer = null;
      this.emitSnapshot(true);
    }, 2200);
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

    if (this.inputLocked) {
      return;
    }

    if (code === 'KeyM' && !e.repeat) {
      this.toggleSfx();
      return;
    }

    if (this.mode === 'title') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        this.startPlay(this.progress.unlockedLevel);
      }
      return;
    }

    if (this.mode === 'levelcomplete') {
      if (this.interstitialAdActive) return;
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
    if (this.bannerTimer !== null) window.clearTimeout(this.bannerTimer);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.cleanupResize();
    this.sound.destroy();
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

  public setInputLocked(locked: boolean): void {
    this.inputLocked = locked;
    if (locked) {
      this.clearInputs();
    }
  }

  public startPlay(levelIdx?: number): void {
    if (this.interstitialAdActive) return;
    this.sound.unlock();
    this.sound.play('button');
    const target = levelIdx !== undefined ? Math.max(0, Math.floor(levelIdx)) : this.levelIndex;
    this.levelIndex = target;
    this.levelRunSerial += 1;
    this.sim = createSimState(getLevel(target));
    this.mode = 'playing';
    this.modalFrameDirty = true;
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.canvas.focus?.();
  }

  public restartLevel(): void {
    if (this.interstitialAdActive) return;
    this.sound.unlock();
    this.sound.play('button');
    this.levelRunSerial += 1;
    this.sim = createSimState(getLevel(this.levelIndex));
    this.mode = 'playing';
    this.modalFrameDirty = true;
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

  /** Infinite progression — always generates the next level using the template library */
  public nextLevel(): void {
    this.startPlay(this.levelIndex + 1);
  }

  /** Called ONLY after a verified rewarded advertisement completion callback succeeds */
  public applyVerifiedSkip(levelIdx: number): void {
    this.sound.unlock();
    this.sound.play('skip');

    if (!this.progress.completedLevels.includes(levelIdx) && !this.progress.skippedLevels.includes(levelIdx)) {
      this.progress.skippedLevels.push(levelIdx);
    }
    if (this.progress.unlockedLevel < levelIdx + 1) {
      this.progress.unlockedLevel = levelIdx + 1;
    }
    saveProgress(this.progress);

    this.startPlay(levelIdx + 1);
    this.showBannerNotice('LEVEL SKIPPED!');
  }

  public goToTitle(): void {
    this.sound.unlock();
    this.sound.play('button');
    this.mode = 'title';
    this.sim = createSimState(getLevel(0));
    this.modalFrameDirty = true;
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public togglePause(): void {
    this.sound.unlock();
    if (this.mode === 'playing') {
      this.sound.play('button');
      this.mode = 'paused';
      this.modalFrameDirty = true;
      this.clearInputs();
    } else if (this.mode === 'paused') {
      this.sound.play('button');
      this.mode = 'playing';
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public toggleSfx(): void {
    this.sound.unlock();
    const next = !this.progress.sfxEnabled;
    this.progress.sfxEnabled = next;
    this.sound.setSfxEnabled(next);
    saveProgress(this.progress);
    this.emitSnapshot(true);
  }

  public toggleMusic(): void {
    this.sound.unlock();
    const next = !this.progress.musicEnabled;
    this.progress.musicEnabled = next;
    this.sound.setMusicEnabled(next);
    saveProgress(this.progress);
    this.emitSnapshot(true);
  }

  public setSfxVolume(vol: number): void {
    this.sound.unlock();
    const clamped = Math.max(0, Math.min(1, vol));
    this.progress.sfxVolume = clamped;
    this.sound.setSfxVolume(clamped);
    saveProgress(this.progress);
    this.emitSnapshot(true);
  }

  public setMusicVolume(vol: number): void {
    this.sound.unlock();
    const clamped = Math.max(0, Math.min(1, vol));
    this.progress.musicVolume = clamped;
    this.sound.setMusicVolume(clamped);
    saveProgress(this.progress);
    this.emitSnapshot(true);
  }

  public resetAllProgress(): void {
    this.sound.unlock();
    this.sound.play('button');
    this.progress = resetProgress(this.progress);
    levelManager.clearCache();
    this.levelIndex = 0;
    this.sim = createSimState(getLevel(0));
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

  private maybeShowCompletionInterstitial(eventId: string): void {
    if (!monetagAds.isInterstitialConfigured() || this.interstitialAdActive) return;
    this.interstitialAdActive = true;
    this.clearInputs();
    this.emitSnapshot(true);

    void monetagAds
      .showInterstitialAd(eventId)
      .finally(() => {
        this.interstitialAdActive = false;
        this.emitSnapshot(true);
      });
  }

  private recordLevelComplete(): void {
    const idx = this.levelIndex;
    const eventId = `lvl-${idx}-${this.sessionId}-${this.levelRunSerial}`;

    if (!this.progress.completedLevels.includes(idx)) {
      this.progress.completedLevels.push(idx);
    }
    this.progress.skippedLevels = this.progress.skippedLevels.filter((n) => n !== idx);

    if (this.progress.unlockedLevel < idx + 1) {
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

    // Track completed levels for the automatic 2-level interstitial rule (persisted in LocalStorage).
    let shouldShowAd = false;
    if (this.progress.lastInterstitialEventId !== eventId) {
      this.progress.completedSinceLastAd += 1;
      if (shouldTriggerInterstitial(this.progress.completedSinceLastAd)) {
        this.progress.completedSinceLastAd = 0;
        this.progress.lastInterstitialEventId = eventId;
        shouldShowAd = true;
      }
    }

    saveProgress(this.progress);

    if (shouldShowAd) {
      this.maybeShowCompletionInterstitial(eventId);
    }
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
      this.progress.sfxEnabled ? 1 : 0,
      this.progress.musicEnabled ? 1 : 0,
      Math.round(this.progress.sfxVolume * 100),
      Math.round(this.progress.musicVolume * 100),
      this.progress.unlockedLevel,
      this.progress.completedLevels.length,
      this.progress.skippedLevels.length,
      this.isTouchDevice ? 1 : 0,
      this.toastTextKey(),
      this.bannerNotice,
      this.interstitialAdActive ? 1 : 0,
      this.progress.completedSinceLastAd,
    ].join('|');

    if (!force && key === this.lastEmittedKey) return;
    this.lastEmittedKey = key;

    this.listener({
      mode: this.mode,
      levelIndex: this.levelIndex,
      levelTitle: this.sim.level.title,
      levelSubtitle: this.sim.level.subtitle,
      difficultyTier: getDifficultyTier(this.levelIndex),
      hearts: this.sim.hearts,
      maxHearts: this.sim.maxHearts,
      deathsThisLevel: this.sim.deathsThisLevel,
      totalDeaths: this.progress.totalDeaths,
      levelTime: this.sim.levelTimer,
      progress: this.sim.progress,
      sfxEnabled: this.progress.sfxEnabled,
      musicEnabled: this.progress.musicEnabled,
      sfxVolume: this.progress.sfxVolume,
      musicVolume: this.progress.musicVolume,
      unlockedLevel: this.progress.unlockedLevel,
      completedLevels: [...this.progress.completedLevels],
      skippedLevels: [...this.progress.skippedLevels],
      bestDeaths: { ...this.progress.bestDeaths },
      bestTimes: { ...this.progress.bestTimes },
      deathCause: this.sim.player.deathCause,
      toastText: this.sim.toastText,
      bannerNotice: this.bannerNotice,
      isTouchDevice: this.isTouchDevice,
      skipAdConfigured: monetagAds.isRewardedConfigured(),
      interstitialConfigured: monetagAds.isInterstitialConfigured(),
      interstitialAdActive: this.interstitialAdActive,
      completedSinceLastAd: this.progress.completedSinceLastAd,
    });
  }

  private toastTextKey(): string {
    return this.sim.toastText;
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(PHYSICS.MAX_DT, Math.max(0, rawDt));

      if (this.mode === 'title') {
        this.sim.time += dt;
        this.sim.player.blinkTimer -= dt;
        if (this.sim.player.blinkTimer < -0.11) {
          this.sim.player.blinkTimer = 2.6 + Math.random() * 2;
        }
        this.sim.cameraX = Math.max(0, Math.sin(this.sim.time * 0.28) * 16 + 16);
        renderGame(this.ctx, this.sim, this.width, this.height);
      } else if (this.mode === 'playing') {
        const input = this.sampleInput();
        stepSim(this.sim, input, dt);
        this.flushSounds();

        if (this.sim.status === 'levelcomplete') {
          this.recordLevelComplete();
          this.mode = 'levelcomplete';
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
