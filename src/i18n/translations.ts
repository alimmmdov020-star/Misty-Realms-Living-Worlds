import { GameModeId, Language } from '../store/useLandingStore';

export interface ModeTranslation {
  id: GameModeId;
  roman: string;
  tableLabel: string;
  title: string;
  subtitle: string;
  description: string;
  dmHighlight: string;
  tags: string[];
  liveTableAction: string;
}

export interface TranslationBundle {
  brandTitle: string;
  brandSubtitle: string;
  jamBadge: string;
  overviewBtn: string;
  assetGuideBtn: string;
  heroEyebrow: string;
  heroHeading: string;
  heroIntro: string;
  clickHint: string;
  activeTablePrefix: string;
  overviewActiveLabel: string;
  tableClickTip: string;
  previewBadge: string;
  modes: Record<GameModeId, ModeTranslation>;
  assetModal: {
    title: string;
    subtitle: string;
    tip: string;
    close: string;
    polyLabel: string;
    tableFilterAll: string;
  };
}

export const translations: Record<Language, TranslationBundle> = {
  en: {
    brandTitle: 'MISTY REALMS',
    brandSubtitle: 'LIVING WORLDS',
    jamBadge: '3-Mode 3D TTRPG Showcase',
    overviewBtn: 'Tavern Overview',
    assetGuideBtn: 'Meshy 3D Checklist',
    heroEyebrow: 'CHOOSE HOW YOUR TABLE COMES ALIVE',
    heroHeading: 'One Campaign. Three Living Realms.',
    heroIntro:
      'Step inside the Lantern & Mist Tavern. Pick any of the three tables below (or click a table in 3D) to move the camera closer and inspect how the Master DM rules each stage.',
    clickHint: 'Click to focus table & expand',
    activeTablePrefix: 'Camera Focused:',
    overviewActiveLabel: 'Grand Tavern Hall (All 3 Tables)',
    tableClickTip: 'Tip: Click any mode card or 3D table to zoom in. Click again to pull back.',
    previewBadge: 'Interactive Tavern Intro Scene',
    modes: {
      'story-cards': {
        id: 'story-cards',
        roman: 'I',
        tableLabel: 'Table 1 · Parchment & Chairs',
        title: 'Story & Card Table',
        subtitle: 'Expressive tabletop roleplay, custom DM rules & tactile cards',
        description:
          'Characters sit face-to-face around a simple or interactive map in a lively, banter-filled scene while the DM narrates the story and dice hit the oak. Weapons, traits, and sealed artifacts appear as illustrated cards — with flexible Master DM settings where fixed HP is optional and any custom stat or rule can exist.',
        dmHighlight:
          'Master DM Rule Freedom: Toggle HP off, invent custom stats (Sanity, Resonance, Luck %), roll custom dice, and reveal secret notes.',
        tags: ['Card Weapons & Traits', 'Flexible DM Stats (No Fixed HP)', 'Interactive Map & Dice'],
        liveTableAction: 'On Table 1: Skill cards levitate & fan out while the D20 rolls across the parchment map.',
      },
      'figurine-map': {
        id: 'figurine-map',
        roman: 'II',
        tableLabel: 'Table 2 · 3D Map & Miniatures',
        title: '3D Figurine Tabletop',
        subtitle: 'Tactical 3D miniatures clashing right on the tavern board',
        description:
          'Without leaving the tavern table, the map rises into 3D terrain populated by stylized character and monster figurines. Cards played in Mode I now trigger real tabletop choreography — miniatures advance across tiles, swing weapons, and unleash abilities right before your eyes.',
        dmHighlight:
          'Tactile Combat Choreography: Rules Engine calculates the roll outcome first, then figurines act out strikes, blocks, and spells on the board.',
        tags: ['3D Hero & Enemy Figurines', 'Tactical 3D Board', 'Card-to-Miniature Skills'],
        liveTableAction: 'On Table 2: Hero figurines advance across hex tiles and clash with the Shadow Beast.',
      },
      'living-world': {
        id: 'living-world',
        roman: 'III',
        tableLabel: 'Table 3 · The Wizard’s Portal',
        title: '3D Living World',
        subtitle: 'Step inside the map — invisible DM director & Meshy AI forging',
        description:
          'Cross through the Wizard’s arcane table straight into the living 3D world. While heroes camp along a moonlit forest road, the invisible DM summons assassins and archers in real time, rolls fate dice, and directs every strike — even twisting a lucky roll so an enemy archer’s arrow ricochets back into himself!',
        dmHighlight:
          'Meshy AI World Forge: The DM connects Meshy AI to turn custom cards into real 3D weapons, props, and summoned creatures on the fly.',
        tags: ['Invisible DM Director', 'Instant 3D Summoning', 'Meshy AI Card-to-3D', 'Fate & Ricochet Events'],
        liveTableAction: 'On Table 3: The Wizard raises his crystal staff as the night-road portal and lucky ricochet arrow awaken.',
      },
    },
    assetModal: {
      title: 'Meshy Pro 3D Asset Reference List',
      subtitle:
        'Use this visual checklist on your phone or desktop while generating matching stylized fantasy .GLB models in Meshy Pro.',
      tip: 'Style prompt tip: "stylized fantasy tabletop RPG, warm hand-painted PBR, expressive proportions, clean low-poly game asset"',
      close: 'Close Checklist',
      polyLabel: 'Target Polycount',
      tableFilterAll: 'All Tavern & Mode Assets',
    },
  },
  az: {
    brandTitle: 'MISTY REALMS',
    brandSubtitle: 'CANLI DÜNYALAR',
    jamBadge: '3 Rejimli 3D TTRPG Tanıtımı',
    overviewBtn: 'Ümumi Taverna',
    assetGuideBtn: 'Meshy 3D Siyahısı',
    heroEyebrow: 'MASANIN NECƏ CANLANACAĞINI SEÇ',
    heroHeading: 'Bir Kampaniya. Üç Canlı Rejim.',
    heroIntro:
      'Dumanlı Fənər Tavernasına xoş gəldin. Aşağıdakı üç oyun rejimindən birinə (və ya 3D səhnədəki stola) kliklə — kamera birbaşa həmin stola yaxınlaşacaq və Master DM sisteminin necə işlədiyini göstərəcək.',
    clickHint: 'Stola yaxınlaşmaq və açmaq üçün kliklə',
    activeTablePrefix: 'Kamera Fokusu:',
    overviewActiveLabel: 'Ümumi Taverna Zalı (Bütün 3 Stol)',
    tableClickTip: 'İpucu: İstənilən rejimə və ya 3D stola klikləyərək yaxınlaş, yenidən klikləyərək geri çəkil.',
    previewBadge: 'İnteraktiv Taverna Giriş Səhnəsi',
    modes: {
      'story-cards': {
        id: 'story-cards',
        roman: 'I',
        tableLabel: '1-ci Stol · Sadə Xəritə və Oturacaqlar',
        title: 'Hekayə və Kart Masası',
        subtitle: 'Üzbəüz canlı söhbət, sərbəst Master DM ayarları və kart sistemi',
        description:
          'Xəritə ətrafında 3–4 xarakter bir-birinə baxaraq səmimi və məzəli səhnədə söhbət edir, DM hekayə danışır, zərlər atılır. Silahlar, özəlliklər və artefaktlar kart kimi görünür. D&D kimi oynanılır, amma Misty Realms azadlığı ilə — sabit HP məcburi deyil, DM istədiyi ad və qayda sistemini qurur.',
        dmHighlight:
          'Master DM Azadlığı: HP-ni söndür, istədiyin yeni statı (Ağıl, Rezonans, Şans %) əlavə et, fərdi zərlər və gizli sənədlər işlət.',
        tags: ['Kart Silah və Özəlliklər', 'Dinamik DM Statları (HP Məcburi Deyil)', 'Adi / İnteraktiv Xəritə'],
        liveTableAction: '1-ci Stolda: Kartlar havaya qalxıb açılır, D20 zəri isə xəritə üzərində fırlanır.',
      },
      'figurine-map': {
        id: 'figurine-map',
        roman: 'II',
        tableLabel: '2-ci Stol · Xəritə Üzərində 3D Fiqurlar',
        title: '3D Fiqurlu Masa',
        subtitle: 'Tavernadan çıxmadan 3D xəritə üzərində hərəkət edən fiqurlar',
        description:
          'Tavernada olduqları yerdən ayrılmadan 3D xəritə üzərində fiqurlarla oynayırlar. 1-ci rejimdə sadəcə kart kimi görünən silah və özəlliklər artıq burada 3D fiqurların real hərəkəti, hücumu və effektləri ilə masa üzərində icra olunur.',
        dmHighlight:
          'Canlı Masa Döyüşü: Nəticəni qayda mühərriki hesablayır, 3D fiqurlar isə zərbəni və bacarıqları xəritə üzərində canlandırır.',
        tags: ['3D Qəhrəman və Düşmən Fiqurları', '3D Taktiki Xəritə', 'Silah və Özəllik Effektləri'],
        liveTableAction: '2-ci Stolda: Fiqurlar xəritə üzərində irəliləyir və kölgə bədheybəti ilə toqquşur.',
      },
      'living-world': {
        id: 'living-world',
        roman: 'III',
        tableLabel: '3-cü Stol · Büyücü və Dünya Portalı',
        title: '3D Canlı Dünya',
        subtitle: 'Xəritədən 3D dünyaya keçid — görünməz DM və Meshy AI yaradıcılığı',
        description:
          'Büyücünün dayandığı masadan birbaşa 3D dünyaya keçid! Məsələn, gecə vaxtı yol ortasında oyunçular düşərgə salıb — görünməz DM anlıq olaraq yol kənarına sui-qəsdçi və oxçular summon edir, zər atır və vuruşu idarə edir. Oyunçunun şansı gətirəndə düşmənin atdığı ox elə hadisə yaradır ki, dönüb özünə dəyir!',
        dmHighlight:
          'Meshy AI Bağlantısı: DM Meshy AI ilə öz dünyasını hazırlaya və oyundakı kartları real 3D silah, özəllik və personajlara çevirə bilir.',
        tags: ['Görünməz DM İdarəsi', 'Anlıq Summon Komandaları', 'Meshy AI Kartdan-3D-yə', 'Şans və Hadisə Ssenariləri'],
        liveTableAction: '3-cü Stolda: Büyücü kristal əsasını qaldırır, gecə yolu portalı və bumeranq ox səhnəsi canlanır.',
      },
    },
    assetModal: {
      title: 'Meshy Pro üçün 3D Modellər Siyahısı',
      subtitle:
        'Telefonda və ya ekranda bu siyahıya və arxadakı 3D səhnəyə baxaraq uyğun .GLB modellərini Meshy Pro-da rahatlıqla çıxara bilərsən.',
      tip: 'Stil promptu məsləhəti: "stylized fantasy tabletop RPG, warm hand-painted PBR, expressive proportions, clean low-poly game asset"',
      close: 'Siyahını Bağla',
      polyLabel: 'Tövsiyə Poliqon',
      tableFilterAll: 'Bütün Taverna və Rejim Modelləri',
    },
  },
};
