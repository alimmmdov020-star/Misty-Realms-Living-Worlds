import {
  getModularBlockDef,
  makeDefaultFaceTexturesForBlock,
  MODULAR_GRID_SIZE,
  ModularBlockInstance,
  ModularBlockType,
} from './modularBuilding';

/**
 * Misty Realms — Smart Building Engine (Pure Logic, Zero Three.js Dependency)
 *
 * Solves every overlap, seam clash, and tedious click problem in modular 3D house building:
 * 1. Canonical Edge Keys: opposing neighbor cells sharing the same physical edge resolve to ONE slot.
 * 2. Smart Edge-Snap: hovering near a cell's N/S/E/W border auto-orients walls/doors/windows.
 * 3. Smart In-Place Upgrade: placing a Window/Door on a Solid Wall cleanly replaces it (0 overlap).
 * 4. Auto-Corner Joiners: automatically places & cleans up 90° corner pillars wherever perpendicular walls meet.
 * 5. Drag-to-Build Rooms: drag a rectangle to lay floors + perimeter walls + corners in one gesture.
 * 6. 1-Click Auto-Roof: caps the highest floor's footprint cleanly with pitched slopes, ridge & gables.
 */

export type BlockOccupancyLayer =
  | 'wall-edge'
  | 'floor-cell'
  | 'ceiling-cell'
  | 'roof-cell'
  | 'corner-vertex'
  | 'accent';

export type BuildBrushMode = 'smart-edge' | 'room-drag';
export type SmartPlacementStatus = 'valid' | 'replace' | 'duplicate';

export interface SmartPlacementTarget {
  gridPos: [number, number, number];
  rotationY: 0 | 90 | 180 | 270;
  layer: BlockOccupancyLayer;
  slotKey: string;
  status: SmartPlacementStatus;
  replacedBlockId?: string;
}

const WALL_EDGE_TYPES = new Set<ModularBlockType>([
  'mod_wall_solid',
  'mod_wall_stone_3d',
  'mod_wall_wood_3d',
  'mod_wall_hybrid_3d',
  'mod_wall_plaster_3d',
  'mod_wall_window_3d',
  'mod_wall_door_3d',
  'mod_wall_door_single',
  'mod_wall_door_double',
  'mod_wall_door_arched',
  'mod_wall_window',
  'mod_wall_archway',
  'mod_railing_balcony',
  'mod_castle_battlement',
]);

const FLOOR_CELL_TYPES = new Set<ModularBlockType>([
  'mod_floor_tile',
  'mod_floor_wood_3d',
  'mod_floor_stone_3d',
  'mod_floor_ceiling_dual',
  'mod_ceiling_dual_3d',
  'mod_floor_trapdoor',
  'mod_bridge_segment',
]);

const CEILING_CELL_TYPES = new Set<ModularBlockType>(['mod_ceiling_tile']);

const ROOF_CELL_TYPES = new Set<ModularBlockType>([
  'mod_roof_slope',
  'mod_roof_ridge_peak',
  'mod_roof_eave_overhang',
  'mod_roof_valley_junction',
]);

const CORNER_VERTEX_TYPES = new Set<ModularBlockType>([
  'mod_corner_stone',
  'mod_corner_wood',
  'mod_corner_hybrid',
]);

export function getBlockOccupancyLayer(blockType: ModularBlockType): BlockOccupancyLayer {
  if (WALL_EDGE_TYPES.has(blockType)) return 'wall-edge';
  if (FLOOR_CELL_TYPES.has(blockType)) return 'floor-cell';
  if (CEILING_CELL_TYPES.has(blockType)) return 'ceiling-cell';
  if (ROOF_CELL_TYPES.has(blockType)) return 'roof-cell';
  if (CORNER_VERTEX_TYPES.has(blockType)) return 'corner-vertex';
  return 'accent';
}

export function isWallEdgeBlock(blockType: ModularBlockType): boolean {
  return WALL_EDGE_TYPES.has(blockType);
}

/**
 * Returns the canonical physical wall edge descriptor so opposing walls on adjacent cells
 * (e.g. cell [0,0,0] rot=0 North edge and cell [0,0,-1] rot=180 South edge) map to the EXACT same key!
 *
 * Grid convention (matching ModularBuildingRenderer wallZ = -W/2 + T/2):
 * - rot = 0:   North edge of (gx, gz) -> horizontal edge along Z = gz - 0.5, spanning X in [gx - 0.5, gx + 0.5]
 * - rot = 180: South edge of (gx, gz) -> horizontal edge along Z = gz + 0.5, spanning X in [gx - 0.5, gx + 0.5]
 * - rot = 90:  West  edge of (gx, gz) -> vertical edge along X = gx - 0.5, spanning Z in [gz - 0.5, gz + 0.5]
 * - rot = 270: East  edge of (gx, gz) -> vertical edge along X = gx + 0.5, spanning Z in [gz - 0.5, gz + 0.5]
 *
 * To avoid floating-point keys, integer edge indices are used:
 * - Horizontal edge at Z = (gz - 0.5) => edgeZ = gz; at Z = (gz + 0.5) => edgeZ = gz + 1.
 * - Vertical edge at X = (gx - 0.5) => edgeX = gx; at X = (gx + 0.5) => edgeX = gx + 1.
 */
export interface CanonicalWallEdge {
  orientation: 'H' | 'V';
  floor: number;
  /** For H: cell gx; for V: integer grid line X (real X = (edgeX - 0.5) * 2m) */
  x: number;
  /** For H: integer grid line Z (real Z = (edgeZ - 0.5) * 2m); for V: cell gz */
  z: number;
  key: string;
}

export function getCanonicalWallEdge(
  gridPos: [number, number, number],
  rotationY: 0 | 90 | 180 | 270
): CanonicalWallEdge {
  const [gx, floor, gz] = gridPos;
  if (rotationY === 0) {
    return { orientation: 'H', floor, x: gx, z: gz, key: `H:${floor}:${gx}:${gz}` };
  }
  if (rotationY === 180) {
    return { orientation: 'H', floor, x: gx, z: gz + 1, key: `H:${floor}:${gx}:${gz + 1}` };
  }
  if (rotationY === 90) {
    return { orientation: 'V', floor, x: gx, z: gz, key: `V:${floor}:${gx}:${gz}` };
  }
  // rotationY === 270
  return { orientation: 'V', floor, x: gx + 1, z: gz, key: `V:${floor}:${gx + 1}:${gz}` };
}

/**
 * Returns the integer grid vertex (vx, floor, vz) for a corner pillar block.
 * Real world coordinates of vertex (vx, vz) are ((vx - 0.5) * 2m, (vz - 0.5) * 2m).
 * Matches ModularBuildingRenderer corner local offset (-0.85, 0, -0.85):
 * - rot = 0   -> NW vertex of (gx, gz) => (gx, gz)
 * - rot = 270 -> NE vertex of (gx, gz) => (gx + 1, gz)
 * - rot = 90  -> SW vertex of (gx, gz) => (gx, gz + 1)
 * - rot = 180 -> SE vertex of (gx, gz) => (gx + 1, gz + 1)
 */
export function getCornerVertexKey(
  gridPos: [number, number, number],
  rotationY: 0 | 90 | 180 | 270
): string {
  const [gx, floor, gz] = gridPos;
  const vx = rotationY === 270 || rotationY === 180 ? gx + 1 : gx;
  const vz = rotationY === 90 || rotationY === 180 ? gz + 1 : gz;
  return `K:${floor}:${vx}:${vz}`;
}

export function getBlockOccupancyKey(
  blockType: ModularBlockType,
  gridPos: [number, number, number],
  rotationY: 0 | 90 | 180 | 270
): string {
  const layer = getBlockOccupancyLayer(blockType);
  const [gx, floor, gz] = gridPos;
  switch (layer) {
    case 'wall-edge':
      return getCanonicalWallEdge(gridPos, rotationY).key;
    case 'floor-cell':
      return `F:${floor}:${gx}:${gz}`;
    case 'ceiling-cell':
      return `C:${floor}:${gx}:${gz}`;
    case 'roof-cell':
      return `R:${floor}:${gx}:${gz}`;
    case 'corner-vertex':
      return getCornerVertexKey(gridPos, rotationY);
    case 'accent':
      return `A:${floor}:${gx}:${gz}:${rotationY}:${blockType}`;
  }
}

/**
 * Snaps a raw world-space pointer hit (worldX, worldZ) onto the smartest grid cell and rotation.
 * For wall-edge blocks, automatically picks the nearest N/S/E/W cell edge so users never have to
 * spam Rotate hoping to hit the right wall side!
 */
export function snapPointerToSmartPlacement(
  worldX: number,
  worldZ: number,
  activeFloor: number,
  blockType: ModularBlockType,
  manualRotationY: 0 | 90 | 180 | 270,
  existingBlocks: readonly ModularBlockInstance[],
  smartEdgeSnapEnabled = true
): SmartPlacementTarget {
  const gx = Math.round(worldX / MODULAR_GRID_SIZE) || 0;
  const gz = Math.round(worldZ / MODULAR_GRID_SIZE) || 0;
  const layer = getBlockOccupancyLayer(blockType);

  let rotationY: 0 | 90 | 180 | 270 = manualRotationY;
  if (smartEdgeSnapEnabled && layer === 'wall-edge') {
    // Fractional offset inside [-1.0, +1.0] meters around cell center (gx * 2, gz * 2)
    const localX = worldX - gx * MODULAR_GRID_SIZE;
    const localZ = worldZ - gz * MODULAR_GRID_SIZE;
    if (Math.abs(localZ) >= Math.abs(localX)) {
      rotationY = localZ <= 0 ? 0 : 180;
    } else {
      rotationY = localX <= 0 ? 90 : 270;
    }
  }

  const gridPos: [number, number, number] = [gx, activeFloor, gz];
  const slotKey = getBlockOccupancyKey(blockType, gridPos, rotationY);

  const colliding = existingBlocks.find(
    (b) => getBlockOccupancyKey(b.blockType, b.gridPos, b.rotationY) === slotKey
  );

  let status: SmartPlacementStatus = 'valid';
  let replacedBlockId: string | undefined;

  if (colliding) {
    if (colliding.blockType === blockType && colliding.rotationY === rotationY) {
      status = 'duplicate';
      replacedBlockId = colliding.id;
    } else {
      status = 'replace';
      replacedBlockId = colliding.id;
    }
  }

  return {
    gridPos,
    rotationY,
    layer,
    slotKey,
    status,
    replacedBlockId,
  };
}

function createSmartBlock(
  idPrefix: string,
  blockType: ModularBlockType,
  gridPos: [number, number, number],
  rotationY: 0 | 90 | 180 | 270,
  themeId: string,
  extra: Partial<ModularBlockInstance> = {}
): ModularBlockInstance {
  const def = getModularBlockDef(blockType);
  return {
    id: `${idPrefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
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
 * Reconciles automatic 90° corner joiner pillars across every floor:
 * - Any vertex (vx, floor, vz) touched by BOTH a horizontal wall and a vertical wall receives a clean corner joiner.
 * - Stale `autoGenerated` corner joiners with no perpendicular junction are removed automatically.
 * - Manually placed corner pillars (`autoGenerated !== true`) are always preserved without duplication.
 */
export function reconcileAutoCorners(
  blocks: readonly ModularBlockInstance[],
  themeId: string
): ModularBlockInstance[] {
  // Keep all non-auto-generated blocks intact
  const kept = blocks.filter(
    (b) => !(b.autoGenerated && CORNER_VERTEX_TYPES.has(b.blockType))
  );

  // Track manual corner vertices so we never double-place on top of them
  const occupiedCornerKeys = new Set<string>();
  for (const b of kept) {
    if (CORNER_VERTEX_TYPES.has(b.blockType)) {
      occupiedCornerKeys.add(getCornerVertexKey(b.gridPos, b.rotationY));
    }
  }

  // Track vertices touched by horizontal vs vertical structural walls (excluding railings)
  // Also record which side of the grid line each wall sits on so the corner pillar hugs the exact
  // physical wall intersection (0.000m seam gap on NW, NE, SW, and SE corners!).
  const vertexState = new Map<
    string,
    {
      floor: number;
      vx: number;
      vz: number;
      hasH: boolean;
      hasV: boolean;
      hSide: 'pos' | 'neg';
      vSide: 'pos' | 'neg';
      hasStone: boolean;
      hasWood: boolean;
    }
  >();

  const markVertex = (
    floor: number,
    vx: number,
    vz: number,
    ori: 'H' | 'V',
    side: 'pos' | 'neg',
    blockType: ModularBlockType
  ) => {
    const key = `K:${floor}:${vx}:${vz}`;
    let entry = vertexState.get(key);
    if (!entry) {
      entry = {
        floor,
        vx,
        vz,
        hasH: false,
        hasV: false,
        hSide: 'pos',
        vSide: 'pos',
        hasStone: false,
        hasWood: false,
      };
      vertexState.set(key, entry);
    }
    if (ori === 'H') {
      entry.hasH = true;
      entry.hSide = side;
    } else {
      entry.hasV = true;
      entry.vSide = side;
    }
    if (blockType === 'mod_wall_stone_3d') entry.hasStone = true;
    if (blockType === 'mod_wall_wood_3d' || blockType === 'mod_wall_plaster_3d') {
      entry.hasWood = true;
    }
  };

  for (const b of kept) {
    if (!WALL_EDGE_TYPES.has(b.blockType)) continue;
    if (b.blockType === 'mod_railing_balcony' || b.blockType === 'mod_castle_battlement') continue;
    const edge = getCanonicalWallEdge(b.gridPos, b.rotationY);
    if (edge.orientation === 'H') {
      // rot=0 sits on +Z side of grid line edge.z; rot=180 sits on -Z side of grid line edge.z
      const hSide: 'pos' | 'neg' = b.rotationY === 180 ? 'neg' : 'pos';
      markVertex(edge.floor, edge.x, edge.z, 'H', hSide, b.blockType);
      markVertex(edge.floor, edge.x + 1, edge.z, 'H', hSide, b.blockType);
    } else {
      // rot=90 sits on +X side of grid line edge.x; rot=270 sits on -X side of grid line edge.x
      const vSide: 'pos' | 'neg' = b.rotationY === 270 ? 'neg' : 'pos';
      markVertex(edge.floor, edge.x, edge.z, 'V', vSide, b.blockType);
      markVertex(edge.floor, edge.x, edge.z + 1, 'V', vSide, b.blockType);
    }
  }

  const autoCorners: ModularBlockInstance[] = [];
  for (const [key, st] of vertexState.entries()) {
    if (!st.hasH || !st.hasV) continue;
    if (occupiedCornerKeys.has(key)) continue;

    const cornerType: ModularBlockType =
      st.floor >= 1
        ? 'mod_corner_wood'
        : st.hasStone && !st.hasWood
        ? 'mod_corner_stone'
        : 'mod_corner_hybrid';

    // Map (vSide, hSide) to exact cell & rotationY so local (-0.85, -0.85) lands on the exact wall intersection:
    // - (+X, +Z) => [vx,     vz],     rot=0   (NW)
    // - (-X, +Z) => [vx - 1, vz],     rot=270 (NE)
    // - (+X, -Z) => [vx,     vz - 1], rot=90  (SW)
    // - (-X, -Z) => [vx - 1, vz - 1], rot=180 (SE)
    const cx = st.vSide === 'neg' ? st.vx - 1 : st.vx;
    const cz = st.hSide === 'neg' ? st.vz - 1 : st.vz;
    const rot: 0 | 90 | 180 | 270 =
      st.vSide === 'pos' && st.hSide === 'pos'
        ? 0
        : st.vSide === 'neg' && st.hSide === 'pos'
        ? 270
        : st.vSide === 'pos' && st.hSide === 'neg'
        ? 90
        : 180;

    autoCorners.push(
      createSmartBlock('autocorner', cornerType, [cx, st.floor, cz], rot, themeId, {
        autoGenerated: true,
      })
    );
  }

  return [...kept, ...autoCorners];
}

export interface SmartPlaceResult {
  blocks: ModularBlockInstance[];
  placedBlock: ModularBlockInstance | null;
  action: 'placed' | 'replaced' | 'blocked-duplicate';
}

/**
 * Smartly places a single block with zero-overlap protection, automatic in-place wall upgrading,
 * and automatic 90° corner pillar reconciliation.
 */
export function smartPlaceBlock(
  existingBlocks: readonly ModularBlockInstance[],
  target: SmartPlacementTarget,
  blockType: ModularBlockType,
  themeId: string,
  autoCorners = true
): SmartPlaceResult {
  if (target.status === 'duplicate') {
    return {
      blocks: [...existingBlocks],
      placedBlock: null,
      action: 'blocked-duplicate',
    };
  }

  const withoutColliding = target.replacedBlockId
    ? existingBlocks.filter((b) => b.id !== target.replacedBlockId)
    : [...existingBlocks];

  const newBlock = createSmartBlock('blk', blockType, target.gridPos, target.rotationY, themeId);
  const nextRaw = [...withoutColliding, newBlock];
  const reconciled =
    autoCorners && isWallEdgeBlock(blockType)
      ? reconcileAutoCorners(nextRaw, themeId)
      : nextRaw;

  return {
    blocks: reconciled,
    placedBlock: newBlock,
    action: target.status === 'replace' ? 'replaced' : 'placed',
  };
}

/**
 * Removes a block cleanly and reconciles orphaned auto-generated corners.
 */
export function smartRemoveBlock(
  existingBlocks: readonly ModularBlockInstance[],
  blockId: string,
  themeId: string,
  autoCorners = true
): ModularBlockInstance[] {
  const removed = existingBlocks.find((b) => b.id === blockId);
  const filtered = existingBlocks.filter((b) => b.id !== blockId);
  if (autoCorners && removed && isWallEdgeBlock(removed.blockType)) {
    return reconcileAutoCorners(filtered, themeId);
  }
  return filtered;
}

export interface SmartRoomOptions {
  startCell: [number, number];
  endCell: [number, number];
  floorIndex: number;
  wallType: ModularBlockType;
  floorType?: ModularBlockType;
  themeId: string;
  autoCorners?: boolean;
}

/**
 * Drag-to-Build Room: creates a clean, zero-overlap rectangular room (floors + perimeter walls + auto-corners).
 * If dragged adjacent to an existing room, shared edges that already have walls/doors are preserved cleanly!
 */
export function buildSmartRoomRect(
  existingBlocks: readonly ModularBlockInstance[],
  options: SmartRoomOptions
): { blocks: ModularBlockInstance[]; addedCount: number } {
  const minX = Math.min(options.startCell[0], options.endCell[0]);
  const maxX = Math.max(options.startCell[0], options.endCell[0]);
  const minZ = Math.min(options.startCell[1], options.endCell[1]);
  const maxZ = Math.max(options.startCell[1], options.endCell[1]);
  const fl = options.floorIndex;

  const wallType: ModularBlockType = isWallEdgeBlock(options.wallType)
    ? options.wallType
    : 'mod_wall_solid';
  const floorType: ModularBlockType =
    options.floorType ?? (fl >= 1 ? 'mod_floor_ceiling_dual' : 'mod_floor_tile');

  const occupiedKeys = new Set<string>(
    existingBlocks.map((b) => getBlockOccupancyKey(b.blockType, b.gridPos, b.rotationY))
  );

  const additions: ModularBlockInstance[] = [];
  const tryAdd = (
    type: ModularBlockType,
    pos: [number, number, number],
    rot: 0 | 90 | 180 | 270
  ) => {
    const key = getBlockOccupancyKey(type, pos, rot);
    if (occupiedKeys.has(key)) return;
    occupiedKeys.add(key);
    additions.push(createSmartBlock('room', type, pos, rot, options.themeId));
  };

  // 1. Interior floors
  for (let gx = minX; gx <= maxX; gx++) {
    for (let gz = minZ; gz <= maxZ; gz++) {
      tryAdd(floorType, [gx, fl, gz], 0);
    }
  }

  // 2. North & South perimeter walls
  for (let gx = minX; gx <= maxX; gx++) {
    tryAdd(wallType, [gx, fl, minZ], 0);
    tryAdd(wallType, [gx, fl, maxZ], 180);
  }

  // 3. West & East perimeter walls
  for (let gz = minZ; gz <= maxZ; gz++) {
    tryAdd(wallType, [minX, fl, gz], 90);
    tryAdd(wallType, [maxX, fl, gz], 270);
  }

  const combined = [...existingBlocks, ...additions];
  const finalBlocks =
    options.autoCorners !== false
      ? reconcileAutoCorners(combined, options.themeId)
      : combined;

  return {
    blocks: finalBlocks,
    addedCount: additions.length,
  };
}

/**
 * 1-Click Auto-Roof: scans the highest habitable floor (0 or 1) footprint and caps it cleanly
 * with continuous pitched roof slopes, centered ridge caps (for odd widths), and exact-span gable walls!
 */
export function generateAutoRoof(
  existingBlocks: readonly ModularBlockInstance[],
  themeId: string
): { blocks: ModularBlockInstance[]; roofFloor: number; roofBlockCount: number } {
  // Strip any previously auto-generated roof pieces so re-running updates cleanly
  const baseBlocks = existingBlocks.filter(
    (b) =>
      !(
        b.autoGenerated &&
        (ROOF_CELL_TYPES.has(b.blockType) ||
          b.blockType === 'mod_roof_gable_end' ||
          b.blockType === 'mod_roof_truss_aframe')
      )
  );

  // Find highest occupied habitable floor (0 or 1)
  const habitable = baseBlocks.filter(
    (b) =>
      b.gridPos[1] <= 1 &&
      (FLOOR_CELL_TYPES.has(b.blockType) || WALL_EDGE_TYPES.has(b.blockType))
  );

  if (habitable.length === 0) {
    return { blocks: baseBlocks, roofFloor: 1, roofBlockCount: 0 };
  }

  const topHabitableFloor = Math.max(...habitable.map((b) => b.gridPos[1]));
  const roofFloor = topHabitableFloor + 1;

  const topBlocks = habitable.filter((b) => b.gridPos[1] === topHabitableFloor);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const b of topBlocks) {
    const [gx, , gz] = b.gridPos;
    if (gx < minX) minX = gx;
    if (gx > maxX) maxX = gx;
    if (gz < minZ) minZ = gz;
    if (gz > maxZ) maxZ = gz;
  }

  const spanX = maxX - minX + 1;
  const roofBlocks: ModularBlockInstance[] = [];
  const halfSteps = Math.floor(spanX / 2);
  const isOddSpan = spanX % 2 === 1;
  const centerX = minX + halfSteps;

  // Build pitched roof rows running along Z, sloping smoothly up toward X center
  for (let gz = minZ; gz <= maxZ; gz++) {
    for (let i = 0; i < halfSteps; i++) {
      const leftX = minX + i;
      const rightX = maxX - i;
      const elev = Number((i * 0.9).toFixed(2));
      roofBlocks.push(
        createSmartBlock('autoroof', 'mod_roof_slope', [leftX, roofFloor, gz], 270, themeId, {
          elevationOffset: elev,
          autoGenerated: true,
        })
      );
      roofBlocks.push(
        createSmartBlock('autoroof', 'mod_roof_slope', [rightX, roofFloor, gz], 90, themeId, {
          elevationOffset: elev,
          autoGenerated: true,
        })
      );
    }

    if (isOddSpan) {
      roofBlocks.push(
        createSmartBlock('autoroof', 'mod_roof_ridge_peak', [centerX, roofFloor, gz], 0, themeId, {
          elevationOffset: Number((halfSteps * 0.9).toFixed(2)),
          autoGenerated: true,
        })
      );
    }
  }

  // Seal front & back gable triangles cleanly matching exact building width!
  const gableCenterX = isOddSpan ? centerX : (minX + maxX) / 2;
  roofBlocks.push(
    createSmartBlock('autoroof', 'mod_roof_gable_end', [gableCenterX, roofFloor, minZ], 0, themeId, {
      spanTilesOverride: spanX,
      autoGenerated: true,
    })
  );
  roofBlocks.push(
    createSmartBlock('autoroof', 'mod_roof_gable_end', [gableCenterX, roofFloor, maxZ], 180, themeId, {
      spanTilesOverride: spanX,
      autoGenerated: true,
    })
  );

  return {
    blocks: [...baseBlocks, ...roofBlocks],
    roofFloor,
    roofBlockCount: roofBlocks.length,
  };
}

/**
 * Deduplicates any overlapping blocks occupying the same canonical spatial slot (keeps the latest block).
 */
export function removeOverlappingBlocks(
  blocks: readonly ModularBlockInstance[]
): { blocks: ModularBlockInstance[]; removedCount: number } {
  const seen = new Map<string, number>();
  const kept: ModularBlockInstance[] = [];

  for (const b of blocks) {
    const key = getBlockOccupancyKey(b.blockType, b.gridPos, b.rotationY);
    const prevIndex = seen.get(key);
    if (prevIndex !== undefined) {
      // Replace older colliding slot entry with newer one
      kept[prevIndex] = b;
    } else {
      seen.set(key, kept.length);
      kept.push(b);
    }
  }

  return {
    blocks: kept,
    removedCount: blocks.length - kept.length,
  };
}
