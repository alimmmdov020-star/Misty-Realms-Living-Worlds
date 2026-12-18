import { useCallback, useMemo } from 'react';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';
import { isWorldLayerVisible, useTabletopMapStore } from '../store/useTabletopMapStore';
import { filterPureSkillCards, resolveHeldCardId } from '../engine/cardHandLogic';
import { EnchantedSkillHandHud } from './EnchantedSkillHandHud';
import { MAX_VISIBLE_SKILL_CARDS, type SkillHandController } from './useSkillHandController';
import { mapPlayableToEnchantedCard, useSharedSkillHandStore } from '../scene/cards/useSharedSkillHandStore';
import { isOnCooldown, type EnchantedSkillCardData } from '../scene/cards/cardTypes';

/**
 * In-Game Enchanted Skill Card Hand HUD synced 1:1 with `FirstPersonHeldCards3D` & `useGameEngineStore`.
 * Cleanly docked at bottom-left (`bottom: 74px`) so it never collides with the Table One bottom bar,
 * tabletop map, or rolling dice zone.
 */
export function InGameEnchantedCardHand() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);

  const mechanics = useGameEngineStore((s) => s.mechanics);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const characters = useGameEngineStore((s) => s.characters);
  const activeCharacterId = useGameEngineStore((s) => s.activeCharacterId);
  const heldCardId = useGameEngineStore((s) => s.heldCardId);
  const isCardHandRaised = useGameEngineStore((s) => s.isCardHandRaised);
  const selectHeldCard = useGameEngineStore((s) => s.selectHeldCard);
  const setCardHandRaised = useGameEngineStore((s) => s.setCardHandRaised);
  const addTraitToPlayableCard = useGameEngineStore((s) => s.addTraitToPlayableCard);

  const worldVisible = useTabletopMapStore(isWorldLayerVisible);

  const filter = useSharedSkillHandStore((s) => s.filter);
  const query = useSharedSkillHandStore((s) => s.query);
  const pinned = useSharedSkillHandStore((s) => s.pinned);
  const lowered = useSharedSkillHandStore((s) => s.lowered);
  const casting = useSharedSkillHandStore((s) => s.casting);
  const castRequest = useSharedSkillHandStore((s) => s.castRequest);
  const setFilter = useSharedSkillHandStore((s) => s.setFilter);
  const setQuery = useSharedSkillHandStore((s) => s.setQuery);
  const setPinned = useSharedSkillHandStore((s) => s.setPinned);
  const setLowered = useSharedSkillHandStore((s) => s.setLowered);
  const requestCastStore = useSharedSkillHandStore((s) => s.requestCast);
  const handleCastComplete = useSharedSkillHandStore((s) => s.handleCastComplete);

  const activeChar = characters.find((c) => c.id === activeCharacterId) ?? characters[0];

  const allCards = useMemo(() => {
    if (!activeChar) return [];
    return filterPureSkillCards(activeChar.skillCards).map((c) => mapPlayableToEnchantedCard(c, language));
  }, [activeChar, language]);

  const visibleCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCards
      .filter((c) => {
        if (filter !== 'all' && c.skillKind !== filter) return false;
        if (!q) return true;
        return `${c.title.az} ${c.title.en} ${c.description.az} ${c.description.en}`.toLowerCase().includes(q);
      })
      .slice(0, MAX_VISIBLE_SKILL_CARDS);
  }, [allCards, filter, query]);

  const activeId = useMemo(() => {
    if (visibleCards.length === 0) return null;
    if (heldCardId && visibleCards.some((c) => c.id === heldCardId)) return heldCardId;
    const pureResolved = activeChar ? resolveHeldCardId(filterPureSkillCards(activeChar.skillCards), heldCardId) : null;
    if (pureResolved && visibleCards.some((c) => c.id === pureResolved)) return pureResolved;
    return visibleCards[0].id;
  }, [visibleCards, heldCardId, activeChar]);

  const inspectedId = isCardHandRaised && activeId ? activeId : null;

  const canCast = useCallback(
    (card: EnchantedSkillCardData) => card.skillKind !== 'passive' && !isOnCooldown(card) && !casting,
    [casting],
  );

  const requestCast = useCallback(
    (card: EnchantedSkillCardData) => {
      if (!canCast(card)) return false;
      setCardHandRaised(false);
      return requestCastStore(card.id);
    },
    [canCast, requestCastStore, setCardHandRaised],
  );

  const controller: SkillHandController = useMemo(
    () => ({
      cards: allCards,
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
      step: (dir) => {
        if (visibleCards.length === 0) return;
        const idx = Math.max(0, visibleCards.findIndex((c) => c.id === activeId));
        const next = visibleCards[(idx + dir + visibleCards.length) % visibleCards.length];
        selectHeldCard(next.id);
      },
      setActive: (id) => selectHeldCard(id),
      inspect: (id) => {
        selectHeldCard(id);
        setCardHandRaised(true);
        setLowered(false);
      },
      dismissInspect: () => {
        if (!pinned) setCardHandRaised(false);
      },
      closeInspect: () => setCardHandRaised(false),
      toggleLowered: () => {
        const next = !lowered;
        if (next) setCardHandRaised(false);
        setLowered(next);
      },
      activate: () => {
        if (casting) return;
        const target = visibleCards.find((c) => c.id === (inspectedId ?? activeId));
        if (!target) return;
        if (!inspectedId) {
          selectHeldCard(target.id);
          setCardHandRaised(true);
          setLowered(false);
        } else {
          requestCast(target);
        }
      },
      requestCast,
      handleCastComplete,
      canCast,
    }),
    [
      allCards,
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
      selectHeldCard,
      setCardHandRaised,
      requestCast,
      handleCastComplete,
      canCast,
    ],
  );

  if (!mechanics.cardsEnabled || !activeChar || allCards.length === 0 || worldVisible) {
    return null;
  }

  return (
    <EnchantedSkillHandHud
      controller={controller}
      role={activeRoleView}
      onAddTrait={(cardId, trait) => {
        addTraitToPlayableCard(cardId, trait);
      }}
    />
  );
}
