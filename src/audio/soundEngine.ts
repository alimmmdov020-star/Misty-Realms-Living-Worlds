import { useSyncExternalStore } from 'react';

export type AmbienceKind = 'tavern' | 'world' | 'arena' | 'off';
export type SfxKind = 'door' | 'dice' | 'crit' | 'fumble' | 'hit' | 'potion' | 'victory' | 'click';
export interface SoundSettings { readonly muted: boolean; readonly volume: number }

const STORAGE_KEY = 'misty_realms_audio_v1';
const DEFAULTS: SoundSettings = { muted: false, volume: 0.7 };

/* ---------- settings store ---------- */
const clamp01 = (n: number): number => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const rand = (a: number, b: number): number => a + Math.random() * (b - a);

function hasStorage(): boolean {
  try { return typeof localStorage !== 'undefined' && localStorage !== null; } catch { return false; }
}
function loadSettings(): SoundSettings {
  if (!hasStorage()) return DEFAULTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const p = JSON.parse(raw) as Partial<SoundSettings>;
    return {
      muted: typeof p.muted === 'boolean' ? p.muted : DEFAULTS.muted,
      volume: typeof p.volume === 'number' ? clamp01(p.volume) : DEFAULTS.volume,
    };
  } catch { return DEFAULTS; }
}

let settings: SoundSettings = loadSettings();
const listeners = new Set<() => void>();

function commit(next: SoundSettings): void {
  settings = next;
  if (hasStorage()) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* quota/private mode */ } }
  applyMaster();
  listeners.forEach((l) => l());
}

export const soundSettingsStore = {
  subscribe(l: () => void): () => void { listeners.add(l); return () => { listeners.delete(l); }; },
  getSnapshot: (): SoundSettings => settings,
  getServerSnapshot: (): SoundSettings => DEFAULTS,
};

export function setMuted(muted: boolean): void { commit({ ...settings, muted }); }
export function setVolume(volume: number): void { commit({ ...settings, volume: clamp01(volume) }); }
export function toggleMute(): void { setMuted(!settings.muted); }

export function useSoundSettings(): SoundSettings & {
  setMuted: (m: boolean) => void; setVolume: (v: number) => void; toggleMute: () => void;
} {
  const s = useSyncExternalStore(soundSettingsStore.subscribe, soundSettingsStore.getSnapshot, soundSettingsStore.getServerSnapshot);
  return { ...s, setMuted, setVolume, toggleMute };
}

/* ---------- context lifecycle ---------- */
interface Bed { stop: () => void }

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let sfxBus: GainNode | null = null;
let ambBus: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let wanted: AmbienceKind = 'off';
let bed: Bed | null = null;
let listening = false;
let disposed = false;
const liveNodes = new Set<AudioNode>();
const timers = new Set<ReturnType<typeof setTimeout>>();
const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchstart'] as const;

function getCtor(): (new () => AudioContext) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: new () => AudioContext; webkitAudioContext?: new () => AudioContext };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function applyMaster(): void {
  if (!ctx || !master) return;
  try { master.gain.setTargetAtTime(settings.muted ? 0 : settings.volume, ctx.currentTime, 0.02); } catch { /* ignore */ }
}

function ensureCtx(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = getCtor();
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
    master = ctx.createGain();
    sfxBus = ctx.createGain();
    ambBus = ctx.createGain();
    ambBus.gain.value = 0.6;
    sfxBus.connect(master);
    ambBus.connect(master);
    master.connect(ctx.destination);
    applyMaster();
    return ctx;
  } catch { ctx = null; return null; }
}

function onGesture(): void {
  if (disposed) return;
  const c = ensureCtx();
  if (!c) return;
  const done = (): void => {
    removeListeners();
    if (wanted !== 'off' && !bed) startBed(wanted);
  };
  if (c.state === 'running') done();
  else { try { void c.resume().then(done, () => undefined); } catch { /* ignore */ } }
}

function addListeners(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  UNLOCK_EVENTS.forEach((e) => window.addEventListener(e, onGesture, { passive: true }));
}
function removeListeners(): void {
  if (!listening || typeof window === 'undefined') return;
  listening = false;
  UNLOCK_EVENTS.forEach((e) => window.removeEventListener(e, onGesture));
}

/** Call once at app start (safe in SSR / headless). Listens for the first user gesture. */
export function initAudio(): void {
  if (typeof window === 'undefined' || !getCtor()) return;
  disposed = false;
  addListeners();
}

function ready(): AudioContext | null {
  if (disposed || !ctx || ctx.state !== 'running') return null;
  return ctx;
}

/* ---------- node helpers (all self-cleaning) ---------- */
function track<T extends AudioNode>(n: T): T { liveNodes.add(n); return n; }
function release(...nodes: AudioNode[]): void {
  for (const n of nodes) { try { n.disconnect(); } catch { /* ignore */ } liveNodes.delete(n); }
}
function later(fn: () => void, ms: number): void {
  const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
  timers.add(t);
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  const len = c.sampleRate * 2;
  const b = c.createBuffer(1, len, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  noiseBuf = b;
  return b;
}

function noise(c: AudioContext, loop: boolean): AudioBufferSourceNode {
  const s = track(c.createBufferSource());
  s.buffer = noiseBuffer(c);
  s.loop = loop;
  return s;
}

interface ToneOpts {
  type?: OscillatorType; gain?: number; attack?: number; endFreq?: number;
  lp?: number; detune?: number; dest?: AudioNode;
}
function tone(c: AudioContext, freq: number, t0: number, dur: number, o: ToneOpts = {}): void {
  const osc = track(c.createOscillator());
  const g = track(c.createGain());
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (o.endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.endFreq), t0 + dur);
  if (o.detune) osc.detune.value = o.detune;
  const peak = o.gain ?? 0.2;
  const a = Math.min(o.attack ?? 0.005, dur * 0.4);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let tail: AudioNode = osc;
  const extra: AudioNode[] = [];
  if (o.lp) {
    const f = track(c.createBiquadFilter());
    f.type = 'lowpass'; f.frequency.value = o.lp;
    osc.connect(f); tail = f; extra.push(f);
  }
  tail.connect(g);
  g.connect(o.dest ?? sfxBus ?? master!);
  osc.onended = () => release(osc, g, ...extra);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function burst(c: AudioContext, t0: number, dur: number, o: { type?: BiquadFilterType; freq: number; q?: number; gain?: number; dest?: AudioNode }): void {
  const src = noise(c, false);
  const f = track(c.createBiquadFilter());
  const g = track(c.createGain());
  f.type = o.type ?? 'bandpass'; f.frequency.value = o.freq; f.Q.value = o.q ?? 1;
  g.gain.setValueAtTime(o.gain ?? 0.3, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(o.dest ?? sfxBus ?? master!);
  src.onended = () => release(src, f, g);
  src.start(t0, rand(0, 1.5), dur + 0.02);
}

/* ---------- SFX ---------- */
const SFX: Record<SfxKind, (c: AudioContext, t: number) => void> = {
  door(c, t) {
    const o = track(c.createOscillator());
    const f = track(c.createBiquadFilter());
    const g = track(c.createGain());
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(90, t);
    o.frequency.linearRampToValueAtTime(190, t + 0.5);
    o.frequency.linearRampToValueAtTime(120, t + 0.9);
    f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.15);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.95);
    o.connect(f); f.connect(g); g.connect(sfxBus!);
    o.onended = () => release(o, f, g);
    o.start(t); o.stop(t + 1);
    tone(c, 110, t + 1.0, 0.25, { type: 'sine', endFreq: 45, gain: 0.5 });
    burst(c, t + 1.0, 0.12, { type: 'lowpass', freq: 500, gain: 0.45 });
    burst(c, t + 1.03, 0.04, { type: 'highpass', freq: 2500, gain: 0.25 });
  },
  dice(c, t) {
    let at = t;
    const n = 4 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const amp = 0.45 * Math.pow(0.6, i);
      burst(c, at, 0.035, { freq: rand(1800, 3200), q: 4, gain: amp });
      tone(c, rand(500, 800), at, 0.05, { type: 'triangle', gain: amp * 0.5 });
      at += 0.05 + i * 0.045 + rand(0, 0.02);
    }
  },
  crit(c, t) {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => {
      tone(c, f, t + i * 0.06, 1.6, { type: 'sine', gain: 0.12, attack: 0.01 });
      tone(c, f * 2.01, t + i * 0.06, 1.0, { type: 'sine', gain: 0.04 });
    });
  },
  fumble(c, t) {
    [220, 196, 164.8, 110].forEach((f, i) => {
      tone(c, f, t + i * 0.16, 0.22, { type: 'sawtooth', gain: 0.18, lp: 700, endFreq: f * 0.92 });
    });
    tone(c, 600, t + 0.7, 0.12, { type: 'square', gain: 0.25, endFreq: 380, lp: 1200 });
  },
  hit(c, t) {
    burst(c, t, 0.12, { freq: 3000, q: 0.8, gain: 0.45 });
    tone(c, 160, t, 0.18, { type: 'sine', endFreq: 45, gain: 0.55 });
    tone(c, 1400, t, 0.35, { type: 'square', gain: 0.07, endFreq: 700, lp: 3000 });
    tone(c, 2100, t + 0.01, 0.4, { type: 'sine', gain: 0.05, detune: 12 });
  },
  potion(c, t) {
    for (let i = 0; i < 7; i++) {
      const f = 600 * Math.pow(1.18, i) * rand(0.97, 1.03);
      tone(c, f, t + i * 0.07, 0.18, { type: 'sine', gain: 0.1, endFreq: f * 1.35 });
    }
    tone(c, 2800, t + 0.5, 0.5, { type: 'sine', gain: 0.05 });
  },
  victory(c, t) {
    [261.63, 329.63, 392, 523.25].forEach((f, i) => {
      const last = i === 3;
      const d = last ? 1.5 : 0.3;
      const s = t + i * 0.3;
      tone(c, f, s, d, { type: 'sawtooth', gain: 0.13, attack: 0.03, lp: 1800 });
      tone(c, f * 2, s, d, { type: 'triangle', gain: 0.06, attack: 0.02 });
      tone(c, f * 0.5, s, d, { type: 'triangle', gain: 0.1 });
    });
    [523.25, 659.25, 784, 1046.5].forEach((f, i) => tone(c, f, t + 0.9 + i * 0.05, 1.4, { type: 'sine', gain: 0.05 }));
  },
  click(c, t) {
    burst(c, t, 0.03, { freq: 1800, q: 1.5, gain: 0.25 });
    tone(c, 420, t, 0.04, { type: 'triangle', gain: 0.12, endFreq: 300 });
  },
};

export function playSfx(kind: SfxKind): void {
  try {
    const c = ready();
    if (!c || !sfxBus || settings.muted) return;
    SFX[kind]?.(c, c.currentTime + 0.005);
  } catch { /* never throw from audio */ }
}

/* ---------- ambience ---------- */
function stopBed(): void {
  const b = bed; bed = null;
  if (b) { try { b.stop(); } catch { /* ignore */ } }
  timers.forEach((t) => clearTimeout(t));
  timers.clear();
}

function loopTimer(fn: () => void, min: number, max: number, alive: { v: boolean }): void {
  const step = (): void => { if (!alive.v) return; fn(); later(step, rand(min, max)); };
  later(step, rand(min, max));
}

function startBed(kind: Exclude<AmbienceKind, 'off'>): void {
  const c = ready();
  if (!c || !ambBus) return;
  const alive = { v: true };
  const nodes: AudioNode[] = [];
  const sources: Array<AudioScheduledSourceNode> = [];
  const out = track(c.createGain());
  out.gain.setValueAtTime(0.0001, c.currentTime);
  out.gain.linearRampToValueAtTime(1, c.currentTime + 1.5);
  out.connect(ambBus);
  nodes.push(out);
  const add = <T extends AudioNode>(n: T): T => { nodes.push(track(n)); return n; };
  const loopNoise = (): AudioBufferSourceNode => { const s = noise(c, true); sources.push(s); return s; };
  const osc = (): OscillatorNode => { const o = track(c.createOscillator()); sources.push(o); return o; };

  if (kind === 'tavern') {
    const n = loopNoise();
    const lp = add(c.createBiquadFilter()); lp.type = 'lowpass'; lp.frequency.value = 280;
    const g = add(c.createGain()); g.gain.value = 0.12;
    n.connect(lp); lp.connect(g); g.connect(out);
    loopTimer(() => burst(c, c.currentTime, rand(0.01, 0.05), { type: 'highpass', freq: rand(1500, 4500), gain: rand(0.02, 0.1), dest: out }), 60, 350, alive);
    const scale = [110, 130.81, 146.83, 164.81, 196, 220, 261.63];
    loopTimer(() => {
      const f = scale[Math.floor(Math.random() * scale.length)] ?? 110;
      tone(c, f, c.currentTime, 2.4, { type: 'triangle', gain: 0.09, lp: 900, attack: 0.01, dest: out });
      if (Math.random() < 0.4) tone(c, f * 1.5, c.currentTime + 0.2, 1.8, { type: 'sine', gain: 0.04, dest: out });
    }, 2500, 5500, alive);
  } else if (kind === 'world') {
    const n = loopNoise();
    const bp = add(c.createBiquadFilter()); bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 0.8;
    const g = add(c.createGain()); g.gain.value = 0.28;
    const lfo = osc(); lfo.frequency.value = 0.07;
    const lg = add(c.createGain()); lg.gain.value = 300;
    lfo.connect(lg); lg.connect(bp.frequency);
    n.connect(bp); bp.connect(g); g.connect(out);
    loopTimer(() => {
      const base = rand(1800, 3200);
      const cnt = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < cnt; i++) {
        tone(c, base * rand(0.9, 1.15), c.currentTime + i * 0.13, 0.12, { type: 'sine', gain: 0.025, endFreq: base * rand(1.1, 1.4), dest: out });
      }
    }, 3500, 8000, alive);
  } else {
    const n = loopNoise();
    const lp = add(c.createBiquadFilter()); lp.type = 'lowpass'; lp.frequency.value = 120;
    const g = add(c.createGain()); g.gain.value = 0.35;
    n.connect(lp); lp.connect(g); g.connect(out);
    const drone = osc(); drone.type = 'sawtooth'; drone.frequency.value = 41;
    const dl = add(c.createBiquadFilter()); dl.type = 'lowpass'; dl.frequency.value = 90;
    const dg = add(c.createGain()); dg.gain.value = 0.08;
    drone.connect(dl); dl.connect(dg); dg.connect(out);
    const beat = (): void => {
      const t = c.currentTime;
      tone(c, 75, t, 0.25, { type: 'sine', endFreq: 38, gain: 0.5, dest: out });
      tone(c, 65, t + 0.22, 0.28, { type: 'sine', endFreq: 34, gain: 0.35, dest: out });
    };
    beat();
    loopTimer(beat, 1150, 1150, alive);
  }

  sources.forEach((s) => s.start());
  bed = {
    stop: () => {
      alive.v = false;
      const t = c.currentTime;
      try { out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0.0001, t + 0.4); } catch { /* ignore */ }
      sources.forEach((s) => { try { s.stop(t + 0.45); } catch { /* ignore */ } });
      setTimeout(() => release(...nodes, ...sources), 600);
    },
  };
}

export function setAmbience(kind: AmbienceKind): void {
  try {
    if (kind === wanted && (kind === 'off' || bed !== null)) return;
    wanted = kind;
    stopBed();
    if (kind === 'off') return;
    if (typeof window === 'undefined' || !getCtor()) return;
    disposed = false;
    if (ready()) startBed(kind);
    else { addListeners(); }
  } catch { /* never throw */ }
}

export function getAmbience(): AmbienceKind { return wanted; }

/** Stops everything, removes listeners, closes the AudioContext. Safe to call repeatedly. */
export function dispose(): void {
  disposed = true;
  wanted = 'off';
  stopBed();
  removeListeners();
  liveNodes.forEach((n) => { try { n.disconnect(); } catch { /* ignore */ } });
  liveNodes.clear();
  try { master?.disconnect(); sfxBus?.disconnect(); ambBus?.disconnect(); } catch { /* ignore */ }
  const c = ctx;
  ctx = null; master = null; sfxBus = null; ambBus = null; noiseBuf = null; bed = null;
  if (c && c.state !== 'closed') { try { void c.close().catch(() => undefined); } catch { /* ignore */ } }
}

export const soundEngine = { initAudio, setAmbience, getAmbience, playSfx, setMuted, setVolume, toggleMute, dispose };
export default soundEngine;
