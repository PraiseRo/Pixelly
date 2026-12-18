// Synthesized retro 16-bit chiptune SFX and optional loop via Web Audio API

const SCALE_NOTES = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99]; // D minor pentatonic / Dorian desert feel
const BASS_PATTERN = [146.83, 146.83, 174.61, 146.83, 130.81, 130.81, 164.81, 196.0];
const ARP_PATTERN = [
  587.33, 0, 523.25, 440.0, 392.0, 0, 440.0, 523.25,
  587.33, 0, 659.25, 587.33, 523.25, 440.0, 392.0, 0,
];

export class RetroAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private isPlayingMusic = false;
  private noiseBuffer: AudioBuffer | null = null;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    } else if (this.isPlayingMusic && this.musicEnabled) {
      this.startMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusicLoop();
    } else if (this.isPlayingMusic && !this.muted) {
      this.startMusicLoop();
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const length = Math.floor(this.ctx.sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ensureReady(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  public setMusicActive(active: boolean): void {
    this.isPlayingMusic = active;
    if (active && !this.muted && this.musicEnabled) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    this.stepIndex = 0;
    const tickMs = 152; // ~197 eighth notes/min brisk desert groove
    this.musicTimer = window.setInterval(() => {
      const ctx = this.ensureReady();
      if (!ctx || !this.musicEnabled || this.muted) return;
      const now = ctx.currentTime;
      const s = this.stepIndex;

      // Subtle triangle bass
      if (s % 2 === 0) {
        const bassFreq = BASS_PATTERN[Math.floor(s / 2) % BASS_PATTERN.length];
        this.playTone(ctx, bassFreq, 'triangle', 0.11, 0.045, now, bassFreq * 0.98);
      }

      // Soft square desert motif
      const arpFreq = ARP_PATTERN[s % ARP_PATTERN.length];
      if (arpFreq > 0) {
        this.playTone(ctx, arpFreq, 'square', 0.065, 0.018, now, arpFreq);
      }

      // Crisp hi-hat tick
      if (s % 2 === 1 && this.noiseBuffer) {
        this.playNoise(ctx, 0.028, 0.014, 5200, now);
      }

      // Kick pulse on 0 and 6
      if (s % 8 === 0 || s % 8 === 6) {
        this.playTone(ctx, 118, 'sine', 0.08, 0.055, now, 42);
      }

      this.stepIndex = (s + 1) % 16;
    }, tickMs);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public stopMusic(): void {
    this.stopMusicLoop();
  }

  private playTone(
    ctx: AudioContext,
    freqStart: number,
    type: OscillatorType,
    duration: number,
    volume: number,
    startTime: number,
    freqEnd?: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== undefined && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private playNoise(
    ctx: AudioContext,
    duration: number,
    volume: number,
    cutoffHz: number,
    startTime: number
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);
    filter.Q.setValueAtTime(1.2, startTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }

  public playJump(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, 210, 'square', 0.11, 0.055, now, 490);
  }

  public playDoubleJump(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, 340, 'square', 0.075, 0.05, now, 580);
    this.playTone(ctx, 510, 'triangle', 0.1, 0.05, now + 0.04, 880);
  }

  public playSlide(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    this.playNoise(ctx, 0.12, 0.05, 1100, ctx.currentTime);
  }

  public playLand(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, 115, 'triangle', 0.06, 0.05, now, 52);
    this.playNoise(ctx, 0.045, 0.03, 700, now);
  }

  public playRelic(combo: number): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const idx = Math.min(SCALE_NOTES.length - 1, Math.max(0, combo - 1));
    const base = SCALE_NOTES[idx];
    this.playTone(ctx, base, 'square', 0.065, 0.042, now, base * 1.02);
    this.playTone(ctx, base * 1.5, 'triangle', 0.09, 0.048, now + 0.045);
  }

  public playDash(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(ctx, 0.2, 0.08, 2100, now);
    this.playTone(ctx, 640, 'sawtooth', 0.16, 0.04, now, 180);
  }

  public playSmash(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(ctx, 0.16, 0.09, 900, now);
    this.playTone(ctx, 190, 'square', 0.11, 0.06, now, 55);
    this.playTone(ctx, 520, 'triangle', 0.09, 0.04, now + 0.03, 780);
  }

  public playVault(superBoost: boolean, combo: number): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const idx = Math.min(SCALE_NOTES.length - 1, Math.max(0, combo));
    const base = SCALE_NOTES[idx] * 0.75;
    this.playTone(ctx, 175, 'triangle', 0.08, 0.065, now, base * 1.4);
    this.playTone(
      ctx,
      base,
      'square',
      superBoost ? 0.16 : 0.11,
      superBoost ? 0.058 : 0.045,
      now + 0.03,
      superBoost ? base * 2.1 : base * 1.55
    );
    if (superBoost) {
      this.playTone(ctx, base * 1.5, 'triangle', 0.14, 0.048, now + 0.07, base * 2.4);
    }
  }

  public playPowerUp(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this.playTone(ctx, n, 'square', 0.09, 0.045, now + i * 0.055);
    });
  }

  public playShieldBreak(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(ctx, 0.18, 0.075, 3400, now);
    this.playTone(ctx, 620, 'triangle', 0.16, 0.06, now, 220);
  }

  public playHit(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, 170, 'sawtooth', 0.18, 0.085, now, 48);
    this.playNoise(ctx, 0.15, 0.07, 650, now);
  }

  public playGameOver(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 329.63, 261.63];
    notes.forEach((n, i) => {
      this.playTone(ctx, n, 'square', i === 3 ? 0.28 : 0.13, 0.05, now + i * 0.11, i === 3 ? n * 0.85 : n);
    });
  }

  public playBurrowDive(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(ctx, 0.16, 0.08, 650, now);
    this.playTone(ctx, 220, 'triangle', 0.14, 0.065, now, 72);
  }

  public playBurrowErupt(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(ctx, 0.18, 0.09, 1900, now);
    this.playTone(ctx, 130, 'square', 0.14, 0.06, now, 520);
    this.playTone(ctx, 392, 'triangle', 0.16, 0.055, now + 0.04, 880);
  }

  public playAirPickup(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, 420, 'sine', 0.08, 0.055, now, 680);
    this.playTone(ctx, 640, 'triangle', 0.1, 0.045, now + 0.045, 1020);
  }

  public playOutOfAir(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, 240, 'sawtooth', 0.12, 0.06, now, 110);
    this.playNoise(ctx, 0.16, 0.075, 1200, now + 0.05);
  }

  public playSandShield(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(ctx, 0.14, 0.055, 1600, now);
    this.playTone(ctx, 330, 'triangle', 0.12, 0.05, now, 523.25);
    this.playTone(ctx, 659.25, 'sine', 0.16, 0.045, now + 0.05, 783.99);
  }

  public playDustDevil(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(ctx, 0.34, 0.11, 1450, now);
    this.playTone(ctx, 180, 'sawtooth', 0.24, 0.05, now, 620);
    this.playTone(ctx, 520, 'triangle', 0.18, 0.045, now + 0.1, 140);
  }

  public playButton(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, 520, 'square', 0.045, 0.032, now, 640);
  }
}
