class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bananaCombo = 0;
  private lastBananaTime = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.ensureContext();
      this.playTick();
    }
    return this.muted;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTick(): void {
    this.tone(540, 680, 0.06, 'sine', 0.08);
  }

  public playJump(isDouble = false): void {
    if (isDouble) {
      this.tone(360, 740, 0.14, 'triangle', 0.13);
      this.tone(540, 920, 0.1, 'sine', 0.07, 0.03);
    } else {
      this.tone(240, 520, 0.13, 'triangle', 0.14);
    }
  }

  public playLand(): void {
    this.tone(130, 72, 0.06, 'sine', 0.07);
  }

  public playBanana(isBunch = false): void {
    const nowMs = performance.now();
    if (nowMs - this.lastBananaTime < 950) {
      this.bananaCombo = Math.min(this.bananaCombo + 1, 7);
    } else {
      this.bananaCombo = 0;
    }
    this.lastBananaTime = nowMs;

    // Pentatonic scale steps for joyful marimba-like pickups
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const base = scale[this.bananaCombo];

    if (isBunch) {
      this.tone(base, base * 1.02, 0.12, 'sine', 0.14, 0);
      this.tone(base * 1.25, base * 1.26, 0.14, 'sine', 0.14, 0.05);
      this.tone(base * 1.5, base * 1.52, 0.2, 'triangle', 0.15, 0.1);
    } else {
      this.tone(base, base * 1.04, 0.11, 'sine', 0.13);
      this.tone(base * 1.5, base * 1.5, 0.09, 'triangle', 0.06, 0.025);
    }
  }

  public playBounce(): void {
    this.tone(210, 660, 0.22, 'sine', 0.16);
    this.tone(320, 820, 0.16, 'triangle', 0.08, 0.04);
  }

  public playStomp(): void {
    this.tone(220, 90, 0.11, 'square', 0.09);
    this.tone(420, 760, 0.12, 'triangle', 0.12, 0.03);
  }

  public playCrumble(): void {
    this.tone(170, 95, 0.09, 'sawtooth', 0.05);
  }

  public playCheckpoint(): void {
    this.tone(523.25, 523.25, 0.14, 'triangle', 0.12, 0);
    this.tone(659.25, 659.25, 0.14, 'triangle', 0.12, 0.08);
    this.tone(783.99, 783.99, 0.24, 'sine', 0.14, 0.16);
  }

  /** Rising sparkle when grabbing a power-up; each kind has its own top note. */
  public playPowerUp(kind: 'magnet' | 'shield' | 'speed'): void {
    const top = kind === 'magnet' ? 1046.5 : kind === 'shield' ? 880 : 1318.51;
    this.tone(392, 784, 0.16, 'triangle', 0.12, 0);
    this.tone(587.33, top, 0.2, 'sine', 0.13, 0.07);
    this.tone(top, top * 1.01, 0.26, 'sine', 0.1, 0.16);
  }

  /** Glassy pop when the shield takes a hit instead of the monkey. */
  public playShieldBreak(): void {
    this.tone(1400, 520, 0.16, 'triangle', 0.12, 0);
    this.tone(900, 300, 0.22, 'sine', 0.1, 0.03);
  }

  /** Soft descending blip when a timed power-up runs out. */
  public playPowerDown(): void {
    this.tone(660, 330, 0.18, 'sine', 0.08);
  }

  public playHurt(): void {
    this.tone(260, 110, 0.18, 'sawtooth', 0.12, 0);
    this.tone(180, 75, 0.22, 'square', 0.09, 0.05);
  }

  public playStageClear(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.01, 0.18, 'triangle', 0.13, idx * 0.09);
    });
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 880.0, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.01, idx === notes.length - 1 ? 0.42 : 0.16, 'triangle', 0.14, idx * 0.085);
    });
  }

  public playGameOver(): void {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.tone(n, n * 0.96, 0.24, 'triangle', 0.12, idx * 0.13);
    });
  }

  public playBossRoar(): void {
    this.tone(155, 85, 0.28, 'sawtooth', 0.1);
    this.tone(110, 62, 0.34, 'triangle', 0.12, 0.06);
  }

  public playBossSlam(): void {
    this.tone(115, 42, 0.2, 'triangle', 0.16);
    this.tone(82, 36, 0.22, 'sawtooth', 0.08);
  }

  public playBossHit(): void {
    this.tone(180, 70, 0.15, 'square', 0.11);
    this.tone(480, 880, 0.16, 'triangle', 0.14, 0.03);
  }

  public playBossDefeat(): void {
    this.tone(160, 48, 0.35, 'sawtooth', 0.12, 0);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.02, 0.22, 'triangle', 0.13, 0.18 + idx * 0.08);
    });
  }

  public playVineGrab(): void {
    this.tone(280, 420, 0.08, 'sine', 0.09);
  }

  public playBananaThrow(): void {
    this.tone(420, 210, 0.12, 'triangle', 0.11);
    this.tone(580, 320, 0.09, 'sine', 0.07, 0.02);
  }

  // ---- Boss voices by species ----
  public playCrocHiss(): void {
    this.tone(240, 150, 0.42, 'sawtooth', 0.05);
    this.tone(95, 60, 0.4, 'triangle', 0.11);
  }

  /** Double jaw snap. */
  public playCrocSnap(): void {
    this.tone(330, 90, 0.08, 'square', 0.12);
    this.tone(270, 70, 0.1, 'sawtooth', 0.1, 0.07);
  }

  public playSplash(): void {
    this.tone(950, 300, 0.12, 'sine', 0.06);
    this.tone(620, 180, 0.2, 'triangle', 0.08, 0.03);
    this.tone(400, 120, 0.22, 'sine', 0.05, 0.07);
  }

  public playEagleScreech(): void {
    this.tone(1500, 950, 0.36, 'sawtooth', 0.045);
    this.tone(1900, 1150, 0.3, 'triangle', 0.06, 0.05);
  }

  public playWingFlap(): void {
    this.tone(210, 110, 0.14, 'sine', 0.09);
    this.tone(190, 100, 0.14, 'sine', 0.08, 0.16);
  }

  public playGolemRumble(): void {
    this.tone(72, 44, 0.65, 'sawtooth', 0.11);
    this.tone(56, 36, 0.6, 'triangle', 0.15, 0.05);
  }

  public playGolemStomp(): void {
    this.tone(78, 30, 0.32, 'triangle', 0.2);
    this.tone(52, 26, 0.34, 'sawtooth', 0.1, 0.01);
  }

  public playBossPunch(): void {
    this.tone(175, 48, 0.16, 'sawtooth', 0.12);
    this.tone(110, 38, 0.19, 'triangle', 0.15, 0.02);
  }
}

export const soundFX = new SoundEngine();
