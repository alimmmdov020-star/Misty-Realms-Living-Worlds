/**
 * Shared data contract + palette for the Enchanted Skill Card system.
 * Drop-in compatible with `useGameEngineStore`.
 */

export type CardRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type SkillTriggerType = 'active' | 'passive' | 'reaction';
export type CardElement = 'arcane' | 'fire' | 'frost' | 'shadow' | 'nature' | 'steel' | 'holy';
export type CardLanguage = 'az' | 'en';

export interface EnchantedSkillCardData {
  id: string;
  rarity: CardRarity;
  skillKind: SkillTriggerType;
  element: 'arcane' | 'fire' | 'frost' | 'shadow' | 'nature' | 'steel' | 'holy';
  title: { az: string; en: string };
  levelLabel: { az: string; en: string };
  description: { az: string; en: string };
  diceFormula?: string; // e.g. "2d6 + 4" or "1d20 + 5"
  costLabel?: string; // e.g. "2 Mana" or "1 Action"
  cooldownTurns?: number;
  currentCooldown?: number;
  traits: string[];
  artUrl?: string;
  bound?: boolean;
}

/** Physical card dimensions in metres. */
export const CARD_WIDTH = 0.146;
export const CARD_HEIGHT = 0.21;
export const CARD_THICKNESS = 0.005;

export type BurstTint = 'gold' | 'violet' | 'crimson' | 'cyan' | 'emerald';

export interface RarityStyle {
  index: number;
  label: { az: string; en: string };
  /** main border / ribbon colour */
  primary: string;
  /** highlight colour */
  secondary: string;
  /** deep background tone */
  dark: string;
  /** aura / rune glow colour */
  glow: string;
  /** gilded bezel metal colour */
  metal: string;
  /** base aura intensity */
  aura: number;
}

export const RARITY_ORDER: readonly CardRarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
];

export const RARITY_STYLES: Record<CardRarity, RarityStyle> = {
  common: {
    index: 0,
    label: { az: 'Adi', en: 'Common' },
    primary: '#9aa3ad',
    secondary: '#e3e8ee',
    dark: '#15181d',
    glow: '#b8c4d0',
    metal: '#8d939c',
    aura: 0.1,
  },
  uncommon: {
    index: 1,
    label: { az: 'Qeyri-adi', en: 'Uncommon' },
    primary: '#3fa56a',
    secondary: '#b2f5cb',
    dark: '#0b1f15',
    glow: '#5ff0a0',
    metal: '#7aa78a',
    aura: 0.2,
  },
  rare: {
    index: 2,
    label: { az: 'Nadir', en: 'Rare' },
    primary: '#3d7fe0',
    secondary: '#b4d6ff',
    dark: '#0a1830',
    glow: '#5aa8ff',
    metal: '#7f9fd0',
    aura: 0.3,
  },
  epic: {
    index: 3,
    label: { az: 'Epik', en: 'Epic' },
    primary: '#9b4de0',
    secondary: '#e6c4ff',
    dark: '#1c0e31',
    glow: '#c070ff',
    metal: '#a581cc',
    aura: 0.42,
  },
  legendary: {
    index: 4,
    label: { az: 'Əfsanəvi', en: 'Legendary' },
    primary: '#e8a020',
    secondary: '#ffe6a3',
    dark: '#2b1904',
    glow: '#ffbf3a',
    metal: '#d9a441',
    aura: 0.62,
  },
  mythic: {
    index: 5,
    label: { az: 'Mifik', en: 'Mythic' },
    primary: '#e0245e',
    secondary: '#ffb0cc',
    dark: '#2b0614',
    glow: '#ff4f8a',
    metal: '#d9708f',
    aura: 0.85,
  },
};

export interface ElementStyle {
  label: { az: string; en: string };
  /** vivid tone */
  color: string;
  /** deep tone */
  deep: string;
  /** pale highlight */
  light: string;
  burst: BurstTint;
}

export const ELEMENT_STYLES: Record<CardElement, ElementStyle> = {
  arcane: {
    label: { az: 'Sehr', en: 'Arcane' },
    color: '#a06bff',
    deep: '#24104f',
    light: '#e3d2ff',
    burst: 'violet',
  },
  fire: {
    label: { az: 'Od', en: 'Fire' },
    color: '#ff6a2a',
    deep: '#4f1204',
    light: '#ffd6a8',
    burst: 'crimson',
  },
  frost: {
    label: { az: 'Şaxta', en: 'Frost' },
    color: '#58c8ff',
    deep: '#0a2a48',
    light: '#e0f7ff',
    burst: 'cyan',
  },
  shadow: {
    label: { az: 'Kölgə', en: 'Shadow' },
    color: '#7a63b8',
    deep: '#120d22',
    light: '#cfc6ee',
    burst: 'violet',
  },
  nature: {
    label: { az: 'Təbiət', en: 'Nature' },
    color: '#5fd06a',
    deep: '#0b2f15',
    light: '#d8ffd2',
    burst: 'emerald',
  },
  steel: {
    label: { az: 'Polad', en: 'Steel' },
    color: '#b8c4d4',
    deep: '#232a34',
    light: '#f2f6fb',
    burst: 'gold',
  },
  holy: {
    label: { az: 'Müqəddəs', en: 'Holy' },
    color: '#ffd86a',
    deep: '#52400e',
    light: '#fff7d6',
    burst: 'gold',
  },
};

export const BURST_COLORS: Record<BurstTint, { main: string; accent: string }> = {
  gold: { main: '#ffcf4a', accent: '#fff3b8' },
  violet: { main: '#a35bff', accent: '#e5ccff' },
  crimson: { main: '#ff2f48', accent: '#ffb870' },
  cyan: { main: '#38d6ff', accent: '#ccf7ff' },
  emerald: { main: '#3fe07a', accent: '#cbffd9' },
};

export const KIND_LABELS: Record<SkillTriggerType, { az: string; en: string }> = {
  active: { az: 'AKTİV', en: 'ACTIVE' },
  passive: { az: 'PASSİV', en: 'PASSIVE' },
  reaction: { az: 'REAKSİYA', en: 'REACTION' },
};

/* ------------------------------------------------------------------ */
/* Trait helpers: custom traits are tagged with a DM / Player prefix.  */
/* ------------------------------------------------------------------ */

export const DM_TRAIT_PREFIX = 'DM·';
export const PLAYER_TRAIT_PREFIX = 'PL·';

export type TraitSource = 'base' | 'dm' | 'player';

export interface ParsedTrait {
  label: string;
  source: TraitSource;
}

export function parseTrait(raw: string): ParsedTrait {
  if (raw.startsWith(DM_TRAIT_PREFIX)) return { label: raw.slice(DM_TRAIT_PREFIX.length), source: 'dm' };
  if (raw.startsWith(PLAYER_TRAIT_PREFIX)) {
    return { label: raw.slice(PLAYER_TRAIT_PREFIX.length), source: 'player' };
  }
  return { label: raw, source: 'base' };
}

export function formatCustomTrait(label: string, source: 'dm' | 'player'): string {
  return `${source === 'dm' ? DM_TRAIT_PREFIX : PLAYER_TRAIT_PREFIX}${label.trim()}`;
}

export function isOnCooldown(card: EnchantedSkillCardData): boolean {
  return (card.currentCooldown ?? 0) > 0;
}
