import vaultJson from './conceptImageVault.json';
import type { ModularBlockType } from '../engine/modularBuilding';

/**
 * Maps `.glb` asset URLs, Tavern Catalog keys, and Modular Block types to verified
 * concept-art preview thumbnails from `/public/concept-3d/` so players & DMs can pick
 * furniture, props, and building blocks visually instead of reading plain text lists.
 */

interface VaultRecord {
  id: string;
  imageUrl: string;
  targetGlb?: string;
  fileName: string;
}

const VAULT_ITEMS = vaultJson as VaultRecord[];

const GLB_PATH_TO_IMAGE: Record<string, string> = {};
for (const entry of VAULT_ITEMS) {
  if (entry.targetGlb && entry.imageUrl) {
    const normalized = entry.targetGlb.replace(/^public\//, './');
    GLB_PATH_TO_IMAGE[normalized] = entry.imageUrl;
  }
}

/** Explicit catalog-key & GLB fallback mapping for items whose GLB filenames differ from concept vault targets */
export const CATALOG_KEY_THUMBNAILS: Record<string, string> = {
  'round-table': './concept-3d/tavern/tavern_table_round.jpg',
  'long-table': './concept-3d/tavern/tavern_table_long.jpg',
  chair: './concept-3d/tavern/tavern_chair.jpg',
  'dm-throne': './concept-3d/tavern/tavern_dm_throne.jpg',
  'bar-counter': './concept-3d/tavern/tavern_bar_counter.jpg',
  fireplace: './concept-3d/tavern/tavern_fireplace.jpg',
  bed: './concept-3d/tavern/tavern_bed.jpg',
  barrel: './concept-3d/props/wooden_barrel.jpg',
  crate: './concept-3d/props/wooden_crate.jpg',
  chest: './concept-3d/props/wooden_chest.jpg',
  'gold-chest': './concept-3d/props/wooden_chest.jpg',
  tankard: './concept-3d/drinks/ale_tankard.jpg',
  'wall-lantern': './concept-3d/modular/wall_sconce_lantern_unlit.jpg',
  'backbar-shelf': './concept-3d/tavern/bookshelf_filled.jpg',
  candlestick: './concept-3d/props/brass_candlestick.jpg',
  'tavern-exterior': './concept-3d/blueprints/lobby_tavern_exterior_front.jpg',
  'tavern-interior': './concept-3d/blueprints/blueprint_tavern_interior_furnished.jpg',
};

/** Modular block type -> real concept-3d preview image */
export const MODULAR_BLOCK_THUMBNAILS: Partial<Record<ModularBlockType, string>> = {
  mod_wall_solid: './concept-3d/modular/wall_hybrid_stone_wood.png',
  mod_wall_stone_3d: './concept-3d/modular/wall_solid_stone.png',
  mod_wall_wood_3d: './concept-3d/modular/wall_solid_wood.png',
  mod_wall_hybrid_3d: './concept-3d/modular/wall_hybrid_stone_wood.png',
  mod_wall_plaster_3d: './concept-3d/modular/wall_solid_plaster_timber.png',
  mod_wall_window_3d: './concept-3d/modular/wall_window_opening.png',
  mod_wall_door_3d: './concept-3d/modular/wall_door_opening.png',
  mod_wall_door_single: './concept-3d/modular/wall_door_single_frame_2x4.jpg',
  mod_wall_door_double: './concept-3d/modular/wall_door_double_frame_4x4.jpg',
  mod_wall_door_arched: './concept-3d/modular/frame_door_arched.jpg',
  mod_wall_window: './concept-3d/modular/wall_window_frame_2x4.jpg',
  mod_wall_archway: './concept-3d/modular/wall_archway_2x4.jpg',
  mod_corner_stone: './concept-3d/modular/corner_joiner_stone.png',
  mod_corner_wood: './concept-3d/modular/corner_joiner_wood.png',
  mod_corner_hybrid: './concept-3d/modular/corner_joiner_hybrid.png',
  mod_floor_tile: './concept-3d/modular/floor_wood_planks_2x2.png',
  mod_floor_wood_3d: './concept-3d/modular/floor_wood_planks_2x2.png',
  mod_floor_stone_3d: './concept-3d/modular/floor_stone_cobble_2x2.png',
  mod_floor_ceiling_dual: './concept-3d/modular/ceiling_floor_dual_2x2.png',
  mod_ceiling_dual_3d: './concept-3d/modular/ceiling_floor_dual_2x2.png',
  mod_floor_trapdoor: './concept-3d/modular/floor_trapdoor_hatch.jpg',
  mod_roof_slope: './concept-3d/modular/roof_slope_seamless_2x3.png',
  mod_roof_ridge_peak: './concept-3d/modular/roof_ridge_seamless_2m.png',
  mod_roof_gable_end: './concept-3d/modular/roof_gable_wall_triangle.png',
  mod_roof_eave_overhang: './concept-3d/modular/roof_eave_overhang_2m.jpg',
  mod_roof_gable_bargeboard: './concept-3d/modular/roof_gable_bargeboard_2m.jpg',
  mod_roof_dormer: './concept-3d/modular/roof_dormer_window.jpg',
  mod_roof_valley_junction: './concept-3d/modular/roof_valley_junction.jpg',
  mod_chimney_stone: './concept-3d/modular/stone_chimney_heavy.jpg',
  mod_trim_beam: './concept-3d/modular/beam_straight_2m.jpg',
  mod_corbel_brace: './concept-3d/modular/corbel_brace_curved.jpg',
  mod_iron_joiner_plate: './concept-3d/modular/iron_joiner_plate.jpg',
  mod_stone_wainscot: './concept-3d/modular/stone_wainscot_base_2m.jpg',
  mod_blacksmith_anvil_station: './concept-3d/props/prop_blacksmith_anvil.jpg',
  mod_bridge_segment: './concept-3d/modular/bridge_segment_2x2.jpg',
  mod_castle_battlement: './concept-3d/modular/castle_battlement_2x15.jpg',
};

/** Styled icon/category badge fallback for newly imported CC0 models without a JPG preview yet */
export interface VisualFallbackBadge {
  emoji: string;
  accent: string;
  tagAz: string;
  tagEn: string;
}

export const CATALOG_FALLBACK_BADGES: Record<string, VisualFallbackBadge> = {
  chandelier: { emoji: '🕯️', accent: '#f59e0b', tagAz: 'İşıq', tagEn: 'Light' },
  'armor-stand': { emoji: '🛡️', accent: '#94a3b8', tagAz: 'Zireh', tagEn: 'Armor' },
  'weapon-rack': { emoji: '⚔️', accent: '#cbd5e1', tagAz: 'Silah', tagEn: 'Arms' },
  spellbook: { emoji: '📖', accent: '#a855f7', tagAz: 'Sehr', tagEn: 'Arcane' },
  chalice: { emoji: '🏆', accent: '#10b981', tagAz: 'Qədəh', tagEn: 'Relic' },
  scroll: { emoji: '📜', accent: '#eab308', tagAz: 'Yazı', tagEn: 'Lore' },
  hourglass: { emoji: '⏳', accent: '#f59e0b', tagAz: 'Zaman', tagEn: 'Timer' },
  potion: { emoji: '🧪', accent: '#c084fc', tagAz: 'İksir', tagEn: 'Alchemy' },
  crystals: { emoji: '💎', accent: '#38bdf8', tagAz: 'Kristal', tagEn: 'Crystal' },
  'fig-knight': { emoji: '♞', accent: '#60a5fa', tagAz: 'Fiqur', tagEn: 'Hero' },
  'fig-wizard': { emoji: '🧙', accent: '#a78bfa', tagAz: 'Fiqur', tagEn: 'Hero' },
  'fig-dragon': { emoji: '🐉', accent: '#f87171', tagAz: 'Fiqur', tagEn: 'Boss' },
  'boss-spider': { emoji: '🕷️', accent: '#c084fc', tagAz: 'Rig Boss', tagEn: 'Rig Boss' },
  'enemy-goblin': { emoji: '👹', accent: '#4ade80', tagAz: 'Rig Düşmən', tagEn: 'Rig Mob' },
  'enemy-skeleton': { emoji: '💀', accent: '#94a3b8', tagAz: 'Rig Düşmən', tagEn: 'Rig Mob' },
  'herbal-stand': { emoji: '🌿', accent: '#34d399', tagAz: 'Bazar', tagEn: 'Market' },
  'bar-stool': { emoji: '🪑', accent: '#d97706', tagAz: 'Bar Stulu', tagEn: 'Stool' },
  cauldron: { emoji: '🍲', accent: '#64748b', tagAz: 'Qazan', tagEn: 'Hearth' },
  'alchemist-bench': { emoji: '⚗️', accent: '#a855f7', tagAz: 'Əlkimya', tagEn: 'Alchemy' },
  anvil: { emoji: '⚒️', accent: '#94a3b8', tagAz: 'Dəmirçi', tagEn: 'Forge' },
  'crimson-elixir': { emoji: '🧪', accent: '#ef4444', tagAz: 'İksir', tagEn: 'Elixir' },
  'ornate-potion': { emoji: '🏺', accent: '#38bdf8', tagAz: 'İksir', tagEn: 'Potion' },
};

/**
 * Resolves a verified concept thumbnail URL for a catalog key or `.glb` path.
 * Returns `null` when no dedicated image exists so the UI renders a clean VisualFallbackBadge.
 */
export function resolveAssetThumbnail(keyOrUrl: string, fallbackUrl?: string): string | null {
  if (CATALOG_KEY_THUMBNAILS[keyOrUrl]) {
    return CATALOG_KEY_THUMBNAILS[keyOrUrl];
  }
  const normalized = keyOrUrl.replace(/^public\//, './');
  if (GLB_PATH_TO_IMAGE[normalized]) {
    return GLB_PATH_TO_IMAGE[normalized];
  }
  if (fallbackUrl) {
    const normFallback = fallbackUrl.replace(/^public\//, './');
    if (GLB_PATH_TO_IMAGE[normFallback]) {
      return GLB_PATH_TO_IMAGE[normFallback];
    }
  }
  return null;
}

export function resolveModularBlockThumbnail(blockType: ModularBlockType): string | null {
  return MODULAR_BLOCK_THUMBNAILS[blockType] ?? null;
}
