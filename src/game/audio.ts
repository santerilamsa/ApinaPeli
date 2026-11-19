/**
 * Background music, made on the fly with Web Audio (no sound files):
 * a short loop per world, and a faster, harder version for boss fights.
 * Melodies are scale steps (null = rest), 32 sixteenth-notes = 2 bars.
 */
export type MusicWorld = 'jungle' | 'swamp' | 'mountains' | 'temple' | 'volcano' | 'ice' | 'garden' | 'dark' | 'water';

interface Song {
  bpm: number;
  /** MIDI note of the key's root (lead plays here, bass two octaves down). */
  root: number;
  scale: number[];
  /** Bass root per bar, in semitones from the key root (4 bars loop). */
  bass: number[];
  melody: (number | null)[];
  lead: OscillatorType;
  leadLen: number;
  perc: 'bongo' | 'wood' | 'soft' | 'tom' | 'forge' | 'bells';
}

const SONGS: Record<MusicWorld, Song> = {
  jungle: {
    bpm: 116,
    root: 60,
    scale: [0, 2, 4, 7, 9],
    bass: [0, -3, -7, -5],
    melody: [4, null, 2, null, 3, 4, null, 2, 0, null, 1, null, 2, null, null, null, 4, null, 5, null, 4, 2, null, 0, 1, null, 2, null, 0, null, null, null],
    lead: 'triangle',
    leadLen: 0.16,
    perc: 'bongo',
  },
  swamp: {
    bpm: 90,
    root: 62,
    scale: [0, 2, 3, 5, 7, 9, 10],
    bass: [0, -5, -2, -7],
    melody: [0, null, null, 2, null, null, 4, null, 3, null, 2, null, null, null, null, null, 0, null, null, 2, null, 4, null, 5, 4, null, null, 2, null, null, null, null],
    lead: 'sine',
    leadLen: 0.32,
    perc: 'wood',
  },
  mountains: {
    bpm: 104,
    root: 69,
    scale: [0, 2, 3, 5, 7, 8, 10],
    bass: [0, -4, -2, -5],
    melody: [0, null, 2, 4, null, 7, null, 4, 5, null, 4, 2, null, null, null, null, 0, null, 2, 4, null, 7, null, 9, 8, null, 7, null, null, null, null, null],
    lead: 'triangle',
    leadLen: 0.3,
    perc: 'soft',
  },
  temple: {
    bpm: 96,
    root: 64,
    scale: [0, 1, 4, 5, 7, 8, 10],
    bass: [0, 1, 0, -2],
    melody: [0, 1, null, 2, null, 1, 0, null, 4, null, 3, null, 2, 1, null, null, 0, 1, null, 2, null, 4, 5, null, 4, null, 2, null, 1, null, 0, null],
    lead: 'triangle',
    leadLen: 0.15,
    perc: 'tom',
  },
  volcano: {
    bpm: 124,
    root: 62,
    scale: [0, 2, 3, 5, 7, 8, 11],
    bass: [0, -4, -2, -5],
    melody: [0, null, 0, 2, null, 3, null, 2, 4, null, 3, null, 2, null, 6, null, 7, null, 6, 4, null, 3, null, 2, 3, null, 2, null, 0, null, null, null],
    lead: 'square',
    leadLen: 0.12,
    perc: 'forge',
  },
  ice: {
    bpm: 98,
    root: 72,
    scale: [0, 2, 4, 7, 9],
    bass: [0, -3, -5, -7],
    melody: [4, null, null, 3, null, 2, null, null, 0, null, 2, null, 4, null, null, null, 5, null, null, 4, null, 2, null, 3, 2, null, 0, null, null, null, null, null],
    lead: 'sine',
    leadLen: 0.4,
    perc: 'bells',
  },
  garden: {
    bpm: 132,
    root: 67,
    scale: [0, 2, 4, 5, 7, 9, 11],
    bass: [0, 5, -3, 7],
    melody: [4, null, 5, 6, null, 7, null, 6, 4, null, 2, null, 4, null, null, null, 5, null, 4, 2, null, 0, null, 2, 4, null, 7, null, 6, null, null, null],
    lead: 'triangle',
    leadLen: 0.14,
    perc: 'bongo',
  },
  dark: {
    bpm: 84,
    root: 57,
    scale: [0, 2, 3, 5, 7, 8, 10],
    bass: [0, -2, -4, -5],
    melody: [0, null, null, null, 3, null, 2, null, null, null, 0, null, null, null, null, null, 5, null, null, 4, null, 3, null, null, 2, null, null, null, 0, null, null, null],
    lead: 'sine',
    leadLen: 0.5,
    perc: 'wood',
  },
  water: {
    bpm: 104,
    root: 64,
    scale: [0, 2, 4, 7, 9],
    bass: [0, -3, -7, -5],
    melody: [0, null, 2, null, 4, null, 2, 3, 4, null, null, null, 2, null, 0, null, 1, null, 2, null, 4, null, 5, null, 4, null, 2, null, null, null, null, null],
    lead: 'sine',
    leadLen: 0.3,
    perc: 'soft',
  },
};

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const MUTE_KEY = 'canopy_dash_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = readMuted();
  private bananaCombo = 0;
  private lastBananaTime = 0;
  // Music state
  private musicKey: string | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private nextNoteTime = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    // Never wake the audio up while the app is in the background
    if (this.ctx.state === 'suspended' && !document.hidden) {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /** Muted or in the background: freeze the whole audio output (nothing queued can still play). */
  private silence(): void {
    this.stopMusicNow();
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
        } else if (!this.muted) {
          this.ensureContext();
        }
      });
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    saveMuted(mute);
    if (mute) this.silence();
    else this.restartMusic();
  }

  /** Mutes or unmutes everything (effects and music); remembered on this device. */
  public toggleMute(): boolean {
    this.muted = !this.muted;
    saveMuted(this.muted);
    if (this.muted) {
      this.silence();
    } else {
      this.ensureContext();
      this.playTick();
      this.restartMusic();
    }
    return this.muted;
  }

  // ---------------- Music ----------------

  /** Picks the track: e.g. 'jungle', 'temple-boss', or null for silence. Same key = no change. */
  public setMusic(key: string | null): void {
    if (key === this.musicKey) return;
    this.musicKey = key;
    this.restartMusic();
  }

  private stopMusicNow(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    const g = this.musicGain;
    const ctx = this.ctx;
    if (g && ctx) {
      // Short fade so the cut does not click
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      window.setTimeout(() => g.disconnect(), 400);
    }
    this.musicGain = null;
  }

  private restartMusic(): void {
    this.stopMusicNow();
    if (!this.musicKey || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.6);
    gain.connect(ctx.destination);
    this.musicGain = gain;
    this.musicStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.08;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 40);
  }

  /** Queues the notes of the next ~0.15 s (look-ahead scheduling keeps the beat steady). */
  private scheduleMusic(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || !this.musicKey || this.muted || document.hidden) return;
    const [world, mode] = this.musicKey.split('-');
    const song = SONGS[world as MusicWorld] ?? SONGS.jungle;
    const boss = mode === 'boss';
    const stepDur = 60 / (song.bpm * (boss ? 1.22 : 1)) / 4;
    // After a long pause (hidden tab) jump forward instead of playing a burst of notes
    if (this.nextNoteTime < ctx.currentTime - 0.3) this.nextNoteTime = ctx.currentTime + 0.05;
    while (this.nextNoteTime < ctx.currentTime + 0.15) {
      this.playMusicStep(song, boss, this.musicStep, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.musicStep = (this.musicStep + 1) % 64;
    }
  }

  private playMusicStep(song: Song, boss: boolean, step: number, time: number, stepDur: number): void {
    const s16 = step % 16;
    const bar = Math.floor(step / 16) % 4;
    const deg = (d: number) => {
      const n = song.scale.length;
      return song.scale[((d % n) + n) % n] + 12 * Math.floor(d / n);
    };
    // Lead melody (an octave up in the boss version)
    const m = song.melody[step % 32];
    if (m !== null) {
      const f = midiHz(song.root + deg(m) + (boss ? 12 : 0));
      this.musicNote(time, f, song.leadLen * (boss ? 0.7 : 1), boss ? 'square' : song.lead, boss ? 0.045 : 0.075);
    }
    // Bass: on the beat (boss: driving eighths)
    const bassMidi = song.root - 24 + song.bass[bar];
    if (boss ? s16 % 2 === 0 : s16 === 0 || s16 === 8 || s16 === 11) {
      this.musicNote(time, midiHz(bassMidi), stepDur * (boss ? 1.6 : 3), boss ? 'sawtooth' : 'sine', boss ? 0.07 : 0.14);
    }
    // Soft chord tone on the off-beats
    if (!boss && (s16 === 4 || s16 === 12)) {
      this.musicNote(time, midiHz(song.root - 12 + song.bass[bar] + 7), stepDur * 2, 'sine', 0.035);
    }
    if (boss && s16 % 8 === 4) {
      this.musicNote(time, midiHz(song.root + song.bass[bar]), stepDur * 1.5, 'sawtooth', 0.04);
    }
    // Percussion
    if (boss) {
      if (s16 % 4 === 0) this.musicDrum(time, 150, 45, 0.16, 0.32);
      if (s16 % 2 === 1) this.musicDrum(time, 5200, 4800, 0.03, 0.025, 'square');
      if (s16 === 4 || s16 === 12) this.musicDrum(time, 260, 120, 0.1, 0.12, 'triangle');
      return;
    }
    if (song.perc === 'bongo') {
      if (s16 === 0 || s16 === 8) this.musicDrum(time, 120, 50, 0.12, 0.18);
      if (s16 === 6 || s16 === 14) this.musicDrum(time, 340, 220, 0.08, 0.1);
      if (s16 === 7 || s16 === 15) this.musicDrum(time, 260, 170, 0.08, 0.08);
    } else if (song.perc === 'wood') {
      if (s16 === 0) this.musicDrum(time, 110, 50, 0.14, 0.16);
      if (s16 === 4 || s16 === 12) this.musicDrum(time, 820, 760, 0.04, 0.05, 'triangle');
      // A frog's croak now and then
      if (step % 32 === 30) {
        this.musicDrum(time, 180, 120, 0.06, 0.07, 'square');
        this.musicDrum(time + 0.09, 170, 110, 0.07, 0.07, 'square');
      }
    } else if (song.perc === 'soft') {
      if (s16 === 0 || s16 === 8) this.musicDrum(time, 110, 48, 0.14, 0.15);
      if (s16 === 4 || s16 === 12) this.musicDrum(time, 6000, 5500, 0.025, 0.018, 'square');
    } else if (song.perc === 'bells') {
      // Soft chimes like icicles
      if (s16 === 0) this.musicDrum(time, 100, 48, 0.12, 0.12);
      if (s16 === 6 || s16 === 14) this.musicDrum(time, 2637, 2600, 0.25, 0.03, 'sine');
      if (s16 === 10) this.musicDrum(time, 3136, 3100, 0.2, 0.025, 'sine');
    } else if (song.perc === 'forge') {
      // Heavy anvil-like beat
      if (s16 % 4 === 0) this.musicDrum(time, 130, 42, 0.18, 0.26);
      if (s16 === 6 || s16 === 14) this.musicDrum(time, 1900, 1700, 0.05, 0.05, 'square');
      if (s16 % 2 === 1) this.musicDrum(time, 5000, 4600, 0.02, 0.015, 'triangle');
    } else {
      if (s16 === 0 || s16 === 6 || s16 === 10) this.musicDrum(time, 140, 70, 0.18, 0.2);
      if (s16 % 2 === 1) this.musicDrum(time, 4200, 3900, 0.02, 0.015, 'triangle');
    }
  }

  private musicNote(time: number, freq: number, dur: number, type: OscillatorType, peak: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private musicDrum(time: number, f0: number, f1: number, dur: number, peak: number, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), time + dur);
    g.gain.setValueAtTime(peak, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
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

  /** Golden arpeggio for a hidden treasure. */
  public playTreasure(): void {
    [659.25, 830.61, 987.77, 1318.51, 1661.22].forEach((f, i) => this.tone(f, f * 1.01, 0.22, 'triangle', 0.11, i * 0.07));
    this.tone(1975.53, 1975.53, 0.5, 'sine', 0.07, 0.36);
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

  /** One swim stroke under water. */
  public playSwim(): void {
    this.tone(260, 420, 0.12, 'sine', 0.05);
    this.tone(500, 700, 0.08, 'sine', 0.03, 0.04);
  }

  /** Queen bee: an angry buzz. */
  public playBuzz(): void {
    this.tone(180, 220, 0.35, 'sawtooth', 0.06);
    this.tone(360, 300, 0.3, 'square', 0.03, 0.04);
  }

  /** Mammoth: a deep trumpet blast. */
  public playMammothTrumpet(): void {
    this.tone(220, 330, 0.18, 'sawtooth', 0.07);
    this.tone(330, 180, 0.4, 'sawtooth', 0.08, 0.16);
    this.tone(110, 90, 0.5, 'triangle', 0.1, 0.05);
  }

  /** Fire serpent: a hiss and a crackle of fire. */
  public playSerpentHiss(): void {
    this.tone(900, 300, 0.4, 'sawtooth', 0.04);
    this.tone(160, 90, 0.35, 'triangle', 0.1, 0.05);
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

function readMuted(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

export const soundFX = new SoundEngine();
