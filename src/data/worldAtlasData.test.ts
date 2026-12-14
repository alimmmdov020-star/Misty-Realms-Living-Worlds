import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATLAS_CATEGORIES,
  DEFAULT_ATLAS_ROUTES,
  DEFAULT_WORLD_ATLAS_LOCATIONS,
  filterAtlasLocations,
  gridCoordToPct,
  pctToGridCoord,
} from './worldAtlasData';

test('World Atlas ships 20 unique original locations across all 13 categories', () => {
  assert.equal(DEFAULT_WORLD_ATLAS_LOCATIONS.length, 20);
  assert.equal(ATLAS_CATEGORIES.length, 13);

  const ids = new Set(DEFAULT_WORLD_ATLAS_LOCATIONS.map((l) => l.id));
  assert.equal(ids.size, 20);

  const coveredCategories = new Set(DEFAULT_WORLD_ATLAS_LOCATIONS.map((l) => l.category));
  assert.equal(coveredCategories.size, 13);

  for (const loc of DEFAULT_WORLD_ATLAS_LOCATIONS) {
    assert.ok(loc.xPct >= 0 && loc.xPct <= 100, `xPct out of bounds for ${loc.id}`);
    assert.ok(loc.yPct >= 0 && loc.yPct <= 100, `yPct out of bounds for ${loc.id}`);
    assert.match(loc.gridCoord, /^[A-T](1[0-9]|20|[1-9])$/);
    assert.ok(loc.danger >= 1 && loc.danger <= 4);
    assert.ok(loc.name.en.length > 0 && loc.name.az.length > 0);
    assert.ok(loc.lore.en.length > 20 && loc.lore.az.length > 20);
    assert.ok(loc.questHook.en.length > 20 && loc.questHook.az.length > 20);
  }
});

test('World Atlas lore contains zero third-party D&D or Eldoria trademarks', () => {
  const serialized = JSON.stringify(DEFAULT_WORLD_ATLAS_LOCATIONS).toLowerCase();
  assert.ok(!serialized.includes('d&d'));
  assert.ok(!serialized.includes('dungeons & dragons'));
  assert.ok(!serialized.includes('eldoria'));
});

test('Grid coordinate conversions map cleanly between 20x20 grid and map percentages', () => {
  assert.equal(pctToGridCoord(2.5, 2.5), 'A1');
  assert.equal(pctToGridCoord(97.5, 97.5), 'T20');
  assert.equal(pctToGridCoord(49, 42), 'I10');

  const back = gridCoordToPct('I10');
  assert.ok(back);
  assert.equal(Math.round(back.xPct * 10) / 10, 47.5);
  assert.equal(Math.round(back.yPct * 10) / 10, 42.5);
  assert.equal(gridCoordToPct('Z99'), null);
});

test('All trade/travel routes reference valid location IDs', () => {
  const ids = new Set(DEFAULT_WORLD_ATLAS_LOCATIONS.map((l) => l.id));
  for (const r of DEFAULT_ATLAS_ROUTES) {
    assert.ok(ids.has(r.fromId), `Missing route fromId ${r.fromId}`);
    assert.ok(ids.has(r.toId), `Missing route toId ${r.toId}`);
  }
});

test('Search & category filters find locations in both EN and AZ', () => {
  const byCat = filterAtlasLocations(DEFAULT_WORLD_ATLAS_LOCATIONS, '', 'volcano');
  assert.equal(byCat.length, 1);
  assert.equal(byCat[0].id, 'loc-cinderpeak');

  const byAz = filterAtlasLocations(DEFAULT_WORLD_ATLAS_LOCATIONS, 'bayquş', null);
  assert.ok(byAz.some((l) => l.id === 'loc-ironford'));

  const byCoord = filterAtlasLocations(DEFAULT_WORLD_ATLAS_LOCATIONS, 'I10', null);
  assert.ok(byCoord.some((l) => l.id === 'loc-silvermere'));
});
