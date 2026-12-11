import { Language } from '../store/useLandingStore';

export interface MeshyAssetItem {
  id: string;
  fileName: string;
  zone: 'Tavern' | 'Table 1' | 'Table 2' | 'Table 3';
  polyBudget: string;
  rigged?: boolean;
  name: Record<Language, string>;
  visualNote: Record<Language, string>;
  meshyPrompt: string;
}

export const meshyAssetCatalog: MeshyAssetItem[] = [
  {
    id: 'wizard-dm',
    fileName: 'wizard_master.glb',
    zone: 'Table 3',
    polyBudget: '12k–20k tris',
    rigged: true,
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
];
