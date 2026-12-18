/**
 * Misty Realms — Table II Arena Combat Engine
 *
 * Pure, deterministic, zero React / DOM dependencies (unit-testable with node:test).
 * Every public transition takes a state + (optionally) an RNG and returns a NEW state.
 * If an action is illegal the SAME state reference is returned (use `can*` helpers for UI reasons).
 *
 * RULES
 *  - Skill cards are pure skills / traits only (ACTIVE_ABILITY, PASSIVE_TRAIT, REACTION_SKILL).
 *  - Inventory items (Crimson Elixir) live in `state.inventory` and NEVER in the skill list.
 */

/* ───────────────────────────── Types ───────────────────────────── */

export type Rng = () => number;
export type Difficulty = 'story' | 'balanced' | 'deadly';
export type CombatRule = string;
export type Side = 'hero' | 'boss';
export type Phase = 'hero' | 'boss' | 'victory' | 'defeat';
export type GridPos = [number, number];
export type StatusKind = 'STUN' | 'SHIELD' | 'BURN' | 'POISON';
export type SkillKind = 'ACTIVE_ABILITY' | 'PASSIVE_TRAIT' | 'REACTION_SKILL';
export type AttackOutcome = 'hit' | 'miss' | 'crit' | 'fumble';
export type BossClip = 'Attack_Lunge' | 'Attack_Slash' | null;
export type PopupTone = 'damage' | 'crit' | 'heal' | 'miss' | 'fumble' | 'status' | 'shield';
export type EventType = 'move' | 'attack' | 'popup' | 'telegraph' | 'victory' | 'defeat' | 'rewind';

export const FREE_DM_RULE = 'free-dm-skirmish';
export const CRIT_MULTIPLIER = 1.75;
export const HEAVY_MULTIPLIER = 1.6;
export const DEFEND_AC_BONUS = 4;
export const ELIXIR_ID = 'crimson-elixir';
export const DM_HEAL_AMOUNT = 10;
export const DM_BOSS_DAMAGE = 10;
export const MAX_CHECKPOINTS = 12;
export const MAX_LOG_ENTRIES = 80;

export interface StatusEffect {
  kind: StatusKind;
  turns: number;
  value: number;
}

export interface FighterTemplate {
  id: string;
  nameAz: string;
  nameEn: string;
  hp: number;
  atk: number;
}

export interface Fighter {
  id: string;
  nameAz: string;
  nameEn: string;
  hp: number;
  maxHp: number;
  atk: number;
  ac: number;
  attackBonus: number;
  pos: GridPos;
  statuses: StatusEffect[];
}

export interface ReactionArm {
  skillId: string;
  counterMult: number;
}

export interface HeroFighter extends Fighter {
  defending: boolean;
  reaction: ReactionArm | null;
}

export interface Telegraph {
  nameAz: string;
  nameEn: string;
}

export interface SkillEffect {
  status: StatusKind;
  turns: number;
  value: number;
}

export interface SkillCard {
  id: string;
  heroId: string;
  kind: SkillKind;
  emoji: string;
  nameAz: string;
  nameEn: string;
  descAz: string;
  descEn: string;
  /** Hero turns before it can be used again (0 for passives). */
  cooldown: number;
  /** Chebyshev tile range (0 = self). */
  range: number;
  /** Damage multiplier of hero ATK (ACTIVE_ABILITY only). */
  power: number;
  /** Optional direct self-heal HP (ACTIVE_ABILITY). */
  healAmount?: number;
  effect: SkillEffect | null;
  /** REACTION_SKILL or self-buff: absorb pool granted as SHIELD. */
  shieldValue: number;
  /** REACTION_SKILL: counter-strike multiplier of hero ATK. */
  counterMult: number;
  /** Marks a DM-authored custom skill card. */
  custom?: boolean;
}

export interface CustomSkillDraft {
  id?: string;
  heroId: string;
  kind: 'ACTIVE_ABILITY' | 'REACTION_SKILL';
  emoji: string;
  nameEn: string;
  nameAz?: string;
  cooldown: number;
  range: number;
  power: number;
  healAmount: number;
  effectStatus: StatusKind | 'NONE';
  effectTurns: number;
  effectValue: number;
  shieldValue: number;
  counterMult: number;
}

export interface InventoryItem {
  id: string;
  quantity: number;
  healAmount: number;
  emoji: string;
  nameAz: string;
  nameEn: string;
  glbUrl: string;
}

export interface CombatLogEntry {
  id: number;
  turn: number;
  actor: 'hero' | 'boss' | 'system' | 'dm';
  textAz: string;
  textEn: string;
  d20Roll?: number;
  isCrit?: boolean;
  isFail?: boolean;
  damage?: number;
}

export interface CombatEvent {
  id: number;
  type: EventType;
  actor: Side;
  target?: Side;
  outcome?: AttackOutcome;
  heavy?: boolean;
  skillId?: string;
  clip?: BossClip;
  to?: GridPos;
  amount?: number;
  tone?: PopupTone;
  popupAz?: string;
  popupEn?: string;
  /** HP of `target` right after this event (lets the UI sync bars with animation). */
  hpAfter?: number;
}

export interface LastRoll {
  side: Side;
  roll: number;
  outcome: AttackOutcome;
}

export interface CombatState {
  turn: number;
  phase: Phase;
  combatRule: CombatRule;
  difficulty: Difficulty;
  arenaId: string;
  gridW: number;
  gridH: number;
  hero: HeroFighter;
  boss: Fighter;
  heroMovesLeft: number;
  cooldowns: Record<string, number>;
  customSkills: SkillCard[];
  inventory: InventoryItem[];
  telegraph: Telegraph | null;
  bossTurns: number;
  log: CombatLogEntry[];
  events: CombatEvent[];
  nextId: number;
  lootSpawned: boolean;
  turnDirty: boolean;
  lastRoll: LastRoll | null;
  checkpoints: CombatSnapshot[];
}

export type CombatSnapshot = Omit<CombatState, 'checkpoints'>;

export interface CreateCombatInput {
  hero: FighterTemplate;
  opponent: FighterTemplate;
  arenaId: string;
  /** e.g. '8×8', '10×10', '12×8' */
  gridLabel?: string;
  difficulty: Difficulty;
  combatRule: CombatRule;
  customSkills?: SkillCard[];
}

export interface ActionCheck {
  ok: boolean;
  reason?: 'not-your-turn' | 'cooldown' | 'out-of-range' | 'passive' | 'unknown-skill' | 'inventory-empty' | 'full-hp' | 'no-moves' | 'blocked' | 'not-dm';
}

/* ───────────────────────────── Static data ───────────────────────────── */

export const DIFFICULTY_SCALING: Record<Difficulty, { hp: number; atk: number }> = {
  story: { hp: 0.75, atk: 0.8 },
  balanced: { hp: 1, atk: 1 },
  deadly: { hp: 1.3, atk: 1.25 },
};

export function scaleOpponentStats(hp: number, atk: number, difficulty: Difficulty): { hp: number; atk: number } {
  const m = DIFFICULTY_SCALING[difficulty] ?? DIFFICULTY_SCALING.balanced;
  return { hp: Math.max(1, Math.round(hp * m.hp)), atk: Math.max(1, Math.round(atk * m.atk)) };
}

export const ARENA_GRIDS: Record<string, { w: number; h: number }> = {
  'tavern-brawl': { w: 8, h: 8 },
  'spider-cavern': { w: 10, h: 10 },
  'dungeon-ruins': { w: 10, h: 10 },
  'forest-bridge': { w: 12, h: 8 },
};

export function parseGridLabel(label: string | undefined, fallbackArenaId?: string): { w: number; h: number } {
  if (label) {
    const m = /^\s*(\d+)\s*[x×X]\s*(\d+)\s*$/.exec(label);
    if (m) {
      const w = Math.min(16, Math.max(4, Number(m[1])));
      const h = Math.min(16, Math.max(4, Number(m[2])));
      return { w, h };
    }
  }
  return (fallbackArenaId && ARENA_GRIDS[fallbackArenaId]) || { w: 8, h: 8 };
}

interface HeroProfile {
  ac: number;
  attackBonus: number;
  moveRange: number;
  range: number;
  attackNameAz: string;
  attackNameEn: string;
  passive: { attackBonus: number; damageReduction: number; burnDamageMult: number };
}

export const HERO_PROFILES: Record<string, HeroProfile> = {
  knight: {
    ac: 14, attackBonus: 3, moveRange: 2, range: 1,
    attackNameAz: 'Qılınc zərbəsi', attackNameEn: 'Blade Strike',
    passive: { attackBonus: 0, damageReduction: 2, burnDamageMult: 1 },
  },
  wizard: {
    ac: 12, attackBonus: 3, moveRange: 3, range: 4,
    attackNameAz: 'Sehr oxu', attackNameEn: 'Arcane Bolt',
    passive: { attackBonus: 2, damageReduction: 0, burnDamageMult: 1 },
  },
  dragon: {
    ac: 13, attackBonus: 3, moveRange: 2, range: 2,
    attackNameAz: 'Caynaq zərbəsi', attackNameEn: 'Claw Rake',
    passive: { attackBonus: 0, damageReduction: 0, burnDamageMult: 1.25 },
  },
};

export function getHeroProfile(heroId: string): HeroProfile {
  return HERO_PROFILES[heroId] ?? HERO_PROFILES.knight;
}

export interface BossProfile {
  ac: number;
  attackBonus: number;
  moveRange: number;
  reach: number;
  heavyReach: number;
  clip: BossClip;
  attackNameAz: string;
  attackNameEn: string;
  heavyNameAz: string;
  heavyNameEn: string;
  heavyOnHit: SkillEffect | null;
}

export const BOSS_PROFILES: Record<string, BossProfile> = {
  'shadow-spider': {
    ac: 13, attackBonus: 3, moveRange: 3, reach: 1, heavyReach: 2, clip: 'Attack_Lunge',
    attackNameAz: 'Zəhərli dişləmə', attackNameEn: 'Venomous Bite',
    heavyNameAz: 'Kölgə atılışı', heavyNameEn: 'Shadow Lunge',
    heavyOnHit: { status: 'POISON', turns: 2, value: 2 },
  },
  'chained-skeleton': {
    ac: 12, attackBonus: 3, moveRange: 2, reach: 2, heavyReach: 2, clip: 'Attack_Slash',
    attackNameAz: 'Zəncir zərbəsi', attackNameEn: 'Chain Strike',
    heavyNameAz: 'Zəncir fırtınası', heavyNameEn: 'Chain Sweep',
    heavyOnHit: null,
  },
  'goblin-guardian': {
    ac: 11, attackBonus: 3, moveRange: 3, reach: 1, heavyReach: 1, clip: 'Attack_Slash',
    attackNameAz: 'Balta zərbəsi', attackNameEn: 'Cleaver Chop',
    heavyNameAz: 'Mühafizəçi əzməsi', heavyNameEn: 'Guardian Smash',
    heavyOnHit: null,
  },
  'bronze-dragon': {
    ac: 14, attackBonus: 3, moveRange: 2, reach: 2, heavyReach: 3, clip: null,
    attackNameAz: 'Caynaq cırması', attackNameEn: 'Claw Rake',
    heavyNameAz: 'Cəhənnəm nəfəsi', heavyNameEn: 'Inferno Breath',
    heavyOnHit: { status: 'BURN', turns: 2, value: 3 },
  },
};

export function getBossProfile(opponentId: string): BossProfile {
  return BOSS_PROFILES[opponentId] ?? BOSS_PROFILES['goblin-guardian'];
}

export const HERO_SKILLS: Record<string, SkillCard[]> = {
  knight: [
    {
      id: 'shield-bash', heroId: 'knight', kind: 'ACTIVE_ABILITY', emoji: '🛡️',
      nameAz: 'Qalxan Zərbəsi', nameEn: 'Shield Bash',
      descAz: 'Düşməni vur və 1 növbə SƏRSƏM et (STUN).', descEn: 'Slam the foe and STUN it for 1 turn.',
      cooldown: 3, range: 1, power: 1, effect: { status: 'STUN', turns: 1, value: 0 }, shieldValue: 0, counterMult: 0,
    },
    {
      id: 'parry-riposte', heroId: 'knight', kind: 'REACTION_SKILL', emoji: '⚔️',
      nameAz: 'Müdafiə və Cavab', nameEn: 'Parry & Riposte',
      descAz: '8 QALXAN qazan; düşmən vurduqda əks-zərbə endir.', descEn: 'Gain an 8-point SHIELD; counter-strike when the foe attacks.',
      cooldown: 4, range: 0, power: 0, effect: { status: 'SHIELD', turns: 2, value: 8 }, shieldValue: 8, counterMult: 0.75,
    },
    {
      id: 'iron-discipline', heroId: 'knight', kind: 'PASSIVE_TRAIT', emoji: '🏰',
      nameAz: 'Dəmir İntizam', nameEn: 'Iron Discipline',
      descAz: 'Hər zərbədən 2 az zərər al.', descEn: 'Take 2 less damage from every hit.',
      cooldown: 0, range: 0, power: 0, effect: null, shieldValue: 0, counterMult: 0,
    },
  ],
  wizard: [
    {
      id: 'astral-nova', heroId: 'wizard', kind: 'ACTIVE_ABILITY', emoji: '🌟',
      nameAz: 'Astral Nova', nameEn: 'Astral Nova',
      descAz: '×1.3 zərər + 2 növbə YANMA (BURN).', descEn: '×1.3 damage and BURN for 2 turns.',
      cooldown: 3, range: 4, power: 1.3, effect: { status: 'BURN', turns: 2, value: 3 }, shieldValue: 0, counterMult: 0,
    },
    {
      id: 'mirror-ward', heroId: 'wizard', kind: 'REACTION_SKILL', emoji: '🔮',
      nameAz: 'Güzgü Qoruması', nameEn: 'Mirror Ward',
      descAz: '6 QALXAN qazan; hücum olanda sehrlə əks-zərbə.', descEn: 'Gain a 6-point SHIELD; reflect a bolt when attacked.',
      cooldown: 4, range: 0, power: 0, effect: { status: 'SHIELD', turns: 2, value: 6 }, shieldValue: 6, counterMult: 0.75,
    },
    {
      id: 'arcane-focus', heroId: 'wizard', kind: 'PASSIVE_TRAIT', emoji: '👁️',
      nameAz: 'Sehrli Fokus', nameEn: 'Arcane Focus',
      descAz: 'Hücum zərində +2 bonus.', descEn: '+2 to every attack roll.',
      cooldown: 0, range: 0, power: 0, effect: null, shieldValue: 0, counterMult: 0,
    },
  ],
  dragon: [
    {
      id: 'dragonfire-breath', heroId: 'dragon', kind: 'ACTIVE_ABILITY', emoji: '🔥',
      nameAz: 'Əjdaha Alovu', nameEn: 'Dragonfire Breath',
      descAz: '×1.5 zərər + 3 növbə YANMA (BURN).', descEn: '×1.5 damage and BURN for 3 turns.',
      cooldown: 4, range: 3, power: 1.5, effect: { status: 'BURN', turns: 3, value: 3 }, shieldValue: 0, counterMult: 0,
    },
    {
      id: 'scale-mantle', heroId: 'dragon', kind: 'REACTION_SKILL', emoji: '🐲',
      nameAz: 'Pulcuq Örtüyü', nameEn: 'Scale Mantle',
      descAz: '10 QALXAN qazan; hücum olanda quyruqla cavab ver.', descEn: 'Gain a 10-point SHIELD; tail-lash back when attacked.',
      cooldown: 5, range: 0, power: 0, effect: { status: 'SHIELD', turns: 2, value: 10 }, shieldValue: 10, counterMult: 0.75,
    },
    {
      id: 'elder-fury', heroId: 'dragon', kind: 'PASSIVE_TRAIT', emoji: '💢',
      nameAz: 'Qədim Qəzəb', nameEn: 'Elder Fury',
      descAz: 'Yanan düşmənə +25% zərər.', descEn: '+25% damage against burning foes.',
      cooldown: 0, range: 0, power: 0, effect: null, shieldValue: 0, counterMult: 0,
    },
  ],
};

export function getHeroSkills(heroId: string): SkillCard[] {
  return HERO_SKILLS[heroId] ?? HERO_SKILLS.knight;
}

export function getAllHeroSkills(state: Pick<CombatState, 'hero' | 'customSkills'>): SkillCard[] {
  const builtIn = getHeroSkills(state.hero.id);
  const extras = (state.customSkills ?? []).filter(
    (c) => c.heroId === 'all' || c.heroId === state.hero.id,
  );
  return [...builtIn, ...extras];
}

export function buildSkillDescription(card: Pick<SkillCard, 'kind' | 'power' | 'healAmount' | 'range' | 'effect' | 'shieldValue' | 'counterMult'>): {
  descEn: string;
  descAz: string;
} {
  if (card.kind === 'REACTION_SKILL') {
    return {
      descEn: `Gain ${card.shieldValue} SHIELD; counter-strike for ×${card.counterMult.toFixed(2)} ATK when attacked.`,
      descAz: `${card.shieldValue} QALXAN qazan; hücum olanda ×${card.counterMult.toFixed(2)} ATK əks-zərbə.`,
    };
  }
  const partsEn: string[] = [];
  const partsAz: string[] = [];
  if (card.power > 0) {
    partsEn.push(`×${card.power.toFixed(2)} ATK damage (range ${card.range})`);
    partsAz.push(`×${card.power.toFixed(2)} ATK zərər (mənzil ${card.range})`);
  }
  if ((card.healAmount ?? 0) > 0) {
    partsEn.push(`heal +${card.healAmount} HP`);
    partsAz.push(`+${card.healAmount} HP sağalt`);
  }
  if (card.shieldValue > 0) {
    partsEn.push(`+${card.shieldValue} SHIELD`);
    partsAz.push(`+${card.shieldValue} QALXAN`);
  }
  if (card.effect && card.effect.status !== 'SHIELD') {
    const st = card.effect.status;
    if (st === 'STUN') {
      partsEn.push(`STUN (${card.effect.turns}t)`);
      partsAz.push(`SƏRSƏM (${card.effect.turns}n)`);
    } else {
      partsEn.push(`${st} ${card.effect.value}/t (${card.effect.turns}t)`);
      partsAz.push(`${st === 'BURN' ? 'YANMA' : 'ZƏHƏR'} ${card.effect.value}/n (${card.effect.turns}n)`);
    }
  }
  return {
    descEn: partsEn.length > 0 ? `${partsEn.join(' · ')}.` : 'Custom active skill.',
    descAz: partsAz.length > 0 ? `${partsAz.join(' · ')}.` : 'Xüsusi aktiv bacarıq.',
  };
}

export function validateCustomSkillDraft(
  draft: CustomSkillDraft,
): { ok: true; card: SkillCard } | { ok: false; errorEn: string; errorAz: string } {
  const nameEn = draft.nameEn.trim();
  const nameAz = (draft.nameAz ?? '').trim() || nameEn;
  if (nameEn.length < 2) {
    return {
      ok: false,
      errorEn: 'Enter a skill name (at least 2 characters).',
      errorAz: 'Bacarıq adı ən azı 2 simvol olmalıdır.',
    };
  }
  if (nameEn.length > 36) {
    return {
      ok: false,
      errorEn: 'Skill name must be 36 characters or fewer.',
      errorAz: 'Bacarıq adı 36 simvoldan çox olmamalıdır.',
    };
  }
  const cooldown = Math.max(1, Math.min(8, Math.round(Number(draft.cooldown) || 1)));
  const range = Math.max(0, Math.min(8, Math.round(Number(draft.range) || 0)));
  const power = Math.max(0, Math.min(3, Math.round((Number(draft.power) || 0) * 100) / 100));
  const healAmount = Math.max(0, Math.min(40, Math.round(Number(draft.healAmount) || 0)));
  const shieldValue = Math.max(0, Math.min(30, Math.round(Number(draft.shieldValue) || 0)));
  const counterMult = Math.max(0.25, Math.min(2, Math.round((Number(draft.counterMult) || 0.75) * 100) / 100));
  const effectTurns = Math.max(1, Math.min(4, Math.round(Number(draft.effectTurns) || 1)));
  const effectValue = Math.max(0, Math.min(12, Math.round(Number(draft.effectValue) || 0)));

  if (draft.kind === 'ACTIVE_ABILITY' && power <= 0 && healAmount <= 0 && shieldValue <= 0) {
    return {
      ok: false,
      errorEn: 'An active skill must deal damage, heal HP, or grant a shield.',
      errorAz: 'Aktiv bacarıq zərər, sağalma və ya qalxan verməlidir.',
    };
  }
  if (draft.kind === 'ACTIVE_ABILITY' && power > 0 && range === 0) {
    return {
      ok: false,
      errorEn: 'Damaging skills need a range of at least 1 tile.',
      errorAz: 'Zərər vuran bacarıq üçün mənzil ən azı 1 xana olmalıdır.',
    };
  }
  if (draft.kind === 'REACTION_SKILL' && shieldValue <= 0) {
    return {
      ok: false,
      errorEn: 'Reaction skills require a shield value of at least 1.',
      errorAz: 'Reaksiya bacarığı üçün ən azı 1 qalxan dəyəri lazımdır.',
    };
  }

  let effect: SkillEffect | null = null;
  if (draft.kind === 'REACTION_SKILL') {
    effect = { status: 'SHIELD', turns: 2, value: shieldValue };
  } else if (draft.effectStatus !== 'NONE') {
    effect = {
      status: draft.effectStatus,
      turns: effectTurns,
      value: draft.effectStatus === 'SHIELD' ? Math.max(shieldValue, effectValue || 6) : effectValue,
    };
  } else if (shieldValue > 0) {
    effect = { status: 'SHIELD', turns: 2, value: shieldValue };
  }

  const slug = nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  const id = draft.id?.trim() || `custom-${slug || 'skill'}-${Date.now().toString(36).slice(-4)}`;

  const partial = {
    kind: draft.kind,
    power: draft.kind === 'ACTIVE_ABILITY' ? power : 0,
    healAmount: draft.kind === 'ACTIVE_ABILITY' ? healAmount : 0,
    range: draft.kind === 'ACTIVE_ABILITY' ? range : 0,
    effect,
    shieldValue: draft.kind === 'REACTION_SKILL' ? shieldValue : effect?.status === 'SHIELD' ? effect.value : shieldValue,
    counterMult: draft.kind === 'REACTION_SKILL' ? counterMult : 0,
  };
  const { descEn, descAz } = buildSkillDescription(partial);

  return {
    ok: true,
    card: {
      id,
      heroId: draft.heroId || 'all',
      emoji: draft.emoji.trim() || '✨',
      nameEn,
      nameAz,
      descEn,
      descAz,
      cooldown,
      custom: true,
      ...partial,
    },
  };
}

export function upsertCustomSkill(state: CombatState, card: SkillCard): CombatState {
  const s = begin(state);
  const normalized: SkillCard = { ...card, custom: true };
  const idx = s.customSkills.findIndex((c) => c.id === normalized.id);
  if (idx >= 0) {
    s.customSkills[idx] = normalized;
  } else {
    s.customSkills.push(normalized);
  }
  if (s.cooldowns[normalized.id] === undefined) {
    s.cooldowns[normalized.id] = 0;
  }
  pushLog(s, {
    actor: 'dm',
    textAz: `✨ DM xüsusi bacarıq əlavə etdi: «${normalized.nameAz}».`,
    textEn: `✨ DM forged custom skill: «${normalized.nameEn}».`,
  });
  return s;
}

export function removeCustomSkill(state: CombatState, skillId: string): CombatState {
  if (!state.customSkills.some((c) => c.id === skillId)) return state;
  const s = begin(state);
  s.customSkills = s.customSkills.filter((c) => c.id !== skillId);
  delete s.cooldowns[skillId];
  return s;
}

export function createCrimsonElixir(): InventoryItem {
  return {
    id: ELIXIR_ID,
    quantity: 2,
    healAmount: 12,
    emoji: '🧪',
    nameAz: 'Qırmızı İksir',
    nameEn: 'Crimson Elixir',
    glbUrl: './models/external/prop_crimson_elixir.glb',
  };
}

/* ───────────────────────────── RNG & dice ───────────────────────────── */

/** Mulberry32 — tiny seeded PRNG for deterministic replays. */
export function createSeededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rolls a d20 (1..20) from any `[0,1)` RNG. */
export function rollD20(rng: Rng): number {
  const r = Math.min(Math.max(rng(), 0), 0.999999999);
  return Math.floor(r * 20) + 1;
}

/** Nat 20 = crit, Nat 1 = fumble, else roll + bonus vs AC. */
export function resolveAttackRoll(roll: number, attackBonus: number, targetAc: number): AttackOutcome {
  if (roll >= 20) return 'crit';
  if (roll <= 1) return 'fumble';
  return roll + attackBonus >= targetAc ? 'hit' : 'miss';
}

export function computeDamage(base: number, outcome: AttackOutcome): number {
  if (outcome === 'crit') return Math.round(base * CRIT_MULTIPLIER);
  if (outcome === 'hit') return Math.max(0, Math.round(base));
  return 0;
}

/* ───────────────────────────── Grid helpers ───────────────────────────── */

export function chebyshev(a: GridPos, b: GridPos): number {
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
}

export function euclid(a: GridPos, b: GridPos): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export function inBounds(s: Pick<CombatState, 'gridW' | 'gridH'>, p: GridPos): boolean {
  return p[0] >= 0 && p[1] >= 0 && p[0] < s.gridW && p[1] < s.gridH;
}

export function getReachableTiles(state: CombatState): GridPos[] {
  if (state.phase !== 'hero' || state.heroMovesLeft <= 0) return [];
  const out: GridPos[] = [];
  for (let x = 0; x < state.gridW; x++) {
    for (let z = 0; z < state.gridH; z++) {
      const p: GridPos = [x, z];
      const d = chebyshev(state.hero.pos, p);
      if (d > 0 && d <= state.heroMovesLeft && !samePos(p, state.boss.pos)) out.push(p);
    }
  }
  return out;
}

function samePos(a: GridPos, b: GridPos): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

/* ───────────────────────────── Internal helpers ───────────────────────────── */

function begin(state: CombatState): CombatState {
  const s = structuredClone(state);
  s.events = [];
  return s;
}

function pushLog(s: CombatState, entry: Omit<CombatLogEntry, 'id' | 'turn'>): void {
  s.log.push({ id: s.nextId++, turn: s.turn, ...entry });
  if (s.log.length > MAX_LOG_ENTRIES) s.log.splice(0, s.log.length - MAX_LOG_ENTRIES);
}

function pushEvent(s: CombatState, ev: Omit<CombatEvent, 'id'>): void {
  s.events.push({ id: s.nextId++, ...ev });
}

function popup(
  s: CombatState,
  target: Side,
  tone: PopupTone,
  en: string,
  az: string,
  amount?: number,
): void {
  const f = target === 'hero' ? s.hero : s.boss;
  pushEvent(s, { type: 'popup', actor: target, target, tone, popupEn: en, popupAz: az, amount, hpAfter: f.hp });
}

function fighterOf(s: CombatState, side: Side): Fighter {
  return side === 'hero' ? s.hero : s.boss;
}

function findStatus(f: Fighter, kind: StatusKind): StatusEffect | undefined {
  return f.statuses.find((st) => st.kind === kind);
}

function addStatus(f: Fighter, eff: SkillEffect): void {
  const existing = findStatus(f, eff.status);
  if (existing) {
    existing.turns = Math.max(existing.turns, eff.turns);
    existing.value = Math.max(existing.value, eff.value);
  } else {
    f.statuses.push({ kind: eff.status, turns: eff.turns, value: eff.value });
  }
}

function removeStatus(f: Fighter, kind: StatusKind): void {
  f.statuses = f.statuses.filter((st) => st.kind !== kind);
}

/** Applies attack damage, letting SHIELD soak first. Returns HP actually lost + absorbed. */
function applyAttackDamage(f: Fighter, amount: number): { dealt: number; absorbed: number } {
  let remaining = Math.max(0, amount);
  let absorbed = 0;
  const shield = findStatus(f, 'SHIELD');
  if (shield && shield.value > 0 && remaining > 0) {
    absorbed = Math.min(shield.value, remaining);
    shield.value -= absorbed;
    remaining -= absorbed;
    if (shield.value <= 0) removeStatus(f, 'SHIELD');
  }
  const dealt = Math.min(f.hp, remaining);
  f.hp -= dealt;
  return { dealt, absorbed };
}

function pushCheckpoint(s: CombatState): void {
  if (s.combatRule !== FREE_DM_RULE) return;
  const snap: CombatSnapshot = structuredClone({ ...s, checkpoints: [] as CombatSnapshot[] });
  delete (snap as Partial<CombatState>).checkpoints;
  s.checkpoints.push(snap);
  if (s.checkpoints.length > MAX_CHECKPOINTS) s.checkpoints.shift();
}

function declareVictory(s: CombatState): void {
  if (s.phase === 'victory') return;
  s.phase = 'victory';
  s.lootSpawned = true;
  s.heroMovesLeft = 0;
  s.telegraph = null;
  pushLog(s, {
    actor: 'system',
    textAz: `🏆 Qələbə! ${s.boss.nameAz} məğlub oldu — qızıl sandıq göründü!`,
    textEn: `🏆 Victory! ${s.boss.nameEn} is defeated — a golden chest appears!`,
  });
  pushEvent(s, { type: 'victory', actor: 'hero', target: 'boss' });
}

function declareDefeat(s: CombatState): void {
  if (s.phase === 'defeat') return;
  s.phase = 'defeat';
  s.heroMovesLeft = 0;
  pushLog(s, {
    actor: 'system',
    textAz: `💀 Məğlubiyyət… ${s.hero.nameAz} yıxıldı.`,
    textEn: `💀 Defeat… ${s.hero.nameEn} has fallen.`,
  });
  pushEvent(s, { type: 'defeat', actor: 'boss', target: 'hero' });
}

const FUMBLE_LINES: { az: string; en: string }[] = [
  { az: 'ayağı ilişib büdrədi! 🤡', en: 'trips over their own boots! 🤡' },
  { az: 'silahı əlindən sürüşdü! 🫠', en: 'loses grip and flails wildly! 🫠' },
  { az: 'öz kölgəsinə dolaşıb yıxıldı! 🌀', en: 'tangles with their own shadow and tumbles! 🌀' },
];

function fumbleLine(s: CombatState): { az: string; en: string } {
  return FUMBLE_LINES[(s.turn + s.nextId) % FUMBLE_LINES.length];
}

/* ───────────────────────────── Creation ───────────────────────────── */

export function createCombat(input: CreateCombatInput): CombatState {
  const { w, h } = parseGridLabel(input.gridLabel, input.arenaId);
  const heroProfile = getHeroProfile(input.hero.id);
  const bossProfile = getBossProfile(input.opponent.id);
  const scaled = scaleOpponentStats(input.opponent.hp, input.opponent.atk, input.difficulty);
  const midZ = Math.floor(h / 2);

  const hero: HeroFighter = {
    id: input.hero.id,
    nameAz: input.hero.nameAz,
    nameEn: input.hero.nameEn,
    hp: input.hero.hp,
    maxHp: input.hero.hp,
    atk: input.hero.atk,
    ac: heroProfile.ac,
    attackBonus: heroProfile.attackBonus + heroProfile.passive.attackBonus,
    pos: [1, midZ],
    statuses: [],
    defending: false,
    reaction: null,
  };
  const boss: Fighter = {
    id: input.opponent.id,
    nameAz: input.opponent.nameAz,
    nameEn: input.opponent.nameEn,
    hp: scaled.hp,
    maxHp: scaled.hp,
    atk: scaled.atk,
    ac: bossProfile.ac,
    attackBonus: bossProfile.attackBonus,
    pos: [w - 2, midZ],
    statuses: [],
  };

  const customSkills = structuredClone(input.customSkills ?? []);
  const cooldowns: Record<string, number> = {};
  for (const card of getHeroSkills(hero.id)) cooldowns[card.id] = 0;
  for (const card of customSkills) {
    if (card.heroId === 'all' || card.heroId === hero.id) cooldowns[card.id] = 0;
  }

  const s: CombatState = {
    turn: 1,
    phase: 'hero',
    combatRule: input.combatRule,
    difficulty: input.difficulty,
    arenaId: input.arenaId,
    gridW: w,
    gridH: h,
    hero,
    boss,
    heroMovesLeft: heroProfile.moveRange,
    cooldowns,
    customSkills,
    inventory: [createCrimsonElixir()],
    telegraph: null,
    bossTurns: 0,
    log: [],
    events: [],
    nextId: 1,
    lootSpawned: false,
    turnDirty: false,
    lastRoll: null,
    checkpoints: [],
  };
  pushLog(s, {
    actor: 'system',
    textAz: `⚔️ Döyüş başladı: ${hero.nameAz} VS ${boss.nameAz}! (${w}×${h} şəbəkə)`,
    textEn: `⚔️ Battle begins: ${hero.nameEn} VS ${boss.nameEn}! (${w}×${h} grid)`,
  });
  pushCheckpoint(s);
  return s;
}

/* ───────────────────────────── Validators ───────────────────────────── */

export function isDmMode(state: Pick<CombatState, 'combatRule'>): boolean {
  return state.combatRule === FREE_DM_RULE;
}

export function canAct(state: CombatState): ActionCheck {
  return state.phase === 'hero' ? { ok: true } : { ok: false, reason: 'not-your-turn' };
}

export function getBasicAttackRange(state: CombatState): number {
  return getHeroProfile(state.hero.id).range;
}

export function canBasicAttack(state: CombatState): ActionCheck {
  const a = canAct(state);
  if (!a.ok) return a;
  if (chebyshev(state.hero.pos, state.boss.pos) > getBasicAttackRange(state)) return { ok: false, reason: 'out-of-range' };
  return { ok: true };
}

export function canUseSkill(state: CombatState, skillId: string): ActionCheck {
  const a = canAct(state);
  if (!a.ok) return a;
  const card = getAllHeroSkills(state).find((c) => c.id === skillId);
  if (!card) return { ok: false, reason: 'unknown-skill' };
  if (card.kind === 'PASSIVE_TRAIT') return { ok: false, reason: 'passive' };
  if ((state.cooldowns[card.id] ?? 0) > 0) return { ok: false, reason: 'cooldown' };
  if (card.kind === 'ACTIVE_ABILITY' && card.range > 0 && chebyshev(state.hero.pos, state.boss.pos) > card.range) {
    return { ok: false, reason: 'out-of-range' };
  }
  return { ok: true };
}

export function canDrinkElixir(state: CombatState): ActionCheck {
  const a = canAct(state);
  if (!a.ok) return a;
  const item = state.inventory.find((i) => i.id === ELIXIR_ID);
  if (!item || item.quantity <= 0) return { ok: false, reason: 'inventory-empty' };
  if (state.hero.hp >= state.hero.maxHp) return { ok: false, reason: 'full-hp' };
  return { ok: true };
}

export function canMoveTo(state: CombatState, to: GridPos): ActionCheck {
  const a = canAct(state);
  if (!a.ok) return a;
  if (state.heroMovesLeft <= 0) return { ok: false, reason: 'no-moves' };
  const d = chebyshev(state.hero.pos, to);
  if (!inBounds(state, to) || d <= 0 || d > state.heroMovesLeft || samePos(to, state.boss.pos)) {
    return { ok: false, reason: 'blocked' };
  }
  return { ok: true };
}

export function canRewind(state: CombatState): boolean {
  if (!isDmMode(state) || state.phase === 'boss') return false;
  return state.turnDirty || state.checkpoints.length > 1;
}

/* ───────────────────────────── Hero actions ───────────────────────────── */

export function moveHero(state: CombatState, to: GridPos): CombatState {
  if (!canMoveTo(state, to).ok) return state;
  const s = begin(state);
  const cost = chebyshev(s.hero.pos, to);
  s.hero.pos = [to[0], to[1]];
  s.heroMovesLeft -= cost;
  s.turnDirty = true;
  pushEvent(s, { type: 'move', actor: 'hero', to: [to[0], to[1]] });
  pushLog(s, {
    actor: 'hero',
    textAz: `${s.hero.nameAz} (${to[0] + 1}, ${to[1] + 1}) xanasına keçdi. Qalan addım: ${s.heroMovesLeft}.`,
    textEn: `${s.hero.nameEn} moves to tile (${to[0] + 1}, ${to[1] + 1}). Moves left: ${s.heroMovesLeft}.`,
  });
  return s;
}

function finishHeroAction(s: CombatState): void {
  s.turnDirty = true;
  s.heroMovesLeft = 0;
  if (s.boss.hp <= 0) declareVictory(s);
  else if (s.phase === 'hero') s.phase = 'boss';
}

interface StrikeOptions {
  power: number;
  nameAz: string;
  nameEn: string;
  skillId?: string;
  effect?: SkillEffect | null;
}

function heroStrike(s: CombatState, rng: Rng, o: StrikeOptions): void {
  const passive = getHeroProfile(s.hero.id).passive;
  const roll = rollD20(rng);
  const outcome = resolveAttackRoll(roll, s.hero.attackBonus, s.boss.ac);
  let base = s.hero.atk * o.power;
  if (passive.burnDamageMult !== 1 && findStatus(s.boss, 'BURN')) base *= passive.burnDamageMult;
  const raw = computeDamage(base, outcome);
  const { dealt } = applyAttackDamage(s.boss, raw);
  s.lastRoll = { side: 'hero', roll, outcome };
  pushEvent(s, { type: 'attack', actor: 'hero', target: 'boss', outcome, skillId: o.skillId });

  if (outcome === 'fumble') {
    const line = fumbleLine(s);
    pushLog(s, {
      actor: 'hero', d20Roll: roll, isFail: true, damage: 0,
      textAz: `🎲 d20: 1 — KRİTİK SƏHV! ${s.hero.nameAz} ${line.az}`,
      textEn: `🎲 d20: 1 — FUMBLE! ${s.hero.nameEn} ${line.en}`,
    });
    popup(s, 'hero', 'fumble', 'FUMBLE!', 'SƏHV!', 0);
  } else if (outcome === 'miss') {
    pushLog(s, {
      actor: 'hero', d20Roll: roll, isFail: true, damage: 0,
      textAz: `🎲 d20: ${roll} (+${s.hero.attackBonus}) < ZR ${s.boss.ac} — ${o.nameAz} boşa getdi.`,
      textEn: `🎲 d20: ${roll} (+${s.hero.attackBonus}) vs AC ${s.boss.ac} — ${o.nameEn} misses.`,
    });
    popup(s, 'boss', 'miss', 'MISS', 'ƏSMƏDİ', 0);
  } else {
    const crit = outcome === 'crit';
    pushLog(s, {
      actor: 'hero', d20Roll: roll, isCrit: crit, damage: dealt,
      textAz: crit
        ? `⭐ d20: 20 — KRİTİK ZƏRBƏ! ${o.nameAz} ${dealt} zərər vurdu (×${CRIT_MULTIPLIER})!`
        : `🎲 d20: ${roll} (+${s.hero.attackBonus}) ≥ ZR ${s.boss.ac} — ${o.nameAz} ${dealt} zərər vurdu.`,
      textEn: crit
        ? `⭐ d20: 20 — CRITICAL HIT! ${o.nameEn} deals ${dealt} damage (×${CRIT_MULTIPLIER})!`
        : `🎲 d20: ${roll} (+${s.hero.attackBonus}) vs AC ${s.boss.ac} — ${o.nameEn} deals ${dealt} damage.`,
    });
    popup(s, 'boss', crit ? 'crit' : 'damage', crit ? `-${dealt} CRIT!` : `-${dealt}`, crit ? `-${dealt} KRİT!` : `-${dealt}`, dealt);
    if (o.effect && s.boss.hp > 0) applyEffectToBoss(s, o.effect);
  }
}

function applyEffectToBoss(s: CombatState, eff: SkillEffect): void {
  addStatus(s.boss, eff);
  if (eff.status === 'STUN') {
    s.telegraph = null;
    pushLog(s, {
      actor: 'hero',
      textAz: `💫 ${s.boss.nameAz} SƏRSƏM oldu (${eff.turns} növbə)!`,
      textEn: `💫 ${s.boss.nameEn} is STUNNED for ${eff.turns} turn(s)!`,
    });
    popup(s, 'boss', 'status', 'STUNNED', 'SƏRSƏM!');
  } else if (eff.status === 'BURN') {
    pushLog(s, {
      actor: 'hero',
      textAz: `🔥 ${s.boss.nameAz} yanır: hər növbə ${eff.value} zərər, ${eff.turns} növbə.`,
      textEn: `🔥 ${s.boss.nameEn} is BURNING: ${eff.value} damage per turn for ${eff.turns} turns.`,
    });
    popup(s, 'boss', 'status', 'BURN', 'YANIR');
  } else if (eff.status === 'POISON') {
    pushLog(s, {
      actor: 'hero',
      textAz: `☠️ ${s.boss.nameAz} zəhərləndi: hər növbə ${eff.value} zərər, ${eff.turns} növbə.`,
      textEn: `☠️ ${s.boss.nameEn} is POISONED: ${eff.value} damage per turn for ${eff.turns} turns.`,
    });
    popup(s, 'boss', 'status', 'POISON', 'ZƏHƏR');
  }
}

export function basicAttack(state: CombatState, rng: Rng): CombatState {
  if (!canBasicAttack(state).ok) return state;
  const s = begin(state);
  const prof = getHeroProfile(s.hero.id);
  s.hero.defending = false;
  heroStrike(s, rng, { power: 1, nameAz: prof.attackNameAz, nameEn: prof.attackNameEn });
  finishHeroAction(s);
  return s;
}

export function castSkill(state: CombatState, skillId: string, rng: Rng): CombatState {
  if (!canUseSkill(state, skillId).ok) return state;
  const card = getAllHeroSkills(state).find((c) => c.id === skillId);
  if (!card) return state;
  const s = begin(state);
  s.hero.defending = false;
  s.cooldowns[card.id] = card.cooldown;

  if (card.kind === 'ACTIVE_ABILITY') {
    const isSelfOnly = card.range === 0 || (card.power <= 0 && ((card.healAmount ?? 0) > 0 || card.shieldValue > 0));
    if (isSelfOnly) {
      const healAmt = card.healAmount ?? 0;
      let healed = 0;
      if (healAmt > 0) {
        const before = s.hero.hp;
        s.hero.hp = Math.min(s.hero.maxHp, s.hero.hp + healAmt);
        healed = s.hero.hp - before;
      }
      const shieldVal = card.effect?.status === 'SHIELD' ? card.effect.value : card.shieldValue;
      if (shieldVal > 0) {
        addStatus(s.hero, { status: 'SHIELD', turns: card.effect?.turns ?? 2, value: shieldVal });
      }
      const summaryEn = [healed > 0 ? `+${healed} HP` : null, shieldVal > 0 ? `+${shieldVal} SHIELD` : null]
        .filter(Boolean)
        .join(', ');
      const summaryAz = [healed > 0 ? `+${healed} HP` : null, shieldVal > 0 ? `+${shieldVal} QALXAN` : null]
        .filter(Boolean)
        .join(', ');
      pushLog(s, {
        actor: 'hero',
        damage: healed > 0 ? -healed : 0,
        textAz: `${card.emoji} ${s.hero.nameAz} «${card.nameAz}» işlətdi${summaryAz ? `: ${summaryAz}` : ''}!`,
        textEn: `${card.emoji} ${s.hero.nameEn} casts «${card.nameEn}»${summaryEn ? `: ${summaryEn}` : ''}!`,
      });
      pushEvent(s, { type: 'attack', actor: 'hero', skillId: card.id, outcome: 'hit', amount: 0 });
      if (healed > 0) popup(s, 'hero', 'heal', `+${healed} HP`, `+${healed} HP`, healed);
      if (shieldVal > 0) popup(s, 'hero', 'shield', `+${shieldVal} SHIELD`, `+${shieldVal} QALXAN`, shieldVal);
    } else {
      pushLog(s, {
        actor: 'hero',
        textAz: `${card.emoji} ${s.hero.nameAz} «${card.nameAz}» bacarığını işlədir!`,
        textEn: `${card.emoji} ${s.hero.nameEn} unleashes «${card.nameEn}»!`,
      });
      const offensiveEffect = card.effect && card.effect.status !== 'SHIELD' ? card.effect : null;
      heroStrike(s, rng, {
        power: card.power,
        nameAz: card.nameAz,
        nameEn: card.nameEn,
        skillId: card.id,
        effect: offensiveEffect,
      });
      if ((card.healAmount ?? 0) > 0 && s.hero.hp > 0) {
        const before = s.hero.hp;
        s.hero.hp = Math.min(s.hero.maxHp, s.hero.hp + (card.healAmount ?? 0));
        const healed = s.hero.hp - before;
        if (healed > 0) popup(s, 'hero', 'heal', `+${healed} HP`, `+${healed} HP`, healed);
      }
      if (card.shieldValue > 0 && s.hero.hp > 0) {
        addStatus(s.hero, { status: 'SHIELD', turns: 2, value: card.shieldValue });
        popup(s, 'hero', 'shield', `+${card.shieldValue} SHIELD`, `+${card.shieldValue} QALXAN`, card.shieldValue);
      }
    }
  } else if (card.kind === 'REACTION_SKILL') {
    if (card.effect) addStatus(s.hero, card.effect);
    s.hero.reaction = { skillId: card.id, counterMult: card.counterMult };
    pushLog(s, {
      actor: 'hero',
      textAz: `${card.emoji} «${card.nameAz}»: ${card.shieldValue} QALXAN və əks-zərbə hazırdır.`,
      textEn: `${card.emoji} «${card.nameEn}»: ${card.shieldValue} SHIELD and a counter-strike are ready.`,
    });
    pushEvent(s, { type: 'attack', actor: 'hero', skillId: card.id, outcome: 'hit', amount: 0 });
    popup(s, 'hero', 'shield', 'SHIELD', 'QALXAN', card.shieldValue);
  }
  finishHeroAction(s);
  return s;
}

export function heroDefend(state: CombatState): CombatState {
  if (!canAct(state).ok) return state;
  const s = begin(state);
  s.hero.defending = true;
  pushLog(s, {
    actor: 'hero',
    textAz: `🛡️ ${s.hero.nameAz} müdafiə mövqeyi tutdu (ZR +${DEFEND_AC_BONUS}).`,
    textEn: `🛡️ ${s.hero.nameEn} braces for impact (AC +${DEFEND_AC_BONUS}).`,
  });
  popup(s, 'hero', 'shield', `AC +${DEFEND_AC_BONUS}`, `ZR +${DEFEND_AC_BONUS}`);
  finishHeroAction(s);
  return s;
}

/** Inventory action — completely separate from skill cards. */
export function drinkCrimsonElixir(state: CombatState): CombatState {
  if (!canDrinkElixir(state).ok) return state;
  const s = begin(state);
  const item = s.inventory.find((i) => i.id === ELIXIR_ID);
  if (!item) return state;
  item.quantity -= 1;
  const before = s.hero.hp;
  s.hero.hp = Math.min(s.hero.maxHp, s.hero.hp + item.healAmount);
  const healed = s.hero.hp - before;
  s.hero.defending = false;
  pushLog(s, {
    actor: 'hero', damage: -healed,
    textAz: `🧪 ${s.hero.nameAz} Qırmızı İksir içdi: +${healed} HP (qalan: ${item.quantity}).`,
    textEn: `🧪 ${s.hero.nameEn} drinks a Crimson Elixir: +${healed} HP (left: ${item.quantity}).`,
  });
  popup(s, 'hero', 'heal', `+${healed} HP`, `+${healed} HP`, healed);
  finishHeroAction(s);
  return s;
}

/* ───────────────────────────── Boss AI ───────────────────────────── */

function tickDots(s: CombatState, side: Side): void {
  const f = fighterOf(s, side);
  for (const st of f.statuses) {
    if (st.kind !== 'BURN' && st.kind !== 'POISON') continue;
    const dmg = Math.min(f.hp, st.value);
    f.hp -= dmg;
    st.turns -= 1;
    const burn = st.kind === 'BURN';
    pushLog(s, {
      actor: 'system', damage: dmg,
      textAz: `${burn ? '🔥' : '☠️'} ${f.nameAz} ${burn ? 'yanmadan' : 'zəhərdən'} ${dmg} zərər aldı.`,
      textEn: `${burn ? '🔥' : '☠️'} ${f.nameEn} takes ${dmg} ${burn ? 'burn' : 'poison'} damage.`,
    });
    popup(s, side, 'damage', `-${dmg} ${burn ? '🔥' : '☠️'}`, `-${dmg} ${burn ? '🔥' : '☠️'}`, dmg);
  }
  f.statuses = f.statuses.filter((st) => st.turns > 0);
}

function stepToward(s: CombatState, from: GridPos, target: GridPos): GridPos {
  const score = (p: GridPos): number => chebyshev(p, target) * 1000 + Math.round(euclid(p, target) * 10);
  let best = from;
  let bestScore = score(from);
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      if (dx === 0 && dz === 0) continue;
      const p: GridPos = [from[0] + dx, from[1] + dz];
      if (!inBounds(s, p) || samePos(p, target)) continue;
      const sc = score(p);
      if (sc < bestScore) {
        best = p;
        bestScore = sc;
      }
    }
  }
  return best;
}

function bossStrike(s: CombatState, rng: Rng, heavy: boolean): void {
  const prof = getBossProfile(s.boss.id);
  const passive = getHeroProfile(s.hero.id).passive;
  const atkNameAz = heavy ? prof.heavyNameAz : prof.attackNameAz;
  const atkNameEn = heavy ? prof.heavyNameEn : prof.attackNameEn;
  const roll = rollD20(rng);
  const ac = s.hero.ac + (s.hero.defending ? DEFEND_AC_BONUS : 0);
  const outcome = resolveAttackRoll(roll, s.boss.attackBonus, ac);
  const base = s.boss.atk * (heavy ? HEAVY_MULTIPLIER : 1);
  let raw = computeDamage(base, outcome);
  if (raw > 0 && passive.damageReduction > 0) raw = Math.max(1, raw - passive.damageReduction);
  const { dealt, absorbed } = applyAttackDamage(s.hero, raw);
  s.lastRoll = { side: 'boss', roll, outcome };
  pushEvent(s, { type: 'attack', actor: 'boss', target: 'hero', outcome, heavy, clip: prof.clip });

  if (outcome === 'fumble') {
    const line = fumbleLine(s);
    pushLog(s, {
      actor: 'boss', d20Roll: roll, isFail: true, damage: 0,
      textAz: `🎲 d20: 1 — ${s.boss.nameAz} ${line.az}`,
      textEn: `🎲 d20: 1 — ${s.boss.nameEn} ${line.en}`,
    });
    popup(s, 'boss', 'fumble', 'FUMBLE!', 'SƏHV!', 0);
  } else if (outcome === 'miss') {
    pushLog(s, {
      actor: 'boss', d20Roll: roll, isFail: true, damage: 0,
      textAz: `🎲 d20: ${roll} (+${s.boss.attackBonus}) < ZR ${ac} — ${atkNameAz} boşa getdi.`,
      textEn: `🎲 d20: ${roll} (+${s.boss.attackBonus}) vs AC ${ac} — ${atkNameEn} misses.`,
    });
    popup(s, 'hero', 'miss', 'MISS', 'ƏSMƏDİ', 0);
  } else {
    const crit = outcome === 'crit';
    const soak = absorbed > 0 ? ` (${absorbed} qalxan)` : '';
    const soakEn = absorbed > 0 ? ` (${absorbed} shielded)` : '';
    pushLog(s, {
      actor: 'boss', d20Roll: roll, isCrit: crit, damage: dealt,
      textAz: `${crit ? '⭐ KRİTİK! ' : ''}🎲 d20: ${roll} — ${s.boss.nameAz} «${atkNameAz}» ilə ${dealt} zərər vurdu${soak}.`,
      textEn: `${crit ? '⭐ CRITICAL! ' : ''}🎲 d20: ${roll} — ${s.boss.nameEn} hits with «${atkNameEn}» for ${dealt} damage${soakEn}.`,
    });
    if (dealt > 0) {
      popup(s, 'hero', crit ? 'crit' : 'damage', crit ? `-${dealt} CRIT!` : `-${dealt}`, crit ? `-${dealt} KRİT!` : `-${dealt}`, dealt);
    } else if (absorbed > 0) {
      popup(s, 'hero', 'shield', `ABSORBED ${absorbed}`, `UDULDU ${absorbed}`, 0);
    }
    if (heavy && prof.heavyOnHit && s.hero.hp > 0) {
      addStatus(s.hero, prof.heavyOnHit);
      const poison = prof.heavyOnHit.status === 'POISON';
      pushLog(s, {
        actor: 'boss',
        textAz: `${poison ? '☠️ ZƏHƏRLƏNDİN' : '🔥 YANIRSAN'}: hər növbə ${prof.heavyOnHit.value} zərər.`,
        textEn: `${poison ? '☠️ You are POISONED' : '🔥 You are BURNING'}: ${prof.heavyOnHit.value} damage per turn.`,
      });
      popup(s, 'hero', 'status', poison ? 'POISON' : 'BURN', poison ? 'ZƏHƏR' : 'YANIR');
    }
  }

  // Reaction skill (Parry & Riposte, Mirror Ward, Scale Mantle) — fires on any boss attack.
  const arm = s.hero.reaction;
  if (arm && s.hero.hp > 0) {
    s.hero.reaction = null;
    const counter = Math.max(1, Math.round(s.hero.atk * arm.counterMult));
    const res = applyAttackDamage(s.boss, counter);
    const card = getAllHeroSkills(s).find((c) => c.id === arm.skillId);
    pushEvent(s, { type: 'attack', actor: 'hero', target: 'boss', outcome: 'hit', skillId: arm.skillId });
    pushLog(s, {
      actor: 'hero', damage: res.dealt,
      textAz: `↩️ «${card?.nameAz ?? 'Reaksiya'}» işə düşdü: əks-zərbə ${res.dealt} zərər!`,
      textEn: `↩️ «${card?.nameEn ?? 'Reaction'}» triggers: counter-strike for ${res.dealt} damage!`,
    });
    popup(s, 'boss', 'damage', `-${res.dealt} ↩`, `-${res.dealt} ↩`, res.dealt);
  }

  if (s.boss.hp <= 0) declareVictory(s);
  else if (s.hero.hp <= 0) declareDefeat(s);
}

function endBossTurn(s: CombatState): void {
  // Hero DOTs + status expiry.
  tickDots(s, 'hero');
  for (const f of [s.hero, s.boss]) {
    for (const st of f.statuses) if (st.kind === 'SHIELD') st.turns -= 1;
    f.statuses = f.statuses.filter((st) => st.turns > 0);
  }
  if (s.hero.hp <= 0) {
    declareDefeat(s);
    return;
  }
  if (s.phase !== 'boss') return;
  // Begin next hero turn.
  s.turn += 1;
  s.phase = 'hero';
  s.heroMovesLeft = getHeroProfile(s.hero.id).moveRange;
  s.hero.defending = false;
  s.turnDirty = false;
  for (const id of Object.keys(s.cooldowns)) s.cooldowns[id] = Math.max(0, s.cooldowns[id] - 1);
  pushLog(s, { actor: 'system', textAz: `— Növbə ${s.turn}: sənin hərəkətin —`, textEn: `— Turn ${s.turn}: your move —` });
  pushCheckpoint(s);
}

/** Runs the entire Boss AI turn: DOTs → STUN check → move closer → telegraph / strike. */
export function executeBossTurn(state: CombatState, rng: Rng): CombatState {
  if (state.phase !== 'boss') return state;
  const s = begin(state);
  const prof = getBossProfile(s.boss.id);

  tickDots(s, 'boss');
  if (s.boss.hp <= 0) {
    declareVictory(s);
    return s;
  }

  const stun = findStatus(s.boss, 'STUN');
  if (stun) {
    removeStatus(s.boss, 'STUN');
    s.telegraph = null;
    pushLog(s, {
      actor: 'boss',
      textAz: `💫 ${s.boss.nameAz} SƏRSƏMDİR və növbəsini itirir!`,
      textEn: `💫 ${s.boss.nameEn} is STUNNED and skips its turn!`,
    });
    popup(s, 'boss', 'status', 'STUNNED', 'SƏRSƏM!');
    endBossTurn(s);
    return s;
  }

  s.bossTurns += 1;
  const heavyReady = s.telegraph !== null;
  const reach = heavyReady ? prof.heavyReach : prof.reach;

  if (chebyshev(s.boss.pos, s.hero.pos) > reach) {
    const from = s.boss.pos;
    let pos = from;
    for (let i = 0; i < prof.moveRange && chebyshev(pos, s.hero.pos) > reach; i++) {
      pos = stepToward(s, pos, s.hero.pos);
    }
    if (!samePos(pos, from)) {
      s.boss.pos = pos;
      pushEvent(s, { type: 'move', actor: 'boss', to: [pos[0], pos[1]] });
      pushLog(s, {
        actor: 'boss',
        textAz: `${s.boss.nameAz} yaxınlaşır → (${pos[0] + 1}, ${pos[1] + 1}).`,
        textEn: `${s.boss.nameEn} advances → (${pos[0] + 1}, ${pos[1] + 1}).`,
      });
    }
  }

  const inReach = chebyshev(s.boss.pos, s.hero.pos) <= reach;
  if (heavyReady) {
    const tele = s.telegraph;
    s.telegraph = null;
    if (inReach) {
      pushLog(s, {
        actor: 'boss',
        textAz: `💥 ${s.boss.nameAz} «${tele?.nameAz ?? prof.heavyNameAz}» hücumunu buraxır!`,
        textEn: `💥 ${s.boss.nameEn} unleashes «${tele?.nameEn ?? prof.heavyNameEn}»!`,
      });
      bossStrike(s, rng, true);
    } else {
      pushLog(s, {
        actor: 'boss',
        textAz: `${s.boss.nameAz} hücumu çatdıra bilmədi — uzaqdasan!`,
        textEn: `${s.boss.nameEn}'s heavy attack falls short — you are out of reach!`,
      });
    }
  } else if (inReach) {
    if (s.bossTurns % 3 === 0) {
      s.telegraph = { nameAz: prof.heavyNameAz, nameEn: prof.heavyNameEn };
      pushEvent(s, { type: 'telegraph', actor: 'boss', target: 'hero', heavy: true });
      pushLog(s, {
        actor: 'boss',
        textAz: `⚠️ ${s.boss.nameAz} «${prof.heavyNameAz}» üçün güc toplayır! SƏRSƏM et və ya müdafiə ol!`,
        textEn: `⚠️ ${s.boss.nameEn} winds up «${prof.heavyNameEn}»! STUN it or brace!`,
      });
      popup(s, 'boss', 'status', '⚠ WIND-UP', '⚠ GÜC TOPLAYIR');
    } else {
      bossStrike(s, rng, false);
    }
  }

  if (s.phase === 'boss') endBossTurn(s);
  return s;
}

/* ───────────────────────────── Free DM Skirmish tools ───────────────────────────── */

function dmLog(s: CombatState, az: string, en: string): void {
  pushLog(s, { actor: 'dm', textAz: `🎭 DM: ${az}`, textEn: `🎭 DM: ${en}` });
}

export function dmHealHero(state: CombatState, amount: number = DM_HEAL_AMOUNT): CombatState {
  if (!isDmMode(state) || state.phase === 'boss' || state.phase === 'victory') return state;
  const s = begin(state);
  const before = s.hero.hp;
  s.hero.hp = Math.min(s.hero.maxHp, s.hero.hp + amount);
  const healed = s.hero.hp - before;
  s.turnDirty = true;
  if (s.phase === 'defeat' && s.hero.hp > 0) s.phase = 'hero';
  dmLog(s, `Qəhrəmana +${healed} HP.`, `Hero +${healed} HP.`);
  popup(s, 'hero', 'heal', `+${healed} HP`, `+${healed} HP`, healed);
  return s;
}

export function dmDamageBoss(state: CombatState, amount: number = DM_BOSS_DAMAGE): CombatState {
  if (!isDmMode(state) || state.phase === 'boss' || state.phase === 'victory' || state.phase === 'defeat') return state;
  const s = begin(state);
  const dealt = Math.min(s.boss.hp, amount);
  s.boss.hp -= dealt;
  s.turnDirty = true;
  dmLog(s, `Boss -${dealt} HP.`, `Boss -${dealt} HP.`);
  popup(s, 'boss', 'damage', `-${dealt} DM`, `-${dealt} DM`, dealt);
  if (s.boss.hp <= 0) declareVictory(s);
  return s;
}

export function dmForceBossAttack(state: CombatState, rng: Rng): CombatState {
  if (!isDmMode(state) || state.phase !== 'hero') return state;
  const s = begin(state);
  s.turnDirty = true;
  dmLog(s, 'Boss hücuma məcbur edildi!', 'Boss is forced to attack!');
  bossStrike(s, rng, false);
  return s;
}

export function dmInstantVictory(state: CombatState): CombatState {
  if (!isDmMode(state) || state.phase === 'victory' || state.phase === 'boss') return state;
  const s = begin(state);
  s.boss.hp = 0;
  s.turnDirty = true;
  s.phase = 'hero';
  dmLog(s, 'Ani qələbə — xəzinə sandığı!', 'Instant victory — treasure chest!');
  declareVictory(s);
  return s;
}

/** Restores the start of the current turn, or the previous turn when nothing happened yet. */
export function rewindTurn(state: CombatState): CombatState {
  if (!canRewind(state)) return state;
  const stack = state.checkpoints;
  let idx = stack.length - 1;
  if (!state.turnDirty) idx -= 1;
  if (idx < 0) return state;
  const snap = structuredClone(stack[idx]);
  const restored: CombatState = {
    ...snap,
    checkpoints: structuredClone(stack.slice(0, idx + 1)),
    events: [],
    nextId: state.nextId,
  };
  pushLog(restored, {
    actor: 'dm',
    textAz: `⏪ DM: növbə ${restored.turn} əvvəlinə geri qaytarıldı.`,
    textEn: `⏪ DM: rewound to the start of turn ${restored.turn}.`,
  });
  pushEvent(restored, { type: 'rewind', actor: 'hero' });
  return restored;
}
