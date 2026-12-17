import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_TABLE_SETTINGS,
  generateRandomWorldSeed,
  sanitizeTableSettings,
  TABLE_II_ARENAS,
  TABLE_II_HEROES,
  TABLE_II_OPPONENTS,
  TABLE_III_ARCHETYPES,
} from './useTableSettingsStore';
import {
  CATALOG_KEY_THUMBNAILS,
  MODULAR_BLOCK_THUMBNAILS,
  resolveAssetThumbnail,
  resolveModularBlockThumbnail,
} from '../data/assetThumbnails';

test('sanitizeTableSettings clamps out-of-range values and falls back cleanly on invalid IDs', () => {
  const cleaned = sanitizeTableSettings({
    table1: {
      playStyle: 'cardless-sheet',
      sessionRole: 'player',
      dieSides: 999 as 20,
      hpEnabled: false,
      playerCount: 42,
      tone: 'dark-mystery',
    },
    table2: {
      heroId: 'unknown' as 'knight',
      opponentId: 'shadow-spider',
      arenaId: 'forest-bridge',
      combatRule: 'free-dm-skirmish',
      difficulty: 'deadly',
      showTacticalGrid: false,
    },
    table3: {
      worldSeed: '  ember-ridge-7  ',
      archetype: 'coastal-peninsula',
      worldSizeMeters: 99999 as 4000,
      settlementCount: 0,
      lightingPreset: 'misty-dawn',
    },
  });

  assert.equal(cleaned.table1.playStyle, 'cardless-sheet');
  assert.equal(cleaned.table1.dieSides, DEFAULT_TABLE_SETTINGS.table1.dieSides);
  assert.equal(cleaned.table1.playerCount, 6);
  assert.equal(cleaned.table2.heroId, 'knight');
  assert.equal(cleaned.table2.opponentId, 'shadow-spider');
  assert.equal(cleaned.table2.arenaId, 'forest-bridge');
  assert.equal(cleaned.table3.worldSeed, 'EMBER-RIDGE-7');
  assert.equal(cleaned.table3.worldSizeMeters, DEFAULT_TABLE_SETTINGS.table3.worldSizeMeters);
  assert.equal(cleaned.table3.settlementCount, 1);
});

test('Table II ships 3 hero miniatures, 4 rigged opponents, and 4 compact arenas with valid preview images', () => {
  assert.equal(TABLE_II_HEROES.length, 3);
  assert.equal(TABLE_II_OPPONENTS.length, 4);
  assert.equal(TABLE_II_ARENAS.length, 4);
  assert.equal(TABLE_III_ARCHETYPES.length, 4);

  for (const arena of TABLE_II_ARENAS) {
    assert.ok(arena.previewImg.startsWith('./concept-3d/'));
    const diskPath = path.join(process.cwd(), 'public', arena.previewImg.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing arena preview image: ${diskPath}`);
  }
});

test('All mapped catalog & modular block thumbnails point to real files on disk in public/concept-3d', () => {
  for (const [key, imgUrl] of Object.entries(CATALOG_KEY_THUMBNAILS)) {
    const diskPath = path.join(process.cwd(), 'public', imgUrl.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing catalog thumbnail for ${key}: ${diskPath}`);
    assert.equal(resolveAssetThumbnail(key), imgUrl);
  }

  for (const [blockType, imgUrl] of Object.entries(MODULAR_BLOCK_THUMBNAILS)) {
    assert.ok(imgUrl);
    const diskPath = path.join(process.cwd(), 'public', imgUrl.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing modular block thumbnail for ${blockType}: ${diskPath}`);
    assert.equal(resolveModularBlockThumbnail(blockType as keyof typeof MODULAR_BLOCK_THUMBNAILS), imgUrl);
  }
});

test('generateRandomWorldSeed returns formatted uppercase seeds deterministically when given a fixed RNG', () => {
  const seed = generateRandomWorldSeed(() => 0.25);
  assert.match(seed, /^[A-Z]+-[A-Z]+-\d{2}$/);
  assert.equal(seed, generateRandomWorldSeed(() => 0.25));
});
