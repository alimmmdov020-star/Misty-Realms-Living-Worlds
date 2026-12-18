import { useMemo } from 'react';
import { filterPureSkillCards, resolveHeldCardId } from '../engine/cardHandLogic';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';
import { isWorldLayerVisible, useTabletopMapStore } from '../store/useTabletopMapStore';
import { EnchantedHeldCardFan3D } from './cards/EnchantedHeldCardFan3D';
import { mapPlayableToEnchantedCard, useSharedSkillHandStore } from './cards/useSharedSkillHandStore';
import { MAX_VISIBLE_SKILL_CARDS } from '../components/useSkillHandController';

/**
 * AAA First-Person Held Enchanted 3D Skill Card Fan attached to the seated camera at Table 01.
 * Synchronized 1:1 with `InGameEnchantedCardHand` & `useGameEngineStore` (pure skills only).
 */
export function FirstPersonHeldCards3D() {
  const language = useLandingStore((s) => s.language);
  const mechanics = useGameEngineStore((s) => s.mechanics);
  const characters = useGameEngineStore((s) => s.characters);
  const activeCharacterId = useGameEngineStore((s) => s.activeCharacterId);
  const heldCardId = useGameEngineStore((s) => s.heldCardId);
  const isCardHandRaised = useGameEngineStore((s) => s.isCardHandRaised);
  const selectHeldCard = useGameEngineStore((s) => s.selectHeldCard);
  const setCardHandRaised = useGameEngineStore((s) => s.setCardHandRaised);
  const castPlayableCard = useGameEngineStore((s) => s.castPlayableCard);

  const worldVisible = useTabletopMapStore(isWorldLayerVisible);

  const filter = useSharedSkillHandStore((s) => s.filter);
  const query = useSharedSkillHandStore((s) => s.query);
  const lowered = useSharedSkillHandStore((s) => s.lowered);
  const castRequest = useSharedSkillHandStore((s) => s.castRequest);
  const handleCastComplete = useSharedSkillHandStore((s) => s.handleCastComplete);

  const activeChar = characters.find((c) => c.id === activeCharacterId) ?? characters[0];

  const cards = useMemo(() => {
    if (!activeChar) return [];
    const pure = filterPureSkillCards(activeChar.skillCards);
    const mapped = pure.map((c) => mapPlayableToEnchantedCard(c, language));
    const q = query.trim().toLowerCase();
    return mapped
      .filter((c) => {
        if (filter !== 'all' && c.skillKind !== filter) return false;
        if (!q) return true;
        return `${c.title.az} ${c.title.en} ${c.description.az} ${c.description.en}`.toLowerCase().includes(q);
      })
      .slice(0, MAX_VISIBLE_SKILL_CARDS);
  }, [activeChar, language, filter, query]);

  if (!mechanics.cardsEnabled || !activeChar || cards.length === 0 || worldVisible) {
    return null;
  }

  const activeId = resolveHeldCardId(filterPureSkillCards(activeChar.skillCards), heldCardId);
  const inspectedId = isCardHandRaised && activeId ? activeId : null;

  return (
    <EnchantedHeldCardFan3D
      cards={cards}
      language={language}
      activeId={activeId}
      inspectedId={inspectedId}
      lowered={lowered}
      castRequest={castRequest}
      tableSurfaceY={0.91}
      castDistance={0.95}
      onInspect={(id) => {
        selectHeldCard(id);
        setCardHandRaised(true);
      }}
      onCastCard={(card) => {
        castPlayableCard(card.id, language);
      }}
      onCastComplete={handleCastComplete}
    />
  );
}
