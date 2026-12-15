import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyThemePresetToBlocks,
  buildAdventurersEmporiumPrefab,
  buildBlacksmithForgePrefab,
  buildGrandLobbyTavernPrefab,
  buildModularKitShowcasePrefab,
  buildRunesmithAtelierPrefab,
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
  assert.ok(MODULAR_BLOCK_CATALOG.length >= 20);
});

test('Grand Lobby Tavern prefab enforces wall-side staircase, flat center back wall, 5 upper rooms, and source-tagged GLB props', () => {
  const tavern = buildGrandLobbyTavernPrefab();
  assert.equal(tavern.id, 'grand-lobby-tavern-2f');

  // Grand right-wall straight staircase present on gx=+3, gz=0
  const grandStairs = tavern.blocks.filter((b) => b.blockType === 'mod_stair_wall_grand');
  assert.equal(grandStairs.length, 1);
  assert.deepEqual(grandStairs[0].gridPos, [3, 0, 0]);

  // Flat solid center back wall between WC (gx=-2) and Kitchen (gx=+1)
  const centerBackSolid = tavern.blocks.filter(
    (b) =>
      b.blockType === 'mod_wall_solid' &&
      b.gridPos[1] === 0 &&
      b.gridPos[2] === -3 &&
      (b.gridPos[0] === -1 || b.gridPos[0] === 0)
  );
  assert.equal(centerBackSolid.length, 2);

  // 5 framed upper-floor bedroom doors (3 back + 2 right)
  const upperDoors = tavern.blocks.filter(
    (b) => b.blockType === 'mod_wall_door_single' && b.gridPos[1] === 1
  );
  assert.equal(upperDoors.length, 5);

  // Continuous roof elevation offsets climbing toward ridge at gx = 0
  const ridgeBlocks = tavern.blocks.filter((b) => b.blockType === 'mod_roof_ridge_peak');
  assert.equal(ridgeBlocks.length, 7);
  assert.equal(getBlockWorldPosition(ridgeBlocks[0])[1], 7.6 + 2.7);

  // Furnished with all private Meshy GLB props tagged with license source
  assert.ok((tavern.placedGlbs?.length ?? 0) >= 18);
  assert.ok(tavern.placedGlbs?.every((p) => p.source === 'own_private'));
});

test('Blacksmith Forge, Runesmith Atelier, and Adventurer Emporium share core modular kit + unique hero assets', () => {
  const smithy = buildBlacksmithForgePrefab();
  assert.equal(smithy.id, 'blacksmith-forge-grand');
  assert.ok(smithy.blocks.some((b) => b.blockType === 'mod_forge_furnace'));
  assert.ok(smithy.blocks.some((b) => b.blockType === 'mod_blacksmith_anvil_station'));
  assert.ok(smithy.blocks.some((b) => b.blockType === 'mod_tool_rack_ingots'));
  assert.ok(smithy.blocks.some((b) => b.blockType === 'mod_roof_dormer'));

  const runesmith = buildRunesmithAtelierPrefab();
  assert.equal(runesmith.id, 'runesmith-atelier-grand');
  assert.ok(runesmith.blocks.some((b) => b.blockType === 'mod_runic_forge_altar'));
  assert.ok(runesmith.blocks.some((b) => b.blockType === 'mod_runestone_pedestal'));
  assert.ok(runesmith.blocks.some((b) => b.blockType === 'mod_rune_workbench'));

  const emporium = buildAdventurersEmporiumPrefab();
  assert.equal(emporium.id, 'adventurers-emporium-grand');
  assert.ok(emporium.blocks.some((b) => b.blockType === 'mod_market_porch_awning'));
  assert.ok(emporium.blocks.some((b) => b.blockType === 'mod_armor_weapon_rack'));
  assert.ok(emporium.blocks.some((b) => b.blockType === 'mod_emporium_curio_counter'));
});
