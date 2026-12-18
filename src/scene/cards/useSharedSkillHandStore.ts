import { create } from 'zustand';
import type { PlayableCardItem } from '../../engine/types';
import type {
  CardElement,
  CardRarity,
  EnchantedSkillCardData,
  SkillTriggerType,
} from './cardTypes';
import type { SkillCastRequest, SkillFilter } from '../../components/useSkillHandController';

function mapRarity(raw: string): CardRarity {
  const r = raw.toLowerCase();
  if (r.includes('mythic')) return 'mythic';
  if (r.includes('legend')) return 'legendary';
  if (r.includes('epic')) return 'epic';
  if (r.includes('rare')) return 'rare';
  if (r.includes('uncommon')) return 'uncommon';
  return 'common';
}

function mapSkillKind(raw: PlayableCardItem['type']): SkillTriggerType {
  if (raw === 'PASSIVE_TRAIT') return 'passive';
  if (raw === 'REACTION_SKILL') return 'reaction';
  return 'active';
}

function inferElement(card: PlayableCardItem): CardElement {
  const text = `${card.title.en} ${card.title.az} ${card.traits.en.join(' ')}`.toLowerCase();
  if (/fire|flame|alov|burn|pyro|inferno/.test(text)) return 'fire';
  if (/frost|ice|buz|cold|snow/.test(text)) return 'frost';
  if (/shadow|kölgə|dark|stealth|night|assassin|gecə/.test(text)) return 'shadow';
  if (/nature|forest|poison|meşə|zəhər|heal|leaf/.test(text)) return 'nature';
  if (/holy|light|sun|işıq|divine|sacred|müqəddəs/.test(text)) return 'holy';
  if (/steel|sword|shield|strike|qılınc|zireh|qalxan|blade|axe/.test(text)) return 'steel';
  return 'arcane';
}

export function mapPlayableToEnchantedCard(card: PlayableCardItem, lang: 'az' | 'en'): EnchantedSkillCardData {
  const mods = card.modifiers ?? [];
  const diceMod = mods[0];
  const modVal = diceMod?.flatBonus ?? diceMod?.percentBonus ?? 0;
  const diceFormula = diceMod
    ? `1d20 ${modVal >= 0 ? '+' : ''}${modVal} ${diceMod.statCode}`
    : card.type === 'PASSIVE_TRAIT'
      ? undefined
      : '1d20';
  return {
    id: card.id,
    rarity: mapRarity(card.rarity),
    skillKind: mapSkillKind(card.type),
    element: inferElement(card),
    title: card.title,
    levelLabel: card.levelLabel,
    description: {
      az: card.flowingLore.az.join(' ') || card.traits.az.join(' · ') || card.title.az,
      en: card.flowingLore.en.join(' ') || card.traits.en.join(' · ') || card.title.en,
    },
    diceFormula,
    costLabel: card.type === 'PASSIVE_TRAIT' ? (lang === 'az' ? 'Passiv' : 'Passive') : '1 Action',
    cooldownTurns: card.type === 'PASSIVE_TRAIT' ? 0 : 0,
    currentCooldown: 0,
    traits: card.traits[lang] ?? card.traits.en ?? [],
    artUrl: card.artUrl,
    bound: card.isBound,
  };
}

interface SharedSkillHandUiState {
  filter: SkillFilter;
  query: string;
  pinned: boolean;
  lowered: boolean;
  casting: boolean;
  castRequest: SkillCastRequest | null;
  nonceCounter: number;

  setFilter: (f: SkillFilter) => void;
  setQuery: (q: string) => void;
  setPinned: (p: boolean) => void;
  setLowered: (l: boolean) => void;
  requestCast: (cardId: string) => boolean;
  handleCastComplete: () => void;
}

export const useSharedSkillHandStore = create<SharedSkillHandUiState>((set, get) => ({
  filter: 'all',
  query: '',
  pinned: false,
  lowered: false,
  casting: false,
  castRequest: null,
  nonceCounter: 0,

  setFilter: (filter) => set({ filter }),
  setQuery: (query) => set({ query }),
  setPinned: (pinned) => set({ pinned }),
  setLowered: (lowered) => set({ lowered }),
  requestCast: (cardId) => {
    const s = get();
    if (s.casting) return false;
    const nextNonce = s.nonceCounter + 1;
    set({
      casting: true,
      nonceCounter: nextNonce,
      castRequest: { cardId, nonce: nextNonce },
    });
    window.setTimeout(() => {
      if (get().nonceCounter === nextNonce) {
        set({ casting: false });
      }
    }, 2800);
    return true;
  },
  handleCastComplete: () => set({ casting: false }),
}));
