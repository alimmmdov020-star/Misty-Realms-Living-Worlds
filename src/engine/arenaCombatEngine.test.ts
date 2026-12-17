/**
 * Run with:  npx tsx --test src/engine/arenaCombatEngine.test.ts
 *       or:  node --import tsx --test src/engine/arenaCombatEngine.test.ts
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ELIXIR_ID,
  FREE_DM_RULE,
  basicAttack,
  canDrinkElixir,
  canRewind,
  canUseSkill,
  castSkill,
  chebyshev,
  computeDamage,
  createCombat,
  createSeededRng,
  dmDamageBoss,
  dmForceBossAttack,
  dmHealHero,
  dmInstantVictory,
  drinkCrimsonElixir,
  executeBossTurn,
  getHeroSkills,
  heroDefend,
  moveHero,
  parseGridLabel,
  resolveAttackRoll,
  rewindTurn,
  rollD20,
  scaleOpponentStats,
  type CombatState,
  type CreateCombatInput,
  type Difficulty,
  type GridPos,
  type Rng,
  type SkillKind,
} from './arenaCombatEngine';

/** Scripted RNG: each value is the d20 face you want (repeats the last one when exhausted). */
function dice(...faces: number[]): Rng {
  let i = 0;
  return () => {
    const face = faces[Math.min(i, faces.length - 1)];
    i += 1;
    return (face - 0.5) / 20;
  };
}

const KNIGHT = { id: 'knight', nameAz: 'Polad Cəngavər', nameEn: 'Iron Knight', hp: 34, atk: 8 };
const WIZARD = { id: 'wizard', nameAz: 'Astral Sehrbaz', nameEn: 'Astral Wizard', hp: 26, atk: 11 };
const SPIDER = { id: 'shadow-spider', nameAz: 'Kölgə Hörümçəyi', nameEn: 'Shadow Spider Boss', hp: 34, atk: 10 };
const BRONZE = { id: 'bronze-dragon', nameAz: 'Bürünc Əjdaha Boss', nameEn: 'Bronze Dragon Boss', hp: 46, atk: 13 };

function make(overrides: Partial<CreateCombatInput> = {}): CombatState {
  return createCombat({
    hero: KNIGHT,
    opponent: SPIDER,
    arenaId: 'tavern-brawl',
    gridLabel: '8×8',
    difficulty: 'balanced',
    combatRule: 'classic-duel',
    ...overrides,
  });
}

/** Test helper: teleports fighters (works on a deep copy so engine immutability is preserved). */
function place(state: CombatState, hero: GridPos, boss: GridPos): CombatState {
  const s = structuredClone(state);
  s.hero.pos = hero;
  s.boss.pos = boss;
  return s;
}

function adjacent(state: CombatState): CombatState {
  return place(state, [3, 4], [4, 4]);
}

describe('arenaCombatEngine', () => {
  it('scales enemy HP/ATK by difficulty (story ×0.75/×0.8, balanced ×1, deadly ×1.3/×1.25) and leaves the hero alone', () => {
    const story = make({ opponent: BRONZE, difficulty: 'story' });
    const balanced = make({ opponent: BRONZE, difficulty: 'balanced' });
    const deadly = make({ opponent: BRONZE, difficulty: 'deadly' });

    assert.equal(story.boss.maxHp, Math.round(46 * 0.75));
    assert.equal(story.boss.atk, Math.round(13 * 0.8));
    assert.equal(balanced.boss.maxHp, 46);
    assert.equal(balanced.boss.atk, 13);
    assert.equal(deadly.boss.maxHp, Math.round(46 * 1.3));
    assert.equal(deadly.boss.atk, Math.round(13 * 1.25));
    for (const s of [story, balanced, deadly]) {
      assert.equal(s.hero.maxHp, 34);
      assert.equal(s.hero.atk, 8);
      assert.equal(s.boss.hp, s.boss.maxHp);
    }
    const levels: Difficulty[] = ['story', 'balanced', 'deadly'];
    const hps = levels.map((d) => scaleOpponentStats(34, 10, d).hp);
    assert.deepEqual(hps, [26, 34, 44]);
  });

  it('builds the tactical grid from the arena label and starts fighters on opposite sides', () => {
    assert.deepEqual(parseGridLabel('12×8'), { w: 12, h: 8 });
    assert.deepEqual(parseGridLabel('10x10'), { w: 10, h: 10 });
    assert.deepEqual(parseGridLabel(undefined, 'forest-bridge'), { w: 12, h: 8 });
    const s = make({ arenaId: 'forest-bridge', gridLabel: '12×8' });
    assert.equal(s.gridW, 12);
    assert.equal(s.gridH, 8);
    assert.deepEqual(s.hero.pos, [1, 4]);
    assert.deepEqual(s.boss.pos, [10, 4]);
    assert.equal(s.phase, 'hero');
  });

  it('enforces movement budget, bounds and occupied tiles', () => {
    const s = make();
    assert.equal(s.heroMovesLeft, 2);
    assert.equal(moveHero(s, [5, 5]), s, 'too far returns the same state');
    assert.equal(moveHero(s, [-1, 4]), s, 'out of bounds');
    assert.equal(moveHero(s, [1, 4]), s, 'staying put is not a move');
    const moved = moveHero(s, [3, 5]);
    assert.deepEqual(moved.hero.pos, [3, 5]);
    assert.equal(moved.heroMovesLeft, 0);
    assert.equal(moveHero(moved, [3, 4]), moved, 'no moves left');
    assert.equal(s.hero.pos[0], 1, 'original state was not mutated');
    const onBoss = place(s, [5, 4], [6, 4]);
    assert.equal(moveHero(onBoss, [6, 4]), onBoss, 'cannot step onto the boss');
  });

  it('rollD20 maps the RNG to 1..20 and Nat 20 = ×1.75 CRITICAL HIT with a crit log + popup', () => {
    assert.equal(rollD20(() => 0), 1);
    assert.equal(rollD20(() => 0.9999999), 20);
    assert.equal(rollD20(dice(13)), 13);
    assert.equal(resolveAttackRoll(20, -99, 99), 'crit', 'Nat 20 always crits');
    assert.equal(computeDamage(8, 'crit'), 14);

    const s = adjacent(make());
    const after = basicAttack(s, dice(20));
    assert.equal(after.boss.hp, 34 - 14);
    assert.equal(after.phase, 'boss');
    const entry = after.log.find((l) => l.actor === 'hero' && l.isCrit);
    assert.ok(entry, 'crit log entry exists');
    assert.equal(entry.d20Roll, 20);
    assert.equal(entry.damage, 14);
    assert.match(entry.textEn, /CRITICAL/);
    assert.match(entry.textAz, /KRİTİK/);
    const pop = after.events.find((e) => e.type === 'popup' && e.tone === 'crit');
    assert.equal(pop?.popupEn, '-14 CRIT!');
    assert.equal(after.lastRoll?.outcome, 'crit');
  });

  it('Nat 1 = FUMBLE: zero damage, comic stumble message, even if bonus would beat AC', () => {
    assert.equal(resolveAttackRoll(1, 99, 2), 'fumble');
    const s = adjacent(make());
    const after = basicAttack(s, dice(1));
    assert.equal(after.boss.hp, s.boss.hp, 'no damage dealt');
    const entry = after.log.find((l) => l.actor === 'hero' && l.isFail);
    assert.ok(entry);
    assert.equal(entry.d20Roll, 1);
    assert.equal(entry.damage, 0);
    assert.match(entry.textEn, /FUMBLE/);
    assert.match(entry.textAz, /SƏHV/);
    assert.ok(after.events.some((e) => e.type === 'popup' && e.tone === 'fumble'));
    assert.equal(after.phase, 'boss', 'a fumble still spends the action');

    // A plain miss (roll 5 + 3 < AC 13) is not a fumble.
    const miss = basicAttack(s, dice(5));
    assert.equal(miss.boss.hp, s.boss.hp);
    assert.equal(miss.lastRoll?.outcome, 'miss');
  });

  it('Shield Bash applies STUN + cooldown; the stunned boss skips its turn; cooldown ticks down per turn', () => {
    const s = adjacent(make());
    const bashed = castSkill(s, 'shield-bash', dice(15));
    assert.equal(bashed.boss.hp, 34 - 8);
    assert.ok(bashed.boss.statuses.some((st) => st.kind === 'STUN'));
    assert.equal(bashed.cooldowns['shield-bash'], 3);
    assert.equal(bashed.phase, 'boss');

    const afterBoss = executeBossTurn(bashed, dice(20));
    assert.equal(afterBoss.hero.hp, s.hero.hp, 'stunned boss did not hit even with a Nat 20');
    assert.deepEqual(afterBoss.boss.pos, s.boss.pos, 'stunned boss did not move');
    assert.equal(afterBoss.bossTurns, 0, 'skipped turn is not counted as an AI action');
    assert.ok(!afterBoss.boss.statuses.some((st) => st.kind === 'STUN'), 'stun consumed');
    assert.ok(afterBoss.log.some((l) => /STUNNED/.test(l.textEn) && l.actor === 'boss'));
    assert.equal(afterBoss.phase, 'hero');
    assert.equal(afterBoss.turn, 2);
    assert.equal(afterBoss.cooldowns['shield-bash'], 2);

    const blocked = canUseSkill(afterBoss, 'shield-bash');
    assert.equal(blocked.ok, false);
    assert.equal(blocked.reason, 'cooldown');
    assert.equal(castSkill(afterBoss, 'shield-bash', dice(15)), afterBoss, 'illegal cast returns the same state');

    let cur = afterBoss;
    while (cur.turn < 4) {
      cur = executeBossTurn(heroDefend(cur), dice(1));
    }
    assert.equal(cur.cooldowns['shield-bash'], 0);
    assert.equal(canUseSkill(cur, 'shield-bash').ok, true);
    assert.equal(canUseSkill(cur, 'iron-discipline').reason, 'passive');
  });

  it('keeps skill cards pure and the Crimson Elixir strictly in inventory', () => {
    const allowed: SkillKind[] = ['ACTIVE_ABILITY', 'PASSIVE_TRAIT', 'REACTION_SKILL'];
    for (const heroId of ['knight', 'wizard', 'dragon']) {
      const cards = getHeroSkills(heroId);
      assert.equal(cards.length, 3);
      for (const c of cards) {
        assert.ok(allowed.includes(c.kind));
        assert.notEqual(c.id, ELIXIR_ID);
        assert.doesNotMatch(`${c.id} ${c.nameEn}`, /elixir|potion|sword|axe|staff|weapon/i);
      }
      assert.deepEqual(cards.map((c) => c.kind).sort(), [...allowed].sort());
    }

    const s = make();
    assert.equal(s.inventory.length, 1);
    assert.equal(s.inventory[0].id, ELIXIR_ID);
    assert.equal(s.inventory[0].quantity, 2);
    assert.equal(s.inventory[0].healAmount, 12);
    assert.equal(s.inventory[0].glbUrl, './models/external/prop_crimson_elixir.glb');
    assert.ok(!Object.keys(s.cooldowns).includes(ELIXIR_ID), 'elixir has no skill cooldown');

    assert.equal(drinkCrimsonElixir(s), s, 'full HP: nothing to restore');
    assert.equal(canDrinkElixir(s).reason, 'full-hp');

    const hurt = structuredClone(s);
    hurt.hero.hp = 15;
    const cdBefore = JSON.stringify(hurt.cooldowns);
    const drank = drinkCrimsonElixir(hurt);
    assert.equal(drank.hero.hp, 27);
    assert.equal(drank.inventory[0].quantity, 1);
    assert.equal(JSON.stringify(drank.cooldowns), cdBefore, 'skill cooldowns untouched');
    assert.equal(drank.phase, 'boss', 'drinking spends the action');

    // Heal is clamped to max HP and the last potion empties the stack.
    const hurt2 = structuredClone(drank);
    hurt2.phase = 'hero';
    hurt2.hero.hp = 30;
    const drank2 = drinkCrimsonElixir(hurt2);
    assert.equal(drank2.hero.hp, 34);
    assert.equal(drank2.inventory[0].quantity, 0);
    const hurt3 = structuredClone(drank2);
    hurt3.phase = 'hero';
    hurt3.hero.hp = 5;
    assert.equal(canDrinkElixir(hurt3).reason, 'inventory-empty');
    assert.equal(drinkCrimsonElixir(hurt3), hurt3);
  });

  it('Boss AI closes the distance, telegraphs on its 3rd action, then lands the heavy poisonous strike', () => {
    let s = make();
    assert.equal(chebyshev(s.hero.pos, s.boss.pos), 5);
    s = executeBossTurn({ ...s, phase: 'boss' }, dice(15));
    assert.equal(chebyshev(s.hero.pos, s.boss.pos), 2, 'spider moves 3 tiles');
    assert.equal(s.hero.hp, 34, 'out of reach: no attack yet');
    assert.equal(s.phase, 'hero');

    s = executeBossTurn({ ...s, phase: 'boss' }, dice(5));
    assert.equal(chebyshev(s.hero.pos, s.boss.pos), 1);
    assert.equal(s.bossTurns, 2);
    assert.ok(s.log.some((l) => l.actor === 'boss' && l.isFail), 'roll 5 (+3) < AC 14 misses');

    s = executeBossTurn({ ...s, phase: 'boss' }, dice(15));
    assert.equal(s.bossTurns, 3);
    assert.ok(s.telegraph, 'heavy attack is telegraphed');
    assert.ok(s.events.some((e) => e.type === 'telegraph'));
    assert.equal(s.hero.hp, 34, 'wind-up turn deals no damage');

    s = executeBossTurn({ ...s, phase: 'boss' }, dice(15));
    assert.equal(s.telegraph, null);
    // heavy = round(10 × 1.6) = 16, minus Knight's Iron Discipline (2), then 2 poison at end of turn.
    assert.equal(s.hero.hp, 34 - 14 - 2);
    assert.ok(s.hero.statuses.some((st) => st.kind === 'POISON'));
  });

  it('Reaction skill grants SHIELD, absorbs boss damage and counter-strikes', () => {
    const s = adjacent(make());
    const armed = castSkill(s, 'parry-riposte', dice(10));
    assert.ok(armed.hero.statuses.some((st) => st.kind === 'SHIELD' && st.value === 8));
    assert.equal(armed.cooldowns['parry-riposte'], 4);
    const after = executeBossTurn(armed, dice(15));
    assert.equal(after.hero.hp, 34, '10 − 2 passive = 8 damage fully absorbed by the shield');
    assert.equal(after.boss.hp, 34 - 6, 'counter-strike = round(8 × 0.75)');
    assert.equal(after.hero.reaction, null);
  });

  it('Free DM Skirmish: quick buttons work, are gated in other rules, and Rewind restores snapshots', () => {
    const classic = adjacent(make());
    assert.equal(dmHealHero(classic), classic);
    assert.equal(dmDamageBoss(classic), classic);
    assert.equal(dmInstantVictory(classic), classic);
    assert.equal(rewindTurn(classic), classic);
    assert.equal(canRewind(classic), false);

    const dm = adjacent(make({ combatRule: FREE_DM_RULE }));
    // `place` bypasses the checkpoint, so re-seed turn-start snapshot positions through a harmless action:
    assert.equal(dm.checkpoints.length, 1);
    assert.equal(canRewind(dm), false, 'nothing to rewind on turn 1 before acting');

    const hurt = dmHealHero(dmDamageBoss(dm));
    assert.equal(hurt.boss.hp, 24);
    assert.equal(hurt.hero.hp, 34, 'heal is clamped to max HP');
    assert.ok(hurt.log.some((l) => l.actor === 'dm'));

    const forced = dmForceBossAttack(dm, dice(15));
    assert.equal(forced.phase, 'hero', 'forced attack does not consume the turn');
    assert.equal(forced.hero.hp, 34 - 8);

    // Rewind is locked while the boss phase is animating…
    const attacked = basicAttack(dm, dice(20));
    assert.equal(attacked.boss.hp, 20);
    assert.equal(canRewind(attacked), false);
    assert.equal(rewindTurn(attacked), attacked);

    // …but mid-turn DM edits can be undone back to the turn-start checkpoint.
    const edited = dmHealHero(dmDamageBoss(moveHero(dm, [3, 5])));
    assert.equal(edited.boss.hp, 24);
    assert.equal(canRewind(edited), true);
    const undone = rewindTurn(edited);
    assert.equal(undone.boss.hp, 34);
    assert.equal(undone.phase, 'hero');
    assert.equal(undone.turnDirty, false);
    assert.equal(undone.cooldowns['shield-bash'], 0);
    assert.equal(undone.log[undone.log.length - 1].actor, 'dm');
    assert.match(undone.log[undone.log.length - 1].textEn, /rewound/i);
    assert.ok(undone.events.some((e) => e.type === 'rewind'));
    assert.equal(undone.checkpoints.length, 1);
    assert.equal(canRewind(undone), false);
  });

  it('Rewind Turn walks back across turn boundaries (hero position, cooldowns, inventory, HP)', () => {
    let s = make({ combatRule: FREE_DM_RULE });
    s = moveHero(s, [2, 4]);
    s = moveHero(s, [3, 4]); // adjacent to… still 3 tiles from boss at [6,4]
    const startOfTurn1Pos: GridPos = [1, 4];
    // Turn 1: Defend and let the boss move.
    s = executeBossTurn(heroDefend(s), dice(1));
    assert.equal(s.turn, 2);
    assert.equal(s.checkpoints.length, 2);

    // Turn 2: act (hurt + elixir), then rewind twice.
    s = place(s, [3, 4], [4, 4]);
    s.hero.hp = 20;
    s = executeBossTurn(drinkCrimsonElixir(s), dice(1)); // boss fumbles → turn 3
    assert.equal(s.turn, 3);
    assert.equal(s.inventory[0].quantity, 1);
    assert.equal(s.checkpoints.length, 3);

    const rewound = rewindTurn(s); // turn 3 untouched → back to the start of turn 2
    assert.equal(rewound.turn, 2);
    assert.equal(rewound.inventory[0].quantity, 2, 'elixir restored by the snapshot');
    assert.equal(rewound.hero.hp, 34, 'HP restored to turn-2 start');
    assert.equal(rewound.checkpoints.length, 2);

    const back = rewindTurn(rewound);
    assert.equal(back.turn, 1, 'rewinding an untouched turn goes to the previous turn');
    assert.deepEqual(back.hero.pos, startOfTurn1Pos);
    assert.equal(back.phase, 'hero');
    assert.equal(back.checkpoints.length, 1);
  });

  it('DM Instant Victory spawns the loot chest flag and DM -10 Boss HP can finish the boss', () => {
    const dm = make({ combatRule: FREE_DM_RULE });
    const won = dmInstantVictory(dm);
    assert.equal(won.phase, 'victory');
    assert.equal(won.lootSpawned, true);
    assert.equal(won.boss.hp, 0);
    assert.ok(won.events.some((e) => e.type === 'victory'));
    assert.equal(rewindTurn(won).phase, 'hero', 'DM can rewind out of an instant victory');

    const weak = structuredClone(dm);
    weak.boss.hp = 7;
    const killed = dmDamageBoss(weak);
    assert.equal(killed.phase, 'victory');
    assert.equal(killed.lootSpawned, true);
  });

  it('is deterministic for a seeded RNG and supports class-specific skills (Astral Nova BURN ticks on the boss)', () => {
    const run = (seed: number): string => {
      const rng = createSeededRng(seed);
      let s = adjacent(make());
      for (let i = 0; i < 4 && s.phase !== 'victory' && s.phase !== 'defeat'; i++) {
        s = executeBossTurn(basicAttack(s, rng), rng);
      }
      return JSON.stringify({ h: s.hero.hp, b: s.boss.hp, t: s.turn, l: s.log.map((e) => e.textEn) });
    };
    assert.equal(run(42), run(42));

    const wiz = place(make({ hero: WIZARD }), [3, 4], [6, 4]);
    const nova = castSkill(wiz, 'astral-nova', dice(12));
    assert.equal(nova.boss.hp, 34 - Math.round(11 * 1.3));
    assert.ok(nova.boss.statuses.some((st) => st.kind === 'BURN'));
    const next = executeBossTurn(nova, dice(1));
    assert.equal(next.boss.hp, nova.boss.hp - 3, 'burn ticks at the start of the boss turn');
    assert.equal(canUseSkill(wiz, 'astral-nova').ok, true);
    assert.equal(basicAttack(place(make({ hero: WIZARD }), [1, 4], [10, 4]), dice(15)).phase, 'hero', 'out of range: ignored');
  });
});
