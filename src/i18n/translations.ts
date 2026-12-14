import { GameModeId, Language } from '../store/useLandingStore';

export interface ModeTranslation {
  id: GameModeId;
  code: string;
  roman: string;
  tableLabel: string;
  title: string;
  subtitle: string;
  description: string;
  dmHighlight: string;
  cameraMeta: string;
  tags: string[];
  liveTableAction: string;
}

export interface TranslationBundle {
  brandTitle: string;
  brandSubtitle: string;
  jamBadge: string;
  nav: {
    modes: string;
    cardsSheet: string;
    meshy: string;
    director: string;
    readyWorld: string;
    assetsBtn: string;
    imagesBtn: string;
    tavernShellBtn: string;
    enterBtn: string;
  };
  overviewBtn: string;
  heroEyebrow: string;
  heroHeading: string;
  heroIntro: string;
  activeTablePrefix: string;
  overviewActiveLabel: string;
  scrollExploreLabel: string;
  modes: Record<GameModeId, ModeTranslation>;
  telemetry: {
    label: string;
    vitalityHp: string;
    vitalityNoHp: string;
    playStyleCards: string;
    playStyleSheet: string;
    progressionSeq: string;
    progressionLevel: string;
    customDice: string;
  };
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
    jamBadge: 'Browser 3D TTRPG · 3 Living Modes · Meshy AI',
    nav: {
      modes: '01 · 3 Modes',
      cardsSheet: '02 · Cards & DM Sheet',
      meshy: '03 · Meshy 3D Forge',
      director: '04 · DM Director',
      readyWorld: 'Ready World',
      assetsBtn: '3D Checklist',
      imagesBtn: '3D Images',
      tavernShellBtn: '3D Tavern',
      enterBtn: 'Enter World',
    },
    overviewBtn: 'All Tables',
    heroEyebrow: 'INTERACTIVE 3D TAVERN STAGE · PICK A TABLE',
    heroHeading: 'One Campaign. Three Living Ways to Play.',
    heroIntro:
      'Click any mode below—or click a table directly inside the 3D tavern—to glide the camera in, watch the tabletop react, and explore how Misty Realms evolves from seated banter and enchanted cards into a DM-directed 3D world.',
    activeTablePrefix: 'Tavern Camera:',
    overviewActiveLabel: 'Grand Tavern Hall · All 3 Tables',
    scrollExploreLabel: 'Scroll down to test Enchanted Cards, No-HP DM Rules, Meshy 3D & Ambush Director',
    modes: {
      'story-cards': {
        id: 'story-cards',
        code: '01',
        roman: 'I',
        tableLabel: 'Table 01 · Seated Party, Map & Cards',
        title: 'Seated Story, Cards & DM Sheet',
        subtitle: 'Gather around the table—play with enchanted cards or pure cardless character sheets',
        description:
          'Three or four adventurers sit face-to-face around a simple or interactive tavern map in an expressive, humorous scene while the DM narrates and dice roll. Play weapons, skills, and lore as enchanted scrolling cards—or switch to Cardless Story Mode where players track custom stats and abilities on a modular DM sheet without fixed HP.',
        dmHighlight:
          'Dual Playstyle: Use tradeable/bindable cards on the oak table, OR run a pure narrative session driven by your modular DM Panel.',
        cameraMeta: 'Tabletop View: Cards or Modular Sheet · Camera: Seated Tavern Table',
        tags: ['Seated 3D Party Banter', 'Enchanted Scrolling Cards', 'Cardless Story & Sheet Mode', 'Optional HP'],
        liveTableAction: 'Live on Table 1: Companions look at each other & gesture while cards deal out and the D20 rolls.',
      },
      'figurine-map': {
        id: 'figurine-map',
        code: '02',
        roman: 'II',
        tableLabel: 'Table 02 · 3D Map & Miniatures',
        title: '3D Figurine Battle Table',
        subtitle: 'Stay at the tavern table while 3D miniatures enact weapons & abilities',
        description:
          'Without leaving your tavern chairs, the center map rises into sculpted 3D terrain with stylized hero and monster figurines. Cards and abilities from Mode 01 now trigger real miniature movement, sword clashes, and spell arcs across the board—calculated by the Rules Engine first.',
        dmHighlight:
          'Rules First, Visuals Second: Custom dice & stat formulas decide hit or miss before miniatures act out the clash.',
        cameraMeta: 'Tabletop View: Active 3D Figurines · Camera: Tactical Diorama',
        tags: ['Stylized 3D Miniatures', '3D Relief Map', 'Weapon & Skill Choreography'],
        liveTableAction: 'Live on Table 2: Hero miniatures advance over the stone bridge and strike the Shadow Beast.',
      },
      'living-world': {
        id: 'living-world',
        code: '03',
        roman: 'III',
        tableLabel: 'Table 03 · Wizard Map-to-3D Transition',
        title: 'Full 3D Living World',
        subtitle: 'The Wizard channels the map upward into a live DM-commanded 3D world',
        description:
          'At the edge of Table 3, the Arcane Wizard towers above the seated party to animate the transition from flat map into the full 3D world. On a moonlit forest road, an invisible DM summons assassins and archers in real time, rolls dice, and directs trajectories—where one lucky roll makes an enemy arrow ricochet back into himself!',
        dmHighlight:
          'Meshy AI World Forge: Connect Meshy AI so DM-crafted cards transform into real 3D weapons, props, and summoned creatures.',
        cameraMeta: 'World View: Wizard Portal Transition · Camera: Invisible DM Director',
        tags: ['Wizard Map→3D Transition', 'Invisible DM Summons', 'Meshy AI Card-to-3D', 'Lucky Ricochet Fate'],
        liveTableAction: 'Live on Table 3: The Wizard sweeps his crystal staff over the seated players, lifting the 3D night-road world out of the map.',
      },
    },
    telemetry: {
      label: 'Live Shared Session Rules (Synced Across Page)',
      vitalityHp: 'Vitality System: Classic HP Active',
      vitalityNoHp: 'Vitality System: No-HP (Sanity & Resonance)',
      playStyleCards: 'Tabletop Gear: Enchanted Cards',
      playStyleSheet: 'Tabletop Gear: Cardless DM Sheet',
      progressionSeq: 'Progression: Pathway Sequence (9 → 0)',
      progressionLevel: 'Progression: Level & Ability Tree',
      customDice: 'Active Rule Die',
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
    jamBadge: 'Brauzer 3D TTRPG · 3 Canlı Rejim · Meshy AI',
    nav: {
      modes: '01 · 3 Rejim',
      cardsSheet: '02 · Kartlar & DM Səhifəsi',
      meshy: '03 · Meshy 3D',
      director: '04 · DM Direktor',
      readyWorld: 'Hazır Dünya',
      assetsBtn: '3D Siyahı',
      imagesBtn: '3D Şəkillər',
      tavernShellBtn: '3D Taverna',
      enterBtn: 'Dünyaya Gir',
    },
    overviewBtn: 'Bütün Stollar',
    heroEyebrow: 'İNTERAKTİV 3D TAVERNA SƏHNƏSİ · STOL SEÇ',
    heroHeading: 'Bir Kampaniya. Üç Canlı Oyun Tərzi.',
    heroIntro:
      'Aşağıdakı rejimlərdən birinə və ya birbaşa 3D tavernadakı stola kliklə — kamera həmin masaya yaxınlaşsın, masa üzərindəki əşyalar canlansın və Misty Realms məntiqinin masadakı söhbətdən 3D dünyaya necə keçdiyini gör.',
    activeTablePrefix: 'Taverna Kamerası:',
    overviewActiveLabel: 'Ümumi Taverna Zalı · Bütün 3 Stol',
    scrollExploreLabel: 'Aşağı sürüşdür: Büyülü Kartlar, HP-siz DM Qaydaları, Meshy 3D və Görünməz DM Pusqusu',
    modes: {
      'story-cards': {
        id: 'story-cards',
        code: '01',
        roman: 'I',
        tableLabel: '1-ci Stol · Oturan Qrup, Xəritə və Kartlar',
        title: 'Hekayə, Büyülü Kartlar və DM Səhifəsi',
        subtitle: 'Masa ətrafında toplaşın — istər büyülü kartlarla, istər kartsız oyunçu səhifəsi ilə oynayın',
        description:
          '3–4 xarakter bir stolun ətrafında toplaşıb bir-birinə baxaraq səmimi və məzəli səhnədə danışır, DM hekayəni aparır, zər atılır. İstəsən silah və bacarıqları yazıları büyülü şəkildə aşağı axan kartlarla oyna (özünə daimi bağla və ya başqasına sat), istəsən də kartsız rejimdə sırf DM panelindəki kimi öz dinamik stat və bacarıq səhifənlə oyna!',
        dmHighlight:
          'İkili Masa Seçimi: Həm satıla/bağlana bilən büyülü kart modu, həm də sabit HP məcburiyyəti olmayan kartsız hekayə + stat səhifəsi.',
        cameraMeta: 'Masa Görünüşü: Büyülü Kartlar və ya Kartsız Səhifə · Kamera: Taverna Stolu',
        tags: ['Stol Ətrafında 3D Qrup', 'Büyülü Aşağı Axan Kartlar', 'Kartsız Hekayə & Stat Modu', 'HP Məcburi Deyil'],
        liveTableAction: '1-ci Stolda Canlı: Oyunçular bir-birinə baxıb danışır, kartlar havada oynayır və D20 fırlanır.',
      },
      'figurine-map': {
        id: 'figurine-map',
        code: '02',
        roman: 'II',
        tableLabel: '2-ci Stol · 3D Xəritə və Fiqurlar',
        title: '3D Fiqurlu Döyüş Masası',
        subtitle: 'Tavernadakı masadan ayrılmadan 3D fiqurlarla silah və özəlliklərin icrası',
        description:
          'Tavernada olduqları yerdən ayrılmadan 3D relyef xəritəsi üzərində canlı 3D personaj fiqurları ilə oynayırlar. 1-ci rejimdə kart və ya siyahıda görünən silah və özəlliklər artıq burada fiqurların hərəkəti və vuruş effektləri ilə canlanır.',
        dmHighlight:
          'Əvvəl Qayda, Sonra Animasiya: Vuruşun tutub-tutmamasını qayda mühərriki hesablayır, fiqurlar isə səhnəni göstərir.',
        cameraMeta: 'Masa Görünüşü: Aktiv 3D Fiqurlar · Kamera: Taktiki Diorama',
        tags: ['Stilizə 3D Fiqurlar', '3D Relyef Xəritəsi', 'Silah və Özəllik Hərəkətləri'],
        liveTableAction: '2-ci Stolda Canlı: Qəhrəman fiqurları daş körpüdən keçərək kölgə bədheybətinə hücum edir.',
      },
      'living-world': {
        id: 'living-world',
        code: '03',
        roman: 'III',
        tableLabel: '3-cü Stol · Büyücü Keçid Animasiyası',
        title: 'Tam 3D Canlı Dünya',
        subtitle: 'Stolun qırağındakı Büyücü xəritəni oyunçuların üzərində canlı 3D dünyaya çevirir',
        description:
          'Stolun qırağında oyunçuların üzərində ucalan Büyücü əsasını qaldıraraq sadə xəritədən 3D dünyaya keçid animasiyasını başladır. Gecə vaxtı yol ortasında dayanan oyunçular üçün görünməz DM yol kənarına sui-qəsdçi və oxçular summon edir, zər atır — şansı gətirən oyunçuya atılan ox dönüb düşmənin özünə dəyir!',
        dmHighlight:
          'Meshy AI Dünya Qurucusu: DM Meshy AI bağlayaraq kartları real 3D silahlara, əşyalara və summon olunan düşmənlərə çevirir.',
        cameraMeta: 'Dünya Görünüşü: Büyücü Keçid Portalı · Kamera: Görünməz DM Direktor',
        tags: ['Büyücü Xəritə→3D Keçidi', 'Görünməz DM Summon', 'Meshy AI Kartdan-3D-yə', 'Şanslı Bumeranq Ox'],
        liveTableAction: '3-cü Stolda Canlı: Büyücü oturan oyunçuların üzərində əsasını yelləyir və düz xəritədən 3D gecə yolu yüksəlir.',
      },
    },
    telemetry: {
      label: 'Canlı Ortaq Sessiya Qaydaları (Bütün Səhifə İlə Sinxron)',
      vitalityHp: 'Həyat Sistemi: Klassik HP Aktivdir',
      vitalityNoHp: 'Həyat Sistemi: HP-siz (Ağıl % və Rezonans)',
      playStyleCards: 'Masa Rejimi: Büyülü Kartlar',
      playStyleSheet: 'Masa Rejimi: Kartsız DM Səhifəsi',
      progressionSeq: 'İnkişaf: Pathway Sequence (9 → 0)',
      progressionLevel: 'İnkişaf: Səviyyə və Bacarıq Ağacı',
      customDice: 'Aktiv Qayda Zəri',
    },
    assetModal: {
      title: 'Meshy Pro üçün 3D Modellər Siyahısı',
      subtitle:
        'Telefonda və ya ekranda bu siyahıya və 3D səhnəyə baxaraq uyğun .GLB modellərini Meshy Pro-da rahatlıqla çıxara bilərsən.',
      tip: 'Stil promptu məsləhəti: "stylized fantasy tabletop RPG, warm hand-painted PBR, expressive proportions, clean low-poly game asset"',
      close: 'Siyahını Bağla',
      polyLabel: 'Tövsiyə Poliqon',
      tableFilterAll: 'Bütün Taverna və Rejim Modelləri',
    },
  },
};
