import { PlayableCardItem, PlayableCardType } from './types';

export interface HeldCard3DTransform {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  isActive: boolean;
}

export interface VisibleHandSlot {
  cardIndex: number;
  relOffset: number;
}

const PURE_SKILL_CARD_TYPES: ReadonlySet<PlayableCardType> = new Set([
  'ACTIVE_ABILITY',
  'PASSIVE_TRAIT',
  'REACTION_SKILL',
]);

/**
 * Returns true ONLY for pure skills, abilities, and traits that belong in the player's held card hand.
 * Weapons, sealed artifacts, and clue documents belong strictly in Inventory.
 */
export function isSkillCardType(type: PlayableCardType): boolean {
  return PURE_SKILL_CARD_TYPES.has(type);
}

export function isSkillCard(card: Pick<PlayableCardItem, 'type'>): boolean {
  return isSkillCardType(card.type);
}

/**
 * Strictly filters a list of cards down to pure skills / abilities / traits.
 */
export function filterPureSkillCards<T extends Pick<PlayableCardItem, 'type'>>(cards: T[]): T[] {
  return cards.filter(isSkillCard);
}

/**
 * Cycles the active index in the player's card hand with wrap-around.
 * Returns -1 when the hand is empty.
 */
export function cycleHeldCardIndex(currentIndex: number, totalCards: number, delta: number): number {
  if (totalCards <= 0) return -1;
  if (totalCards === 1) return 0;
  const safeCurrent = currentIndex < 0 || currentIndex >= totalCards ? 0 : currentIndex;
  return ((safeCurrent + delta) % totalCards + totalCards) % totalCards;
}

/**
 * Ensures the active held card ID always points to an existing card in the hand.
 * If the current card was removed, gracefully selects the first available card.
 */
export function resolveHeldCardId(
  cards: Pick<PlayableCardItem, 'id'>[],
  currentId: string | null
): string | null {
  if (cards.length === 0) return null;
  if (currentId && cards.some((c) => c.id === currentId)) {
    return currentId;
  }
  return cards[0].id;
}

/**
 * Computes a circular window of up to `maxVisible` cards centered on `activeIndex`
 * so a large 20-card skill deck renders as a crisp, balanced 7-card 3D fan that wraps smoothly.
 */
export function getVisibleHandWindow(
  totalCards: number,
  activeIndex: number,
  maxVisible = 7
): VisibleHandSlot[] {
  if (totalCards <= 0) return [];
  const safeActive = Math.max(0, Math.min(totalCards - 1, activeIndex));

  if (totalCards <= maxVisible) {
    const slots: VisibleHandSlot[] = [];
    for (let idx = 0; idx < totalCards; idx++) {
      slots.push({ cardIndex: idx, relOffset: idx - safeActive });
    }
    return slots;
  }

  const oddWindow = maxVisible % 2 === 0 ? maxVisible - 1 : maxVisible;
  const half = Math.floor(oddWindow / 2);
  const slots: VisibleHandSlot[] = [];

  for (let offset = -half; offset <= half; offset++) {
    const cardIndex = ((safeActive + offset) % totalCards + totalCards) % totalCards;
    slots.push({ cardIndex, relOffset: offset });
  }
  return slots;
}

/**
 * Computes the local 3D fan position & orientation for each visible card held in the player's first-person hand.
 * The active card (relOffset === 0) sits centered and elevated toward the player's eyes;
 * adjacent cards fan gracefully in an arc to the left and right.
 */
export function computeHeldCardTransform(params: {
  index?: number;
  activeIndex?: number;
  relOffset?: number;
  totalCards: number;
  isRaised: boolean;
  isHovered: boolean;
}): HeldCard3DTransform {
  const { index = 0, activeIndex = 0, relOffset, totalCards, isRaised, isHovered } = params;
  const safeActive = totalCards > 0 ? Math.max(0, Math.min(totalCards - 1, activeIndex)) : 0;
  const rel = relOffset !== undefined ? relOffset : index - safeActive;
  const isActive = rel === 0;
  const absRel = Math.abs(rel);

  // Adaptive spacing for 7-card circular window vs compact small hand
  const spreadStep = totalCards > 5 ? 0.092 : 0.128;
  const rotStep = totalCards > 5 ? 0.105 : 0.14;

  if (isRaised) {
    if (isActive) {
      return {
        x: 0.0,
        y: 0.112 + (isHovered ? 0.012 : 0),
        z: 0.125,
        rotX: -0.05,
        rotY: 0,
        rotZ: 0,
        scale: 1.14,
        isActive: true,
      };
    }

    const sideSign = Math.sign(rel);
    return {
      x: rel * (spreadStep * 1.05) + sideSign * 0.048,
      y: -0.046 - absRel * absRel * 0.008 - absRel * 0.014 + (isHovered ? 0.026 : 0),
      z: -0.024 - absRel * 0.016,
      rotX: -0.14,
      rotY: -rel * 0.06,
      rotZ: -rel * rotStep * 1.02,
      scale: isHovered ? 0.95 : Math.max(0.82, 0.91 - absRel * 0.025),
      isActive: false,
    };
  }

  // Resting first-person hand stance: curved arc at bottom foreground, active card clearly proud
  const hoverLift = isHovered ? 0.032 : 0;
  const hoverForward = isHovered ? 0.022 : 0;

  return {
    x: rel * spreadStep,
    y: (isActive ? 0.044 : -absRel * 0.016 - absRel * absRel * 0.006) + hoverLift,
    z: (isActive ? 0.058 : -absRel * 0.014) + hoverForward,
    rotX: isActive ? -0.1 : -0.17,
    rotY: -rel * 0.058,
    rotZ: -rel * rotStep,
    scale: isActive
      ? isHovered
        ? 1.08
        : 1.04
      : isHovered
      ? 0.98
      : Math.max(0.84, 0.94 - absRel * 0.025),
    isActive,
  };
}
