import * as THREE from 'three';
import type { HybridWorldStylePreset } from '../data/cc0KitCatalog';
import { applyFlattenPad, padBounds, type FlattenPad, type PadBounds } from './dmWorldBuilderEngine';
import { PropInstancePool, planChunkDecorations, populateChunkGroup } from './chunkPopulator';
import { InfiniteWorldSampler } from './worldSampler';

/**
 * Minecraft-Style Infinite Chunk Streaming Engine (Phase 2).
 *
 * - Chunk footprint: 128m × 128m centered at (cx * 128, cz * 128)
 *   so Spawn Chunk (0, 0) spans [-64, +64] × [-64, +64] with (0, 0) dead-center!
 * - Seamless zero-crack borders: adjacent chunks evaluate identical world coordinates (wx, wz)
 *   AND analytical normals from InfiniteWorldSampler.sampleNormal().
 * - Two LOD tiers: NEAR (48×48) around player + FAR (24×24 with downward border skirt) for horizon.
 * - Budgeted per-frame generation (1–2 chunks/frame) + automatic disposal beyond renderRadius + 1
 *   so the player can travel indefinitely with flat memory & locked 60 FPS!
 */

export const CHUNK_SIZE = 128;
export const CHUNK_SEGMENTS_NEAR = 48;
export const CHUNK_SEGMENTS_FAR = 24;
export const WATER_SEGMENTS = 16;

export interface DiscoveredChunkInfo {
  cx: number;
  cz: number;
  avgHeight: number;
  hasWater: boolean;
  hasRoad: boolean;
  colorHex: string;
}

export interface StreamedChunk {
  key: string;
  cx: number;
  cz: number;
  lod: 0 | 1;
  group: THREE.Group;
  terrainMesh: THREE.Mesh;
  waterMesh: THREE.Mesh | null;
  info: DiscoveredChunkInfo;
  disposeProps?: () => void;
}

export interface ChunkStreamStats {
  currentCx: number;
  currentCz: number;
  activeCount: number;
  discoveredCount: number;
  queuedCount: number;
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function worldToChunkCoord(w: number): number {
  return Math.round(w / CHUNK_SIZE);
}

/**
 * Pure geometry builder for a single seamless terrain chunk at integer grid coords (cx, cz).
 * Exported directly so unit tests can assert exact border-seam equality across adjacent chunks!
 */
export function buildChunkTerrainGeometry(
  sampler: InfiniteWorldSampler,
  cx: number,
  cz: number,
  segments: number,
  addSkirt: boolean,
  flattenPads: readonly FlattenPad[] = []
): {
  geometry: THREE.BufferGeometry;
  minHeight: number;
  avgHeight: number;
  hasWater: boolean;
  hasRoad: boolean;
  colorHex: string;
} {
  const half = CHUNK_SIZE * 0.5;
  const originX = cx * CHUNK_SIZE - half;
  const originZ = cz * CHUNK_SIZE - half;
  const step = CHUNK_SIZE / segments;

  const gridStride = segments + 1;
  const mainVertCount = gridStride * gridStride;
  const skirtVertCount = addSkirt ? gridStride * 4 : 0;
  const totalVerts = mainVertCount + skirtVertCount;
  const padBoundsList = flattenPads.map(padBounds);
  const sampleHeight = (x: number, z: number): number => {
    let height = sampler.sampleHeight(x, z);
    for (let i = 0; i < flattenPads.length; i++) {
      const bounds = padBoundsList[i];
      if (x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ) {
        height = applyFlattenPad(height, x, z, flattenPads[i]);
      }
    }
    return height;
  };

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const weights = new Float32Array(totalVerts * 4);
  const extra = new Float32Array(totalVerts * 2);

  let minHeight = Infinity;
  let sumHeight = 0;
  let waterHits = 0;
  let roadHits = 0;
  let wGrass = 0;
  let wForest = 0;
  let wRock = 0;
  let wSnow = 0;

  for (let iz = 0; iz <= segments; iz++) {
    const wz = originZ + iz * step;
    for (let ix = 0; ix <= segments; ix++) {
      const wx = originX + ix * step;
      const idx = iz * gridStride + ix;

      const s = sampler.sample(wx, wz);
      const hasFlattenPad = padBoundsList.some(
        (bounds) => wx >= bounds.minX && wx <= bounds.maxX && wz >= bounds.minZ && wz <= bounds.maxZ
      );
      let normal: [number, number, number];
      if (hasFlattenPad) {
        const epsilon = Math.max(0.35, step * 0.25);
        const dx = (sampleHeight(wx + epsilon, wz) - sampleHeight(wx - epsilon, wz)) / (2 * epsilon);
        const dz = (sampleHeight(wx, wz + epsilon) - sampleHeight(wx, wz - epsilon)) / (2 * epsilon);
        const n = new THREE.Vector3(-dx, 1, -dz).normalize();
        normal = [n.x, n.y, n.z];
      } else {
        normal = sampler.sampleNormal(wx, wz, Math.max(1.2, step * 0.6));
      }
      const height = flattenPads.length > 0 ? sampleHeight(wx, wz) : s.height;

      positions[idx * 3] = wx;
      positions[idx * 3 + 1] = height;
      positions[idx * 3 + 2] = wz;

      normals[idx * 3] = normal[0];
      normals[idx * 3 + 1] = normal[1];
      normals[idx * 3 + 2] = normal[2];

      weights[idx * 4] = s.weights[0];
      weights[idx * 4 + 1] = s.weights[1];
      weights[idx * 4 + 2] = s.weights[2];
      weights[idx * 4 + 3] = s.weights[3];

      extra[idx * 2] = s.roadMask;
      extra[idx * 2 + 1] = s.shoreWetness;

      if (height < minHeight) minHeight = height;
      sumHeight += height;
      if (height < sampler.spec.seaLevel + 0.25) waterHits++;
      if (s.roadMask > 0.35) roadHits++;

      wGrass += s.weights[0];
      wForest += s.weights[1];
      wRock += s.weights[2];
      wSnow += s.weights[3];
    }
  }

  const mainQuadCount = segments * segments;
  const skirtQuadCount = addSkirt ? segments * 4 : 0;
  const indices = new Uint32Array((mainQuadCount + skirtQuadCount) * 6);
  let ptr = 0;

  for (let iz = 0; iz < segments; iz++) {
    for (let ix = 0; ix < segments; ix++) {
      const a = iz * gridStride + ix;
      const b = a + 1;
      const c = (iz + 1) * gridStride + ix;
      const d = c + 1;

      indices[ptr++] = a;
      indices[ptr++] = c;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = c;
      indices[ptr++] = d;
    }
  }

  // Subtle downward border skirt on LOD1 horizon chunks prevents any T-junction hairline pinholes
  if (addSkirt) {
    const skirtDrop = 4.0;
    let sv = mainVertCount;

    const addEdgeSkirt = (edgeIndices: number[], flipWinding: boolean) => {
      const startSv = sv;
      for (let i = 0; i < edgeIndices.length; i++) {
        const src = edgeIndices[i];
        positions[sv * 3] = positions[src * 3];
        positions[sv * 3 + 1] = positions[src * 3 + 1] - skirtDrop;
        positions[sv * 3 + 2] = positions[src * 3 + 2];

        normals[sv * 3] = normals[src * 3];
        normals[sv * 3 + 1] = normals[src * 3 + 1];
        normals[sv * 3 + 2] = normals[src * 3 + 2];

        weights[sv * 4] = weights[src * 4];
        weights[sv * 4 + 1] = weights[src * 4 + 1];
        weights[sv * 4 + 2] = weights[src * 4 + 2];
        weights[sv * 4 + 3] = weights[src * 4 + 3];

        extra[sv * 2] = extra[src * 2];
        extra[sv * 2 + 1] = extra[src * 2 + 1];
        sv++;
      }

      for (let i = 0; i < edgeIndices.length - 1; i++) {
        const topA = edgeIndices[i];
        const topB = edgeIndices[i + 1];
        const botA = startSv + i;
        const botB = startSv + i + 1;
        if (!flipWinding) {
          indices[ptr++] = topA;
          indices[ptr++] = botA;
          indices[ptr++] = topB;
          indices[ptr++] = topB;
          indices[ptr++] = botA;
          indices[ptr++] = botB;
        } else {
          indices[ptr++] = topA;
          indices[ptr++] = topB;
          indices[ptr++] = botA;
          indices[ptr++] = topB;
          indices[ptr++] = botB;
          indices[ptr++] = botA;
        }
      }
    };

    const north: number[] = [];
    const south: number[] = [];
    const west: number[] = [];
    const east: number[] = [];
    for (let i = 0; i <= segments; i++) {
      north.push(i);
      south.push(segments * gridStride + i);
      west.push(i * gridStride);
      east.push(i * gridStride + segments);
    }
    addEdgeSkirt(north, true);
    addEdgeSkirt(south, false);
    addEdgeSkirt(west, false);
    addEdgeSkirt(east, true);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('aWeights', new THREE.BufferAttribute(weights, 4));
  geometry.setAttribute('aExtra', new THREE.BufferAttribute(extra, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeBoundingSphere();

  const avgHeight = sumHeight / mainVertCount;
  const hasWater = minHeight < sampler.spec.seaLevel + 0.35;
  const hasRoad = roadHits > 4;

  // Compact minimap terrain tint derived from dominant chunk biome
  let colorHex = '#4f7a44';
  if (waterHits > mainVertCount * 0.55) {
    colorHex = '#235a78';
  } else if (wSnow >= wRock && wSnow >= wGrass && wSnow >= wForest) {
    colorHex = '#d9e3ec';
  } else if (wRock >= wGrass && wRock >= wForest) {
    colorHex = '#7c766d';
  } else if (wForest >= wGrass) {
    colorHex = '#375c35';
  } else if (cx === 0 && cz === 0) {
    colorHex = '#7da250';
  }

  return { geometry, minHeight, avgHeight, hasWater, hasRoad, colorHex };
}

function buildChunkWaterGeometry(
  sampler: InfiniteWorldSampler,
  cx: number,
  cz: number,
  flattenPads: readonly FlattenPad[] = []
): THREE.BufferGeometry {
  const half = CHUNK_SIZE * 0.5;
  const originX = cx * CHUNK_SIZE - half;
  const originZ = cz * CHUNK_SIZE - half;
  const step = CHUNK_SIZE / WATER_SEGMENTS;
  const stride = WATER_SEGMENTS + 1;
  const sea = sampler.spec.seaLevel;

  const positions = new Float32Array(stride * stride * 3);
  const depths = new Float32Array(stride * stride);
  const flows = new Float32Array(stride * stride * 2);
  const padBoundsList = flattenPads.map(padBounds);
  const sampleHeight = (x: number, z: number): number => {
    let height = sampler.sampleHeight(x, z);
    for (let i = 0; i < flattenPads.length; i++) {
      const bounds = padBoundsList[i];
      if (x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ) {
        height = applyFlattenPad(height, x, z, flattenPads[i]);
      }
    }
    return height;
  };

  for (let iz = 0; iz <= WATER_SEGMENTS; iz++) {
    const wz = originZ + iz * step;
    for (let ix = 0; ix <= WATER_SEGMENTS; ix++) {
      const wx = originX + ix * step;
      const idx = iz * stride + ix;
      const h = flattenPads.length > 0 ? sampleHeight(wx, wz) : sampler.sampleHeight(wx, wz);
      const depth = Math.max(0, sea - h);

      positions[idx * 3] = wx;
      positions[idx * 3 + 1] = sea;
      positions[idx * 3 + 2] = wz;
      depths[idx] = depth;

      // Subtle directional flow down-gradient
      const gx = sampleHeight(wx - 4, wz) - sampleHeight(wx + 4, wz);
      const gz = sampleHeight(wx, wz - 4) - sampleHeight(wx, wz + 4);
      const gl = Math.hypot(gx, gz) + 0.001;
      flows[idx * 2] = (gx / gl) * 0.25;
      flows[idx * 2 + 1] = (gz / gl) * 0.25;
    }
  }

  const indices = new Uint16Array(WATER_SEGMENTS * WATER_SEGMENTS * 6);
  let ptr = 0;
  for (let iz = 0; iz < WATER_SEGMENTS; iz++) {
    for (let ix = 0; ix < WATER_SEGMENTS; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = (iz + 1) * stride + ix;
      const d = c + 1;
      indices[ptr++] = a;
      indices[ptr++] = c;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = c;
      indices[ptr++] = d;
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1));
  geom.setAttribute('aFlow', new THREE.BufferAttribute(flows, 2));
  geom.setIndex(new THREE.BufferAttribute(indices, 1));
  geom.computeBoundingSphere();
  return geom;
}

export class InfiniteChunkManager {
  readonly rootGroup = new THREE.Group();
  readonly activeChunks = new Map<string, StreamedChunk>();
  readonly discoveredChunks = new Map<string, DiscoveredChunkInfo>();
  readonly propPool = new PropInstancePool();

  private sampler: InfiniteWorldSampler;
  private terrainMat: THREE.Material;
  private waterMat: THREE.Material;
  private stylePreset: HybridWorldStylePreset;
  private flattenPads: readonly FlattenPad[];
  private lastStats: ChunkStreamStats = {
    currentCx: 0,
    currentCz: 0,
    activeCount: 0,
    discoveredCount: 0,
    queuedCount: 0,
  };

  constructor(
    sampler: InfiniteWorldSampler,
    terrainMat: THREE.Material,
    waterMat: THREE.Material,
    stylePreset: HybridWorldStylePreset = 'stylized-pbr',
    flattenPads: readonly FlattenPad[] = []
  ) {
    this.sampler = sampler;
    this.terrainMat = terrainMat;
    this.waterMat = waterMat;
    this.stylePreset = stylePreset;
    this.flattenPads = flattenPads;
    this.rootGroup.name = 'InfiniteTerrainChunks';
    this.rootGroup.add(this.propPool.root);
  }

  /** Hot-swap Hibrid / Stilize PBR / Low-Poly across active chunks without rebuilding terrain. */
  setStylePreset(style: HybridWorldStylePreset): void {
    if (style === this.stylePreset) return;
    this.stylePreset = style;
    for (const chunk of this.activeChunks.values()) {
      this.populateChunkProps(chunk);
    }
  }

  private populateChunkProps(chunk: StreamedChunk): void {
    chunk.disposeProps?.();
    chunk.disposeProps = undefined;
    if (typeof window === 'undefined') return;
    const plan = planChunkDecorations(this.sampler, chunk.cx, chunk.cz, this.stylePreset);
    if (plan.placements.length > 0) {
      chunk.disposeProps = populateChunkGroup(plan, chunk.group, { pool: this.propPool });
    }
  }

  resetWorld(sampler: InfiniteWorldSampler): void {
    this.clearAllChunks();
    this.discoveredChunks.clear();
    this.sampler = sampler;
  }

  setFlattenPads(flattenPads: readonly FlattenPad[]): void {
    const previousById = new Map(this.flattenPads.map((pad) => [pad.id, pad]));
    const nextById = new Map(flattenPads.map((pad) => [pad.id, pad]));
    const changedBounds: PadBounds[] = [];

    for (const [id, previous] of previousById) {
      const next = nextById.get(id);
      if (
        !next ||
        previous.x !== next.x ||
        previous.z !== next.z ||
        previous.radius !== next.radius ||
        previous.falloff !== next.falloff ||
        previous.targetY !== next.targetY
      ) {
        changedBounds.push(padBounds(previous));
      }
    }
    for (const [id, next] of nextById) {
      if (!previousById.has(id)) changedBounds.push(padBounds(next));
    }

    if (changedBounds.length === 0) return;
    this.flattenPads = flattenPads;
    for (const chunk of [...this.activeChunks.values()]) {
      const minX = chunk.cx * CHUNK_SIZE - CHUNK_SIZE / 2;
      const minZ = chunk.cz * CHUNK_SIZE - CHUNK_SIZE / 2;
      const maxX = minX + CHUNK_SIZE;
      const maxZ = minZ + CHUNK_SIZE;
      const intersectsChangedPad = changedBounds.some(
        (bounds) => bounds.maxX >= minX && bounds.minX <= maxX && bounds.maxZ >= minZ && bounds.minZ <= maxZ
      );
      if (intersectsChangedPad) this.spawnOrReplaceChunk(chunk.cx, chunk.cz, chunk.lod);
    }
  }

  /** Synchronously builds immediate spawn ring so frame 1 is never empty. */
  prewarmAround(worldX: number, worldZ: number, radius = 2): ChunkStreamStats {
    return this.update(worldX, worldZ, radius, (radius * 2 + 1) * (radius * 2 + 1));
  }

  /**
   * Streams new chunks in around (worldX, worldZ) and unloads distant chunks beyond renderRadius + 1.
   * Call every animation frame with maxChunksPerFrame = 2 for silky-smooth Minecraft-style exploration.
   */
  update(
    worldX: number,
    worldZ: number,
    renderRadius = 4,
    maxChunksPerFrame = 2
  ): ChunkStreamStats {
    const pcx = worldToChunkCoord(worldX);
    const pcz = worldToChunkCoord(worldZ);
    const unloadRadius = renderRadius + 1;

    // 1. Unload distant chunks to keep memory flat forever
    for (const [key, chunk] of this.activeChunks) {
      const dx = Math.abs(chunk.cx - pcx);
      const dz = Math.abs(chunk.cz - pcz);
      if (dx > unloadRadius || dz > unloadRadius) {
        this.disposeChunk(chunk);
        this.activeChunks.delete(key);
      }
    }

    // 2. Collect missing chunks + LOD upgrades/downgrades sorted nearest-first
    const pending: { cx: number; cz: number; lod: 0 | 1; distSq: number }[] = [];
    for (let dz = -renderRadius; dz <= renderRadius; dz++) {
      for (let dx = -renderRadius; dx <= renderRadius; dx++) {
        const distSq = dx * dx + dz * dz;
        if (distSq > (renderRadius + 0.45) * (renderRadius + 0.45)) continue;
        const cx = pcx + dx;
        const cz = pcz + dz;
        const desiredLod: 0 | 1 = Math.max(Math.abs(dx), Math.abs(dz)) <= 1 ? 0 : 1;
        const existing = this.activeChunks.get(chunkKey(cx, cz));
        if (!existing || existing.lod !== desiredLod) {
          pending.push({ cx, cz, lod: desiredLod, distSq });
        }
      }
    }

    pending.sort((a, b) => a.distSq - b.distSq);

    // 3. Build budgeted chunks closest to the player first
    const budget = Math.min(maxChunksPerFrame, pending.length);
    for (let i = 0; i < budget; i++) {
      const job = pending[i];
      this.spawnOrReplaceChunk(job.cx, job.cz, job.lod);
    }

    this.lastStats = {
      currentCx: pcx,
      currentCz: pcz,
      activeCount: this.activeChunks.size,
      discoveredCount: this.discoveredChunks.size,
      queuedCount: Math.max(0, pending.length - budget),
    };
    return this.lastStats;
  }

  getStats(): ChunkStreamStats {
    return this.lastStats;
  }

  private spawnOrReplaceChunk(cx: number, cz: number, lod: 0 | 1): void {
    const key = chunkKey(cx, cz);
    const old = this.activeChunks.get(key);
    if (old) {
      this.disposeChunk(old);
      this.activeChunks.delete(key);
    }

    const segments = lod === 0 ? CHUNK_SEGMENTS_NEAR : CHUNK_SEGMENTS_FAR;
    const built = buildChunkTerrainGeometry(this.sampler, cx, cz, segments, lod === 1, this.flattenPads);

    const group = new THREE.Group();
    group.name = `Chunk_${cx}_${cz}_LOD${lod}`;

    const terrainMesh = new THREE.Mesh(built.geometry, this.terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = lod === 0;
    group.add(terrainMesh);

    let waterMesh: THREE.Mesh | null = null;
    if (built.hasWater) {
      const wGeom = buildChunkWaterGeometry(this.sampler, cx, cz, this.flattenPads);
      waterMesh = new THREE.Mesh(wGeom, this.waterMat);
      waterMesh.renderOrder = 2;
      group.add(waterMesh);
    }

    const info: DiscoveredChunkInfo = {
      cx,
      cz,
      avgHeight: built.avgHeight,
      hasWater: built.hasWater,
      hasRoad: built.hasRoad,
      colorHex: built.colorHex,
    };

    const chunk: StreamedChunk = {
      key,
      cx,
      cz,
      lod,
      group,
      terrainMesh,
      waterMesh,
      info,
    };

    this.populateChunkProps(chunk);
    this.rootGroup.add(group);
    this.activeChunks.set(key, chunk);
    if (!this.discoveredChunks.has(key)) {
      this.discoveredChunks.set(key, info);
    }
  }

  private disposeChunk(chunk: StreamedChunk): void {
    chunk.disposeProps?.();
    chunk.disposeProps = undefined;
    this.rootGroup.remove(chunk.group);
    chunk.terrainMesh.geometry.dispose();
    if (chunk.waterMesh) {
      chunk.waterMesh.geometry.dispose();
    }
  }

  clearAllChunks(): void {
    for (const chunk of this.activeChunks.values()) {
      this.disposeChunk(chunk);
    }
    this.activeChunks.clear();
  }

  dispose(): void {
    this.clearAllChunks();
    this.propPool.dispose();
  }
}
