import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ELEMENT_STYLES,
  RARITY_STYLES,
  isOnCooldown,
  parseTrait,
  type CardLanguage,
  type EnchantedSkillCardData,
} from '../scene/cards/cardTypes';

export type SkillFilter = 'all' | 'active' | 'passive' | 'reaction';

export interface SkillCastRequest {
  cardId: string;
  nonce: number;
}

export const MAX_VISIBLE_SKILL_CARDS = 20;

export interface SkillHandController {
  cards: EnchantedSkillCardData[];
  visibleCards: EnchantedSkillCardData[];
  language: CardLanguage;
  setLanguage: (lang: CardLanguage) => void;
  filter: SkillFilter;
  setFilter: (f: SkillFilter) => void;
  query: string;
  setQuery: (q: string) => void;
  activeId: string | null;
  inspectedId: string | null;
  pinned: boolean;
  setPinned: (p: boolean) => void;
  lowered: boolean;
  setLowered: (l: boolean) => void;
  casting: boolean;
  castRequest: SkillCastRequest | null;
  /** Fan focus ±1 (wraps). */
  step: (dir: 1 | -1) => void;
  setActive: (id: string) => void;
  /** Raise a card into the Hero Inspect pose. */
  inspect: (id: string) => void;
  /** Click-away: closes the inspector unless pinned. */
  dismissInspect: () => void;
  /** Force-close the inspector. */
  closeInspect: () => void;
  toggleLowered: () => void;
  /** Space / Enter: raise the active card, or cast it when already raised. */
  activate: () => void;
  /** Returns true if a cast was started. */
  requestCast: (card: EnchantedSkillCardData) => boolean;
  /** Wire to `onCastComplete` of the 3D fan. */
  handleCastComplete: () => void;
  canCast: (card: EnchantedSkillCardData) => boolean;
}

function matchesQuery(card: EnchantedSkillCardData, q: string): boolean {
  if (!q) return true;
  const haystack = [
    card.title.az,
    card.title.en,
    card.description.az,
    card.description.en,
    card.diceFormula ?? '',
    ELEMENT_STYLES[card.element].label.az,
    ELEMENT_STYLES[card.element].label.en,
    RARITY_STYLES[card.rarity].label.az,
    RARITY_STYLES[card.rarity].label.en,
    ...card.traits.map((t) => parseTrait(t).label),
  ]
    .join(' ')
    .toLocaleLowerCase();
  return haystack.includes(q);
}

export function useSkillHandController(
  cards: EnchantedSkillCardData[],
  initialLanguage: CardLanguage = 'az',
): SkillHandController {
  const [language, setLanguage] = useState<CardLanguage>(initialLanguage);
  const [filter, setFilter] = useState<SkillFilter>('all');
  const [query, setQuery] = useState('');
  const [rawActive, setRawActive] = useState<string | null>(null);
  const [rawInspected, setRawInspected] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [lowered, setLowered] = useState(false);
  const [casting, setCasting] = useState(false);
  const [castRequest, setCastRequest] = useState<SkillCastRequest | null>(null);
  const nonce = useRef(0);

  const visibleCards = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return cards
      .filter((c) => (filter === 'all' ? true : c.skillKind === filter) && matchesQuery(c, q))
      .slice(0, MAX_VISIBLE_SKILL_CARDS);
  }, [cards, filter, query]);

  const activeId =
    rawActive !== null && visibleCards.some((c) => c.id === rawActive)
      ? rawActive
      : (visibleCards[0]?.id ?? null);
  const inspectedId =
    rawInspected !== null && visibleCards.some((c) => c.id === rawInspected) ? rawInspected : null;

  const stateRef = useRef({ visibleCards, activeId, inspectedId, casting, pinned });
  stateRef.current = { visibleCards, activeId, inspectedId, casting, pinned };

  const canCast = useCallback(
    (card: EnchantedSkillCardData): boolean =>
      card.skillKind !== 'passive' && !isOnCooldown(card) && !stateRef.current.casting,
    [],
  );

  const step = useCallback((dir: 1 | -1) => {
    const { visibleCards: list, activeId: cur, inspectedId: insp } = stateRef.current;
    if (list.length === 0) return;
    const idx = Math.max(0, list.findIndex((c) => c.id === cur));
    const next = list[(idx + dir + list.length) % list.length];
    setRawActive(next.id);
    if (insp !== null) setRawInspected(next.id);
  }, []);

  const setActive = useCallback((id: string) => {
    setRawActive(id);
    if (stateRef.current.inspectedId !== null) setRawInspected(id);
  }, []);

  const inspect = useCallback((id: string) => {
    setRawActive(id);
    setRawInspected(id);
    setLowered(false);
  }, []);

  const closeInspect = useCallback(() => setRawInspected(null), []);
  const dismissInspect = useCallback(() => {
    if (!stateRef.current.pinned) setRawInspected(null);
  }, []);

  const toggleLowered = useCallback(() => {
    setLowered((prev) => {
      if (!prev) setRawInspected(null);
      return !prev;
    });
  }, []);

  const requestCast = useCallback((card: EnchantedSkillCardData): boolean => {
    if (card.skillKind === 'passive' || isOnCooldown(card) || stateRef.current.casting) return false;
    nonce.current += 1;
    setCastRequest({ cardId: card.id, nonce: nonce.current });
    setCasting(true);
    setRawInspected(null);
    // safety net: never leave the hand locked if the card unmounts mid-animation
    const myNonce = nonce.current;
    window.setTimeout(() => {
      if (nonce.current === myNonce) setCasting(false);
    }, 2800);
    return true;
  }, []);

  const handleCastComplete = useCallback(() => setCasting(false), []);

  const activate = useCallback(() => {
    const { visibleCards: list, activeId: cur, inspectedId: insp } = stateRef.current;
    if (stateRef.current.casting) return;
    const target = list.find((c) => c.id === (insp ?? cur));
    if (!target) return;
    if (insp === null) {
      setRawActive(target.id);
      setRawInspected(target.id);
      setLowered(false);
    } else {
      requestCast(target);
    }
  }, [requestCast]);

  return {
    cards,
    visibleCards,
    language,
    setLanguage,
    filter,
    setFilter,
    query,
    setQuery,
    activeId,
    inspectedId,
    pinned,
    setPinned,
    lowered,
    setLowered,
    casting,
    castRequest,
    step,
    setActive,
    inspect,
    dismissInspect,
    closeInspect,
    toggleLowered,
    activate,
    requestCast,
    handleCastComplete,
    canCast,
  };
}
