/**
 * Misty Realms: Living Worlds — procedural sound engine.
 *
 * 100% pure Web Audio API. No audio files, no npm audio deps. Every sound is
 * synthesised at runtime from oscillators, filtered noise and generated buffers.
 * The only import is React's `useSyncExternalStore` (already a peer of the game UI)
 * for the optional `useSoundSettings()` hook.
 *
 * Design notes
 *  - SSR / headless safe: nothing touches `window`, `localStorage` or `AudioContext`
 *    at import time, and every public function swallows failures.
 *  - Lazy unlock: the AudioContext is created inside the first user gesture
 *    (pointer / touch / key / click) and gesture listeners are removed once it runs.
 *  - Zero node leaks: every node lives in a `Scope`. One-shot voices dispose their
 *    scope when their last source fires `onended`; ambience scenes dispose on fade-out;
 *    `dispose()` tears down everything and closes the context.
 *  - Scheduling uses a small audio-clock look-ahead, so rhythms stay steady even when
 *    the main thread is busy rendering 3D.
 *
 * Run the tests (Node >= 22.18, or add --experimental-strip-types on 22.6+):
 *    node --test src/audio/soundEngine.test.ts
 */

import { useEffect, useSyncExternalStore } from 'react';

/* ────────────────────────────────────────────────────────────────────────────
 * Public types
 * ──────────────────────────────────────────────────────────────────────────── */

export type AmbienceKind = 'tavern' | 'world' | 'arena' | 'off';
export type SfxKind = 'door' | 'dice' | 'crit' | 'fumble' | 'hit' | 'potion' | 'victory' | 'click';

export const AMBIENCE_KINDS: readonly AmbienceKind[] = ['tavern', 'world', 'arena', 'off'];
export const SFX_KINDS: readonly SfxKind[] = [
  'door',
  'dice',
  'crit',
  'fumble',
  'hit',
  'potion',
  'victory',
  'click',
];

export interface SoundSettings {
  readonly muted: boolean;
  /** Master volume, 0..1 (perceptually curved internally). */
  readonly volume: number;
}

export interface SoundState extends SoundSettings {
  /** True once an AudioContext exists and is running (a user gesture happened). */
  readonly unlocked: boolean;
  /** The ambience bed that is (or will be, once unlocked) playing. */
  readonly ambience: AmbienceKind;
}

/* ────────────────────────────────────────────────────────────────────────────
 * Settings store (persistent, observable, SSR safe)
 * ──────────────────────────────────────────────────────────────────────────── */

const STORAGE_KEY = 'misty_realms_audio_v1';
const DEFAULT_STATE: SoundState = Object.freeze({
  muted: false,
  volume: 0.7,
  unlocked: false,
  ambience: 'off',
});

let state: SoundState = DEFAULT_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function getWindow(): Window | undefined {
  return typeof window === 'undefined' ? undefined : window;
}

function getStorage(): Storage | null {
  try {
    return getWindow()?.localStorage ?? null;
  } catch {
    return null; // Safari private mode / sandboxed iframes can throw on access
  }
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

function loadPersisted(): void {
  if (loaded || !getWindow()) return; // keep trying until a window exists
  loaded = true;
  state = { ...state, ...readPersisted() };
}

function readPersisted(): Partial<SoundSettings> {
  try {
    const raw = getStorage()?.getItem(STORAGE_KEY);
    if (!raw) return {};
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return {};
    const { muted, volume } = data as Record<string, unknown>;
    const out: { muted?: boolean; volume?: number } = {};
    if (typeof muted === 'boolean') out.muted = muted;
    if (typeof volume === 'number' && Number.isFinite(volume)) out.volume = clamp(volume, 0, 1);
    return out;
  } catch {
    return {};
  }
}

function persist(): void {
  try {
    getStorage()?.setItem(STORAGE_KEY, JSON.stringify({ muted: state.muted, volume: state.volume }));
  } catch {
    /* quota / privacy mode — settings simply won't persist */
  }
}

function notify(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* a broken subscriber must never break audio */
    }
  });
}

function commit(patch: Partial<SoundState>, save: boolean): void {
  const next: SoundState = { ...state, ...patch };
  if (
    next.muted === state.muted &&
    next.volume === state.volume &&
    next.unlocked === state.unlocked &&
    next.ambience === state.ambience
  ) {
    return;
  }
  state = next;
  if (save) persist();
  notify();
}

/** Current snapshot (stable reference between changes — safe for useSyncExternalStore). */
export function getSoundState(): SoundState {
  loadPersisted();
  return state;
}

/** Subscribe to settings / unlock / ambience changes. Returns an unsubscribe function. */
export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export interface SoundSettingsApi extends SoundState {
  setMuted(muted: boolean): void;
  toggleMuted(): void;
  toggleMute(): void;
  setVolume(volume: number): void;
  setAmbience(kind: AmbienceKind): void;
  playSfx(kind: SfxKind): void;
}

/**
 * React hook: reactive mute / volume / unlock / ambience state plus stable actions.
 * Also primes the gesture-unlock listeners on mount.
 */
export function useSoundSettings(): SoundSettingsApi {
  const snap = useSyncExternalStore(subscribeSound, getSoundState, () => DEFAULT_STATE);
  useEffect(() => {
    soundEngine.init();
  }, []);
  return {
    ...snap,
    setMuted: soundEngine.setMuted,
    toggleMuted: soundEngine.toggleMuted,
    toggleMute: soundEngine.toggleMuted,
    setVolume: soundEngine.setVolume,
    setAmbience: soundEngine.setAmbience,
    playSfx: soundEngine.playSfx,
  };
}

/* ────────────────────────────────────────────────────────────────────────────
 * Small helpers
 * ──────────────────────────────────────────────────────────────────────────── */

const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)] as T;
const mtof = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);
const isSfxKind = (k: unknown): k is SfxKind => SFX_KINDS.includes(k as SfxKind);
const isAmbienceKind = (k: unknown): k is AmbienceKind => AMBIENCE_KINDS.includes(k as AmbienceKind);

const MAX_VOICES = 40;
const SILENCE = 0.001; // -60 dB floor for exponential ramps

type NoiseKind = 'white' | 'brown' | 'crackle';

/* ────────────────────────────────────────────────────────────────────────────
 * Scope: owns nodes / sources / timers so that nothing can leak
 * ──────────────────────────────────────────────────────────────────────────── */

class Scope {
  private readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly intervals = new Set<ReturnType<typeof setInterval>>();
  private live = 0;
  private done = false;
  private readonly auto: boolean;
  onDispose: (() => void) | null = null;

  /** @param auto dispose automatically when every registered source has ended */
  constructor(auto: boolean) {
    this.auto = auto;
  }

  add<T extends AudioNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }

  /** Register a scheduled source. It MUST be started by the caller. */
  src<T extends AudioScheduledSourceNode>(node: T): T {
    this.nodes.push(node);
    this.sources.push(node);
    this.live++;
    node.onended = () => {
      this.live--;
      if (this.auto && this.live <= 0) this.dispose();
    };
    return node;
  }

  interval(fn: () => void, ms: number): void {
    this.intervals.add(setInterval(fn, ms));
  }

  stopLoops(): void {
    this.intervals.forEach((id) => clearInterval(id));
    this.intervals.clear();
  }

  dispose(): void {
    if (this.done) return;
    this.done = true;
    this.stopLoops();
    for (const s of this.sources) {
      s.onended = null;
      try {
        s.stop();
      } catch {
        /* never started or already stopped */
      }
    }
    for (const n of this.nodes) {
      try {
        n.disconnect();
      } catch {
        /* already disconnected */
      }
    }
    this.nodes.length = 0;
    this.sources.length = 0;
    const cb = this.onDispose;
    this.onDispose = null;
    cb?.();
  }
}

/* ────────────────────────────────────────────────────────────────────────────
 * Voice: tiny synth toolkit bound to one Scope + output chain
 * ──────────────────────────────────────────────────────────────────────────── */

interface FilterOpts {
  type: BiquadFilterType;
  f: number;
  q?: number;
  /** Frequencies spread evenly across the note (>= 2 points) — filter sweep / "wah". */
  sweep?: number[];
}

interface ToneOpts {
  type?: OscillatorType;
  f: number;
  /** Exponential glide target (Hz). */
  fEnd?: number;
  /** Seconds after `t` before the glide starts. */
  glideAt?: number;
  /** Glide duration (defaults to whole note). */
  glide?: number;
  /** Explicit frequency curve over the note (overrides f/fEnd). */
  curve?: Float32Array;
  t: number;
  dur: number;
  peak: number;
  atk?: number;
  /** 'pluck' = exp decay, 'swell' = sustained brass-like, or a custom 0..1 curve. */
  env?: 'pluck' | 'swell' | Float32Array;
  detune?: number;
  filter?: FilterOpts;
  vib?: { rate: number; depth: number };
}

interface NoiseOpts {
  kind?: 'white' | 'brown';
  t: number;
  dur: number;
  peak: number;
  atk?: number;
  filter?: FilterOpts;
}

interface VoiceInit {
  ctx: AudioContext;
  scope: Scope;
  dest: AudioNode;
  reverb: AudioNode | null;
  wet: number;
  level: number;
  pan: number;
  noise: (kind: NoiseKind) => AudioBuffer;
}

class Voice {
  readonly ctx: AudioContext;
  readonly scope: Scope;
  private readonly out: GainNode;
  private readonly noiseBuf: (kind: NoiseKind) => AudioBuffer;

  constructor(init: VoiceInit) {
    const { ctx, scope } = init;
    this.ctx = ctx;
    this.scope = scope;
    this.noiseBuf = init.noise;
    const out = scope.add(ctx.createGain());
    out.gain.value = init.level;
    let tail: AudioNode = out;
    if (init.pan !== 0 && typeof ctx.createStereoPanner === 'function') {
      const p = scope.add(ctx.createStereoPanner());
      p.pan.value = init.pan;
      out.connect(p);
      tail = p;
    }
    tail.connect(init.dest);
    if (init.wet > 0 && init.reverb) {
      const send = scope.add(ctx.createGain());
      send.gain.value = init.wet;
      tail.connect(send);
      send.connect(init.reverb);
    }
    this.out = out;
  }

  private envelope(
    param: AudioParam,
    t: number,
    dur: number,
    peak: number,
    atk: number,
    env: ToneOpts['env'],
  ): void {
    if (env instanceof Float32Array) {
      param.setValueCurveAtTime(env.map((x) => x * peak), t, dur);
    } else if (env === 'swell') {
      const rel = Math.min(0.08, dur * 0.3);
      const a = Math.min(atk, dur - rel - 0.001);
      param.setValueAtTime(SILENCE, t);
      param.linearRampToValueAtTime(peak, t + a);
      param.setValueAtTime(peak, t + dur - rel);
      param.linearRampToValueAtTime(SILENCE, t + dur);
    } else {
      param.setValueAtTime(SILENCE, t);
      param.linearRampToValueAtTime(peak, t + atk);
      param.exponentialRampToValueAtTime(SILENCE, t + dur);
    }
  }

  private filterNode(o: FilterOpts, t: number, dur: number): BiquadFilterNode {
    const bq = this.scope.add(this.ctx.createBiquadFilter());
    bq.type = o.type;
    bq.Q.value = o.q ?? 0.7;
    if (o.sweep && o.sweep.length >= 2) {
      bq.frequency.setValueCurveAtTime(Float32Array.from(o.sweep), t, dur);
    } else {
      bq.frequency.value = o.f;
    }
    return bq;
  }

  tone(o: ToneOpts): void {
    const { ctx, scope } = this;
    const end = o.t + o.dur;
    const osc = scope.src(ctx.createOscillator());
    osc.type = o.type ?? 'sine';
    if (o.curve) {
      osc.frequency.setValueCurveAtTime(o.curve, o.t, o.dur);
    } else {
      osc.frequency.setValueAtTime(o.f, o.t);
      if (o.fEnd !== undefined) {
        const gs = o.t + (o.glideAt ?? 0);
        if (gs > o.t) osc.frequency.setValueAtTime(o.f, gs);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.fEnd), gs + (o.glide ?? o.dur));
      }
    }
    if (o.detune) osc.detune.value = o.detune;

    let node: AudioNode = osc;
    if (o.filter) {
      const bq = this.filterNode(o.filter, o.t, o.dur);
      node.connect(bq);
      node = bq;
    }
    const g = scope.add(ctx.createGain());
    this.envelope(g.gain, o.t, o.dur, o.peak, o.atk ?? 0.005, o.env);
    node.connect(g);
    g.connect(this.out);

    if (o.vib) {
      const lfo = scope.src(ctx.createOscillator());
      lfo.frequency.value = o.vib.rate;
      const depth = scope.add(ctx.createGain());
      depth.gain.value = o.vib.depth;
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(o.t);
      lfo.stop(end + 0.05);
    }
    osc.start(o.t);
    osc.stop(end + 0.05);
  }

  noise(o: NoiseOpts): void {
    const { ctx, scope } = this;
    const buf = this.noiseBuf(o.kind ?? 'white');
    const src = scope.src(ctx.createBufferSource());
    src.buffer = buf;
    let node: AudioNode = src;
    if (o.filter) {
      const bq = this.filterNode(o.filter, o.t, o.dur);
      node.connect(bq);
      node = bq;
    }
    const g = scope.add(ctx.createGain());
    this.envelope(g.gain, o.t, o.dur, o.peak, o.atk ?? 0.002, 'pluck');
    node.connect(g);
    g.connect(this.out);
    const offset = rnd(0, Math.max(0, buf.duration - o.dur - 0.1));
    src.start(o.t, offset, o.dur + 0.02);
  }
}

/* ────────────────────────────────────────────────────────────────────────────
 * Instrument snippets shared by SFX and ambience
 * ──────────────────────────────────────────────────────────────────────────── */

/** Warm plucked lute / harp string. */
function pluck(v: Voice, f: number, t: number, peak: number): void {
  v.tone({
    type: 'triangle',
    f,
    t,
    dur: 5,
    peak,
    atk: 0.006,
    filter: { type: 'lowpass', f: 0, q: 0.5, sweep: [2800, 1100, 650, 500] },
  });
  v.tone({ type: 'sine', f: f * 2, detune: 5, t, dur: 3, peak: peak * 0.4, atk: 0.004 });
  v.tone({ type: 'sine', f: f * 3, t, dur: 1.4, peak: peak * 0.12, atk: 0.003 });
}

/** Bright harp pluck for fanfares. */
function harp(v: Voice, f: number, t: number, peak: number): void {
  v.tone({ type: 'triangle', f, t, dur: 2.6, peak, atk: 0.004 });
  v.tone({ type: 'sine', f: f * 2, t, dur: 1.6, peak: peak * 0.45, atk: 0.003 });
  v.tone({ type: 'sine', f: f * 4.01, t, dur: 0.6, peak: peak * 0.12, atk: 0.002 });
}

/** Medieval brass: detuned saws + sub square, swelling low-pass. */
function brass(v: Voice, f: number, t: number, dur: number, peak: number): void {
  const filter: FilterOpts = { type: 'lowpass', f: 0, q: 0.8, sweep: [500, 2600, 1700] };
  v.tone({ type: 'sawtooth', f, detune: -7, t, dur, peak, atk: 0.045, env: 'swell', filter });
  v.tone({ type: 'sawtooth', f, detune: 7, t, dur, peak, atk: 0.045, env: 'swell', filter });
  v.tone({ type: 'square', f: f / 2, t, dur, peak: peak * 0.5, atk: 0.06, env: 'swell', filter });
}

/** Inharmonic bell / glass partial stack. */
function bell(v: Voice, f: number, t: number, peak: number, ring: number): void {
  const partials: ReadonlyArray<readonly [number, number, number]> = [
    [1, 1, 1],
    [2.0, 0.5, 0.75],
    [3.0, 0.28, 0.55],
    [4.16, 0.14, 0.38],
  ];
  for (const [ratio, amp, decay] of partials) {
    v.tone({ type: 'sine', f: f * ratio, t, dur: ring * decay, peak: peak * amp, atk: 0.004 });
  }
}

/** Short wooden knock. */
function wood(v: Voice, f: number, t: number, peak: number): void {
  v.tone({ type: 'triangle', f, fEnd: f * 0.75, glide: 0.035, t, dur: 0.14, peak, atk: 0.001 });
  v.tone({ type: 'sine', f: f * 1.5, t, dur: 0.09, peak: peak * 0.4, atk: 0.001 });
  v.noise({ t, dur: 0.02, peak: peak * 0.5, filter: { type: 'bandpass', f: f * 3, q: 1.5 } });
}

/** Low drum hit. */
function drum(v: Voice, t: number, peak: number, f0: number, f1: number, ring = 0.5): void {
  v.tone({ type: 'sine', f: f0, fEnd: f1, glide: 0.11, t, dur: ring, peak, atk: 0.002 });
  v.noise({ kind: 'brown', t, dur: 0.12, peak: peak * 0.7, filter: { type: 'lowpass', f: 260, q: 0.7 } });
  v.tone({ type: 'triangle', f: f0 * 1.9, fEnd: f0 * 1.2, glide: 0.08, t, dur: 0.14, peak: peak * 0.18, atk: 0.001 });
}

/* ────────────────────────────────────────────────────────────────────────────
 * One-shot SFX definitions
 * ──────────────────────────────────────────────────────────────────────────── */

interface SfxDef {
  /** Reverb send amount. */
  wet: number;
  /** Voice output level. */
  level: number;
  build(v: Voice, t: number): void;
}

const SFX: Record<SfxKind, SfxDef> = {
  /** Wooden creak (stick-slip sawtooth through a resonant sweep) + oak latch thud. */
  door: {
    wet: 0.22,
    level: 0.9,
    build(v, t) {
      const dur = 0.95;
      const steps = 56;
      const freq = new Float32Array(steps);
      const amp = new Float32Array(steps);
      let walk = 0;
      for (let i = 0; i < steps; i++) {
        const p = i / (steps - 1);
        walk = walk * 0.85 + rnd(-1, 1) * 7;
        freq[i] = 66 + 58 * Math.sin(p * Math.PI * 0.85) + walk;
        amp[i] = Math.pow(Math.sin(p * Math.PI), 0.6) * rnd(0.55, 1);
      }
      v.tone({
        type: 'sawtooth',
        f: 90,
        curve: freq,
        t,
        dur,
        peak: 0.3,
        env: amp,
        filter: { type: 'bandpass', f: 0, q: 9, sweep: [520, 1250, 820] },
      });
      v.tone({
        type: 'square',
        f: 0,
        curve: freq.map((x) => x * 2.01),
        t,
        dur,
        peak: 0.05,
        env: amp,
        filter: { type: 'bandpass', f: 0, q: 12, sweep: [1500, 2400, 1900] },
      });
      v.noise({ t, dur, peak: 0.05, atk: 0.1, filter: { type: 'bandpass', f: 1800, q: 6 } });

      // latch: metal tick, then the heavy oak thud
      const l = t + 1.0;
      v.noise({ t: l, dur: 0.03, peak: 0.45, filter: { type: 'bandpass', f: 2600, q: 2 } });
      v.tone({ type: 'triangle', f: 1850, t: l, dur: 0.05, peak: 0.14, atk: 0.001 });
      v.tone({ type: 'sine', f: 135, fEnd: 42, glide: 0.18, t: l + 0.05, dur: 0.42, peak: 0.95, atk: 0.002 });
      v.tone({ type: 'triangle', f: 230, fEnd: 110, glide: 0.1, t: l + 0.05, dur: 0.16, peak: 0.3, atk: 0.001 });
      v.noise({ kind: 'brown', t: l + 0.05, dur: 0.14, peak: 0.8, filter: { type: 'lowpass', f: 450, q: 0.7 } });
    },
  },

  /** 5 decaying wooden-tray bounces, each with a body knock + chatter. */
  dice: {
    wet: 0.1,
    level: 0.85,
    build(v, t) {
      const times = [0, 0.075, 0.16, 0.27, 0.41];
      const amps = [1, 0.75, 0.5, 0.34, 0.2];
      v.tone({ type: 'sine', f: 170, fEnd: 90, glide: 0.08, t, dur: 0.12, peak: 0.3, atk: 0.002 });
      times.forEach((dt, i) => {
        const tt = t + dt + rnd(0, 0.006);
        const a = (amps[i] ?? 0.2) * rnd(0.85, 1.05);
        const f = rnd(380, 720);
        v.noise({ t: tt, dur: 0.03, peak: 0.55 * a, atk: 0.001, filter: { type: 'bandpass', f: rnd(1800, 3600), q: 2.5 } });
        v.tone({ type: 'triangle', f, fEnd: f * 0.7, glide: 0.03, t: tt, dur: 0.08, peak: 0.45 * a, atk: 0.001 });
        v.noise({
          t: tt + rnd(0.014, 0.03),
          dur: 0.02,
          peak: 0.3 * a,
          atk: 0.001,
          filter: { type: 'bandpass', f: rnd(2400, 4200), q: 3 },
        });
      });
    },
  },

  /** Nat 20: shimmering golden major chord with sparkle. */
  crit: {
    wet: 0.55,
    level: 0.8,
    build(v, t) {
      const chord = [72, 76, 79, 84, 88]; // C5 E5 G5 C6 E6
      chord.forEach((m, i) => bell(v, mtof(m), t + i * 0.045, 0.12, 2.4));
      // detuned doubles on root + fifth give the shimmer beating
      for (const m of [72, 79]) {
        v.tone({ type: 'sine', f: mtof(m), detune: 6, t, dur: 2.2, peak: 0.07, atk: 0.01 });
      }
      for (let i = 0; i < 10; i++) {
        v.tone({ type: 'sine', f: rnd(2400, 6500), t: t + rnd(0.08, 0.9), dur: 0.3, peak: 0.05, atk: 0.002 });
      }
    },
  },

  /** Nat 1: woodblock bonk then a sad "wah wah wah waaah" trombone slide. */
  fumble: {
    wet: 0.18,
    level: 0.9,
    build(v, t) {
      wood(v, 640, t, 0.6);
      const s = t + 0.14;
      const wah: FilterOpts = { type: 'lowpass', f: 0, q: 1.4, sweep: [350, 1500, 650] };
      const notes: ReadonlyArray<readonly [number, number, number]> = [
        [233.1, 0, 0.2],
        [220, 0.22, 0.2],
        [207.7, 0.44, 0.2],
      ];
      for (const [f, off, dur] of notes) {
        v.tone({ type: 'sawtooth', f, detune: -6, t: s + off, dur, peak: 0.2, atk: 0.03, env: 'swell', filter: wah });
        v.tone({ type: 'sawtooth', f, detune: 6, t: s + off, dur, peak: 0.2, atk: 0.03, env: 'swell', filter: wah });
      }
      const fall = s + 0.68;
      const sag: FilterOpts = { type: 'lowpass', f: 0, q: 1.4, sweep: [450, 1400, 380] };
      for (const d of [-6, 6]) {
        v.tone({
          type: 'sawtooth',
          f: 196,
          fEnd: 78,
          glideAt: 0.2,
          glide: 0.7,
          detune: d,
          t: fall,
          dur: 1.0,
          peak: 0.2,
          atk: 0.04,
          env: 'swell',
          filter: sag,
          vib: { rate: 5.5, depth: 5 },
        });
      }
      wood(v, 420, fall + 1.0, 0.45);
    },
  },

  /** Punchy steel / arcane impact. */
  hit: {
    wet: 0.2,
    level: 0.95,
    build(v, t) {
      const r = rnd(0.92, 1.08);
      v.noise({ t, dur: 0.14, peak: 0.55, atk: 0.001, filter: { type: 'bandpass', f: 0, q: 1.2, sweep: [5200, 1800] } });
      v.tone({ type: 'sine', f: 190 * r, fEnd: 48, glide: 0.12, t, dur: 0.24, peak: 0.95, atk: 0.001 });
      v.noise({ kind: 'brown', t, dur: 0.1, peak: 0.6, filter: { type: 'lowpass', f: 220, q: 0.7 } });
      // steel ring
      v.tone({ type: 'sine', f: 1760 * r, t, dur: 0.5, peak: 0.12, atk: 0.001 });
      v.tone({ type: 'sine', f: 2637 * r * 1.01, t, dur: 0.35, peak: 0.1, atk: 0.001 });
      v.tone({ type: 'square', f: 3520 * r, t, dur: 0.08, peak: 0.05, atk: 0.001 });
      // arcane zap
      v.tone({
        type: 'sawtooth',
        f: 1400,
        fEnd: 280,
        glide: 0.1,
        t,
        dur: 0.16,
        peak: 0.18,
        atk: 0.001,
        filter: { type: 'lowpass', f: 3000, q: 1 },
      });
    },
  },

  /** Glass bubbles rising into a sparkling pentatonic run. */
  potion: {
    wet: 0.4,
    level: 0.8,
    build(v, t) {
      [0, 0.09, 0.17].forEach((dt) => {
        const f = rnd(260, 420);
        v.tone({ type: 'sine', f, fEnd: f * 2.2, glide: 0.07, t: t + dt, dur: 0.14, peak: 0.28, atk: 0.004 });
      });
      const run = [79, 81, 84, 86, 88, 91, 93, 96];
      run.forEach((m, i) => {
        const f = mtof(m);
        const at = t + 0.14 + i * 0.062;
        v.tone({ type: 'sine', f, t: at, dur: 0.6, peak: 0.15, atk: 0.003 });
        v.tone({ type: 'sine', f: f * 2.76, t: at, dur: 0.3, peak: 0.05, atk: 0.002 });
      });
      v.tone({ type: 'sine', f: mtof(103), t: t + 0.7, dur: 0.8, peak: 0.09, atk: 0.004 });
    },
  },

  /** Heroic 4-note brass + harp fanfare ending on a held C-major chord. */
  victory: {
    wet: 0.45,
    level: 0.75,
    build(v, t) {
      const seq: ReadonlyArray<readonly [number, number, number]> = [
        [60, 0, 0.2], // C4
        [64, 0.22, 0.2], // E4
        [67, 0.44, 0.24], // G4
        [72, 0.7, 1.4], // C5 — held
      ];
      for (const [m, off, dur] of seq) {
        brass(v, mtof(m), t + off, dur, 0.1);
        harp(v, mtof(m + 12), t + off, 0.16);
      }
      for (const m of [60, 64, 67]) brass(v, mtof(m), t + 0.7, 1.4, 0.07);
      [72, 76, 79, 84].forEach((m, i) => harp(v, mtof(m), t + 0.74 + i * 0.07, 0.14));
    },
  },

  /** Soft parchment / wood UI tap. */
  click: {
    wet: 0.05,
    level: 0.6,
    build(v, t) {
      v.noise({ t, dur: 0.03, peak: 0.3, atk: 0.001, filter: { type: 'bandpass', f: rnd(1800, 2600), q: 1.1 } });
      const f = rnd(480, 560);
      v.tone({ type: 'triangle', f, fEnd: f * 0.7, glide: 0.03, t, dur: 0.07, peak: 0.22, atk: 0.001 });
    },
  },
};

/* ────────────────────────────────────────────────────────────────────────────
 * Engine
 * ──────────────────────────────────────────────────────────────────────────── */

interface Graph {
  ctx: AudioContext;
  master: GainNode;
  comp: DynamicsCompressorNode;
  mix: GainNode;
  ambBus: GainNode;
  ambSend: GainNode;
  sfxBus: GainNode;
  reverbIn: GainNode;
  convolver: ConvolverNode;
  reverbOut: GainNode;
  buffers: Partial<Record<NoiseKind, AudioBuffer>>;
}

interface Scene {
  kind: Exclude<AmbienceKind, 'off'>;
  scope: Scope;
  gain: GainNode;
}

const GESTURE_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'click', 'keydown'] as const;
const FADE_IN = 1.8;
const FADE_OUT = 1.2;

class Engine {
  private g: Graph | null = null;
  private scene: Scene | null = null;
  private readonly fading = new Set<Scene>();
  private readonly voices = new Set<Scope>();
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private gesturesBound = false;
  private storageBound = false;
  private unsub: (() => void) | null = null;
  private lastClick = -1;

  /* ── lifecycle ─────────────────────────────────────────────────────────── */

  /** Idempotent. Loads settings and arms the gesture-unlock listeners. Never throws. */
  init = (): void => {
    try {
      loadPersisted();
      if (!getWindow()) return;
      this.bindGestures();
      this.bindStorage();
      if (!this.unsub) this.unsub = subscribeSound(() => this.applyVolume());
    } catch {
      /* ignore */
    }
  };

  /** Force-unlock (call from your own gesture handler if you prefer). */
  unlock = (): void => {
    try {
      this.init();
      if (!this.g) this.createGraph();
      this.resume();
      this.syncState();
    } catch {
      /* ignore */
    }
  };

  private onGesture = (): void => {
    this.unlock();
  };

  private onStorage = (e: StorageEvent): void => {
    if (e.key !== null && e.key !== STORAGE_KEY) return;
    commit(readPersisted(), false); // cross-tab sync
  };

  private bindGestures(): void {
    const w = getWindow();
    if (!w || this.gesturesBound) return;
    this.gesturesBound = true;
    for (const type of GESTURE_EVENTS) w.addEventListener(type, this.onGesture, { capture: true, passive: true });
  }

  private unbindGestures(): void {
    const w = getWindow();
    if (!w || !this.gesturesBound) return;
    this.gesturesBound = false;
    for (const type of GESTURE_EVENTS) w.removeEventListener(type, this.onGesture, { capture: true });
  }

  private bindStorage(): void {
    const w = getWindow();
    if (!w || this.storageBound) return;
    this.storageBound = true;
    w.addEventListener('storage', this.onStorage);
  }

  private resume(): void {
    const ctx = this.g?.ctx;
    if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return;
    try {
      void ctx.resume().then(() => this.syncState(), () => undefined);
    } catch {
      /* ignore */
    }
  }

  /** Mirror ctx.state into the store; keep listening for gestures until running. */
  private syncState(): void {
    const ctx = this.g?.ctx;
    if (!ctx) return;
    const running = ctx.state === 'running';
    commit({ unlocked: running }, false);
    if (running) this.unbindGestures();
    else if (ctx.state !== 'closed') this.bindGestures(); // e.g. iOS "interrupted"
  }

  private createGraph(): void {
    const w = getWindow();
    if (!w) return;
    const Ctor =
      (w as unknown as { AudioContext?: typeof AudioContext }).AudioContext ??
      (w as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    let ctx: AudioContext;
    try {
      ctx = new Ctor({ latencyHint: 'interactive' });
    } catch {
      return;
    }

    const master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.006;
    comp.release.value = 0.25;
    const mix = ctx.createGain();
    const ambBus = ctx.createGain();
    ambBus.gain.value = 0.55;
    const sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    const ambSend = ctx.createGain();
    ambSend.gain.value = 0.28;
    const reverbIn = ctx.createGain();
    const convolver = ctx.createConvolver();
    convolver.buffer = this.makeImpulse(ctx, 2.4);
    const reverbOut = ctx.createGain();
    reverbOut.gain.value = 0.9;

    ambBus.connect(mix);
    ambBus.connect(ambSend);
    ambSend.connect(reverbIn);
    sfxBus.connect(mix);
    reverbIn.connect(convolver);
    convolver.connect(reverbOut);
    reverbOut.connect(mix);
    mix.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);

    this.g = { ctx, master, comp, mix, ambBus, ambSend, sfxBus, reverbIn, convolver, reverbOut, buffers: {} };
    ctx.onstatechange = () => this.syncState();
    this.applyVolume(true);
    this.applyAmbience();
  }

  /** Stop everything, release every node, close the context, reset the store. */
  dispose = (): void => {
    try {
      this.unbindGestures();
      const w = getWindow();
      if (w && this.storageBound) w.removeEventListener('storage', this.onStorage);
      this.storageBound = false;
      this.unsub?.();
      this.unsub = null;

      this.timers.forEach((id) => clearTimeout(id));
      this.timers.clear();
      this.scene?.scope.dispose();
      this.scene = null;
      this.fading.forEach((s) => s.scope.dispose());
      this.fading.clear();
      [...this.voices].forEach((s) => s.dispose());
      this.voices.clear();

      const g = this.g;
      this.g = null;
      if (g) {
        for (const n of [g.master, g.comp, g.mix, g.ambBus, g.ambSend, g.sfxBus, g.reverbIn, g.convolver, g.reverbOut]) {
          try {
            n.disconnect();
          } catch {
            /* ignore */
          }
        }
        try {
          g.convolver.buffer = null;
        } catch {
          /* ignore */
        }
        g.ctx.onstatechange = null;
        try {
          if (g.ctx.state !== 'closed') void g.ctx.close().catch(() => undefined);
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* ignore */
    }
    this.lastClick = -1;
    loaded = false;
    state = DEFAULT_STATE;
    notify();
  };

  /* ── settings ──────────────────────────────────────────────────────────── */

  setMuted = (muted: boolean): void => {
    this.init();
    commit({ muted: !!muted }, true);
  };

  toggleMuted = (): void => {
    this.init();
    commit({ muted: !getSoundState().muted }, true);
  };

  setVolume = (volume: number): void => {
    this.init();
    const v = Number.isFinite(volume) ? clamp(volume, 0, 1) : DEFAULT_STATE.volume;
    commit({ volume: v }, true);
  };

  private applyVolume(immediate = false): void {
    const g = this.g;
    if (!g) return;
    const s = getSoundState();
    const target = s.muted ? 0 : Math.pow(s.volume, 1.7);
    try {
      if (immediate) g.master.gain.value = target;
      else g.master.gain.setTargetAtTime(target, g.ctx.currentTime, 0.03);
    } catch {
      /* ignore */
    }
  }

  /* ── buffers ───────────────────────────────────────────────────────────── */

  private makeImpulse(ctx: AudioContext, seconds: number): AudioBuffer {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        lp += 0.55 * (Math.random() * 2 - 1 - lp); // darken the tail
        d[i] = lp * Math.pow(1 - i / n, 3);
      }
    }
    return buf;
  }

  private noiseBuf = (kind: NoiseKind): AudioBuffer => {
    const g = this.g;
    if (!g) throw new Error('audio graph not ready');
    const cached = g.buffers[kind];
    if (cached) return cached;
    const sr = g.ctx.sampleRate;
    const len = Math.floor(sr * (kind === 'crackle' ? 9 : kind === 'brown' ? 6 : 2));
    const buf = g.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    if (kind === 'white') {
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } else if (kind === 'brown') {
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = clamp(last * 3.5, -1, 1);
      }
    } else {
      // sparse fireplace pops: Poisson-timed, exponentially decaying noise grains
      let pos = 0;
      for (;;) {
        pos += Math.floor((-Math.log(1 - Math.random()) / 9) * sr);
        if (pos >= len) break;
        const big = Math.random() < 0.08;
        const amp = big ? rnd(0.7, 1) : Math.pow(Math.random(), 2.2) * 0.8 + 0.05;
        const grain = Math.floor(sr * (big ? rnd(0.012, 0.03) : rnd(0.002, 0.012)));
        for (let k = 0; k < grain && pos + k < len; k++) {
          d[pos + k] = clamp((d[pos + k] ?? 0) + (Math.random() * 2 - 1) * amp * Math.exp((-5 * k) / grain), -1, 1);
        }
      }
    }
    g.buffers[kind] = buf;
    return buf;
  };

  /* ── voices ────────────────────────────────────────────────────────────── */

  private newVoice(g: Graph, dest: AudioNode, wet: number, level: number, pan = 0): Voice {
    const scope = new Scope(true);
    this.voices.add(scope);
    scope.onDispose = () => {
      this.voices.delete(scope);
    };
    return new Voice({ ctx: g.ctx, scope, dest, reverb: g.reverbIn, wet, level, pan, noise: this.noiseBuf });
  }

  /** Fire a one-shot effect. No-ops while locked, muted, headless or overloaded. */
  playSfx = (kind: SfxKind): void => {
    try {
      if (!isSfxKind(kind)) return;
      this.init();
      const g = this.g;
      if (!g || g.ctx.state === 'closed') return;
      const s = getSoundState();
      if (s.muted || s.volume <= 0.001) return;
      if (g.ctx.state !== 'running') {
        this.resume(); // played from a gesture → will be running next time
        return;
      }
      if (this.voices.size >= MAX_VOICES) return;
      const now = g.ctx.currentTime;
      if (kind === 'click') {
        if (now - this.lastClick < 0.03) return;
        this.lastClick = now;
      }
      const def = SFX[kind];
      const v = this.newVoice(g, g.sfxBus, def.wet, def.level);
      try {
        def.build(v, now + 0.015);
      } catch {
        v.scope.dispose();
      }
    } catch {
      /* audio must never crash the game */
    }
  };

  /* ── ambience ──────────────────────────────────────────────────────────── */

  /** Crossfade to a looping bed. Remembered and started automatically after unlock. */
  setAmbience = (kind: AmbienceKind): void => {
    try {
      if (!isAmbienceKind(kind)) return;
      this.init();
      commit({ ambience: kind }, false);
      this.applyAmbience();
    } catch {
      /* ignore */
    }
  };

  getAmbience = (): AmbienceKind => getSoundState().ambience;

  private applyAmbience(): void {
    const g = this.g;
    if (!g) return;
    const want = state.ambience;
    if ((this.scene?.kind ?? 'off') === want) return;
    if (this.scene) {
      this.retire(this.scene, FADE_OUT);
      this.scene = null;
    }
    if (want === 'off') return;

    const scope = new Scope(false);
    const gain = scope.add(g.ctx.createGain());
    const now = g.ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + FADE_IN);
    gain.connect(g.ambBus);
    const scene: Scene = { kind: want, scope, gain };
    this.scene = scene;
    try {
      if (want === 'tavern') this.buildTavern(g, scene);
      else if (want === 'world') this.buildWorld(g, scene);
      else this.buildArena(g, scene);
    } catch {
      scope.dispose();
      if (this.scene === scene) this.scene = null;
    }
  }

  private retire(scene: Scene, seconds: number): void {
    const g = this.g;
    scene.scope.stopLoops();
    if (!g) {
      scene.scope.dispose();
      return;
    }
    const p = scene.gain.gain;
    const now = g.ctx.currentTime;
    p.cancelScheduledValues(now);
    p.setValueAtTime(p.value, now);
    p.linearRampToValueAtTime(0, now + seconds);
    this.fading.add(scene);
    const id = setTimeout(() => {
      this.timers.delete(id);
      this.fading.delete(scene);
      scene.scope.dispose();
    }, seconds * 1000 + 80);
    this.timers.add(id);
  }

  /** Looping noise source with a random start offset. */
  private loopNoise(g: Graph, scope: Scope, kind: NoiseKind, rate = 1): AudioBufferSourceNode {
    const buf = this.noiseBuf(kind);
    const src = scope.src(g.ctx.createBufferSource());
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = rate;
    src.start(0, rnd(0, buf.duration));
    return src;
  }

  private lfo(g: Graph, scope: Scope, rate: number, depth: number, target: AudioParam): void {
    const o = scope.src(g.ctx.createOscillator());
    o.frequency.value = rate;
    const d = scope.add(g.ctx.createGain());
    d.gain.value = depth;
    o.connect(d);
    d.connect(target);
    o.start();
  }

  private filter(g: Graph, scope: Scope, type: BiquadFilterType, f: number, q = 0.7): BiquadFilterNode {
    const bq = scope.add(g.ctx.createBiquadFilter());
    bq.type = type;
    bq.frequency.value = f;
    bq.Q.value = q;
    return bq;
  }

  private gainNode(g: Graph, scope: Scope, value: number): GainNode {
    const n = scope.add(g.ctx.createGain());
    n.gain.value = value;
    return n;
  }

  /**
   * Look-ahead scheduler on the audio clock. `fire` is skipped (not queued) while muted,
   * and stalls naturally if the context is suspended — no event pile-ups.
   */
  private loop(g: Graph, scope: Scope, first: number, next: () => number, fire: (t: number) => void): void {
    let nextAt = g.ctx.currentTime + first;
    const tick = (): void => {
      const horizon = g.ctx.currentTime + 0.4;
      for (let guard = 0; nextAt < horizon && guard < 8; guard++) {
        if (!state.muted) {
          try {
            fire(Math.max(nextAt, g.ctx.currentTime + 0.005));
          } catch {
            /* skip a bad event, keep the loop alive */
          }
        }
        nextAt += next();
      }
    };
    scope.interval(tick, 150);
    tick();
  }

  private sceneVoice(g: Graph, scene: Scene, wet: number, level = 1, pan = 0): Voice | null {
    if (this.voices.size >= MAX_VOICES) return null;
    return this.newVoice(g, scene.gain, wet, level, pan);
  }

  /** Hearth: warm roar + crackle grains + sparse low pentatonic lute. */
  private buildTavern(g: Graph, scene: Scene): void {
    const { scope, gain } = scene;
    // fire roar
    const roarGain = this.gainNode(g, scope, 0.25);
    this.loopNoise(g, scope, 'brown').connect(this.filter(g, scope, 'lowpass', 700, 0.5)).connect(roarGain);
    roarGain.connect(gain);
    this.lfo(g, scope, 0.13, 0.08, roarGain.gain);
    this.lfo(g, scope, 0.31, 0.04, roarGain.gain);

    // crackle: two decorrelated loops of the same pop buffer
    for (const rate of [1, 0.87]) {
      const hp = this.filter(g, scope, 'highpass', 700, 0.7);
      const lp = this.filter(g, scope, 'lowpass', 7000, 0.7);
      const cg = this.gainNode(g, scope, 0.32);
      this.loopNoise(g, scope, 'crackle', rate).connect(hp).connect(lp).connect(cg).connect(gain);
    }

    // lute (A minor pentatonic, low register)
    const notes = [45, 48, 50, 52, 55, 57, 60, 64];
    let last = -1;
    this.loop(
      g,
      scope,
      0.3,
      () => rnd(2.6, 5.5),
      (t) => {
        const v = this.sceneVoice(g, scene, 0.35);
        if (!v) return;
        const r = Math.random();
        try {
          if (r < 0.25) {
            // open fifth drone
            pluck(v, mtof(45), t, 0.2);
            pluck(v, mtof(52), t + 0.04, 0.12);
            last = 45;
          } else if (r < 0.45) {
            // short rising arpeggio
            const i = Math.floor(rnd(0, 4));
            for (let k = 0; k < 3; k++) pluck(v, mtof(notes[i + k] ?? 57), t + k * 0.28, 0.15);
            last = notes[i + 2] ?? 57;
          } else {
            let m = pick(notes);
            if (m === last) m = pick(notes);
            pluck(v, mtof(m), t, 0.18);
            last = m;
          }
        } catch {
          v.scope.dispose();
        }
      },
    );
  }

  /** Alpine breeze: slowly modulated band-passed noise + distant bird phrases and chimes. */
  private buildWorld(g: Graph, scene: Scene): void {
    const { scope, gain } = scene;
    const layers: ReadonlyArray<{ f: number; q: number; base: number; fMod: [number, number]; gMod: [number, number] }> = [
      { f: 420, q: 0.9, base: 0.9, fMod: [0.06, 220], gMod: [0.045, 0.45] },
      { f: 1100, q: 2.2, base: 0.25, fMod: [0.11, 500], gMod: [0.07, 0.12] },
    ];
    for (const L of layers) {
      const bp = this.filter(g, scope, 'bandpass', L.f, L.q);
      const lg = this.gainNode(g, scope, L.base);
      this.loopNoise(g, scope, 'white', rnd(0.9, 1.1)).connect(bp).connect(lg).connect(gain);
      this.lfo(g, scope, L.fMod[0], L.fMod[1], bp.frequency);
      this.lfo(g, scope, L.gMod[0], L.gMod[1], lg.gain);
    }
    // low body
    const body = this.gainNode(g, scope, 0.35);
    this.loopNoise(g, scope, 'brown').connect(this.filter(g, scope, 'lowpass', 180, 0.5)).connect(body).connect(gain);
    this.lfo(g, scope, 0.05, 0.15, body.gain);

    // birds + chimes
    this.loop(
      g,
      scope,
      rnd(1.5, 3.5),
      () => rnd(3.5, 9),
      (t) => {
        const v = this.sceneVoice(g, scene, 0.5, 0.8, rnd(-0.8, 0.8));
        if (!v) return;
        try {
          const lp: FilterOpts = { type: 'lowpass', f: 5200, q: 0.5 };
          const n = 2 + Math.floor(Math.random() * 3);
          let f = rnd(2400, 3800);
          for (let i = 0; i < n; i++) {
            f *= rnd(0.9, 1.15);
            v.tone({
              type: 'sine',
              f,
              fEnd: f * rnd(0.85, 1.3),
              glide: 0.06,
              t: t + i * rnd(0.09, 0.14),
              dur: 0.1,
              peak: 0.05,
              atk: 0.008,
              filter: lp,
            });
          }
          if (Math.random() < 0.3) {
            bell(v, pick([1568, 1976, 2349]), t + 0.55, 0.035, 1.6);
          }
        } catch {
          v.scope.dispose();
        }
      },
    );
  }

  /** Arena: war-drum heartbeat + cavern rumble + rare distant drips. */
  private buildArena(g: Graph, scene: Scene): void {
    const { scope, gain } = scene;
    const rumbleLp = this.filter(g, scope, 'lowpass', 140, 0.6);
    const rumble = this.gainNode(g, scope, 0.9);
    this.loopNoise(g, scope, 'brown').connect(rumbleLp).connect(rumble).connect(gain);
    this.lfo(g, scope, 0.05, 50, rumbleLp.frequency);
    for (const f of [55, 55.6]) {
      const o = scope.src(g.ctx.createOscillator());
      o.type = 'sine';
      o.frequency.value = f;
      o.connect(this.gainNode(g, scope, 0.05)).connect(gain);
      o.start();
    }

    let beat = 0;
    this.loop(
      g,
      scope,
      0.2,
      () => 1.5,
      (t) => {
        const v = this.sceneVoice(g, scene, 0.3);
        if (!v) return;
        try {
          drum(v, t, 0.55, 95, 42); // lub
          drum(v, t + 0.24, 0.38, 112, 50, 0.4); // dub
          if (beat++ % 4 === 0) v.tone({ type: 'sine', f: 70, fEnd: 32, glide: 0.5, t, dur: 1.2, peak: 0.4, atk: 0.01 });
        } catch {
          v.scope.dispose();
        }
      },
    );

    this.loop(
      g,
      scope,
      rnd(3, 6),
      () => rnd(5, 12),
      (t) => {
        const v = this.sceneVoice(g, scene, 0.6, 0.8, rnd(-0.7, 0.7));
        if (!v) return;
        try {
          const f = rnd(800, 1300);
          v.tone({ type: 'sine', f, fEnd: f * 1.9, glide: 0.07, t, dur: 0.3, peak: 0.05, atk: 0.003 });
        } catch {
          v.scope.dispose();
        }
      },
    );
  }
}

/* ────────────────────────────────────────────────────────────────────────────
 * Public singleton API
 * ──────────────────────────────────────────────────────────────────────────── */

const engine = new Engine();

export const soundEngine = {
  /** Arm gesture-unlock listeners + load persisted settings (idempotent, SSR-safe). */
  init: engine.init,
  /** Create/resume the AudioContext now (must be called inside a user gesture). */
  unlockAudio: engine.unlock,
  setAmbience: engine.setAmbience,
  getAmbience: engine.getAmbience,
  playSfx: engine.playSfx,
  setMuted: engine.setMuted,
  toggleMuted: engine.toggleMuted,
  setVolume: engine.setVolume,
  getState: getSoundState,
  subscribe: subscribeSound,
  /** Release every node, listener and timer, close the context. Safe to re-init afterwards. */
  dispose: engine.dispose,
} as const;

export const initAudio = soundEngine.init;
export const unlockAudio = soundEngine.unlockAudio;
export const setAmbience = soundEngine.setAmbience;
export const getAmbience = soundEngine.getAmbience;
export const playSfx = soundEngine.playSfx;
export const setMuted = soundEngine.setMuted;
export const toggleMuted = soundEngine.toggleMuted;
export const toggleMute = soundEngine.toggleMuted;
export const setMasterVolume = soundEngine.setVolume;
export const dispose = soundEngine.dispose;
