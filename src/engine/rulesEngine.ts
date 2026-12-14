import { AbilityTreeNode, StatModifier, TabletopCharacter } from './types';

/**
 * Modular Stat Stacking Formula (inspired by Misty Realms):
 * Final = (Base + AllocatedPoints + FlatModifiers) * (1 + PercentModifiers / 100)
 */
export function calculateFinalDiceStat(
  character: TabletopCharacter,
  statCode: string,
  activeModifiers: StatModifier[]
): number {
  const base = character.baseDiceStats[statCode] ?? 10;
  const allocated = character.allocatedDiceStats[statCode] ?? 0;

  let flatSum = 0;
  let pctSum = 0;
  for (const mod of activeModifiers) {
    if (mod.targetType === 'diceStat' && mod.statCode === statCode) {
      flatSum += mod.flatBonus ?? 0;
      pctSum += mod.percentBonus ?? 0;
    }
  }

  return Math.round((base + allocated + flatSum) * (1 + pctSum / 100));
}

export function calculateFinalPhysicalStat(
  character: TabletopCharacter,
  statCode: string,
  activeModifiers: StatModifier[]
): number {
  const base = character.basePhysicalStats[statCode] ?? 0;
  let flatSum = 0;
  let pctSum = 0;
  for (const mod of activeModifiers) {
    if (mod.targetType === 'physicalStat' && mod.statCode === statCode) {
      flatSum += mod.flatBonus ?? 0;
      pctSum += mod.percentBonus ?? 0;
    }
  }
  return Number(((base + flatSum) * (1 + pctSum / 100)).toFixed(1));
}

export function collectCharacterModifiers(
  character: TabletopCharacter,
  allNodes: AbilityTreeNode[]
): StatModifier[] {
  const unlockedSet = new Set(character.unlockedNodeIds);
  const mods: StatModifier[] = [];
  for (const node of allNodes) {
    if (unlockedSet.has(node.id)) {
      mods.push(...node.modifiers);
    }
  }
  // Stack modifiers from attuned/active Skill Cards (pure skills & passive traits)
  for (const skill of character.skillCards ?? []) {
    if (skill.isBound) {
      mods.push(...skill.modifiers);
    }
  }
  // Stack modifiers from bound Inventory Gear & unsealed Relics
  for (const card of character.inventoryCards ?? []) {
    if (card.isBound || (card.type === 'SEALED_ARTIFACT' && card.isUnsealed)) {
      mods.push(...card.modifiers);
    }
  }
  return mods;
}

export interface NodeUnlockCheck {
  canUnlock: boolean;
  reason?: { en: string; az: string };
}

export function checkAbilityNodeUnlock(
  node: AbilityTreeNode,
  character: TabletopCharacter,
  allNodes: AbilityTreeNode[],
  unlockedAchievementIds: string[]
): NodeUnlockCheck {
  if (character.unlockedNodeIds.includes(node.id)) {
    return { canUnlock: false, reason: { en: 'Already unlocked', az: 'Artıq açılıb' } };
  }

  if (character.abilityPoints < node.costPoints) {
    return {
      canUnlock: false,
      reason: {
        en: `Need ${node.costPoints} Ability Point(s)`,
        az: `${node.costPoints} Bacarıq Xalı lazımdır`,
      },
    };
  }

  // Mutual exclusivity check
  if (node.exclusiveGroupId) {
    const conflict = allNodes.find(
      (other) =>
        other.id !== node.id &&
        other.exclusiveGroupId === node.exclusiveGroupId &&
        character.unlockedNodeIds.includes(other.id)
    );
    if (conflict) {
      return {
        canUnlock: false,
        reason: {
          en: `Locked by mutually exclusive branch: ${conflict.title.en}`,
          az: `Alternativ şaxə seçildiyi üçün bağlıdır: ${conflict.title.az}`,
        },
      };
    }
  }

  // AND prerequisites
  if (node.requiresAll && node.requiresAll.length > 0) {
    const missing = node.requiresAll.find((reqId) => !character.unlockedNodeIds.includes(reqId));
    if (missing) {
      const reqNode = allNodes.find((n) => n.id === missing);
      return {
        canUnlock: false,
        reason: {
          en: `Requires: ${reqNode?.title.en ?? missing}`,
          az: `Tələb edir: ${reqNode?.title.az ?? missing}`,
        },
      };
    }
  }

  // OR prerequisites
  if (node.requiresAny && node.requiresAny.length > 0) {
    const hasOne = node.requiresAny.some((reqId) => character.unlockedNodeIds.includes(reqId));
    if (!hasOne) {
      return {
        canUnlock: false,
        reason: {
          en: 'Requires at least one parent branch node',
          az: 'Ən azı bir əvvəlki şaxə açılmalıdır',
        },
      };
    }
  }

  // Achievement requirement
  if (node.requiredAchievementId && !unlockedAchievementIds.includes(node.requiredAchievementId)) {
    return {
      canUnlock: false,
      reason: {
        en: 'Requires unlocking linked Fate Achievement first',
        az: 'Əvvəlcə bağlı Şans Nailiyyəti (Achievement) açılmalıdır',
      },
    };
  }

  return { canUnlock: true };
}
