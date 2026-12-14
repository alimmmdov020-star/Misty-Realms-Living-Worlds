import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHeldCardTransform,
  cycleHeldCardIndex,
  filterPureSkillCards,
  getVisibleHandWindow,
  isSkillCard,
  resolveHeldCardId,
} from './cardHandLogic';
import { PlayableCardType } from './types';

test('cycleHeldCardIndex wraps cleanly forward and backward across 20 skill cards', () => {
  assert.equal(cycleHeldCardIndex(0, 20, 1), 1);
  assert.equal(cycleHeldCardIndex(19, 20, 1), 0);
  assert.equal(cycleHeldCardIndex(0, 20, -1), 19);
  assert.equal(cycleHeldCardIndex(10, 20, -1), 9);
});

test('cycleHeldCardIndex handles empty and single-card hands', () => {
  assert.equal(cycleHeldCardIndex(0, 0, 1), -1);
  assert.equal(cycleHeldCardIndex(0, 1, 1), 0);
  assert.equal(cycleHeldCardIndex(0, 1, -1), 0);
  assert.equal(cycleHeldCardIndex(99, 3, 1), 1);
});

test('resolveHeldCardId retains valid card and falls back when removed', () => {
  const hand = [{ id: 's1' }, { id: 's2' }, { id: 's3' }];
  assert.equal(resolveHeldCardId(hand, 's2'), 's2');
  assert.equal(resolveHeldCardId(hand, 'removed-skill'), 's1');
  assert.equal(resolveHeldCardId(hand, null), 's1');
  assert.equal(resolveHeldCardId([], 's1'), null);
});

test('isSkillCard & filterPureSkillCards strictly exclude weapons, artifacts, and clue papers', () => {
  const mixed: { id: string; type: PlayableCardType }[] = [
    { id: 'weapon-1', type: 'WEAPON' },
    { id: 'skill-active', type: 'ACTIVE_ABILITY' },
    { id: 'relic-1', type: 'SEALED_ARTIFACT' },
    { id: 'skill-passive', type: 'PASSIVE_TRAIT' },
    { id: 'paper-1', type: 'PAPER' },
    { id: 'skill-react', type: 'REACTION_SKILL' },
  ];

  assert.equal(isSkillCard({ type: 'WEAPON' }), false);
  assert.equal(isSkillCard({ type: 'SEALED_ARTIFACT' }), false);
  assert.equal(isSkillCard({ type: 'PAPER' }), false);
  assert.equal(isSkillCard({ type: 'ACTIVE_ABILITY' }), true);
  assert.equal(isSkillCard({ type: 'PASSIVE_TRAIT' }), true);
  assert.equal(isSkillCard({ type: 'REACTION_SKILL' }), true);

  const filtered = filterPureSkillCards(mixed);
  assert.deepEqual(
    filtered.map((c) => c.id),
    ['skill-active', 'skill-passive', 'skill-react']
  );
});

test('getVisibleHandWindow returns a 7-card circular carousel window centered on activeIndex', () => {
  // At index 0 of 20, wraps cleanly to 17, 18, 19, 0, 1, 2, 3
  const atStart = getVisibleHandWindow(20, 0, 7);
  assert.equal(atStart.length, 7);
  assert.deepEqual(
    atStart.map((s) => s.cardIndex),
    [17, 18, 19, 0, 1, 2, 3]
  );
  assert.deepEqual(
    atStart.map((s) => s.relOffset),
    [-3, -2, -1, 0, 1, 2, 3]
  );

  // At index 19 of 20, wraps cleanly to 16, 17, 18, 19, 0, 1, 2
  const atEnd = getVisibleHandWindow(20, 19, 7);
  assert.deepEqual(
    atEnd.map((s) => s.cardIndex),
    [16, 17, 18, 19, 0, 1, 2]
  );

  // Small hands return all cards without duplication
  const small = getVisibleHandWindow(4, 1, 7);
  assert.deepEqual(
    small.map((s) => ({ i: s.cardIndex, r: s.relOffset })),
    [
      { i: 0, r: -1 },
      { i: 1, r: 0 },
      { i: 2, r: 1 },
      { i: 3, r: 2 },
    ]
  );
});

test('computeHeldCardTransform elevates and centers the active card over circular neighbors', () => {
  const left = computeHeldCardTransform({
    relOffset: -1,
    totalCards: 20,
    isRaised: false,
    isHovered: false,
  });
  const active = computeHeldCardTransform({
    relOffset: 0,
    totalCards: 20,
    isRaised: false,
    isHovered: false,
  });
  const right = computeHeldCardTransform({
    relOffset: 1,
    totalCards: 20,
    isRaised: false,
    isHovered: false,
  });

  assert.equal(active.isActive, true);
  assert.equal(active.x, 0);
  assert.ok(active.y > left.y && active.y > right.y, 'Active card sits higher than neighbors');
  assert.ok(active.z > left.z && active.z > right.z, 'Active card sits closer to camera');
  assert.ok(left.x < 0 && right.x > 0, 'Neighbors fan symmetrically left and right');
  assert.ok(left.rotZ > 0 && right.rotZ < 0, 'Neighbors tilt outward in a natural fan');
});

test('computeHeldCardTransform raises active card higher and larger in inspect stance', () => {
  const resting = computeHeldCardTransform({
    relOffset: 0,
    totalCards: 20,
    isRaised: false,
    isHovered: false,
  });
  const raised = computeHeldCardTransform({
    relOffset: 0,
    totalCards: 20,
    isRaised: true,
    isHovered: false,
  });

  assert.ok(raised.y > resting.y, 'Raised active card lifts higher into view');
  assert.ok(raised.z > resting.z, 'Raised active card moves closer to camera');
  assert.ok(raised.scale > resting.scale, 'Raised active card scales up slightly');
});
