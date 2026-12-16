import { Language } from '../store/useLandingStore';
import type { AssetLicenseSource } from '../engine/modularBuilding';

export interface MeshyAssetItem {
  id: string;
  fileName: string;
  zone: 'Tavern' | 'Table 1' | 'Table 2' | 'Table 3';
  polyBudget: string;
  rigged?: boolean;
  /** Origin & license tracker for Game Jam vs Steam commercial separation */
  source: AssetLicenseSource;
  licenseNote?: string;
  name: Record<Language, string>;
  visualNote: Record<Language, string>;
  meshyPrompt: string;
}

export const meshyAssetCatalog: MeshyAssetItem[] = [
  {
    id: 'timber-lobby-master',
    fileName: 'timber_lobby_master.glb',
    zone: 'Tavern',
    polyBudget: '478.5k polys (100% untouched original, 17 named meshes)',
    source: 'own_private',
    licenseNote: '100% original untouched Timber-Lobby.glb master tavern shell (exterior + interior + 7 separate door meshes)',
    name: {
      en: 'Grand Timber-Lobby Master Tavern (Unified Exterior + Interior)',
      az: 'Böyük Timber-Lobby Master Taverna (Vahid Çöl + İçəri Bina)',
    },
    visualNote: {
      en: '15.0x20.4m full-fidelity master tavern with turned baluster staircase, 2F gallery, 5 enclosed rooms, front double doors, porch, stone chimney slot, and king-post trusses.',
      az: '15.0x20.4m tam orijinal master taverna: oymalı məhəccərli pilləkən, 2F qalereya, 5 qapalı otaq, ön qoşa qapı, eyvan, daş baca boşluğu və dam trussları.',
    },
    meshyPrompt: 'Imported 100% untouched from Timber-Lobby.glb',
  },
  {
    id: 'tavern-lobby-exterior-hero',
    fileName: 'tavern_lobby_exterior_hero.glb',
    zone: 'Tavern',
    polyBudget: '68k tris (2K WebP PBR)',
    source: 'own_private',
    licenseNote: 'Meshy 7.5 Flagship 4-View Multi-View + Blender 5.0 cleanup (40 coins, private commercial IP)',
    name: {
      en: 'Grand Lobby Tavern Exterior Hero Building',
      az: 'Böyük Lobbi Taverna Çöl Hero Binası',
    },
    visualNote: {
      en: '4-angle Multi-View timber-framed medieval tavern exterior with 2-story gable wing, arched porch, dual dormers, and stone chimney.',
      az: '4-bucaqlı Multi-View ilə yaradılmış 2-mərtəbəli taxta karkaslı çöl taverna vitrin binası (giriş eyvanı, 2 mansard pəncərəsi və daş baca).',
    },
    meshyPrompt:
      'Meshy 7.5 Flagship Multi-View from public/concept-3d/blueprints/lobby_tavern_exterior_{front,left,back,right}.jpg + scripts/process_tavern_exterior_and_props_blender.py',
  },
  {
    id: 'tavern-lobby-interior-shell',
    fileName: 'tavern_lobby_interior_shell.glb',
    zone: 'Tavern',
    polyBudget: '87k tris (9 draw calls, 1K WebP PBR)',
    source: 'blender_custom',
    licenseNote: 'In-house Blender 5.0 architecture + PolyHaven CC0 1.0 1K PBR textures — 100% commercial safe',
    name: {
      en: 'Grand Lobby Tavern Dressed Interior Shell (Empty)',
      az: 'Böyük Lobbi Taverna Daxili Memarlıq Qabığı (İçi Boş)',
    },
    visualNote: {
      en: 'Unified 16x14m zero-overlap dressed interior shell: beveled honey-oak floorboards, 3D stone wainscot, curved oak arches, 2F balcony, 5 sculpted doors, leaded windows, and 5 king-post trusses.',
      az: '16x14m vahid sıfır-kəsişməli daxili memarlıq qabığı: mismarlı palıd döşəmə, 3D daş kürsü, əyri konsollar, 2F balkon, 5 panelli qapı və A-formalı dam trussları.',
    },
    meshyPrompt: 'Built natively in Blender 5.0 (scripts/build_tavern_interior_shell_blender.py) with PolyHaven CC0 1K PBR',
  },
  {
    id: 'tavern-wall-lantern',
    fileName: 'tavern_wall_lantern.glb',
    zone: 'Tavern',
    polyBudget: '8k tris (1K WebP)',
    source: 'own_private',
    name: {
      en: 'Forged-Iron Tavern Wall Sconce Lantern',
      az: 'Döymə Dəmir Taverna Divar Fənəri',
    },
    visualNote: {
      en: 'Web-optimized forged-iron wall bracket lantern mounted across tavern timber posts.',
      az: 'Taverna taxta dirəklərinə bərkidilən optimallaşdırılmış döymə dəmir divar fənəri.',
    },
    meshyPrompt: 'Optimized from public/models/modular/wall_sconce_lantern_unlit.glb via Blender 5.0',
  },
  {
    id: 'tavern-backbar-shelf',
    fileName: 'tavern_backbar_shelf.glb',
    zone: 'Tavern',
    polyBudget: '6k tris (512 WebP)',
    source: 'blender_custom',
    licenseNote: 'In-house Blender 5.0 + PolyHaven CC0 oak PBR',
    name: {
      en: '3-Tier Oak Back-Bar Elixir & Bottle Shelf',
      az: '3-Mərtəbəli Bar Arxası İçki və Eliksir Rəfi',
    },
    visualNote: {
      en: 'Carved oak back-bar shelving unit stocked with glowing ruby, emerald, amber, and arcane bottles & mini casks.',
      az: 'Barmen masasının arxasındakı düz divar üçün parlayan rəngli şüşə və çəlləkli palıd rəf.',
    },
    meshyPrompt: 'Built natively in Blender 5.0 (scripts/process_tavern_exterior_and_props_blender.py)',
  },
  {
    id: 'tavern-iron-chandelier',
    fileName: 'tavern_iron_chandelier.glb',
    zone: 'Tavern',
    polyBudget: '5k tris (512 WebP)',
    source: 'blender_custom',
    licenseNote: 'In-house Blender 5.0 + PolyHaven CC0 oak PBR',
    name: {
      en: '8-Candle Wrought-Iron & Oak Wagon-Wheel Chandelier',
      az: '8-Şamlı Döymə Dəmir və Palıd Taverna Çilçırağı',
    },
    visualNote: {
      en: 'Suspended wagon-wheel tavern chandelier with forged-iron chains and 8 glowing beeswax candles.',
      az: 'Mərkəzi dam tirindən asılan zəncirli və 8 şamlı orta əsr çilçırağı.',
    },
    meshyPrompt: 'Built natively in Blender 5.0 (scripts/process_tavern_exterior_and_props_blender.py)',
  },
  {
    id: 'boss-cave-spider-rigged',
    fileName: 'boss_cave_spider_rigged.glb',
    zone: 'Table 3',
    polyBudget: '3k tris (29 bones)',
    rigged: true,
    source: 'blender_custom',
    licenseNote: 'In-house Blender 5.0 8-leg rig (Walk, Idle, Attack_Lunge) — 100% commercial safe',
    name: {
      en: 'Cave Spider Boss (8-Leg Blender Rig)',
      az: 'Mağara Hörümçəyi Boss (8-Ayaqlı Blender Rig)',
    },
    visualNote: {
      en: 'Custom 29-bone 8-leg spider armature built in Blender 5.0 with alternating tetrapod Walk, Idle, and Attack_Lunge loops.',
      az: 'Blender 5.0-da 29 sümüklə yığılmış 8 ayaqlı hörümçək bossu: real 4-4 yeriş (Walk), gözləmə (Idle) və sıçrayış hücumu (Attack_Lunge).',
    },
    meshyPrompt:
      'Built natively in Blender 5.0 (scripts/build_test_spider_blender.py) or auto-rigged from any static spider via scripts/auto_rig_spider_glb.py',
  },
  {
    id: 'wizard-dm',
    fileName: 'wizard_master.glb',
    zone: 'Table 3',
    polyBudget: '12k–20k tris',
    rigged: true,
    source: 'own_private',
    name: {
      en: 'Arcane Wizard (Standing by Table 3)',
      az: 'Büyücü (3-cü Stolun Kənarında Dayanan)',
    },
    visualNote: {
      en: 'Indigo & gold layered robes, crooked pointed hat, silver beard, glowing crystal staff. Needs idle & staff-cast animation.',
      az: 'Göy-qızılı cübbə, sivri papaq, ağ saqqal, ucunda parlayan kristal olan taxta əsa. Idle və əsa qaldırma animasiyalı.',
    },
    meshyPrompt:
      'Stylized fantasy old wizard in midnight blue and gold embroidered robes, pointed wizard hat, silver beard, holding wooden staff with glowing cyan crystal, hand-painted PBR, T-pose for rigging',
  },
  {
    id: 'round-tavern-table',
    fileName: 'tavern_round_table.glb',
    zone: 'Table 1',
    polyBudget: '3k–6k tris',
    source: 'own_private',
    name: {
      en: 'Heavy Oak Round Tavern Table & Chairs',
      az: 'Ağır Palıd Dairəvi Taverna Stolu və Oturacaqlar',
    },
    visualNote: {
      en: 'Chunky dark oak planks with iron rivets and carved wooden tavern chairs around it.',
      az: 'Dəmir pərçimli qalın palıd taxtadan dairəvi masa və ətrafında oyma taxta stullar.',
    },
    meshyPrompt:
      'Stylized medieval fantasy heavy round oak tavern table with iron bands, warm worn wood grain, hand-painted PBR game prop',
  },
  {
    id: 'tactical-battle-table',
    fileName: 'tactical_map_table.glb',
    zone: 'Table 2',
    polyBudget: '5k–8k tris',
    source: 'own_private',
    name: {
      en: '3D Relief Map Battle Table',
      az: '3D Relyef Xəritəli Taktiki Masa',
    },
    visualNote: {
      en: 'Rectangular carved wood table with raised miniature hills, river, stone bridge and hex grid frame.',
      az: 'Üzərində miniatür təpələr, çay, daş körpü və xəritə çərçivəsi olan düzbucaqlı masa.',
    },
    meshyPrompt:
      'Stylized fantasy war-room wooden table with miniature 3D terrain diorama map on top, tiny hills bridge and trees, hand-painted PBR',
  },
  {
    id: 'hero-figurines-pack',
    fileName: 'figurines_heroes_boss.glb',
    zone: 'Table 2',
    polyBudget: '3k–5k tris each',
    source: 'own_private',
    name: {
      en: 'Tabletop Figurines (Knight, Archer, Mage, Shadow Boss)',
      az: 'Masaüstü Fiqurlar (Cəngavər, Oxçu, Sehrbaz, Kölgə Boss)',
    },
    visualNote: {
      en: 'Expressive big-head stylized miniatures standing on round carved stone/gold bases.',
      az: 'Dairəvi daş/qızılı altlıq üzərində dayanan ifadəli stilizə olunmuş oyun fiqurları.',
    },
    meshyPrompt:
      'Stylized chibi fantasy tabletop miniature figurine on circular carved stone pedestal base, knight with sword and shield, hand-painted PBR',
  },
  {
    id: 'portal-pedestal-table',
    fileName: 'arcane_portal_table.glb',
    zone: 'Table 3',
    polyBudget: '5k–8k tris',
    source: 'own_private',
    name: {
      en: 'Arcane Rune Portal Table',
      az: 'Sehrli Runa və Portal Masası',
    },
    visualNote: {
      en: 'Octagonal stone-and-oak table inlaid with glowing cyan/gold rune rings for projecting the 3D world.',
      az: '3D dünyaya keçid üçün üzərində parlayan mavi/qızılı runa halqaları olan səkkizbucaqlı masa.',
    },
    meshyPrompt:
      'Stylized fantasy octagonal wooden and dark stone table with glowing cyan arcane runes engraved on surface, hand-painted PBR',
  },
  {
    id: 'tabletop-props',
    fileName: 'tabletop_cards_dice_props.glb',
    zone: 'Table 1',
    polyBudget: '1k–3k tris each',
    source: 'own_private',
    name: {
      en: 'Parchment Map, Ornate Cards, D20 Dice, Candle & Tankard',
      az: 'Perqament Xəritə, Kartlar, D20 Zər, Şamdan və Pivə Parçı',
    },
    visualNote: {
      en: 'Interactive props on Table 1 that animate when hovering/selecting Mode 1.',
      az: '1-ci stolda seçilən zaman tərpənən və canlanan masaüstü əşyalar.',
    },
    meshyPrompt:
      'Stylized fantasy brass candlestick with melted wax, wooden ale tankard with iron rings, and gold-edged tarot spell card, hand-painted PBR',
  },
  {
    id: 'tavern-hearth-props',
    fileName: 'tavern_fireplace_barrels.glb',
    zone: 'Tavern',
    polyBudget: '6k–10k tris',
    source: 'own_private',
    name: {
      en: 'Tavern Stone Hearth, Oak Barrels & Iron Chandelier',
      az: 'Taverna Daş Buxarısı, Çəlləklər və Dəmir Çilçıraq',
    },
    visualNote: {
      en: 'Background warm atmosphere elements framing the 3 tables.',
      az: '3 stolu əhatə edən isti taverna atmosferi elementləri.',
    },
    meshyPrompt:
      'Stylized cozy medieval fantasy stone tavern fireplace hearth with timber mantle and iron cauldron hook, hand-painted PBR',
  },
  {
    id: 'ambush-assassin-archer',
    fileName: 'world_assassin_archer.glb',
    zone: 'Table 3',
    polyBudget: '10k–16k tris each',
    rigged: true,
    source: 'own_private',
    name: {
      en: 'Night-Road Assassin & Archer (For Mode 3 Summoning)',
      az: 'Gecə Yolu Sui-qəsdçisi və Oxçu (3-cü Rejim Summon üçün)',
    },
    visualNote: {
      en: 'Hooded enemies the invisible DM summons along the moonlit forest road.',
      az: 'Görünməz DM-in gecə yolunun kənarına anlıq summon etdiyi düşmənlər.',
    },
    meshyPrompt:
      'Stylized fantasy hooded forest archer rogue in dark leather cloak holding wooden bow, expressive proportions, hand-painted PBR, T-pose',
  },
  {
    id: 'ext-boss-shadow-spider-rigged',
    fileName: 'external/boss_shadow_spider_rigged.glb',
    zone: 'Table 3',
    polyBudget: '22k tris (27-bone 8-leg rig)',
    rigged: true,
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by HackerYacker + Blender 5.0 8-leg rig (Walk, Idle, Attack_Lunge)',
    name: {
      en: 'Voidstone Shadow Spider Boss (8-Leg Rigged)',
      az: 'Kölgə Hörümçək Bossu (8-Ayaqlı Blender Rig)',
    },
    visualNote: {
      en: 'Real Meshy Community 8-legged dark-chitin spider boss auto-rigged in Blender 5.0 with Walk, Idle, and Attack_Lunge.',
      az: 'Meshy Topluluqdan endirilib Blender 5.0-da 27 sümüklə rig edilmiş real 8-ayaqlı qaranlıq hörümçək bossu.',
    },
    meshyPrompt: 'Meshy Community CC0 (HackerYacker) + scripts/process_and_rig_community_assets.py --mode spider',
  },
  {
    id: 'ext-enemy-chained-skeleton-rigged',
    fileName: 'external/enemy_chained_skeleton_rigged.glb',
    zone: 'Table 3',
    polyBudget: '3.7k tris (15-bone rig)',
    rigged: true,
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by Pivke + Blender 5.0 humanoid rig (Idle, Walk, Attack_Slash)',
    name: {
      en: 'Chained Dungeon Skeleton (Rigged)',
      az: 'Zəncirli Zindan İskeleti (Rigged)',
    },
    visualNote: {
      en: 'Shackled undead skeleton auto-rigged in Blender 5.0 with Idle, Walk, and Attack_Slash.',
      az: 'Blender 5.0-da 15 sümüklə rig edilmiş zəncirli zindan iskeleti (Idle, Walk, Attack_Slash).',
    },
    meshyPrompt: 'Meshy Community CC0 (Pivke) + scripts/process_and_rig_community_assets.py --mode humanoid',
  },
  {
    id: 'ext-enemy-goblin-guardian-rigged',
    fileName: 'external/enemy_goblin_guardian_rigged.glb',
    zone: 'Table 3',
    polyBudget: '18k tris (15-bone rig)',
    rigged: true,
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by pgoldschmit + Blender 5.0 humanoid rig (Idle, Walk, Attack_Slash)',
    name: {
      en: 'Dungeon Goblin Guardian (Rigged)',
      az: 'Zindan Qoblin Keşikçisi (Rigged)',
    },
    visualNote: {
      en: 'Armored goblin sentinel with dagger & shield auto-rigged in Blender 5.0.',
      az: 'Xəncər və qalxanlı zirehli qoblin döyüşçüsü — Blender 5.0-da rig edilib.',
    },
    meshyPrompt: 'Meshy Community CC0 (pgoldschmit) + scripts/process_and_rig_community_assets.py --mode humanoid',
  },
  {
    id: 'ext-boss-orc-warlord-rigged',
    fileName: 'external/boss_orc_warlord_rigged.glb',
    zone: 'Table 3',
    polyBudget: '20k tris (15-bone rig)',
    rigged: true,
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by Noah Faye + Blender 5.0 humanoid rig (Idle, Walk, Attack_Slash)',
    name: {
      en: 'Skullbound Orc Warlord Boss (Rigged)',
      az: 'Kəllə-Zirehli Ork Sərkərdə Boss (Rigged)',
    },
    visualNote: {
      en: 'Heavy Orc Warlord boss with cleaver & skull pauldrons auto-rigged in Blender 5.0.',
      az: 'Ağır balta və kəllə zirehli Ork Sərkərdə bossu — Blender 5.0-da rig edilib.',
    },
    meshyPrompt: 'Meshy Community CC0 (Noah Faye) + scripts/process_and_rig_community_assets.py --mode humanoid',
  },
  {
    id: 'ext-prop-weapon-rack-rustic',
    fileName: 'external/prop_weapon_rack_rustic.glb',
    zone: 'Tavern',
    polyBudget: '26k tris',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by Caleb Sterling',
    name: {
      en: 'Rustic Wooden Medieval Weapon Rack',
      az: 'Taxta Orta Əsr Silah Stendi',
    },
    visualNote: {
      en: 'Timber weapon rack stocked with swords, battleaxes, quiver, and shields.',
      az: 'Qılınc, balta, ox qabı və qalxanlarla dolu taxta silah stendi.',
    },
    meshyPrompt: 'Meshy Community CC0 (Caleb Sterling)',
  },
  {
    id: 'ext-prop-knight-armor-stand',
    fileName: 'external/prop_knight_armor_stand.glb',
    zone: 'Tavern',
    polyBudget: '26k tris',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by xxflasterxx',
    name: {
      en: 'Full Plate Knight Armor on Stand',
      az: 'Stenddə Tam Cəngavər Zirehi',
    },
    visualNote: {
      en: 'Polished steel plate & chainmail armor mounted on a carved wooden stand.',
      az: 'Taxta stend üzərində nümayiş olunan polad cəngavər zirehi.',
    },
    meshyPrompt: 'Meshy Community CC0 (xxflasterxx)',
  },
  {
    id: 'ext-fig-knight-miniature',
    fileName: 'external/fig_knight_miniature.glb',
    zone: 'Table 2',
    polyBudget: '14k tris (1K WebP)',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by mutedwalrus743 ("Lion Crest Knight Miniature")',
    name: {
      en: 'Lion Crest Knight Tabletop Miniature',
      az: 'Şir Gerbli Cəngavər Masaüstü Fiquru',
    },
    visualNote: {
      en: 'Sculpted steel-plate & blue-surcoat knight figurine with broadsword and shield on a stone tabletop pedestal.',
      az: 'Daş altlıq üzərində qılınc və qalxanlı, göy cübbəli polad cəngavər masaüstü döyüş fiquru.',
    },
    meshyPrompt: 'Meshy Community CC0 (mutedwalrus743) + scripts/optimize_cc0_tabletop_pack_blender.py',
  },
  {
    id: 'ext-fig-wizard-miniature',
    fileName: 'external/fig_wizard_miniature.glb',
    zone: 'Table 2',
    polyBudget: '14k tris (1K WebP)',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by alvaro.fma1 ("Mago para rpg de mesa")',
    name: {
      en: 'Arcane Wizard Tabletop Miniature',
      az: 'Sehrbaz Masaüstü RPG Fiquru',
    },
    visualNote: {
      en: 'Hooded blue-robed wizard figurine holding a glowing crystal staff for Table 2 tactical battles.',
      az: 'Parlayan kristal əsalı, göy cübbəli masaüstü RPG sehrbaz fiquru (2-ci stol taktiki xəritəsi üçün).',
    },
    meshyPrompt: 'Meshy Community CC0 (alvaro.fma1) + scripts/optimize_cc0_tabletop_pack_blender.py',
  },
  {
    id: 'ext-fig-dragon-miniature',
    fileName: 'external/fig_dragon_miniature.glb',
    zone: 'Table 2',
    polyBudget: '14k tris (1K WebP)',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by Isla Ives ("Bronze Winged Dragon Statue")',
    name: {
      en: 'Bronze Winged Dragon Boss Miniature',
      az: 'Tunc Qanadlı Əjdaha Boss Fiquru',
    },
    visualNote: {
      en: 'Antique bronze winged dragon miniature perched on a craggy rock base — centerpiece boss figurine on Table 2.',
      az: 'Qayalıq baza üzərində qanad açmış tunc əjdaha masaüstü boss fiquru.',
    },
    meshyPrompt: 'Meshy Community CC0 (Isla Ives) + scripts/optimize_cc0_tabletop_pack_blender.py',
  },
  {
    id: 'ext-prop-arcane-crystals',
    fileName: 'external/prop_arcane_crystals.glb',
    zone: 'Table 3',
    polyBudget: '5k tris (1K WebP)',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by Warface ("Crystals")',
    name: {
      en: 'Glowing Arcane Crystal Cluster',
      az: 'Parlayan Sehrli Kristal Dəstəsi',
    },
    visualNote: {
      en: 'Stylized teal-blue arcane crystal cluster powering the World Builder grimoire on Table 3.',
      az: '3-cü stolda dünya qurma sehrini gücləndirən mavi-firuzəyi kristal dəstəsi.',
    },
    meshyPrompt: 'Meshy Community CC0 (Warface) + scripts/optimize_cc0_tabletop_pack_blender.py',
  },
  {
    id: 'ext-prop-purple-potion-flask',
    fileName: 'external/prop_purple_potion_flask.glb',
    zone: 'Table 3',
    polyBudget: '9k tris (1K WebP)',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by Xavier Boone ("Purple Potion in Glass Flask")',
    name: {
      en: 'Purple Elixir Alchemy Flask',
      az: 'Bənövşəyi Eliksir İksir Şüşəsi',
    },
    visualNote: {
      en: 'Corked stylized glass alchemy flask filled with luminous violet potion.',
      az: 'Tıxaclı şüşə qabda parlayan bənövşəyi kimyagər iksiri.',
    },
    meshyPrompt: 'Meshy Community CC0 (Xavier Boone) + scripts/optimize_cc0_tabletop_pack_blender.py',
  },
  {
    id: 'ext-prop-jeweled-chalice',
    fileName: 'external/prop_jeweled_chalice.glb',
    zone: 'Table 1',
    polyBudget: '10k tris (1K WebP)',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by brave_thistle598 ("Jeweled Bronze Vine Chalice")',
    name: {
      en: 'Jeweled Bronze Vine Chalice',
      az: 'Zümrüd Qaşlı Tunc Qədəh',
    },
    visualNote: {
      en: 'Ornate antique bronze goblet studded with emerald and amber cabochons.',
      az: 'Zümrüd və kəhrəba qaşlarla bəzədilmiş antik tunc taverna qədəhi.',
    },
    meshyPrompt: 'Meshy Community CC0 (brave_thistle598) + scripts/optimize_cc0_tabletop_pack_blender.py',
  },
  {
    id: 'ext-prop-tabletop-hourglass',
    fileName: 'external/prop_tabletop_hourglass.glb',
    zone: 'Table 2',
    polyBudget: '10k tris (1K WebP)',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by rridgely08 ("Textured hourglass")',
    name: {
      en: 'Sands of Time Turn Hourglass',
      az: 'Zaman Qumu Növbə Qum Saatı',
    },
    visualNote: {
      en: 'Ornate wooden & teal-pillared golden sand hourglass used as a DM turn timer.',
      az: 'DM növbə vaxtı və ritual taymeri üçün taxta-firuzəyi çərçivəli qum saatı.',
    },
    meshyPrompt: 'Meshy Community CC0 (rridgely08) + scripts/optimize_cc0_tabletop_pack_blender.py',
  },
  {
    id: 'ext-prop-ancient-scroll',
    fileName: 'external/prop_ancient_scroll.glb',
    zone: 'Table 1',
    polyBudget: '9k tris (1K WebP)',
    source: 'external_cc0',
    licenseNote: 'Meshy Community CC0 by coral_larch896 ("Ornate Ancient Parchment Scroll")',
    name: {
      en: 'Ornate Ancient Parchment Scroll',
      az: 'Qədim Nəqşli Parşömen Büküsü',
    },
    visualNote: {
      en: 'Unfurled weathered parchment quest scroll with bronze Celtic-knotwork end caps.',
      az: 'Tunc ucluqlu, açılmış qədim parşömen tapşırıq kağızı.',
    },
    meshyPrompt: 'Meshy Community CC0 (coral_larch896) + scripts/optimize_cc0_tabletop_pack_blender.py',
  },
];
