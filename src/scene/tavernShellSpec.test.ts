import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTavernShellInstances,
  getAllTavernAnchors,
  TAVERN_ANCHORS,
  TAVERN_DIMENSIONS,
} from './tavernShellSpec';

const FULL_FLAGS = {
  hideRoof: false,
  hideUpperFloor: false,
  hideFrontWall: false,
  receiveShadow: true,
};

test('center hall floor around DM table is completely open with zero columns', () => {
  for (const style of ['stylized', 'stone'] as const) {
    const items = buildTavernShellInstances(style, FULL_FLAGS);
    const centerObstructions = items.filter((item) => {
      const [x, y, z] = item.position;
      return Math.abs(x) <= 2.4 && Math.abs(z) <= 2.4 && y > 0.15 && y < 3.6;
    });
    assert.equal(
      centerObstructions.length,
      0,
      `Expected zero columns in central hall for ${style}, found ${centerObstructions.length}`,
    );
  }
});

test('upper-right bedroom recesses stay strictly behind the right wall (x > +8)', () => {
  const items = buildTavernShellInstances('stone', FULL_FLAGS);
  const rightRecesses = items.filter((item) => item.tag === 'upper-right-recess');
  assert.ok(rightRecesses.length >= 6, 'Expected upper-right bedroom recess boxes');
  for (const box of rightRecesses) {
    assert.ok(
      box.position[0] > TAVERN_DIMENSIONS.maxX,
      `Expected right recess at x > 8, got x = ${box.position[0]}`,
    );
  }
});

test('left ground wall has continuous lower masonry/wainscot across all 5 segments', () => {
  for (const style of ['stylized', 'stone'] as const) {
    const items = buildTavernShellInstances(style, FULL_FLAGS);
    const leftLower = items.filter((item) => item.tag === 'left-lower-wall');
    const coveredLength = leftLower.reduce((sum, item) => sum + item.scale[2], 0);
    assert.ok(
      Math.abs(coveredLength - TAVERN_DIMENSIONS.depth) < 0.01,
      `Expected continuous 14m lower left wall in ${style}, got ${coveredLength}m`,
    );
  }
});

test('right balcony iron plates stay strictly within balcony span (z <= -1.5)', () => {
  const items = buildTavernShellInstances('stone', FULL_FLAGS);
  const rightPlates = items.filter((item) => item.tag === 'right-balcony-iron-plate');
  assert.ok(rightPlates.length > 0, 'Expected right balcony iron plates in stone PBR style');
  for (const plate of rightPlates) {
    assert.ok(
      plate.position[2] <= -1.5,
      `Floating iron plate detected past right balcony end: z = ${plate.position[2]}`,
    );
  }
});

test('center back wall is completely flat and solid between WC and kitchen doorways', () => {
  const items = buildTavernShellInstances('stylized', FULL_FLAGS);
  const centerWall = items.filter((item) => item.tag === 'center-flat-back-wall');
  assert.equal(centerWall.length, 2, 'Expected solid lowerWall + upper plaster for center back wall');
  for (const seg of centerWall) {
    assert.equal(seg.position[2], TAVERN_DIMENSIONS.backZ);
    assert.equal(seg.scale[0], 4.5); // -3.0 to +1.5
  }
});

test('cutaway flags cleanly remove roof, upper floor, and front wall', () => {
  const full = buildTavernShellInstances('stylized', FULL_FLAGS).length;
  const noRoof = buildTavernShellInstances('stylized', { ...FULL_FLAGS, hideRoof: true }).length;
  const noUpper = buildTavernShellInstances('stylized', { ...FULL_FLAGS, hideUpperFloor: true }).length;
  const noFront = buildTavernShellInstances('stylized', { ...FULL_FLAGS, hideFrontWall: true }).length;

  assert.ok(noRoof < full, 'hideRoof should remove roof instances');
  assert.ok(noUpper < full, 'hideUpperFloor should remove upper floor & stairs');
  assert.ok(noFront < full, 'hideFrontWall should remove front wall instances');
  assert.equal(getAllTavernAnchors().length, 16);
  assert.deepEqual(TAVERN_ANCHORS.barCounterAnchor.position, [-0.75, 0, -5.6]);
});
