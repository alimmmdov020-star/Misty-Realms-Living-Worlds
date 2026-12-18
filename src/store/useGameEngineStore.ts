import { create } from 'zustand';
import {
  AbilityTreeNode,
  AchievementDef,
  CampaignIdentityConfig,
  CampaignMechanicsConfig,
  CharacterExpression,
  CustomDieDefinition,
  CustomPercentageCheck,
  DiceRollRecord,
  LibraryVisibilityTier,
  ModularPawnAppearance,
  PhysicalStatDefinition,
  PlayableCardItem,
  ProgressionSystem,
  ReactionToast,
  StatDefinition,
  TableMapPreset,
  TabletopCharacter,
  TriggerRule,
} from '../engine/types';
import type { PlayerAvatarId } from '../engine/characterRoster';
import type { TableOneSettings } from './useTableSettingsStore';
import {
  DEFAULT_ABILITY_TREE,
  DEFAULT_ACHIEVEMENTS,
  DEFAULT_CAMPAIGN_IDENTITY,
  DEFAULT_CHARACTERS,
  DEFAULT_CUSTOM_DICE,
  DEFAULT_DICE_STATS,
  DEFAULT_GLOBAL_LIBRARY,
  DEFAULT_MECHANICS,
  DEFAULT_PERCENT_CHECKS,
  DEFAULT_PHYSICAL_STATS,
  DEFAULT_TABLE_MAPS,
  DEFAULT_TRIGGER_RULES,
  generateUnambiguousCampaignCode,
} from '../engine/starterCampaign';
import { executeCustomDieRoll, executePercentageCheck, inferDieShape } from '../engine/diceEngine';
import { checkAbilityNodeUnlock, collectCharacterModifiers } from '../engine/rulesEngine';
import { evaluateTriggers } from '../engine/triggerEngine';
import {
  cycleHeldCardIndex,
  filterPureSkillCards,
  isSkillCard,
  resolveHeldCardId,
} from '../engine/cardHandLogic';

export type SeatCameraTilt = 'companions' | 'balanced' | 'table-map';
export type EngineDockTab = 'dice' | 'inventory' | 'sheet' | 'tree' | 'library' | 'map-rules' | 'avatar' | 'reactions';

interface Active3DRollAnim {
  nonce: number;
  die: CustomDieDefinition;
  resultNumber: number;
  isSecret: boolean;
  isCrit: boolean;
  isFail: boolean;
}

interface GameEngineState {
  campaign: CampaignIdentityConfig;
  showSetupWizard: boolean;
  showIntroCurtain: boolean;
  activeRoleView: 'dm' | 'player';
  seatTilt: SeatCameraTilt;
  activeDockTab: EngineDockTab | null; // null = collapsed dock (100% open 3D view!)
  inspectedCardId: string | null;
  heldCardId: string | null;
  isCardHandRaised: boolean;
  cardSwitchNonce: number;
  activeCharacterId: string;
  mechanics: CampaignMechanicsConfig;
  statDefs: StatDefinition[];
  physicalStatDefs: PhysicalStatDefinition[];
  globalLibrary: PlayableCardItem[];
  customDice: CustomDieDefinition[];
  percentChecks: CustomPercentageCheck[];
  abilityTree: AbilityTreeNode[];
  achievements: AchievementDef[];
  triggerRules: TriggerRule[];
  characters: TabletopCharacter[];
  rollLog: DiceRollRecord[];
  consecutiveMaxRolls: number;
  consecutiveNatOnes: number;
  firedOneShotRuleIds: string[];
  toasts: ReactionToast[];
  activeMap: TableMapPreset;
  customMaps: TableMapPreset[];
  fogOfWarEnabled: boolean;
  mapPlacedCount: number;
  active3DRoll: Active3DRollAnim | null;

  // Actions
  setShowSetupWizard: (open: boolean) => void;
  setShowIntroCurtain: (open: boolean) => void;
  applyCampaignSetupWizard: (input: {
    identity: Omit<CampaignIdentityConfig, 'id'>;
    mechanics: CampaignMechanicsConfig;
    enabledStatCodes: string[];
    zeroBasePointBuy: boolean;
    lang: 'en' | 'az';
  }) => void;
  setActiveRoleView: (role: 'dm' | 'player') => void;
  applyTableOneSettings: (settings: TableOneSettings) => void;
  setSeatTilt: (tilt: SeatCameraTilt) => void;
  toggleDockTab: (tab: EngineDockTab) => void;
  closeDockPopover: () => void;
  setInspectedCardId: (id: string | null) => void;
  selectHeldCard: (id: string, opts?: { raise?: boolean }) => void;
  cycleHeldCard: (delta: number) => void;
  setCardHandRaised: (raised: boolean) => void;
  toggleCardHandRaised: () => void;
  setActiveCharacterId: (id: string) => void;
  toggleCampaignMechanic: (key: 'hpEnabled' | 'diceStatsEnabled' | 'physicalStatsEnabled' | 'cardsEnabled') => void;
  setCampaignProgression: (prog: ProgressionSystem) => void;
  addCustomStatDef: (code: string, labelEn: string, labelAz: string) => void;
  allocateStatPoint: (charId: string, statCode: string, delta: number) => void;
  approvePendingStatPoints: (charId: string) => void;
  resetCharacterToZeroPointBuy: (charId: string) => void;

  // Playable Enchanted Card & Library Actions
  castPlayableCard: (cardId: string, lang: 'en' | 'az') => void;
  toggleBindPlayableCard: (cardId: string, lang: 'en' | 'az') => void;
  sellPlayableCardToCompanion: (cardId: string, lang: 'en' | 'az') => void;
  toggleUnsealArtifactCard: (cardId: string, lang: 'en' | 'az') => void;
  addTraitToPlayableCard: (cardId: string, traitText: string) => void;
  updatePlayableCardArt: (cardId: string, artUrl: string) => void;
  pullLibraryCardToActiveCharacter: (libraryCardId: string, lang: 'en' | 'az') => void;
  saveCardToLibraryWithDedup: (card: PlayableCardItem, tier: LibraryVisibilityTier, lang: 'en' | 'az') => void;
  deduplicateCharacterInventory: (charId: string) => void;

  // Dice, Tree, Map, Avatar, Reactions
  addCustomDie: (input: {
    nameEn: string;
    nameAz: string;
    sides: number;
    baseColor: string;
    accentColor: string;
    numberColor: string;
    faceImageUrl?: string;
    glbUrl?: string;
    statBonusCode?: string;
    flatModifier?: number;
  }) => void;
  rollDie: (dieId: string, opts?: { isSecret?: boolean; forcedNatural?: number; lang?: 'en' | 'az' }) => DiceRollRecord | null;
  runPercentCheck: (checkId: string, opts?: { forcedRoll?: number; lang?: 'en' | 'az' }) => DiceRollRecord | null;
  unlockAbilityNode: (nodeId: string, lang: 'en' | 'az') => { ok: boolean; reason?: string };
  placeMapOnTable: (map: TableMapPreset, lang: 'en' | 'az') => void;
  uploadCustomMapImage: (name: string, imageUrl: string, lang: 'en' | 'az') => void;
  toggleFogOfWar: () => void;
  updateCharacterAppearance: (charId: string, patch: Partial<ModularPawnAppearance>) => void;
  setAllExpressions: (expression: CharacterExpression) => void;
  addCustomReactionRule: (input: {
    titleEn: string;
    titleAz: string;
    streakTarget: number;
    rewardCrowns: number;
  }) => void;
  pushToast: (toast: Omit<ReactionToast, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const PLAYER_AVATAR_APPEARANCES: Record<PlayerAvatarId, Partial<ModularPawnAppearance>> = {
  'dwarf-warrior': {
    bodyColor: '#1e3a8a',
    cloakColor: '#3b82f6',
    hat: 'knight-helm',
    handItem: 'sword',
  },
  'fryingpan-adventurer': {
    bodyColor: '#7c2d12',
    cloakColor: '#f59e0b',
    hat: 'tricorne',
    handItem: 'tankard',
  },
  'jolly-elf-archer': {
    bodyColor: '#14532d',
    cloakColor: '#22c55e',
    hat: 'ranger-hood',
    handItem: 'moonbow',
  },
};

export const useGameEngineStore = create<GameEngineState>((set, get) => ({
  campaign: DEFAULT_CAMPAIGN_IDENTITY,
  showSetupWizard: false,
  showIntroCurtain: false,
  activeRoleView: 'dm',
  seatTilt: 'balanced',
  activeDockTab: null, // Starts clean & open so the 3D tavern isn't cluttered!
  inspectedCardId: null,
  heldCardId: DEFAULT_CHARACTERS[3].skillCards[0]?.id ?? null,
  isCardHandRaised: false,
  cardSwitchNonce: 0,
  activeCharacterId: 'char-player',
  mechanics: DEFAULT_MECHANICS,
  statDefs: DEFAULT_DICE_STATS,
  physicalStatDefs: DEFAULT_PHYSICAL_STATS,
  globalLibrary: DEFAULT_GLOBAL_LIBRARY,
  customDice: DEFAULT_CUSTOM_DICE,
  percentChecks: DEFAULT_PERCENT_CHECKS,
  abilityTree: DEFAULT_ABILITY_TREE,
  achievements: DEFAULT_ACHIEVEMENTS,
  triggerRules: DEFAULT_TRIGGER_RULES,
  characters: DEFAULT_CHARACTERS,
  rollLog: [],
  consecutiveMaxRolls: 0,
  consecutiveNatOnes: 0,
  firedOneShotRuleIds: [],
  toasts: [],
  activeMap: DEFAULT_TABLE_MAPS[1],
  customMaps: DEFAULT_TABLE_MAPS,
  fogOfWarEnabled: false,
  mapPlacedCount: 0,
  active3DRoll: null,

  setShowSetupWizard: (showSetupWizard) => set({ showSetupWizard }),
  setShowIntroCurtain: (showIntroCurtain) => set({ showIntroCurtain }),
  applyTableOneSettings: (settings) =>
    set((state) => ({
      activeRoleView: settings.sessionRole,
      mechanics: {
        ...state.mechanics,
        hpEnabled: settings.hpEnabled,
        cardsEnabled: settings.playStyle === 'cards',
      },
      characters: state.characters.map((character) =>
        character.id === 'char-player'
          ? {
              ...character,
              appearance: {
                ...character.appearance,
                ...PLAYER_AVATAR_APPEARANCES[settings.playerAvatarId],
              },
            }
          : character
      ),
    })),

  applyCampaignSetupWizard: ({ identity, mechanics, enabledStatCodes, zeroBasePointBuy, lang }) => {
    const code = identity.campaignCode.trim() || generateUnambiguousCampaignCode();
    const allKnown = get().statDefs;
    const activeStats = allKnown.filter((st) => enabledStatCodes.includes(st.code));

    set((s) => ({
      campaign: {
        ...identity,
        id: `camp-${Date.now()}`,
        campaignCode: code,
      },
      mechanics,
      statDefs: activeStats.length > 0 ? activeStats : s.statDefs,
      showSetupWizard: false,
      showIntroCurtain: true,
      characters: s.characters.map((c, idx) => {
        if (idx !== 3) {
          return { ...c, currency: identity.startingMoney };
        }
        const zeroStats: Record<string, number> = {};
        for (const st of activeStats) {
          zeroStats[st.code] = zeroBasePointBuy ? 0 : 10;
        }
        return {
          ...c,
          currency: identity.startingMoney,
          unspentStatPoints: identity.startingStatPoints,
          baseDiceStats: zeroStats,
          allocatedDiceStats: {},
          pendingStatAllocations: {},
        };
      }),
    }));

    get().pushToast({
      icon: '🏰',
      rarity: 'gold',
      title: lang === 'az' ? `Kampaniya Yaradıldı: ${identity.name}` : `Campaign Created: ${identity.name}`,
      subtitle:
        lang === 'az'
          ? `Kod: ${code} · ${identity.startingStatPoints} Başlanğıc Stat Xalı · ${identity.startingMoney} ${mechanics.currencyName}`
          : `Code: ${code} · ${identity.startingStatPoints} Point-Buy Pool · ${identity.startingMoney} ${mechanics.currencyName}`,
    });
  },

  setActiveRoleView: (activeRoleView) => set({ activeRoleView }),
  setSeatTilt: (seatTilt) => set({ seatTilt }),
  toggleDockTab: (tab) =>
    set((s) => ({
      activeDockTab: s.activeDockTab === tab ? null : tab,
    })),
  closeDockPopover: () => set({ activeDockTab: null }),
  setInspectedCardId: (inspectedCardId) =>
    set((s) => ({
      inspectedCardId,
      heldCardId: inspectedCardId ?? s.heldCardId,
      isCardHandRaised: Boolean(inspectedCardId),
    })),
  selectHeldCard: (id, opts) =>
    set((s) => {
      const nextRaised = opts?.raise !== undefined ? opts.raise : s.isCardHandRaised;
      return {
        heldCardId: id,
        isCardHandRaised: nextRaised,
        inspectedCardId: nextRaised ? id : null,
        cardSwitchNonce: s.cardSwitchNonce + 1,
      };
    }),
  cycleHeldCard: (delta) =>
    set((s) => {
      const char = s.characters.find((c) => c.id === s.activeCharacterId) ?? s.characters[3];
      const cards = filterPureSkillCards(char.skillCards);
      if (cards.length === 0) {
        return { heldCardId: null, inspectedCardId: null, isCardHandRaised: false };
      }
      const currentId = resolveHeldCardId(cards, s.heldCardId);
      const currentIdx = cards.findIndex((c) => c.id === currentId);
      const nextIdx = cycleHeldCardIndex(currentIdx, cards.length, delta);
      const nextId = cards[nextIdx]?.id ?? null;
      return {
        heldCardId: nextId,
        inspectedCardId: s.isCardHandRaised ? nextId : null,
        cardSwitchNonce: s.cardSwitchNonce + 1,
      };
    }),
  setCardHandRaised: (raised) =>
    set((s) => {
      const char = s.characters.find((c) => c.id === s.activeCharacterId) ?? s.characters[3];
      const skillCards = filterPureSkillCards(char.skillCards);
      const resolvedId = resolveHeldCardId(skillCards, s.heldCardId);
      return {
        heldCardId: resolvedId,
        isCardHandRaised: raised && Boolean(resolvedId),
        inspectedCardId: raised ? resolvedId : null,
      };
    }),
  toggleCardHandRaised: () => {
    const s = get();
    s.setCardHandRaised(!s.isCardHandRaised);
  },
  setActiveCharacterId: (activeCharacterId) =>
    set((s) => {
      const nextChar = s.characters.find((c) => c.id === activeCharacterId) ?? s.characters[3];
      const resolvedId = resolveHeldCardId(filterPureSkillCards(nextChar.skillCards), null);
      return {
        activeCharacterId,
        heldCardId: resolvedId,
        inspectedCardId: s.isCardHandRaised ? resolvedId : null,
      };
    }),

  toggleCampaignMechanic: (key) =>
    set((s) => ({
      mechanics: { ...s.mechanics, [key]: !s.mechanics[key] },
    })),

  setCampaignProgression: (progression) =>
    set((s) => ({
      mechanics: { ...s.mechanics, progression },
    })),

  addCustomStatDef: (code, labelEn, labelAz) => {
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 12);
    if (!cleanCode) return;
    set((s) => {
      if (s.statDefs.some((st) => st.code === cleanCode)) return s;
      return {
        statDefs: [
          ...s.statDefs,
          { code: cleanCode, label: { en: labelEn || cleanCode, az: labelAz || labelEn || cleanCode }, defaultValue: 0 },
        ],
        characters: s.characters.map((c) => ({
          ...c,
          baseDiceStats: { ...c.baseDiceStats, [cleanCode]: 0 },
        })),
      };
    });
  },

  allocateStatPoint: (charId, statCode, delta) => {
    const state = get();
    if (!state.mechanics.diceStatsEnabled) return;
    const perm = state.campaign.statPointPermission;
    if (state.activeRoleView === 'player' && perm === 'DM_ONLY') return;

    set((s) => ({
      characters: s.characters.map((c) => {
        if (c.id !== charId) return c;

        // If PLAYER_APPROVE_REQUIRED and caller is player, write to pending queue!
        if (s.activeRoleView === 'player' && perm === 'PLAYER_APPROVE_REQUIRED') {
          const pendingSum = Object.values(c.pendingStatAllocations).reduce((a, b) => a + b, 0);
          const curPending = c.pendingStatAllocations[statCode] ?? 0;
          if (delta > 0 && pendingSum >= c.unspentStatPoints) return c;
          if (delta < 0 && curPending <= 0) return c;
          return {
            ...c,
            pendingStatAllocations: {
              ...c.pendingStatAllocations,
              [statCode]: Math.max(0, curPending + delta),
            },
          };
        }

        const curAlloc = c.allocatedDiceStats[statCode] ?? 0;
        if (delta > 0 && c.unspentStatPoints <= 0) return c;
        if (delta < 0 && curAlloc <= 0) return c;

        return {
          ...c,
          unspentStatPoints: c.unspentStatPoints - delta,
          allocatedDiceStats: {
            ...c.allocatedDiceStats,
            [statCode]: curAlloc + delta,
          },
        };
      }),
    }));
  },

  approvePendingStatPoints: (charId) =>
    set((s) => ({
      characters: s.characters.map((c) => {
        if (c.id !== charId) return c;
        const pendingSum = Object.values(c.pendingStatAllocations).reduce((a, b) => a + b, 0);
        if (pendingSum <= 0) return c;
        const nextAlloc = { ...c.allocatedDiceStats };
        for (const [k, v] of Object.entries(c.pendingStatAllocations)) {
          nextAlloc[k] = (nextAlloc[k] ?? 0) + v;
        }
        return {
          ...c,
          unspentStatPoints: Math.max(0, c.unspentStatPoints - pendingSum),
          allocatedDiceStats: nextAlloc,
          pendingStatAllocations: {},
        };
      }),
    })),

  resetCharacterToZeroPointBuy: (charId) =>
    set((s) => ({
      characters: s.characters.map((c) => {
        if (c.id !== charId) return c;
        const zeroBase: Record<string, number> = {};
        for (const st of s.statDefs) zeroBase[st.code] = 0;
        return {
          ...c,
          baseDiceStats: zeroBase,
          allocatedDiceStats: {},
          pendingStatAllocations: {},
          unspentStatPoints: s.campaign.startingStatPoints,
        };
      }),
    })),

  castPlayableCard: (cardId, lang) => {
    const state = get();
    const char = state.characters.find((c) => c.id === state.activeCharacterId) ?? state.characters[3];
    const card =
      char.skillCards.find((i) => i.id === cardId) ??
      char.inventoryCards.find((i) => i.id === cardId);
    if (!card) return;

    if (card.type === 'SEALED_ARTIFACT' && !card.isUnsealed) {
      state.pushToast({
        icon: '🔒',
        rarity: 'violet',
        title: lang === 'az' ? 'Artefakt Möhürlüdür!' : 'Artifact is Sealed!',
        subtitle:
          lang === 'az'
            ? 'İşlətməzdən öncə möhürü açmalısan (Ağıl əks-təsirinə diqqət!).'
            : 'Unseal the Grade-1 relic before invoking its power.',
      });
      return;
    }

    const dieId = card.linkedDieId ?? 'die-obsidian-d20';
    const roll = state.rollDie(dieId, { lang });

    state.pushToast({
      icon: isSkillCard(card) ? '✦' : '⚔️',
      rarity: 'cyan',
      title:
        lang === 'az'
          ? `${card.title.az} İşlədildi!`
          : `Invoked: ${card.title.en}`,
      subtitle: roll
        ? lang === 'az'
          ? `Masa üzərinə zər atıldı → Nəticə: ${roll.total}`
          : `Rolled onto Table 01 → Total Verdict: ${roll.total}`
        : '',
    });
  },

  toggleBindPlayableCard: (cardId, lang) => {
    const state = get();
    const char = state.characters.find((c) => c.id === state.activeCharacterId) ?? state.characters[3];
    const skillTarget = char.skillCards.find((i) => i.id === cardId);
    const invTarget = char.inventoryCards.find((i) => i.id === cardId);
    const target = skillTarget ?? invTarget;
    if (!target) return;

    const nextBound = !target.isBound;
    const isSkill = Boolean(skillTarget);

    set((s) => ({
      characters: s.characters.map((c) => {
        if (c.id !== char.id) return c;
        return {
          ...c,
          skillCards: isSkill
            ? c.skillCards.map((item) => (item.id === cardId ? { ...item, isBound: nextBound } : item))
            : c.skillCards,
          inventoryCards: !isSkill
            ? c.inventoryCards.map((item) => (item.id === cardId ? { ...item, isBound: nextBound } : item))
            : c.inventoryCards,
          appearance:
            !isSkill && nextBound && target.linkedHandItem
              ? { ...c.appearance, handItem: target.linkedHandItem }
              : c.appearance,
        };
      }),
    }));

    state.pushToast({
      icon: nextBound ? '✦' : '🔓',
      rarity: isSkill ? 'cyan' : 'gold',
      title: isSkill
        ? nextBound
          ? lang === 'az'
            ? `${target.title.az} Aktivləşdirildi!`
            : `Skill Attuned: ${target.title.en}`
          : lang === 'az'
          ? 'Bacarıq Passivləşdirildi'
          : 'Skill Deactivated'
        : nextBound
        ? lang === 'az'
          ? `${target.title.az} Xarakterə Bağlandı!`
          : `Equipped & Bound: ${target.title.en}`
        : lang === 'az'
        ? 'Silah Çıxarıldı'
        : 'Gear Unbound',
      subtitle: isSkill
        ? nextBound
          ? lang === 'az'
            ? 'Bacarığın özəllik və stat bonusları xarakterinə tətbiq olundu.'
            : 'Skill trait & stat modifiers are now active on your sheet.'
          : lang === 'az'
          ? 'Bacarıq əlində qalır, amma passiv bonusu söndürüldü.'
          : 'Skill remains in hand with passive modifier paused.'
        : nextBound
        ? lang === 'az'
          ? 'Stat bonusları hesablandı və 3D silah fiqurun əlinə taxıldı!'
          : 'Stat modifiers stacked & 3D gear snapped onto your Pawn’s hand!'
        : lang === 'az'
        ? 'İndi əşyanı inventardan başqa oyunçuya sata bilərsən.'
        : 'Item can now be traded or sold from Inventory.',
    });
  },

  sellPlayableCardToCompanion: (cardId, lang) => {
    const state = get();
    const char = state.characters.find((c) => c.id === state.activeCharacterId) ?? state.characters[3];
    const card = char.inventoryCards.find((i) => i.id === cardId);
    if (!card || card.isBound) return; // Enforces Misty Realms !item.isBonded transfer rule!

    set((s) => ({
      characters: s.characters.map((c) => {
        if (c.id === char.id) {
          return {
            ...c,
            currency: c.currency + card.price,
            inventoryCards:
              card.quantity > 1
                ? c.inventoryCards.map((it) => (it.id === cardId ? { ...it, quantity: it.quantity - 1 } : it))
                : c.inventoryCards.filter((it) => it.id !== cardId),
          };
        }
        if (c.id === 'char-leya') {
          return { ...c, inventoryCards: [...c.inventoryCards, { ...card, quantity: 1 }] };
        }
        return c;
      }),
    }));

    state.pushToast({
      icon: '🪙',
      rarity: 'gold',
      title: lang === 'az' ? `Satıldı: +${card.price} ${state.mechanics.currencyName}` : `Traded: +${card.price} ${state.mechanics.currencyName}`,
      subtitle:
        lang === 'az'
          ? `${card.title.az} inventardan Leya-ya ötürüldü.`
          : `Traded ${card.title.en} from Inventory to Leya.`,
    });
  },

  toggleUnsealArtifactCard: (cardId, lang) => {
    const state = get();
    const char = state.characters.find((c) => c.id === state.activeCharacterId) ?? state.characters[3];
    const card = char.inventoryCards.find((i) => i.id === cardId);
    if (!card || card.type !== 'SEALED_ARTIFACT') return;

    const nextUnsealed = !card.isUnsealed;
    const backlash = nextUnsealed ? card.sanityBacklash ?? 12 : 0;
    const nextSanity = Math.max(0, char.sanity - backlash);
    const losingControl = nextSanity < 30;

    set((s) => ({
      characters: s.characters.map((c) => {
        if (c.id !== char.id) return c;
        return {
          ...c,
          sanity: nextSanity,
          isLosingControl: losingControl,
          inventoryCards: c.inventoryCards.map((it) =>
            it.id === cardId ? { ...it, isUnsealed: nextUnsealed } : it
          ),
          appearance: {
            ...c.appearance,
            handItem: nextUnsealed ? 'sealed-lantern' : c.appearance.handItem,
            expression: losingControl ? 'shocked' : nextUnsealed ? 'sweat' : 'neutral',
          },
        };
      }),
    }));

    if (nextUnsealed) {
      state.pushToast({
        icon: losingControl ? '👁️' : '🔮',
        rarity: losingControl ? 'crimson' : 'violet',
        title: losingControl
          ? lang === 'az'
            ? 'XƏBƏRDARLIQ: İdarəni İtirirsən (<30% Ağıl)!'
            : 'DANGER: Losing Control (<30% Sanity)!'
          : lang === 'az'
          ? 'Dərəcə-1 Möhür Qırıldı!'
          : 'Grade-1 Seal Broken!',
        subtitle:
          lang === 'az'
            ? `Əks-təsir (Backlash): -${backlash}% Ağıl · Yeni Ağıl: ${nextSanity}%`
            : `Quantitative Backlash: -${backlash}% Sanity · Remaining: ${nextSanity}%`,
      });
    }
  },

  addTraitToPlayableCard: (cardId, traitText) => {
    const clean = traitText.trim();
    if (!clean) return;
    const appendTrait = (it: PlayableCardItem) =>
      it.id === cardId
        ? {
            ...it,
            traits: {
              en: [...it.traits.en, `✦ ${clean}`],
              az: [...it.traits.az, `✦ ${clean}`],
            },
          }
        : it;
    set((s) => ({
      characters: s.characters.map((c) => ({
        ...c,
        skillCards: c.skillCards.map(appendTrait),
        inventoryCards: c.inventoryCards.map(appendTrait),
      })),
    }));
  },

  updatePlayableCardArt: (cardId, artUrl) =>
    set((s) => ({
      characters: s.characters.map((c) => ({
        ...c,
        skillCards: c.skillCards.map((it) => (it.id === cardId ? { ...it, artUrl } : it)),
        inventoryCards: c.inventoryCards.map((it) => (it.id === cardId ? { ...it, artUrl } : it)),
      })),
    })),

  /**
   * Routes pulled Library entries strictly to the right container:
   * - Pure Skills / Abilities / Traits -> held `skillCards` hand
   * - Weapons, Sealed Artifacts, Papers -> `inventoryCards` (Inventory!)
   */
  pullLibraryCardToActiveCharacter: (libraryCardId, lang) => {
    const state = get();
    const template = state.globalLibrary.find((l) => l.id === libraryCardId);
    if (!template) return;

    const char = state.characters.find((c) => c.id === state.activeCharacterId) ?? state.characters[3];
    const targetIsSkill = isSkillCard(template);
    const isArtifact = template.type === 'SEALED_ARTIFACT' || template.isUnique;
    const matchKey = `${template.title.en.trim().toLowerCase()}_${template.type}`;

    set((s) => {
      let nextHeldId = s.heldCardId;
      let bumpedSwitch = false;

      const nextChars = s.characters.map((c) => {
        if (c.id !== char.id) return c;

        if (targetIsSkill) {
          const existingSkill = c.skillCards.find(
            (it) => `${it.title.en.trim().toLowerCase()}_${it.type}` === matchKey
          );
          if (existingSkill) {
            nextHeldId = existingSkill.id;
            bumpedSwitch = true;
            return c;
          }
          const freshSkill: PlayableCardItem = {
            ...template,
            id: `camp-skill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sourceTemplateId: template.id,
            campaignId: s.campaign.id,
            visibility: 'PERSONAL',
            quantity: 1,
            isBound: false,
          };
          nextHeldId = freshSkill.id;
          bumpedSwitch = true;
          return {
            ...c,
            skillCards: [freshSkill, ...c.skillCards],
          };
        }

        // Gear / Weapons / Artifacts / Documents ALWAYS go to Inventory!
        if (!isArtifact) {
          const existingInv = c.inventoryCards.find(
            (it) => `${it.title.en.trim().toLowerCase()}_${it.type}` === matchKey
          );
          if (existingInv) {
            return {
              ...c,
              inventoryCards: c.inventoryCards.map((it) =>
                it.id === existingInv.id ? { ...it, quantity: it.quantity + 1 } : it
              ),
            };
          }
        }

        const freshGear: PlayableCardItem = {
          ...template,
          id: `camp-inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sourceTemplateId: template.id,
          campaignId: s.campaign.id,
          visibility: 'PERSONAL',
          quantity: 1,
          isUnique: isArtifact,
          isBound: false,
          isUnsealed: false,
        };
        return {
          ...c,
          inventoryCards: [freshGear, ...c.inventoryCards],
        };
      });

      return {
        characters: nextChars,
        heldCardId: nextHeldId,
        inspectedCardId: bumpedSwitch && s.isCardHandRaised ? nextHeldId : s.inspectedCardId,
        cardSwitchNonce: bumpedSwitch ? s.cardSwitchNonce + 1 : s.cardSwitchNonce,
      };
    });

    state.pushToast({
      icon: targetIsSkill ? '✦' : '🎒',
      rarity: 'cyan',
      title: targetIsSkill
        ? lang === 'az'
          ? 'Bacarıq Əlinə Əlavə Olundu'
          : 'Skill Added to Card Hand'
        : lang === 'az'
        ? 'İnventara Əlavə Olundu'
        : 'Added to Inventory',
      subtitle: targetIsSkill
        ? lang === 'az'
          ? `${template.title.az} bacarıq kartları dəstəsinə qoşuldu.`
          : `"${template.title.en}" added to your held skill deck.`
        : lang === 'az'
        ? `${template.title.az} İnventar bölməsinə əlavə olundu.`
        : `"${template.title.en}" stored cleanly in Inventory.`,
    });
  },

  saveCardToLibraryWithDedup: (card, tier, lang) => {
    const isArtifact = card.type === 'SEALED_ARTIFACT' || card.isUnique;
    const key = `${card.title.en.trim().toLowerCase()}_${card.type}`;

    set((s) => {
      if (!isArtifact) {
        const dup = s.globalLibrary.find(
          (existing) => `${existing.title.en.trim().toLowerCase()}_${existing.type}` === key && existing.visibility === tier
        );
        if (dup) {
          return {
            globalLibrary: s.globalLibrary.map((existing) =>
              existing.id === dup.id
                ? { ...existing, quantity: existing.quantity + 1, traits: card.traits, artUrl: card.artUrl }
                : existing
            ),
          };
        }
      }

      const saved: PlayableCardItem = {
        ...card,
        id: `lib-${Date.now()}`,
        visibility: tier,
        campaignId: undefined,
        isBound: false,
        isUnsealed: false,
        quantity: 1,
        isUnique: isArtifact,
      };
      return { globalLibrary: [saved, ...s.globalLibrary] };
    });

    get().pushToast({
      icon: '✨',
      rarity: 'gold',
      title:
        lang === 'az'
          ? `${tier} Kitabxanaya Saxlanıldı (Dublikat Yoxlanıldı)`
          : `Saved to ${tier} Library (Deduplicated)`,
      subtitle: card.title[lang],
    });
  },

  deduplicateCharacterInventory: (charId) =>
    set((s) => ({
      characters: s.characters.map((c) => {
        if (c.id !== charId) return c;
        const grouped = new Map<string, PlayableCardItem>();
        const uniques: PlayableCardItem[] = [];
        for (const item of c.inventoryCards) {
          if (item.type === 'SEALED_ARTIFACT' || item.isUnique) {
            uniques.push({ ...item, quantity: 1 });
            continue;
          }
          const k = `${item.title.en.trim().toLowerCase()}_${item.type}`;
          const prev = grouped.get(k);
          if (prev) {
            grouped.set(k, { ...prev, quantity: prev.quantity + item.quantity });
          } else {
            grouped.set(k, { ...item });
          }
        }
        return { ...c, inventoryCards: [...uniques, ...Array.from(grouped.values())] };
      }),
    })),

  addCustomDie: (input) => {
    const id = `die-custom-${Date.now()}`;
    const sides = Math.max(2, Math.min(1000, Math.floor(input.sides)));
    const newDie: CustomDieDefinition = {
      id,
      name: { en: input.nameEn || `Custom D${sides}`, az: input.nameAz || input.nameEn || `Fərdi D${sides}` },
      sides,
      shape: inferDieShape(sides),
      renderMode: input.glbUrl ? 'custom-glb' : 'procedural-skin',
      baseColor: input.baseColor,
      accentColor: input.accentColor,
      numberColor: input.numberColor,
      faceImageUrl: input.faceImageUrl,
      glbUrl: input.glbUrl,
      statBonusCode: input.statBonusCode || undefined,
      flatModifier: input.flatModifier ?? 0,
      isAllowedInRoom: true,
    };
    set((s) => ({ customDice: [newDie, ...s.customDice] }));
  },

  rollDie: (dieId, opts) => {
    const state = get();
    const die = state.customDice.find((d) => d.id === dieId);
    if (!die) return null;

    const lang = opts?.lang ?? 'en';
    const roller = state.characters.find((c) => c.id === state.activeCharacterId) ?? state.characters[3];
    const mods = collectCharacterModifiers(roller, state.abilityTree);

    const record = executeCustomDieRoll({
      die,
      roller,
      rollerRole: state.activeRoleView,
      isSecretDmRoll: Boolean(opts?.isSecret),
      allNodeModifiers: mods,
      forcedNaturalRoll: opts?.forcedNatural,
    });

    const nextMaxStreak = record.isCritSuccess ? state.consecutiveMaxRolls + 1 : 0;
    const nextOneStreak = record.isCritFail ? state.consecutiveNatOnes + 1 : 0;

    const trig = evaluateTriggers(state.triggerRules, {
      eventType: 'DICE_ROLLED',
      roll: record,
      consecutiveMaxRolls: nextMaxStreak,
      consecutiveNatOnes: nextOneStreak,
      unlockedNodeCount: roller.unlockedNodeIds.length,
      mapPlacedCount: state.mapPlacedCount,
      firedOneShotRuleIds: state.firedOneShotRuleIds,
      achievements: state.achievements,
      language: lang,
    });

    record.triggeredReactions = trig.triggeredLabels;

    set((s) => ({
      consecutiveMaxRolls: nextMaxStreak,
      consecutiveNatOnes: nextOneStreak,
      rollLog: [record, ...s.rollLog].slice(0, 30),
      firedOneShotRuleIds: Array.from(new Set([...s.firedOneShotRuleIds, ...trig.newlyFiredRuleIds])),
      achievements: s.achievements.map((a) =>
        trig.unlockedAchievementIds.includes(a.id) ? { ...a, unlockedAt: Date.now() } : a
      ),
      toasts: [...trig.toasts, ...s.toasts].slice(0, 4),
      characters: s.characters.map((c) => {
        if (c.id === roller.id) {
          return {
            ...c,
            currency: Math.max(0, c.currency + trig.currencyDelta),
            sanity: Math.max(0, Math.min(c.maxSanity, c.sanity + trig.sanityDelta)),
            abilityPoints: c.abilityPoints + trig.abilityPointsDelta,
            appearance: trig.expressionOverride
              ? { ...c.appearance, expression: trig.expressionOverride }
              : c.appearance,
          };
        }
        if (record.isCritSuccess || record.isCritFail) {
          return {
            ...c,
            appearance: {
              ...c.appearance,
              expression: record.isCritSuccess ? 'lucky-star' : 'shocked',
            },
          };
        }
        return c;
      }),
      active3DRoll: {
        nonce: Date.now() + Math.random(),
        die,
        resultNumber: record.naturalRoll,
        isSecret: record.isSecretDmRoll,
        isCrit: record.isCritSuccess,
        isFail: record.isCritFail,
      },
    }));

    return record;
  },

  runPercentCheck: (checkId, opts) => {
    const state = get();
    const check = state.percentChecks.find((p) => p.id === checkId);
    if (!check) return null;

    const lang = opts?.lang ?? 'en';
    const roller = state.characters.find((c) => c.id === state.activeCharacterId) ?? state.characters[3];
    const mods = collectCharacterModifiers(roller, state.abilityTree);
    const record = executePercentageCheck(check, roller, state.activeRoleView, mods, opts?.forcedRoll);

    const trig = evaluateTriggers(state.triggerRules, {
      eventType: 'PERCENT_CHECK',
      roll: record,
      consecutiveMaxRolls: state.consecutiveMaxRolls,
      consecutiveNatOnes: state.consecutiveNatOnes,
      unlockedNodeCount: roller.unlockedNodeIds.length,
      mapPlacedCount: state.mapPlacedCount,
      firedOneShotRuleIds: state.firedOneShotRuleIds,
      achievements: state.achievements,
      language: lang,
    });

    record.triggeredReactions = trig.triggeredLabels;
    const d100Die = state.customDice.find((d) => d.sides === 100) ?? state.customDice[0];

    set((s) => ({
      rollLog: [record, ...s.rollLog].slice(0, 30),
      firedOneShotRuleIds: Array.from(new Set([...s.firedOneShotRuleIds, ...trig.newlyFiredRuleIds])),
      toasts: [...trig.toasts, ...s.toasts].slice(0, 4),
      characters: s.characters.map((c) =>
        c.id === roller.id
          ? {
              ...c,
              sanity: Math.max(0, Math.min(c.maxSanity, c.sanity + trig.sanityDelta)),
              appearance: trig.expressionOverride
                ? { ...c.appearance, expression: trig.expressionOverride }
                : c.appearance,
            }
          : c
      ),
      active3DRoll: {
        nonce: Date.now() + Math.random(),
        die: d100Die,
        resultNumber: record.naturalRoll,
        isSecret: record.isSecretDmRoll,
        isCrit: Boolean(record.percentPassed),
        isFail: record.percentPassed === false,
      },
    }));

    return record;
  },

  unlockAbilityNode: (nodeId, lang) => {
    const state = get();
    const char = state.characters.find((c) => c.id === state.activeCharacterId) ?? state.characters[3];
    const node = state.abilityTree.find((n) => n.id === nodeId);
    if (!node) return { ok: false, reason: 'Node not found' };

    const unlockedAchIds = state.achievements.filter((a) => a.unlockedAt).map((a) => a.id);
    const check = checkAbilityNodeUnlock(node, char, state.abilityTree, unlockedAchIds);
    if (!check.canUnlock) {
      return { ok: false, reason: check.reason?.[lang] };
    }

    const nextUnlockedCount = char.unlockedNodeIds.length + 1;
    const trig = evaluateTriggers(state.triggerRules, {
      eventType: 'NODE_UNLOCKED',
      consecutiveMaxRolls: state.consecutiveMaxRolls,
      consecutiveNatOnes: state.consecutiveNatOnes,
      unlockedNodeCount: nextUnlockedCount,
      mapPlacedCount: state.mapPlacedCount,
      firedOneShotRuleIds: state.firedOneShotRuleIds,
      achievements: state.achievements,
      language: lang,
    });

    set((s) => ({
      firedOneShotRuleIds: Array.from(new Set([...s.firedOneShotRuleIds, ...trig.newlyFiredRuleIds])),
      achievements: s.achievements.map((a) =>
        trig.unlockedAchievementIds.includes(a.id) ? { ...a, unlockedAt: Date.now() } : a
      ),
      toasts: [...trig.toasts, ...s.toasts].slice(0, 4),
      characters: s.characters.map((c) =>
        c.id === char.id
          ? {
              ...c,
              abilityPoints: c.abilityPoints - node.costPoints + trig.abilityPointsDelta,
              unlockedNodeIds: [...c.unlockedNodeIds, node.id],
            }
          : c
      ),
    }));

    return { ok: true };
  },

  placeMapOnTable: (map, lang) => {
    const state = get();
    const nextCount = map.kind === 'none' ? state.mapPlacedCount : state.mapPlacedCount + 1;
    const char = state.characters.find((c) => c.id === state.activeCharacterId) ?? state.characters[3];

    const trig = evaluateTriggers(state.triggerRules, {
      eventType: 'MAP_PLACED',
      consecutiveMaxRolls: state.consecutiveMaxRolls,
      consecutiveNatOnes: state.consecutiveNatOnes,
      unlockedNodeCount: char.unlockedNodeIds.length,
      mapPlacedCount: nextCount,
      firedOneShotRuleIds: state.firedOneShotRuleIds,
      achievements: state.achievements,
      language: lang,
    });

    set((s) => ({
      activeMap: map,
      mapPlacedCount: nextCount,
      firedOneShotRuleIds: Array.from(new Set([...s.firedOneShotRuleIds, ...trig.newlyFiredRuleIds])),
      achievements: s.achievements.map((a) =>
        trig.unlockedAchievementIds.includes(a.id) ? { ...a, unlockedAt: Date.now() } : a
      ),
      toasts: [...trig.toasts, ...s.toasts].slice(0, 4),
    }));
  },

  uploadCustomMapImage: (name, imageUrl, lang) => {
    const preset: TableMapPreset = {
      id: `map-custom-${Date.now()}`,
      name: { en: name, az: name },
      kind: 'custom-image',
      imageUrl,
    };
    set((s) => ({ customMaps: [...s.customMaps, preset] }));
    get().placeMapOnTable(preset, lang);
  },

  toggleFogOfWar: () => set((s) => ({ fogOfWarEnabled: !s.fogOfWarEnabled })),

  updateCharacterAppearance: (charId, patch) =>
    set((s) => ({
      characters: s.characters.map((c) =>
        c.id === charId ? { ...c, appearance: { ...c.appearance, ...patch } } : c
      ),
    })),

  setAllExpressions: (expression) =>
    set((s) => ({
      characters: s.characters.map((c) => ({
        ...c,
        appearance: { ...c.appearance, expression },
      })),
    })),

  addCustomReactionRule: ({ titleEn, titleAz, streakTarget, rewardCrowns }) => {
    const achId = `ach-custom-${Date.now()}`;
    const newAch: AchievementDef = {
      id: achId,
      title: { en: titleEn, az: titleAz || titleEn },
      description: {
        en: `Custom DM Reaction: Roll Natural Max ${streakTarget}× in a row (+${rewardCrowns} Currency).`,
        az: `Fərdi DM Reaksiyası: Dalbadal ${streakTarget}× Maksimum zər at (+${rewardCrowns} Valyuta).`,
      },
      badgeIcon: '🔥',
      rarity: 'gold',
    };
    const newRule: TriggerRule = {
      id: `trig-custom-${Date.now()}`,
      name: { en: titleEn, az: titleAz || titleEn },
      eventType: 'DICE_ROLLED',
      condition: { kind: 'CONSECUTIVE_MAX_ROLLS', threshold: Math.max(1, streakTarget) },
      actions: [
        { kind: 'UNLOCK_ACHIEVEMENT', achievementId: achId },
        { kind: 'MODIFY_CURRENCY', amount: rewardCrowns },
        { kind: 'SET_EXPRESSION', expression: 'lucky-star' },
      ],
      oneShot: false,
    };
    set((s) => ({
      achievements: [newAch, ...s.achievements],
      triggerRules: [newRule, ...s.triggerRules],
    }));
  },

  pushToast: (toast) =>
    set((s) => ({
      toasts: [{ ...toast, id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }, ...s.toasts].slice(0, 4),
    })),

  dismissToast: (id) =>
    set((s) => ({
      toasts: s.toasts.filter((t) => t.id !== id),
    })),
}));
