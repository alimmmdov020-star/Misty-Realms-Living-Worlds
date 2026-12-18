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
    appTitle: 'DumanlÄ± Diyarlar Â· CanlÄ± XÉ™ritÉ™',
    lookAround: 'Ætrafa Bax',
    lookAroundSub: 'Look Around (Scry)',
    returnToTable: 'Masaya QayÄ±t',
    returnToTableSub: 'Return to Table',
    scryingAs: 'Sehrli baxÄ±ÅŸ',
    dragToLook: 'SÃ¼rÃ¼ÅŸdÃ¼r â€” É™trafa bax Â· Ã‡arx â€” yaxÄ±nlaÅŸdÄ±r',
    visionRadius: 'GÃ¶rmÉ™ mÉ™safÉ™si',
    autoOrbit: 'Avto-fÄ±rlanma',
    heading: 'Ä°stiqamÉ™t',
    doubleClickPin: 'Ætrafa baxmaq Ã¼Ã§Ã¼n cÃ¼t klik',
    you: 'SÉ™n',
    role: 'Rol',
    player: 'OyunÃ§u',
    dm: 'DM',
    hero: 'QÉ™hrÉ™man',
    dmTools: 'DM AlÉ™tlÉ™ri',
    tool: 'AlÉ™t',
    toolInspect: 'Bax',
    toolReveal: 'Duman aÃ§',
    toolMove: 'Pin daÅŸÄ±',
    target: 'HÉ™dÉ™f',
    wholeParty: 'BÃ¼tÃ¼n dÉ™stÉ™',
    brush: 'FÄ±rÃ§a radiusu',
    revealAll: 'HamÄ±sÄ±nÄ± aÃ§',
    resetFog: 'DumanÄ± sÄ±fÄ±rla',
    hideFog: 'OyunÃ§uya gizlÉ™t',
    dmPreviewHint: 'DM gÃ¶rÃ¼nÃ¼ÅŸÃ¼: duman ÅŸÉ™ffaf Ã¶nizlÉ™mÉ™dir.',
    moveHintPlayer: 'XÉ™ritÉ™dÉ™ kliklÉ™yib pininizi hÉ™rÉ™kÉ™t etdirin.',
    moveMyPin: 'Pinimi daÅŸÄ±',
    stopMoving: 'DaÅŸÄ±manÄ± dayandÄ±r',
    region: 'Region',
    fogLegend: 'QaranlÄ±q duman = kÉ™ÅŸf olunmamÄ±ÅŸ',
    kinds: { village: 'KÉ™nd', tavern: 'Meyxana', forge: 'DÉ™mirxana', arena: 'Arena', bossLair: 'Boss yuvasÄ±' },
    cardinal: ['Åž', 'ÅžÅžq', 'Åžq', 'CÅžq', 'C', 'CQ', 'Q', 'ÅžQ'],
  },
  en: {
    appTitle: 'Misty Realms Â· Living Map',
    lookAround: 'Look Around (Scry)',
    lookAroundSub: 'Ætrafa Bax',
    returnToTable: 'Return to Table',
    returnToTableSub: 'Masaya QayÄ±t',
    scryingAs: 'Scrying as',
    dragToLook: 'Drag to look around Â· Scroll to zoom',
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

