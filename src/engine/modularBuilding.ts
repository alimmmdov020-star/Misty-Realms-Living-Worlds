import { BUILDING_THEME_PRESETS } from '../scene/modularTextures';

/**
 * Misty Realms — 2-Layer Modular Building Engine (Pure Spec & Logic)
 *
 * Synced 100% with `tavernShellSpec.ts` and the Google AI Studio Master Handoff:
 * - 1 unit = 1 meter
 * - Horizontal grid snap = 2.0m x 2.0m
 * - Wall thickness = 0.30m
 * - Ground floor height = 4.0m (Y: 0 -> 4.0), Upper floors = 3.6m (Y: 4.0 -> 7.6)
 * - Layer 1 (Base Structure): clean multi-face geometry with independent inner/outer/top/bottom/trim
 *   512x512 seamless textures (0 Meshy credits, 0 seam gaps, unlimited architectural styles).
 * - Layer 2 (Snap-On Meshy .GLB): frames, pillars, timber beams, doors, windows, stairs, railings,
 *   trapdoors, bridges, and battlements auto-mounted via AssetModelLoader with zero-crash fallbacks.
 */

export const MODULAR_GRID_SIZE = 2.0;
export const MODULAR_WALL_THICKNESS = 0.3;
export const MODULAR_GROUND_FLOOR_HEIGHT = 4.0;
export const MODULAR_UPPER_FLOOR_HEIGHT = 3.6;

export type ModularBlockType =
  | 'mod_wall_solid'
  | 'mod_wall_stone_3d'
  | 'mod_wall_wood_3d'
  | 'mod_wall_hybrid_3d'
  | 'mod_wall_plaster_3d'
  | 'mod_wall_window_3d'
  | 'mod_wall_door_3d'
  | 'mod_wall_door_single'
  | 'mod_wall_door_double'
  | 'mod_wall_door_arched'
  | 'mod_wall_window'
  | 'mod_wall_archway'
  | 'mod_corner_stone'
  | 'mod_corner_wood'
  | 'mod_corner_hybrid'
  | 'mod_floor_tile'
  | 'mod_floor_wood_3d'
  | 'mod_floor_stone_3d'
  | 'mod_ceiling_tile'
  | 'mod_floor_ceiling_dual'
  | 'mod_ceiling_dual_3d'
  | 'mod_stair_flight'
  | 'mod_stair_wall_grand'
  | 'mod_railing_balcony'
  | 'mod_roof_slope'
  | 'mod_roof_ridge_peak'
  | 'mod_roof_eave_overhang'
  | 'mod_roof_gable_bargeboard'
  | 'mod_roof_valley_junction'
  | 'mod_roof_truss_aframe'
  | 'mod_roof_gable_end'
  | 'mod_roof_dormer'
  | 'mod_pillar_corner'
  | 'mod_trim_beam'
  | 'mod_corbel_brace'
  | 'mod_iron_joiner_plate'
  | 'mod_stone_wainscot'
  | 'mod_chimney_stone'
  | 'mod_porch_entrance_arch'
  | 'mod_attic_crane_hoist'
  | 'mod_forge_furnace'
  | 'mod_blacksmith_anvil_station'
  | 'mod_tool_rack_ingots'
  | 'mod_runic_forge_altar'
  | 'mod_runestone_pedestal'
  | 'mod_rune_workbench'
  | 'mod_market_porch_awning'
  | 'mod_armor_weapon_rack'
  | 'mod_emporium_curio_counter'
  | 'mod_wall_sconce_lantern'
  | 'mod_floor_trapdoor'
  | 'mod_bridge_segment'
  | 'mod_castle_battlement';

export type AssetLicenseSource =
  | 'own_private'
  | 'blender_custom'
  | 'external_cc0'
  | 'external_meshy_ccby';

export interface PlacedGlbPropBlueprint {
  instanceId: string;
  assetId: string;
  url: string;
  targetHeightMeters: number;
  position: [number, number, number];
  rotationY: 0 | 90 | 180 | 270;
  source: AssetLicenseSource;
  recolorTint?: string;
  playAnimation?: string | boolean;
}

export type ModularInsertState = 'closed' | 'open' | 'locked' | 'broken';
export type WallDamageState = 'intact' | 'cracked' | 'rubble';
export type FaceTargetSlot = 'all' | 'inner' | 'outer' | 'top' | 'bottom' | 'trim';

export interface ModularBlockFaceTextures {
  inner?: string;
  outer?: string;
  top?: string;
  bottom?: string;
  trim?: string;
}

export interface ModularBlockFaceTints {
  inner?: string;
  outer?: string;
  accent?: string;
}

export interface ModularBlockInsert {
  insertId: string;
  state: ModularInsertState;
}

export interface ModularBlockInstance {
  id: string;
  blockType: ModularBlockType;
  /** [gridX, floorIndex (0 = 1F, 1 = 2F, 2 = Roof), gridZ] */
  gridPos: [number, number, number];
  /** Optional vertical meter offset (e.g. tiered gable roof slopes climbing to the ridge) */
  elevationOffset?: number;
  /** Optional width span in 2m grid tiles for wide structural pieces like gable end walls */
  spanTilesOverride?: number;
  rotationY: 0 | 90 | 180 | 270;
  faceTextures: ModularBlockFaceTextures;
  faceTints?: ModularBlockFaceTints;
  insert?: ModularBlockInsert;
  hp?: number;
  damageState?: WallDamageState;
}

export interface ModularBlockCatalogDef {
  type: ModularBlockType;
  layer: 'structure' | 'trim-and-special';
  label: { en: string; az: string };
  shortLabel: { en: string; az: string };
  /** Grid width span in tiles (e.g. double door = 2 tiles = 4.0m) */
  spanTiles: 1 | 2;
  defaultInsertId?: string;
  /** Optional Meshy .glb model path for Layer-2 snap-on detail / full piece */
  meshyGlbUrl?: string;
  /** Optional Meshy .glb path for the opening's separate frame trim */
  frameGlbUrl?: string;
  /** Optional Meshy .glb path for the opening's moving door/window leaf */
  insertGlbUrl?: string;
  supportsDamage?: boolean;
  supportsInsertState?: boolean;
}

export const MODULAR_BLOCK_CATALOG: readonly ModularBlockCatalogDef[] = [
  {
    type: 'mod_wall_solid',
    layer: 'structure',
    label: { en: 'Solid Wall (Inner/Outer)', az: 'Düz Divar (İç/Çöl Ayrı)' },
    shortLabel: { en: 'Wall', az: 'Divar' },
    spanTiles: 1,
    supportsDamage: true,
  },
  {
    type: 'mod_wall_stone_3d',
    layer: 'structure',
    label: { en: '3D Sculpted Stone Wall', az: '3D Sırf Daş Divar' },
    shortLabel: { en: '3D Stone', az: '3D Daş' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/wall_solid_stone.glb',
    supportsDamage: true,
  },
  {
    type: 'mod_wall_wood_3d',
    layer: 'structure',
    label: { en: '3D Sculpted Oak Wall', az: '3D Sırf Taxta Divar' },
    shortLabel: { en: '3D Wood', az: '3D Taxta' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/wall_solid_wood.glb',
    supportsDamage: true,
  },
  {
    type: 'mod_wall_hybrid_3d',
    layer: 'structure',
    label: { en: '3D Stone-Base + Timber Wall', az: '3D Altı Daş Üstü Taxta Divar' },
    shortLabel: { en: '3D Hybrid', az: '3D Hibrid' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/wall_hybrid_stone_wood.glb',
    supportsDamage: true,
  },
  {
    type: 'mod_wall_plaster_3d',
    layer: 'structure',
    label: { en: '3D Half-Timber Plaster Wall', az: '3D Suvaq + Taxta Divar' },
    shortLabel: { en: '3D Plaster', az: '3D Suvaq' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/wall_solid_plaster_timber.glb',
    supportsDamage: true,
  },
  {
    type: 'mod_wall_window_3d',
    layer: 'structure',
    label: { en: '3D Hollow Window Wall', az: '3D Pəncərəli Divar' },
    shortLabel: { en: '3D Win Wall', az: '3D Pəncərə' },
    spanTiles: 1,
    defaultInsertId: 'ins_window_casement',
    meshyGlbUrl: './models/modular/wall_window_opening.glb',
    insertGlbUrl: './models/modular/inserts/window_leaded_glass.glb',
    supportsInsertState: true,
  },
  {
    type: 'mod_wall_door_3d',
    layer: 'structure',
    label: { en: '3D Hollow Doorway Wall', az: '3D Qapılı Divar' },
    shortLabel: { en: '3D Door Wall', az: '3D Qapılı' },
    spanTiles: 1,
    defaultInsertId: 'ins_door_interior_leaf',
    meshyGlbUrl: './models/modular/wall_door_opening.glb',
    insertGlbUrl: './models/modular/inserts/door_rect_wooden.glb',
    supportsInsertState: true,
  },
  {
    type: 'mod_corner_stone',
    layer: 'trim-and-special',
    label: { en: '3D Stone 90° Corner Joiner', az: '3D Daş Künc Bitişdirici' },
    shortLabel: { en: 'Stone Corner', az: 'Daş Künc' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/corner_joiner_stone.glb',
  },
  {
    type: 'mod_corner_wood',
    layer: 'trim-and-special',
    label: { en: '3D Oak 90° Corner Joiner', az: '3D Taxta Künc Bitişdirici' },
    shortLabel: { en: 'Wood Corner', az: 'Taxta Künc' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/corner_joiner_wood.glb',
  },
  {
    type: 'mod_corner_hybrid',
    layer: 'trim-and-special',
    label: { en: '3D Hybrid 90° Corner Joiner', az: '3D Hibrid Künc Bitişdirici' },
    shortLabel: { en: 'Hybrid Corner', az: 'Hibrid Künc' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/corner_joiner_hybrid.glb',
  },
  {
    type: 'mod_floor_wood_3d',
    layer: 'structure',
    label: { en: '3D Oak Floor Slab (2×2m)', az: '3D Taxta Döşəmə (2×2m)' },
    shortLabel: { en: '3D Oak Flr', az: '3D Taxta Pol' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/floor_wood_planks_2x2.glb',
  },
  {
    type: 'mod_floor_stone_3d',
    layer: 'structure',
    label: { en: '3D Stone Floor Slab (2×2m)', az: '3D Daş Döşəmə (2×2m)' },
    shortLabel: { en: '3D Stn Flr', az: '3D Daş Pol' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/floor_stone_cobble_2x2.glb',
  },
  {
    type: 'mod_ceiling_dual_3d',
    layer: 'structure',
    label: { en: '3D Dual Floor/Ceiling Slab', az: '3D Dual Mərtəbə Paneli' },
    shortLabel: { en: '3D 2F Slab', az: '3D Tavan/Pol' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/ceiling_floor_dual_2x2.glb',
  },
  {
    type: 'mod_wall_door_arched',
    layer: 'structure',
    label: { en: 'Arched Doorway Wall + Door', az: 'Dairəvi Qapılı Divar' },
    shortLabel: { en: 'Arch Door', az: 'Dairəvi Qapı' },
    spanTiles: 1,
    defaultInsertId: 'ins_door_arched_heavy',
    frameGlbUrl: './models/modular/frame_door_arched.glb',
    insertGlbUrl: './models/modular/inserts/door_arched_heavy.glb',
    supportsInsertState: true,
  },
  {
    type: 'mod_wall_door_double',
    layer: 'structure',
    label: { en: 'Double Doorway Entrance (4m)', az: 'Qoşa Qapılı Giriş (4m)' },
    shortLabel: { en: '2× Door', az: 'Qoşa Qapı' },
    spanTiles: 2,
    defaultInsertId: 'ins_door_heavy_leaf',
    insertGlbUrl: './models/modular/inserts/door_rect_wooden.glb',
    supportsInsertState: true,
  },
  {
    type: 'mod_wall_door_single',
    layer: 'structure',
    label: { en: 'Single Doorway Wall (2m)', az: 'Tək Qapılı Divar (2m)' },
    shortLabel: { en: '1× Door', az: 'Tək Qapı' },
    spanTiles: 1,
    defaultInsertId: 'ins_door_interior_leaf',
    frameGlbUrl: './models/modular/frame_door_rect.glb',
    insertGlbUrl: './models/modular/inserts/door_rect_wooden.glb',
    supportsInsertState: true,
  },
  {
    type: 'mod_wall_window',
    layer: 'structure',
    label: { en: 'Window Wall (Open/Break)', az: 'Pəncərəli Divar (Aç/Qır)' },
    shortLabel: { en: 'Window', az: 'Pəncərə' },
    spanTiles: 1,
    defaultInsertId: 'ins_window_casement',
    frameGlbUrl: './models/modular/frame_window_standalone.glb',
    insertGlbUrl: './models/modular/inserts/window_leaded_glass.glb',
    supportsInsertState: true,
  },
  {
    type: 'mod_wall_archway',
    layer: 'structure',
    label: { en: 'Open Stone Archway', az: 'Açıq Tağ Keçid' },
    shortLabel: { en: 'Archway', az: 'Tağ' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/wall_archway_2x4.glb',
  },
  {
    type: 'mod_floor_tile',
    layer: 'structure',
    label: { en: 'Floor Tile (2×2m)', az: 'Yer Plitəsi (2×2m)' },
    shortLabel: { en: 'Floor', az: 'Döşəmə' },
    spanTiles: 1,
  },
  {
    type: 'mod_ceiling_tile',
    layer: 'structure',
    label: { en: 'Ceiling Tile (2×2m)', az: 'Tavan Plitəsi (2×2m)' },
    shortLabel: { en: 'Ceiling', az: 'Tavan' },
    spanTiles: 1,
  },
  {
    type: 'mod_floor_ceiling_dual',
    layer: 'structure',
    label: { en: 'Dual Floor + Ceiling (2F)', az: 'Həm Tavan Həm Yer (2F)' },
    shortLabel: { en: '2F Slab', az: '2F Plitə' },
    spanTiles: 1,
  },
  {
    type: 'mod_stair_flight',
    layer: 'structure',
    label: { en: 'Compact Wooden Staircase (2m)', az: 'Kompakt Taxta Pilləkən (2m)' },
    shortLabel: { en: 'Stairs (2m)', az: 'Pilləkən' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/stair_flight_2x4x4.glb',
  },
  {
    type: 'mod_stair_wall_grand',
    layer: 'structure',
    label: { en: 'Grand Wall-Side Staircase (6m)', az: 'Divar Boyu Böyük Pilləkən (6m)' },
    shortLabel: { en: 'Wall Stairs', az: 'Divar Pilləkəni' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/stair_flight_2x4x4.glb',
  },
  {
    type: 'mod_railing_balcony',
    layer: 'trim-and-special',
    label: { en: 'Balcony Railing / Fence', az: 'Eyvan Məhəccəri / Çit' },
    shortLabel: { en: 'Railing', az: 'Məhəccər' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/railing_balcony_2x1.glb',
  },
  {
    type: 'mod_roof_slope',
    layer: 'structure',
    label: { en: 'Seamless Sloped Roof Panel', az: 'Tikişsiz Dam Yamacı (Yan Taxtasız)' },
    shortLabel: { en: 'Roof', az: 'Dam' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/roof_slope_seamless_2x3.glb',
  },
  {
    type: 'mod_roof_ridge_peak',
    layer: 'structure',
    label: { en: 'Seamless Roof Ridge Cap (2m)', az: 'Tikişsiz Dam Zirvəsi (2m)' },
    shortLabel: { en: 'Ridge Cap', az: 'Dam Zirvəsi' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/roof_ridge_seamless_2m.glb',
  },
  {
    type: 'mod_roof_eave_overhang',
    layer: 'structure',
    label: { en: 'Roof Eave Overhang (2m)', az: 'Dam Saçaq Kənarı (2m)' },
    shortLabel: { en: 'Roof Eave', az: 'Dam Saçağı' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/roof_eave_overhang_2m.glb',
  },
  {
    type: 'mod_roof_gable_bargeboard',
    layer: 'trim-and-special',
    label: { en: 'Carved Roof Gable Bargeboard', az: 'Oyma Dam Üçbucaq Haşiyəsi' },
    shortLabel: { en: 'Gable Trim', az: 'Dam Haşiyə' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/roof_gable_bargeboard_2m.glb',
  },
  {
    type: 'mod_roof_valley_junction',
    layer: 'structure',
    label: { en: '90° Inside Roof Valley', az: '90° Daxili Dam Qovşağı' },
    shortLabel: { en: 'Roof Valley', az: 'Dam Qovşağı' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/roof_valley_junction.glb',
  },
  {
    type: 'mod_roof_truss_aframe',
    layer: 'trim-and-special',
    label: { en: 'A-Frame Timber Roof Truss', az: 'A-Frame Dam Ferması' },
    shortLabel: { en: 'A-Truss', az: 'Dam Ferması' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/roof_truss_aframe.glb',
  },
  {
    type: 'mod_roof_gable_end',
    layer: 'structure',
    label: { en: 'Roof Gable End Wall', az: 'Dam Üçbucaq Divarı (Gable)' },
    shortLabel: { en: 'Gable Wall', az: 'Dam Üçbucağı' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/roof_gable_wall_triangle.glb',
  },
  {
    type: 'mod_roof_dormer',
    layer: 'structure',
    label: { en: 'Roof Dormer Attic Window', az: 'Dam Çardaq Pəncərəsi (Dormer)' },
    shortLabel: { en: 'Dormer', az: 'Çardaq Pən.' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/roof_dormer_window.glb',
  },
  {
    type: 'mod_pillar_corner',
    layer: 'trim-and-special',
    label: { en: 'Corner Timber Pillar (Trim)', az: 'Künc Taxta Dirəyi (Trim)' },
    shortLabel: { en: 'Pillar', az: 'Dirək' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/pillar_timber_corner_04x4.glb',
  },
  {
    type: 'mod_trim_beam',
    layer: 'trim-and-special',
    label: { en: 'Snap-On Timber Beam Trim', az: 'Divar/Tavan Taxta Tiri' },
    shortLabel: { en: 'Beam', az: 'Taxta Tir' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/beam_straight_2m.glb',
  },
  {
    type: 'mod_corbel_brace',
    layer: 'trim-and-special',
    label: { en: 'Curved Oak Corbel Brace', az: 'Əyri Palıd Künc Dayağı' },
    shortLabel: { en: 'Corbel', az: 'Künc Dayağı' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/corbel_brace_curved.glb',
  },
  {
    type: 'mod_iron_joiner_plate',
    layer: 'trim-and-special',
    label: { en: 'Forged Iron Timber Joiner Plate', az: 'Döymə Dəmir Tir Birləşdirici' },
    shortLabel: { en: 'Iron Joiner', az: 'Dəmir Bağ' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/iron_joiner_plate.glb',
  },
  {
    type: 'mod_stone_wainscot',
    layer: 'trim-and-special',
    label: { en: 'Lower Stone Wainscot Base', az: 'Alt Daş Kürsü (Wainscot)' },
    shortLabel: { en: 'Stone Base', az: 'Alt Daş' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/stone_wainscot_base_2m.glb',
  },
  {
    type: 'mod_chimney_stone',
    layer: 'trim-and-special',
    label: { en: 'Heavy Cobblestone Chimney', az: 'Ağır Daş Baca' },
    shortLabel: { en: 'Chimney', az: 'Daş Baca' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/stone_chimney_heavy.glb',
  },
  {
    type: 'mod_porch_entrance_arch',
    layer: 'trim-and-special',
    label: { en: 'Tavern Porch Arch & Sign', az: 'Taverna Giriş Tağı & Lövhə' },
    shortLabel: { en: 'Porch Arch', az: 'Giriş Tağı' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/tavern_entrance_arch_sign.glb',
  },
  {
    type: 'mod_attic_crane_hoist',
    layer: 'trim-and-special',
    label: { en: 'Attic Crane Hoist & Sign', az: 'Çardaq Qaldırıcı & Lövhə' },
    shortLabel: { en: 'Crane Hoist', az: 'Qaldırıcı' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/upper_balcony_hoist.glb',
  },
  {
    type: 'mod_forge_furnace',
    layer: 'trim-and-special',
    label: { en: 'Blacksmith Stone Forge & Bellows', az: 'Dəmirçi Kürəsi & Körük' },
    shortLabel: { en: 'Forge Furnace', az: 'Dəmirçi Kürəsi' },
    spanTiles: 1,
    meshyGlbUrl: './models/custom/blacksmith_forge_furnace.glb',
  },
  {
    type: 'mod_blacksmith_anvil_station',
    layer: 'trim-and-special',
    label: { en: 'Anvil on Stump & Quench Trough', az: 'Zindan & Su Təknəsi' },
    shortLabel: { en: 'Anvil & Trough', az: 'Zindan' },
    spanTiles: 1,
    meshyGlbUrl: './models/custom/blacksmith_anvil_trough.glb',
  },
  {
    type: 'mod_tool_rack_ingots',
    layer: 'trim-and-special',
    label: { en: 'Smithy Tool Rack & Iron Ingots', az: 'Alət Rəfi & Dəmir Külçələr' },
    shortLabel: { en: 'Tool Rack', az: 'Alət Rəfi' },
    spanTiles: 1,
    meshyGlbUrl: './models/custom/blacksmith_tool_rack_ingots.glb',
  },
  {
    type: 'mod_runic_forge_altar',
    layer: 'trim-and-special',
    label: { en: 'Glowing Runic Stone Forge Altar', az: 'Parlayan Rünik Kürə & Mehrab' },
    shortLabel: { en: 'Runic Forge', az: 'Rünik Kürə' },
    spanTiles: 1,
    meshyGlbUrl: './models/custom/runesmith_forge_altar.glb',
  },
  {
    type: 'mod_runestone_pedestal',
    layer: 'trim-and-special',
    label: { en: 'Runestone Carving Pedestal', az: 'Rün Daşı Oymacı Kürsüsü' },
    shortLabel: { en: 'Rune Pedestal', az: 'Rün Kürsü' },
    spanTiles: 1,
    meshyGlbUrl: './models/custom/runestone_carving_pedestal.glb',
  },
  {
    type: 'mod_rune_workbench',
    layer: 'trim-and-special',
    label: { en: 'Rune Workbench & Blue Crystals', az: 'Rün Dəzgahı & Kristallar' },
    shortLabel: { en: 'Rune Bench', az: 'Rün Dəzgahı' },
    spanTiles: 1,
    meshyGlbUrl: './models/custom/rune_carving_bench.glb',
  },
  {
    type: 'mod_market_porch_awning',
    layer: 'trim-and-special',
    label: { en: 'Red Awning Market Stall Porch', az: 'Qırmızı Çadırlı Dükan Eyvanı' },
    shortLabel: { en: 'Shop Awning', az: 'Dükan Çadırı' },
    spanTiles: 1,
    meshyGlbUrl: './models/custom/emporium_shop_porch_awning.glb',
  },
  {
    type: 'mod_armor_weapon_rack',
    layer: 'trim-and-special',
    label: { en: 'Armor Stand & Weapon Racks', az: 'Zireh & Silah Stendi' },
    shortLabel: { en: 'Weapon Rack', az: 'Silah Stendi' },
    spanTiles: 1,
    meshyGlbUrl: './models/custom/emporium_armor_weapon_racks.glb',
  },
  {
    type: 'mod_emporium_curio_counter',
    layer: 'trim-and-special',
    label: { en: 'Magic Curio & Potion Displays', az: 'İksir & Sehrli Əşya Vitrinləri' },
    shortLabel: { en: 'Potion Counter', az: 'İksir Vitrini' },
    spanTiles: 1,
    meshyGlbUrl: './models/custom/emporium_magic_curio_displays.glb',
  },
  {
    type: 'mod_wall_sconce_lantern',
    layer: 'trim-and-special',
    label: { en: 'Iron Wall Lantern Sconce', az: 'Divar Fənəri (Canlı İşıq)' },
    shortLabel: { en: 'Lantern', az: 'Divar Fənəri' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/wall_sconce_lantern_unlit.glb',
  },
  {
    type: 'mod_floor_trapdoor',
    layer: 'trim-and-special',
    label: { en: 'Cellar Trapdoor Hatch', az: 'Zirzəmi Döşəmə Qapağı' },
    shortLabel: { en: 'Trapdoor', az: 'Zirzəmi' },
    spanTiles: 1,
    defaultInsertId: 'ins_trapdoor_hatch',
    meshyGlbUrl: './models/modular/inserts/floor_trapdoor_hatch.glb',
    supportsInsertState: true,
  },
  {
    type: 'mod_bridge_segment',
    layer: 'trim-and-special',
    label: { en: 'Oak & Stone Bridge (2×2m)', az: 'Taxta-Daş Körpü (2×2m)' },
    shortLabel: { en: 'Bridge', az: 'Körpü' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/bridge_segment_2x2.glb',
  },
  {
    type: 'mod_castle_battlement',
    layer: 'trim-and-special',
    label: { en: 'Castle Stone Battlement', az: 'Qala Üst Dişli Sipəri' },
    shortLabel: { en: 'Battlement', az: 'Qala Dişi' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/castle_battlement_2x15.glb',
  },
];

export function getModularBlockDef(type: ModularBlockType): ModularBlockCatalogDef {
  return MODULAR_BLOCK_CATALOG.find((d) => d.type === type) ?? MODULAR_BLOCK_CATALOG[0];
}

export function getFloorBaseY(floorIndex: number): number {
  if (floorIndex <= 0) return floorIndex * MODULAR_GROUND_FLOOR_HEIGHT;
  return MODULAR_GROUND_FLOOR_HEIGHT + (floorIndex - 1) * MODULAR_UPPER_FLOOR_HEIGHT;
}

export function getFloorHeight(floorIndex: number): number {
  return floorIndex === 0 ? MODULAR_GROUND_FLOOR_HEIGHT : MODULAR_UPPER_FLOOR_HEIGHT;
}

export function getBlockWorldPosition(block: ModularBlockInstance): [number, number, number] {
  const [gx, floorIndex, gz] = block.gridPos;
  return [
    gx * MODULAR_GRID_SIZE,
    getFloorBaseY(floorIndex) + (block.elevationOffset ?? 0),
    gz * MODULAR_GRID_SIZE,
  ];
}

/**
 * Master Handoff §5 invariant:
 * A window block becomes vaultable/passable when its insert is open or broken,
 * allowing thieves or players to climb in/out!
 */
export function isBlockPassableOrVaultable(block: ModularBlockInstance): boolean {
  if (block.blockType === 'mod_wall_archway') return true;
  if (block.blockType === 'mod_wall_solid' && block.damageState === 'rubble') return true;
  if (
    block.blockType === 'mod_wall_window' ||
    block.blockType === 'mod_wall_door_single' ||
    block.blockType === 'mod_wall_door_double' ||
    block.blockType === 'mod_wall_door_arched' ||
    block.blockType === 'mod_floor_trapdoor'
  ) {
    const state = block.insert?.state ?? 'closed';
    return state === 'open' || state === 'broken';
  }
  return false;
}

export function getThemePresetById(themeId: string) {
  return (
    BUILDING_THEME_PRESETS.find((t) => t.id === themeId) ?? BUILDING_THEME_PRESETS[0]
  );
}

export function makeDefaultFaceTexturesForBlock(
  blockType: ModularBlockType,
  themeId: string
): ModularBlockFaceTextures {
  const preset = getThemePresetById(themeId);
  if (blockType === 'mod_roof_slope' || blockType === 'mod_roof_ridge_peak') {
    return {
      outer: preset.faces.roofOuter,
      inner: preset.faces.roofInner,
      trim: preset.faces.trim,
    };
  }
  if (blockType === 'mod_floor_ceiling_dual') {
    return {
      top: preset.faces.top,
      bottom: preset.faces.bottom,
      trim: preset.faces.trim,
    };
  }
  if (blockType === 'mod_floor_tile' || blockType === 'mod_floor_trapdoor') {
    return { top: preset.faces.top, bottom: preset.faces.bottom, trim: preset.faces.trim };
  }
  if (blockType === 'mod_ceiling_tile') {
    return { bottom: preset.faces.bottom, top: preset.faces.bottom, trim: preset.faces.trim };
  }
  return {
    inner: preset.faces.inner,
    outer: preset.faces.outer,
    top: preset.faces.top,
    bottom: preset.faces.bottom,
    trim: preset.faces.trim,
  };
}

export function applyThemePresetToBlocks(
  blocks: readonly ModularBlockInstance[],
  themeId: string
): ModularBlockInstance[] {
  const preset = getThemePresetById(themeId);
  return blocks.map((b) => ({
    ...b,
    faceTextures: makeDefaultFaceTexturesForBlock(b.blockType, themeId),
    faceTints: {
      inner: preset.innerTint,
      outer: preset.outerTint,
    },
  }));
}

export function paintBlockFace(
  block: ModularBlockInstance,
  slot: FaceTargetSlot,
  textureId: string
): ModularBlockInstance {
  if (slot === 'all') {
    return {
      ...block,
      faceTextures: {
        inner: textureId,
        outer: textureId,
        top: textureId,
        bottom: textureId,
        trim: block.faceTextures.trim ?? textureId,
      },
    };
  }
  return {
    ...block,
    faceTextures: {
      ...block.faceTextures,
      [slot]: textureId,
    },
  };
}

export function cycleInsertState(block: ModularBlockInstance): ModularBlockInstance {
  const def = getModularBlockDef(block.blockType);
  if (!def.supportsInsertState) return block;
  const current = block.insert?.state ?? 'closed';
  const order: ModularInsertState[] =
    block.blockType === 'mod_wall_window'
      ? ['closed', 'open', 'broken']
      : ['closed', 'open', 'locked'];
  const next = order[(order.indexOf(current) + 1) % order.length];
  return {
    ...block,
    insert: {
      insertId: block.insert?.insertId ?? def.defaultInsertId ?? 'default_insert',
      state: next,
    },
  };
}

export function cycleWallDamageState(block: ModularBlockInstance): ModularBlockInstance {
  if (block.blockType !== 'mod_wall_solid') return block;
  const order: WallDamageState[] = ['intact', 'cracked', 'rubble'];
  const current = block.damageState ?? 'intact';
  const next = order[(order.indexOf(current) + 1) % order.length];
  return {
    ...block,
    damageState: next,
    hp: next === 'intact' ? 100 : next === 'cracked' ? 45 : 0,
  };
}

export interface BuildingPrefabBlueprint {
  version: 1;
  id: string;
  name: { en: string; az: string };
  themeId: string;
  blocks: ModularBlockInstance[];
  placedGlbs?: PlacedGlbPropBlueprint[];
  customTextures?: Record<string, string>;
  missingMeshyRecommendations?: Array<{ assetId: string; promptHint: string }>;
}

function makeBlock(
  id: string,
  blockType: ModularBlockType,
  gridPos: [number, number, number],
  rotationY: 0 | 90 | 180 | 270,
  themeId: string,
  extra: Partial<ModularBlockInstance> = {}
): ModularBlockInstance {
  const def = getModularBlockDef(blockType);
  return {
    id,
    blockType,
    gridPos,
    rotationY,
    faceTextures: makeDefaultFaceTexturesForBlock(blockType, themeId),
    insert: def.defaultInsertId ? { insertId: def.defaultInsertId, state: 'closed' } : undefined,
    hp: 100,
    damageState: 'intact',
    ...extra,
  };
}

/**
 * Prefab 0 (Hero): Grand 2-Story Lobby Tavern ("Misty Realms Main Hub")
 * Exact architectural floorplan synced with `docs/MODULAR_ARCHITECTURE_BLUEPRINTS.md`,
 * `docs/references/tavern_interior_modular_target.jpg`, and `blueprint_tavern_grand.jpg`:
 * - 14m x 14m (7 x 7 grid tiles, gx -3..+3, gz -3..+3), 1F = 4.0m, 2F = 3.6m
 * - Straight flat center back wall (gx -1..0, gz -3) with L-Bar Counter in front
 * - Left of bar wall: WC doorway (gx -2); Right of bar wall: Kitchen doorway (gx +1)
 * - Right wall (gx +3): Straight 6m Wall-Hugging Grand Staircase climbing smoothly from Z=+3 to Z=-3
 *   directly into the 2F back-right landing with seamless handrail continuation!
 * - 2F Balcony Gallery with 5 framed bedroom doorways (3 back + 2 right), railings, and sunlit windows
 * - Exposed A-frame timber roof trusses, pitched slate/shingle roof, stone chimney, and front entrance porch arch
 * - Furnished with all 13 private Meshy .glb props (L-Bar, DM Throne, Tables, Chairs, Fireplace, Bed, Tankards, Barrels, Crates, Chests)
 */
export function buildGrandLobbyTavernPrefab(themeId = 'stylized_warm_tavern'): BuildingPrefabBlueprint {
  const b: ModularBlockInstance[] = [];
  let idx = 1;
  const push = (
    type: ModularBlockType,
    pos: [number, number, number],
    rot: 0 | 90 | 180 | 270 = 0,
    extra: Partial<ModularBlockInstance> = {}
  ) => {
    b.push(makeBlock(`gtav_${idx++}`, type, pos, rot, themeId, extra));
  };

  // --- 1. GROUND FLOOR (7 x 7 = 14m x 14m real 4K 3D oak floor slabs + cobblestone entry/hearth + cellar trapdoor) ---
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      if (gx === 2 && gz === -2) {
        push('mod_floor_trapdoor', [gx, 0, gz], 0, {
          insert: { insertId: 'ins_trapdoor_hatch', state: 'closed' },
        });
      } else if ((gx === 0 && (gz === 2 || gz === 3)) || (gz === 0 && (gx === -3 || gx === -2))) {
        push('mod_floor_stone_3d', [gx, 0, gz], 0);
      } else {
        push('mod_floor_wood_3d', [gx, 0, gz], 0);
      }
    }
  }

  // --- 2. GROUND FLOOR PERIMETER WALLS (100% Unified 4K Sculpted Hybrid Stone+Timber Walls & Hollow Cutouts!) ---
  // Back wall (gz = -3, rot = 0): [-3 hybrid, -2 WC 3D door, -1..0 FLAT BAR WALL, +1 Kitchen 3D door, +2..+3 hybrid]
  push('mod_wall_hybrid_3d', [-3, 0, -3], 0);
  push('mod_wall_door_3d', [-2, 0, -3], 0, {
    insert: { insertId: 'ins_door_interior_leaf', state: 'closed' },
  });
  push('mod_wall_solid', [-1, 0, -3], 0);
  push('mod_wall_solid', [0, 0, -3], 0);
  push('mod_wall_door_3d', [1, 0, -3], 0, {
    insert: { insertId: 'ins_door_interior_leaf', state: 'closed' },
  });
  push('mod_wall_hybrid_3d', [2, 0, -3], 0);
  push('mod_wall_hybrid_3d', [3, 0, -3], 0);

  // Left wall (gx = -3, rot = 90): sunlit 3D windows at gz = -2 & +2; sculpted full-stone hearth wall at gz = 0
  for (let gz = -3; gz <= 3; gz++) {
    if (gz === -2 || gz === 2) {
      push('mod_wall_window_3d', [-3, 0, gz], 90, {
        insert: { insertId: 'ins_window_casement', state: 'closed' },
      });
    } else if (gz === 0) {
      push('mod_wall_stone_3d', [-3, 0, gz], 90);
    } else {
      push('mod_wall_hybrid_3d', [-3, 0, gz], 90);
    }
  }

  // Right wall (gx = +3, rot = 270): continuous 3D hybrid stone+timber wall supporting the grand straight staircase
  for (let gz = -3; gz <= 3; gz++) {
    push('mod_wall_hybrid_3d', [3, 0, gz], 270);
  }

  // Front entrance wall (gz = +3, rot = 180): arched ironbound main door at gx = 0, flanking 3D windows at -2 & +2
  for (let gx = -3; gx <= 3; gx++) {
    if (gx === 0) {
      push('mod_wall_door_arched', [0, 0, 3], 180, {
        insert: { insertId: 'ins_door_arched_heavy', state: 'open' },
      });
    } else if (gx === -2 || gx === 2) {
      push('mod_wall_window_3d', [gx, 0, 3], 180, {
        insert: { insertId: 'ins_window_casement', state: 'closed' },
      });
    } else {
      push('mod_wall_hybrid_3d', [gx, 0, 3], 180);
    }
  }

  // Exterior Grand Entrance Porch Arch & Hanging Tankard Sign (just outside front door at gz = +4)
  push('mod_porch_entrance_arch', [0, 0, 4], 180);

  // --- 3. 90° CORNER JOINERS, MEZZANINE SUPPORT PILLARS, BEAMS, CORBELS & WARM IRON LANTERNS ---
  // Four outer 90° Hybrid Corner Joiners + two interior 4m oak pillars supporting the front edge of the 2F balcony!
  push('mod_corner_hybrid', [-3, 0, -3], 0);
  push('mod_corner_hybrid', [3, 0, -3], 270);
  push('mod_corner_hybrid', [-3, 0, 3], 90);
  push('mod_corner_hybrid', [3, 0, 3], 180);
  push('mod_pillar_corner', [-1, 0, -2], 0);
  push('mod_pillar_corner', [2, 0, -2], 0);

  // Overhead perimeter timber beams + curved oak knee-brace corbels supporting the 2F balcony
  push('mod_trim_beam', [-1, 0, -3], 0);
  push('mod_trim_beam', [0, 0, -3], 0);
  push('mod_corbel_brace', [-2, 0, -3], 0);
  push('mod_corbel_brace', [1, 0, -3], 0);
  push('mod_corbel_brace', [-3, 0, -1], 90);
  push('mod_corbel_brace', [-3, 0, 1], 90);

  // Forged-iron wall lantern sconces (warm candlelight glow in Three.js)
  push('mod_wall_sconce_lantern', [-1, 0, -3], 0);
  push('mod_wall_sconce_lantern', [0, 0, -3], 0);
  push('mod_wall_sconce_lantern', [-3, 0, -1], 90);
  push('mod_wall_sconce_lantern', [3, 0, 2], 270);

  // --- 4. GRAND STRAIGHT WALL-HUGGING STAIRCASE (Right wall gx = +3, Z = +3.0 -> -3.0, Y = 0 -> 4.0m) ---
  push('mod_stair_wall_grand', [3, 0, 0], 0);

  // --- 5. SECOND FLOOR BALCONY GALLERY & 5 BEDROOM DOORWAYS (Y = 4.0m) ---
  // Real 4K Dual Floor/Ceiling Slabs (sculpted oak planks on top + coffered dark oak joists & iron brackets below!)
  for (let gx = -3; gx <= 3; gx++) {
    push('mod_ceiling_dual_3d', [gx, 1, -3], 0);
  }
  push('mod_ceiling_dual_3d', [3, 1, -2], 0);

  // Balcony railings (back gallery edge along Z = -5.0 + right landing inner edge along X = +5.0 — 0.000° dead level!)
  for (let gx = -3; gx <= 2; gx++) {
    push('mod_railing_balcony', [gx, 1, -3], 180);
  }
  push('mod_railing_balcony', [3, 1, -2], 90);

  const upperPlasterFaces: Partial<ModularBlockInstance> = {
    faceTextures: { inner: 'plaster_cream_warm', outer: 'plaster_cream_warm', trim: 'wood_ceiling_beams' },
  };

  // Upper Back Wall (gz = -3, rot = 0): 3 framed bedroom doorways (Rooms 01, 02, 03) + 3D half-timber plaster walls
  push('mod_wall_plaster_3d', [-3, 1, -3], 0);
  push('mod_wall_door_single', [-2, 1, -3], 0, upperPlasterFaces);
  push('mod_wall_plaster_3d', [-1, 1, -3], 0);
  push('mod_wall_door_single', [0, 1, -3], 0, upperPlasterFaces);
  push('mod_wall_plaster_3d', [1, 1, -3], 0);
  push('mod_wall_door_single', [2, 1, -3], 0, upperPlasterFaces);
  push('mod_wall_plaster_3d', [3, 1, -3], 0);

  // Upper Right Wall (gx = +3, rot = 270): 2 framed bedroom doorways (Rooms 04, 05) + sunlit stair window
  push('mod_wall_door_single', [3, 1, -3], 270, upperPlasterFaces);
  push('mod_wall_door_single', [3, 1, -2], 270, upperPlasterFaces);
  push('mod_wall_plaster_3d', [3, 1, -1], 270);
  push('mod_wall_window', [3, 1, 0], 270, {
    ...upperPlasterFaces,
    insert: { insertId: 'ins_window_casement', state: 'closed' },
  });
  push('mod_wall_plaster_3d', [3, 1, 1], 270);
  push('mod_wall_plaster_3d', [3, 1, 2], 270);
  push('mod_wall_plaster_3d', [3, 1, 3], 270);

  // Upper Left Wall (gx = -3, rot = 90): 2 high sunlit gallery windows + 3D half-timber plaster walls
  for (let gz = -3; gz <= 3; gz++) {
    if (gz === -2 || gz === 1) {
      push('mod_wall_window', [-3, 1, gz], 90, {
        ...upperPlasterFaces,
        insert: { insertId: 'ins_window_casement', state: 'closed' },
      });
    } else {
      push('mod_wall_plaster_3d', [-3, 1, gz], 90);
    }
  }

  // Upper Front Wall (gz = +3, rot = 180)
  for (let gx = -3; gx <= 3; gx++) {
    if (gx === 0) {
      push('mod_wall_window', [0, 1, 3], 180, {
        ...upperPlasterFaces,
        insert: { insertId: 'ins_window_casement', state: 'closed' },
      });
    } else {
      push('mod_wall_plaster_3d', [gx, 1, 3], 180);
    }
  }

  // Four outer 90° Oak Corner Joiners on 2F + sculpted interior stair-landing corner column!
  push('mod_corner_wood', [-3, 1, -3], 0);
  push('mod_corner_wood', [3, 1, -3], 270);
  push('mod_corner_wood', [-3, 1, 3], 90);
  push('mod_corner_wood', [3, 1, 3], 180);
  push('mod_pillar_corner', [3, 1, -1], 90);

  // --- 6. EXPOSED A-FRAME ROOF TRUSSES, GABLE END WALLS, PITCHED SHINGLE ROOF & STONE CHIMNEY (floorIndex = 2, Y = 7.6m) ---
  push('mod_roof_gable_end', [0, 2, -3], 0);
  push('mod_roof_gable_end', [0, 2, 3], 180);
  push('mod_roof_truss_aframe', [0, 2, -2], 0, { elevationOffset: -0.28 });
  push('mod_roof_truss_aframe', [0, 2, 0], 0, { elevationOffset: -0.28 });
  push('mod_roof_truss_aframe', [0, 2, 2], 0, { elevationOffset: -0.28 });

  // Smooth continuous gable roof: rises 0.90m per 2m tile (atan(0.45) = 24.2 deg) up to 3.15m ridge at X = 0
  for (let gz = -3; gz <= 3; gz++) {
    push('mod_roof_slope', [-3, 2, gz], 270, { elevationOffset: 0.0 });
    push('mod_roof_slope', [-2, 2, gz], 270, { elevationOffset: 0.9 });
    push('mod_roof_slope', [-1, 2, gz], 270, { elevationOffset: 1.8 });
    push('mod_roof_ridge_peak', [0, 2, gz], 0, { elevationOffset: 2.7 });
    push('mod_roof_slope', [1, 2, gz], 90, { elevationOffset: 1.8 });
    push('mod_roof_slope', [2, 2, gz], 90, { elevationOffset: 0.9 });
    push('mod_roof_slope', [3, 2, gz], 90, { elevationOffset: 0.0 });
  }

  // Heavy Stone Chimney Stack rising straight above the left-wall fireplace + 2 signature attic roof dormers
  push('mod_chimney_stone', [-3, 2, 0], 90);
  push('mod_roof_dormer', [2, 2, -1], 270, { elevationOffset: 1.18 });
  push('mod_roof_dormer', [2, 2, 1], 270, { elevationOffset: 1.18 });

  // --- 7. FURNISHED WITH ALL 13 REAL MESHY .GLB MODELS (TAGGED AS OWN_PRIVATE!) ---
  const placedGlbs: PlacedGlbPropBlueprint[] = [
    // Flat back wall L-Bar Counter
    {
      instanceId: 'gtav_glb_bar',
      assetId: 'tavern_bar_counter',
      url: './models/tavern_bar_counter.glb',
      targetHeightMeters: 1.15,
      position: [-1.0, 0, -5.25],
      rotationY: 0,
      source: 'own_private',
    },
    // DM Hero Throne overseeing the central gathering table
    {
      instanceId: 'gtav_glb_dm_throne',
      assetId: 'tavern_dm_throne',
      url: './models/tavern_dm_throne.glb',
      targetHeightMeters: 1.75,
      position: [0.2, 0, -2.65],
      rotationY: 0,
      source: 'own_private',
    },
    // Center Long Table (Mode 2 / Grand Party Table)
    {
      instanceId: 'gtav_glb_table_long',
      assetId: 'tavern_table_long',
      url: './models/tavern_table_long.glb',
      targetHeightMeters: 0.84,
      position: [0.2, 0, 0.25],
      rotationY: 90,
      source: 'own_private',
    },
    // Left Hall Round Table 1 (Mode 1 Story & Cards)
    {
      instanceId: 'gtav_glb_table_round_1',
      assetId: 'tavern_table_round',
      url: './models/tavern_table_round.glb',
      targetHeightMeters: 0.82,
      position: [-3.7, 0, -2.5],
      rotationY: 0,
      source: 'own_private',
    },
    // Left Hall Round Table 3 (Mode 3 Living World Portal)
    {
      instanceId: 'gtav_glb_table_round_3',
      assetId: 'tavern_table_round',
      url: './models/tavern_table_round.glb',
      targetHeightMeters: 0.82,
      position: [-3.7, 0, 3.1],
      rotationY: 90,
      source: 'own_private',
    },
    // Carved Oak Chairs around tables
    {
      instanceId: 'gtav_glb_chair_1',
      assetId: 'tavern_chair',
      url: './models/tavern_chair.glb',
      targetHeightMeters: 0.96,
      position: [-2.55, 0, -2.5],
      rotationY: 270,
      source: 'own_private',
    },
    {
      instanceId: 'gtav_glb_chair_2',
      assetId: 'tavern_chair',
      url: './models/tavern_chair.glb',
      targetHeightMeters: 0.96,
      position: [-4.85, 0, -2.5],
      rotationY: 90,
      source: 'own_private',
    },
    {
      instanceId: 'gtav_glb_chair_3',
      assetId: 'tavern_chair',
      url: './models/tavern_chair.glb',
      targetHeightMeters: 0.96,
      position: [-1.1, 0, 0.25],
      rotationY: 90,
      source: 'own_private',
    },
    {
      instanceId: 'gtav_glb_chair_4',
      assetId: 'tavern_chair',
      url: './models/tavern_chair.glb',
      targetHeightMeters: 0.96,
      position: [1.5, 0, 0.25],
      rotationY: 270,
      source: 'own_private',
    },
    {
      instanceId: 'gtav_glb_chair_5',
      assetId: 'tavern_chair',
      url: './models/tavern_chair.glb',
      targetHeightMeters: 0.96,
      position: [-2.55, 0, 3.1],
      rotationY: 270,
      source: 'own_private',
    },
    {
      instanceId: 'gtav_glb_chair_6',
      assetId: 'tavern_chair',
      url: './models/tavern_chair.glb',
      targetHeightMeters: 0.96,
      position: [0.2, 0, 2.05],
      rotationY: 180,
      source: 'own_private',
    },
    // Warm Stone Fireplace on Left-Center Wall (aligns with Stone Chimney above!)
    {
      instanceId: 'gtav_glb_fireplace',
      assetId: 'tavern_fireplace',
      url: './models/tavern_fireplace.glb',
      targetHeightMeters: 3.05,
      position: [-5.85, 0, 0.0],
      rotationY: 90,
      source: 'own_private',
    },
    // Ale Tankards on Bar & Round Table
    {
      instanceId: 'gtav_glb_tankard_bar',
      assetId: 'ale_tankard',
      url: './models/ale_tankard.glb',
      targetHeightMeters: 0.24,
      position: [-0.55, 1.15, -4.95],
      rotationY: 0,
      source: 'own_private',
    },
    {
      instanceId: 'gtav_glb_tankard_t1',
      assetId: 'ale_tankard',
      url: './models/ale_tankard.glb',
      targetHeightMeters: 0.24,
      position: [-3.45, 0.82, -2.35],
      rotationY: 90,
      source: 'own_private',
    },
    // Oak Barrels in Bar & Kitchen Corners
    {
      instanceId: 'gtav_glb_barrel_1',
      assetId: 'wooden_barrel',
      url: './models/wooden_barrel.glb',
      targetHeightMeters: 0.95,
      position: [-5.75, 0, -5.65],
      rotationY: 0,
      source: 'own_private',
    },
    {
      instanceId: 'gtav_glb_barrel_2',
      assetId: 'wooden_barrel',
      url: './models/wooden_barrel.glb',
      targetHeightMeters: 0.95,
      position: [3.9, 0, -5.7],
      rotationY: 90,
      source: 'own_private',
    },
    // Intact & Broken Supply Crates in Front-Left Corner & Under-Stair Nook
    {
      instanceId: 'gtav_glb_crate_1',
      assetId: 'wooden_crate',
      url: './models/wooden_crate.glb',
      targetHeightMeters: 0.85,
      position: [-5.75, 0, 5.5],
      rotationY: 0,
      source: 'own_private',
    },
    {
      instanceId: 'gtav_glb_crate_broken',
      assetId: 'wooden_crate_broken',
      url: './models/wooden_crate_broken.glb',
      targetHeightMeters: 0.85,
      position: [5.5, 0, 5.45],
      rotationY: 270,
      source: 'own_private',
    },
    // Upstairs 2F Bedroom Bed & Treasure Chests (Y = 4.0m)
    {
      instanceId: 'gtav_glb_bed_2f',
      assetId: 'tavern_bed',
      url: './models/tavern_bed.glb',
      targetHeightMeters: 1.05,
      position: [-4.0, 4.0, -5.9],
      rotationY: 90,
      source: 'own_private',
      recolorTint: '#9b2c2c',
    },
    {
      instanceId: 'gtav_glb_chest_2f',
      assetId: 'wooden_chest',
      url: './models/wooden_chest.glb',
      targetHeightMeters: 0.68,
      position: [0.0, 4.0, -5.9],
      rotationY: 0,
      source: 'own_private',
    },
    {
      instanceId: 'gtav_glb_chest_broken_1f',
      assetId: 'wooden_chest_broken',
      url: './models/wooden_chest_broken.glb',
      targetHeightMeters: 0.68,
      position: [4.75, 0, -5.45],
      rotationY: 180,
      source: 'own_private',
    },
  ];

  return {
    version: 1,
    id: 'grand-lobby-tavern-2f',
    name: { en: 'Grand Lobby Tavern (Full 2F Hub)', az: 'Böyük Lobbi Taverna (Tam 2M Hub)' },
    themeId,
    blocks: b,
    placedGlbs,
  };
}

/**
 * Prefab 0B: Grand Blacksmith Forge (`blueprint_blacksmith_forge_grand.jpg`)
 * Built from 80% Shared Modular Library + 4 Unique Blacksmith Hero Assets:
 * - Main 2-story timber smithy workshop (right side: gx 0..+2, gz -2..+1)
 * - Open covered cobblestone Forge Pavilion (left side: gx -2..-1, gz -1..+1)
 * - Stone Forge Smelter + Bellows, Anvil on Stump + Quench Trough, Tool Rack + Iron Ingots, Attic Crane Hoist & Sign
 */
export function buildBlacksmithForgePrefab(themeId = 'stylized_warm_tavern'): BuildingPrefabBlueprint {
  const b: ModularBlockInstance[] = [];
  let idx = 1;
  const push = (
    type: ModularBlockType,
    pos: [number, number, number],
    rot: 0 | 90 | 180 | 270 = 0,
    extra: Partial<ModularBlockInstance> = {}
  ) => b.push(makeBlock(`bsm_${idx++}`, type, pos, rot, themeId, extra));

  // Main 2-story smithy house floor (gx 0..+2, gz -2..+1 = 6m x 8m)
  for (let gx = 0; gx <= 2; gx++) {
    for (let gz = -2; gz <= 1; gz++) {
      push('mod_floor_tile', [gx, 0, gz], 0);
    }
  }
  // Open covered Forge Pavilion cobblestone floor on left (gx -2..-1, gz -1..+1 = 4m x 6m)
  for (let gx = -2; gx <= -1; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      push('mod_floor_tile', [gx, 0, gz], 0, {
        faceTextures: { top: 'stone_cobble_medieval', bottom: 'stone_cobble_medieval', trim: 'stone_ashlar_castle' },
      });
    }
  }

  // Main house 1F walls
  for (let gx = 0; gx <= 2; gx++) {
    push('mod_wall_solid', [gx, 0, -2], 0);
    push('mod_stone_wainscot', [gx, 0, -2], 0);
  }
  push('mod_wall_window', [0, 0, 1], 180);
  push('mod_wall_solid', [1, 0, 1], 180);
  push('mod_stone_wainscot', [1, 0, 1], 180);
  push('mod_wall_door_single', [2, 0, 1], 180, { insert: { insertId: 'ins_door_interior_leaf', state: 'open' } });
  // Left wall facing forge pavilion (door from workshop straight to the furnace!)
  push('mod_wall_solid', [0, 0, -2], 90);
  push('mod_stone_wainscot', [0, 0, -2], 90);
  push('mod_wall_door_single', [0, 0, -1], 90, { insert: { insertId: 'ins_door_interior_leaf', state: 'open' } });
  push('mod_wall_solid', [0, 0, 0], 90);
  push('mod_stone_wainscot', [0, 0, 0], 90);
  push('mod_wall_solid', [0, 0, 1], 90);
  push('mod_stone_wainscot', [0, 0, 1], 90);
  // Right outer wall
  for (let gz = -2; gz <= 1; gz++) {
    if (gz === 0) push('mod_wall_window', [2, 0, gz], 270);
    else {
      push('mod_wall_solid', [2, 0, gz], 270);
      push('mod_stone_wainscot', [2, 0, gz], 270);
    }
  }

  // Forge Pavilion open timber posts, corbels & pitched shelter roof (floor 1 = Y=4m)
  push('mod_pillar_corner', [-2, 0, -1], 0);
  push('mod_pillar_corner', [-2, 0, 1], 270);
  push('mod_pillar_corner', [0, 0, -2], 0);
  push('mod_pillar_corner', [2, 0, -2], 90);
  push('mod_pillar_corner', [2, 0, 1], 180);
  push('mod_wall_sconce_lantern', [2, 0, 1], 180);
  push('mod_stair_flight', [2, 0, -1], 0);

  // Pavilion pitched roof over left forge bay (at Y = 4.0m)
  for (let gz = -1; gz <= 1; gz++) {
    push('mod_roof_slope', [-2, 1, gz], 270, { elevationOffset: 0.0 });
    push('mod_roof_slope', [-1, 1, gz], 270, { elevationOffset: 0.9 });
  }

  // Main House 2F floor, walls, dormer & attic crane hoist
  for (let gx = 0; gx <= 2; gx++) {
    for (let gz = -2; gz <= 1; gz++) {
      push('mod_floor_ceiling_dual', [gx, 1, gz], 0);
    }
    push('mod_wall_solid', [gx, 1, -2], 0);
  }
  push('mod_wall_window', [0, 1, 1], 180);
  push('mod_wall_window', [1, 1, 1], 180);
  push('mod_wall_door_single', [2, 1, 1], 180);
  for (let gz = -2; gz <= 1; gz++) {
    push('mod_wall_solid', [0, 1, gz], 90);
    push('mod_wall_solid', [2, 1, gz], 270);
  }
  // Attic Crane Hoist & Hanging Anvil Sign on front-right 2F corner
  push('mod_attic_crane_hoist', [2, 1, 2], 180);

  // Main House pitched gable roof (Y = 7.6m) + Closed Gable Walls (6m span) + Dormer + Heavy Chimney over Furnace
  push('mod_roof_gable_end', [1, 2, -2], 0, { spanTilesOverride: 3 });
  push('mod_roof_gable_end', [1, 2, 1], 180, { spanTilesOverride: 3 });
  for (let gz = -2; gz <= 1; gz++) {
    push('mod_roof_slope', [0, 2, gz], 270, { elevationOffset: 0.0 });
    push('mod_roof_ridge_peak', [1, 2, gz], 0, { elevationOffset: 0.9 });
    push('mod_roof_slope', [2, 2, gz], 90, { elevationOffset: 0.0 });
  }
  push('mod_roof_dormer', [1, 2, 1], 180, { elevationOffset: 0.25 });
  push('mod_chimney_stone', [-2, 1, -1], 0, { elevationOffset: 0.2 });

  // 3 Unique Blacksmith Custom Assets in Open Forge Pavilion!
  push('mod_forge_furnace', [-2, 0, -1], 90);
  push('mod_blacksmith_anvil_station', [-1, 0, 1], 0);
  push('mod_tool_rack_ingots', [0, 0, 2], 180);

  const placedGlbs: PlacedGlbPropBlueprint[] = [
    { instanceId: 'bsm_barrel_1', assetId: 'wooden_barrel', url: './models/wooden_barrel.glb', targetHeightMeters: 0.95, position: [-0.9, 0, -1.6], rotationY: 0, source: 'own_private' },
    { instanceId: 'bsm_crate_1', assetId: 'wooden_crate', url: './models/wooden_crate.glb', targetHeightMeters: 0.85, position: [3.2, 0, -3.2], rotationY: 90, source: 'own_private' },
    { instanceId: 'bsm_table_1', assetId: 'tavern_table_long', url: './models/tavern_table_long.glb', targetHeightMeters: 0.84, position: [2.0, 0, -0.5], rotationY: 0, source: 'own_private' },
    { instanceId: 'bsm_chest_1', assetId: 'wooden_chest', url: './models/wooden_chest.glb', targetHeightMeters: 0.68, position: [1.2, 4.0, -3.0], rotationY: 0, source: 'own_private' },
  ];

  return {
    version: 1,
    id: 'blacksmith-forge-grand',
    name: { en: 'Grand Blacksmith Forge', az: 'Böyük Dəmirçi Emalatxanası' },
    themeId,
    blocks: b,
    placedGlbs,
  };
}

/**
 * Prefab 0C: Grand Runesmith Atelier (`blueprint_runesmith_grand.jpg`)
 * Built from 80% Shared Modular Library + 4 Unique Runesmith Hero Assets:
 * - Main 2-story timber-framed atelier (left side: gx -2..0, gz -2..+1) with upper balcony & glowing rune sign
 * - Open Runic Carving Pavilion (right side: gx +1..+2, gz -1..+1) with glowing cyan Runic Forge Altar,
 *   Runestone Carving Pedestal, and Rune-Carving Workbench with Glowing Blue Crystal Cluster!
 */
export function buildRunesmithAtelierPrefab(themeId = 'stylized_warm_tavern'): BuildingPrefabBlueprint {
  const b: ModularBlockInstance[] = [];
  let idx = 1;
  const push = (
    type: ModularBlockType,
    pos: [number, number, number],
    rot: 0 | 90 | 180 | 270 = 0,
    extra: Partial<ModularBlockInstance> = {}
  ) => b.push(makeBlock(`rune_${idx++}`, type, pos, rot, themeId, extra));

  // Main 2-story Atelier floor (gx -2..0, gz -2..+1 = 6m x 8m)
  for (let gx = -2; gx <= 0; gx++) {
    for (let gz = -2; gz <= 1; gz++) {
      push('mod_floor_tile', [gx, 0, gz], 0);
    }
  }
  // Open Runic Carving Pavilion cobblestone base on right (gx +1..+2, gz -1..+1 = 4m x 6m)
  for (let gx = 1; gx <= 2; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      push('mod_floor_tile', [gx, 0, gz], 0, {
        faceTextures: { top: 'stone_ashlar_castle', bottom: 'stone_cobble_medieval', trim: 'stone_ashlar_castle' },
      });
    }
  }

  // Main Atelier 1F walls
  for (let gx = -2; gx <= 0; gx++) {
    push('mod_wall_solid', [gx, 0, -2], 0);
    push('mod_stone_wainscot', [gx, 0, -2], 0);
  }
  push('mod_wall_window', [-2, 0, 1], 180);
  push('mod_wall_door_single', [-1, 0, 1], 180, { insert: { insertId: 'ins_door_interior_leaf', state: 'open' } });
  push('mod_wall_window', [0, 0, 1], 180);
  for (let gz = -2; gz <= 1; gz++) {
    if (gz === 0) push('mod_wall_window', [-2, 0, gz], 90);
    else {
      push('mod_wall_solid', [-2, 0, gz], 90);
      push('mod_stone_wainscot', [-2, 0, gz], 90);
    }
  }
  push('mod_wall_solid', [0, 0, -2], 270);
  push('mod_stone_wainscot', [0, 0, -2], 270);
  push('mod_wall_archway', [0, 0, -1], 270);
  push('mod_wall_solid', [0, 0, 0], 270);
  push('mod_stone_wainscot', [0, 0, 0], 270);
  push('mod_wall_solid', [0, 0, 1], 270);
  push('mod_stone_wainscot', [0, 0, 1], 270);

  // Corner pillars, wall sconces & interior stairs
  push('mod_pillar_corner', [-2, 0, -2], 0);
  push('mod_pillar_corner', [0, 0, -2], 90);
  push('mod_pillar_corner', [-2, 0, 1], 270);
  push('mod_pillar_corner', [2, 0, -1], 90);
  push('mod_pillar_corner', [2, 0, 1], 180);
  push('mod_wall_sconce_lantern', [-1, 0, 1], 180);
  push('mod_stair_flight', [-2, 0, -1], 0);

  // Pavilion pitched roof over right runic wing (Y = 4.0m)
  for (let gz = -1; gz <= 1; gz++) {
    push('mod_roof_slope', [1, 1, gz], 90, { elevationOffset: 0.9 });
    push('mod_roof_slope', [2, 1, gz], 90, { elevationOffset: 0.0 });
  }

  // Main Atelier 2F floor, balcony, walls, dormer & crane hoist
  for (let gx = -2; gx <= 0; gx++) {
    for (let gz = -2; gz <= 1; gz++) {
      push('mod_floor_ceiling_dual', [gx, 1, gz], 0);
    }
    push('mod_wall_solid', [gx, 1, -2], 0);
  }
  push('mod_wall_door_single', [-2, 1, 1], 180);
  push('mod_wall_window', [-1, 1, 1], 180);
  push('mod_wall_window', [0, 1, 1], 180);
  for (let gz = -2; gz <= 1; gz++) {
    push('mod_wall_solid', [-2, 1, gz], 90);
    push('mod_wall_solid', [0, 1, gz], 270);
  }
  push('mod_attic_crane_hoist', [-2, 1, 2], 180);

  // Main Atelier pitched roof (Y = 7.6m) + Closed Gable Walls (6m span) + Dormer + Chimney
  push('mod_roof_gable_end', [-1, 2, -2], 0, { spanTilesOverride: 3 });
  push('mod_roof_gable_end', [-1, 2, 1], 180, { spanTilesOverride: 3 });
  for (let gz = -2; gz <= 1; gz++) {
    push('mod_roof_slope', [-2, 2, gz], 270, { elevationOffset: 0.0 });
    push('mod_roof_ridge_peak', [-1, 2, gz], 0, { elevationOffset: 0.9 });
    push('mod_roof_slope', [0, 2, gz], 90, { elevationOffset: 0.0 });
  }
  push('mod_roof_dormer', [-1, 2, 1], 180, { elevationOffset: 0.25 });
  push('mod_chimney_stone', [1, 1, -1], 0, { elevationOffset: 0.2 });

  // 3 Unique Runesmith Glowing Cyan Custom Assets in Open Pavilion!
  push('mod_runic_forge_altar', [1, 0, -1], 0);
  push('mod_runestone_pedestal', [1, 0, 1], 0);
  push('mod_rune_workbench', [2, 0, 0], 270);

  const placedGlbs: PlacedGlbPropBlueprint[] = [
    { instanceId: 'rune_table', assetId: 'tavern_table_round', url: './models/tavern_table_round.glb', targetHeightMeters: 0.82, position: [-2.0, 0, -0.5], rotationY: 0, source: 'own_private' },
    { instanceId: 'rune_chair', assetId: 'tavern_chair', url: './models/tavern_chair.glb', targetHeightMeters: 0.96, position: [-0.8, 0, -0.5], rotationY: 270, source: 'own_private' },
    { instanceId: 'rune_barrel', assetId: 'wooden_barrel', url: './models/wooden_barrel.glb', targetHeightMeters: 0.95, position: [1.2, 0, 0.2], rotationY: 0, source: 'own_private' },
    { instanceId: 'rune_chest', assetId: 'wooden_chest', url: './models/wooden_chest.glb', targetHeightMeters: 0.68, position: [-2.0, 4.0, -3.2], rotationY: 0, source: 'own_private' },
  ];

  return {
    version: 1,
    id: 'runesmith-atelier-grand',
    name: { en: 'Grand Runesmith Atelier', az: 'Böyük Rünçü Emalatxanası' },
    themeId,
    blocks: b,
    placedGlbs,
  };
}

/**
 * Prefab 0D: Adventurer's Emporium (`blueprint_adventurers_emporium.jpg`)
 * Built from 80% Shared Modular Library + 4 Unique Emporium Hero Assets:
 * - L-shaped 2-story grand merchant hall (gx -2..+2, gz -2..+1)
 * - Front-right corner Red-Awning Market Stall Porch with Magic Curio Potion Displays
 * - Plate Armor Stand + Oak Sword & Halberd Weapon Racks + Attic Cargo Hoist with Hanging Crate
 */
export function buildAdventurersEmporiumPrefab(themeId = 'stylized_warm_tavern'): BuildingPrefabBlueprint {
  const b: ModularBlockInstance[] = [];
  let idx = 1;
  const push = (
    type: ModularBlockType,
    pos: [number, number, number],
    rot: 0 | 90 | 180 | 270 = 0,
    extra: Partial<ModularBlockInstance> = {}
  ) => b.push(makeBlock(`emp_${idx++}`, type, pos, rot, themeId, extra));

  // Full 1F shop floor (5 x 4 = 10m x 8m) + front-right porch apron
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -2; gz <= 1; gz++) {
      push('mod_floor_tile', [gx, 0, gz], 0);
    }
  }
  push('mod_floor_tile', [0, 0, 2], 0, {
    faceTextures: { top: 'stone_cobble_medieval', bottom: 'stone_cobble_medieval', trim: 'stone_cobble_medieval' },
  });
  push('mod_floor_tile', [1, 0, 2], 0, {
    faceTextures: { top: 'stone_cobble_medieval', bottom: 'stone_cobble_medieval', trim: 'stone_cobble_medieval' },
  });
  push('mod_floor_tile', [2, 0, 2], 0, {
    faceTextures: { top: 'stone_cobble_medieval', bottom: 'stone_cobble_medieval', trim: 'stone_cobble_medieval' },
  });

  // 1F Perimeter Walls
  for (let gx = -2; gx <= 2; gx++) {
    push('mod_wall_solid', [gx, 0, -2], 0);
    push('mod_stone_wainscot', [gx, 0, -2], 0);
  }
  push('mod_wall_door_single', [-2, 0, 1], 180, { insert: { insertId: 'ins_door_interior_leaf', state: 'open' } });
  push('mod_wall_window', [-1, 0, 1], 180);
  push('mod_wall_archway', [0, 0, 1], 180);
  push('mod_wall_archway', [1, 0, 1], 180);
  push('mod_wall_window', [2, 0, 1], 180);
  for (let gz = -2; gz <= 1; gz++) {
    if (gz === 0) push('mod_wall_window', [-2, 0, gz], 90);
    else {
      push('mod_wall_solid', [-2, 0, gz], 90);
      push('mod_stone_wainscot', [-2, 0, gz], 90);
    }
    if (gz === 0) push('mod_wall_window', [2, 0, gz], 270);
    else {
      push('mod_wall_solid', [2, 0, gz], 270);
      push('mod_stone_wainscot', [2, 0, gz], 270);
    }
  }

  // Pillars, wall lanterns & interior stairs
  push('mod_pillar_corner', [-2, 0, -2], 0);
  push('mod_pillar_corner', [2, 0, -2], 90);
  push('mod_pillar_corner', [-2, 0, 1], 270);
  push('mod_pillar_corner', [2, 0, 1], 180);
  push('mod_wall_sconce_lantern', [-2, 0, 1], 180);
  push('mod_wall_sconce_lantern', [2, 0, 1], 180);
  push('mod_stair_flight', [-2, 0, -1], 0);

  // 2F Floor, Walls, Windows & Cargo Hoist
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -2; gz <= 1; gz++) {
      push('mod_floor_ceiling_dual', [gx, 1, gz], 0);
    }
    push('mod_wall_solid', [gx, 1, -2], 0);
  }
  push('mod_wall_window', [-2, 1, 1], 180);
  push('mod_wall_window', [-1, 1, 1], 180);
  push('mod_wall_window', [0, 1, 1], 180);
  push('mod_wall_door_single', [1, 1, 1], 180);
  push('mod_wall_solid', [2, 1, 1], 180);
  for (let gz = -2; gz <= 1; gz++) {
    push('mod_wall_solid', [-2, 1, gz], 90);
    push('mod_wall_solid', [2, 1, gz], 270);
  }
  push('mod_attic_crane_hoist', [2, 1, 2], 180);

  // Continuous Pitched Gable Roof (5 tiles wide: gx -2..+2) + Closed 10m Gable Walls + 2 Dormers + Heavy Stone Chimney
  push('mod_roof_gable_end', [0, 2, -2], 0, { spanTilesOverride: 5 });
  push('mod_roof_gable_end', [0, 2, 1], 180, { spanTilesOverride: 5 });
  for (let gz = -2; gz <= 1; gz++) {
    push('mod_roof_slope', [-2, 2, gz], 270, { elevationOffset: 0.0 });
    push('mod_roof_slope', [-1, 2, gz], 270, { elevationOffset: 0.9 });
    push('mod_roof_ridge_peak', [0, 2, gz], 0, { elevationOffset: 1.8 });
    push('mod_roof_slope', [1, 2, gz], 90, { elevationOffset: 0.9 });
    push('mod_roof_slope', [2, 2, gz], 90, { elevationOffset: 0.0 });
  }
  push('mod_roof_dormer', [-1, 2, 1], 180, { elevationOffset: 0.35 });
  push('mod_roof_dormer', [1, 2, 1], 180, { elevationOffset: 0.35 });
  push('mod_chimney_stone', [-2, 2, -1], 90);

  // 3 Unique Adventurer's Emporium Custom Assets on the Front Market Porch!
  push('mod_market_porch_awning', [0, 0, 2], 180);
  push('mod_market_porch_awning', [1, 0, 2], 180);
  push('mod_emporium_curio_counter', [0, 0, 2], 180);
  push('mod_emporium_curio_counter', [1, 0, 2], 180);
  push('mod_armor_weapon_rack', [-1, 0, 2], 180);

  const placedGlbs: PlacedGlbPropBlueprint[] = [
    { instanceId: 'emp_bar_counter', assetId: 'tavern_bar_counter', url: './models/tavern_bar_counter.glb', targetHeightMeters: 1.15, position: [0.0, 0, -2.5], rotationY: 0, source: 'own_private' },
    { instanceId: 'emp_barrel_1', assetId: 'wooden_barrel', url: './models/wooden_barrel.glb', targetHeightMeters: 0.95, position: [-5.1, 0, 2.2], rotationY: 0, source: 'own_private' },
    { instanceId: 'emp_crate_1', assetId: 'wooden_crate', url: './models/wooden_crate.glb', targetHeightMeters: 0.85, position: [4.8, 0, 3.8], rotationY: 0, source: 'own_private' },
    { instanceId: 'emp_chest_1', assetId: 'wooden_chest', url: './models/wooden_chest.glb', targetHeightMeters: 0.68, position: [-2.4, 0, -2.6], rotationY: 90, source: 'own_private' },
    { instanceId: 'emp_tankard', assetId: 'ale_tankard', url: './models/ale_tankard.glb', targetHeightMeters: 0.24, position: [0.2, 1.15, -2.2], rotationY: 0, source: 'own_private' },
  ];

  return {
    version: 1,
    id: 'adventurers-emporium-grand',
    name: { en: "Adventurer's Emporium", az: 'Macəraçı Dükanı (Emporium)' },
    themeId,
    blocks: b,
    placedGlbs,
  };
}

/**
 * Prefab 1: Complete 2-Story Tavern Cottage built purely from the 2-layer modular system.
 * Demonstrates: inner plaster vs outer cobblestone, arched front door, open/closed/broken windows,
 * snap-on timber beams & corner pillars, dual 2F floor+ceiling slabs, stairs, balcony railing & roof!
 */
export function buildTavernCottagePrefab(themeId = 'stylized_warm_tavern'): BuildingPrefabBlueprint {
  const b: ModularBlockInstance[] = [];
  let idx = 1;
  const push = (
    type: ModularBlockType,
    pos: [number, number, number],
    rot: 0 | 90 | 180 | 270 = 0,
    extra: Partial<ModularBlockInstance> = {}
  ) => {
    b.push(makeBlock(`cot_${idx++}`, type, pos, rot, themeId, extra));
  };

  // Ground floor tiles (3 x 3 = 6m x 6m footprint: gx -1..1, gz -1..1)
  for (let gx = -1; gx <= 1; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      if (gx === -1 && gz === 0) {
        push('mod_floor_trapdoor', [gx, 0, gz], 0, {
          insert: { insertId: 'ins_trapdoor_hatch', state: 'closed' },
        });
      } else {
        push('mod_floor_tile', [gx, 0, gz], 0);
      }
    }
  }

  // Front wall (gz = 1, facing inward -Z => rotation 180 so outer faces +Z front!)
  push('mod_wall_window', [-1, 0, 1], 180, {
    insert: { insertId: 'ins_window_casement', state: 'open' },
  });
  push('mod_wall_door_arched', [0, 0, 1], 180, {
    insert: { insertId: 'ins_door_arched_heavy', state: 'open' },
  });
  push('mod_wall_window', [1, 0, 1], 180, {
    insert: { insertId: 'ins_window_casement', state: 'closed' },
  });

  // Back wall (gz = -1, inner faces +Z => rotation 0)
  push('mod_wall_solid', [-1, 0, -1], 0);
  push('mod_wall_archway', [0, 0, -1], 0);
  push('mod_wall_solid', [1, 0, -1], 0);

  // Left wall (gx = -1, inner faces +X => rotation 90)
  push('mod_wall_solid', [-1, 0, -1], 90);
  push('mod_wall_window', [-1, 0, 0], 90, {
    insert: { insertId: 'ins_window_casement', state: 'broken' },
  });
  push('mod_wall_solid', [-1, 0, 1], 90);

  // Right wall (gx = 1, inner faces -X => rotation 270)
  push('mod_wall_solid', [1, 0, -1], 270);
  push('mod_wall_solid', [1, 0, 0], 270);
  push('mod_wall_solid', [1, 0, 1], 270);

  // Layer 2 Snap-On Corner Pillars & Timber Beam Trim
  push('mod_pillar_corner', [-1, 0, -1], 0);
  push('mod_pillar_corner', [1, 0, -1], 90);
  push('mod_pillar_corner', [-1, 0, 1], 270);
  push('mod_pillar_corner', [1, 0, 1], 180);
  push('mod_trim_beam', [0, 0, -1], 0);

  // Interior staircase climbing to 2F along right side
  push('mod_stair_flight', [1, 0, 0], 0);

  // 2F Dual Floor+Ceiling Slabs (top = oak planks, bottom = dark ceiling beams!)
  for (let gx = -1; gx <= 1; gx++) {
    push('mod_floor_ceiling_dual', [gx, 1, -1], 0);
  }
  push('mod_floor_ceiling_dual', [-1, 1, 0], 0);
  push('mod_floor_ceiling_dual', [0, 1, 0], 0);

  // 2F Balcony Railings overlooking open 1F hall
  push('mod_railing_balcony', [-1, 1, 0], 180);
  push('mod_railing_balcony', [0, 1, 0], 180);

  // 2F Upper Back & Side Walls
  push('mod_wall_door_single', [0, 1, -1], 0);
  push('mod_wall_solid', [-1, 1, -1], 0);
  push('mod_wall_solid', [1, 1, -1], 0);
  push('mod_wall_window', [-1, 1, 0], 90);
  push('mod_wall_solid', [-1, 1, -1], 90);
  push('mod_wall_solid', [1, 1, -1], 270);
  push('mod_wall_solid', [1, 1, 0], 270);

  // Sloped Pitched Roof Layer (floorIndex = 2)
  for (let gx = -1; gx <= 1; gx++) {
    push('mod_roof_slope', [gx, 2, -1], 0);
    push('mod_roof_slope', [gx, 2, 1], 180);
  }

  return {
    version: 1,
    id: 'tavern-cottage-2f',
    name: { en: '2-Story Modular Tavern House', az: '2-Mərtəbəli Modulyar Taverna Evi' },
    themeId,
    blocks: b,
  };
}

/**
 * Prefab 2: Clean 9+ Block Kit Showcase row so the user can inspect every block individually,
 * test textures face-by-face, and toggle door/window/damage states directly.
 */
export function buildModularKitShowcasePrefab(themeId = 'stylized_warm_tavern'): BuildingPrefabBlueprint {
  const b: ModularBlockInstance[] = [
    makeBlock('sh_1', 'mod_wall_solid', [-3, 0, -1], 0, themeId),
    makeBlock('sh_2', 'mod_wall_door_arched', [-2, 0, -1], 0, themeId, {
      insert: { insertId: 'ins_door_arched_heavy', state: 'open' },
    }),
    makeBlock('sh_3', 'mod_wall_door_single', [-1, 0, -1], 0, themeId),
    makeBlock('sh_4', 'mod_wall_window', [0, 0, -1], 0, themeId, {
      insert: { insertId: 'ins_window_casement', state: 'open' },
    }),
    makeBlock('sh_5', 'mod_wall_archway', [1, 0, -1], 0, themeId),
    makeBlock('sh_6', 'mod_wall_door_double', [3, 0, -1], 0, themeId),
    makeBlock('sh_7', 'mod_floor_tile', [-3, 0, 1], 0, themeId),
    makeBlock('sh_8', 'mod_floor_ceiling_dual', [-2, 0, 1], 0, themeId),
    makeBlock('sh_9', 'mod_floor_trapdoor', [-1, 0, 1], 0, themeId, {
      insert: { insertId: 'ins_trapdoor_hatch', state: 'open' },
    }),
    makeBlock('sh_10', 'mod_stair_flight', [0, 0, 1], 0, themeId),
    makeBlock('sh_11', 'mod_railing_balcony', [1, 0, 1], 0, themeId),
    makeBlock('sh_12', 'mod_roof_slope', [2, 0, 1], 0, themeId),
    makeBlock('sh_13', 'mod_bridge_segment', [3, 0, 1], 0, themeId),
    makeBlock('sh_14', 'mod_castle_battlement', [3, 1, -1], 0, themeId),
    makeBlock('sh_15', 'mod_pillar_corner', [-3, 0, -1], 0, themeId),
    makeBlock('sh_16', 'mod_trim_beam', [-1, 0, -1], 0, themeId),
  ];

  return {
    version: 1,
    id: 'modular-kit-showcase',
    name: { en: 'All Modular Blocks Showcase', az: 'Bütün Modulyar Bloklar Vitrini' },
    themeId,
    blocks: b,
  };
}

/**
 * Prefab 3: Stone Keep Gatehouse + Bridge using the exact same modular system in Dark Stone theme!
 */
export function buildStoneKeepPrefab(): BuildingPrefabBlueprint {
  const themeId = 'dark_stone_tavern';
  const b: ModularBlockInstance[] = [];
  let idx = 1;
  const push = (
    type: ModularBlockType,
    pos: [number, number, number],
    rot: 0 | 90 | 180 | 270 = 0,
    extra: Partial<ModularBlockInstance> = {}
  ) => b.push(makeBlock(`keep_${idx++}`, type, pos, rot, themeId, extra));

  // Stone floor + approach bridge
  for (let gx = -1; gx <= 1; gx++) {
    for (let gz = -1; gz <= 0; gz++) {
      push('mod_floor_tile', [gx, 0, gz], 0);
    }
  }
  push('mod_bridge_segment', [0, 0, 1], 0);
  push('mod_bridge_segment', [0, 0, 2], 0);

  // Fortress walls with central arched gate & battlements on top
  push('mod_wall_solid', [-1, 0, 0], 180);
  push('mod_wall_door_arched', [0, 0, 0], 180, {
    insert: { insertId: 'ins_door_arched_heavy', state: 'closed' },
  });
  push('mod_wall_solid', [1, 0, 0], 180);
  push('mod_wall_solid', [-1, 0, -1], 0);
  push('mod_wall_window', [0, 0, -1], 0);
  push('mod_wall_solid', [1, 0, -1], 0);
  push('mod_wall_solid', [-1, 0, 0], 90);
  push('mod_wall_solid', [-1, 0, -1], 90);
  push('mod_wall_solid', [1, 0, 0], 270);
  push('mod_wall_solid', [1, 0, -1], 270);

  // Upper battlement deck
  for (let gx = -1; gx <= 1; gx++) {
    for (let gz = -1; gz <= 0; gz++) {
      push('mod_floor_ceiling_dual', [gx, 1, gz], 0);
    }
  }
  push('mod_castle_battlement', [-1, 1, 0], 180);
  push('mod_castle_battlement', [0, 1, 0], 180);
  push('mod_castle_battlement', [1, 1, 0], 180);
  push('mod_castle_battlement', [-1, 1, -1], 0);
  push('mod_castle_battlement', [0, 1, -1], 0);
  push('mod_castle_battlement', [1, 1, -1], 0);

  return {
    version: 1,
    id: 'stone-keep-tower',
    name: { en: 'Stone Castle Gatehouse & Bridge', az: 'Daş Qala Qapısı & Körpü' },
    themeId,
    blocks: b,
  };
}

/**
 * Validates imported MapBlueprintV1 / BuildingPrefab JSON and implements Master Handoff §5
 * Missing Asset Rule: instead of spawning ugly fallback boxes for unknown AI props, collects
 * clear Meshy AI recommendations!
 */
export function parseBuildingBlueprintJson(rawJson: string): {
  ok: boolean;
  blueprint?: BuildingPrefabBlueprint;
  missingAssets: string[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<BuildingPrefabBlueprint> & {
      props?: Array<{ assetId?: string }>;
    };
    if (!parsed || !Array.isArray(parsed.blocks)) {
      return { ok: false, missingAssets: [], error: 'JSON must contain a "blocks" array.' };
    }
    const validTypes = new Set<string>(MODULAR_BLOCK_CATALOG.map((c) => c.type));
    const missingAssets: string[] = [];
    const acceptedBlocks: ModularBlockInstance[] = [];

    for (const raw of parsed.blocks) {
      if (!raw || typeof raw.blockType !== 'string') continue;
      if (!validTypes.has(raw.blockType)) {
        if (!missingAssets.includes(raw.blockType)) {
          missingAssets.push(raw.blockType);
        }
        continue;
      }
      acceptedBlocks.push(raw as ModularBlockInstance);
    }

    if (Array.isArray(parsed.props)) {
      for (const prop of parsed.props) {
        if (prop?.assetId && !missingAssets.includes(prop.assetId)) {
          missingAssets.push(prop.assetId);
        }
      }
    }

    return {
      ok: true,
      missingAssets,
      blueprint: {
        version: 1,
        id: parsed.id || `imported_${Date.now()}`,
        name: parsed.name || { en: 'Imported Blueprint', az: 'İmport Edilmiş Bina' },
        themeId: parsed.themeId || 'stylized_warm_tavern',
        blocks: acceptedBlocks,
        customTextures: parsed.customTextures,
      },
    };
  } catch (err) {
    return { ok: false, missingAssets: [], error: String(err) };
  }
}

/**
 * 100% Real 4K Meshy Sculpted Modular House Showcase (5×5 tiles = 10m × 10m, 2 floors + rib-free seamless roof!).
 * Built purely out of the 15 newly generated Seamless House Kit GLBs:
 * - 1F: Hybrid stone-base + oak walls, hollow window/door walls + real leaded glass & wooden door, 90° hybrid corner joiners, oak & stone floor slabs
 * - 2F: Half-timber plaster walls, pure oak & stone accent walls, 90° wood/stone corners, dual ceiling/floor slabs
 * - Roof: Seamless rib-free roof slopes, seamless ridge cap, 3D triangular gable walls, chimney & roof dormers!
 */
export function buildSeamless3DHousePrefab(
  themeId: string = 'stylized_warm_tavern'
): BuildingPrefabBlueprint {
  const blocks: ModularBlockInstance[] = [];
  let seq = 1;
  const push = (
    blockType: ModularBlockType,
    gridPos: [number, number, number],
    rotationY: 0 | 90 | 180 | 270 = 0,
    extra?: Partial<ModularBlockInstance>
  ) => {
    blocks.push(makeBlock(`s3d_${seq++}`, blockType, gridPos, rotationY, themeId, extra));
  };

  // 1F Floors (5×5 = 10m × 10m): oak floor interior + cobblestone entry threshold
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -2; gz <= 2; gz++) {
      push(gz === 2 && gx === 0 ? 'mod_floor_stone_3d' : 'mod_floor_wood_3d', [gx, 0, gz], 0);
    }
  }
  // Front stone entry porch tile outside front door
  push('mod_floor_stone_3d', [0, 0, 3], 0);

  // 1F Perimeter Walls (100% 3D Sculpted Hybrid + Pure Stone Back + Window & Door Cutouts!)
  for (let gx = -2; gx <= 2; gx++) {
    // Back wall (gz = -2): solid stone foundation feel + hybrid wings
    push(gx === 0 ? 'mod_wall_stone_3d' : 'mod_wall_hybrid_3d', [gx, 0, -2], 0);
    // Front wall (gz = +2): centered doorway + flanking windows + hybrid corners
    if (gx === 0) push('mod_wall_door_3d', [gx, 0, 2], 180);
    else if (gx === -1 || gx === 1) push('mod_wall_window_3d', [gx, 0, 2], 180);
    else push('mod_wall_hybrid_3d', [gx, 0, 2], 180);
  }
  for (let gz = -2; gz <= 2; gz++) {
    // Left wall (gx = -2)
    push(gz === 0 ? 'mod_wall_window_3d' : 'mod_wall_hybrid_3d', [-2, 0, gz], 90);
    // Right wall (gx = +2)
    push(gz === 0 ? 'mod_wall_window_3d' : 'mod_wall_wood_3d', [2, 0, gz], 270);
  }
  // 1F Four 90° Hybrid Corner Joiners sitting cleanly on all 4 outer corners (local corner is at -X,-Z before rotation!)
  // rot 0 -> (-X,-Z) = NW [-2,-2]; rot 270 -> (+X,-Z) = NE [2,-2]; rot 90 -> (-X,+Z) = SW [-2,2]; rot 180 -> (+X,+Z) = SE [2,2]
  push('mod_corner_hybrid', [-2, 0, -2], 0);
  push('mod_corner_hybrid', [2, 0, -2], 270);
  push('mod_corner_hybrid', [-2, 0, 2], 90);
  push('mod_corner_hybrid', [2, 0, 2], 180);

  // 2F Dual Floor/Ceiling Slabs (thick opaque oak floor on top + exposed ceiling joists underneath!)
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -2; gz <= 2; gz++) {
      push('mod_ceiling_dual_3d', [gx, 1, gz], 0);
    }
  }

  // 2F Perimeter Walls (Pure Half-Timbered Plaster + Plaster Windows + 90° Oak Corner Joiners!)
  const upperWinExtra: Partial<ModularBlockInstance> = {
    faceTextures: { inner: 'plaster_cream_warm', outer: 'plaster_cream_warm', trim: 'wood_ceiling_beams' },
  };
  for (let gx = -2; gx <= 2; gx++) {
    push(gx === 0 ? 'mod_wall_window' : 'mod_wall_plaster_3d', [gx, 1, -2], 0, gx === 0 ? upperWinExtra : undefined);
    push(gx === 0 ? 'mod_wall_window' : 'mod_wall_plaster_3d', [gx, 1, 2], 180, gx === 0 ? upperWinExtra : undefined);
  }
  for (let gz = -2; gz <= 2; gz++) {
    push(gz === 0 ? 'mod_wall_window' : 'mod_wall_plaster_3d', [-2, 1, gz], 90, gz === 0 ? upperWinExtra : undefined);
    push(gz === 0 ? 'mod_wall_window' : 'mod_wall_plaster_3d', [2, 1, gz], 270, gz === 0 ? upperWinExtra : undefined);
  }
  push('mod_corner_wood', [-2, 1, -2], 0);
  push('mod_corner_wood', [2, 1, -2], 270);
  push('mod_corner_wood', [-2, 1, 2], 90);
  push('mod_corner_wood', [2, 1, 2], 180);

  // Seamless Rib-Free Roof Shell (5 tiles wide: -2, -1, 0 ridge, +1, +2) + 3D Gable Triangles + Chimney + Dormers!
  push('mod_roof_gable_end', [0, 2, -2], 0, { spanTilesOverride: 5 });
  push('mod_roof_gable_end', [0, 2, 2], 180, { spanTilesOverride: 5 });
  for (let gz = -2; gz <= 2; gz++) {
    push('mod_roof_slope', [-2, 2, gz], 270, { elevationOffset: 0.0 });
    push('mod_roof_slope', [-1, 2, gz], 270, { elevationOffset: 0.9 });
    push('mod_roof_ridge_peak', [0, 2, gz], 0, { elevationOffset: 1.8 });
    push('mod_roof_slope', [1, 2, gz], 90, { elevationOffset: 0.9 });
    push('mod_roof_slope', [2, 2, gz], 90, { elevationOffset: 0.0 });
  }
  push('mod_chimney_stone', [-2, 2, 0], 90);
  push('mod_roof_dormer', [1, 2, 0], 270, { elevationOffset: 1.0 });

  return {
    version: 1,
    id: 'seamless-3d-house-kit',
    name: {
      en: '100% 3D Seamless House (15-Part Kit)',
      az: '100% 3D Tikişsiz Ev (15 Hissəli Paket)',
    },
    themeId,
    blocks,
    placedGlbs: [
      {
        instanceId: 's3d_glb_table',
        assetId: 'tavern_table_round',
        url: './models/tavern_table_round.glb',
        targetHeightMeters: 0.82,
        position: [0, 0, 0],
        rotationY: 0,
        source: 'own_private',
      },
      {
        instanceId: 's3d_glb_fireplace',
        assetId: 'tavern_fireplace',
        url: './models/tavern_fireplace.glb',
        targetHeightMeters: 3.05,
        position: [-4.15, 0, 0],
        rotationY: 90,
        source: 'own_private',
      },
    ],
  };
}
