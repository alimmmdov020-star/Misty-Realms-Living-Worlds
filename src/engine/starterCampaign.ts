import {
  AbilityTreeNode,
  AchievementDef,
  CampaignIdentityConfig,
  CampaignMechanicsConfig,
  CustomDieDefinition,
  CustomPercentageCheck,
  PhysicalStatDefinition,
  PlayableCardItem,
  StatDefinition,
  TableMapPreset,
  TabletopCharacter,
  TriggerRule,
} from './types';
import { createDefaultSkillCards } from './starterSkills';

// Excludes ambiguous I, O, 0, 1 just like Misty Realms Setup Wizard specification
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateUnambiguousCampaignCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export const DEFAULT_CAMPAIGN_IDENTITY: CampaignIdentityConfig = {
  id: 'camp-whispering-owl',
  name: 'Whispering Owl Crossroads',
  dmName: 'Master DM',
  campaignCode: 'MR7K4X',
  startingStage: 'story-cards',
  levelSystem: 'XP_AND_SACRIFICE',
  startingStatPoints: 45,
  startingMoney: 120,
  statPointPermission: 'PLAYER_CAN_SPEND',
  dicePresentation: 'CINEMATIC_TRAY',
  weaponBondEnabled: true,
  introVideoUrl: '',
  introSkipMode: 'ALWAYS',
};

export const DEFAULT_MECHANICS: CampaignMechanicsConfig = {
  hpEnabled: true,
  diceStatsEnabled: true,
  physicalStatsEnabled: true,
  cardsEnabled: true,
  progression: 'LEVEL_AND_ABILITY_TREE',
  currencyName: 'Mist Crowns',
  bondSystemName: 'Resonance Bond',
};

export const DEFAULT_DICE_STATS: StatDefinition[] = [
  { code: 'STR', label: { en: 'Strength', az: 'Güc' }, defaultValue: 10 },
  { code: 'DEX', label: { en: 'Agility', az: 'Çeviklik' }, defaultValue: 10 },
  { code: 'INT', label: { en: 'Intellect', az: 'Zəka' }, defaultValue: 10 },
  { code: 'WIS', label: { en: 'Perception', az: 'Hissiyyat' }, defaultValue: 10 },
  { code: 'LUCK', label: { en: 'Luck / Fate', az: 'Şans / Tale' }, defaultValue: 10 },
];

export const DEFAULT_PHYSICAL_STATS: PhysicalStatDefinition[] = [
  { code: 'STRIKE', label: { en: 'Strike Force', az: 'Zərbə Gücü' }, unit: 'kg', defaultValue: 115 },
  { code: 'SPEED', label: { en: 'Move Speed', az: 'Sürət' }, unit: 'm/s', defaultValue: 7.4 },
  { code: 'RESONANCE', label: { en: 'Resonance', az: 'Rezonans' }, unit: 'pts', defaultValue: 80, maxValue: 100 },
];

export const DEFAULT_GLOBAL_LIBRARY: PlayableCardItem[] = [
  {
    id: 'lib-moonbow',
    visibility: 'GLOBAL',
    type: 'WEAPON',
    rarity: 'LEGENDARY',
    title: { en: 'Runic Moonbow of Echoes', az: 'Əks-Səda Runa Kamanı' },
    artUrl: './art/runic_moonbow.jpg',
    levelLabel: { en: 'Weapon Lv. 5 · Bond III', az: 'Silah Səv. 5 · Bağ III' },
    price: 115,
    quantity: 1,
    linkedHandItem: 'moonbow',
    linkedDieId: 'die-obsidian-d20',
    modifiers: [
      { targetType: 'diceStat', statCode: 'DEX', flatBonus: 4 },
      { targetType: 'physicalStat', statCode: 'STRIKE', flatBonus: 38 },
    ],
    traits: {
      en: [
        '⚔ +4 DEX & +38 kg Draw Force while Soulbound',
        '⚔ Active Volley: Rolls D20 + DEX onto Table 01',
        '⚔ Equips 3D Runic Moonbow directly into your Pawn’s hand',
      ],
      az: [
        '⚔ Bağlandıqda +4 Çeviklik və +38 kq Dartma Gücü verir',
        '⚔ Aktiv Atəş: 1-ci stola D20 + DEX zəri atır',
        '⚔ 3D Runa Kamanını birbaşa fiqurunun əlinə taxır',
      ],
    },
    flowingLore: {
      en: [
        'Carved from silverbark beneath an eclipse, its string hums whenever unseen archers stalk the road.',
        'Bind this weapon permanently to snap it into your 3D character hand across all 3 modes—or sell it across the oak table before binding.',
      ],
      az: [
        'Tutulma gecəsi gümüş ağacından yonulmuş bu kaman yaxınlıqda gizli oxçu olanda titrəyir.',
        'Daimi özünə bağlasan 3D fiqurunun əlinə taxılır və statlarını artırır; bağlamadan öncə isə digər oyunçuya sata bilərsən.',
      ],
    },
    secretDmNote: {
      en: 'DM Secret Ink: Glows cyan within 20m of hidden roadside ambushers.',
      az: 'Gizli DM Qeydi: 20m yaxınlıqda gizli pusqu olanda mavi parlayır.',
    },
  },
  {
    id: 'lib-astral-pact',
    visibility: 'GLOBAL',
    type: 'ACTIVE_ABILITY',
    rarity: 'MYTHIC',
    title: { en: 'Tome of the Astral Pact', az: 'Astral Əhd Qrimuarı' },
    artUrl: './art/tome_astral_pact.jpg',
    levelLabel: { en: 'Skill Lv. 4 · Rest-Based', az: 'Bacarıq Səv. 4 · İstirahət' },
    price: 85,
    quantity: 1,
    linkedHandItem: 'wizard-staff',
    linkedDieId: 'die-tome-skin-d20',
    modifiers: [
      { targetType: 'diceStat', statCode: 'INT', flatBonus: 3 },
      { targetType: 'physicalStat', statCode: 'RESONANCE', percentBonus: 18 },
    ],
    traits: {
      en: [
        '✦ Cast Invocation: Rolls Art-Skinned Astral D20 on Table 01',
        '✦ Soulbind Bonus: +3 INT & +18% Spirit Resonance',
        '✦ Deflects 1 enemy projectile on Natural ≥ 17',
      ],
      az: [
        '✦ Büyü İşlət: 1-ci stola Şəkil Üzlü Astral D20 atır',
        '✦ Daimi Bağ Bonusu: +3 Zəka və +18% Rezonans',
        '✦ Zərdə ≥ 17 düşəndə 1 düşmən oxunu geri qaytarır',
      ],
    },
    flowingLore: {
      en: [
        'Living starlight ink flows downward along its parchment as you read deeper invocations.',
        'Can be cast directly during seated tabletop encounters or traded to an Arcane Scribe companion.',
      ],
      az: [
        'Oxuduqca ulduz mürəkkəbi kartın içində canlı kimi aşağı doğru axaraq yeni ovsun qatlarını açır.',
        'Masada birbaşa bacarıq kimi işlədilə və ya yoldaşına satıla bilər.',
      ],
    },
    secretDmNote: {
      en: 'DM Secret Ink: Contains the hidden true name of the Crossroads Wizard.',
      az: 'Gizli DM Qeydi: Yolayrıcı Büyücüsünün əsl adını gizlədir.',
    },
  },
  {
    id: 'lib-sealed-lantern',
    visibility: 'GLOBAL',
    type: 'SEALED_ARTIFACT',
    rarity: 'GRADE_1',
    title: { en: 'Grade-1 Veil-Mist Lantern', az: 'Dərəcə-1 Duman Pərdəsi Fənəri' },
    artUrl: './art/sealed_lantern.jpg',
    levelLabel: { en: 'Grade 1 · Unique Relic', az: 'Dərəcə 1 · Unikal Artefakt' },
    price: 240,
    quantity: 1,
    isUnique: true,
    sanityBacklash: 14,
    linkedHandItem: 'sealed-lantern',
    linkedDieId: 'die-percent-d100',
    modifiers: [
      { targetType: 'diceStat', statCode: 'WIS', flatBonus: 5 },
      { targetType: 'diceStat', statCode: 'LUCK', flatBonus: 3 },
    ],
    traits: {
      en: [
        '◈ Unsealed Power: +5 WIS, +3 LUCK & pierces DM Fog-of-War',
        '◈ Structured Backlash: -14% Sanity on unsealing (<30% = Losing Control!)',
        '◈ Unique Artifact Rule: Never stacks or duplicates in libraries',
      ],
      az: [
        '◈ Möhür Açıldıqda: +5 Hissiyyat, +3 Şans və Fog-of-War açılışı',
        '◈ Əks-Təsir (Backlash): Açanda -14% Ağıl aparır (<30% = İdarəni İtirmə!)',
        '◈ Unikal Artefakt Qaydası: Kitabxanada heç vaxt üst-üstə yığılmır',
      ],
    },
    flowingLore: {
      en: [
        'Bound in golden chains. While sealed, it sits harmlessly; once unsealed at the table, violet mist spills across the map and taxes the wielder’s sanity.',
      ],
      az: [
        'Qızılı zəncirlərlə möhürlənib. Möhürü qıranda masaya bənövşəyi duman yayılır, güclü bonus verir amma Ağıl (Sanity) faizini azaldır.',
      ],
    },
    secretDmNote: {
      en: 'DM Secret Ink: Re-sealing requires cold hearth ash after midnight.',
      az: 'Gizli DM Qeydi: Yenidən möhürləmək üçün gecəyarısı buxarı külü lazımdır.',
    },
  },
  {
    id: 'lib-vanguard-blade',
    visibility: 'PERSONAL',
    type: 'WEAPON',
    rarity: 'RARE',
    title: { en: 'Ironhearth Vanguard Greatsword', az: 'Dəmirocaq Cəngavər Qılıncı' },
    artUrl: './art/tome_astral_pact.jpg',
    levelLabel: { en: 'Weapon Lv. 3 · Personal DM', az: 'Silah Səv. 3 · Şəxsi Kitabxana' },
    price: 70,
    quantity: 1,
    linkedHandItem: 'sword',
    linkedDieId: 'die-arcane-d6',
    modifiers: [
      { targetType: 'diceStat', statCode: 'STR', flatBonus: 3 },
      { targetType: 'physicalStat', statCode: 'STRIKE', flatBonus: 28 },
    ],
    traits: {
      en: ['⚔ +3 STR & +28 kg Strike Force', '⚔ Cleave Roll: D6 + STR Ember Die'],
      az: ['⚔ +3 Güc və +28 kq Zərbə Gücü', '⚔ Yarma Zəri: D6 + STR Köz Zəri'],
    },
    flowingLore: {
      en: ['Forged by a campaign DM and stored in their Personal Library—importable into any campaign with isolated stats.'],
      az: ['DM tərəfindən Şəxsi Kitabxanada yaradılıb — istənilən kampaniyaya müstəqil kopya kimi çəkilə bilər.'],
    },
  },
  {
    id: 'lib-draft-clue',
    visibility: 'DRAFT',
    type: 'PAPER',
    rarity: 'COMMON',
    title: { en: 'Torn Crossroads Ambush Cipher', az: 'Cırılmış Yolayrıcı Pusqu Məktubu' },
    artUrl: './art/shadow_assassin.jpg',
    levelLabel: { en: 'Torn Paper · DM Draft', az: 'Cırılmış Kağız · Qaralama' },
    price: 15,
    quantity: 1,
    modifiers: [],
    traits: {
      en: ['📜 Read-Only Clue Document', '📜 Hidden DM cipher stripped from Player View'],
      az: ['📜 Oxumaq üçün ipucu sənədi', '📜 Gizli DM şifrəsi oyunçu görünüşündə gizlədilir'],
    },
    flowingLore: {
      en: ['“Three marksmen wait where the pine ridge bends north. Do not trust the lantern light.”'],
      az: ['“Şam təpəsinin şimala əyildiyi döngədə üç oxçu gözləyir. Fənər işığına aldanmayın.”'],
    },
    secretDmNote: {
      en: 'DM Only: The third archer carries the key to the cellar vault.',
      az: 'Yalnız DM: Üçüncü oxçunun cibində zirzəmi xəzinəsinin açarı var.',
    },
  },
];

export const DEFAULT_CUSTOM_DICE: CustomDieDefinition[] = [
  {
    id: 'die-obsidian-d20',
    name: { en: 'Divine Gold D20', az: 'İlahi Qızılı D20' },
    sides: 20,
    shape: 'd20',
    renderMode: 'procedural-skin',
    baseColor: '#1b1412',
    accentColor: '#f59e0b',
    numberColor: '#fff4d4',
    statBonusCode: 'LUCK',
    flatModifier: 0,
    isAllowedInRoom: true,
  },
  {
    id: 'die-tome-skin-d20',
    name: { en: 'Astral Art-Skinned D20', az: 'Şəkil Üzlü Astral D20' },
    sides: 20,
    shape: 'd20',
    renderMode: 'procedural-skin',
    baseColor: '#152038',
    accentColor: '#67e8f9',
    numberColor: '#ffffff',
    faceImageUrl: './art/tome_astral_pact.jpg',
    statBonusCode: 'INT',
    flatModifier: 1,
    isAllowedInRoom: true,
  },
  {
    id: 'die-arcane-d6',
    name: { en: 'Fire Ember D6', az: 'Alov Közü D6' },
    sides: 6,
    shape: 'd6',
    renderMode: 'procedural-skin',
    baseColor: '#451212',
    accentColor: '#fb923c',
    numberColor: '#fff7ed',
    statBonusCode: 'STR',
    flatModifier: 2,
    isAllowedInRoom: true,
  },
  {
    id: 'die-bloodmoon-d12',
    name: { en: 'Bloodmoon D12', az: 'Qanlı Ay D12' },
    sides: 12,
    shape: 'd12',
    renderMode: 'procedural-skin',
    baseColor: '#3b0a18',
    accentColor: '#fb7185',
    numberColor: '#ffe4e6',
    statBonusCode: 'DEX',
    flatModifier: 0,
    isAllowedInRoom: true,
  },
  {
    id: 'die-fate-d45',
    name: { en: 'Cosmic Misty D45', az: 'Kosmik Misty D45' },
    sides: 45,
    shape: 'custom-n',
    renderMode: 'procedural-skin',
    baseColor: '#251442',
    accentColor: '#c084fc',
    numberColor: '#f5f3ff',
    flatModifier: 0,
    isAllowedInRoom: true,
  },
  {
    id: 'die-percent-d100',
    name: { en: 'Astral Void D100', az: 'Astral Boşluq D100' },
    sides: 100,
    shape: 'd100',
    renderMode: 'procedural-skin',
    baseColor: '#0f2730',
    accentColor: '#38bdf8',
    numberColor: '#e0f2fe',
    flatModifier: 0,
    isAllowedInRoom: true,
  },
];

export const DEFAULT_PERCENT_CHECKS: CustomPercentageCheck[] = [
  {
    id: 'chk-sanity',
    name: { en: 'Sanity / Veil Stability %', az: 'Ağıl / Sabitlik % Yoxlaması' },
    mode: 'ROLL_UNDER_STAT',
    linkedStatCode: 'SANITY',
    isDmOnly: false,
  },
  {
    id: 'chk-luck',
    name: { en: 'Lucky Ricochet %', az: 'Şanslı Bumeranq %' },
    mode: 'ROLL_UNDER_STAT',
    linkedStatCode: 'LUCK',
    isDmOnly: false,
  },
  {
    id: 'chk-dm-ambush',
    name: { en: 'DM Secret Ambush %', az: 'Gizli DM Pusqu %' },
    mode: 'ROLL_PERCENT',
    fixedThreshold: 60,
    isDmOnly: true,
  },
];

export const DEFAULT_ABILITY_TREE: AbilityTreeNode[] = [
  {
    id: 'node-root',
    title: { en: 'Tavern Initiate', az: 'Taverna Başlanğıcı' },
    description: {
      en: 'Core awakening: +2 LUCK and +10 kg Strike Force across all 3 modes.',
      az: 'Əsas oyanış: bütün 3 rejimdə +2 Şans və +10 kq Zərbə Gücü.',
    },
    x: 50,
    y: 12,
    costPoints: 1,
    modifiers: [
      { targetType: 'diceStat', statCode: 'LUCK', flatBonus: 2 },
      { targetType: 'physicalStat', statCode: 'STRIKE', flatBonus: 10 },
    ],
    icon: '✦',
  },
  {
    id: 'node-star-branch',
    title: { en: 'Star-Seer Branch', az: 'Ulduz Görən Şaxəsi' },
    description: {
      en: 'Exclusive Path A: +3 INT and +15% Resonance scaling (locks Shadow Blade).',
      az: 'Eksklüziv Yol A: +3 Zəka və +15% Rezonans artımı (Kölgə Qılıncını bağlayır).',
    },
    x: 24,
    y: 42,
    costPoints: 1,
    requiresAll: ['node-root'],
    exclusiveGroupId: 'tier-2-path',
    modifiers: [
      { targetType: 'diceStat', statCode: 'INT', flatBonus: 3 },
      { targetType: 'physicalStat', statCode: 'RESONANCE', percentBonus: 15 },
    ],
    icon: '☽',
  },
  {
    id: 'node-blade-branch',
    title: { en: 'Shadow Blade Branch', az: 'Kölgə Qılıncı Şaxəsi' },
    description: {
      en: 'Exclusive Path B: +3 DEX and +20% Strike Force (locks Star-Seer).',
      az: 'Eksklüziv Yol B: +3 Çeviklik və +20% Zərbə Gücü (Ulduz Görəni bağlayır).',
    },
    x: 76,
    y: 42,
    costPoints: 1,
    requiresAll: ['node-root'],
    exclusiveGroupId: 'tier-2-path',
    modifiers: [
      { targetType: 'diceStat', statCode: 'DEX', flatBonus: 3 },
      { targetType: 'physicalStat', statCode: 'STRIKE', percentBonus: 20 },
    ],
    icon: '⚔',
  },
  {
    id: 'node-mist-step',
    title: { en: 'Mist-Step Reflex', az: 'Duman Addımı Refleksi' },
    description: {
      en: '+1.6 m/s Move Speed and +2 WIS to notice roadside ambushers.',
      az: '+1.6 m/s Sürət və yol kənarı pusquları hiss etmək üçün +2 Hissiyyat.',
    },
    x: 34,
    y: 70,
    costPoints: 1,
    requiresAny: ['node-star-branch', 'node-blade-branch'],
    modifiers: [
      { targetType: 'physicalStat', statCode: 'SPEED', flatBonus: 1.6 },
      { targetType: 'diceStat', statCode: 'WIS', flatBonus: 2 },
    ],
    icon: '◈',
  },
  {
    id: 'node-card-mastery',
    title: { en: 'Merchant of Runes', az: 'Runa Taciri' },
    description: {
      en: 'Enchanted Cards grant +10% LUCK bonus while bound to your avatar.',
      az: 'Büyülü kartlar xarakterinə bağlı qaldıqda +10% Şans bonusu verir.',
    },
    x: 66,
    y: 70,
    costPoints: 1,
    requiresAny: ['node-star-branch', 'node-blade-branch'],
    modifiers: [{ targetType: 'diceStat', statCode: 'LUCK', percentBonus: 10 }],
    icon: '❖',
  },
  {
    id: 'node-fate-chosen',
    title: { en: "Fate's Chosen (Secret Apex)", az: 'Talenin Seçilmişi (Gizli Zirvə)' },
    description: {
      en: 'Secret Surprise Node! Requires "Blessed by Fate (3× Nat 20)". Grants +5 LUCK & +25% Resonance.',
      az: 'Gizli Sürpriz Qovşaq! "Talenin Seçilmişi (Dalbadal 3×20)" tələb edir. +5 Şans və +25% Rezonans.',
    },
    x: 50,
    y: 92,
    costPoints: 1,
    requiresAny: ['node-mist-step', 'node-card-mastery'],
    requiredAchievementId: 'ach-triple-20',
    isSecretUntilUnlocked: true,
    modifiers: [
      { targetType: 'diceStat', statCode: 'LUCK', flatBonus: 5 },
      { targetType: 'physicalStat', statCode: 'RESONANCE', percentBonus: 25 },
    ],
    icon: '👑',
  },
];

export const DEFAULT_ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach-first-crit',
    title: { en: 'Spark of Fortune', az: 'Şans Qığılcımı' },
    description: {
      en: 'Rolled a Natural Max on any die (+15 Currency).',
      az: 'İstənilən zərdə maksimum (Crit) atdın (+15 Valyuta).',
    },
    badgeIcon: '✨',
    rarity: 'cyan',
  },
  {
    id: 'ach-triple-20',
    title: { en: 'Blessed by Fate (3× Max Streak!)', az: 'Talenin Seçilmişi (Dalbadal 3×20!)' },
    description: {
      en: 'Rolled Natural Max 3 times in a row! +100 Currency, +1 AP & Secret Apex Node unlocked!',
      az: 'Dalbadal 3 dəfə 20 atdın! +100 Valyuta, +1 AP və Gizli Zirvə açıldı!',
    },
    badgeIcon: '👑',
    rarity: 'gold',
  },
  {
    id: 'ach-double-1',
    title: { en: 'Cursed by the Mist (2× Nat 1)', az: 'Dumanın Lənəti (Dalbadal 2×1)' },
    description: {
      en: 'Rolled Natural 1 twice in a row (-10% Sanity).',
      az: 'Dalbadal 2 dəfə 1 atdın (-10% Ağıl).',
    },
    badgeIcon: '💀',
    rarity: 'crimson',
  },
  {
    id: 'ach-secret-dm',
    title: { en: 'Shadows Behind the Screen', az: 'Pərdə Arxasındakı Kölgə' },
    description: {
      en: 'Executed a hidden DM Secret Roll unseen by players.',
      az: 'Oyunçulardan gizli DM Zəri atdın.',
    },
    badgeIcon: '👁️',
    rarity: 'violet',
  },
  {
    id: 'ach-tree-awakened',
    title: { en: 'Pathway Awakened', az: 'Yol Oyanışı' },
    description: {
      en: 'Unlocked 2+ Ability Tree nodes (+1 bonus AP).',
      az: 'Bacarıq Ağacında 2+ qovşaq açdın (+1 bonus AP).',
    },
    badgeIcon: '🌿',
    rarity: 'cyan',
  },
  {
    id: 'ach-cartographer',
    title: { en: 'Tabletop Cartographer', az: 'Masa Xəritəçisi' },
    description: {
      en: 'Unrolled a live map directly onto Table 01.',
      az: '1-ci stolun üstünə canlı xəritə yerləşdirdin.',
    },
    badgeIcon: '🗺️',
    rarity: 'gold',
  },
];

export const DEFAULT_TRIGGER_RULES: TriggerRule[] = [
  {
    id: 'trig-first-crit',
    name: { en: 'First Natural Max Roll', az: 'İlk Maksimum Zər' },
    eventType: 'DICE_ROLLED',
    condition: { kind: 'CONSECUTIVE_MAX_ROLLS', threshold: 1, minSides: 6 },
    actions: [
      { kind: 'UNLOCK_ACHIEVEMENT', achievementId: 'ach-first-crit' },
      { kind: 'MODIFY_CURRENCY', amount: 15 },
      { kind: 'SET_EXPRESSION', expression: 'happy' },
    ],
    oneShot: true,
  },
  {
    id: 'trig-triple-20',
    name: { en: '3× Consecutive Max (Lucky Streak!)', az: 'Dalbadal 3×20 Şans Reaksiyası!' },
    eventType: 'DICE_ROLLED',
    condition: { kind: 'CONSECUTIVE_MAX_ROLLS', threshold: 3, minSides: 20 },
    actions: [
      { kind: 'UNLOCK_ACHIEVEMENT', achievementId: 'ach-triple-20' },
      { kind: 'MODIFY_CURRENCY', amount: 100 },
      { kind: 'GRANT_ABILITY_POINT', amount: 1 },
      { kind: 'SET_EXPRESSION', expression: 'lucky-star' },
    ],
    oneShot: false,
  },
  {
    id: 'trig-double-1',
    name: { en: '2× Consecutive Nat 1 Curse', az: 'Dalbadal 2×1 Uğursuzluq' },
    eventType: 'DICE_ROLLED',
    condition: { kind: 'CONSECUTIVE_NAT_ONES', threshold: 2 },
    actions: [
      { kind: 'UNLOCK_ACHIEVEMENT', achievementId: 'ach-double-1' },
      { kind: 'MODIFY_SANITY', amount: -10 },
      { kind: 'SET_EXPRESSION', expression: 'sweat' },
    ],
    oneShot: false,
  },
  {
    id: 'trig-secret-dm',
    name: { en: 'DM Secret Roll Reaction', az: 'Gizli DM Zəri Reaksiyası' },
    eventType: 'DICE_ROLLED',
    condition: { kind: 'SECRET_ROLL_MADE', threshold: 1 },
    actions: [{ kind: 'UNLOCK_ACHIEVEMENT', achievementId: 'ach-secret-dm' }],
    oneShot: true,
  },
  {
    id: 'trig-sanity-fail',
    name: { en: 'Failed % Check Shiver', az: 'Uğursuz % Yoxlaması Titrəyişi' },
    eventType: 'PERCENT_CHECK',
    condition: { kind: 'PERCENT_FAIL', threshold: 1 },
    actions: [
      { kind: 'MODIFY_SANITY', amount: -8 },
      { kind: 'SET_EXPRESSION', expression: 'shocked' },
    ],
    oneShot: false,
  },
  {
    id: 'trig-tree-2',
    name: { en: 'Unlock 2 Ability Nodes', az: '2 Bacarıq Qovşağı Açmaq' },
    eventType: 'NODE_UNLOCKED',
    condition: { kind: 'NODES_UNLOCKED_AT_LEAST', threshold: 2 },
    actions: [
      { kind: 'UNLOCK_ACHIEVEMENT', achievementId: 'ach-tree-awakened' },
      { kind: 'GRANT_ABILITY_POINT', amount: 1 },
    ],
    oneShot: true,
  },
  {
    id: 'trig-map-placed',
    name: { en: 'Map Unrolled on Table 01', az: '1-ci Stola Xəritə Qoyuldu' },
    eventType: 'MAP_PLACED',
    condition: { kind: 'MAP_PLACED_COUNT', threshold: 1 },
    actions: [{ kind: 'UNLOCK_ACHIEVEMENT', achievementId: 'ach-cartographer' }],
    oneShot: true,
  },
];

const ALL_PLAYER_SKILLS = createDefaultSkillCards();

export const DEFAULT_CHARACTERS: TabletopCharacter[] = [
  {
    id: 'char-leya',
    name: 'Leya',
    roleTitle: { en: 'Moonbow Scout', az: 'Ay Kamanlı Kəşfiyyatçı' },
    seatIndex: 0,
    hp: 28,
    maxHp: 28,
    sanity: 88,
    maxSanity: 100,
    digestionProgress: 65,
    sequenceRank: 7,
    level: 4,
    unspentStatPoints: 10,
    pendingStatAllocations: {},
    abilityPoints: 2,
    currency: 90,
    baseDiceStats: { STR: 10, DEX: 16, INT: 13, WIS: 14, LUCK: 15 },
    allocatedDiceStats: {},
    basePhysicalStats: { STRIKE: 105, SPEED: 8.6, RESONANCE: 82 },
    unlockedNodeIds: ['node-root'],
    skillCards: [1, 5, 9, 10, 13, 15].map((i) => ({
      ...ALL_PLAYER_SKILLS[i],
      id: `leya-${ALL_PLAYER_SKILLS[i].id}`,
    })),
    inventoryCards: [
      { ...DEFAULT_GLOBAL_LIBRARY[0], id: 'leya-moonbow', sourceTemplateId: 'lib-moonbow', visibility: 'PERSONAL', isBound: true },
    ],
    appearance: {
      bodyColor: '#14532d',
      cloakColor: '#22c55e',
      skinColor: '#f3caa0',
      hat: 'ranger-hood',
      handItem: 'moonbow',
      expression: 'talking',
    },
  },
  {
    id: 'char-eldar',
    name: 'Eldar',
    roleTitle: { en: 'Tavern Vanguard', az: 'Dəmir Keşikçi' },
    seatIndex: 1,
    hp: 38,
    maxHp: 38,
    sanity: 76,
    maxSanity: 100,
    digestionProgress: 48,
    sequenceRank: 8,
    level: 4,
    unspentStatPoints: 10,
    pendingStatAllocations: {},
    abilityPoints: 2,
    currency: 110,
    baseDiceStats: { STR: 16, DEX: 11, INT: 10, WIS: 12, LUCK: 12 },
    allocatedDiceStats: {},
    basePhysicalStats: { STRIKE: 168, SPEED: 6.8, RESONANCE: 60 },
    unlockedNodeIds: ['node-root'],
    skillCards: [2, 4, 11, 15, 16, 17].map((i) => ({
      ...ALL_PLAYER_SKILLS[i],
      id: `eldar-${ALL_PLAYER_SKILLS[i].id}`,
    })),
    inventoryCards: [
      { ...DEFAULT_GLOBAL_LIBRARY[3], id: 'eldar-blade', sourceTemplateId: 'lib-vanguard-blade', visibility: 'PERSONAL', isBound: true },
    ],
    appearance: {
      bodyColor: '#1e3a8a',
      cloakColor: '#3b82f6',
      skinColor: '#e6b88a',
      hat: 'knight-helm',
      handItem: 'sword',
      expression: 'happy',
    },
  },
  {
    id: 'char-orxan',
    name: 'Orxan',
    roleTitle: { en: 'Veil Archivist', az: 'Duman Arxivçisi' },
    seatIndex: 2,
    hp: 24,
    maxHp: 24,
    sanity: 72,
    maxSanity: 100,
    digestionProgress: 81,
    sequenceRank: 6,
    level: 5,
    unspentStatPoints: 10,
    pendingStatAllocations: {},
    abilityPoints: 2,
    currency: 145,
    baseDiceStats: { STR: 9, DEX: 12, INT: 17, WIS: 15, LUCK: 14 },
    allocatedDiceStats: {},
    basePhysicalStats: { STRIKE: 84, SPEED: 7.1, RESONANCE: 94 },
    unlockedNodeIds: ['node-root'],
    skillCards: [0, 3, 6, 8, 14, 18].map((i) => ({
      ...ALL_PLAYER_SKILLS[i],
      id: `orxan-${ALL_PLAYER_SKILLS[i].id}`,
    })),
    inventoryCards: [
      { ...DEFAULT_GLOBAL_LIBRARY[2], id: 'orxan-lantern', sourceTemplateId: 'lib-sealed-lantern', visibility: 'PERSONAL' },
    ],
    appearance: {
      bodyColor: '#2e1065',
      cloakColor: '#a855f7',
      skinColor: '#f1c79c',
      hat: 'wizard-hat',
      handItem: 'sealed-lantern',
      expression: 'neutral',
    },
  },
  {
    id: 'char-player',
    name: 'Tural (You)',
    roleTitle: { en: 'Crossroads Seeker', az: 'Yolayrıcı İzləyicisi' },
    seatIndex: 3,
    hp: 34,
    maxHp: 34,
    sanity: 84,
    maxSanity: 100,
    digestionProgress: 74,
    sequenceRank: 7,
    level: 5,
    unspentStatPoints: 45, // Starting 45 allocatable stat points!
    pendingStatAllocations: {},
    abilityPoints: 3,
    currency: 120,
    baseDiceStats: { STR: 0, DEX: 0, INT: 0, WIS: 0, LUCK: 0 },
    allocatedDiceStats: { STR: 8, DEX: 10, INT: 9, WIS: 8, LUCK: 10 },
    basePhysicalStats: { STRIKE: 132, SPEED: 7.6, RESONANCE: 85 },
    unlockedNodeIds: [],
    // 20 Pure Skills / Abilities / Passive Traits held in hand as Enchanted Cards
    skillCards: ALL_PLAYER_SKILLS,
    // Strictly Weapons, Sealed Artifacts & Clue Documents stored in Inventory (NEVER in held skill hand!)
    inventoryCards: [
      { ...DEFAULT_GLOBAL_LIBRARY[0], id: 'inst-moonbow-1', sourceTemplateId: 'lib-moonbow', visibility: 'PERSONAL' },
      { ...DEFAULT_GLOBAL_LIBRARY[3], id: 'inst-vanguard-1', sourceTemplateId: 'lib-vanguard-blade', visibility: 'PERSONAL' },
      { ...DEFAULT_GLOBAL_LIBRARY[2], id: 'inst-lantern-1', sourceTemplateId: 'lib-sealed-lantern', visibility: 'PERSONAL' },
      { ...DEFAULT_GLOBAL_LIBRARY[4], id: 'inst-clue-1', sourceTemplateId: 'lib-draft-clue', visibility: 'PERSONAL' },
    ],
    appearance: {
      bodyColor: '#7c2d12',
      cloakColor: '#f59e0b',
      skinColor: '#efc498',
      hat: 'tricorne',
      handItem: 'tankard',
      expression: 'happy',
    },
  },
];

export const DEFAULT_TABLE_MAPS: TableMapPreset[] = [
  { id: 'map-none', name: { en: 'Bare Oak Table (No Map)', az: 'Boş Palıd Masa (Xəritəsiz)' }, kind: 'none' },
  {
    id: 'map-misty-world-2d',
    name: { en: 'Misty Realms Kingdom Map', az: 'Dumanlı Diyarlar Xəritəsi' },
    kind: 'custom-image',
    imageUrl: './maps/misty_realms_world_2d.jpg',
  },
  { id: 'map-parchment', name: { en: 'Whispering Crossroads Parchment', az: 'Yolayrıcı Perqament Xəritəsi' }, kind: 'parchment' },
  { id: 'map-tactical', name: { en: 'Stone Bridge Tactical Grid', az: 'Daş Körpü Taktiki Xəritəsi' }, kind: 'tactical' },
  {
    id: 'map-night-road',
    name: { en: 'Moonlit Night Road Ambush', az: 'Ay İşıqlı Gecə Yolu Xəritəsi' },
    kind: 'night-road',
    imageUrl: './art/night_road_ambush.jpg',
  },
];
