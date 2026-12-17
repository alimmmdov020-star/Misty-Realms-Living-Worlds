import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { normalizeSeed } from './rng';
import { FORGE_ARCHETYPES, ForgeArchetypeId, InfiniteWorldSampler } from './worldSampler';
import {
  buildChunkTerrainGeometry,
  CHUNK_SIZE,
  InfiniteChunkManager,
  worldToChunkCoord,
} from './InfiniteChunkManager';
import { TERRAIN_PBR_SETS } from '../data/cc0KitCatalog';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

test('normalizeSeed is case-insensitive and deterministic across arbitrary world coordinates', () => {
  assert.equal(normalizeSeed('  mist-vale-42  '), 'MIST-VALE-42');
  assert.equal(normalizeSeed(''), 'MIST-VALE-42');

  const a = new InfiniteWorldSampler('mist-vale-42', 'alpine-valley');
  const b = new InfiniteWorldSampler('MIST-VALE-42', 'alpine-valley');
  const c = new InfiniteWorldSampler('EMBER-PEAK-99', 'alpine-valley');

  const probeCoords: [number, number][] = [
    [0, 0],
    [128, -256],
    [-1420.5, 983.2],
    [3400, 2100],
  ];

  let diffFromOtherSeed = false;
  for (const [x, z] of probeCoords) {
    const sa = a.sample(x, z);
    const sb = b.sample(x, z);
    const sc = c.sample(x, z);
    assert.equal(sa.height, sb.height, `Height mismatch at (${x},${z})`);
    assert.deepEqual(sa.weights, sb.weights, `Weights mismatch at (${x},${z})`);
    if (Math.abs(sa.height - sc.height) > 0.5) diffFromOtherSeed = true;
  }
  assert.equal(diffFromOtherSeed, true, 'Different seeds must produce distinct worlds');
});

test('Chunk (0, 0) spawn terrace stays level and safely above seaLevel across all 5 archetypes', () => {
  const archetypes = Object.keys(FORGE_ARCHETYPES) as ForgeArchetypeId[];
  for (const arch of archetypes) {
    const sampler = new InfiniteWorldSampler('VALE-KEEP-77', arch);
    const centerH = sampler.sampleHeight(0, 0);
    assert.ok(
      centerH >= sampler.spec.seaLevel + 5,
      `Spawn center for ${arch} must be safely dry above sea level, got ${centerH}`
    );

    // Inner 18m Tavern courtyard radius must be flat (< 0.15m variation) so Meshy Tavern sits flush
    for (const [x, z] of [
      [12, 0],
      [-12, 0],
      [0, 12],
      [0, -12],
      [10, 10],
      [-10, -10],
    ]) {
      const h = sampler.sampleHeight(x, z);
      assert.ok(
        Math.abs(h - centerH) < 0.15,
        `Spawn courtyard (${x},${z}) for ${arch} drifted by ${Math.abs(h - centerH)}m`
      );
    }
  }
});

test('Adjacent chunks share exact seam positions and analytical normals (zero border cracks)', () => {
  const sampler = new InfiniteWorldSampler('MIST-VALE-42', 'alpine-valley');
  const seg = 16;
  const stride = seg + 1;

  const c00 = buildChunkTerrainGeometry(sampler, 0, 0, seg, false);
  const c10 = buildChunkTerrainGeometry(sampler, 1, 0, seg, false);
  const c01 = buildChunkTerrainGeometry(sampler, 0, 1, seg, false);

  const pos00 = c00.geometry.getAttribute('position') as THREE.BufferAttribute;
  const pos10 = c10.geometry.getAttribute('position') as THREE.BufferAttribute;
  const nor00 = c00.geometry.getAttribute('normal') as THREE.BufferAttribute;
  const nor10 = c10.geometry.getAttribute('normal') as THREE.BufferAttribute;

  // East edge of chunk (0,0) === West edge of chunk (1,0)
  for (let iz = 0; iz <= seg; iz++) {
    const idxEast = iz * stride + seg;
    const idxWest = iz * stride + 0;
    assert.ok(Math.abs(pos00.getX(idxEast) - pos10.getX(idxWest)) < 1e-5);
    assert.ok(Math.abs(pos00.getY(idxEast) - pos10.getY(idxWest)) < 1e-5);
    assert.ok(Math.abs(pos00.getZ(idxEast) - pos10.getZ(idxWest)) < 1e-5);
    assert.ok(Math.abs(nor00.getY(idxEast) - nor10.getY(idxWest)) < 1e-5);
  }

  // South edge of chunk (0,0) === North edge of chunk (0,1)
  const pos01 = c01.geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let ix = 0; ix <= seg; ix++) {
    const idxSouth = seg * stride + ix;
    const idxNorth = 0 * stride + ix;
    assert.ok(Math.abs(pos00.getX(idxSouth) - pos01.getX(idxNorth)) < 1e-5);
    assert.ok(Math.abs(pos00.getY(idxSouth) - pos01.getY(idxNorth)) < 1e-5);
    assert.ok(Math.abs(pos00.getZ(idxSouth) - pos01.getZ(idxNorth)) < 1e-5);
  }

  c00.geometry.dispose();
  c10.geometry.dispose();
  c01.geometry.dispose();
});

test('InfiniteChunkManager streams new chunks as player advances and unloads distant chunks', () => {
  const sampler = new InfiniteWorldSampler('FJORD-PEAK-19', 'twin-river-basin');
  const dummyMat = new THREE.MeshBasicMaterial();
  const mgr = new InfiniteChunkManager(sampler, dummyMat, dummyMat);

  const initial = mgr.prewarmAround(0, 0, 2);
  assert.equal(initial.currentCx, 0);
  assert.equal(initial.currentCz, 0);
  assert.ok(initial.activeCount >= 13, 'Expected circular prewarm ring around (0,0)');

  // Travel 10 chunks east (1,280 meters) like Minecraft exploration
  const farX = 10 * CHUNK_SIZE;
  assert.equal(worldToChunkCoord(farX), 10);

  let stats = mgr.update(farX, 0, 2, 25);
  assert.equal(stats.currentCx, 10);
  assert.ok(mgr.activeChunks.has('10,0'), 'Expected chunk (10,0) to stream in');
  assert.equal(mgr.activeChunks.has('0,0'), false, 'Expected distant chunk (0,0) to unload cleanly');
  assert.ok(
    stats.discoveredCount > initial.discoveredCount,
    'Discovered chunk history must grow as player explores'
  );

  mgr.dispose();
  dummyMat.dispose();
});

test('All 15 PolyHaven 1K CC0 PBR terrain textures exist on disk', () => {
  assert.equal(TERRAIN_PBR_SETS.length, 5);
  for (const set of TERRAIN_PBR_SETS) {
    for (const url of [set.diffuseUrl, set.normalUrl, set.roughnessUrl]) {
      const diskPath = path.join(PUBLIC_DIR, url.replace(/^\.\//, ''));
      assert.equal(fs.existsSync(diskPath), true, `Missing PolyHaven PBR map: ${diskPath}`);
    }
  }
});
