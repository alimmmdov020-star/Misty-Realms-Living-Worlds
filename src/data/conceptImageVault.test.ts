import test from 'node:test';
import assert from 'node:assert/strict';
import {
  conceptImageVault,
  filterConceptImages,
  getConceptCategoryCounts,
} from './conceptImageVault';

test('conceptImageVault entries are well-formed with relative imageUrl paths', () => {
  assert.ok(conceptImageVault.length > 0, 'Expected at least one concept image in vault');
  const ids = new Set<string>();
  for (const item of conceptImageVault) {
    assert.ok(item.id.length > 0);
    assert.ok(!ids.has(item.id), `Duplicate concept id: ${item.id}`);
    ids.add(item.id);
    assert.ok(item.imageUrl.startsWith('./concept-3d/'), `Expected relative URL, got ${item.imageUrl}`);
    assert.ok(item.targetGlb.endsWith('.glb'), `Expected .glb target, got ${item.targetGlb}`);
  }
});

test('filterConceptImages and getConceptCategoryCounts remain mathematically consistent', () => {
  const counts = getConceptCategoryCounts(conceptImageVault);
  assert.equal(counts.all, conceptImageVault.length);
  const sum =
    counts.tavern + counts.modular + counts.drinks + counts.props + counts.miniatures;
  assert.equal(sum, counts.all);

  assert.equal(filterConceptImages(conceptImageVault, 'all').length, counts.all);
  assert.equal(filterConceptImages(conceptImageVault, 'tavern').length, counts.tavern);
  assert.equal(filterConceptImages(conceptImageVault, 'modular').length, counts.modular);
  assert.equal(filterConceptImages(conceptImageVault, 'drinks').length, counts.drinks);
  assert.equal(filterConceptImages(conceptImageVault, 'props').length, counts.props);
  assert.equal(filterConceptImages(conceptImageVault, 'miniatures').length, counts.miniatures);
  assert.equal(filterConceptImages(conceptImageVault, 'meshy-queue').length, counts['meshy-queue']);
  const readyModular = conceptImageVault.filter((x) => x.queuedFor3d && x.status === 'glb-ready');
  assert.ok(readyModular.length >= 21, `Expected all 21 core modular building shell GLBs ready, got ${readyModular.length}`);
});
