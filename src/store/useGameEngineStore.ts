import { create } from 'zustand';
import {
  AbilityTreeNode,
  AchievementDef,
  CampaignMechanicsConfig,
  CharacterExpression,
  CustomDieDefinition,
  CustomPercentageCheck,
  DiceRollRecord,
  ModularPawnAppearance,
  PhysicalStatDefinition,
  ProgressionSystem,
  ReactionToast,
  StatDefinition,
  TableMapPreset,
  TabletopCharacter,
  TriggerRule,
} from '../engine/types';
import {
  DEFAULT_ABILITY_TREE,
  DEFAULT_ACHIEVEMENTS,
  DEFAULT_CHARACTERS,
  DEFAULT_CUSTOM_DICE,
  DEFAULT_DICE_STATS,
  DEFAULT_MECHANICS,
  DEFAULT_PERCENT_CHECKS,
  DEFAULT_PHYSICAL_STATS,
  DEFAULT_TABLE_MAPS,
  DEFAULT_TRIGGER_RULES,
} from '../engine/starterCampaign';
import { executeCustomDieRoll, executePercentageCheck, inferDieShape } from '../engine/diceEngine';
import { checkAbilityNodeUnlock, collectCharacterModifiers } from '../engine/rulesEngine';
import { evaluateTriggers } from '../engine/triggerEngine';

export type SeatCameraTilt = 'companions' | 'balanced' | 'table-map';
export type EngineDockTab = 'dice' | 'tree' | 'reactions' | 'map-rules' | 'avatar';

interface Active3DRollAnim {
  nonce: number;
  die: CustomDieDefinition;
  resultNumber: number;
  isSecret: boolean;
  isCrit: boolean;
  isFail: boolean;
}

interface GameEngineState {
  activeRoleView: 'dm' | 'player';
  seatTilt: SeatCameraTilt;
  activeDockTab: EngineDockTab;
  activeCharacterId: string; // Which character sheet / customizer is currently focused
  mechanics: CampaignMechanicsConfig;
  statDefs: StatDefinition[];
  physicalStatDefs: PhysicalStatDefinition[];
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
  setActiveRoleView: (role: 'dm' | 'player') => void;
  setSeatTilt: (tilt: SeatCameraTilt) => void;
  setActiveDockTab: (tab: EngineDockTab) => void;
  setActiveCharacterId: (id: string) => void;
  toggleCampaignMechanic: (key: 'hpEnabled' | 'diceStatsEnabled' | 'physicalStatsEnabled' | 'cardsEnabled') => void;
  setCampaignProgression: (prog: ProgressionSystem) => void;
  addCustomStatDef: (code: string, labelEn: string, labelAz: string) => void;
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
  dismissToast: (id: string) => void;
}

export const useGameEngineStore = create<GameEngineState>((set, get) => ({
  activeRoleView: 'dm',
  seatTilt: 'balanced',
  activeDockTab: 'dice',
  activeCharacterId: 'char-player',
  mechanics: DEFAULT_MECHANICS,
  statDefs: DEFAULT_DICE_STATS,
  physicalStatDefs: DEFAULT_PHYSICAL_STATS,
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
  activeMap: DEFAULT_TABLE_MAPS[1], // Starts with Parchment Crossroads on Table 1!
  customMaps: DEFAULT_TABLE_MAPS,
  fogOfWarEnabled: false,
  mapPlacedCount: 0,
  active3DRoll: null,

  setActiveRoleView: (activeRoleView) => set({ activeRoleView }),
  setSeatTilt: (seatTilt) => set({ seatTilt }),
  setActiveDockTab: (activeDockTab) => set({ activeDockTab }),
  setActiveCharacterId: (activeCharacterId) => set({ activeCharacterId }),

  toggleCampaignMechanic: (key) =>
    set((s) => ({
      mechanics: { ...s.mechanics, [key]: !s.mechanics[key] },
    })),

  setCampaignProgression: (progression) =>
    set((s) => ({
      mechanics: { ...s.mechanics, progression },
    })),

  addCustomStatDef: (code, labelEn, labelAz) => {
    const cleanCode = code.trim().toUpperCase().slice(0, 8);
    if (!cleanCode) return;
    set((s) => {
      if (s.statDefs.some((st) => st.code === cleanCode)) return s;
      return {
        statDefs: [
          ...s.statDefs,
          { code: cleanCode, label: { en: labelEn || cleanCode, az: labelAz || labelEn || cleanCode }, defaultValue: 12 },
        ],
        characters: s.characters.map((c) => ({
          ...c,
          baseDiceStats: { ...c.baseDiceStats, [cleanCode]: 12 },
        })),
      };
    });
  },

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
        // Companions around the table react visually to Crits / Fails!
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
        en: `Custom DM Reaction: Roll Natural Max ${streakTarget}× in a row (+${rewardCrowns} Crowns).`,
        az: `Fərdi DM Reaksiyası: Dalbadal ${streakTarget}× Maksimum zər at (+${rewardCrowns} Tac).`,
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

  dismissToast: (id) =>
    set((s) => ({
      toasts: s.toasts.filter((t) => t.id !== id),
    })),
}));
