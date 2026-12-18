import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TIMBER_LOBBY_WORLD_REGISTRY,
  computeStairElevationAt,
  isPointInsideWalkableTavern,
} from './tavernInteractionContract';

test('stair elevation interpolates smoothly from 0m at startZ to 3.42m at top landing', () => {
  const { stairRamp } = TIMBER_LOBBY_WORLD_REGISTRY;
  const midX = (stairRamp.minX + stairRamp.maxX) / 2;

  const bottom = computeStairElevationAt(midX, stairRamp.startZ);
  const middle = computeStairElevationAt(midX, (stairRamp.startZ + stairRamp.endZ) / 2);
  const top = computeStairElevationAt(midX, stairRamp.endZ);
  const outside = computeStairElevationAt(0, 2);

  assert.equal(bottom, 0);
  assert.ok(middle !== null && Math.abs(middle - stairRamp.topY / 2) < 0.01);
  assert.equal(top, stairRamp.topY);
  assert.equal(outside, null);
});

test('walkable tavern bounds include ground hall, guest rooms, stairs, and 2F balcony', () => {
  assert.equal(isPointInsideWalkableTavern(0, 0, 5.95), true); // spawn
  assert.equal(isPointInsideWalkableTavern(-5.65, 0, -8.1), true); // guest-bed-1 room
  assert.equal(isPointInsideWalkableTavern(5.8, 1.7, 2.6), true); // mid staircase
  assert.equal(isPointInsideWalkableTavern(5.5, 3.42, -5.0), true); // 2F balcony
  assert.equal(isPointInsideWalkableTavern(0, 3.42, 3.0), false); // open central atrium air on 2F
  assert.equal(isPointInsideWalkableTavern(12, 0, 0), false); // outside east wall
});

test('world registry exposes all 7 master doors and both guest room beds', () => {
  assert.equal(TIMBER_LOBBY_WORLD_REGISTRY.doors.length, 7);
  assert.equal(TIMBER_LOBBY_WORLD_REGISTRY.beds.length, 2);
});
