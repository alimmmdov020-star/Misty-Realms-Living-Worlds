import type { Locale, PoiKind } from './tabletopBlueprint';

export interface MapStrings {
  appTitle: string;
  lookAround: string;
  lookAroundSub: string;
  returnToTable: string;
  returnToTableSub: string;
  scryingAs: string;
  dragToLook: string;
  visionRadius: string;
  autoOrbit: string;
  heading: string;
  doubleClickPin: string;
  you: string;
  role: string;
  player: string;
  dm: string;
  hero: string;
  dmTools: string;
  tool: string;
  toolInspect: string;
  toolReveal: string;
  toolMove: string;
  target: string;
  wholeParty: string;
  brush: string;
  revealAll: string;
  resetFog: string;
  hideFog: string;
  dmPreviewHint: string;
  moveHintPlayer: string;
  moveMyPin: string;
  stopMoving: string;
  region: string;
  fogLegend: string;
  kinds: Record<PoiKind, string>;
  cardinal: string[];
}

export const MAP_STRINGS: Record<Locale, MapStrings> = {
  az: {
    appTitle: 'Dumanlı Diyarlar · Canlı Xəritə',
    lookAround: 'Ətrafa Bax',
    lookAroundSub: 'Look Around (Scry)',
    returnToTable: 'Masaya Qayıt',
    returnToTableSub: 'Return to Table',
    scryingAs: 'Sehrli baxış',
    dragToLook: 'Sürüşdür — ətrafa bax · Çarx — yaxınlaşdır',
    visionRadius: 'Görmə məsafəsi',
    autoOrbit: 'Avto-fırlanma',
    heading: 'İstiqamət',
    doubleClickPin: 'Ətrafa baxmaq üçün cüt klik',
    you: 'Sən',
    role: 'Rol',
    player: 'Oyunçu',
    dm: 'DM',
    hero: 'Qəhrəman',
    dmTools: 'DM Alətləri',
    tool: 'Alət',
    toolInspect: 'Bax',
    toolReveal: 'Duman aç',
    toolMove: 'Pin daşı',
    target: 'Hədəf',
    wholeParty: 'Bütün dəstə',
    brush: 'Fırça radiusu',
    revealAll: 'Hamısını aç',
    resetFog: 'Dumanı sıfırla',
    hideFog: 'Oyunçuya gizlət',
    dmPreviewHint: 'DM görünüşü: duman şəffaf önizləmədir.',
    moveHintPlayer: 'Xəritədə klikləyib pininizi hərəkət etdirin.',
    moveMyPin: 'Pinimi daşı',
    stopMoving: 'Daşımanı dayandır',
    region: 'Region',
    fogLegend: 'Qaranlıq duman = kəşf olunmamış',
    kinds: { village: 'Kənd', tavern: 'Meyxana', forge: 'Dəmirxana', arena: 'Arena', bossLair: 'Boss yuvası' },
    cardinal: ['Ş', 'ŞŞq', 'Şq', 'CŞq', 'C', 'CQ', 'Q', 'ŞQ'],
  },
  en: {
    appTitle: 'Misty Realms · Living Map',
    lookAround: 'Look Around (Scry)',
    lookAroundSub: 'Ətrafa Bax',
    returnToTable: 'Return to Table',
    returnToTableSub: 'Masaya Qayıt',
    scryingAs: 'Scrying as',
    dragToLook: 'Drag to look around · Scroll to zoom',
    visionRadius: 'Vision radius',
    autoOrbit: 'Auto-orbit',
    heading: 'Heading',
    doubleClickPin: 'Double-click to look around',
    you: 'You',
    role: 'Role',
    player: 'Player',
    dm: 'DM',
    hero: 'Hero',
    dmTools: 'DM Tools',
    tool: 'Tool',
    toolInspect: 'Inspect',
    toolReveal: 'Reveal fog',
    toolMove: 'Move pin',
    target: 'Target',
    wholeParty: 'Whole party',
    brush: 'Brush radius',
    revealAll: 'Reveal all',
    resetFog: 'Reset fog',
    hideFog: 'Hide for player',
    dmPreviewHint: 'DM view: fog is a translucent preview.',
    moveHintPlayer: 'Click the map to move your pin.',
    moveMyPin: 'Move my pin',
    stopMoving: 'Stop moving',
    region: 'Region',
    fogLegend: 'Dark mist = unexplored',
    kinds: { village: 'Village', tavern: 'Tavern', forge: 'Forge', arena: 'Arena', bossLair: 'Boss Lair' },
    cardinal: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  },
};
