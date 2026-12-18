import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canUseSkill,
  castSkill,
  createCombat,
  createSeededRng,
  executeBossTurn,
  getAllHeroSkills,
  removeCustomSkill,
  upsertCustomSkill,
  validateCustomSkillDraft,
} from './arenaCombatEngine';

const HERO = { id: 'knight', nameAz: 'Cəngavər', nameEn: 'Knight', hp: 50, atk: 12 };
const BOSS = { id: 'goblin-guardian', nameAz: 'Qoblin', nameEn: 'Goblin Guardian', hp: 40, atk: 8 };

test('validateCustomSkillDraft rejects empty name and zero-effect active skill', () => {
  const empty = validateCustomSkillDraft({
    heroId: 'knight',
    kind: 'ACTIVE_ABILITY',
    emoji: '✨',
    nameEn: ' ',
    cooldown: 2,
    range: 1,
    power: 1,
    healAmount: 0,
    effectStatus: 'NONE',
    effectTurns: 1,
    effectValue: 0,
    shieldValue: 0,
    counterMult: 0,
  });
  assert.equal(empty.ok, false);

  const noEffect = validateCustomSkillDraft({
    heroId: 'knight',
    kind: 'ACTIVE_ABILITY',
    emoji: '✨',
    nameEn: 'Blank Spell',
    cooldown: 2,
    range: 0,
    power: 0,
    healAmount: 0,
    effectStatus: 'NONE',
    effectTurns: 1,
    effectValue: 0,
    shieldValue: 0,
    counterMult: 0,
  });
  assert.equal(noEffect.ok, false);
});

test('custom self-heal + shield skill casts from any distance and heals + shields hero', () => {
  const res = validateCustomSkillDraft({
    heroId: 'knight',
    kind: 'ACTIVE_ABILITY',
    emoji: '✨',
    nameEn: 'Radiant Heal',
    cooldown: 3,
    range: 0,
    power: 0,
    healAmount: 14,
    effectStatus: 'SHIELD',
    effectTurns: 2,
    effectValue: 6,
    shieldValue: 6,
    counterMult: 0,
  });
  assert.equal(res.ok, true);
  if (!res.ok) return;

  let state = createCombat({
    hero: HERO,
    opponent: BOSS,
    arenaId: 'tavern-brawl',
    difficulty: 'balanced',
    combatRule: 'free-dm-skirmish',
  });
  state.hero.hp = 30;
  state = upsertCustomSkill(state, res.card);

  assert.equal(getAllHeroSkills(state).some((s) => s.id === res.card.id), true);
  assert.equal(canUseSkill(state, res.card.id).ok, true);

  const after = castSkill(state, res.card.id, createSeededRng(7));
  assert.equal(after.hero.hp, 44);
  assert.equal(after.hero.statuses.some((st) => st.kind === 'SHIELD' && st.value === 6), true);
  assert.equal(after.cooldowns[res.card.id], 3);
  assert.equal(after.log.some((l) => l.textEn.includes('Radiant Heal')), true);
});

test('custom ranged poison skill applies POISON and damages boss on boss turn', () => {
  const res = validateCustomSkillDraft({
    heroId: 'all',
    kind: 'ACTIVE_ABILITY',
    emoji: '☠️',
    nameEn: 'Venom Bolt',
    cooldown: 2,
    range: 8,
    power: 1.0,
    healAmount: 0,
    effectStatus: 'POISON',
    effectTurns: 2,
    effectValue: 4,
    shieldValue: 0,
    counterMult: 0,
  });
  assert.equal(res.ok, true);
  if (!res.ok) return;

  const base = createCombat({
    hero: HERO,
    opponent: BOSS,
    arenaId: 'tavern-brawl',
    difficulty: 'balanced',
    combatRule: 'free-dm-skirmish',
    customSkills: [res.card],
  });

  // Deterministic high roll RNG (0.95 -> d20 = 20 crit hit!)
  const afterCast = castSkill(base, res.card.id, () => 0.95);
  assert.equal(afterCast.boss.statuses.some((st) => st.kind === 'POISON' && st.value === 4), true);

  const hpBeforeBossTurn = afterCast.boss.hp;
  const afterBoss = executeBossTurn(afterCast, () => 0.2);
  assert.equal(afterBoss.boss.hp, hpBeforeBossTurn - 4);

  const removed = removeCustomSkill(afterBoss, res.card.id);
  assert.equal(getAllHeroSkills(removed).some((s) => s.id === res.card.id), false);
});
