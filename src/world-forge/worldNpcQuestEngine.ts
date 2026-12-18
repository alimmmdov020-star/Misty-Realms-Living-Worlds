/**
 * Deterministic Seed NPC, Auto-Quest, Reward & DM Economy Engine (Pure Logic).
 *
 * Zero Three.js or React dependencies so it can be unit-tested cleanly in Node (`node:test`).
 *
 * Responsibilities:
 *  1. Compute exact building-front NPC spawn coordinates along each building's facing vector (`rotY`).
 *  2. Deterministically assign NPC names, roles, rigged `.glb` avatars, dialogues, and quests from `seed`.
 *  3. Generate Starter Village (Chunk 0,0) NPCs + streamed POI building-front NPCs + DM-placed building NPCs.
 *  4. Compute DM-scaled gold & item rewards (global gold multiplier 0.5x–3.0x + per-NPC live overrides).
 *  5. Manage pure immutable player quest log, gold wallet, inventory items, and DM gold adjustments.
 */
import { normalizeSeed, streamFor } from './rng';

export type NpcBuildingRole = 'tavern' | 'inn' | 'forge' | 'market' | 'tower' | 'keep' | 'home' | 'camp';

export type QuestKind = 'delivery' | 'scout' | 'relic' | 'escort';

export interface RewardItemSpec {
  id: string;
  nameAz: string;
  nameEn: string;
  emoji: string;
  rarity: 'common' | 'rare' | 'epic';
}

export interface WorldQuestSpec {
  id: string;
  npcId: string;
  kind: QuestKind;
  titleAz: string;
  titleEn: string;
  descAz: string;
  descEn: string;
  targetLabelAz: string;
  targetLabelEn: string;
  targetX: number;
  targetY: number;
  targetZ: number;
  arrivalRadius: number;
  baseGoldReward: number;
  xpReward: number;
  itemReward: RewardItemSpec;
}

export interface WorldNpcSpec {
  id: string;
  chunkKey: string;
  buildingRole: NpcBuildingRole;
  name: string;
  roleAz: string;
  roleEn: string;
  greetingAz: string;
  greetingEn: string;
  avatarUrl: string;
  heightMeters: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  quest: WorldQuestSpec;
  isDmSpawned?: boolean;
}

export interface DmQuestOverride {
  customTitle?: string;
  customGold?: number;
  customItemId?: string;
}

export interface DmEconomyState {
  /** Scales all non-overridden quest gold payouts (0.5x .. 3.0x). */
  goldMultiplier: number;
  /** Flat bonus gold added before scaling. */
  globalBonusGold: number;
  /** Whether DM live control mode is enabled. */
  dmModeEnabled: boolean;
  /** Per-NPC quest overrides set by the DM. */
  overrides: Record<string, DmQuestOverride>;
}

export interface EffectiveQuestView {
  titleAz: string;
  titleEn: string;
  goldReward: number;
  xpReward: number;
  itemReward: RewardItemSpec;
  isDmCustomized: boolean;
}

export interface PlayerQuestProgressState {
  gold: number;
  xp: number;
  activeQuestNpcIds: string[];
  readyToTurnInNpcIds: string[];
  completedQuestNpcIds: string[];
  inventory: RewardItemSpec[];
}

export interface BuildingAnchorInput {
  id: string;
  role: NpcBuildingRole;
  x: number;
  z: number;
  rotY: number;
  frontOffset?: number;
}

export const REWARD_ITEM_CATALOG: readonly RewardItemSpec[] = [
  { id: 'steel-blade', nameAz: 'Polad Qılınc', nameEn: 'Tempered Steel Blade', emoji: '⚔️', rarity: 'rare' },
  { id: 'crimson-elixir', nameAz: 'Al-Qırmızı İksir', nameEn: 'Crimson Vitality Elixir', emoji: '🧪', rarity: 'common' },
  { id: 'runic-shield', nameAz: 'Runalı Qalxan', nameEn: 'Runic Heater Shield', emoji: '🛡️', rarity: 'rare' },
  { id: 'scout-cloak', nameAz: 'Kəşfiyyatçı Plaşı', nameEn: 'Frontier Scout Cloak', emoji: '🧥', rarity: 'common' },
  { id: 'ember-lantern', nameAz: 'Köz Fənəri', nameEn: 'Emberfire Lantern', emoji: '🏮', rarity: 'rare' },
  { id: 'sunstone-signet', nameAz: 'Günəşdaşı Üzüyü', nameEn: 'Sunstone Signet Ring', emoji: '💍', rarity: 'epic' },
];

export const NPC_AVATAR_BY_ROLE: Readonly<Record<NpcBuildingRole, string>> = {
  tavern: './models/kits/kaykit-adventurers/Barbarian.glb',
  inn: './models/kits/kaykit-adventurers/Rogue_Hooded.glb',
  forge: './models/kits/kaykit-adventurers/Knight.glb',
  market: './models/kits/kaykit-adventurers/Rogue.glb',
  tower: './models/kits/kaykit-adventurers/Knight.glb',
  keep: './models/kits/kaykit-adventurers/Knight.glb',
  home: './models/kits/kaykit-adventurers/Mage.glb',
  camp: './models/kits/kaykit-adventurers/Rogue_Hooded.glb',
};

const ROLE_META: Readonly<
  Record<
    NpcBuildingRole,
    {
      roleAz: string;
      roleEn: string;
      greetingAz: string;
      greetingEn: string;
      defaultOffset: number;
      baseGold: number;
    }
  >
> = {
  tavern: {
    roleAz: 'Taverna Barmen',
    roleEn: 'Tavern Barkeep',
    greetingAz: 'Xoş gəldin, səyyah! Ocaq istidir, kənddə isə sənin üçün iş var.',
    greetingEn: 'Welcome, traveler! The hearth is warm, and the village needs a bold hand.',
    defaultOffset: 11.4,
    baseGold: 60,
  },
  inn: {
    roleAz: 'Mehmanxana Sahibi',
    roleEn: 'Innkeeper & Scout',
    greetingAz: 'Uzaq yollardan xəbərlər gəlir. Kənddən kənara kəşfiyyata çıxarsan?',
    greetingEn: 'Word arrives from the frontier roads. Ready to scout beyond the square?',
    defaultOffset: 6.4,
    baseGold: 85,
  },
  forge: {
    roleAz: 'Usta Dəmirçi',
    roleEn: 'Master Blacksmith',
    greetingAz: 'Zindan qızmar, polad isə hazırdır! Bu çatdırılmanı apar, qızılını al.',
    greetingEn: 'The anvil rings hot and steel is tempered! Run this errand and claim your coin.',
    defaultOffset: 5.6,
    baseGold: 75,
  },
  market: {
    roleAz: 'Karvan Taciri',
    roleEn: 'Caravan Merchant',
    greetingAz: 'Ən nadir ədviyyat və iksirlər məndədir. Kiçik bir təhvilatda kömək edərsən?',
    greetingEn: 'Finest spices and elixirs in the realm! Care to earn gold on a quick delivery?',
    defaultOffset: 5.6,
    baseGold: 70,
  },
  tower: {
    roleAz: 'Gözətçi Kapitan',
    roleEn: 'Watch Captain',
    greetingAz: 'Qüllədən dumanlı yamacları izləyirik. Sərhəddə yoxlama lazımdır.',
    greetingEn: 'We watch the misty ridges from this tower. We need a patrol check ahead.',
    defaultOffset: 5.2,
    baseGold: 110,
  },
  keep: {
    roleAz: 'Qala Komandanı',
    roleEn: 'Keep Commander',
    greetingAz: 'Qala sərhədləri güclü qəhrəmanlar tələb edir. Şərəfli görəv hazırdır.',
    greetingEn: 'The keep calls upon sworn adventurers. An honorable bounty awaits.',
    defaultOffset: 6.2,
    baseGold: 140,
  },
  home: {
    roleAz: 'Kənd Ağsaqqalı',
    roleEn: 'Village Elder',
    greetingAz: 'Dumanlı vadidə qədim izlər tapılıb. Bizə kömək et, mükafatını al.',
    greetingEn: 'Ancient signs have stirred in the misty vale. Lend your aid for reward.',
    defaultOffset: 4.5,
    baseGold: 65,
  },
  camp: {
    roleAz: 'Yol Kəşfiyyatçısı',
    roleEn: 'Trail Ranger',
    greetingAz: 'Tonqal yanında dincəl, sonra irəlidəki nişangaha baş çək.',
    greetingEn: 'Rest by the campfire, then scout the trail marker up ahead.',
    defaultOffset: 4.2,
    baseGold: 90,
  },
};

const FIRST_NAMES = [
  'Tural',
  'Aldric',
  'Selin',
  'Bram',
  'Nigar',
  'Orhan',
  'Lyra',
  'Garrick',
  'Mina',
  'Rovan',
  'Elnur',
  'Freya',
  'Doran',
  'Ayla',
  'Kael',
  'Tarik',
] as const;

const SURNAMES = [
  'Dəmirəl',
  'Oakhaven',
  'Közlü',
  'Ashford',
  'Qaya',
  'Briar',
  'Səhər',
  'Stonehelm',
  'Vadi',
  'Thorn',
  'Külək',
  'Hearth',
] as const;

export const DEFAULT_DM_ECONOMY: DmEconomyState = {
  goldMultiplier: 1.0,
  globalBonusGold: 0,
  dmModeEnabled: true,
  overrides: {},
};

export const INITIAL_PLAYER_PROGRESS: PlayerQuestProgressState = {
  gold: 40,
  xp: 0,
  activeQuestNpcIds: [],
  readyToTurnInNpcIds: [],
  completedQuestNpcIds: [],
  inventory: [],
};

/**
 * Computes exact world-space NPC spawn position strictly in front of a building's facing vector (`rotY`).
 */
export function computeBuildingFrontPosition(
  buildingX: number,
  buildingZ: number,
  rotY: number,
  frontOffset: number,
  sampleHeight: (x: number, z: number) => number
): { x: number; y: number; z: number; rotY: number } {
  const x = buildingX + Math.sin(rotY) * frontOffset;
  const z = buildingZ + Math.cos(rotY) * frontOffset;
  const y = sampleHeight(x, z);
  return { x, y, z, rotY };
}

/** Starter Village buildings in Chunk (0, 0) matching SpawnChunkTavernHub exact coordinates. */
export const STARTER_VILLAGE_BUILDINGS: readonly BuildingAnchorInput[] = [
  { id: 'spawn-tavern', role: 'tavern', x: 0, z: 0, rotY: 0, frontOffset: 11.4 },
  { id: 'spawn-forge', role: 'forge', x: -27.5, z: 16.5, rotY: 0.72, frontOffset: 5.8 },
  { id: 'spawn-merchant', role: 'market', x: 26.5, z: 14.5, rotY: -0.78, frontOffset: 5.8 },
  { id: 'spawn-inn', role: 'inn', x: 27.5, z: -18.5, rotY: -2.15, frontOffset: 6.4 },
];

function buildDeterministicNpc(
  seed: string,
  chunkKey: string,
  anchor: BuildingAnchorInput,
  sampleHeight: (x: number, z: number) => number,
  targetSpec: {
    kind: QuestKind;
    titleAz: string;
    titleEn: string;
    descAz: string;
    descEn: string;
    targetLabelAz: string;
    targetLabelEn: string;
    targetX: number;
    targetZ: number;
    arrivalRadius?: number;
  },
  isDmSpawned = false
): WorldNpcSpec {
  const normSeed = normalizeSeed(seed);
  const rng = streamFor(normSeed, `npc::${chunkKey}::${anchor.id}`);
  const meta = ROLE_META[anchor.role];
  const offset = anchor.frontOffset ?? meta.defaultOffset;
  const pos = computeBuildingFrontPosition(anchor.x, anchor.z, anchor.rotY, offset, sampleHeight);

  const name = `${rng.pick(FIRST_NAMES)} ${rng.pick(SURNAMES)}`;
  const goldVariance = rng.int(-10, 25);
  const baseGoldReward = Math.max(25, Math.round((meta.baseGold + goldVariance) / 5) * 5);
  const xpReward = Math.round(baseGoldReward * 1.4);
  const itemReward = rng.pick(REWARD_ITEM_CATALOG);
  const targetY = sampleHeight(targetSpec.targetX, targetSpec.targetZ);

  const npcId = `npc-${chunkKey}-${anchor.id}`;

  return {
    id: npcId,
    chunkKey,
    buildingRole: anchor.role,
    name,
    roleAz: meta.roleAz,
    roleEn: meta.roleEn,
    greetingAz: meta.greetingAz,
    greetingEn: meta.greetingEn,
    avatarUrl: NPC_AVATAR_BY_ROLE[anchor.role],
    heightMeters: 2.05,
    x: pos.x,
    y: pos.y,
    z: pos.z,
    rotY: pos.rotY,
    isDmSpawned,
    quest: {
      id: `quest-${npcId}`,
      npcId,
      kind: targetSpec.kind,
      titleAz: targetSpec.titleAz,
      titleEn: targetSpec.titleEn,
      descAz: targetSpec.descAz,
      descEn: targetSpec.descEn,
      targetLabelAz: targetSpec.targetLabelAz,
      targetLabelEn: targetSpec.targetLabelEn,
      targetX: targetSpec.targetX,
      targetY,
      targetZ: targetSpec.targetZ,
      arrivalRadius: targetSpec.arrivalRadius ?? 12,
      baseGoldReward,
      xpReward,
      itemReward,
    },
  };
}

/**
 * Generates deterministic named NPCs standing right in front of Starter Village's 4 buildings.
 * Each NPC offers a real spatial quest targeting another village landmark or frontier trail!
 */
export function generateStarterVillageNpcs(
  seed: string,
  sampleHeight: (x: number, z: number) => number
): WorldNpcSpec[] {
  const normSeed = normalizeSeed(seed);
  const frontierRng = streamFor(normSeed, 'starter-frontier-targets');
  const angleA = frontierRng.range(0, Math.PI * 2);
  const distA = frontierRng.range(68, 105);
  const frontierX = Math.cos(angleA) * distA;
  const frontierZ = Math.sin(angleA) * distA;

  const angleB = angleA + Math.PI * 0.72;
  const distB = frontierRng.range(58, 92);
  const ridgeX = Math.cos(angleB) * distB;
  const ridgeZ = Math.sin(angleB) * distB;

  const specs: Array<{
    anchor: BuildingAnchorInput;
    target: Parameters<typeof buildDeterministicNpc>[4];
  }> = [
    {
      anchor: STARTER_VILLAGE_BUILDINGS[0],
      target: {
        kind: 'delivery',
        titleAz: 'Köhnə Dəmirçixanaya İsti Çəllək',
        titleEn: 'Deliver Ale Cask to the Old Forge',
        descAz: 'Tavernanın təzə içki çəlləyini qərbdəki Dəmirçixanaya çatdır və qızılını al.',
        descEn: 'Carry a fresh tavern cask west to the Old Forge and return for your gold.',
        targetLabelAz: 'Köhnə Dəmirçixana',
        targetLabelEn: 'Old Forge',
        targetX: -27.5,
        targetZ: 16.5,
        arrivalRadius: 13,
      },
    },
    {
      anchor: STARTER_VILLAGE_BUILDINGS[1],
      target: {
        kind: 'delivery',
        titleAz: 'Tacir Evinə Polad Xəncərlər',
        titleEn: 'Deliver Forged Blades to Merchant Cottage',
        descAz: 'Yeni döyülmüş polad xəncərləri meydanın şərqindəki Tacir Evinə təhvil ver.',
        descEn: 'Deliver newly tempered blades across the square to the Merchant Cottage.',
        targetLabelAz: 'Tacir Evi',
        targetLabelEn: 'Merchant Cottage',
        targetX: 26.5,
        targetZ: 14.5,
        arrivalRadius: 13,
      },
    },
    {
      anchor: STARTER_VILLAGE_BUILDINGS[2],
      target: {
        kind: 'scout',
        titleAz: 'Karvan Yolunu Yoxla',
        titleEn: 'Scout the Frontier Caravan Trail',
        descAz: 'Ata min və ya piyada gedərək kənddən kənardakı karvan keçidini yoxla.',
        descEn: 'Ride or hike out beyond the village to inspect the outer caravan trail.',
        targetLabelAz: 'Sərhəd Karvan Keçidi',
        targetLabelEn: 'Frontier Trail Marker',
        targetX: ridgeX,
        targetZ: ridgeZ,
        arrivalRadius: 16,
      },
    },
    {
      anchor: STARTER_VILLAGE_BUILDINGS[3],
      target: {
        kind: 'relic',
        titleAz: 'Dumanlı Yamacda Qədim Nişan',
        titleEn: 'Investigate the Misty Ridge Landmark',
        descAz: 'Kənddən uzaq yamacdakı sirli nöqtəyə çat və kəşfiyyat məlumatını gətir.',
        descEn: 'Travel to the misty outer landmark beyond the square and report back.',
        targetLabelAz: 'Dumanlı Yamac Nöqtəsi',
        targetLabelEn: 'Misty Ridge Point',
        targetX: frontierX,
        targetZ: frontierZ,
        arrivalRadius: 18,
      },
    },
  ];

  return specs.map(({ anchor, target }) =>
    buildDeterministicNpc(normSeed, '0,0', anchor, sampleHeight, target, false)
  );
}

/**
 * Deterministically spawns building-front NPCs for any streamed POI chunk (HAMLET, WATCHTOWER, CAMP).
 */
export function generatePoiBuildingNpcs(
  seed: string,
  cx: number,
  cz: number,
  poiName: string,
  buildings: readonly BuildingAnchorInput[],
  sampleHeight: (x: number, z: number) => number,
  maxNpcsPerPoi = 2
): WorldNpcSpec[] {
  if (buildings.length === 0) return [];
  const normSeed = normalizeSeed(seed);
  const key = `${cx},${cz}`;
  const rng = streamFor(normSeed, `poi-npcs::${key}`);

  const chosen = buildings.slice(0, maxNpcsPerPoi);
  return chosen.map((anchor, idx) => {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(48, 88);
    const tx = anchor.x + Math.cos(angle) * dist;
    const tz = anchor.z + Math.sin(angle) * dist;

    return buildDeterministicNpc(
      normSeed,
      key,
      { ...anchor, id: `${anchor.id}-${idx}` },
      sampleHeight,
      {
        kind: idx === 0 ? 'scout' : 'relic',
        titleAz: `${poiName}: Ətrafı Kəşf Et`,
        titleEn: `${poiName}: Patrol the Outskirts`,
        descAz: `${poiName} ətrafındakı ərazini yoxla və təhlükəsizlik xəbərini gətir.`,
        descEn: `Patrol the outskirts around ${poiName} and confirm the trail is clear.`,
        targetLabelAz: `${poiName} Kənarı`,
        targetLabelEn: `${poiName} Outskirts`,
        targetX: tx,
        targetZ: tz,
        arrivalRadius: 16,
      },
      false
    );
  });
}

/**
 * Spawns a live rigged NPC + Quest directly in front of a DM-placed Sandbox building!
 */
export function createDmBuildingNpc(
  seed: string,
  propId: string,
  role: NpcBuildingRole,
  x: number,
  z: number,
  rotY: number,
  sampleHeight: (x: number, z: number) => number
): WorldNpcSpec {
  const normSeed = normalizeSeed(seed);
  const rng = streamFor(normSeed, `dm-npc::${propId}`);
  const angle = rng.range(0, Math.PI * 2);
  const dist = rng.range(42, 75);

  return buildDeterministicNpc(
    normSeed,
    'dm',
    { id: propId, role, x, z, rotY, frontOffset: 5.2 },
    sampleHeight,
    {
      kind: 'escort',
      titleAz: 'DM Xüsusi Tapşırığı',
      titleEn: 'DM Custom Bounty',
      descAz: 'Oyun Rəhbəri (DM) tərəfindən yaradılan xüsusi məkana çat və mükafatı qazan!',
      descEn: 'Reach the custom frontier waypoint set by the Dungeon Master to earn your bounty!',
      targetLabelAz: 'DM Nişangahı',
      targetLabelEn: 'DM Waypoint',
      targetX: x + Math.cos(angle) * dist,
      targetZ: z + Math.sin(angle) * dist,
      arrivalRadius: 15,
    },
    true
  );
}

/**
 * Applies DM global gold multiplier (0.5x–3.0x), bonus gold, and per-NPC custom overrides.
 */
export function computeEffectiveQuest(
  quest: WorldQuestSpec,
  economy: DmEconomyState
): EffectiveQuestView {
  const override = economy.overrides[quest.npcId];
  const clampedMult = Math.min(3.0, Math.max(0.5, economy.goldMultiplier));
  const computedGold =
    typeof override?.customGold === 'number' && Number.isFinite(override.customGold)
      ? Math.max(0, Math.round(override.customGold))
      : Math.max(5, Math.round((quest.baseGoldReward + economy.globalBonusGold) * clampedMult));

  const itemReward =
    (override?.customItemId
      ? REWARD_ITEM_CATALOG.find((it) => it.id === override.customItemId)
      : undefined) ?? quest.itemReward;

  const customTitle = override?.customTitle?.trim();

  return {
    titleAz: customTitle || quest.titleAz,
    titleEn: customTitle || quest.titleEn,
    goldReward: computedGold,
    xpReward: quest.xpReward,
    itemReward,
    isDmCustomized: Boolean(
      customTitle ||
        typeof override?.customGold === 'number' ||
        override?.customItemId ||
        Math.abs(clampedMult - 1.0) > 0.01 ||
        economy.globalBonusGold !== 0
    ),
  };
}

export function isPointNearTarget(
  px: number,
  pz: number,
  targetX: number,
  targetZ: number,
  radius: number
): boolean {
  return Math.hypot(px - targetX, pz - targetZ) <= radius;
}

export function acceptNpcQuest(
  state: PlayerQuestProgressState,
  npcId: string
): PlayerQuestProgressState {
  if (
    state.activeQuestNpcIds.includes(npcId) ||
    state.completedQuestNpcIds.includes(npcId)
  ) {
    return state;
  }
  return {
    ...state,
    activeQuestNpcIds: [...state.activeQuestNpcIds, npcId],
  };
}

export function markQuestObjectiveReached(
  state: PlayerQuestProgressState,
  npcId: string
): PlayerQuestProgressState {
  if (
    !state.activeQuestNpcIds.includes(npcId) ||
    state.readyToTurnInNpcIds.includes(npcId) ||
    state.completedQuestNpcIds.includes(npcId)
  ) {
    return state;
  }
  return {
    ...state,
    readyToTurnInNpcIds: [...state.readyToTurnInNpcIds, npcId],
  };
}

export function completeNpcQuest(
  state: PlayerQuestProgressState,
  npc: WorldNpcSpec,
  economy: DmEconomyState
): { nextState: PlayerQuestProgressState; awardedGold: number; awardedItem: RewardItemSpec | null } {
  if (state.completedQuestNpcIds.includes(npc.id)) {
    return { nextState: state, awardedGold: 0, awardedItem: null };
  }
  const eff = computeEffectiveQuest(npc.quest, economy);
  return {
    nextState: {
      gold: state.gold + eff.goldReward,
      xp: state.xp + eff.xpReward,
      activeQuestNpcIds: state.activeQuestNpcIds.filter((id) => id !== npc.id),
      readyToTurnInNpcIds: state.readyToTurnInNpcIds.filter((id) => id !== npc.id),
      completedQuestNpcIds: [...state.completedQuestNpcIds, npc.id],
      inventory: [...state.inventory, eff.itemReward],
    },
    awardedGold: eff.goldReward,
    awardedItem: eff.itemReward,
  };
}

export function applyDmGoldAdjustment(
  state: PlayerQuestProgressState,
  deltaGold: number
): PlayerQuestProgressState {
  return {
    ...state,
    gold: Math.max(0, Math.round(state.gold + deltaGold)),
  };
}
