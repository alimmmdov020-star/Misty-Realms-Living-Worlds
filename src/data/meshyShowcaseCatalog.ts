export type ShowcaseCategory = 'all' | 'characters' | 'buildings' | 'furniture' | 'props';

export type ShowcaseAssetSource = 'meshy_own' | 'meshy_community' | 'blender_custom' | 'local_upload';

export interface ShowcaseModelItem {
  id: string;
  glbUrl: string;
  category: Exclude<ShowcaseCategory, 'all'>;
  source: ShowcaseAssetSource;
  /** Target display height on the 360° turntable pedestal (meters) */
  targetHeightMeters: number;
  /** Recommended camera distance from pedestal center */
  cameraDistance: number;
  /** Featured in the curated X/Twitter Auto-Tour reel */
  featuredInReel?: boolean;
  /** Whether model contains embedded skeletal animation clips */
  rigged?: boolean;
  animClips?: string[];
  /** Optional 2D concept artwork thumbnail for Concept -> 3D showcase */
  conceptThumbUrl?: string;
  name: {
    az: string;
    en: string;
  };
  subtitle: {
    az: string;
    en: string;
  };
  pipelineTag: {
    az: string;
    en: string;
  };
}

export interface MeshyRatioStats {
  total: number;
  meshyCount: number;
  ownMeshyCount: number;
  communityMeshyCount: number;
  blenderCount: number;
  meshyPercent: number;
}

export const SHOWCASE_MODELS: ShowcaseModelItem[] = [
  // =========================================================================
  // HERO SHOWPIECE & BUILDINGS (Meshy 7.5 Multi-View + Custom Blender)
  // =========================================================================
  {
    id: 'tavern-lobby-exterior-hero',
    glbUrl: './models/tavern_lobby_exterior_hero.glb',
    category: 'buildings',
    source: 'meshy_own',
    targetHeightMeters: 2.35,
    cameraDistance: 5.2,
    featuredInReel: true,
    conceptThumbUrl: './concept-3d/blueprints/lobby_tavern_exterior_front.jpg',
    name: {
      az: 'Böyük Taverna Lobbi (Çöl)',
      en: 'Grand Tavern Lobby Exterior',
    },
    subtitle: {
      az: '4-Bucaqlı konseptdən Meshy Multi-View ilə yaradılmış əsas bina',
      en: 'Hero timber-frame tavern forged via Meshy Multi-View pipeline',
    },
    pipelineTag: {
      az: 'Meshy 4-View · Özəl',
      en: 'Meshy 4-View · Own',
    },
  },

  // =========================================================================
  // CHARACTERS, MINIATURES & RIGGED BOSSES / ENEMIES
  // =========================================================================
  {
    id: 'fig-knight-miniature',
    glbUrl: './models/external/fig_knight_miniature.glb',
    category: 'characters',
    source: 'meshy_community',
    targetHeightMeters: 2.1,
    cameraDistance: 4.1,
    featuredInReel: true,
    name: {
      az: 'Aslan Gerbli Cəngavər',
      en: 'Lion Crest Knight',
    },
    subtitle: {
      az: 'Masa II Fiqur & VS Arena qəhrəman miniatürü',
      en: 'Table II Figurine & VS Arena playable hero miniature',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Fiqur',
      en: 'Meshy CC0 · Hero',
    },
  },
  {
    id: 'fig-wizard-miniature',
    glbUrl: './models/external/fig_wizard_miniature.glb',
    category: 'characters',
    source: 'meshy_community',
    targetHeightMeters: 2.1,
    cameraDistance: 4.1,
    featuredInReel: true,
    name: {
      az: 'Sehrli Cadugər Fiquru',
      en: 'Arcane Wizard Miniature',
    },
    subtitle: {
      az: 'Əsalı sehrbaz — Masa II & Masa III komandir fiquru',
      en: 'Staff-wielding arcane caster miniature for tactical battles',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Fiqur',
      en: 'Meshy CC0 · Hero',
    },
  },
  {
    id: 'fig-dragon-miniature',
    glbUrl: './models/external/fig_dragon_miniature.glb',
    category: 'characters',
    source: 'meshy_community',
    targetHeightMeters: 2.15,
    cameraDistance: 4.6,
    featuredInReel: true,
    name: {
      az: 'Bürünc Qanadlı Əjdaha',
      en: 'Bronze Winged Dragon',
    },
    subtitle: {
      az: 'VS Arena final boss fiquru — geniş qanad silueti',
      en: 'Winged bronze dragon miniature for epic arena encounters',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Boss',
      en: 'Meshy CC0 · Boss',
    },
  },
  {
    id: 'boss-shadow-spider-rigged',
    glbUrl: './models/external/boss_shadow_spider_rigged.glb',
    category: 'characters',
    source: 'meshy_community',
    targetHeightMeters: 1.55,
    cameraDistance: 4.4,
    featuredInReel: true,
    rigged: true,
    animClips: ['Idle', 'Walk', 'Attack_Lunge'],
    name: {
      az: 'Kölgə Hörümçək Bossu (Rigged)',
      en: 'Shadow Spider Boss (Rigged)',
    },
    subtitle: {
      az: 'Zindan dərinliklərinin animasiyalı kölgə bossu',
      en: 'Animated dungeon boss with custom procedural combat cycles',
    },
    pipelineTag: {
      az: 'Meshy CC0 + Rig',
      en: 'Meshy CC0 + Rig',
    },
  },
  {
    id: 'enemy-chained-skeleton-rigged',
    glbUrl: './models/external/enemy_chained_skeleton_rigged.glb',
    category: 'characters',
    source: 'meshy_community',
    targetHeightMeters: 2.1,
    cameraDistance: 4.1,
    featuredInReel: true,
    rigged: true,
    animClips: ['Idle', 'Walk', 'Attack_Slash'],
    name: {
      az: 'Zəncirli Zindan Skeleti (Rigged)',
      en: 'Chained Dungeon Skeleton',
    },
    subtitle: {
      az: 'Canlı qılınc zərbəsi (Attack_Slash) animasiyalı düşmən',
      en: 'Rigged dungeon undead warrior with Idle, Walk & Slash clips',
    },
    pipelineTag: {
      az: 'Meshy CC0 + Rig',
      en: 'Meshy CC0 + Rig',
    },
  },
  {
    id: 'enemy-goblin-guardian-rigged',
    glbUrl: './models/external/enemy_goblin_guardian_rigged.glb',
    category: 'characters',
    source: 'meshy_community',
    targetHeightMeters: 1.85,
    cameraDistance: 3.9,
    featuredInReel: true,
    rigged: true,
    animClips: ['Idle', 'Walk', 'Attack_Slash'],
    name: {
      az: 'Zindan Qoblin Gözətçisi (Rigged)',
      en: 'Dungeon Goblin Guardian',
    },
    subtitle: {
      az: 'Taverna zirzəmisinin qoblin keşikçisi — tam rigli',
      en: 'Animated goblin skirmisher rigged for dungeon & arena fights',
    },
    pipelineTag: {
      az: 'Meshy CC0 + Rig',
      en: 'Meshy CC0 + Rig',
    },
  },

  // =========================================================================
  // INTERIOR SHELL (Architecture)
  // =========================================================================
  {
    id: 'tavern-lobby-interior-shell',
    glbUrl: './models/tavern_lobby_interior_shell.glb',
    category: 'buildings',
    source: 'blender_custom',
    targetHeightMeters: 2.15,
    cameraDistance: 5.8,
    conceptThumbUrl: './concept-3d/blueprints/blueprint_tavern_interior_furnished.jpg',
    name: {
      az: 'Taverna Daxili Zal Gövdəsi',
      en: 'Tavern Interior Hall Shell',
    },
    subtitle: {
      az: 'İki mərtəbəli taxta balkon və daş divarlı interyer səhnəsi',
      en: 'Two-story timber balcony & stone hearth architectural shell',
    },
    pipelineTag: {
      az: 'Blender · Memarlıq',
      en: 'Blender · Architecture',
    },
  },

  // =========================================================================
  // TAVERN FURNITURE (Meshy Own + Blender PBR)
  // =========================================================================
  {
    id: 'tavern-dm-throne',
    glbUrl: './models/tavern_dm_throne.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 2.05,
    cameraDistance: 4.1,
    featuredInReel: true,
    conceptThumbUrl: './concept-3d/tavern/tavern_dm_throne.jpg',
    name: {
      az: 'DM Oyma Palıd Taxtı',
      en: 'Carved Oak DM Throne',
    },
    subtitle: {
      az: 'Oyun Aparıcısı üçün qırmızı məxmərli baş taxt',
      en: 'High-backed Dungeon Master oak throne with crimson upholstery',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-fireplace',
    glbUrl: './models/tavern_fireplace.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 2.15,
    cameraDistance: 4.4,
    featuredInReel: true,
    conceptThumbUrl: './concept-3d/tavern/tavern_fireplace.jpg',
    name: {
      az: 'Böyük Daş Kamin',
      en: 'Grand Stone Hearth',
    },
    subtitle: {
      az: 'Tavernanın isti mərkəzi — oyma daş və taxta rəf',
      en: 'Centerpiece tavern hearth sculpted from concept to 3D GLB',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-bar-counter',
    glbUrl: './models/tavern_bar_counter.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 1.5,
    cameraDistance: 4.5,
    featuredInReel: true,
    conceptThumbUrl: './concept-3d/tavern/tavern_bar_counter.jpg',
    name: {
      az: 'Taverna Bar Piştaxtası',
      en: 'Tavern Bar Counter',
    },
    subtitle: {
      az: 'Barmenin içki süzüb hekayə danışdığı əsas bar masası',
      en: 'Heavy oak barkeep counter with carved apron panels',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-table-round',
    glbUrl: './models/tavern_table_round.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 1.3,
    cameraDistance: 4.0,
    conceptThumbUrl: './concept-3d/tavern/tavern_table_round.jpg',
    name: {
      az: 'Dairəvi Hekayə Masası',
      en: 'Round Story Table',
    },
    subtitle: {
      az: 'Masa I — kartlar və zər atışı üçün dairəvi palıd masa',
      en: 'Table I round oak gaming table for cards & dice sessions',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-table-long',
    glbUrl: './models/tavern_table_long.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 1.2,
    cameraDistance: 4.7,
    conceptThumbUrl: './concept-3d/tavern/tavern_table_long.jpg',
    name: {
      az: 'Uzun Taktiki Masa',
      en: 'Long Tactical Banquet Table',
    },
    subtitle: {
      az: 'Masa II — 3D miniatür fiqurlar və VS arena döyüş masası',
      en: 'Table II long oak battle map table for miniature skirmishes',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-chair',
    glbUrl: './models/tavern_chair.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 1.6,
    cameraDistance: 3.6,
    conceptThumbUrl: './concept-3d/tavern/tavern_chair.jpg',
    name: {
      az: 'Palıd Taverna Stulu',
      en: 'Oak Tavern Chair',
    },
    subtitle: {
      az: 'Hər masanın ətrafına düzülən klassik oyma stul',
      en: 'Sturdy medieval timber chair used around all gaming tables',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-bed',
    glbUrl: './models/tavern_bed.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 1.35,
    cameraDistance: 4.5,
    conceptThumbUrl: './concept-3d/tavern/tavern_bed.jpg',
    name: {
      az: 'Üst Mərtəbə İstirahət Yatağı',
      en: 'Upstairs Inn Rest Bed',
    },
    subtitle: {
      az: '2-ci mərtəbə otaqları üçün uzun istirahət çarpayısı',
      en: 'Second-floor tavern inn bed for Long Rest recovery',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-backbar-shelf',
    glbUrl: './models/tavern_backbar_shelf.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 2.05,
    cameraDistance: 4.3,
    conceptThumbUrl: './concept-3d/tavern/bookshelf_filled.jpg',
    name: {
      az: 'Bar Arxası İçki & Kitab Rəfi',
      en: 'Backbar Bottle & Tome Shelf',
    },
    subtitle: {
      az: 'İksir şüşələri və içki çəlləkləri üçün böyük taxta rəf',
      en: 'Tall tavern shelf displaying bottles, mugs, and ancient tomes',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-iron-chandelier',
    glbUrl: './models/tavern_iron_chandelier.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 1.5,
    cameraDistance: 4.2,
    name: {
      az: 'Döymə Dəmir Çilçıraq',
      en: 'Wrought-Iron Chandelier',
    },
    subtitle: {
      az: 'Taverna tavanından asılan şamlı dəmir çilçıraq',
      en: 'Suspended wrought-iron wheel chandelier with warm wax candles',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-wall-lantern',
    glbUrl: './models/tavern_wall_lantern.glb',
    category: 'furniture',
    source: 'meshy_own',
    targetHeightMeters: 1.5,
    cameraDistance: 3.5,
    conceptThumbUrl: './concept-3d/modular/wall_sconce_lantern_unlit.jpg',
    name: {
      az: 'Divar Fənəri (Bürünc)',
      en: 'Brass Wall Sconce Lantern',
    },
    subtitle: {
      az: 'Dəhliz və divarlar üçün bürünc asma fənər',
      en: 'Forged iron-and-brass wall sconce lantern for tavern halls',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },

  // =========================================================================
  // PROPS, RELICS & TAVERN LOOT
  // =========================================================================
  {
    id: 'tavern-armor-stand',
    glbUrl: './models/tavern_armor_stand.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 2.1,
    cameraDistance: 4.0,
    featuredInReel: true,
    name: {
      az: 'Cəngavər Zireh Dayağı',
      en: 'Knight Plate Armor Stand',
    },
    subtitle: {
      az: 'Giriş zalını qoruyan tam polad cəngavər zirehi',
      en: 'Display stand holding polished medieval knight plate armor',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Rekvizit',
      en: 'Meshy CC0 · Prop',
    },
  },
  {
    id: 'tavern-weapon-rack',
    glbUrl: './models/tavern_weapon_rack.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.9,
    cameraDistance: 4.0,
    name: {
      az: 'Silah & Qılınc Rəfi',
      en: 'Rustic Weapon Rack',
    },
    subtitle: {
      az: 'Qılınclar, baltalar və nizələr üçün taxta silah dayağı',
      en: 'Timber armory rack stocked with medieval swords and polearms',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Rekvizit',
      en: 'Meshy CC0 · Prop',
    },
  },
  {
    id: 'prop-arcane-crystals',
    glbUrl: './models/external/prop_arcane_crystals.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.6,
    cameraDistance: 3.6,
    featuredInReel: true,
    name: {
      az: 'Sehrli Arkan Kristalları',
      en: 'Arcane Mana Crystals',
    },
    subtitle: {
      az: 'Masa III Canlı Dünya portalı üçün işıqlı kristal klasteri',
      en: 'Glowing arcane crystal cluster used in Table III world magic',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Sehr',
      en: 'Meshy CC0 · Arcane',
    },
  },
  {
    id: 'prop-treasure-chest-gold',
    glbUrl: './models/external/prop_treasure_chest_gold.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.4,
    cameraDistance: 3.8,
    featuredInReel: true,
    conceptThumbUrl: './concept-3d/props/wooden_chest.jpg',
    name: {
      az: 'Qızıl Xəzinə Sandığı',
      en: 'Gold Treasure Chest',
    },
    subtitle: {
      az: 'Zindan qələbəsindən sonra açılan qızıl dolu qənimət sandığı',
      en: 'Overflowing gold loot chest awarded after dungeon boss clears',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Qənimət',
      en: 'Meshy CC0 · Loot',
    },
  },
  {
    id: 'prop-spellbook-leather-tome',
    glbUrl: './models/external/prop_spellbook_leather_tome.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.1,
    cameraDistance: 3.4,
    name: {
      az: 'Dəri Cildli Sehr Kitabı',
      en: 'Leather Arcane Spellbook',
    },
    subtitle: {
      az: 'DM və Sehrli Dünya qeydləri üçün qədim cildli kitab',
      en: 'Metal-clasped leather grimoire for spells and DM lore notes',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Relik',
      en: 'Meshy CC0 · Relic',
    },
  },
  {
    id: 'prop-jeweled-chalice',
    glbUrl: './models/external/prop_jeweled_chalice.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.5,
    cameraDistance: 3.4,
    name: {
      az: 'Qaşlı Qızıl Qədəh',
      en: 'Jeweled Golden Chalice',
    },
    subtitle: {
      az: 'Kral ziyafəti və nadir relik tapşırıqları üçün qızıl qədəh',
      en: 'Ornate gem-studded chalice for royal banquet & relic quests',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Relik',
      en: 'Meshy CC0 · Relic',
    },
  },
  {
    id: 'prop-purple-potion-flask',
    glbUrl: './models/external/prop_purple_potion_flask.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.5,
    cameraDistance: 3.3,
    name: {
      az: 'Bənövşəyi Mana İksiri',
      en: 'Violet Mana Potion Flask',
    },
    subtitle: {
      az: 'Barmen və əlkimyaçının gizli mana şüşəsi',
      en: 'Corked alchemist flask filled with shimmering arcane elixir',
    },
    pipelineTag: {
      az: 'Meshy CC0 · İksir',
      en: 'Meshy CC0 · Alchemy',
    },
  },
  {
    id: 'prop-tabletop-hourglass',
    glbUrl: './models/external/prop_tabletop_hourglass.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.55,
    cameraDistance: 3.4,
    name: {
      az: 'Masaüstü Qum Saatı',
      en: 'Brass Tabletop Hourglass',
    },
    subtitle: {
      az: 'Növbə vaxtı və ritual taymeri üçün bürünc qum saatı',
      en: 'Antique brass hourglass for timed encounters & rituals',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Rekvizit',
      en: 'Meshy CC0 · Prop',
    },
  },
  {
    id: 'prop-ancient-scroll',
    glbUrl: './models/external/prop_ancient_scroll.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.15,
    cameraDistance: 3.4,
    name: {
      az: 'Qədim Perqament Bükümü',
      en: 'Ancient Wax-Sealed Scroll',
    },
    subtitle: {
      az: 'Gizli tapşırıq məktubları və xəritə əmrləri',
      en: 'Rolled parchment quest decree for DM hand-outs',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Relik',
      en: 'Meshy CC0 · Relic',
    },
  },
  {
    id: 'ale-tankard',
    glbUrl: './models/ale_tankard.glb',
    category: 'props',
    source: 'meshy_own',
    targetHeightMeters: 1.45,
    cameraDistance: 3.4,
    conceptThumbUrl: './concept-3d/drinks/ale_tankard.jpg',
    name: {
      az: 'Köpüklü Pivə Parçası',
      en: 'Foaming Ale Tankard',
    },
    subtitle: {
      az: 'Taverna qonaqlarına barmenin təqdim etdiyi klassik parça',
      en: 'Banded oak-and-pewter tavern mug topped with golden ale',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'tavern-candlestick',
    glbUrl: './models/tavern_candlestick.glb',
    category: 'props',
    source: 'meshy_own',
    targetHeightMeters: 1.5,
    cameraDistance: 3.3,
    conceptThumbUrl: './concept-3d/props/brass_candlestick.jpg',
    name: {
      az: 'Bürünc Masa Şamdanı',
      en: 'Brass Table Candlestick',
    },
    subtitle: {
      az: 'Hər oyun masasını işıqlandıran isti şam dayağı',
      en: 'Aged brass candlestick illuminating tabletop cards & maps',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'wooden-barrel',
    glbUrl: './models/wooden_barrel.glb',
    category: 'props',
    source: 'meshy_own',
    targetHeightMeters: 1.55,
    cameraDistance: 3.5,
    conceptThumbUrl: './concept-3d/props/wooden_barrel.jpg',
    name: {
      az: 'Dəmir Çəmbərli Şərab Çəlləyi',
      en: 'Iron-Bound Wine Barrel',
    },
    subtitle: {
      az: 'Taverna zirzəmisi və bar kənarı üçün palıd çəllək',
      en: 'Heavy oak barrel strapped with riveted dark iron hoops',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'wooden-chest',
    glbUrl: './models/wooden_chest.glb',
    category: 'props',
    source: 'meshy_own',
    targetHeightMeters: 1.35,
    cameraDistance: 3.7,
    conceptThumbUrl: './concept-3d/props/wooden_chest.jpg',
    name: {
      az: 'Bağlı Taxta Sandıq',
      en: 'Reinforced Wooden Chest',
    },
    subtitle: {
      az: 'Bütöv və qırıla bilən versiyalı əsas qənimət sandığı',
      en: 'Iron-banded dungeon chest with matching destructible variant',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'wooden-chest-broken',
    glbUrl: './models/wooden_chest_broken.glb',
    category: 'props',
    source: 'meshy_own',
    targetHeightMeters: 1.2,
    cameraDistance: 3.8,
    conceptThumbUrl: './concept-3d/props/wooden_chest.jpg',
    name: {
      az: 'Qırılmış Sandıq (Destructible)',
      en: 'Smashed Chest (Destructible)',
    },
    subtitle: {
      az: 'Döyüş zamanı sındırıldıqdan sonrakı dağılmış 3D vəziyyət',
      en: 'Post-impact splintered loot chest state for combat arenas',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'wooden-crate',
    glbUrl: './models/wooden_crate.glb',
    category: 'props',
    source: 'meshy_own',
    targetHeightMeters: 1.4,
    cameraDistance: 3.5,
    conceptThumbUrl: './concept-3d/props/wooden_crate.jpg',
    name: {
      az: 'Təchizat Taxta Yeşiyi',
      en: 'Wooden Supply Crate',
    },
    subtitle: {
      az: 'Anbar və arena sipəri üçün möhkəm taxta yeşik',
      en: 'Reinforced supply crate for tavern storage and tactical cover',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'wooden-crate-broken',
    glbUrl: './models/wooden_crate_broken.glb',
    category: 'props',
    source: 'meshy_own',
    targetHeightMeters: 1.15,
    cameraDistance: 3.7,
    conceptThumbUrl: './concept-3d/props/wooden_crate.jpg',
    name: {
      az: 'Dağılmış Yeşik (Destructible)',
      en: 'Smashed Crate (Destructible)',
    },
    subtitle: {
      az: 'Qılınc və ya sehr zərbəsindən parçalanmış yeşik',
      en: 'Destroyed crate debris mesh after weapon or spell impact',
    },
    pipelineTag: {
      az: 'Meshy · Özəl PBR',
      en: 'Meshy · Own PBR',
    },
  },
  {
    id: 'prop-herbal-market-stand',
    glbUrl: './models/external/prop_herbal_market_stand.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 2.0,
    cameraDistance: 4.5,
    name: {
      az: 'Bitki & İksir Bazar Piştaxtası',
      en: 'Herbalist Market Stand',
    },
    subtitle: {
      az: 'Kənd meydanı və xarici səhnə üçün satıcı stendi',
      en: 'Outdoor village market stall stocked with herbs and wares',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Dünya',
      en: 'Meshy CC0 · World',
    },
  },
  {
    id: 'prop-wooden-supply-cart',
    glbUrl: './models/external/prop_wooden_supply_cart.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.6,
    cameraDistance: 4.6,
    name: {
      az: 'Taxta Təchizat Arabası',
      en: 'Wooden Supply Cart',
    },
    subtitle: {
      az: 'Taverna həyəti və karvan yolları üçün 2 təkərli araba',
      en: 'Two-wheeled medieval merchant cart for courtyard & road maps',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Dünya',
      en: 'Meshy CC0 · World',
    },
  },
  // =========================================================================
  // NEW MESHY CC0 VILLAGE SHOPS, QUALITY POTIONS & INTERIOR FURNITURE
  // =========================================================================
  {
    id: 'bldg-old-forge',
    glbUrl: './models/external/bldg_old_forge.glb',
    category: 'buildings',
    source: 'meshy_community',
    targetHeightMeters: 2.35,
    cameraDistance: 5.1,
    featuredInReel: true,
    name: {
      az: 'Köhnə Dəmirçi Emalatxanası',
      en: 'Old Blacksmith Forge',
    },
    subtitle: {
      az: 'Başlanğıc kənd meydanı üçün stilizə dəmirçi binası',
      en: 'Stylized medieval blacksmith forge building for Chunk (0,0) village',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Bina',
      en: 'Meshy CC0 · Building',
    },
  },
  {
    id: 'bldg-merchant-cottage',
    glbUrl: './models/external/bldg_merchant_cottage.glb',
    category: 'buildings',
    source: 'meshy_community',
    targetHeightMeters: 2.35,
    cameraDistance: 5.0,
    featuredInReel: true,
    name: {
      az: 'Tacir & Zərgər Dükanı',
      en: 'Cozy Merchant & Jeweler Cottage',
    },
    subtitle: {
      az: 'Orta əsr bazar kənd evi — ticarət və zərgər nöqtəsi',
      en: 'Cozy medieval market cottage for village trade and jeweler NPCs',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Bina',
      en: 'Meshy CC0 · Building',
    },
  },
  {
    id: 'bldg-hearthstone-inn',
    glbUrl: './models/external/bldg_hearthstone_inn.glb',
    category: 'buildings',
    source: 'meshy_community',
    targetHeightMeters: 2.35,
    cameraDistance: 5.1,
    name: {
      az: 'Ocaqbaşı Kənd Evi',
      en: 'Hearthstone Village House',
    },
    subtitle: {
      az: 'Daş və taxta fasadlı orta əsr yaşayış/qonaq evi',
      en: 'Half-timber medieval village house & traveler inn',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Bina',
      en: 'Meshy CC0 · Building',
    },
  },
  {
    id: 'tavern-alchemist-shelf',
    glbUrl: './models/external/tavern_alchemist_shelf.glb',
    category: 'furniture',
    source: 'meshy_community',
    targetHeightMeters: 2.25,
    cameraDistance: 4.4,
    featuredInReel: true,
    name: {
      az: 'Əlkimya & Taverna İçki Rəfi',
      en: "Alchemist's Backbar Bottle Shelf",
    },
    subtitle: {
      az: 'Barmen arxa divarı üçün real şüşə iksirlər və taxta şkaf',
      en: 'Hand-crafted timber apothecary & bottle shelf replacing neon props',
    },
    pipelineTag: {
      az: 'Meshy CC0 · İnteryer',
      en: 'Meshy CC0 · Interior',
    },
  },
  {
    id: 'prop-alchemist-workbench',
    glbUrl: './models/external/prop_alchemist_workbench.glb',
    category: 'furniture',
    source: 'meshy_community',
    targetHeightMeters: 1.95,
    cameraDistance: 4.3,
    name: {
      az: 'Əlkimyaçı İş Masası',
      en: "Alchemist's Workshop Bench",
    },
    subtitle: {
      az: 'İksir hazırlama və ev içi dekorasiya üçün tam dəzgah',
      en: 'Detailed alchemy workbench & potion craft station for interiors',
    },
    pipelineTag: {
      az: 'Meshy CC0 · İnteryer',
      en: 'Meshy CC0 · Interior',
    },
  },
  {
    id: 'prop-wooden-bar-stool',
    glbUrl: './models/external/prop_wooden_bar_stool.glb',
    category: 'furniture',
    source: 'meshy_community',
    targetHeightMeters: 1.65,
    cameraDistance: 3.7,
    name: {
      az: 'Taxta Bar Stulu',
      en: 'Saddle-Seat Wooden Bar Stool',
    },
    subtitle: {
      az: 'Taverna L-Bar önü üçün oyma taxta stul',
      en: 'Carved wooden bar stool lined in front of the tavern bar counter',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Mebel',
      en: 'Meshy CC0 · Furniture',
    },
  },
  {
    id: 'prop-crimson-elixir',
    glbUrl: './models/external/prop_crimson_elixir.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.55,
    cameraDistance: 3.6,
    featuredInReel: true,
    name: {
      az: 'Qırmızı Sağlamlıq İksiri',
      en: 'Corked Crimson Elixir Flask',
    },
    subtitle: {
      az: 'Tıxaclı yaqut şüşəli yüksək detallı HP iksiri',
      en: 'High-detail corked ruby glass health elixir flask for bar & tables',
    },
    pipelineTag: {
      az: 'Meshy CC0 · İksir',
      en: 'Meshy CC0 · Elixir',
    },
  },
  {
    id: 'prop-potion-bottle-ornate',
    glbUrl: './models/external/prop_potion_bottle_ornate.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.55,
    cameraDistance: 3.6,
    name: {
      az: 'Bəzəkli İksir Şüşəsi',
      en: 'Ornate Potion Bottle',
    },
    subtitle: {
      az: 'Taverna barı və sehrbaz rəfləri üçün bəzəkli şüşə',
      en: 'Ornamental fantasy potion bottle for bar counters and shelves',
    },
    pipelineTag: {
      az: 'Meshy CC0 · İksir',
      en: 'Meshy CC0 · Potion',
    },
  },
  {
    id: 'prop-blacksmith-anvil',
    glbUrl: './models/external/prop_blacksmith_anvil.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.55,
    cameraDistance: 3.8,
    name: {
      az: 'Dəmirçi Örsü',
      en: "Blacksmith's Heavy Anvil",
    },
    subtitle: {
      az: 'Dəmirçi emalatxanası və silah döymə stansiyası üçün örs',
      en: 'Heavy forged iron anvil mounted on an oak stump outside the Forge',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Dəmirçi',
      en: 'Meshy CC0 · Forge',
    },
  },
  {
    id: 'prop-iron-cauldron',
    glbUrl: './models/external/prop_iron_cauldron.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.5,
    cameraDistance: 3.7,
    name: {
      az: 'Qədim Dəmir Qazan',
      en: 'Ancient Iron Cauldron',
    },
    subtitle: {
      az: 'Taverna kamini və dəmirçi həyəti üçün çuqun qazan',
      en: 'Cast-iron hearth & brewing cauldron for tavern fireplace & forge',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Kamin',
      en: 'Meshy CC0 · Hearth',
    },
  },
  // =========================================================================
  // NEW MESHY MODE 2 BATTLE ARENAS, MOUNTS & OWN SPECTRAL CARRIAGE
  // =========================================================================
  {
    id: 'carriage-spectral-pumpkin',
    glbUrl: './models/external/carriage_spectral_pumpkin_rigged.glb',
    category: 'props',
    source: 'meshy_own',
    targetHeightMeters: 2.15,
    cameraDistance: 5.0,
    featuredInReel: true,
    name: {
      az: 'Kabus Balqabaq Faytonu',
      en: 'Spectral Pumpkin Carriage',
    },
    subtitle: {
      az: 'Misty Realms üçün özəl hazırlanmış fentezi karvan arabası',
      en: 'Original custom-forged dark-fantasy carriage for Mode 3 Living World',
    },
    pipelineTag: {
      az: 'Meshy · Özəl',
      en: 'Meshy · Own',
    },
  },
  {
    id: 'arena-gladiator-stone',
    glbUrl: './models/external/arena_gladiator_stone.glb',
    category: 'buildings',
    source: 'meshy_community',
    targetHeightMeters: 2.2,
    cameraDistance: 5.4,
    featuredInReel: true,
    name: {
      az: 'Qladiator Daş Arenası',
      en: 'Sunlit Gladiator Arena',
    },
    subtitle: {
      az: 'Masa II növbəli taktiki VS döyüş arenası',
      en: 'Table II turn-based tactical stone gladiator battle arena',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Arena',
      en: 'Meshy CC0 · Arena',
    },
  },
  {
    id: 'arena-molten-throne',
    glbUrl: './models/external/arena_molten_throne.glb',
    category: 'buildings',
    source: 'meshy_community',
    targetHeightMeters: 2.2,
    cameraDistance: 5.4,
    featuredInReel: true,
    name: {
      az: 'Lava Taxtı Arenası',
      en: 'Molten Throne Lava Arena',
    },
    subtitle: {
      az: 'Vulkanik lava və obsidian sütunlu boss arenası',
      en: 'Dark volcanic lava pit boss battle arena for Table II',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Arena',
      en: 'Meshy CC0 · Arena',
    },
  },
  {
    id: 'arena-crystal-sanctuary',
    glbUrl: './models/external/arena_crystal_sanctuary.glb',
    category: 'buildings',
    source: 'meshy_community',
    targetHeightMeters: 2.2,
    cameraDistance: 5.4,
    name: {
      az: 'Kristal Məbəd Arenası',
      en: 'Crystal Grove Sanctuary Arena',
    },
    subtitle: {
      az: 'Qədim daş xarabalıq və parlayan kristal döyüş meydanı',
      en: 'Ancient crystal ruins tactical sanctuary arena for Table II',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Arena',
      en: 'Meshy CC0 · Arena',
    },
  },
  {
    id: 'arena-inferno-colosseum',
    glbUrl: './models/external/arena_inferno_colosseum.glb',
    category: 'buildings',
    source: 'meshy_community',
    targetHeightMeters: 2.2,
    cameraDistance: 5.5,
    name: {
      az: 'Cəhənnəm Kolizeyi',
      en: 'Inferno Colosseum Stadium',
    },
    subtitle: {
      az: 'Epik final boss döyüşləri üçün nəhəng kolizey arenası',
      en: 'Grand dark-fantasy colosseum arena for epic boss showdowns',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Arena',
      en: 'Meshy CC0 · Arena',
    },
  },
  {
    id: 'horse-ironclad-steed',
    glbUrl: './models/external/horse_ironclad_steed_rigged.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.95,
    cameraDistance: 4.3,
    featuredInReel: true,
    name: {
      az: 'Zirehli Döyüş Atı',
      en: 'Ironclad Warhorse Steed',
    },
    subtitle: {
      az: 'Mod 3 açıq dünya minik və karvan sistemi üçün yəhərli at',
      en: 'Saddled armored steed for Mode 3 open-world mounts & caravans',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Minik',
      en: 'Meshy CC0 · Mount',
    },
  },
  {
    id: 'horse-appaloosa',
    glbUrl: './models/external/horse_appaloosa_rigged.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.95,
    cameraDistance: 4.3,
    name: {
      az: 'Kəhər Appaloosa Atı',
      en: 'Chestnut Appaloosa Horse',
    },
    subtitle: {
      az: 'Kənd axırları və səyyah marşrutları üçün stilizə at',
      en: 'Stylized spotted chestnut horse for villages & travel roads',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Minik',
      en: 'Meshy CC0 · Mount',
    },
  },
  {
    id: 'horse-midnight-stallion',
    glbUrl: './models/external/horse_midnight_stallion.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.95,
    cameraDistance: 4.3,
    name: {
      az: 'Gecə Qara Aygırı',
      en: 'Midnight Majesty Stallion',
    },
    subtitle: {
      az: 'Qara cəngavər və qaranlıq karvan üçün əzəmətli ayğır',
      en: 'Dark stallion mount for twilight riders and fantasy stables',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Minik',
      en: 'Meshy CC0 · Mount',
    },
  },
  {
    id: 'horse-brown-standing',
    glbUrl: './models/external/horse_brown_standing.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.95,
    cameraDistance: 4.3,
    name: {
      az: 'Qəhvəyi Səyyah Atı',
      en: 'Standing Brown Horse',
    },
    subtitle: {
      az: 'Taverna həyəti və rigləməyə hazır təmiz duruşlu at',
      en: 'Clean standing brown horse ready for tavern stables & rigging',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Minik',
      en: 'Meshy CC0 · Mount',
    },
  },
  {
    id: 'horse-bay-standing',
    glbUrl: './models/external/horse_bay_standing.glb',
    category: 'props',
    source: 'meshy_community',
    targetHeightMeters: 1.95,
    cameraDistance: 4.3,
    name: {
      az: 'Qonur Duruşlu At',
      en: 'Standing Bay Horse',
    },
    subtitle: {
      az: 'Kənd meydanı və yük arabaları üçün klassik qonur at',
      en: 'Classic bay horse for medieval village stables and wagons',
    },
    pipelineTag: {
      az: 'Meshy CC0 · Minik',
      en: 'Meshy CC0 · Mount',
    },
  },
];

export type ShowcaseSourceFilter = 'all' | 'meshy' | 'meshy_own' | 'meshy_community';

export function isOwnMeshyModel(item: ShowcaseModelItem): boolean {
  return item.source === 'meshy_own';
}

export function filterShowcaseModels(
  models: ShowcaseModelItem[],
  category: ShowcaseCategory,
  searchQuery = '',
  onlyMeshy = false,
  sourceFilter: ShowcaseSourceFilter = 'all'
): ShowcaseModelItem[] {
  const q = searchQuery.trim().toLowerCase();
  return models.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (onlyMeshy && item.source !== 'meshy_own' && item.source !== 'meshy_community') {
      return false;
    }
    if (sourceFilter === 'meshy' && item.source !== 'meshy_own' && item.source !== 'meshy_community') {
      return false;
    }
    if (sourceFilter === 'meshy_own' && item.source !== 'meshy_own') {
      return false;
    }
    if (sourceFilter === 'meshy_community' && item.source !== 'meshy_community') {
      return false;
    }
    if (!q) return true;
    return (
      item.name.az.toLowerCase().includes(q) ||
      item.name.en.toLowerCase().includes(q) ||
      item.subtitle.az.toLowerCase().includes(q) ||
      item.subtitle.en.toLowerCase().includes(q) ||
      item.pipelineTag.en.toLowerCase().includes(q) ||
      item.pipelineTag.az.toLowerCase().includes(q)
    );
  });
}

export function getShowcaseCategoryCounts(
  models: ShowcaseModelItem[]
): Record<ShowcaseCategory, number> {
  const counts: Record<ShowcaseCategory, number> = {
    all: models.length,
    characters: 0,
    buildings: 0,
    furniture: 0,
    props: 0,
  };
  for (const m of models) {
    counts[m.category] += 1;
  }
  return counts;
}

export function computeMeshyRatioStats(models: ShowcaseModelItem[]): MeshyRatioStats {
  const total = models.length;
  let ownMeshyCount = 0;
  let communityMeshyCount = 0;
  let blenderCount = 0;

  for (const m of models) {
    if (m.source === 'meshy_own') ownMeshyCount += 1;
    else if (m.source === 'meshy_community') communityMeshyCount += 1;
    else if (m.source === 'blender_custom') blenderCount += 1;
  }

  const meshyCount = ownMeshyCount + communityMeshyCount;
  const meshyPercent = total > 0 ? Math.round((meshyCount / total) * 100) : 0;

  return {
    total,
    meshyCount,
    ownMeshyCount,
    communityMeshyCount,
    blenderCount,
    meshyPercent,
  };
}

export function stepShowcaseIndex(current: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  const normalized = ((current + delta) % total + total) % total;
  return normalized;
}

export function getFeaturedReelModels(models: ShowcaseModelItem[]): ShowcaseModelItem[] {
  const featured = models.filter((m) => m.featuredInReel);
  return featured.length > 0 ? featured : models;
}
