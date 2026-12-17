/**
 * Headless tests for the procedural sound engine.
 *   node --test src/audio/soundEngine.test.ts      (Node >= 22.18; 22.6+ needs --experimental-strip-types)
 */
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { soundEngine, SFX_KINDS, AMBIENCE_KINDS, getSoundState } from './soundEngine.ts';

/* ── minimal fake Web Audio ─────────────────────────────────────────────── */

class FakeParam {
  value = 0;
  setValueAtTime() {
    return this;
  }
  linearRampToValueAtTime() {
    return this;
  }
  exponentialRampToValueAtTime() {
    return this;
  }
  setTargetAtTime() {
    return this;
  }
  setValueCurveAtTime() {
    return this;
  }
  cancelScheduledValues() {
    return this;
  }
}

class FakeNode {
  disconnected = false;
  started = false;
  onended: (() => void) | null = null;
  connect<T>(dest: T): T {
    return dest;
  }
  disconnect(): void {
    this.disconnected = true;
  }
  start(): void {
    this.started = true;
  }
  stop(): void {}
}

/** Any unknown property (frequency, gain, Q, pan, …) lazily becomes an AudioParam. */
function makeNode(): FakeNode {
  return new Proxy(new FakeNode(), {
    get(target, prop, receiver) {
      if (prop in target || typeof prop === 'symbol') return Reflect.get(target, prop, receiver);
      const p = new FakeParam();
      Reflect.set(target, prop, p);
      return p;
    },
  });
}

class FakeContext {
  static last: FakeContext | null = null;
  state = 'running';
  currentTime = 0;
  sampleRate = 8000;
  closed = false;
  onstatechange: (() => void) | null = null;
  destination = makeNode();
  nodes: FakeNode[] = [];
  constructor() {
    FakeContext.last = this;
  }
  private mk(): FakeNode {
    const n = makeNode();
    this.nodes.push(n);
    return n;
  }
  createGain = () => this.mk();
  createOscillator = () => this.mk();
  createBiquadFilter = () => this.mk();
  createBufferSource = () => this.mk();
  createDynamicsCompressor = () => this.mk();
  createConvolver = () => this.mk();
  createStereoPanner = () => this.mk();
  createBuffer(_channels: number, length: number, sampleRate: number) {
    return { length, sampleRate, duration: length / sampleRate, getChannelData: () => new Float32Array(length) };
  }
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
  close() {
    this.closed = true;
    this.state = 'closed';
    return Promise.resolve();
  }
}

function installWindow(extra: Record<string, unknown> = {}) {
  const handlers = new Map<string, Set<() => void>>();
  const store = new Map<string, string>();
  const win = {
    AudioContext: FakeContext,
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    },
    addEventListener: (type: string, fn: () => void) => {
      if (!handlers.has(type)) handlers.set(type, new Set());
      handlers.get(type)?.add(fn);
    },
    removeEventListener: (type: string, fn: () => void) => void handlers.get(type)?.delete(fn),
    ...extra,
  };
  Reflect.set(globalThis, 'window', win);
  const listenerCount = () => [...handlers.values()].reduce((n, s) => n + s.size, 0);
  const fire = (type: string) => [...(handlers.get(type) ?? [])].forEach((fn) => fn());
  return { store, listenerCount, fire };
}

afterEach(() => {
  soundEngine.dispose();
  Reflect.deleteProperty(globalThis, 'window');
  FakeContext.last = null;
});

/* ── tests ──────────────────────────────────────────────────────────────── */

test('SSR: every public call is a safe no-op when window is undefined', () => {
  assert.equal(typeof window, 'undefined');
  assert.doesNotThrow(() => {
    soundEngine.init();
    soundEngine.unlockAudio();
    soundEngine.setAmbience('tavern');
    for (const k of SFX_KINDS) soundEngine.playSfx(k);
    soundEngine.setVolume(0.2);
    soundEngine.setMuted(true);
    soundEngine.toggleMuted();
    soundEngine.dispose();
  });
  assert.equal(getSoundState().unlocked, false);
});

test('headless: window without AudioContext, throwing AudioContext and throwing localStorage', () => {
  installWindow({ AudioContext: undefined });
  assert.doesNotThrow(() => {
    soundEngine.unlockAudio();
    soundEngine.playSfx('hit');
    soundEngine.setAmbience('world');
  });
  assert.equal(getSoundState().unlocked, false);
  soundEngine.dispose();

  installWindow({
    AudioContext: class {
      constructor() {
        throw new Error('NotSupportedError');
      }
    },
  });
  assert.doesNotThrow(() => {
    soundEngine.unlockAudio();
    soundEngine.playSfx('dice');
  });
  soundEngine.dispose();

  const broken = {};
  Object.defineProperty(broken, 'localStorage', {
    get() {
      throw new Error('SecurityError');
    },
  });
  installWindow(broken);
  assert.doesNotThrow(() => {
    soundEngine.setVolume(0.4);
    soundEngine.setMuted(true);
  });
});

test('lazy unlock: no AudioContext until the first gesture, then listeners are removed', () => {
  const env = installWindow();
  soundEngine.init();
  soundEngine.setAmbience('arena'); // remembered while locked
  assert.equal(FakeContext.last, null);
  assert.ok(env.listenerCount() > 0);

  env.fire('pointerdown');
  assert.ok(FakeContext.last, 'context created on gesture');
  assert.equal(getSoundState().unlocked, true);
  assert.equal(getSoundState().ambience, 'arena');
  assert.equal(env.listenerCount(), 1, 'only the storage listener remains');
});

test('persistence: mute + volume survive dispose() via misty_realms_audio_v1', () => {
  const env = installWindow();
  soundEngine.setVolume(0.35);
  soundEngine.setMuted(true);
  assert.deepEqual(JSON.parse(env.store.get('misty_realms_audio_v1') ?? 'null'), { muted: true, volume: 0.35 });
  soundEngine.dispose();
  const s = getSoundState();
  assert.equal(s.volume, 0.35);
  assert.equal(s.muted, true);
  soundEngine.setVolume(99); // clamped
  assert.equal(getSoundState().volume, 1);
});

test('no node leaks: every one-shot SFX releases all of its nodes when it ends', () => {
  installWindow();
  soundEngine.unlockAudio();
  const ctx = FakeContext.last as FakeContext;
  const baseline = ctx.nodes.length;
  for (const k of SFX_KINDS) soundEngine.playSfx(k);
  const voiceNodes = ctx.nodes.slice(baseline);
  assert.ok(voiceNodes.length > 50, 'sfx actually built graphs');
  assert.ok(voiceNodes.some((n) => !n.disconnected), 'still connected while playing');
  voiceNodes.forEach((n) => n.started && n.onended?.()); // simulate playback end
  assert.deepEqual(
    voiceNodes.filter((n) => !n.disconnected).length,
    0,
    'all voice nodes disconnected after ended',
  );
});

test('no node leaks: ambience beds + dispose() release every node and close the context', () => {
  installWindow();
  soundEngine.unlockAudio();
  const ctx = FakeContext.last as FakeContext;
  for (const kind of AMBIENCE_KINDS) soundEngine.setAmbience(kind);
  for (const kind of ['tavern', 'world', 'arena'] as const) soundEngine.setAmbience(kind); // leaves fading scenes
  assert.ok(ctx.nodes.length > 40);
  soundEngine.dispose();
  assert.equal(ctx.closed, true);
  assert.equal(ctx.nodes.filter((n) => !n.disconnected).length, 0);
  assert.equal(getSoundState().ambience, 'off');
});
