import * as THREE from 'three';
import {
  sampleFlattenWeight,
  sampleFlattenedHeight,
  type WorldBlueprintV2,
} from './tabletopBlueprint';
import { getWorldSampler } from './tabletopSampler';
import {
  tabletopToWorldCoords,
  type FocusBounds,
  type TableSize,
} from '../../store/useTabletopMapStore';
import { BASE_SLAB, MAX_RELIEF } from './tabletopConstants';

export const TERRAIN_SEGMENTS_X = 96;
export const TERRAIN_SEGMENTS_Z = 64;

/* -------------------------------------------------------------------------- */
/*  Relief normalisation                                                       */
/* -------------------------------------------------------------------------- */

export interface ReliefProfile {
  minH: number;
  maxH: number;
  waterLevel: number;
  /** Meters of terrain -> normalised 0..1 relief. */
  normalize: (heightMeters: number) => number;
  /** Meters of terrain -> table-local Y (0 .. MAX_RELIEF). */
  toRelief: (heightMeters: number) => number;
}

const EXPONENT = 0.78;
const profileCache = new Map<string, ReliefProfile>();

function boundsKey(bp: WorldBlueprintV2, b: FocusBounds): string {
  return `${bp.id}|${bp.seed}|${b.centerX}|${b.centerZ}|${b.halfWidth}|${b.halfDepth}|${bp.terrainFeatures.length}|${bp.flattenZones.length}`;
}

/** Scans the region once and returns how real heights map to the 0..0.11 m relief. */
export function getReliefProfile(blueprint: WorldBlueprintV2, bounds: FocusBounds, tableSize: TableSize): ReliefProfile {
  const key = boundsKey(blueprint, bounds);
  const cached = profileCache.get(key);
  if (cached) return cached;

  const sampler = getWorldSampler(blueprint.seed);
  let minH = Infinity;
  let maxH = -Infinity;
  for (let iz = 0; iz <= TERRAIN_SEGMENTS_Z; iz++) {
    for (let ix = 0; ix <= TERRAIN_SEGMENTS_X; ix++) {
      const tx = (ix / TERRAIN_SEGMENTS_X - 0.5) * tableSize.width;
      const tz = (iz / TERRAIN_SEGMENTS_Z - 0.5) * tableSize.depth;
      const w = tabletopToWorldCoords(tx, tz, bounds, tableSize);
      const h = Math.max(sampleFlattenedHeight(w.x, w.z, blueprint, sampler), blueprint.waterLevel);
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
  }
  if (!(maxH > minH)) maxH = minH + 1;
  const range = maxH - minH;
  const normalize = (h: number): number => {
    const t = Math.min(1, Math.max(0, (h - minH) / range));
    return Math.pow(t, EXPONENT);
  };
  const profile: ReliefProfile = {
    minH,
    maxH,
    waterLevel: blueprint.waterLevel,
    normalize,
    toRelief: (h) => normalize(h) * MAX_RELIEF,
  };
  if (profileCache.size > 12) profileCache.clear();
  profileCache.set(key, profile);
  return profile;
}

/* -------------------------------------------------------------------------- */
/*  Terrain mesh                                                               */
/* -------------------------------------------------------------------------- */

export interface TabletopTerrain {
  geometry: THREE.BufferGeometry;
  skirt: THREE.BufferGeometry;
  /** Relief grid (table-local Y per vertex) â€“ handy for marker placement. */
  reliefGrid: Float32Array;
}

function strataColor(t: number, out: THREE.Color): THREE.Color {
  // Layered cross-section: dark soil at the base -> ochre -> pale topsoil
  if (t < 0.35) return out.setRGB(0.22, 0.15, 0.1);
  if (t < 0.7) return out.setRGB(0.42, 0.3, 0.18);
  return out.setRGB(0.62, 0.5, 0.32);
}

function buildSkirt(grid: Float32Array, tableSize: TableSize): THREE.BufferGeometry {
  const nx = TERRAIN_SEGMENTS_X + 1;
  const nz = TERRAIN_SEGMENTS_Z + 1;
  const hw = tableSize.width / 2;
  const hd = tableSize.depth / 2;
  const bottom = -BASE_SLAB;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const c = new THREE.Color();

  const addStrip = (points: Array<[number, number, number]>): void => {
    const start = positions.length / 3;
    for (const [x, y, z] of points) {
      positions.push(x, y, z, x, bottom, z);
      strataColor(0.9, c);
      colors.push(c.r, c.g, c.b);
      strataColor(0.1, c);
      colors.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < points.length - 1; i++) {
      const a = start + i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };

  const north: Array<[number, number, number]> = [];
  const south: Array<[number, number, number]> = [];
  for (let ix = 0; ix < nx; ix++) {
    const x = -hw + (ix / TERRAIN_SEGMENTS_X) * tableSize.width;
    north.push([x, grid[ix], -hd]);
    south.push([x, grid[(nz - 1) * nx + ix], hd]);
  }
  const west: Array<[number, number, number]> = [];
  const east: Array<[number, number, number]> = [];
  for (let iz = 0; iz < nz; iz++) {
    const z = -hd + (iz / TERRAIN_SEGMENTS_Z) * tableSize.depth;
    west.push([-hw, grid[iz * nx], z]);
    east.push([hw, grid[iz * nx + nx - 1], z]);
  }
  addStrip(north);
  addStrip(south);
  addStrip(west);
  addStrip(east);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * GPU-friendly `PlaneGeometry(width, depth, 96, 64)` displaced with the DM
 * world's flattened height field, normalised to [0, MAX_RELIEF].
 */
export function buildTabletopTerrain(
  blueprint: WorldBlueprintV2,
  bounds: FocusBounds,
  tableSize: TableSize,
  profile: ReliefProfile,
): TabletopTerrain {
  const sampler = getWorldSampler(blueprint.seed);
  const geometry = new THREE.PlaneGeometry(tableSize.width, tableSize.depth, TERRAIN_SEGMENTS_X, TERRAIN_SEGMENTS_Z);
  geometry.rotateX(-Math.PI / 2); // lie flat: +Y up, rows run north -> south

  const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
  const count = pos.count;
  const relief = new Float32Array(count);
  const aRelief = new Float32Array(count);
  const aWater = new Float32Array(count);
  const aForest = new Float32Array(count);
  const aFlat = new Float32Array(count);
  const maxDepth = 14;

  for (let i = 0; i < count; i++) {
    const tx = pos.getX(i);
    const tz = pos.getZ(i);
    const w = tabletopToWorldCoords(tx, tz, bounds, tableSize);
    const h = sampleFlattenedHeight(w.x, w.z, blueprint, sampler);
    const clamped = Math.max(h, blueprint.waterLevel);
    const n = profile.normalize(clamped);
    aRelief[i] = n;
    relief[i] = n * MAX_RELIEF;
    aWater[i] = h < blueprint.waterLevel ? Math.min(1, (blueprint.waterLevel - h) / maxDepth + 0.02) : 0;
    aForest[i] = sampler.sampleForestDensity(w.x, w.z);
    aFlat[i] = sampleFlattenWeight(w.x, w.z, blueprint);
    pos.setY(i, relief[i]);
  }
  pos.needsUpdate = true;
  geometry.setAttribute('aRelief', new THREE.BufferAttribute(aRelief, 1));
  geometry.setAttribute('aWater', new THREE.BufferAttribute(aWater, 1));
  geometry.setAttribute('aForest', new THREE.BufferAttribute(aForest, 1));
  geometry.setAttribute('aFlat', new THREE.BufferAttribute(aFlat, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return { geometry, skirt: buildSkirt(relief, tableSize), reliefGrid: relief };
}

