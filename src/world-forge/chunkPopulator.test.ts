/**
 * Run (no WebGL needed):   npx tsx --test src/world-forge/chunkPopulator.test.ts
 *
 * Asset-on-disk checks resolve "./models/…" against `<cwd>/public`.
 * Override with MR_PUBLIC_DIR=/some/path if your public folder lives elsewhere.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import type { HybridWorldStylePreset } from '../data/cc0KitCatalog';
import {
  ASSET_URLS,
  MAX_ROAD_MASK,
  MIN_ABOVE_SEA,
  MIN_NORMAL_Y,
  SPAWN_EXCLUSION_RADIUS,
  VERIFIED_ASSET_URLS,
  planChunkDecorations,
  type ChunkPropPlan,
} from './chunkPopulator';
import { InfiniteWorldSampler } from './worldSampler';

/** ⚠ The only place that knows how to construct a sampler — adapt if your constructor differs. */
const makeSampler = (seed: string): InfiniteWorldSampler => new InfiniteWorldSampler(seed);

const STYLES: readonly HybridWorldStylePreset[] = ['stylized-pbr', 'stylized-lowpoly', 'hybrid-blend'];
const PUBLIC_DIR = process.env.MR_PUBLIC_DIR ?? path.resolve(process.cwd(), 'public');
const diskPath = (url: string): string => path.join(PUBLIC_DIR, url.replace(/^\.\//, ''));

const MESHY_BUILDINGS: readonly string[] = [ASSET_URLS.forge, ASSET_URLS.cottage, ASSET_URLS.inn];
const KAYKIT_BUILDINGS: readonly string[] = [
  ASSET_URLS.kkHomeA, ASSET_URLS.kkHomeB, ASSET_URLS.kkTower, ASSET_URLS.kkBlacksmith,
  ASSET_URLS.kkCastle, ASSET_URLS.kkTavern, ASSET_URLS.kkMarket, ASSET_URLS.kkMine,
];

function scan(sampler: InfiniteWorldSampler, style: HybridWorldStylePreset, radius: number): ChunkPropPlan[] {
  const plans: ChunkPropPlan[] = [];
  for (let cz = -radius; cz <= radius; cz++) {
    for (let cx = -radius; cx <= radius; cx++) plans.push(planChunkDecorations(sampler, cx, cz, style));
  }
  return plans;
}

const SCAN_RADIUS = 7; // 15 × 15 chunks
const sampler = makeSampler('misty-test-seed');
const plansByStyle = new Map<HybridWorldStylePreset, ChunkPropPlan[]>();
const plansFor = (style: HybridWorldStylePreset): ChunkPropPlan[] => {
  let plans = plansByStyle.get(style);
  if (!plans) {
    plans = scan(sampler, style, SCAN_RADIUS);
    plansByStyle.set(style, plans);
  }
  return plans;
};

describe('planChunkDecorations — determinism', () => {
  it('returns identical plans for the same (seed, cx, cz, style), even from a fresh sampler', () => {
    const fresh = makeSampler('misty-test-seed');
    for (const [cx, cz] of [[0, 0], [1, 0], [-3, 2], [5, -4], [11, 9]] as const) {
      for (const style of STYLES) {
        const a = planChunkDecorations(sampler, cx, cz, style);
        const b = planChunkDecorations(fresh, cx, cz, style);
        assert.deepEqual(a, b, `chunk ${cx},${cz} style ${style}`);
      }
    }
  });

  it('differs between seeds', () => {
    const a = planChunkDecorations(makeSampler('seed-A'), 2, 1, 'hybrid-blend');
    const b = planChunkDecorations(makeSampler('seed-B'), 2, 1, 'hybrid-blend');
    assert.notDeepEqual(a.nature, b.nature);
  });

  it('keeps nature and POI layout identical across style presets (only models change)', () => {
    const [pbr, low, hyb] = STYLES.map((s) => plansFor(s)) as [ChunkPropPlan[], ChunkPropPlan[], ChunkPropPlan[]];
    for (let i = 0; i < pbr.length; i++) {
      assert.deepEqual(pbr[i]!.nature, low[i]!.nature);
      assert.deepEqual(pbr[i]!.nature, hyb[i]!.nature);
      const centres = [pbr[i]!.poi, low[i]!.poi, hyb[i]!.poi].map((p) => p && `${p.kind}|${p.name}|${p.center.x}|${p.center.z}`);
      assert.equal(centres[0], centres[1]);
      assert.equal(centres[0], centres[2]);
    }
  });
});

describe('planChunkDecorations — exclusion rules', () => {
  for (const style of STYLES) {
    it(`[${style}] no prop underwater, on a road, on a cliff or inside ${SPAWN_EXCLUSION_RADIUS} m of spawn`, () => {
      const plans = plansFor(style);
      let checked = 0;
      for (const plan of plans) {
        for (const p of plan.placements) {
          checked++;
          const where = `${p.role} ${p.url} @ (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) chunk ${plan.cx},${plan.cz}`;
          assert.ok(Math.hypot(p.x, p.z) >= SPAWN_EXCLUSION_RADIUS, `inside spawn village: ${where}`);
          const s = sampler.sample(p.x, p.z);
          assert.ok(s.height >= s.seaLevel + MIN_ABOVE_SEA, `underwater: ${where}`);
          assert.ok(s.roadMask <= MAX_ROAD_MASK, `on a road: ${where}`);
          assert.ok(sampler.sampleNormal(p.x, p.z)[1] >= MIN_NORMAL_Y, `on a cliff: ${where}`);
          assert.ok(Number.isFinite(p.y) && p.height > 0, `bad transform: ${where}`);
        }
      }
      assert.ok(checked > 1000, `scan was vacuous (${checked} props)`);
    });
  }

  it('still decorates the origin chunk, but only outside the village core', () => {
    const plan = planChunkDecorations(sampler, 0, 0, 'hybrid-blend');
    assert.equal(plan.poi, null, 'origin chunk must not get a random POI');
    assert.ok(plan.placements.every((p) => Math.hypot(p.x, p.z) >= SPAWN_EXCLUSION_RADIUS));
  });

  it('keeps every prop inside its own chunk bounds', () => {
    for (const plan of plansFor('hybrid-blend')) {
      for (const p of plan.placements) {
        assert.ok(Math.abs(p.x - plan.cx * 128) <= 64 + 1e-6 && Math.abs(p.z - plan.cz * 128) <= 64 + 1e-6);
      }
    }
  });
});

describe('planChunkDecorations — biomes & points of interest', () => {
  it('produces trees and rocks from the verified Kenney set', () => {
    const roles = new Set(plansFor('hybrid-blend').flatMap((p) => p.nature.map((n) => n.role)));
    assert.ok(roles.has('tree') && roles.has('rock'));
  });

  it('spawns POIs in a plausible fraction of chunks (≤ ~18 % of all non-origin chunks)', () => {
    const plans = plansFor('hybrid-blend').filter((p) => !(p.cx === 0 && p.cz === 0));
    const withPoi = plans.filter((p) => p.poi !== null).length;
    assert.ok(withPoi >= 1, 'no POI found in the scan area');
    assert.ok(withPoi / plans.length <= 0.25, `too many POIs: ${withPoi}/${plans.length}`);
  });
});

describe('style presets → verified assets on disk', () => {
  it('catalog holds exactly the 33 verified URLs and all exist under public/', () => {
    assert.equal(VERIFIED_ASSET_URLS.length, 33);
    const missing = VERIFIED_ASSET_URLS.filter((u) => !fs.existsSync(diskPath(u)));
    assert.deepEqual(missing, [], `missing under ${PUBLIC_DIR}`);
  });

  for (const style of STYLES) {
    it(`[${style}] only emits verified URLs that exist on disk`, () => {
      const used = new Set<string>(plansFor(style).flatMap((p) => p.urls));
      assert.ok(used.size > 0);
      const verified = new Set<string>(VERIFIED_ASSET_URLS);
      for (const url of used) {
        assert.ok(url.startsWith('./models/'), `not a ./models/ URL: ${url}`);
        assert.ok(verified.has(url), `unverified URL: ${url}`);
        assert.ok(fs.existsSync(diskPath(url)), `missing on disk: ${diskPath(url)}`);
      }
    });
  }

  it('stylized-pbr → Meshy buildings only', () => {
    const used = new Set<string>(plansFor('stylized-pbr').flatMap((p) => p.urls));
    assert.ok(MESHY_BUILDINGS.some((u) => used.has(u)), 'no Meshy building in scan area');
    assert.ok(!KAYKIT_BUILDINGS.some((u) => used.has(u)), 'KayKit leaked into PBR');
  });

  it('stylized-lowpoly → KayKit buildings only', () => {
    const used = new Set<string>(plansFor('stylized-lowpoly').flatMap((p) => p.urls));
    assert.ok(KAYKIT_BUILDINGS.some((u) => used.has(u)), 'no KayKit building in scan area');
    assert.ok(!MESHY_BUILDINGS.some((u) => used.has(u)), 'Meshy building leaked into low-poly');
  });

  it('hybrid-blend → Meshy + KayKit + Kenney nature + Meshy horses', () => {
    const used = new Set<string>(plansFor('hybrid-blend').flatMap((p) => p.urls));
    assert.ok(MESHY_BUILDINGS.some((u) => used.has(u)), 'no Meshy building');
    assert.ok(KAYKIT_BUILDINGS.some((u) => used.has(u)), 'no KayKit building');
    assert.ok([...used].some((u) => u.includes('/kenney-nature/')), 'no Kenney nature');
    assert.ok([...used].some((u) => u.includes('/horse_')), 'no Meshy horse');
  });
});
