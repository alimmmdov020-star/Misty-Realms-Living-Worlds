import { create } from 'zustand';
import type { TablePlayStyle } from './useLandingStore';
import { isValidPlayerAvatarId, type PlayerAvatarId } from '../engine/characterRoster';

/**
 * Persistent Per-Table Settings Store (`localStorage` backed).
 * Shared cleanly between the Tavern Lobby UI (here) and Antigravity's upcoming
 * 3D Arena VS Fight scenes (Table II) + 4 km World Forge (Table III).
 */

export type StoryToneId = 'classic-fantasy' | 'dark-mystery' | 'tavern-comedy' | 'epic-war';
export type TableDieSides = 6 | 10 | 12 | 20 | 100;

export interface TableOneSettings {
  playStyle: TablePlayStyle;
  sessionRole: 'dm' | 'player';
  playerAvatarId: PlayerAvatarId;
  dieSides: TableDieSides;
  hpEnabled: boolean;
  playerCount: number;
  tone: StoryToneId;
}

export type ArenaHeroId = 'knight' | 'wizard' | 'dragon' | 'adventurer' | 'elf-archer';
export type ArenaOpponentId =
  | 'shadow-spider'
  | 'chained-skeleton'
  | 'goblin-guardian'
  | 'bronze-dragon'
  | 'orc-warlord'
  | 'minotaur-warlord'
  | 'goblin-warlord'
  | 'rusted-revenant'
  | 'demon-warrior'
  | 'green-slime'
  | 'dungeon-fiend';
export type CompactArenaId =
  | 'tavern-brawl'
  | 'spider-cavern'
  | 'dungeon-ruins'
  | 'forest-bridge';
export type ArenaCombatRule = 'turn-dice-cards' | 'free-dm-skirmish';
export type ArenaDifficulty = 'story' | 'balanced' | 'deadly';

export interface TableTwoSettings {
  heroId: ArenaHeroId;
  opponentId: ArenaOpponentId;
  arenaId: CompactArenaId;
  combatRule: ArenaCombatRule;
  difficulty: ArenaDifficulty;
  showTacticalGrid: boolean;
}
export type Table2Settings = TableTwoSettings;

export type WorldArchetypeId =
  | 'alpine-valley'
  | 'coastal-peninsula'
  | 'twin-river-basin'
  | 'highland-archipelago';
export type WorldSizeMeters = 800 | 1600 | 2400 | 4000;
export type WorldLightingPreset = 'golden-hour' | 'crisp-noon' | 'misty-dawn';

export interface TableThreeSettings {
  worldSeed: string;
  archetype: WorldArchetypeId;
  worldSizeMeters: WorldSizeMeters;
  settlementCount: number;
  lightingPreset: WorldLightingPreset;
}

export interface AllTableSettings {
  table1: TableOneSettings;
  table2: TableTwoSettings;
  table3: TableThreeSettings;
}

export interface ArenaFighterOption<TId extends string> {
  id: TId;
  nameAz: string;
  nameEn: string;
  roleAz: string;
  roleEn: string;
  glbUrl: string;
  emoji: string;
  accent: string;
  hp: number;
  atk: number;
}

export interface CompactArenaOption {
  id: CompactArenaId;
  nameAz: string;
  nameEn: string;
  descAz: string;
  descEn: string;
  gridLabel: string;
  previewImg: string;
  glbUrl: string;
  arenaSpanMeters: number;
  accent: string;
}

export const TABLE_II_HEROES: readonly ArenaFighterOption<ArenaHeroId>[] = [
  {
    id: 'knight',
    nameAz: 'Cücə Döyüşçü (3D Rig)',
    nameEn: 'Dwarf Warrior (3D Rig)',
    roleAz: 'Qalxan & Ağır Yaxın Zərbə',
    roleEn: 'Heavy Tank & Melee',
    glbUrl: './models/external/hero_dwarf_warrior_rigged.glb',
    emoji: '🛡️',
    accent: '#f59e0b',
    hp: 38,
    atk: 9,
  },
  {
    id: 'wizard',
    nameAz: 'Ulduzlu Sehrbaz (3D Rig)',
    nameEn: 'Starcloak Wizard (3D Rig)',
    roleAz: 'Alov & Uzaq Sehr',
    roleEn: 'Arcane Ranged',
    glbUrl: './models/external/hero_starcloak_wizard_rigged.glb',
    emoji: '🧙',
    accent: '#60a5fa',
    hp: 28,
    atk: 12,
  },
  {
    id: 'adventurer',
    nameAz: 'Tavalı Səyyah (3D Rig)',
    nameEn: 'Skillet Adventurer (3D Rig)',
    roleAz: 'Çevik & Kritik Zərbə',
    roleEn: 'Agile Bruiser & Crits',
    glbUrl: './models/external/hero_fryingpan_adventurer_rigged.glb',
    emoji: '🍳',
    accent: '#38bdf8',
    hp: 34,
    atk: 10,
  },
  {
    id: 'elf-archer',
    nameAz: 'Şən Elf Oxçu (3D Rig)',
    nameEn: 'Jolly Elf Archer (3D Rig)',
    roleAz: 'Sürətli Yay Atışı',
    roleEn: 'Swift Ranged Volley',
    glbUrl: './models/external/hero_jolly_elf_archer_rigged.glb',
    emoji: '🏹',
    accent: '#4ade80',
    hp: 30,
    atk: 11,
  },
  {
    id: 'dragon',
    nameAz: 'Zər Ustası DM (3D Rig)',
    nameEn: 'Dice Sage DM (3D Rig)',
    roleAz: 'Talisman & Ali Sehr',
    roleEn: 'Relic Magic & Master',
    glbUrl: './models/external/dm_dice_master_rigged.glb',
    emoji: '🔮',
    accent: '#a855f7',
    hp: 40,
    atk: 13,
  },
];

export const TABLE_II_OPPONENTS: readonly ArenaFighterOption<ArenaOpponentId>[] = [
  {
    id: 'minotaur-warlord',
    nameAz: 'Minotavr Sərkərdəsi (Rig)',
    nameEn: 'Minotaur Warrior Boss (Rig)',
    roleAz: 'Nəhəng Balta & Hücum',
    roleEn: 'Colossal Cleave & Charge',
    glbUrl: './models/external/boss_minotaur_warrior_rigged.glb',
    emoji: '🐂',
    accent: '#ef4444',
    hp: 48,
    atk: 13,
  },
  {
    id: 'orc-warlord',
    nameAz: 'Ork Sərkərdəsi (Rig)',
    nameEn: 'Skullbound Orc Warlord (Rig)',
    roleAz: 'Sümük Zirehli Boss',
    roleEn: 'Heavy Warlord Boss',
    glbUrl: './models/external/boss_orc_warlord_rigged.glb',
    emoji: '🪓',
    accent: '#dc2626',
    hp: 46,
    atk: 12,
  },
  {
    id: 'shadow-spider',
    nameAz: 'Kölgə Hörümçəyi (Rig)',
    nameEn: 'Shadow Spider Boss (Rig)',
    roleAz: 'Zəhər & Kölgə Pusqusu',
    roleEn: 'Venom & Shadow Ambush',
    glbUrl: './models/external/boss_shadow_spider_rigged.glb',
    emoji: '🕷️',
    accent: '#c084fc',
    hp: 36,
    atk: 10,
  },
  {
    id: 'goblin-warlord',
    nameAz: 'Zindan Qoblin Başçısı',
    nameEn: 'Dungeon Goblin Warlord',
    roleAz: 'Zirehli Elit Lider',
    roleEn: 'Armored Elite Boss',
    glbUrl: './models/external/boss_goblin_warlord.glb',
    emoji: '👺',
    accent: '#22c55e',
    hp: 38,
    atk: 11,
  },
  {
    id: 'rusted-revenant',
    nameAz: 'Paslı Kabus Cəngavər',
    nameEn: 'The Rusted Revenant',
    roleAz: 'Lənətli Ölüm Cəngavəri',
    roleEn: 'Cursed Undead Knight',
    glbUrl: './models/external/boss_rusted_revenant.glb',
    emoji: '⚔️',
    accent: '#f97316',
    hp: 42,
    atk: 11,
  },
  {
    id: 'demon-warrior',
    nameAz: 'İblis Döyüşçü (Rig)',
    nameEn: 'Demon Fiend (Rig)',
    roleAz: 'Cəhənnəm Alovu',
    roleEn: 'Infernal Striker',
    glbUrl: './models/external/enemy_demon_warrior_rigged.glb',
    emoji: '😈',
    accent: '#fb7185',
    hp: 36,
    atk: 11,
  },
  {
    id: 'chained-skeleton',
    nameAz: 'Zəncirli Skelet (Rig)',
    nameEn: 'Chained Skeleton (Rig)',
    roleAz: 'Ağır Zəncir Zərbəsi',
    roleEn: 'Heavy Chain Strike',
    glbUrl: './models/external/enemy_chained_skeleton_rigged.glb',
    emoji: '💀',
    accent: '#94a3b8',
    hp: 30,
    atk: 8,
  },
  {
    id: 'goblin-guardian',
    nameAz: 'Qoblin Mühafizəçi (Rig)',
    nameEn: 'Goblin Guardian (Rig)',
    roleAz: 'Çevik Döyüşçü',
    roleEn: 'Agile Skirmisher',
    glbUrl: './models/external/enemy_goblin_guardian_rigged.glb',
    emoji: '👹',
    accent: '#4ade80',
    hp: 26,
    atk: 7,
  },
  {
    id: 'dungeon-fiend',
    nameAz: 'Zindan Məxluqu',
    nameEn: 'Dungeon Fiend',
    roleAz: 'Qaranlıq Hücumçu',
    roleEn: 'Shadow Stalker',
    glbUrl: './models/external/enemy_dungeon_fiend.glb',
    emoji: '🦴',
    accent: '#a3a3a3',
    hp: 32,
    atk: 9,
  },
  {
    id: 'green-slime',
    nameAz: 'Zəhərli Şlam',
    nameEn: 'Venomous Green Slime',
    roleAz: 'Turşu & Regenerasiya',
    roleEn: 'Acid Splash & Regen',
    glbUrl: './models/external/enemy_green_slime.glb',
    emoji: '🟢',
    accent: '#84cc16',
    hp: 24,
    atk: 6,
  },
  {
    id: 'bronze-dragon',
    nameAz: 'Bürünc Əjdaha Boss',
    nameEn: 'Bronze Dragon Boss',
    roleAz: 'Alov Nəfəsi & Boss',
    roleEn: 'Flame Breath & Boss',
    glbUrl: './models/external/fig_dragon_miniature.glb',
    emoji: '🐉',
    accent: '#fb923c',
    hp: 46,
    atk: 13,
  },
];

export const TABLE_II_ARENAS: readonly CompactArenaOption[] = [
  {
    id: 'tavern-brawl',
    nameAz: 'Qladiator Daş Arenası',
    nameEn: 'Sunlit Gladiator Arena',
    descAz: 'Növbəli taktiki VS döyüş üçün günəşli daş arena',
    descEn: 'Sunlit stone gladiator pit built for turn-based tactical VS duels',
    gridLabel: '8×8',
    previewImg: './concept-3d/blueprints/blueprint_tavern_interior_furnished.jpg',
    glbUrl: './models/external/arena_gladiator_stone.glb',
    arenaSpanMeters: 18,
    accent: '#f59e0b',
  },
  {
    id: 'spider-cavern',
    nameAz: 'Lava Taxtı Arenası',
    nameEn: 'Molten Throne Arena',
    descAz: 'Vulkanik qaya və qırmızı lava çuxuru boss arenası',
    descEn: 'Volcanic obsidian & molten lava boss battle pit',
    gridLabel: '10×10',
    previewImg: './concept-3d/props/mossy_boulder.jpg',
    glbUrl: './models/external/arena_molten_throne.glb',
    arenaSpanMeters: 20,
    accent: '#fb923c',
  },
  {
    id: 'dungeon-ruins',
    nameAz: 'Cəhənnəm Kolizeyi',
    nameEn: 'Inferno Colosseum',
    descAz: 'Nəhəng daş sütunlu epik boss kolizeyi',
    descEn: 'Monumental ruined colosseum stadium for deadly boss encounters',
    gridLabel: '10×10',
    previewImg: './concept-3d/modular/portcullis_grate_26x32.jpg',
    glbUrl: './models/external/arena_inferno_colosseum.glb',
    arenaSpanMeters: 22,
    accent: '#ef4444',
  },
  {
    id: 'forest-bridge',
    nameAz: 'Kristal Məbəd Arenası',
    nameEn: 'Crystal Grove Sanctuary',
    descAz: 'Qədim kristal xarabalığı və sehrli döyüş meydanı',
    descEn: 'Ancient runic crystal sanctuary ruins for arcane duels',
    gridLabel: '12×8',
    previewImg: './concept-3d/modular/bridge_segment_2x2.jpg',
    glbUrl: './models/external/arena_crystal_sanctuary.glb',
    arenaSpanMeters: 20,
    accent: '#34d399',
  },
];

export const TABLE_III_ARCHETYPES: readonly {
  id: WorldArchetypeId;
  labelAz: string;
  labelEn: string;
  previewImg: string;
}[] = [
  {
    id: 'alpine-valley',
    labelAz: 'Alp Dərəsi',
    labelEn: 'Alpine Valley',
    previewImg: './concept-3d/props/pine_tree_stylized.jpg',
  },
  {
    id: 'coastal-peninsula',
    labelAz: 'Sahil Yarımadası',
    labelEn: 'Coastal Peninsula',
    previewImg: './concept-3d/blueprints/lobby_tavern_exterior_front.jpg',
  },
  {
    id: 'twin-river-basin',
    labelAz: 'Qoşa Çay Hövzəsi',
    labelEn: 'Twin-River Basin',
    previewImg: './concept-3d/modular/bridge_segment_2x2.jpg',
  },
  {
    id: 'highland-archipelago',
    labelAz: 'Dağlıq Adalar',
    labelEn: 'Highland Isles',
    previewImg: './concept-3d/props/mossy_boulder.jpg',
  },
];

const SEED_PREFIXES = ['VALE', 'MIST', 'ASHEN', 'FJORD', 'IRON', 'RUNE', 'FROST', 'EMBER'];
const SEED_NOUNS = ['PEAK', 'RIVER', 'KEEP', 'HOLLOW', 'REACH', 'CROWN', 'GLEN', 'PASS'];

export function generateRandomWorldSeed(rng: () => number = Math.random): string {
  const p = SEED_PREFIXES[Math.floor(rng() * SEED_PREFIXES.length) % SEED_PREFIXES.length];
  const n = SEED_NOUNS[Math.floor(rng() * SEED_NOUNS.length) % SEED_NOUNS.length];
  const num = 10 + Math.floor(rng() * 90);
  return `${p}-${n}-${num}`;
}

export const DEFAULT_TABLE_SETTINGS: AllTableSettings = {
  table1: {
    playStyle: 'cards',
    sessionRole: 'dm',
    playerAvatarId: 'fryingpan-adventurer',
    dieSides: 20,
    hpEnabled: true,
    playerCount: 4,
    tone: 'classic-fantasy',
  },
  table2: {
    heroId: 'knight',
    opponentId: 'shadow-spider',
    arenaId: 'tavern-brawl',
    combatRule: 'turn-dice-cards',
    difficulty: 'balanced',
    showTacticalGrid: true,
  },
  table3: {
    worldSeed: 'MIST-VALE-42',
    archetype: 'alpine-valley',
    worldSizeMeters: 2400,
    settlementCount: 3,
    lightingPreset: 'golden-hour',
  },
};

const VALID_DICE = new Set<number>([6, 10, 12, 20, 100]);
const VALID_WORLD_SIZES = new Set<number>([800, 1600, 2400, 4000]);

export function sanitizeTableSettings(raw: Partial<AllTableSettings> | null | undefined): AllTableSettings {
  const t1 = raw?.table1;
  const t2 = raw?.table2;
  const t3 = raw?.table3;

  const dieSides =
    t1 && VALID_DICE.has(t1.dieSides)
      ? (t1.dieSides as TableDieSides)
      : DEFAULT_TABLE_SETTINGS.table1.dieSides;

  const playerCount = Math.min(
    6,
    Math.max(1, Math.round(Number(t1?.playerCount ?? DEFAULT_TABLE_SETTINGS.table1.playerCount)))
  );

  const worldSizeMeters =
    t3 && VALID_WORLD_SIZES.has(t3.worldSizeMeters)
      ? (t3.worldSizeMeters as WorldSizeMeters)
      : DEFAULT_TABLE_SETTINGS.table3.worldSizeMeters;

  const settlementCount = Math.min(
    5,
    Math.max(1, Math.round(Number(t3?.settlementCount ?? DEFAULT_TABLE_SETTINGS.table3.settlementCount)))
  );

  const cleanSeed =
    typeof t3?.worldSeed === 'string' && t3.worldSeed.trim().length > 0
      ? t3.worldSeed.trim().toUpperCase().slice(0, 28)
      : DEFAULT_TABLE_SETTINGS.table3.worldSeed;

  return {
    table1: {
      playStyle: t1?.playStyle === 'cardless-sheet' ? 'cardless-sheet' : 'cards',
      sessionRole: t1?.sessionRole === 'player' ? 'player' : 'dm',
      playerAvatarId: isValidPlayerAvatarId(t1?.playerAvatarId)
        ? t1.playerAvatarId
        : DEFAULT_TABLE_SETTINGS.table1.playerAvatarId,
      dieSides,
      hpEnabled: typeof t1?.hpEnabled === 'boolean' ? t1.hpEnabled : DEFAULT_TABLE_SETTINGS.table1.hpEnabled,
      playerCount,
      tone: t1?.tone ?? DEFAULT_TABLE_SETTINGS.table1.tone,
    },
    table2: {
      heroId: TABLE_II_HEROES.some((h) => h.id === t2?.heroId)
        ? (t2!.heroId as ArenaHeroId)
        : DEFAULT_TABLE_SETTINGS.table2.heroId,
      opponentId: TABLE_II_OPPONENTS.some((o) => o.id === t2?.opponentId)
        ? (t2!.opponentId as ArenaOpponentId)
        : DEFAULT_TABLE_SETTINGS.table2.opponentId,
      arenaId: TABLE_II_ARENAS.some((a) => a.id === t2?.arenaId)
        ? (t2!.arenaId as CompactArenaId)
        : DEFAULT_TABLE_SETTINGS.table2.arenaId,
      combatRule:
        t2?.combatRule === 'free-dm-skirmish' ? 'free-dm-skirmish' : 'turn-dice-cards',
      difficulty:
        t2?.difficulty === 'story' || t2?.difficulty === 'deadly' ? t2.difficulty : 'balanced',
      showTacticalGrid:
        typeof t2?.showTacticalGrid === 'boolean'
          ? t2.showTacticalGrid
          : DEFAULT_TABLE_SETTINGS.table2.showTacticalGrid,
    },
    table3: {
      worldSeed: cleanSeed,
      archetype: TABLE_III_ARCHETYPES.some((a) => a.id === t3?.archetype)
        ? (t3!.archetype as WorldArchetypeId)
        : DEFAULT_TABLE_SETTINGS.table3.archetype,
      worldSizeMeters,
      settlementCount,
      lightingPreset:
        t3?.lightingPreset === 'crisp-noon' || t3?.lightingPreset === 'misty-dawn'
          ? t3.lightingPreset
          : 'golden-hour',
    },
  };
}

const STORAGE_KEY = 'misty_realms_table_settings_v1';

function loadSavedSettings(): AllTableSettings {
  if (typeof window === 'undefined') return DEFAULT_TABLE_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TABLE_SETTINGS;
    return sanitizeTableSettings(JSON.parse(raw) as Partial<AllTableSettings>);
  } catch {
    return DEFAULT_TABLE_SETTINGS;
  }
}

function persistSettings(settings: AllTableSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

interface TableSettingsStore extends AllTableSettings {
  updateTable1: (patch: Partial<TableOneSettings>) => void;
  updateTable2: (patch: Partial<TableTwoSettings>) => void;
  updateTable3: (patch: Partial<TableThreeSettings>) => void;
  randomizeWorldSeed: () => void;
  resetAllTableSettings: () => void;
}

const initial = loadSavedSettings();

export const useTableSettingsStore = create<TableSettingsStore>((set) => ({
  ...initial,

  updateTable1: (patch) =>
    set((state) => {
      const next = sanitizeTableSettings({
        table1: { ...state.table1, ...patch },
        table2: state.table2,
        table3: state.table3,
      });
      persistSettings(next);
      return next;
    }),

  updateTable2: (patch) =>
    set((state) => {
      const next = sanitizeTableSettings({
        table1: state.table1,
        table2: { ...state.table2, ...patch },
        table3: state.table3,
      });
      persistSettings(next);
      return next;
    }),

  updateTable3: (patch) =>
    set((state) => {
      const next = sanitizeTableSettings({
        table1: state.table1,
        table2: state.table2,
        table3: { ...state.table3, ...patch },
      });
      persistSettings(next);
      return next;
    }),

  randomizeWorldSeed: () =>
    set((state) => {
      const next = sanitizeTableSettings({
        table1: state.table1,
        table2: state.table2,
        table3: { ...state.table3, worldSeed: generateRandomWorldSeed() },
      });
      persistSettings(next);
      return next;
    }),

  resetAllTableSettings: () => {
    persistSettings(DEFAULT_TABLE_SETTINGS);
    set(DEFAULT_TABLE_SETTINGS);
  },
}));
