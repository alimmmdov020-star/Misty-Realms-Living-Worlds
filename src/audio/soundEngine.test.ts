import { test } from 'node:test';
import assert from 'node:assert/strict';
import { soundEngine, soundSettingsStore } from './soundEngine.ts';

test('headless: no window / AudioContext never throws', () => {
  assert.equal(typeof (globalThis as { window?: unknown }).window, 'undefined');
  assert.doesNotThrow(() => soundEngine.initAudio());
  assert.doesNotThrow(() => soundEngine.setAmbience('tavern'));
  assert.doesNotThrow(() => soundEngine.setAmbience('world'));
  assert.doesNotThrow(() => soundEngine.setAmbience('arena'));
  for (const k of ['door', 'dice', 'crit', 'fumble', 'hit', 'potion', 'victory', 'click'] as const) {
    assert.doesNotThrow(() => soundEngine.playSfx(k));
  }
  assert.doesNotThrow(() => soundEngine.setAmbience('off'));
});

test('settings work without localStorage and clamp volume', () => {
  soundEngine.setVolume(5);
  assert.equal(soundEngine.setVolume.length, 1);
  assert.equal(soundSettingsStore.getSnapshot().volume, 1);
  soundEngine.setMuted(true);
  assert.equal(soundSettingsStore.getSnapshot().muted, true);
});

test('dispose is idempotent', () => {
  assert.doesNotThrow(() => { soundEngine.dispose(); soundEngine.dispose(); });
});
