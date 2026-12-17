import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SHOWCASE_MODELS,
  computeMeshyRatioStats,
  filterShowcaseModels,
  getFeaturedReelModels,
  getShowcaseCategoryCounts,
  stepShowcaseIndex,
} from './meshyShowcaseCatalog';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

test('every showcase GLB model and concept thumbnail physically exists on disk', () => {
  assert.ok(SHOWCASE_MODELS.length >= 30, 'Expected at least 30 curated 3D showcase models');

  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();

  for (const model of SHOWCASE_MODELS) {
    assert.ok(!seenIds.has(model.id), `Duplicate showcase id: ${model.id}`);
    seenIds.add(model.id);

    assert.ok(!seenUrls.has(model.glbUrl), `Duplicate showcase glbUrl: ${model.glbUrl}`);
    seenUrls.add(model.glbUrl);

    assert.ok(
      model.glbUrl.startsWith('./models/'),
      `GLB URL must be OpenGame-compliant relative path: ${model.glbUrl}`
    );

    const diskGlbPath = path.join(PUBLIC_DIR, model.glbUrl.replace(/^\.\//, ''));
    assert.equal(
      fs.existsSync(diskGlbPath),
      true,
      `Missing GLB file on disk for ${model.id}: ${diskGlbPath}`
    );

    if (model.conceptThumbUrl) {
      const diskThumbPath = path.join(PUBLIC_DIR, model.conceptThumbUrl.replace(/^\.\//, ''));
      assert.equal(
        fs.existsSync(diskThumbPath),
        true,
        `Missing concept thumbnail on disk for ${model.id}: ${diskThumbPath}`
      );
    }
  }
});

test('Meshy ratio meets >= 50% sponsor track requirement and counts match', () => {
  const stats = computeMeshyRatioStats(SHOWCASE_MODELS);
  assert.equal(stats.total, SHOWCASE_MODELS.length);
  assert.ok(stats.meshyPercent >= 50, `Expected >= 50% Meshy models, got ${stats.meshyPercent}%`);
  assert.ok(stats.ownMeshyCount >= 10, 'Expected own Meshy assets');
  assert.ok(stats.communityMeshyCount >= 10, 'Expected Meshy community assets');
});

test('category counts and filters work deterministically', () => {
  const counts = getShowcaseCategoryCounts(SHOWCASE_MODELS);
  assert.equal(
    counts.characters + counts.buildings + counts.furniture + counts.props,
    counts.all
  );
  assert.equal(counts.characters, 6);

  const riggedChars = filterShowcaseModels(SHOWCASE_MODELS, 'characters').filter((m) => m.rigged);
  assert.equal(riggedChars.length, 3);
  assert.equal(
    SHOWCASE_MODELS.some((m) => m.glbUrl.includes('boss_cave_spider_rigged')),
    false
  );

  const spiderMatches = filterShowcaseModels(SHOWCASE_MODELS, 'all', 'hörümçək');
  assert.equal(spiderMatches.length, 1);

  const onlyMeshy = filterShowcaseModels(SHOWCASE_MODELS, 'all', '', true);
  assert.ok(onlyMeshy.every((m) => m.source === 'meshy_own' || m.source === 'meshy_community'));

  const onlyOwn = filterShowcaseModels(SHOWCASE_MODELS, 'all', '', false, 'meshy_own');
  assert.ok(onlyOwn.length >= 15);
  assert.ok(onlyOwn.every((m) => m.source === 'meshy_own'));

  const onlyCommunity = filterShowcaseModels(SHOWCASE_MODELS, 'all', '', false, 'meshy_community');
  assert.ok(onlyCommunity.length >= 15);
  assert.ok(onlyCommunity.every((m) => m.source === 'meshy_community'));
});

test('stepShowcaseIndex wraps cleanly in both directions and reel contains hero models', () => {
  assert.equal(stepShowcaseIndex(0, 1, 5), 1);
  assert.equal(stepShowcaseIndex(4, 1, 5), 0);
  assert.equal(stepShowcaseIndex(0, -1, 5), 4);
  assert.equal(stepShowcaseIndex(2, -5, 5), 2);
  assert.equal(stepShowcaseIndex(0, 1, 0), 0);

  const reel = getFeaturedReelModels(SHOWCASE_MODELS);
  assert.ok(reel.length >= 8, 'Expected curated hero reel for X/Twitter showcase video');
});
