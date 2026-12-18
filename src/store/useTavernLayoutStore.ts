import { create } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { StateCreator } from 'zustand';
import { GameModeId, useLandingStore } from './useLandingStore';
import {
  TAVERN_DOOR_IDS,
  type TavernLayoutStoreState,
  type TimeOfDay,
} from '../engine/tavernInteractionContract';

export type TavernDoorId =
  | 'Door_Entry_L'
  | 'Door_Entry_R'
  | 'Door_Room_01'
  | 'Door_Room_02'
  | 'Door_Room_03'
  | 'Door_Room_04'
  | 'Door_Room_05';

export const TAVERN_DOOR_HINGE_SIGN: Record<TavernDoorId, 1 | -1> = {
  // Left-hinged doors swing inward (-Z) with positive +Y rotation (+86 deg)
  Door_Entry_L: 1,
  Door_Room_01: 1,
  Door_Room_03: 1,
  Door_Room_04: 1,
  // Right-hinged doors swing inward (-Z) with negative -Y rotation (-86 deg)
  Door_Entry_R: -1,
  Door_Room_02: -1,
  Door_Room_05: -1,
};

export interface TavernPlacedItem {
  id: string;
  url: string;
  labelAz: string;
  labelEn: string;
  position: [number, number, number];
  rotationY: number;
  targetHeightMeters: number;
  /** Primary gameplay table binding (CameraRig focuses on this item when selected) */
  tableMode?: GameModeId;
  /** Optional tabletop prop binding so clicking a miniature/scroll on a table focuses that table */
  parentTableMode?: GameModeId;
  /** Optional chair/table-cluster group so Mode 2/3 single-table focus hides unselected clusters cleanly */
  tableGroup?: GameModeId;
  /** Optional skeletal animation clip for rigged miniatures placed on tabletops */
  playAnimation?: boolean | string;
}

export interface AddableCatalogEntry {
  key: string;
  url: string;
  labelAz: string;
  labelEn: string;
  targetHeightMeters: number;
  defaultY?: number;
  playAnimation?: boolean | string;
}

export const ADDABLE_TAVERN_CATALOG: readonly AddableCatalogEntry[] = [
  { key: 'round-table', url: './models/tavern_table_round.glb', labelAz: 'Dairəvi Stol', labelEn: 'Round Table', targetHeightMeters: 0.84 },
  { key: 'long-table', url: './models/tavern_table_long.glb', labelAz: 'Uzun Stol', labelEn: 'Long Table', targetHeightMeters: 0.86 },
  { key: 'chair', url: './models/tavern_chair.glb', labelAz: 'Taxta Stul', labelEn: 'Wooden Chair', targetHeightMeters: 0.96 },
  { key: 'dm-throne', url: './models/tavern_dm_throne.glb', labelAz: 'DM Taxtı', labelEn: 'DM Throne', targetHeightMeters: 1.72 },
  { key: 'bar-counter', url: './models/tavern_bar_counter.glb', labelAz: 'L-Bar Stolu', labelEn: 'L-Bar Counter', targetHeightMeters: 1.14 },
  { key: 'fireplace', url: './models/tavern_fireplace.glb', labelAz: 'Daş Kamin', labelEn: 'Stone Fireplace', targetHeightMeters: 3.05 },
  { key: 'bed', url: './models/tavern_bed.glb', labelAz: 'Yataq (Çarpayı)', labelEn: 'Tavern Bed', targetHeightMeters: 1.05 },
  { key: 'barrel', url: './models/wooden_barrel.glb', labelAz: 'Çəllək', labelEn: 'Wooden Barrel', targetHeightMeters: 0.94 },
  { key: 'crate', url: './models/wooden_crate.glb', labelAz: 'Taxta Yeşik', labelEn: 'Wooden Crate', targetHeightMeters: 0.82 },
  { key: 'chest', url: './models/wooden_chest.glb', labelAz: 'Sandıq', labelEn: 'Treasure Chest', targetHeightMeters: 0.68 },
  { key: 'tankard', url: './models/ale_tankard.glb', labelAz: 'Pivə Parçı', labelEn: 'Ale Tankard', targetHeightMeters: 0.22, defaultY: 0.84 },
  { key: 'candlestick', url: './models/tavern_candlestick.glb', labelAz: 'Bürünc Şamdan', labelEn: 'Brass Candlestick', targetHeightMeters: 0.24, defaultY: 0.84 },
  { key: 'chandelier', url: './models/tavern_iron_chandelier.glb', labelAz: 'Dəmir Çilçıraq', labelEn: 'Iron Chandelier', targetHeightMeters: 2.20, defaultY: 5.18 },
  { key: 'wall-lantern', url: './models/tavern_wall_lantern.glb', labelAz: 'Divar Fənəri', labelEn: 'Wall Lantern', targetHeightMeters: 0.56, defaultY: 2.38 },
  { key: 'backbar-shelf', url: './models/external/tavern_alchemist_shelf.glb', labelAz: 'Əlkimya & İçki Rəfi', labelEn: 'Alchemist Bottle Shelf', targetHeightMeters: 0.86, defaultY: 1.45 },
  { key: 'bar-stool', url: './models/external/prop_wooden_bar_stool.glb', labelAz: 'Taxta Bar Stulu', labelEn: 'Wooden Bar Stool', targetHeightMeters: 0.72 },
  { key: 'cauldron', url: './models/external/prop_iron_cauldron.glb', labelAz: 'Dəmir Kamin Qazanı', labelEn: 'Iron Hearth Cauldron', targetHeightMeters: 0.64 },
  { key: 'alchemist-bench', url: './models/external/prop_alchemist_workbench.glb', labelAz: 'Əlkimya Masası', labelEn: 'Alchemist Workbench', targetHeightMeters: 1.55 },
  { key: 'anvil', url: './models/external/prop_blacksmith_anvil.glb', labelAz: 'Dəmirçi Örsü', labelEn: 'Blacksmith Anvil', targetHeightMeters: 0.88 },
  { key: 'crimson-elixir', url: './models/external/prop_crimson_elixir.glb', labelAz: 'Qırmızı İksir Şüşəsi', labelEn: 'Crimson Elixir Flask', targetHeightMeters: 0.24, defaultY: 1.14 },
  { key: 'ornate-potion', url: './models/external/prop_potion_bottle_ornate.glb', labelAz: 'Bəzəkli İksir Şüşəsi', labelEn: 'Ornate Potion Bottle', targetHeightMeters: 0.24, defaultY: 1.14 },
  { key: 'armor-stand', url: './models/tavern_armor_stand.glb', labelAz: 'Cəngavər Zirehi', labelEn: 'Armor Stand', targetHeightMeters: 1.90 },
  { key: 'weapon-rack', url: './models/tavern_weapon_rack.glb', labelAz: 'Silah Stendi', labelEn: 'Weapon Rack', targetHeightMeters: 1.52 },
  { key: 'herbal-stand', url: './models/external/prop_herbal_market_stand.glb', labelAz: 'Bitki & İksir Stendi', labelEn: 'Herbalist Stand', targetHeightMeters: 1.92 },
  { key: 'gold-chest', url: './models/external/prop_treasure_chest_gold.glb', labelAz: 'Qızıl Sandıq', labelEn: 'Gold Loot Chest', targetHeightMeters: 0.74 },
  { key: 'spellbook', url: './models/external/prop_spellbook_leather_tome.glb', labelAz: 'Dəri Sehr Kitabı', labelEn: 'Leather Spellbook', targetHeightMeters: 0.14, defaultY: 0.84 },
  { key: 'chalice', url: './models/external/prop_jeweled_chalice.glb', labelAz: 'Zümrüd Qədəh', labelEn: 'Jeweled Chalice', targetHeightMeters: 0.20, defaultY: 0.84 },
  { key: 'scroll', url: './models/external/prop_ancient_scroll.glb', labelAz: 'Qədim Parşömen', labelEn: 'Ancient Scroll', targetHeightMeters: 0.11, defaultY: 0.84 },
  { key: 'hourglass', url: './models/external/prop_tabletop_hourglass.glb', labelAz: 'Qum Saatı', labelEn: 'Turn Hourglass', targetHeightMeters: 0.23, defaultY: 0.84 },
  { key: 'potion', url: './models/external/prop_purple_potion_flask.glb', labelAz: 'İksir Şüşəsi', labelEn: 'Potion Flask', targetHeightMeters: 0.18, defaultY: 0.84 },
  { key: 'crystals', url: './models/external/prop_arcane_crystals.glb', labelAz: 'Sehrli Kristallar', labelEn: 'Arcane Crystals', targetHeightMeters: 0.22, defaultY: 0.84 },
  { key: 'fig-knight', url: './models/external/fig_knight_miniature.glb', labelAz: 'Cəngavər Fiquru', labelEn: 'Knight Miniature', targetHeightMeters: 0.30, defaultY: 0.86 },
  { key: 'fig-wizard', url: './models/external/fig_wizard_miniature.glb', labelAz: 'Sehrbaz Fiquru', labelEn: 'Wizard Miniature', targetHeightMeters: 0.29, defaultY: 0.86 },
  { key: 'fig-dragon', url: './models/external/fig_dragon_miniature.glb', labelAz: 'Əjdaha Fiquru', labelEn: 'Dragon Miniature', targetHeightMeters: 0.34, defaultY: 0.86 },
  { key: 'boss-spider', url: './models/external/boss_shadow_spider_rigged.glb', labelAz: 'Kölgə Hörümçək (Mini)', labelEn: 'Shadow Spider Mini', targetHeightMeters: 0.15, defaultY: 0.86, playAnimation: 'Idle' },
  { key: 'enemy-goblin', url: './models/external/enemy_goblin_guardian_rigged.glb', labelAz: 'Qoblin Mühafizəçi (Mini)', labelEn: 'Goblin Guardian Mini', targetHeightMeters: 0.29, defaultY: 0.86, playAnimation: 'Idle' },
  { key: 'enemy-skeleton', url: './models/external/enemy_chained_skeleton_rigged.glb', labelAz: 'Zəncirli Skelet (Mini)', labelEn: 'Chained Skeleton Mini', targetHeightMeters: 0.31, defaultY: 0.86, playAnimation: 'Idle' },
];

const STORAGE_KEY = 'misty_realms_timber_lobby_layout_v11';

/**
 * Millimeter-aligned Grand Lobby Tavern arrangement matching `timber_lobby_master.glb`:
 * - Main hall floor: X = [-7.5 .. +7.5], Z = [-5.1 (back partition wall) .. +9.87 (front double doors)].
 * - Ground-floor guest rooms behind Door_Room_01 (X=-4.52..-3.29) & Door_Room_02 (X=+3.29..+4.52): Z = [-10.0 .. -5.2].
 * - Right staircase runs at X = [+4.85 .. +7.20], Z = [-2.96 .. +3.12] — kept completely clear!
 * - All 3 gameplay tables stay clearly visible in a spacious symmetrical formation.
 */
export const DEFAULT_TAVERN_ITEMS: TavernPlacedItem[] = [
  // --- Hearth (flush on left stone chimney wall X = -6.82), Center L-Bar & Backbar Wall (Z = -4.96) ---
  {
    id: 'fireplace',
    url: './models/tavern_fireplace.glb',
    labelAz: 'Daş Kamin',
    labelEn: 'Stone Fireplace',
    position: [-6.82, 0, 2.05],
    rotationY: Math.PI / 2,
    targetHeightMeters: 3.05,
  },
  {
    id: 'bar-counter',
    url: './models/tavern_bar_counter.glb',
    labelAz: 'L-Bar Stolu',
    labelEn: 'L-Bar Counter',
    position: [0.0, 0, -3.38],
    rotationY: 0,
    targetHeightMeters: 1.14,
  },
  {
    id: 'backbar-shelf',
    url: './models/external/tavern_alchemist_shelf.glb',
    labelAz: 'Arxa Bar İçki & İksir Rəfi',
    labelEn: 'Backbar Alchemist & Drinks Shelf',
    position: [0.0, 1.56, -4.96],
    rotationY: 0,
    targetHeightMeters: 0.88,
  },
  // Bar stools cleanly in front of the bar brass footrail (z = -2.28, zero clipping)
  { id: 'bar-stool-1', url: './models/external/prop_wooden_bar_stool.glb', labelAz: 'Bar Stulu 1', labelEn: 'Bar Stool 1', position: [-0.95, 0, -2.28], rotationY: 0.12, targetHeightMeters: 0.72 },
  { id: 'bar-stool-2', url: './models/external/prop_wooden_bar_stool.glb', labelAz: 'Bar Stulu 2', labelEn: 'Bar Stool 2', position: [0.0, 0, -2.28], rotationY: -0.08, targetHeightMeters: 0.72 },
  { id: 'bar-stool-3', url: './models/external/prop_wooden_bar_stool.glb', labelAz: 'Bar Stulu 3', labelEn: 'Bar Stool 3', position: [0.95, 0, -2.28], rotationY: 0.18, targetHeightMeters: 0.72 },
  // Bar drinks & potions flush on the front wooden countertop (z = -2.75, y = 1.12)
  { id: 'bar-chalice', url: './models/external/prop_jeweled_chalice.glb', labelAz: 'Bar Zümrüd Qədəhi', labelEn: 'Bar Jeweled Chalice', position: [-1.02, 1.12, -2.78], rotationY: 0.25, targetHeightMeters: 0.21 },
  { id: 'bar-tankard-1', url: './models/ale_tankard.glb', labelAz: 'Bar Parçı 1', labelEn: 'Bar Tankard 1', position: [-0.55, 1.12, -2.74], rotationY: 0.5, targetHeightMeters: 0.22 },
  { id: 'bar-crimson-elixir', url: './models/external/prop_crimson_elixir.glb', labelAz: 'Qırmızı Sağlamlıq İksiri', labelEn: 'Crimson Elixir Flask', position: [-0.08, 1.12, -2.78], rotationY: 0.35, targetHeightMeters: 0.25 },
  { id: 'bar-tankard-2', url: './models/ale_tankard.glb', labelAz: 'Bar Parçı 2', labelEn: 'Bar Tankard 2', position: [0.42, 1.12, -2.74], rotationY: -0.7, targetHeightMeters: 0.22 },
  { id: 'bar-ornate-potion', url: './models/external/prop_potion_bottle_ornate.glb', labelAz: 'Nadir İksir Şüşəsi', labelEn: 'Ornate Potion Bottle', position: [0.88, 1.12, -2.78], rotationY: -0.35, targetHeightMeters: 0.25 },
  { id: 'bar-candlestick', url: './models/tavern_candlestick.glb', labelAz: 'Bar Şamdanı', labelEn: 'Bar Candlestick', position: [1.26, 1.12, -2.76], rotationY: 0.2, targetHeightMeters: 0.24 },
  { id: 'bar-barrel-l', url: './models/wooden_barrel.glb', labelAz: 'Bar Çəlləyi (Sol)', labelEn: 'Bar Barrel (Left)', position: [-2.05, 0, -4.15], rotationY: 0.3, targetHeightMeters: 0.94 },
  { id: 'bar-barrel-r', url: './models/wooden_barrel.glb', labelAz: 'Bar Çəlləyi (Sağ)', labelEn: 'Bar Barrel (Right)', position: [2.05, 0, -4.15], rotationY: -0.4, targetHeightMeters: 0.94 },
  { id: 'hearth-cauldron', url: './models/external/prop_iron_cauldron.glb', labelAz: 'Kamin Dəmir Qazanı', labelEn: 'Hearth Iron Cauldron', position: [-6.12, 0, 0.85], rotationY: 0.4, targetHeightMeters: 0.64 },
  { id: 'alchemist-corner-bench', url: './models/external/prop_alchemist_workbench.glb', labelAz: 'Əlkimya & İçki Dəzgahı', labelEn: 'Alchemist Corner Bench', position: [-6.68, 0, -1.55], rotationY: Math.PI / 2, targetHeightMeters: 1.52 },

  // --- Chandelier & Mounted Wall Lanterns (Flush on timber_lobby_master.glb walls) ---
  {
    id: 'chandelier',
    url: './models/tavern_iron_chandelier.glb',
    labelAz: 'Dəmir Çilçıraq',
    labelEn: 'Iron Chandelier',
    position: [0.0, 5.42, 2.2],
    rotationY: 0,
    targetHeightMeters: 2.20,
  },
  { id: 'lantern-back-l', url: './models/tavern_wall_lantern.glb', labelAz: 'Divar Fənəri (Bar Sol)', labelEn: 'Wall Lantern (Bar Left)', position: [-1.85, 2.52, -4.96], rotationY: 0, targetHeightMeters: 0.52 },
  { id: 'lantern-back-r', url: './models/tavern_wall_lantern.glb', labelAz: 'Divar Fənəri (Bar Sağ)', labelEn: 'Wall Lantern (Bar Right)', position: [1.85, 2.52, -4.96], rotationY: 0, targetHeightMeters: 0.52 },
  { id: 'lantern-left-1', url: './models/tavern_wall_lantern.glb', labelAz: 'Divar Fənəri (Sol Sütun)', labelEn: 'Wall Lantern (Left Pillar)', position: [-7.35, 2.55, -2.35], rotationY: Math.PI / 2, targetHeightMeters: 0.52 },
  { id: 'lantern-left-2', url: './models/tavern_wall_lantern.glb', labelAz: 'Divar Fənəri (Kamin Yanı)', labelEn: 'Wall Lantern (Hearth Pillar)', position: [-7.35, 2.55, 0.45], rotationY: Math.PI / 2, targetHeightMeters: 0.52 },
  { id: 'lantern-2f-l', url: './models/tavern_wall_lantern.glb', labelAz: '2F Balkon Fənəri (Sol)', labelEn: '2F Balcony Lantern (Left)', position: [-2.15, 5.55, -4.96], rotationY: 0, targetHeightMeters: 0.54 },
  { id: 'lantern-2f-r', url: './models/tavern_wall_lantern.glb', labelAz: '2F Balkon Fənəri (Sağ)', labelEn: '2F Balcony Lantern (Right)', position: [2.15, 5.55, -4.96], rotationY: 0, targetHeightMeters: 0.54 },

  // --- Table 01: Fireside Story & Cards Long Table (Left Wing) ---
  {
    id: 'table-1',
    url: './models/tavern_table_long.glb',
    labelAz: '1-ci Stol (Hekayə və Kartlar)',
    labelEn: 'Table 01 (Story & Cards)',
    position: [-3.90, 0, 3.20],
    rotationY: Math.PI / 2,
    targetHeightMeters: 0.86,
    tableMode: 'story-cards',
  },
  { id: 't1-chair-w1', url: './models/tavern_chair.glb', labelAz: 'Stul (1-ci Stol)', labelEn: 'Chair (Table 1)', position: [-4.95, 0, 2.55], rotationY: Math.PI / 2, targetHeightMeters: 0.96, tableGroup: 'story-cards' },
  { id: 't1-chair-w2', url: './models/tavern_chair.glb', labelAz: 'Stul (1-ci Stol)', labelEn: 'Chair (Table 1)', position: [-4.95, 0, 3.85], rotationY: Math.PI / 2, targetHeightMeters: 0.96, tableGroup: 'story-cards' },
  { id: 't1-chair-e1', url: './models/tavern_chair.glb', labelAz: 'Stul (1-ci Stol)', labelEn: 'Chair (Table 1)', position: [-2.85, 0, 2.55], rotationY: -Math.PI / 2, targetHeightMeters: 0.96, tableGroup: 'story-cards' },
  { id: 't1-chair-e2', url: './models/tavern_chair.glb', labelAz: 'Stul (1-ci Stol)', labelEn: 'Chair (Table 1)', position: [-2.85, 0, 3.85], rotationY: -Math.PI / 2, targetHeightMeters: 0.96, tableGroup: 'story-cards' },
  { id: 't1-candlestick', url: './models/tavern_candlestick.glb', labelAz: '1-ci Stol Şamdanı', labelEn: 'Table 1 Candlestick', position: [-3.90, 0.855, 3.20], rotationY: 0.15, targetHeightMeters: 0.24, parentTableMode: 'story-cards' },
  { id: 't1-scroll', url: './models/external/prop_ancient_scroll.glb', labelAz: 'Hekayə Parşömeni', labelEn: 'Story Scroll', position: [-3.82, 0.855, 3.82], rotationY: 0.45, targetHeightMeters: 0.11, parentTableMode: 'story-cards' },
  { id: 't1-hourglass', url: './models/external/prop_tabletop_hourglass.glb', labelAz: 'Növbə Qum Saatı', labelEn: 'Turn Hourglass', position: [-4.02, 0.855, 2.54], rotationY: 0.3, targetHeightMeters: 0.23, parentTableMode: 'story-cards' },
  { id: 't1-tankard', url: './models/ale_tankard.glb', labelAz: '1-ci Stol Parçı', labelEn: 'Table 1 Tankard', position: [-3.62, 0.855, 2.60], rotationY: -0.6, targetHeightMeters: 0.21, parentTableMode: 'story-cards' },

  // --- Table 02: Center Grand Long Table (DM Throne at Head + 3 Hero Chairs Side-by-Side) ---
  {
    id: 'table-2',
    url: './models/tavern_table_long.glb',
    labelAz: '2-ci Stol (Arena & Döyüş Masası)',
    labelEn: 'Table 02 (Arena & Combat Table)',
    position: [-0.15, 0, 2.45],
    rotationY: 0,
    targetHeightMeters: 0.86,
    tableMode: 'figurine-map',
  },
  {
    id: 'dm-throne',
    url: './models/tavern_dm_throne.glb',
    labelAz: 'DM Taxtı',
    labelEn: 'DM Throne',
    position: [-0.15, 0, 1.35],
    rotationY: 0,
    targetHeightMeters: 1.72,
  },
  { id: 't2-chair-1', url: './models/tavern_chair.glb', labelAz: 'Qəhrəman Stulu 1', labelEn: 'Hero Chair 1', position: [-1.05, 0, 3.48], rotationY: Math.PI, targetHeightMeters: 0.96, tableGroup: 'figurine-map' },
  { id: 't2-chair-2', url: './models/tavern_chair.glb', labelAz: 'Qəhrəman Stulu 2', labelEn: 'Hero Chair 2', position: [-0.15, 0, 3.48], rotationY: Math.PI, targetHeightMeters: 0.96, tableGroup: 'figurine-map' },
  { id: 't2-chair-3', url: './models/tavern_chair.glb', labelAz: 'Qəhrəman Stulu 3', labelEn: 'Hero Chair 3', position: [0.75, 0, 3.48], rotationY: Math.PI, targetHeightMeters: 0.96, tableGroup: 'figurine-map' },
  { id: 't2-scroll-map', url: './models/external/prop_ancient_scroll.glb', labelAz: 'Taktiki Döyüş Xəritəsi', labelEn: 'Tactical Map Scroll', position: [-0.15, 0.855, 2.45], rotationY: 0.04, targetHeightMeters: 0.10, parentTableMode: 'figurine-map' },
  { id: 't2-crystals-terrain', url: './models/external/prop_arcane_crystals.glb', labelAz: 'Sehrli Kristallar', labelEn: 'Arcane Crystals', position: [-1.10, 0.855, 2.35], rotationY: 0.4, targetHeightMeters: 0.21, parentTableMode: 'figurine-map' },
  { id: 't2-potion', url: './models/external/prop_purple_potion_flask.glb', labelAz: 'DM İksiri', labelEn: 'DM Elixir Flask', position: [-0.86, 0.855, 2.62], rotationY: 0.2, targetHeightMeters: 0.17, parentTableMode: 'figurine-map' },
  { id: 't2-candlestick', url: './models/tavern_candlestick.glb', labelAz: '2-ci Stol Şamdanı', labelEn: 'Table 2 Candlestick', position: [0.82, 0.855, 2.38], rotationY: 0, targetHeightMeters: 0.23, parentTableMode: 'figurine-map' },
  { id: 't2-chalice', url: './models/external/prop_jeweled_chalice.glb', labelAz: 'Qədəh', labelEn: 'Jeweled Chalice', position: [0.60, 0.855, 2.64], rotationY: -0.35, targetHeightMeters: 0.19, parentTableMode: 'figurine-map' },

  // --- Table 03: Right Wing DM Seed World Builder Long Table (Generous Staircase Clearance) ---
  {
    id: 'table-3',
    url: './models/tavern_table_long.glb',
    labelAz: '3-cü Stol (DM Dünya Qurucusu)',
    labelEn: 'Table 03 (DM World Builder)',
    position: [2.95, 0, 3.20],
    rotationY: Math.PI / 2,
    targetHeightMeters: 0.86,
    tableMode: 'living-world',
  },
  { id: 't3-chair-w1', url: './models/tavern_chair.glb', labelAz: 'Stul (3-cü Stol)', labelEn: 'Chair (Table 3)', position: [1.92, 0, 2.55], rotationY: Math.PI / 2, targetHeightMeters: 0.96, tableGroup: 'living-world' },
  { id: 't3-chair-w2', url: './models/tavern_chair.glb', labelAz: 'Stul (3-cü Stol)', labelEn: 'Chair (Table 3)', position: [1.92, 0, 3.85], rotationY: Math.PI / 2, targetHeightMeters: 0.96, tableGroup: 'living-world' },
  { id: 't3-chair-e1', url: './models/tavern_chair.glb', labelAz: 'Stul (3-cü Stol)', labelEn: 'Chair (Table 3)', position: [3.98, 0, 3.20], rotationY: -Math.PI / 2, targetHeightMeters: 0.96, tableGroup: 'living-world' },
  { id: 't3-tome', url: './models/external/prop_spellbook_leather_tome.glb', labelAz: 'Dəri Sehr Kitabı', labelEn: 'Leather Spellbook', position: [2.90, 0.855, 2.70], rotationY: -0.45, targetHeightMeters: 0.15, parentTableMode: 'living-world' },
  { id: 't3-crystals', url: './models/external/prop_arcane_crystals.glb', labelAz: 'Portal Kristalları', labelEn: 'World Portal Crystals', position: [3.00, 0.855, 3.26], rotationY: 0.7, targetHeightMeters: 0.25, parentTableMode: 'living-world' },
  { id: 't3-hourglass', url: './models/external/prop_tabletop_hourglass.glb', labelAz: 'Dünya Qum Saatı', labelEn: 'World Chronometer', position: [2.86, 0.855, 3.80], rotationY: 0.4, targetHeightMeters: 0.22, parentTableMode: 'living-world' },

  // --- Grounded Tavern Hall Corners & Furnished Openable Guest Rooms ---
  { id: 'barrel-nw-1', url: './models/wooden_barrel.glb', labelAz: 'Çəllək', labelEn: 'Barrel', position: [-6.68, 0, -4.15], rotationY: 0.35, targetHeightMeters: 0.94 },
  { id: 'barrel-nw-2', url: './models/wooden_barrel.glb', labelAz: 'Çəllək', labelEn: 'Barrel', position: [-5.78, 0, -4.22], rotationY: -0.25, targetHeightMeters: 0.94 },
  { id: 'crate-nw-1', url: './models/wooden_crate.glb', labelAz: 'Anbar Yeşiyi', labelEn: 'Supply Crate', position: [-6.68, 0, -3.12], rotationY: 0.22, targetHeightMeters: 0.78 },
  { id: 'crate-nw-2', url: './models/wooden_crate.glb', labelAz: 'Üst Yeşik', labelEn: 'Stacked Crate', position: [-6.66, 0.78, -3.15], rotationY: -0.35, targetHeightMeters: 0.60 },

  // Under-stair & back-right chests
  { id: 'gold-chest-ne', url: './models/external/prop_treasure_chest_gold.glb', labelAz: 'Qızıl Xəzinə Sandığı', labelEn: 'Gold Treasure Chest', position: [4.65, 0, -4.22], rotationY: 0, targetHeightMeters: 0.74 },

  // Openable Ground-Floor Guest Room Beds (behind Door_Room_01 & Door_Room_02)
  { id: 'guest-bed-1', url: './models/tavern_bed.glb', labelAz: 'Qonaq Otağı Yatağı (Sol)', labelEn: 'Guest Room Bed (West)', position: [-5.65, 0, -8.10], rotationY: Math.PI / 2, targetHeightMeters: 1.05 },
  { id: 'guest-bed-2', url: './models/tavern_bed.glb', labelAz: 'Qonaq Otağı Yatağı (Sağ)', labelEn: 'Guest Room Bed (East)', position: [5.65, 0, -8.10], rotationY: -Math.PI / 2, targetHeightMeters: 1.05 },

  // South Entrance & Hearth Guard Corners (Z = +8.8..+9.2, clear of Door_Entry_L/R)
  { id: 'barrel-se-1', url: './models/wooden_barrel.glb', labelAz: 'Giriş Çəlləyi', labelEn: 'Entry Barrel', position: [5.25, 0, 8.75], rotationY: 0.4, targetHeightMeters: 0.94 },
  { id: 'chest-se', url: './models/wooden_chest.glb', labelAz: 'Səyyah Sandığı', labelEn: 'Traveler Chest', position: [4.15, 0, 8.85], rotationY: Math.PI - 0.15, targetHeightMeters: 0.66 },
  { id: 'weapon-rack-sw', url: './models/tavern_weapon_rack.glb', labelAz: 'Silah Stendi', labelEn: 'Weapon Rack', position: [-5.25, 0, 8.95], rotationY: Math.PI, targetHeightMeters: 1.52 },
  { id: 'armor-sw', url: './models/tavern_armor_stand.glb', labelAz: 'Giriş Zirehi', labelEn: 'Entry Armor Stand', position: [-6.55, 0, 7.95], rotationY: Math.PI / 3, targetHeightMeters: 1.90 },
  { id: 'barrel-hearth', url: './models/wooden_barrel.glb', labelAz: 'Kamin Çəlləyi', labelEn: 'Hearthside Barrel', position: [-6.55, 0, 4.45], rotationY: 0.15, targetHeightMeters: 0.90 },
];

function loadSavedItems(): TavernPlacedItem[] {
  if (typeof window === 'undefined') return DEFAULT_TAVERN_ITEMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TAVERN_ITEMS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return DEFAULT_TAVERN_ITEMS;
}

function persistItems(items: TavernPlacedItem[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

interface TavernLayoutState {
  items: TavernPlacedItem[];
  editMode: boolean;
  selectedItemId: string | null;
  hoveredItemId: string | null;
  isDraggingItem: boolean;
  showAddCatalog: boolean;
  /** Keep all 3 tables visible by default in the lobby so returning from any mode never hides other tables */
  focusSingleTable: boolean;
  openDoors: Record<TavernDoorId, boolean>;
  setEditMode: (edit: boolean) => void;
  setFocusSingleTable: (focus: boolean) => void;
  selectItem: (id: string | null) => void;
  setHoveredItem: (id: string | null) => void;
  setIsDraggingItem: (dragging: boolean) => void;
  setShowAddCatalog: (show: boolean) => void;
  moveItem: (id: string, pos: [number, number, number]) => void;
  rotateItem: (id: string, deltaRad: number) => void;
  setItemElevation: (id: string, y: number) => void;
  scaleItemHeight: (id: string, deltaMeters: number) => void;
  duplicateItem: (id: string) => void;
  deleteItem: (id: string) => void;
  addItemFromCatalog: (entry: AddableCatalogEntry) => void;
  resetDefaultLayout: () => void;
  toggleDoor: (doorId: TavernDoorId) => void;
  setDoorOpen: (doorId: TavernDoorId, open: boolean) => void;
  setFrontDoorsOpen: (open: boolean) => void;
  timeOfDay: TimeOfDay;
  toggleTimeOfDay: () => void;
  setTimeOfDay: (t: TimeOfDay) => void;
}

export const useTavernLayoutStore = create<TavernLayoutState>((set) => ({
  items: loadSavedItems(),
  editMode: false,
  selectedItemId: null,
  hoveredItemId: null,
  isDraggingItem: false,
  showAddCatalog: false,
  focusSingleTable: false,
  openDoors: {
    Door_Entry_L: false,
    Door_Entry_R: false,
    Door_Room_01: false,
    Door_Room_02: false,
    Door_Room_03: false,
    Door_Room_04: false,
    Door_Room_05: false,
  },
  timeOfDay: 'day',
  setEditMode: (editMode) =>
    set((s) => ({
      editMode,
      selectedItemId: editMode ? s.selectedItemId : null,
      isDraggingItem: false,
      showAddCatalog: false,
    })),
  setFocusSingleTable: (focusSingleTable) => set({ focusSingleTable }),
  selectItem: (selectedItemId) => set({ selectedItemId }),
  setHoveredItem: (hoveredItemId) => set({ hoveredItemId }),
  setIsDraggingItem: (isDraggingItem) => set({ isDraggingItem }),
  setShowAddCatalog: (showAddCatalog) => set({ showAddCatalog }),
  moveItem: (id, pos) =>
    set((s) => {
      const next = s.items.map((it) => (it.id === id ? { ...it, position: pos } : it));
      persistItems(next);
      return { items: next };
    }),
  rotateItem: (id, deltaRad) =>
    set((s) => {
      const next = s.items.map((it) =>
        it.id === id ? { ...it, rotationY: it.rotationY + deltaRad } : it
      );
      persistItems(next);
      return { items: next };
    }),
  setItemElevation: (id, y) =>
    set((s) => {
      const clampedY = Math.max(0, Math.min(6.5, Number(y.toFixed(2))));
      const next = s.items.map((it) =>
        it.id === id
          ? { ...it, position: [it.position[0], clampedY, it.position[2]] as [number, number, number] }
          : it
      );
      persistItems(next);
      return { items: next };
    }),
  scaleItemHeight: (id, deltaMeters) =>
    set((s) => {
      const next = s.items.map((it) =>
        it.id === id
          ? {
              ...it,
              targetHeightMeters: Math.max(0.08, Math.min(4.5, Number((it.targetHeightMeters + deltaMeters).toFixed(2)))),
            }
          : it
      );
      persistItems(next);
      return { items: next };
    }),
  duplicateItem: (id) =>
    set((s) => {
      const src = s.items.find((it) => it.id === id);
      if (!src) return s;
      const newId = `${src.id}-copy-${Date.now().toString(36).slice(-4)}`;
      const copy: TavernPlacedItem = {
        ...src,
        id: newId,
        tableMode: undefined,
        position: [
          Math.min(6.8, Number((src.position[0] + 0.65).toFixed(2))),
          src.position[1],
          Math.min(9.0, Number((src.position[2] + 0.45).toFixed(2))),
        ],
      };
      const next = [...s.items, copy];
      persistItems(next);
      return { items: next, selectedItemId: newId };
    }),
  deleteItem: (id) =>
    set((s) => {
      const next = s.items.filter((it) => it.id !== id);
      persistItems(next);
      return {
        items: next,
        selectedItemId: s.selectedItemId === id ? null : s.selectedItemId,
      };
    }),
  addItemFromCatalog: (entry) =>
    set((s) => {
      const newId = `${entry.key}-${Date.now().toString(36).slice(-4)}`;
      const item: TavernPlacedItem = {
        id: newId,
        url: entry.url,
        labelAz: entry.labelAz,
        labelEn: entry.labelEn,
        position: [0.0, entry.defaultY ?? 0, 3.2],
        rotationY: 0,
        targetHeightMeters: entry.targetHeightMeters,
        playAnimation: entry.playAnimation,
      };
      const next = [...s.items, item];
      persistItems(next);
      return { items: next, selectedItemId: newId, showAddCatalog: false };
    }),
  resetDefaultLayout: () => {
    persistItems(DEFAULT_TAVERN_ITEMS);
    set({ items: DEFAULT_TAVERN_ITEMS, selectedItemId: null });
  },
  toggleDoor: (doorId) =>
    set((s) => ({
      openDoors: {
        ...s.openDoors,
        [doorId]: !s.openDoors[doorId],
      },
    })),
  setDoorOpen: (doorId, open) =>
    set((s) => (s.openDoors[doorId] === open ? s : { openDoors: { ...s.openDoors, [doorId]: open } })),
  setFrontDoorsOpen: (open) =>
    set((s) => ({
      openDoors: {
        ...s.openDoors,
        Door_Entry_L: open,
        Door_Entry_R: open,
      },
    })),
  toggleTimeOfDay: () =>
    set((s) => {
      const next: TimeOfDay = s.timeOfDay === 'day' ? 'night' : 'day';
      useLandingStore.getState().setTavernTimeOfDay?.(next);
      return { timeOfDay: next };
    }),
  setTimeOfDay: (t) => {
    useLandingStore.getState().setTavernTimeOfDay?.(t);
    set({ timeOfDay: t });
  },
}));

/** Isolated minimal layout store instance (used by physics unit tests and secondary scenes). */
export function createTavernLayoutStore() {
  const closedDoors = (): Record<TavernDoorId, boolean> => {
    const out = {} as Record<TavernDoorId, boolean>;
    for (const id of TAVERN_DOOR_IDS) out[id] = false;
    return out;
  };
  const initializer: StateCreator<TavernLayoutStoreState> = (set) => ({
    openDoors: closedDoors(),
    timeOfDay: 'day',
    toggleDoor: (doorId) =>
      set((s) => ({ openDoors: { ...s.openDoors, [doorId]: !s.openDoors[doorId] } })),
    setDoorOpen: (doorId, open) =>
      set((s) => (s.openDoors[doorId] === open ? s : { openDoors: { ...s.openDoors, [doorId]: open } })),
    toggleTimeOfDay: () => set((s) => ({ timeOfDay: s.timeOfDay === 'day' ? 'night' : 'day' })),
    setTimeOfDay: (t) => set({ timeOfDay: t }),
  });
  return createStore<TavernLayoutStoreState>()(initializer);
}
