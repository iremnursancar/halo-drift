import { Storage } from '../utils/storage';

/**
 * Every sound in the game is synthesized here with the Web Audio API —
 * no audio files. A tiny step sequencer provides the background beat.
 */

type ToneOpts = {
  freq: number;
  to?: number; // pitch slide target
  dur: number;
  type?: OscillatorType;
  vol?: number;
  delay?: number;
  attack?: number;
  bus?: 'sfx' | 'music';
};

type NoiseOpts = {
  dur: number;
  vol?: number;
  freq?: number;
  to?: number;
  q?: number;
  filter?: BiquadFilterType;
  delay?: number;
  attack?: number;
  bus?: 'sfx' | 'music';
};

// A-minor pentatonic, used for pickups and the arpeggio
const PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
const BASS_ROOTS = [45, 41, 48, 43]; // A2 F2 C3 G2 (midi)

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

class SfxEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private _muted = Storage.getMuted();

  // music sequencer
  private musicTimer: number | null = null;
  private nextStepTime = 0;
  private step = 0;
  private intensity = 0;

  get muted(): boolean {
    return this._muted;
  }

  /** Must be called from a user gesture (first tap) to satisfy autoplay policies. */
  unlock(): void {
    if (!this.ctx) {
      const AC: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch {
        return;
      }
      const ctx = this.ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 8;
      comp.ratio.value = 4;
      comp.connect(ctx.destination);
      this.master = ctx.createGain();
      this.master.gain.value = this._muted ? 0 : 0.9;
      this.master.connect(comp);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 1;
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.32;
      this.musicBus.connect(this.master);

      const len = Math.floor(ctx.sampleRate * 1.0);
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else void this.ctx.resume();
      });
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(m: boolean): void {
    this._muted = m;
    Storage.setMuted(m);
    if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.03);
    }
  }

  toggleMuted(): boolean {
    this.setMuted(!this._muted);
    return this._muted;
  }

  // ---------------------------------------------------------------- primitives

  private ready(): AudioContext | null {
    if (!this.ctx || this._muted || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(o: ToneOpts): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t0 = ctx.currentTime + (o.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + o.dur);
    const vol = o.vol ?? 0.2;
    const atk = o.attack ?? 0.005;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    osc.connect(g);
    g.connect(o.bus === 'music' ? this.musicBus! : this.sfxBus!);
    osc.start(t0);
    osc.stop(t0 + o.dur + 0.02);
  }

  private noise(o: NoiseOpts): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuf) return;
    const t0 = ctx.currentTime + (o.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.filter ?? 'bandpass';
    f.frequency.setValueAtTime(o.freq ?? 1000, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
    f.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    const vol = o.vol ?? 0.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack ?? 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f);
    f.connect(g);
    g.connect(o.bus === 'music' ? this.musicBus! : this.sfxBus!);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + o.dur + 0.02);
  }

  // ---------------------------------------------------------------- game sounds

  click(): void {
    this.tone({ freq: 620, to: 940, dur: 0.07, type: 'triangle', vol: 0.18 });
    this.tone({ freq: 1240, dur: 0.05, type: 'sine', vol: 0.06, delay: 0.02 });
  }

  start(): void {
    this.tone({ freq: 330, to: 660, dur: 0.18, type: 'triangle', vol: 0.18 });
    this.tone({ freq: 495, to: 990, dur: 0.22, type: 'sine', vol: 0.12, delay: 0.06 });
    this.noise({ dur: 0.3, vol: 0.05, freq: 600, to: 3000, q: 0.7 });
  }

  press(): void {
    this.noise({ dur: 0.14, vol: 0.035, freq: 700, to: 1800, q: 0.9, attack: 0.02 });
  }

  release(): void {
    this.noise({ dur: 0.14, vol: 0.03, freq: 1600, to: 600, q: 0.9, attack: 0.02 });
  }

  pickup(chain: number): void {
    const n = 69 + PENTA[Math.min(chain, PENTA.length - 1)];
    const f = midi(n);
    this.tone({ freq: f, dur: 0.18, type: 'sine', vol: 0.22 });
    this.tone({ freq: f * 2, dur: 0.12, type: 'triangle', vol: 0.07, delay: 0.01 });
    this.tone({ freq: f * 1.5, dur: 0.1, type: 'sine', vol: 0.05, delay: 0.05 });
  }

  multUp(mult: number): void {
    const base = 72 + mult * 2;
    [0, 4, 7].forEach((s, i) =>
      this.tone({ freq: midi(base + s), dur: 0.16, type: 'square', vol: 0.05, delay: i * 0.05 }),
    );
  }

  graze(): void {
    this.tone({ freq: 2200, to: 3100, dur: 0.05, type: 'square', vol: 0.045 });
    this.noise({ dur: 0.08, vol: 0.05, freq: 5000, q: 2, filter: 'highpass' });
  }

  warn(): void {
    this.tone({ freq: 880, dur: 0.05, type: 'square', vol: 0.025 });
  }

  absorb(): void {
    this.tone({ freq: 160, to: 60, dur: 0.18, type: 'sine', vol: 0.16 });
  }

  nova(): void {
    this.noise({ dur: 0.7, vol: 0.22, freq: 300, to: 6000, q: 0.6, attack: 0.02 });
    this.tone({ freq: 110, to: 55, dur: 0.6, type: 'sine', vol: 0.35 });
    [57, 64, 69, 76].forEach((n, i) =>
      this.tone({ freq: midi(n), dur: 0.7, type: 'triangle', vol: 0.09, delay: 0.04 + i * 0.035, attack: 0.02 }),
    );
  }

  death(): void {
    this.noise({ dur: 0.8, vol: 0.45, freq: 3000, to: 120, q: 0.5, filter: 'lowpass' });
    this.tone({ freq: 260, to: 35, dur: 0.85, type: 'sawtooth', vol: 0.16 });
    this.tone({ freq: 90, to: 30, dur: 0.5, type: 'sine', vol: 0.4 });
  }

  record(): void {
    [72, 76, 79, 84, 88].forEach((n, i) => {
      this.tone({ freq: midi(n), dur: 0.3, type: 'triangle', vol: 0.12, delay: i * 0.09 });
      this.tone({ freq: midi(n + 12), dur: 0.2, type: 'sine', vol: 0.04, delay: i * 0.09 + 0.02 });
    });
  }

  scoreTick(): void {
    this.tone({ freq: 1400 + Math.random() * 200, dur: 0.03, type: 'sine', vol: 0.04 });
  }

  // ---------------------------------------------------------------- music

  /** 0..1+, more layers join as the run gets harder. */
  setIntensity(v: number): void {
    this.intensity = v;
  }

  startMusic(): void {
    if (!this.ctx || this.musicTimer !== null) return;
    this.step = 0;
    this.nextStepTime = this.ctx.currentTime + 0.1;
    this.musicBus?.gain.setTargetAtTime(0.32, this.ctx.currentTime, 0.1);
    this.musicTimer = window.setInterval(() => this.schedule(), 25);
  }

  stopMusic(fade = 0.4): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx && this.musicBus) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(0.0001, now, fade / 4);
    }
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const stepDur = 60 / 116 / 4; // 16th notes @116 BPM
    if (this.nextStepTime < ctx.currentTime - 0.2) this.nextStepTime = ctx.currentTime + 0.02;
    while (this.nextStepTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextStepTime - ctx.currentTime);
      this.nextStepTime += stepDur;
      this.step = (this.step + 1) % 64;
    }
  }

  private playStep(s: number, delay: number): void {
    const bar = Math.floor(s / 16);
    const i = s % 16;
    const root = BASS_ROOTS[bar];
    const L = this.intensity;
    // kick
    if (i === 0 || i === 8 || (L > 0.6 && i === 11)) {
      this.tone({ freq: 140, to: 42, dur: 0.22, type: 'sine', vol: 0.55, delay, bus: 'music' });
    }
    // bass
    if (i === 0 || i === 6 || i === 10 || (L > 0.4 && i === 14)) {
      this.tone({ freq: midi(root - 12), dur: 0.22, type: 'triangle', vol: 0.4, delay, bus: 'music', attack: 0.01 });
    }
    // hats
    if (L > 0.12 && i % 4 === 2) {
      this.noise({ dur: 0.05, vol: 0.12, freq: 8000, filter: 'highpass', delay, bus: 'music' });
    }
    if (L > 0.75 && i % 2 === 1) {
      this.noise({ dur: 0.03, vol: 0.05, freq: 9000, filter: 'highpass', delay, bus: 'music' });
    }
    // pad on bar start
    if (i === 0) {
      [0, 7, 12].forEach((o) =>
        this.tone({ freq: midi(root + o), dur: 1.9, type: 'sine', vol: 0.05, delay, attack: 0.4, bus: 'music' }),
      );
    }
    // arp
    if (L > 0.4 && i % 2 === 0) {
      const n = root + 12 + PENTA[(i / 2 + bar * 3) % 6];
      this.tone({ freq: midi(n), dur: 0.12, type: 'triangle', vol: 0.06, delay, bus: 'music' });
    }
  }
}

export const sfx = new SfxEngine();
