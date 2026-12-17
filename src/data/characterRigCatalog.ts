/**
 * Misty Realms: Living Worlds — Unified Rigged Characters, NPCs, Bosses, Mounts & Modular Gear Catalog
 *
 * Every path uses OpenGame-compliant relative './models/...' URLs verified on disk.
 * All KayKit rigged characters include real socket bones (`handslot.r`, `handslot.l`, `head`, `chest`)
 * so any weapon, shield, staff, spellbook, or ale mug attaches cleanly to their hands in Three.js!
 */

export interface RiggedCharacterAsset {
  readonly id: string;
  readonly role: 'hero' | 'npc-enemy' | 'boss';
  readonly nameAz: string;
  readonly nameEn: string;
  readonly glbUrl: string;
  readonly source: 'kaykit_cc0' | 'meshy_cc0';
  readonly targetHeightMeters: number;
  readonly clipCount: number;
  readonly sockets?: {
    rightHand: string;
    leftHand: string;
    head: string;
    chest: string;
  };
  readonly defaultClips: {
    idle: string;
    walk: string;
    run?: string;
    attack: string;
    spell?: string;
    sit?: string;
    sleep?: string;
    hit?: string;
    death?: string;
    cheer?: string;
    throw?: string;
  };
}

export interface ModularGearAsset {
  readonly id: string;
  readonly slot: 'rightHand' | 'leftHand' | 'back';
  readonly category: 'sword' | 'axe' | 'dagger' | 'ranged' | 'magic' | 'shield' | 'tavern';
  readonly nameAz: string;
  readonly nameEn: string;
  readonly url: string;
}

export const KAYKIT_COMMON_SOCKETS = {
  rightHand: 'handslot.r',
  leftHand: 'handslot.l',
  head: 'head',
  chest: 'chest',
} as const;

export const KAYKIT_HERO_CLIPS = {
  idle: 'Idle',
  walk: 'Walking_A',
  run: 'Running_A',
  attack: '1H_Melee_Attack_Chop',
  spell: 'Spellcast_Shoot',
  sit: 'Sit_Chair_Idle',
  sleep: 'Lie_Idle',
  hit: 'Hit_A',
  death: 'Death_A',
  cheer: 'Cheer',
  throw: 'Throw',
} as const;

export const RIGGED_HEROES: readonly RiggedCharacterAsset[] = [
  {
    id: 'hero-knight',
    role: 'hero',
    nameAz: 'Cəngavər (Rigged · 76 Anim)',
    nameEn: 'Knight (Rigged · 76 Anims)',
    glbUrl: './models/kits/kaykit-adventurers/Knight.glb',
    source: 'kaykit_cc0',
    targetHeightMeters: 1.85,
    clipCount: 76,
    sockets: KAYKIT_COMMON_SOCKETS,
    defaultClips: KAYKIT_HERO_CLIPS,
  },
  {
    id: 'hero-mage',
    role: 'hero',
    nameAz: 'Sehrbaz (Rigged · 76 Anim)',
    nameEn: 'Mage (Rigged · 76 Anims)',
    glbUrl: './models/kits/kaykit-adventurers/Mage.glb',
    source: 'kaykit_cc0',
    targetHeightMeters: 1.82,
    clipCount: 76,
    sockets: KAYKIT_COMMON_SOCKETS,
    defaultClips: { ...KAYKIT_HERO_CLIPS, attack: 'Spellcast_Shoot' },
  },
  {
    id: 'hero-rogue',
    role: 'hero',
    nameAz: 'Kölgə Oğrusu (Rigged · 76 Anim)',
    nameEn: 'Rogue (Rigged · 76 Anims)',
    glbUrl: './models/kits/kaykit-adventurers/Rogue.glb',
    source: 'kaykit_cc0',
    targetHeightMeters: 1.78,
    clipCount: 76,
    sockets: KAYKIT_COMMON_SOCKETS,
    defaultClips: { ...KAYKIT_HERO_CLIPS, attack: 'Dualwield_Melee_Attack_Slice' },
  },
  {
    id: 'hero-rogue-hooded',
    role: 'hero',
    nameAz: 'Kapüşonlu Səyyah (Rigged · 76 Anim)',
    nameEn: 'Hooded Ranger / Rogue (Rigged · 76 Anims)',
    glbUrl: './models/kits/kaykit-adventurers/Rogue_Hooded.glb',
    source: 'kaykit_cc0',
    targetHeightMeters: 1.80,
    clipCount: 76,
    sockets: KAYKIT_COMMON_SOCKETS,
    defaultClips: { ...KAYKIT_HERO_CLIPS, attack: '1H_Ranged_Shoot' },
  },
  {
    id: 'hero-barbarian',
    role: 'hero',
    nameAz: 'Barbar Döyüşçü (Rigged · 76 Anim)',
    nameEn: 'Barbarian Warrior (Rigged · 76 Anims)',
    glbUrl: './models/kits/kaykit-adventurers/Barbarian.glb',
    source: 'kaykit_cc0',
    targetHeightMeters: 1.94,
    clipCount: 76,
    sockets: KAYKIT_COMMON_SOCKETS,
    defaultClips: { ...KAYKIT_HERO_CLIPS, attack: '2H_Melee_Attack_Spin' },
  },
];

export const RIGGED_NPCS_AND_BOSSES: readonly RiggedCharacterAsset[] = [
  // Meshy AI Rigged Bosses & Enemies
  {
    id: 'boss-shadow-spider',
    role: 'boss',
    nameAz: 'Kölgə Hörümçək Bossu (Meshy Rig)',
    nameEn: 'Shadow Spider Boss (Meshy Rig)',
    glbUrl: './models/external/boss_shadow_spider_rigged.glb',
    source: 'meshy_cc0',
    targetHeightMeters: 2.1,
    clipCount: 3,
    defaultClips: { idle: 'Idle', walk: 'Walk', attack: 'Attack_Lunge' },
  },
  {
    id: 'boss-orc-warlord',
    role: 'boss',
    nameAz: 'Ork Sərkərdə Bossu (Meshy Rig)',
    nameEn: 'Skullbound Orc Warlord (Meshy Rig)',
    glbUrl: './models/external/boss_orc_warlord_rigged.glb',
    source: 'meshy_cc0',
    targetHeightMeters: 2.45,
    clipCount: 3,
    defaultClips: { idle: 'Idle', walk: 'Walk', attack: 'Attack_Slash' },
  },
  {
    id: 'enemy-goblin-guardian',
    role: 'npc-enemy',
    nameAz: 'Qoblin Mühafizəçi (Meshy Rig)',
    nameEn: 'Goblin Guardian (Meshy Rig)',
    glbUrl: './models/external/enemy_goblin_guardian_rigged.glb',
    source: 'meshy_cc0',
    targetHeightMeters: 1.45,
    clipCount: 3,
    defaultClips: { idle: 'Idle', walk: 'Walk', attack: 'Attack_Slash' },
  },
  {
    id: 'enemy-chained-skeleton',
    role: 'npc-enemy',
    nameAz: 'Zəncirli Skelet (Meshy Rig)',
    nameEn: 'Chained Skeleton (Meshy Rig)',
    glbUrl: './models/external/enemy_chained_skeleton_rigged.glb',
    source: 'meshy_cc0',
    targetHeightMeters: 1.85,
    clipCount: 3,
    defaultClips: { idle: 'Idle', walk: 'Walk', attack: 'Attack_Slash' },
  },
  // KayKit Rigged Skeletons (95 Clips Each!)
  {
    id: 'npc-skeleton-warrior',
    role: 'npc-enemy',
    nameAz: 'Skelet Döyüşçü (95 Anim)',
    nameEn: 'Skeleton Warrior (95 Anims)',
    glbUrl: './models/kits/kaykit-skeletons/Skeleton_Warrior.glb',
    source: 'kaykit_cc0',
    targetHeightMeters: 1.84,
    clipCount: 95,
    sockets: KAYKIT_COMMON_SOCKETS,
    defaultClips: KAYKIT_HERO_CLIPS,
  },
  {
    id: 'npc-skeleton-mage',
    role: 'npc-enemy',
    nameAz: 'Skelet Sehrbaz (95 Anim)',
    nameEn: 'Skeleton Mage (95 Anims)',
    glbUrl: './models/kits/kaykit-skeletons/Skeleton_Mage.glb',
    source: 'kaykit_cc0',
    targetHeightMeters: 1.82,
    clipCount: 95,
    sockets: KAYKIT_COMMON_SOCKETS,
    defaultClips: { ...KAYKIT_HERO_CLIPS, attack: 'Spellcast_Summon' },
  },
  {
    id: 'npc-skeleton-rogue',
    role: 'npc-enemy',
    nameAz: 'Skelet Oğru (95 Anim)',
    nameEn: 'Skeleton Rogue (95 Anims)',
    glbUrl: './models/kits/kaykit-skeletons/Skeleton_Rogue.glb',
    source: 'kaykit_cc0',
    targetHeightMeters: 1.78,
    clipCount: 95,
    sockets: KAYKIT_COMMON_SOCKETS,
    defaultClips: { ...KAYKIT_HERO_CLIPS, attack: '1H_Melee_Attack_Stab' },
  },
  {
    id: 'npc-skeleton-minion',
    role: 'npc-enemy',
    nameAz: 'Skelet Xidmətçi (95 Anim)',
    nameEn: 'Skeleton Minion (95 Anims)',
    glbUrl: './models/kits/kaykit-skeletons/Skeleton_Minion.glb',
    source: 'kaykit_cc0',
    targetHeightMeters: 1.65,
    clipCount: 95,
    sockets: KAYKIT_COMMON_SOCKETS,
    defaultClips: KAYKIT_HERO_CLIPS,
  },
];

export const MODULAR_WEAPONS_AND_GEAR: readonly ModularGearAsset[] = [
  { id: 'gear-sword-1h', slot: 'rightHand', category: 'sword', nameAz: 'Tək-Əlli Qılınc', nameEn: '1H Longsword', url: './models/kits/kaykit-adventurers/sword_1handed.gltf' },
  { id: 'gear-sword-2h', slot: 'rightHand', category: 'sword', nameAz: 'İki-Əlli Böyük Qılınc', nameEn: '2H Greatsword', url: './models/kits/kaykit-adventurers/sword_2handed_color.gltf' },
  { id: 'gear-axe-1h', slot: 'rightHand', category: 'axe', nameAz: 'Döyüş Baltası', nameEn: '1H Battle Axe', url: './models/kits/kaykit-adventurers/axe_1handed.gltf' },
  { id: 'gear-axe-2h', slot: 'rightHand', category: 'axe', nameAz: 'Ağır İki-Əlli Balta', nameEn: '2H Greataxe', url: './models/kits/kaykit-adventurers/axe_2handed.gltf' },
  { id: 'gear-dagger', slot: 'rightHand', category: 'dagger', nameAz: 'Kölgə Xəncəri', nameEn: 'Shadow Dagger', url: './models/kits/kaykit-adventurers/dagger.gltf' },
  { id: 'gear-crossbow-1h', slot: 'rightHand', category: 'ranged', nameAz: 'Əl Arbaleti', nameEn: 'Hand Crossbow', url: './models/kits/kaykit-adventurers/crossbow_1handed.gltf' },
  { id: 'gear-crossbow-2h', slot: 'rightHand', category: 'ranged', nameAz: 'Ağır Arbalet', nameEn: 'Heavy Crossbow', url: './models/kits/kaykit-adventurers/crossbow_2handed.gltf' },
  { id: 'gear-staff', slot: 'rightHand', category: 'magic', nameAz: 'Arkan Əsa', nameEn: 'Arcane Staff', url: './models/kits/kaykit-adventurers/staff.gltf' },
  { id: 'gear-wand', slot: 'rightHand', category: 'magic', nameAz: 'Sehrli Çubuq', nameEn: 'Magic Wand', url: './models/kits/kaykit-adventurers/wand.gltf' },
  { id: 'gear-spellbook-open', slot: 'leftHand', category: 'magic', nameAz: 'Açıq Qrimuar Kitabı', nameEn: 'Open Spellbook', url: './models/kits/kaykit-adventurers/spellbook_open.gltf' },
  { id: 'gear-shield-round', slot: 'leftHand', category: 'shield', nameAz: 'Dairəvi Qalxan', nameEn: 'Round Shield', url: './models/kits/kaykit-adventurers/shield_round_color.gltf' },
  { id: 'gear-shield-square', slot: 'leftHand', category: 'shield', nameAz: 'Cəngavər Qalxanı', nameEn: 'Knight Heater Shield', url: './models/kits/kaykit-adventurers/shield_square_color.gltf' },
  { id: 'gear-shield-spikes', slot: 'leftHand', category: 'shield', nameAz: 'Tikanlı Qalxan', nameEn: 'Spiked War Shield', url: './models/kits/kaykit-adventurers/shield_spikes_color.gltf' },
  { id: 'gear-shield-badge', slot: 'leftHand', category: 'shield', nameAz: 'Gerbli Kral Qalxanı', nameEn: 'Royal Crest Shield', url: './models/kits/kaykit-adventurers/shield_badge_color.gltf' },
  { id: 'gear-quiver', slot: 'back', category: 'ranged', nameAz: 'Ox Qabı (Sadaq)', nameEn: 'Arrow Quiver', url: './models/kits/kaykit-adventurers/quiver.gltf' },
  { id: 'gear-mug-full', slot: 'leftHand', category: 'tavern', nameAz: 'Köpüklü Pivə Parçı', nameEn: 'Full Ale Mug', url: './models/kits/kaykit-adventurers/mug_full.gltf' },
  { id: 'gear-smokebomb', slot: 'leftHand', category: 'tavern', nameAz: 'Tüstü Bombası', nameEn: 'Rogue Smoke Bomb', url: './models/kits/kaykit-adventurers/smokebomb.gltf' },
  { id: 'gear-skel-blade', slot: 'rightHand', category: 'sword', nameAz: 'Lənətli Skelet Qılıncı', nameEn: 'Cursed Skeleton Blade', url: './models/kits/kaykit-skeletons/Skeleton_Blade.gltf' },
  { id: 'gear-skel-staff', slot: 'rightHand', category: 'magic', nameAz: 'Nekromant Əsası', nameEn: 'Necromancer Staff', url: './models/kits/kaykit-skeletons/Skeleton_Staff.gltf' },
];

export const WORLD_MOUNTS_AND_CARRIAGES = [
  { id: 'mount-ironclad', nameAz: 'Zirehli Döyüş Atı', nameEn: 'Ironclad Warhorse', url: './models/external/horse_ironclad_steed_rigged.glb', heightMeters: 2.1 },
  { id: 'mount-appaloosa', nameAz: 'Kəhər Appaloosa Atı', nameEn: 'Chestnut Appaloosa', url: './models/external/horse_appaloosa_rigged.glb', heightMeters: 2.05 },
  { id: 'mount-midnight', nameAz: 'Gecə Qara Aygırı', nameEn: 'Midnight Stallion', url: './models/external/horse_midnight_stallion.glb', heightMeters: 2.1 },
  { id: 'mount-brown', nameAz: 'Qəhvəyi Səyyah Atı', nameEn: 'Brown Horse', url: './models/external/horse_brown_standing.glb', heightMeters: 2.0 },
  { id: 'mount-bay', nameAz: 'Qonur Duruşlu At', nameEn: 'Standing Bay Horse', url: './models/external/horse_bay_standing.glb', heightMeters: 2.0 },
  { id: 'carriage-spectral', nameAz: 'Kabus Balqabaq Faytonu (★ ÖZ)', nameEn: 'Spectral Pumpkin Carriage (★ OWN)', url: './models/external/carriage_spectral_pumpkin_rigged.glb', heightMeters: 3.1 },
  { id: 'cart-wooden', nameAz: 'Taxta Təchizat Arabası', nameEn: 'Wooden Supply Cart', url: './models/external/prop_wooden_supply_cart.glb', heightMeters: 2.05 },
] as const;
