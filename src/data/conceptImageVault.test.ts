import test from 'node:test';
import assert from 'node:assert/strict';
import {
  conceptImageVault,
  filterConceptImages,
  getConceptCategoryCounts,
} from './conceptImageVault';

test('conceptImageVault contains the 3 user-uploaded tavern concept images', () => {
  assert.equal(conceptImageVault.length, 3);
  assert.deepEqual(
    conceptImageVault.map((i) => i.fileName),
    ['tavern_table_round.jpg', 'tavern_table_long.jpg', 'tavern_bar_counter.jpg']
  );
});

test('filterConceptImages filters properly by category', () => {
  assert.equal(filterConceptImages(conceptImageVault, 'all').length, 3);
  assert.equal(filterConceptImages(conceptImageVault, 'tavern').length, 3);
  assert.equal(filterConceptImages(conceptImageVault, 'drinks').length, 0);
  assert.equal(filterConceptImages(conceptImageVault, 'miniatures').length, 0);
});

test('getConceptCategoryCounts tallies each category accurately', () => {
  const counts = getConceptCategoryCounts(conceptImageVault);
  assert.equal(counts.all, 3);
  assert.equal(counts.tavern, 3);
  assert.equal(counts.drinks, 0);
  assert.equal(counts.props, 0);
  assert.equal(counts.miniatures, 0);
});
