import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendStrokePoint,
  clampUnit,
  createMapPin,
  findNearestPinId,
  normalizedMapToTableLocal,
  strokeToSvgPoints,
} from './tableMapBoardLogic';

test('clampUnit keeps normalized coordinates safely within map bounds', () => {
  assert.equal(clampUnit(-0.5), 0.01);
  assert.equal(clampUnit(1.8), 0.99);
  assert.equal(clampUnit(0.42), 0.42);
  assert.equal(clampUnit(Number.NaN), 0.5);
});

test('createMapPin trims labels and falls back to pin metadata defaults', () => {
  const pin = createMapPin({ id: 'p1', x: 0.25, y: 0.75, kind: 'enemy', label: '  Boss Goblin  ' });
  assert.equal(pin.label, 'Boss Goblin');
  assert.equal(pin.color, '#ef4444');
  assert.equal(pin.x, 0.25);
  assert.equal(pin.y, 0.75);

  const fallback = createMapPin({ id: 'p2', x: 2, y: -1, kind: 'loot', label: '   ' });
  assert.equal(fallback.label, 'Xəzinə');
  assert.equal(fallback.x, 0.99);
  assert.equal(fallback.y, 0.01);
});

test('normalizedMapToTableLocal converts center and corners accurately', () => {
  assert.deepEqual(normalizedMapToTableLocal(0.5, 0.5, 1.5, 0.9), [0, 0]);
  const [left, top] = normalizedMapToTableLocal(0.01, 0.01, 2.0, 1.0);
  assert.ok(left < -0.95);
  assert.ok(top < -0.45);
});

test('appendStrokePoint skips redundant sub-threshold points and appends moved points', () => {
  const p0 = appendStrokePoint([], { x: 0.2, y: 0.3 });
  assert.equal(p0.length, 1);
  const p1 = appendStrokePoint(p0, { x: 0.201, y: 0.301 });
  assert.equal(p1.length, 1);
  const p2 = appendStrokePoint(p1, { x: 0.25, y: 0.35 });
  assert.equal(p2.length, 2);
});

test('findNearestPinId locates closest pin inside hit radius and ignores distant clicks', () => {
  const pins = [
    createMapPin({ id: 'a', x: 0.2, y: 0.2, kind: 'hero', label: 'A' }),
    createMapPin({ id: 'b', x: 0.7, y: 0.8, kind: 'enemy', label: 'B' }),
  ];
  assert.equal(findNearestPinId(pins, 0.21, 0.22), 'a');
  assert.equal(findNearestPinId(pins, 0.69, 0.79), 'b');
  assert.equal(findNearestPinId(pins, 0.5, 0.5), null);
});

test('strokeToSvgPoints formats polyline in 1000x1000 coordinate space', () => {
  const str = strokeToSvgPoints([
    { x: 0.1, y: 0.25 },
    { x: 0.5, y: 0.75 },
  ]);
  assert.equal(str, '100.0,250.0 500.0,750.0');
});
