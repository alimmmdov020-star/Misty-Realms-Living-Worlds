export type AtlasCategoryId =
  | 'capital'
  | 'city'
  | 'fortress'
  | 'port'
  | 'arcane-tower'
  | 'temple'
  | 'ruins'
  | 'dungeon'
  | 'mountain'
  | 'forest'
  | 'swamp'
  | 'lake'
  | 'volcano';

export type DangerLevel = 1 | 2 | 3 | 4;

export interface BilingualText {
  en: string;
  az: string;
}

export interface AtlasCategoryMeta {
  id: AtlasCategoryId;
  label: BilingualText;
  color: string;
  bgTint: string;
}

export interface WorldAtlasLocation {
  id: string;
  name: BilingualText;
  category: AtlasCategoryId;
  region: BilingualText;
  ruler: BilingualText;
  population: BilingualText;
  /** Horizontal percent [0..100] on the 2D parchment map */
  xPct: number;
  /** Vertical percent [0..100] on the 2D parchment map */
  yPct: number;
  /** 20x20 grid coordinate (rows A..T, cols 1..20), e.g. 'I10' */
  gridCoord: string;
  danger: DangerLevel;
  lore: BilingualText;
  questHook: BilingualText;
  chroniclePage: number;
  isCustom?: boolean;
}

export interface AtlasRouteEdge {
  id: string;
  fromId: string;
  toId: string;
  kind: 'road' | 'sea' | 'trail';
}

export const WORLD_MAP_IMAGE_URL = './maps/misty_realms_world_2d.jpg';
export const WORLD_MAP_GRID_COLS = 20;
export const WORLD_MAP_GRID_ROWS = 20;
export const GRID_ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRST';

export function pctToGridCoord(xPct: number, yPct: number): string {
  const clampedX = Math.max(0, Math.min(99.99, xPct));
  const clampedY = Math.max(0, Math.min(99.99, yPct));
  const col = Math.floor((clampedX / 100) * WORLD_MAP_GRID_COLS) + 1;
  const rowIdx = Math.floor((clampedY / 100) * WORLD_MAP_GRID_ROWS);
  return `${GRID_ROW_LETTERS[rowIdx]}${col}`;
}

export function gridCoordToPct(coord: string): { xPct: number; yPct: number } | null {
  const m = /^([A-T])(1[0-9]|20|[1-9])$/i.exec(coord.trim());
  if (!m) return null;
  const rowIdx = GRID_ROW_LETTERS.indexOf(m[1].toUpperCase());
  const col = Number(m[2]);
  return {
    xPct: ((col - 0.5) / WORLD_MAP_GRID_COLS) * 100,
    yPct: ((rowIdx + 0.5) / WORLD_MAP_GRID_ROWS) * 100,
  };
}

export const DANGER_LABELS: Record<DangerLevel, BilingualText & { color: string }> = {
  1: { en: 'Low', az: 'Aşağı', color: '#22c55e' },
  2: { en: 'Moderate', az: 'Orta', color: '#eab308' },
  3: { en: 'High', az: 'Yüksək', color: '#f97316' },
  4: { en: 'Extreme', az: 'Ölümcül', color: '#ef4444' },
};

export const ATLAS_CATEGORIES: AtlasCategoryMeta[] = [
  { id: 'city', label: { en: 'City', az: 'Şəhər' }, color: '#f6c46e', bgTint: 'rgba(246, 196, 110, 0.16)' },
  { id: 'mountain', label: { en: 'Mountain', az: 'Dağ' }, color: '#93c5fd', bgTint: 'rgba(147, 197, 253, 0.16)' },
  { id: 'ruins', label: { en: 'Ruins', az: 'Xarabalıq' }, color: '#d6bcfa', bgTint: 'rgba(214, 188, 250, 0.16)' },
  { id: 'dungeon', label: { en: 'Dungeon & Cave', az: 'Zindan & Mağara' }, color: '#f87171', bgTint: 'rgba(248, 113, 113, 0.16)' },
  { id: 'capital', label: { en: 'Capital', az: 'Paytaxt' }, color: '#fbbf24', bgTint: 'rgba(251, 191, 36, 0.2)' },
  { id: 'fortress', label: { en: 'Fortress', az: 'Qala' }, color: '#fdba74', bgTint: 'rgba(253, 186, 116, 0.16)' },
  { id: 'port', label: { en: 'Port', az: 'Liman' }, color: '#38bdf8', bgTint: 'rgba(56, 189, 248, 0.16)' },
  { id: 'arcane-tower', label: { en: 'Arcane Tower', az: 'Sehr Qülləsi' }, color: '#c084fc', bgTint: 'rgba(192, 132, 252, 0.18)' },
  { id: 'temple', label: { en: 'Temple', az: 'Məbəd' }, color: '#fcd34d', bgTint: 'rgba(252, 211, 77, 0.16)' },
  { id: 'forest', label: { en: 'Forest', az: 'Meşə' }, color: '#4ade80', bgTint: 'rgba(74, 222, 128, 0.16)' },
  { id: 'swamp', label: { en: 'Swamp', az: 'Bataqlıq' }, color: '#2dd4bf', bgTint: 'rgba(45, 212, 191, 0.16)' },
  { id: 'lake', label: { en: 'Lake', az: 'Göl' }, color: '#60a5fa', bgTint: 'rgba(96, 165, 250, 0.16)' },
  { id: 'volcano', label: { en: 'Volcano', az: 'Vulkan' }, color: '#fb7185', bgTint: 'rgba(251, 113, 133, 0.18)' },
];

export const CATEGORY_MAP: Record<AtlasCategoryId, AtlasCategoryMeta> = Object.fromEntries(
  ATLAS_CATEGORIES.map((c) => [c.id, c]),
) as Record<AtlasCategoryId, AtlasCategoryMeta>;

export const DEFAULT_WORLD_ATLAS_LOCATIONS: WorldAtlasLocation[] = [
  {
    id: 'loc-silvermere',
    name: { en: 'Silvermere', az: 'Gümüşdiyar' },
    category: 'capital',
    region: { en: 'Central Heartland', az: 'Mərkəzi Düzənliklər' },
    ruler: { en: 'High Steward Aldric III', az: 'Ali İdarəçi Aldrik III' },
    population: { en: '52,400 residents', az: '52 400 sakin' },
    xPct: 49.0,
    yPct: 42.0,
    gridCoord: pctToGridCoord(49.0, 42.0),
    danger: 1,
    lore: {
      en: 'Heart of the Misty Realms, Silvermere rises where the twin silver rivers meet beneath white marble arches and lantern-lit spires. In its grand bazaar, western timber silk, northern furs, and mist-crystal elixirs change hands from dawn until midnight.',
      az: 'Dumanlı Diyarların ürəyi sayılan Gümüşdiyar iki gümüş çayın qovuşduğu yerdə, ağ mərmər tağlar və günəş altında parlayan qüllələrlə tikilib. Böyük bazarında qərb ipəyi, şimal kürkü və duman iksirləri sübhdən gecəyarısına qədər satılır.',
    },
    questHook: {
      en: 'The Royal Archivist offers 400 Mist Crowns for a sealed wax cylinder stolen last night during the Lantern Festival — tracks lead south toward the Old Kingdom ruins.',
      az: 'Saray Arxivçisi Fənər Gecəsində oğurlanmış möhürlü sənəd üçün 400 Duman Tacı mükafat verir — izlər cənuba, Köhnə Krallıq xarabalığına aparır.',
    },
    chroniclePage: 12,
  },
  {
    id: 'loc-ironford',
    name: { en: 'Ironford', az: 'Dəmirboğaz' },
    category: 'city',
    region: { en: 'Whispering Owl Crossroads', az: 'Pıçıltılı Bayquş Yolayrıcı' },
    ruler: { en: 'Guildmaster Borin & Innkeeper Pip', az: 'Gildiya Rəisi Borin & Barmen Pip' },
    population: { en: '18,600 residents', az: '18 600 sakin' },
    xPct: 52.0,
    yPct: 54.0,
    gridCoord: pctToGridCoord(52.0, 54.0),
    danger: 2,
    lore: {
      en: 'Built around the triple stone bridge where every caravan route converges. At the crossroads stands the legendary Whispering Owl Tavern — where adventurers gather at oak tables before setting out into the living world.',
      az: 'Bütün karvan yollarının kəsişdiyi üç tağlı daş körpünün ətrafında salınıb. Məhz bu yolayrıcında macəraçıların palıd masalar ətrafında toplaşdığı məşhur Pıçıltılı Bayquş Tavernası yerləşir.',
    },
    questHook: {
      en: 'A hooded traveler left a torn ambush cipher on Table 01 before vanishing into the fog toward the pine ridge. Three marksmen await tonight’s courier.',
      az: 'Başlıqlı bir səyyah 1-ci stolda cırılmış pusqu məktubu qoyub şam meşəsi istiqamətində dumanda yox olub. Bu gecə karvanı üç oxçu gözləyir.',
    },
    chroniclePage: 19,
  },
  {
    id: 'loc-silvandir',
    name: { en: 'Silvandir Glade', az: 'Silvandir' },
    category: 'city',
    region: { en: 'Western Timberlands', az: 'Qərb Meşələri' },
    ruler: { en: 'Elder Warden Lyralei', az: 'Ağsaqqal Keşikçi Liralei' },
    population: { en: '9,200 residents', az: '9 200 sakin' },
    xPct: 21.5,
    yPct: 49.5,
    gridCoord: pctToGridCoord(21.5, 49.5),
    danger: 1,
    lore: {
      en: 'Timber bridges and carved oak halls woven directly between ancient evergreens. Master bowyers and herbalists trade moon-sap lanterns and silverbark bows across the western frontier.',
      az: 'Qədim şam ağaclarının arasına hörülmüş taxta körpülər və oyma palıd zallar şəhəri. Qərb sərhədinin ən mahir oxçuları və bitki ustaları burada yaşayır.',
    },
    questHook: {
      en: 'The western watch-lanterns dimmed without wind; woodcutters heard rhythmic iron hammering deep inside Gloomwood Forest.',
      az: 'Qərb gözətçi fənərləri küləksiz sönüb; odunçular Zülmət Meşəsinin dərinliyindən ritmik dəmir çəkic səsləri eşidiblər.',
    },
    chroniclePage: 27,
  },
  {
    id: 'loc-goldensand',
    name: { en: 'Goldensand Oasis', az: 'Qızılqum' },
    category: 'city',
    region: { en: 'Southern Dunes', az: 'Cənub Səhraları' },
    ruler: { en: 'Caravan Vizier Tarik', az: 'Karvan Vəziri Tarik' },
    population: { en: '24,800 residents', az: '24 800 sakin' },
    xPct: 40.5,
    yPct: 65.5,
    gridCoord: pctToGridCoord(40.5, 65.5),
    danger: 2,
    lore: {
      en: 'A sandstone citadel ringing a spring-fed oasis amid shifting golden dunes. Spice merchants, astronomers, and relic hunters strike deals under silk canopies cooled by subterranean aqueducts.',
      az: 'Qızılı qum təpələrinin ortasında yeraltı bulaqlar ətrafında ucalan qumdaşı şəhəri. Ədviyyat tacirləri, münəccimlər və artefakt ovçuları burada görüşür.',
    },
    questHook: {
      en: 'A sandstorm uncovered an obsidian doorway half a day’s ride west of the oasis — two scouts entered with lanterns and only one returned speaking in riddles.',
      az: 'Qum fırtınası vahədən yarım günlük məsafədə qara daş qapı açıb — iki kəşfiyyatçı içəri girib, yalnız biri tapmacalarla danışaraq qayıdıb.',
    },
    chroniclePage: 34,
  },
  {
    id: 'loc-pearl-isle',
    name: { en: 'Pearl Isle', az: 'İnci Adası' },
    category: 'city',
    region: { en: 'Eastern Inland Sea', az: 'Şərq Daxili Dənizi' },
    ruler: { en: 'Admiral-Merchant Selin', az: 'Tacir-Admiral Selin' },
    population: { en: '14,100 residents', az: '14 100 sakin' },
    xPct: 65.8,
    yPct: 41.2,
    gridCoord: pctToGridCoord(65.8, 41.2),
    danger: 2,
    lore: {
      en: 'Anchored at the center of the pale-blue islanded inland sea, Pearl Isle prospers on glass-working, pearl diving, and fast skiff ferries linking the eastern highlands with the central plains.',
      az: 'Şərq daxili dənizinin mərkəz adasında yerləşən İnci Adası şüşə sənəti, mirvari ovçuluğu və sürətli yelkənli bərələri ilə şöhrət qazanıb.',
    },
    questHook: {
      en: 'Ferry captains refuse to sail past the northern islet after dusk — blue mist rises from the water and pulls compass needles toward Obsidian Vault.',
      az: 'Bərə kapitanları qaranlıq düşəndən sonra şimal adacığından keçməkdən imtina edir — sudan qalxan mavi duman kompasları Qara Zindana çəkir.',
    },
    chroniclePage: 41,
  },
  {
    id: 'loc-eaglehold',
    name: { en: 'Eaglehold Keep', az: 'Qartalqala' },
    category: 'fortress',
    region: { en: 'Northern Mountain Pass', az: 'Şimal Dağ Keçidi' },
    ruler: { en: 'Commander Vaelen Stonebrow', az: 'Komandan Vaelen Daşqaş' },
    population: { en: '3,400 garrison', az: '3 400 qarnizon' },
    xPct: 37.5,
    yPct: 20.5,
    gridCoord: pctToGridCoord(37.5, 20.5),
    danger: 2,
    lore: {
      en: 'Granite battlements and iron portcullises carved straight into the cliff saddle guarding the sole winter road through the snow peaks. Signal braziers warn the heartland within minutes.',
      az: 'Qarlı zirvələrdən keçən yeganə qış yolunu qoruyan qranit qala və dəmir barmaqlıq darvazalar. Gözətçi məşəlləri təhlükəni dəqiqələr içində paytaxta bildirir.',
    },
    questHook: {
      en: 'The supply wagon from Moonveil Lake is three days overdue; snow-tracks near the lower bridge show clawed boots twice the size of a man.',
      az: 'Aya Gölündən gələn təchizat arabası üç gündür gecikir; aşağı körpüdə qarda adi insan ayağından ikiqat böyük izlər tapılıb.',
    },
    chroniclePage: 48,
  },
  {
    id: 'loc-sunhaven',
    name: { en: 'Sunhaven Port', az: 'Günəşlimanı' },
    category: 'port',
    region: { en: 'Western Bay Coast', az: 'Qərb Sahili' },
    ruler: { en: 'Harbormaster Kaelen', az: 'Liman Rəisi Kaelen' },
    population: { en: '21,300 residents', az: '21 300 sakin' },
    xPct: 24.8,
    yPct: 65.5,
    gridCoord: pctToGridCoord(24.8, 65.5),
    danger: 1,
    lore: {
      en: 'Warm stone piers, creaking shipwright cranes, and cliffside taverns overlooking the western sea. Every exotic spice, parchment map, and foreign rumor arrives first on Sunhaven’s docks.',
      az: 'Qərb dənizinə açılan isti daş körpülər, gəmiqayırma tərsanələri və sahil meyxanaları. Bütün uzaq diyar malları və qəribə xəbərlər ilk bu limana çatır.',
    },
    questHook: {
      en: 'A merchant caravel drifted into harbor at dawn with empty decks, untouched cargo, and a humming brass lantern locked in the captain’s cabin.',
      az: 'Sübhdə limana heyətsiz bir ticarət gəmisi yan alıb — yükünə toxunulmayıb, lakin kapitan otağında səs çıxaran tunc fənər kilidlənib.',
    },
    chroniclePage: 55,
  },
  {
    id: 'loc-starspire',
    name: { en: 'Starspire Tower', az: 'Ulduz Qülləsi' },
    category: 'arcane-tower',
    region: { en: 'Central Ridge', az: 'Mərkəzi Təpələr' },
    ruler: { en: 'Archmage Orvyn of the Veil', az: 'Duman Arximaqı Orvin' },
    population: { en: '320 scholars', az: '320 tədqiqatçı' },
    xPct: 41.5,
    yPct: 51.5,
    gridCoord: pctToGridCoord(41.5, 51.5),
    danger: 2,
    lore: {
      en: 'A slender spire of dark slate and brass astrolabes perched where forest meets desert ridge. Its librarians catalog Sealed Artifacts and train apprentices in Sequence discipline.',
      az: 'Meşə ilə səhra təpələrinin qovşağında ucalan tünd şifer və tunc astrolablı qüllə. Burada Möhürlü Artefaktlar tədqiq edilir və Ardıcıllıq (Sequence) elmi öyrədilir.',
    },
    questHook: {
      en: 'A Grade-1 Veil-Mist Lantern cracked its containment seal in the lower observatory; volunteers with steady Sanity are needed before midnight.',
      az: 'Aşağı rəsədxanada Dərəcə-1 Duman Fənərinin möhürü çatlayıb; gecəyarısına qədər Ağıl (Sanity) dözümü yüksək könüllülər lazımdır.',
    },
    chroniclePage: 63,
  },
  {
    id: 'loc-veilfire-temple',
    name: { en: 'Veilfire Temple', az: 'Duman Məbədi' },
    category: 'temple',
    region: { en: 'Eastern Sea Cliffs', az: 'Şərq Qayalıqları' },
    ruler: { en: 'Oracle Sera of the Ash', az: 'Kül Kahini Sera' },
    population: { en: '480 acolytes', az: '480 rahib' },
    xPct: 83.5,
    yPct: 51.5,
    gridCoord: pctToGridCoord(83.5, 51.5),
    danger: 3,
    lore: {
      en: 'Carved from basalt cliffs battered by eastern waves, its tiered braziers burn pale violet flame fueled by volcanic vents. Pilgrims journey here to purge artifact backlash.',
      az: 'Şərq dalğalarının döydüyü bazalt qayalarda yonulmuş bu məbədin ocaqları vulkan qazından bənövşəyi alovla yanır. Zəvvarlar artefakt əks-təsirindən təmizlənmək üçün bura gəlir.',
    },
    questHook: {
      en: 'The inner sanctum chime has rung three nights in a row without anyone touching the bell rope — Oracle Sera suspects a breach in the cellar catacombs.',
      az: 'İçəri məbədin zəngi üç gecədir heç kim toxunmadan çalır — Kahin Sera zirzəmi katakombalarında yarıq açıldığından şübhələnir.',
    },
    chroniclePage: 70,
  },
  {
    id: 'loc-old-kingdom',
    name: { en: 'Old Kingdom Ruins', az: 'Köhnə Krallıq' },
    category: 'ruins',
    region: { en: 'Central Heartland', az: 'Mərkəzi Düzənliklər' },
    ruler: { en: 'Unclaimed (Bandit Clans)', az: 'Sahibsiz (Quldur Dəstələri)' },
    population: { en: 'Abandoned', az: 'Tərk edilmiş' },
    xPct: 58.2,
    yPct: 62.5,
    gridCoord: pctToGridCoord(58.2, 62.5),
    danger: 3,
    lore: {
      en: 'Moss-draped viaducts, shattered coronation plazas, and half-buried vaults from the First Mist Era. Treasure seekers brave collapsing stonework for ancient bronze seals.',
      az: 'Birinci Duman Dövründən qalma mamırlı su kəmərləri, dağılmış meydanlar və yarı-basdırılmış xəzinə zirzəmiləri. Qədim tunc möhürlər axtaranlar tez-tez bura üz tutur.',
    },
    questHook: {
      en: 'Night thieves from Ironford cached their stolen royal strongbox inside the sunken bell-tower vault — guarded by tripwire chimes.',
      az: 'Dəmirboğazdan qaçan gecə oğruları oğurlanmış kral sandığını çökük zəng qülləsinin zirzəmisində gizlədiblər.',
    },
    chroniclePage: 78,
  },
  {
    id: 'loc-sunken-city',
    name: { en: 'Sunken City of Thalor', az: 'Batıq Şəhər' },
    category: 'ruins',
    region: { en: 'Southern Crescent Bay', az: 'Cənub Körfəzi' },
    ruler: { en: 'Tide Spirits & Salvagers', az: 'Dalğa Ruhları & Qəvvaslar' },
    population: { en: 'Submerged', az: 'Su altında' },
    xPct: 55.0,
    yPct: 79.5,
    gridCoord: pctToGridCoord(55.0, 79.5),
    danger: 3,
    lore: {
      en: 'At low tide, barnacle-crusted obelisks and marble roofs break the turquoise surface of the southern bay. Salvage sloops race the incoming current to haul up sealed amphorae.',
      az: 'Çəkilmə vaxtı mərmər damlar və sütun başları cənub körfəzinin sularından boylanır. Qəvvas gəmiləri qabarma gəlmədən möhürlü amforaları çıxarmağa çalışır.',
    },
    questHook: {
      en: 'A golden astrolabe surfaced during yesterday’s spring tide, inscribed with coordinates to an uncharted island off the southeast shoals.',
      az: 'Dünənki çəkilmədə üzə çıxan qızıl astrolabın üstündə cənub-şərq sularındakı adsız bir adanın koordinatları həkk olunub.',
    },
    chroniclePage: 84,
  },
  {
    id: 'loc-obsidian-vault',
    name: { en: 'Obsidian Vault', az: 'Qara Zindan' },
    category: 'dungeon',
    region: { en: 'Eastern Crags', az: 'Şərq Qayaları' },
    ruler: { en: 'The Iron Warden (Construct)', az: 'Dəmir Mühafizəçi (Konstrukt)' },
    population: { en: 'Unknown', az: 'Naməlum' },
    xPct: 74.0,
    yPct: 46.5,
    gridCoord: pctToGridCoord(74.0, 46.5),
    danger: 4,
    lore: {
      en: 'A fortress-prison hewn beneath black volcanic rock to lock away rogue artifacts and cursed warlords. Its massive iron portcullis only opens once every lunar eclipse.',
      az: 'Nəzarətdən çıxmış artefaktları və lənətlənmiş sərkərdələri həbs etmək üçün qara vulkanik qayanın altında oyulmuş zindan. Dəmir barmaqlığı yalnız ay tutulmasında açılır.',
    },
    questHook: {
      en: 'Three heavy prison chains snapped last night — something dragged an iron-banded chest out through the northern vent shaft.',
      az: 'Keçən gecə üç qalın zindan zənciri qırılıb — naməlum bir varlıq şimal baca keçidindən dəmir bəndli sandığı çıxarıb aparıb.',
    },
    chroniclePage: 92,
  },
  {
    id: 'loc-gryphon-caverns',
    name: { en: 'Gryphon Caverns', az: 'Qrif Mağaraları' },
    category: 'dungeon',
    region: { en: 'Southwestern Canyon', az: 'Cənub-Qərb Kanyonu' },
    ruler: { en: 'Stormwing Broodmother', az: 'Fırtınaqanad Ana Qrif' },
    population: { en: 'Wild Lairs', az: 'Vəhşi yuvalar' },
    xPct: 31.0,
    yPct: 73.5,
    gridCoord: pctToGridCoord(31.0, 73.5),
    danger: 3,
    lore: {
      en: 'Wind-carved limestone tunnels riddled with glowing quartz veins and high cliffside nests. Sky-riders once tamed fledgling gryphons here before the lower caverns flooded with mist.',
      az: 'Parlayan kvars damarlı külək oyuğu əhəngdaşı mağaraları. Bir vaxtlar səma süvariləri qrif balalarını burada əhliləşdirirdi.',
    },
    questHook: {
      en: 'A wounded gryphon dropped a leather courier satchel near Sunhaven’s road — inside is a map marking a hidden crystal chamber inside the caverns.',
      az: 'Yaralı bir qrif Günəşlimanı yolunda dəri çanta salıb — içində mağaradakı gizli kristal otağın xəritəsi var.',
    },
    chroniclePage: 99,
  },
  {
    id: 'loc-wyrmcrest',
    name: { en: 'Wyrmcrest Peak', az: 'Əjdaha Zirvəsi' },
    category: 'mountain',
    region: { en: 'Northern Spine', az: 'Şimal Sıra Dağları' },
    ruler: { en: 'Ashen Wyrm Vharaxis', az: 'Kül Əjdahası Varaksis' },
    population: { en: 'Uninhabited', az: 'Yaşayışsız' },
    xPct: 62.5,
    yPct: 14.5,
    gridCoord: pctToGridCoord(62.5, 14.5),
    danger: 4,
    lore: {
      en: 'The tallest razor-edged mountain on the continent, crowned by perpetual blizzard clouds and warm geothermal caves where an ancient scaled sovereign slumbers atop forgotten gold.',
      az: 'Qitənin ən uca iti zirvəsi — daimi qar fırtınasının üstündə qədim bir əjdahanın yatdığı isti mağaralarla tanınır.',
    },
    questHook: {
      en: 'Shepherds report molten embers drifting down from the snowline — either Vharaxis is waking, or treasure hunters breached the outer hoard.',
      az: 'Çobanlar qarlı zirvədən köz qığılcımları düşdüyünü görüblər — ya Varaksis oyanır, ya da xəzinə ovçuları mağaraya girib.',
    },
    chroniclePage: 108,
  },
  {
    id: 'loc-cloudspire',
    name: { en: 'Cloudspire Peak', az: 'Bulud Dağı' },
    category: 'mountain',
    region: { en: 'Northwestern Alps', az: 'Şimal-Qərb Zirvələri' },
    ruler: { en: 'Wind Monks of the Summit', az: 'Zirvə Külək Rahibləri' },
    population: { en: '190 hermits', az: '190 rahib' },
    xPct: 33.8,
    yPct: 12.2,
    gridCoord: pctToGridCoord(33.8, 12.2),
    danger: 2,
    lore: {
      en: 'Steep terraced stairways wind above the cloud deck to wooden wind-chime monasteries. Travelers brave the thin air to seek prophecy or forge lightweight storm-steel.',
      az: 'Buludların üstündən keçən daş pilləkənlər taxta külək-zəngi monastırlarına aparır. Səyyahlar kehanət və yüngül fırtına-poladı üçün bura dırmaşır.',
    },
    questHook: {
      en: 'A frozen sky-skiff crashed on the eastern glacier carrying a sealed parcel addressed to Silvermere’s High Steward.',
      az: 'Şərq buzlağına düşən hava qayığının içində Gümüşdiyar Ali İdarəçisinə ünvanlanmış möhürlü bağlama qalıb.',
    },
    chroniclePage: 115,
  },
  {
    id: 'loc-frostwall',
    name: { en: 'Frostwall Ridge', az: 'Buz Səddi' },
    category: 'mountain',
    region: { en: 'Far Northern Glacier', az: 'Uzaq Şimal Buzlağı' },
    ruler: { en: 'Ice-Bound Watchers', az: 'Buz Gözətçiləri' },
    population: { en: 'Outpost Ruins', az: 'Köhnə postlar' },
    xPct: 49.0,
    yPct: 10.8,
    gridCoord: pctToGridCoord(49.0, 10.8),
    danger: 4,
    lore: {
      en: 'A sheer wall of blue glacial ice split by ancient watch-towers erected to hold back northern frost-wraiths. Even summer sun barely softens the howling passes.',
      az: 'Şimal buz ruhlarını saxlamaq üçün tikilmiş qədim gözətçi bürcləri ilə bölünən nəhəng mavi buz divarı.',
    },
    questHook: {
      en: 'The center beacon-tower froze solid from the inside out, trapping a scholar’s frost-resistant expedition journal on its upper gallery.',
      az: 'Mərkəzi mayak qülləsi içəridən donub və yuxarı eyvanda bir tədqiqatçının donmayan ekspedisiya gündəliyi qalıb.',
    },
    chroniclePage: 122,
  },
  {
    id: 'loc-gloomwood',
    name: { en: 'Gloomwood Forest', az: 'Zülmət Meşəsi' },
    category: 'forest',
    region: { en: 'Western Timberlands', az: 'Qərb Meşələri' },
    ruler: { en: 'Untamed (Mire Goblins & Stalkers)', az: 'Vəhşi (Meşə Quldurları)' },
    population: { en: 'Wilderness', az: 'Vəhşi meşə' },
    xPct: 26.5,
    yPct: 41.0,
    gridCoord: pctToGridCoord(26.5, 41.0),
    danger: 3,
    lore: {
      en: 'Towering pines lock canopies so tight that noon feels like twilight. The Night Road winds through its mossy boulders — a favorite ambush ground for raiders and shadow beasts.',
      az: 'Nəhəng şam ağaclarının çətiri günortanı belə alaqaranlığa çevirir. Mamırlı qayalar arasından keçən Gecə Yolu quldurların sevimli pusqu yeridir.',
    },
    questHook: {
      en: 'Tonight’s Night Road Ambush: a broken supply cart blocks the pine bend while emerald eyes gleam between the trunks.',
      az: 'Gecə Yolu Pusqusu: şam döngəsində sınmış araba yolu kəsib, ağacların arasından yaşıl gözlər parlayır.',
    },
    chroniclePage: 130,
  },
  {
    id: 'loc-sorrowfen',
    name: { en: 'Sorrowfen Marsh', az: 'Kədər Bataqlığı' },
    category: 'swamp',
    region: { en: 'Southeastern Delta', az: 'Cənub-Şərq Deltası' },
    ruler: { en: 'Bog Alchemists & Will-o’-Wisps', az: 'Bataqlıq Kimyagərləri' },
    population: { en: 'Stilt Villages (~600)', az: 'Dirəkli kəndlər (~600)' },
    xPct: 68.5,
    yPct: 75.0,
    gridCoord: pctToGridCoord(68.5, 75.0),
    danger: 3,
    lore: {
      en: 'Tangled cypress roots, sunken wooden causeways, and glowing swamp-gas lanterns floating over black water. Rare moon-lilies prized by healers bloom only here.',
      az: 'Dolaşıq sərv kökləri, batıq taxta keçidlər və qara suyun üstündə süzən bataqlıq işıqları. Təbiblərin axtardığı nadir ay-zanbağı yalnız burada bitir.',
    },
    questHook: {
      en: 'An alchemist offers an epic restorative potion for three fresh moon-lilies — warning never to follow blue lights off the plank bridges.',
      az: 'Bir kimyagər üç təzə ay-zanbağı qarşılığında nadir şəfa iksiri verir, amma taxta körpüdən kənardakı mavi işıqların ardınca getməməyi tapşırır.',
    },
    chroniclePage: 138,
  },
  {
    id: 'loc-moonveil-lake',
    name: { en: 'Moonveil Lake', az: 'Aya Gölü' },
    category: 'lake',
    region: { en: 'Northern Forest Basin', az: 'Şimal Meşə Hövzəsi' },
    ruler: { en: 'Lake Keepers Circle', az: 'Göl Mühafizləri Dairəsi' },
    population: { en: '1,100 lakeside folk', az: '1 100 sahil sakini' },
    xPct: 31.2,
    yPct: 35.5,
    gridCoord: pctToGridCoord(31.2, 35.5),
    danger: 1,
    lore: {
      en: 'A mirror-still forest lake fed by glacial meltwater. On cloudless nights, the water reflects constellations that do not appear in the sky above — a sacred landmark for navigators.',
      az: 'Buzlaq suları ilə qidalanan güzgü kimi sakit meşə gölü. Açıq gecələrdə suda səmada görünməyən ulduz xəritələri əks olunur.',
    },
    questHook: {
      en: 'Fishermen pulled up a silver-inlaid key engraved with the Whispering Owl emblem — its twin lock lies somewhere beneath the tavern cellar.',
      az: 'Balıqçılar sudan üstündə Pıçıltılı Bayquş nişanı olan gümüş açar çıxarıblar — onun kilidi taverna zirzəmisinin dərinliyindədir.',
    },
    chroniclePage: 144,
  },
  {
    id: 'loc-cinderpeak',
    name: { en: 'Cinderpeak Volcano', az: 'Alov Dağı' },
    category: 'volcano',
    region: { en: 'Eastern Ashlands', az: 'Şərq Kül Düzənliyi' },
    ruler: { en: 'Forge-Kin Smiths & Magma Elementals', az: 'Od Dəmirçiləri & Maqma Ruhları' },
    population: { en: 'Forge Outposts', az: 'Dəmirçi düşərgələri' },
    xPct: 79.2,
    yPct: 32.0,
    gridCoord: pctToGridCoord(79.2, 32.0),
    danger: 4,
    lore: {
      en: 'A smoking caldera sending ash plumes across the eastern strait. Master runic smiths risk rivers of molten stone to temper blades capable of shattering high-grade seals.',
      az: 'Şərq boğazına tüstü saçan aktiv vulkan krateri. Runa dəmirçiləri güclü möhürləri yara bilən qılıncları məhz buranın lava ocaqlarında döyürlər.',
    },
    questHook: {
      en: 'The caldera rumbled twice this morning; Forge-Master Korin needs a cooling mist-stone escorted from Pearl Isle before the lower foundry floods.',
      az: 'Krater bu səhər iki dəfə guruldayıb; Usta Korin aşağı dəmirxana dolmadan İnci Adasından soyuducu duman-daşı gətirilməsini istəyir.',
    },
    chroniclePage: 152,
  },
];

export const DEFAULT_ATLAS_ROUTES: AtlasRouteEdge[] = [
  { id: 'r-1', fromId: 'loc-eaglehold', toId: 'loc-silvermere', kind: 'road' },
  { id: 'r-2', fromId: 'loc-silvermere', toId: 'loc-ironford', kind: 'road' },
  { id: 'r-3', fromId: 'loc-ironford', toId: 'loc-old-kingdom', kind: 'road' },
  { id: 'r-4', fromId: 'loc-ironford', toId: 'loc-starspire', kind: 'road' },
  { id: 'r-5', fromId: 'loc-starspire', toId: 'loc-goldensand', kind: 'road' },
  { id: 'r-6', fromId: 'loc-goldensand', toId: 'loc-sunhaven', kind: 'road' },
  { id: 'r-7', fromId: 'loc-sunhaven', toId: 'loc-silvandir', kind: 'road' },
  { id: 'r-8', fromId: 'loc-silvandir', toId: 'loc-gloomwood', kind: 'trail' },
  { id: 'r-9', fromId: 'loc-gloomwood', toId: 'loc-moonveil-lake', kind: 'trail' },
  { id: 'r-10', fromId: 'loc-moonveil-lake', toId: 'loc-silvermere', kind: 'road' },
  { id: 'r-11', fromId: 'loc-silvermere', toId: 'loc-pearl-isle', kind: 'sea' },
  { id: 'r-12', fromId: 'loc-pearl-isle', toId: 'loc-obsidian-vault', kind: 'sea' },
  { id: 'r-13', fromId: 'loc-pearl-isle', toId: 'loc-cinderpeak', kind: 'trail' },
  { id: 'r-14', fromId: 'loc-old-kingdom', toId: 'loc-sorrowfen', kind: 'trail' },
  { id: 'r-15', fromId: 'loc-ironford', toId: 'loc-sunken-city', kind: 'sea' },
  { id: 'r-16', fromId: 'loc-sunhaven', toId: 'loc-gryphon-caverns', kind: 'trail' },
  { id: 'r-17', fromId: 'loc-eaglehold', toId: 'loc-cloudspire', kind: 'trail' },
  { id: 'r-18', fromId: 'loc-eaglehold', toId: 'loc-frostwall', kind: 'trail' },
  { id: 'r-19', fromId: 'loc-frostwall', toId: 'loc-wyrmcrest', kind: 'trail' },
  { id: 'r-20', fromId: 'loc-obsidian-vault', toId: 'loc-veilfire-temple', kind: 'trail' },
];

export function filterAtlasLocations(
  locations: WorldAtlasLocation[],
  query: string,
  activeCategory: AtlasCategoryId | null,
): WorldAtlasLocation[] {
  const q = query.trim().toLowerCase();
  return locations.filter((loc) => {
    if (activeCategory && loc.category !== activeCategory) return false;
    if (!q) return true;
    const haystack = [
      loc.name.en,
      loc.name.az,
      loc.region.en,
      loc.region.az,
      loc.ruler.en,
      loc.ruler.az,
      loc.gridCoord,
      loc.lore.en,
      loc.lore.az,
      loc.questHook.en,
      loc.questHook.az,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}
