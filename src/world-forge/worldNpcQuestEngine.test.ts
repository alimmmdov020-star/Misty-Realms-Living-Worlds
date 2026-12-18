import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  acceptNpcQuest,
  applyDmGoldAdjustment,
  completeNpcQuest,
  computeBuildingFrontPosition,
  computeEffectiveQuest,
  createDmBuildingNpc,
  DEFAULT_DM_ECONOMY,
  generatePoiBuildingNpcs,
  generateStarterVillageNpcs,
  INITIAL_PLAYER_PROGRESS,
  isPointNearTarget,
  markQuestObjectiveReached,
  REWARD_ITEM_CATALOG,
} from './worldNpcQuestEngine';

const flatHeight = (x: number, z: number) => 8 + Math.sin(x * 0.05) * 0.5 + Math.cos(z * 0.05) * 0.5;

describe('worldNpcQuestEngine — deterministic building-front NPCs, quests & DM economy', () => {
  it('places NPC strictly in front of building facing vector (rotY)', () => {
    const rotY = Math.PI / 2; // facing +X
    const pos = computeBuildingFrontPosition(10, 20, rotY, 5, flatHeight);
    assert.ok(Math.abs(pos.x - 15) < 1e-6);
    assert.ok(Math.abs(pos.z - 20) < 1e-6);
    assert.equal(pos.y, flatHeight(pos.x, pos.z));
  });

  it('generates identical Starter Village NPCs & quests for the same seed (case-insensitive)', () => {
    const a = generateStarterVillageNpcs('MIST-VALE-42', flatHeight);
    const b = generateStarterVillageNpcs('  mist-vale-42 ', flatHeight);
    assert.equal(a.length, 4);
    assert.deepEqual(a, b);
    for (const npc of a) {
      assert.ok(npc.avatarUrl.startsWith('./models/kits/kaykit-adventurers/'));
      assert.ok(npc.quest.baseGoldReward >= 25);
    }
  });

  it('varies NPC names and frontier targets across different seeds', () => {
    const a = generateStarterVillageNpcs('MIST-VALE-42', flatHeight);
    const b = generateStarterVillageNpcs('ASHEN-CROWN-99', flatHeight);
    const namesA = a.map((n) => n.name).join('|');
    const namesB = b.map((n) => n.name).join('|');
    assert.notEqual(namesA, namesB);
  });

  it('generates streamed POI building-front NPCs and DM-placed building NPCs', () => {
    const poiNpcs = generatePoiBuildingNpcs(
      'MIST-VALE-42',
      1,
      -2,
      'Ashford Hamlet',
      [
        { id: 'b1', role: 'forge', x: 140, z: -240, rotY: 0.4 },
        { id: 'b2', role: 'inn', x: 152, z: -232, rotY: -1.1 },
      ],
      flatHeight
    );
    assert.equal(poiNpcs.length, 2);
    assert.equal(poiNpcs[0].chunkKey, '1,-2');

    const dmNpc = createDmBuildingNpc('MIST-VALE-42', 'dm-1', 'tower', 30, -40, 1.2, flatHeight);
    assert.equal(dmNpc.isDmSpawned, true);
    assert.equal(dmNpc.buildingRole, 'tower');
  });

  it('applies DM gold multiplier (0.5x–3.0x), global bonus, and per-NPC custom overrides', () => {
    const [npc] = generateStarterVillageNpcs('MIST-VALE-42', flatHeight);
    const base = npc.quest.baseGoldReward;

    const doubled = computeEffectiveQuest(npc.quest, {
      ...DEFAULT_DM_ECONOMY,
      goldMultiplier: 2.0,
    });
    assert.equal(doubled.goldReward, base * 2);
    assert.equal(doubled.isDmCustomized, true);

    const overridden = computeEffectiveQuest(npc.quest, {
      ...DEFAULT_DM_ECONOMY,
      goldMultiplier: 2.5,
      overrides: {
        [npc.id]: {
          customTitle: 'Kral Xəzinəsi',
          customGold: 500,
          customItemId: REWARD_ITEM_CATALOG[5].id,
        },
      },
    });
    assert.equal(overridden.titleAz, 'Kral Xəzinəsi');
    assert.equal(overridden.goldReward, 500);
    assert.equal(overridden.itemReward.id, 'sunstone-signet');
  });

  it('tracks accept -> reach target -> complete quest -> prevents double-claim -> DM gold delta', () => {
    const [npc] = generateStarterVillageNpcs('MIST-VALE-42', flatHeight);
    const econ = { ...DEFAULT_DM_ECONOMY, goldMultiplier: 1.5 };

    let st = acceptNpcQuest(INITIAL_PLAYER_PROGRESS, npc.id);
    assert.deepEqual(st.activeQuestNpcIds, [npc.id]);

    assert.equal(isPointNearTarget(npc.quest.targetX, npc.quest.targetZ, npc.quest.targetX, npc.quest.targetZ, 12), true);
    st = markQuestObjectiveReached(st, npc.id);
    assert.deepEqual(st.readyToTurnInNpcIds, [npc.id]);

    const { nextState, awardedGold, awardedItem } = completeNpcQuest(st, npc, econ);
    assert.equal(awardedGold, Math.round(npc.quest.baseGoldReward * 1.5));
    assert.ok(awardedItem !== null);
    assert.equal(nextState.gold, INITIAL_PLAYER_PROGRESS.gold + awardedGold);
    assert.equal(nextState.inventory.length, 1);
    assert.deepEqual(nextState.activeQuestNpcIds, []);
    assert.deepEqual(nextState.completedQuestNpcIds, [npc.id]);

    // Second completion attempt must award 0 (idempotent)
    const repeat = completeNpcQuest(nextState, npc, econ);
    assert.equal(repeat.awardedGold, 0);
    assert.equal(repeat.nextState.gold, nextState.gold);

    // DM gold adjustment clamps cleanly at >= 0
    const richer = applyDmGoldAdjustment(nextState, 250);
    assert.equal(richer.gold, nextState.gold + 250);
    const clamped = applyDmGoldAdjustment(richer, -99999);
    assert.equal(clamped.gold, 0);
  });
});
