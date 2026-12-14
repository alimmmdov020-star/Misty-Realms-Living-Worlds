import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyThemePresetToBlocks,
  buildModularKitShowcasePrefab,
  buildStoneKeepPrefab,
  buildTavernCottagePrefab,
  cycleInsertState,
  cycleWallDamageState,
  getBlockWorldPosition,
  getFloorBaseY,
  isBlockPassableOrVaultable,
  MODULAR_BLOCK_CATALOG,
  paintBlockFace,
  parseBuildingBlueprintJson,
} from './modularBuilding';

test('floor elevations align strictly with tavernShellSpec.ts (1F=4.0m, 2F=3.6m)', () => {
  assert.equal(getFloorBaseY(0), 0);
  assert.equal(getFloorBaseY(1), 4.0);
  assert.equal(getFloorBaseY(2), 7.6);
});

test('window blocks become vaultable when open or broken and solid when closed', () => {
  const prefab = buildTavernCottagePrefab();
  const win = prefab.blocks.find((b) => b.blockType === 'mod_wall_window' && b.insert?.state === 'closed');
  assert.ok(win, 'Expected a closed window in cottage prefab');
  assert.equal(isBlockPassableOrVaultable(win), false);

  const opened = cycleInsertState(win);
  assert.equal(opened.insert?.state, 'open');
  assert.equal(isBlockPassableOrVaultable(opened), true);

  const broken = cycleInsertState(opened);
  assert.equal(broken.insert?.state, 'broken');
  assert.equal(isBlockPassableOrVaultable(broken), true);

  const closedAgain = cycleInsertState(broken);
  assert.equal(closedAgain.insert?.state, 'closed');
  assert.equal(isBlockPassableOrVaultable(closedAgain), false);
});

test('solid walls cycle intact -> cracked -> rubble and become passable as rubble', () => {
  const prefab = buildModularKitShowcasePrefab();
  const wall = prefab.blocks.find((b) => b.blockType === 'mod_wall_solid');
  assert.ok(wall);
  assert.equal(isBlockPassableOrVaultable(wall), false);

  const cracked = cycleWallDamageState(wall);
  assert.equal(cracked.damageState, 'cracked');
  assert.equal(isBlockPassableOrVaultable(cracked), false);

  const rubble = cycleWallDamageState(cracked);
  assert.equal(rubble.damageState, 'rubble');
  assert.equal(isBlockPassableOrVaultable(rubble), true);
});

test('per-face painting preserves inner/outer/top/bottom independence', () => {
  const prefab = buildTavernCottagePrefab();
  const dualSlab = prefab.blocks.find((b) => b.blockType === 'mod_floor_ceiling_dual');
  assert.ok(dualSlab);
  const repaintedTop = paintBlockFace(dualSlab, 'top', 'stone_ashlar_castle');
  assert.equal(repaintedTop.faceTextures.top, 'stone_ashlar_castle');
  assert.equal(repaintedTop.faceTextures.bottom, 'wood_ceiling_beams');

  const wall = prefab.blocks.find((b) => b.blockType === 'mod_wall_solid')!;
  const paintedOuter = paintBlockFace(wall, 'outer', 'brick_warm_tavern');
  assert.equal(paintedOuter.faceTextures.outer, 'brick_warm_tavern');
  assert.equal(paintedOuter.faceTextures.inner, 'plaster_cream_warm');
});

test('theme presets switch every block texture cleanly without moving world coordinates', () => {
  const cottage = buildTavernCottagePrefab('stylized_warm_tavern');
  const beforePos = cottage.blocks.map(getBlockWorldPosition);
  const nordicBlocks = applyThemePresetToBlocks(cottage.blocks, 'nordic_snow_cabin');
  const afterPos = nordicBlocks.map(getBlockWorldPosition);
  assert.deepEqual(afterPos, beforePos);
  assert.equal(nordicBlocks.find((b) => b.blockType === 'mod_wall_solid')?.faceTextures.outer, 'wood_pine_cabin_logs');
});

test('blueprint JSON parser flags unknown AI assets for Meshy recommendation instead of silently failing', () => {
  const keep = buildStoneKeepPrefab();
  const raw = JSON.stringify({
    ...keep,
    blocks: [
      ...keep.blocks,
      { id: 'ai_1', blockType: 'dragon_obsidian_gate', gridPos: [0, 0, 3], rotationY: 0, faceTextures: {} },
    ],
  });
  const res = parseBuildingBlueprintJson(raw);
  assert.equal(res.ok, true);
  assert.deepEqual(res.missingAssets, ['dragon_obsidian_gate']);
  assert.equal(res.blueprint?.blocks.length, keep.blocks.length);
  assert.ok(MODULAR_BLOCK_CATALOG.length >= 15);
});
