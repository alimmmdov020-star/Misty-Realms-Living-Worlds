export type ProgressionSystem =
  | 'LEVEL_ONLY'
  | 'LEVEL_AND_ABILITY_TREE'
  | 'ABILITY_TREE_ONLY'
  | 'NO_LEVEL_SEQUENCE';

export type LevelSystemKind = 'XP_AND_SACRIFICE' | 'MANUAL' | 'NO_LEVEL_SEQUENCE';
export type StatPointPermission = 'PLAYER_CAN_SPEND' | 'PLAYER_APPROVE_REQUIRED' | 'DM_ONLY';
export type DicePresentationMode = 'CINEMATIC_TRAY' | 'FAST_TRAYLESS';
export type LibraryVisibilityTier = 'DRAFT' | 'PERSONAL' | 'GLOBAL';

export interface CampaignIdentityConfig {
  id: string;
  name: string;
  dmName: string;
  campaignCode: string;
  startingStage: 'story-cards' | 'figurine-map' | 'living-world';
  levelSystem: LevelSystemKind;
  startingStatPoints: number;
  startingMoney: number;
  statPointPermission: StatPointPermission;
  dicePresentation: DicePresentationMode;
  weaponBondEnabled: boolean;
  introVideoUrl?: string;
  introSkipMode: 'ALWAYS' | 'AFTER_FIRST' | 'NEVER';
}

export interface CampaignMechanicsConfig {
  hpEnabled: boolean;
  diceStatsEnabled: boolean;
  physicalStatsEnabled: boolean;
  cardsEnabled: boolean;
  progression: ProgressionSystem;
  currencyName: string;
  bondSystemName: string;
}

export interface StatDefinition {
  code: string;
  label: { en: string; az: string };
  defaultValue: number;
  isDmOnly?: boolean;
}

export interface PhysicalStatDefinition {
  code: string;
  label: { en: string; az: string };
  unit: string;
  defaultValue: number;
  maxValue?: number;
}

export type DieRenderMode = 'procedural-skin' | 'custom-glb';
export type DieShapeKind = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20' | 'd100' | 'custom-n';

export interface CustomDieDefinition {
  id: string;
  name: { en: string; az: string };
  sides: number;
  shape: DieShapeKind;
  renderMode: DieRenderMode;
  baseColor: string;
  accentColor: string;
  numberColor: string;
  faceImageUrl?: string; // Custom image applied to the faces of code-built 3D polyhedra!
  glbUrl?: string; // Optional custom Meshy Pro 3D .glb die!
  statBonusCode?: string;
  flatModifier: number;
  isAllowedInRoom: boolean;
}

export interface CustomPercentageCheck {
  id: string;
  name: { en: string; az: string };
  mode: 'ROLL_UNDER_STAT' | 'ROLL_PERCENT';
  linkedStatCode?: string; // 'SANITY' or classic stat code (stat * 5 clamped 5..95)
  fixedThreshold?: number;
  isDmOnly: boolean;
}

export interface DiceRollRecord {
  id: string;
  timestamp: number;
  rollerName: string;
  rollerRole: 'dm' | 'player';
  dieId: string;
  dieName: string;
  sides: number;
  naturalRoll: number;
  statCode?: string;
  statBonus: number;
  flatModifier: number;
  total: number;
  isSecretDmRoll: boolean;
  isCritSuccess: boolean;
  isCritFail: boolean;
  isPercentCheck?: boolean;
  percentThreshold?: number;
  percentPassed?: boolean;
  triggeredReactions: string[];
}

export interface StatModifier {
  targetType: 'diceStat' | 'physicalStat';
  statCode: string;
  flatBonus?: number;
  percentBonus?: number;
}

export interface AbilityTreeNode {
  id: string;
  title: { en: string; az: string };
  description: { en: string; az: string };
  x: number; // 0..100 visual graph coordinates
  y: number;
  costPoints: number;
  requiresAll?: string[]; // AND prerequisites
  requiresAny?: string[]; // OR prerequisites
  exclusiveGroupId?: string; // Mutually exclusive branch choice!
  requiredAchievementId?: string;
  isSecretUntilUnlocked?: boolean;
  modifiers: StatModifier[];
  icon: string;
}

export type TriggerEventType =
  | 'DICE_ROLLED'
  | 'PERCENT_CHECK'
  | 'NODE_UNLOCKED'
  | 'MAP_PLACED'
  | 'CARD_TRADED';

export interface TriggerCondition {
  kind:
    | 'CONSECUTIVE_MAX_ROLLS'
    | 'CONSECUTIVE_NAT_ONES'
    | 'EXACT_NATURAL_ROLL'
    | 'PERCENT_FAIL'
    | 'SECRET_ROLL_MADE'
    | 'NODES_UNLOCKED_AT_LEAST'
    | 'MAP_PLACED_COUNT';
  threshold: number;
  minSides?: number;
}

export interface TriggerAction {
  kind: 'UNLOCK_ACHIEVEMENT' | 'MODIFY_CURRENCY' | 'MODIFY_SANITY' | 'SET_EXPRESSION' | 'GRANT_ABILITY_POINT';
  achievementId?: string;
  amount?: number;
  expression?: CharacterExpression;
}

export interface TriggerRule {
  id: string;
  name: { en: string; az: string };
  eventType: TriggerEventType;
  condition: TriggerCondition;
  actions: TriggerAction[];
  oneShot: boolean;
}

export interface AchievementDef {
  id: string;
  title: { en: string; az: string };
  description: { en: string; az: string };
  badgeIcon: string;
  rarity: 'gold' | 'crimson' | 'cyan' | 'violet';
  unlockedAt?: number;
}

export interface ReactionToast {
  id: string;
  title: string;
  subtitle: string;
  rarity: 'gold' | 'crimson' | 'cyan' | 'violet';
  icon: string;
}

export type HatStyle = 'none' | 'wizard-hat' | 'knight-helm' | 'ranger-hood' | 'crown' | 'tricorne';
export type HandItemStyle = 'none' | 'sword' | 'moonbow' | 'wizard-staff' | 'sealed-lantern' | 'tankard';
export type CharacterExpression = 'neutral' | 'happy' | 'talking' | 'shocked' | 'lucky-star' | 'sweat';

export interface ModularPawnAppearance {
  bodyColor: string;
  cloakColor: string;
  skinColor: string;
  hat: HatStyle;
  handItem: HandItemStyle;
  expression: CharacterExpression;
}

export type PlayableCardType =
  | 'WEAPON'
  | 'ACTIVE_ABILITY'
  | 'PASSIVE_TRAIT'
  | 'REACTION_SKILL'
  | 'SEALED_ARTIFACT'
  | 'PAPER';

export interface PlayableCardItem {
  id: string;
  sourceTemplateId?: string;
  campaignId?: string;
  visibility: LibraryVisibilityTier;
  type: PlayableCardType;
  rarity: 'COMMON' | 'RARE' | 'LEGENDARY' | 'MYTHIC' | 'GRADE_1';
  title: { en: string; az: string };
  artUrl: string;
  levelLabel: { en: string; az: string };
  skillCategory?: 'ACTIVE' | 'PASSIVE' | 'REACTION';
  skillMotif?: string;
  skillAccentColor?: string;
  cooldownLabel?: { en: string; az: string };
  price: number;
  quantity: number;
  isUnique?: boolean; // Sealed Artifacts never stack!
  isBound?: boolean;
  isUnsealed?: boolean;
  linkedHandItem?: HandItemStyle;
  linkedDieId?: string;
  sanityBacklash?: number;
  modifiers: StatModifier[];
  traits: { en: string[]; az: string[] };
  flowingLore: { en: string[]; az: string[] };
  secretDmNote?: { en: string; az: string };
}

export interface TabletopCharacter {
  id: string;
  name: string;
  roleTitle: { en: string; az: string };
  seatIndex: number; // 0: Back, 1: Left, 2: Right, 3: Player Seat
  hp: number;
  maxHp: number;
  sanity: number;
  maxSanity: number;
  isLosingControl?: boolean;
  digestionProgress: number; // 0..100 for Sequence mode
  sequenceRank: number; // 9 down to 0
  level: number;
  unspentStatPoints: number;
  pendingStatAllocations: Record<string, number>;
  abilityPoints: number;
  currency: number;
  baseDiceStats: Record<string, number>;
  allocatedDiceStats: Record<string, number>;
  basePhysicalStats: Record<string, number>;
  unlockedNodeIds: string[];
  skillCards: PlayableCardItem[]; // Pure skills, abilities & passive traits held in hand
  inventoryCards: PlayableCardItem[]; // Weapons, sealed artifacts & clue papers stored in Inventory
  appearance: ModularPawnAppearance;
}

export interface TableMapPreset {
  id: string;
  name: { en: string; az: string };
  kind: 'none' | 'parchment' | 'tactical' | 'night-road' | 'custom-image';
  imageUrl?: string;
}
