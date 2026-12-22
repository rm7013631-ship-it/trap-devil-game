import type { SoundEvent } from './types';

/**
 * Original procedural Web Audio API sound effects & looping minimalist background music.
 * Respects browser autoplay restrictions, independent SFX/music toggles, and volume controls.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxEnabled: boolean;
  private musicEnabled: boolean;
  private sfxVolume: number;
  private musicVolume: number;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicPlaying = false;

  // Light playful original melody pattern (Hz, 0 = rest)
  private readonly melody = [
    392.0, 0, 493.88, 523.25, 0, 440.0, 392.0, 0,
    329.63, 0, 392.0, 440.0, 0, 392.0, 329.63, 293.66,
    349.23, 0, 440.0, 493.88, 0, 392.0, 349.23, 0,
    392.0, 440.0, 493.88, 0, 523.25, 0, 392.0, 0,
  ];
  private readonly bass = [
    196.0, 0, 0, 0, 146.83, 0, 0, 0,
    164.81, 0, 0, 0, 130.81, 0, 0, 0,
    174.61, 0, 0, 0, 130.81, 0, 0, 0,
    196.0, 0, 0, 0, 146.83, 0, 196.0, 0,
  ];

  constructor(config?: {
    sfxEnabled?: boolean;
    musicEnabled?: boolean;
    sfxVolume?: number;
    musicVolume?: number;
  }) {
    this.sfxEnabled = config?.sfxEnabled ?? true;
    this.musicEnabled = config?.musicEnabled ?? true;
    this.sfxVolume = config?.sfxVolume ?? 0.85;
    this.musicVolume = config?.musicVolume ?? 0.35;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusicLoop();
    } else if (this.ctx && this.ctx.state === 'running') {
      this.startMusicLoop();
    }
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (this.musicEnabled) this.startMusicLoop();
      }).catch(() => {});
    } else if (this.musicEnabled && !this.musicPlaying) {
      this.startMusicLoop();
    }
  }

  public destroy(): void {
    this.stopMusicLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.4;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  public startMusicLoop(): void {
    if (!this.musicEnabled || this.musicPlaying || !this.ctx || typeof window === 'undefined') return;
    this.musicPlaying = true;
    const stepMs = 195;

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running' || this.musicVolume <= 0.01) {
        return;
      }
      const now = this.ctx.currentTime;
      const idx = this.musicStep % this.melody.length;
      const mFreq = this.melody[idx];
      const bFreq = this.bass[idx];
      const vol = this.musicVolume * 0.09;

      if (mFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(mFreq, now);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      if (bFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(bFreq, now);
        gain.gain.setValueAtTime(vol * 0.85, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
      }

      this.musicStep += 1;
    }, stepMs);
  }

  public stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicPlaying = false;
  }

  private jitter(): number {
    return 0.92 + Math.random() * 0.16;
  }

  public play(event: SoundEvent): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.01 || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const j = this.jitter();
    const v = this.sfxVolume;

    switch (event) {
      case 'jump': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220 * j, now);
        osc.frequency.exponentialRampToValueAtTime(530 * j, now + 0.11);
        gain.gain.setValueAtTime(0.15 * v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.14);
        break;
      }

      case 'land': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(125 * j, now);
        osc.frequency.exponentialRampToValueAtTime(52 * j, now + 0.065);
        gain.gain.setValueAtTime(0.11 * v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
        break;
      }

      case 'trap': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(640 * j, now);
        osc.frequency.exponentialRampToValueAtTime(210 * j, now + 0.09);
        gain.gain.setValueAtTime(0.09 * v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.11);
        break;
      }

      case 'collapse': {
        if (this.noiseBuffer) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(480 * j, now);
          filter.Q.setValueAtTime(1.4, now);
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.12 * v, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          src.connect(filter);
          filter.connect(gain);
          gain.connect(this.ctx.destination);
          src.start(now);
          src.stop(now + 0.17);
        }
        break;
      }

      case 'thud': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(98 * j, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
        gain.gain.setValueAtTime(0.16 * v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
        break;
      }

      case 'death': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320 * j, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.28);
        gain.gain.setValueAtTime(0.16 * v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.32);

        if (this.noiseBuffer) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.setValueAtTime(600, now);
          const nGain = this.ctx.createGain();
          nGain.gain.setValueAtTime(0.12 * v, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          src.connect(filter);
          filter.connect(nGain);
          nGain.connect(this.ctx.destination);
          src.start(now);
          src.stop(now + 0.18);
        }
        break;
      }

      case 'fake_door': {
        const notes = [340, 250, 185];
        notes.forEach((freq, i) => {
          if (!this.ctx) return;
          const t = now + i * 0.085;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(freq, t);
          osc.frequency.linearRampToValueAtTime(freq * 0.88, t + 0.075);
          gain.gain.setValueAtTime(0.1 * v, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.085);
        });
        break;
      }

      case 'complete':
      case 'skip': {
        const notes = event === 'skip' ? [440, 554.37, 659.25] : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, i) => {
          if (!this.ctx) return;
          const t = now + i * 0.075;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.15 * v, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.3);
        });
        break;
      }

      case 'button': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(460, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.045);
        gain.gain.setValueAtTime(0.07 * v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.055);
        break;
      }
    }
  }
}
