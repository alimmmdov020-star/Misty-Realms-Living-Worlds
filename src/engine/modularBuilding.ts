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
  | 'mod_wall_door_single'
  | 'mod_wall_door_double'
  | 'mod_wall_door_arched'
  | 'mod_wall_window'
  | 'mod_wall_archway'
  | 'mod_floor_tile'
  | 'mod_ceiling_tile'
  | 'mod_floor_ceiling_dual'
  | 'mod_stair_flight'
  | 'mod_railing_balcony'
  | 'mod_roof_slope'
  | 'mod_pillar_corner'
  | 'mod_trim_beam'
  | 'mod_floor_trapdoor'
  | 'mod_bridge_segment'
  | 'mod_castle_battlement';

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
    insertGlbUrl: './models/modular/inserts/door_heavy_leaf_12x29.glb',
    supportsInsertState: true,
  },
  {
    type: 'mod_wall_door_single',
    layer: 'structure',
    label: { en: 'Single Doorway Wall (2m)', az: 'Tək Qapılı Divar (2m)' },
    shortLabel: { en: '1× Door', az: 'Tək Qapı' },
    spanTiles: 1,
    defaultInsertId: 'ins_door_interior_leaf',
    insertGlbUrl: './models/modular/inserts/door_interior_leaf_16x26.glb',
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
    insertGlbUrl: './models/modular/inserts/window_casement_leaf_06x16.glb',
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
    label: { en: 'Wooden Staircase', az: 'Taxta Pilləkən' },
    shortLabel: { en: 'Stairs', az: 'Pilləkən' },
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
    label: { en: 'Sloped Roof Panel', az: 'Dam Yamacı (Krişa)' },
    shortLabel: { en: 'Roof', az: 'Dam' },
    spanTiles: 1,
    meshyGlbUrl: './models/modular/roof_slope_2x3.glb',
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
    meshyGlbUrl: './models/modular/trim_timber_beam.glb',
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
  return [gx * MODULAR_GRID_SIZE, getFloorBaseY(floorIndex), gz * MODULAR_GRID_SIZE];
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
  if (blockType === 'mod_roof_slope') {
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
