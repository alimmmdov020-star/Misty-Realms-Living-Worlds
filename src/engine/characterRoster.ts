/**
 * Official Misty Realms Character Roster.
 *
 * Maps the user's finalized stylized low-poly character portraits (Barkeep front/back,
 * Dice-clad Dungeon Master, and 3 Playable Heroes) to their exact Meshy AI rigged `.glb`
 * drop-in paths under `public/models/external/`.
 */

export type CharacterRosterRole = 'npc-barkeep' | 'dm' | 'player';
export type PlayerAvatarId = 'dwarf-warrior' | 'fryingpan-adventurer' | 'jolly-elf-archer';

export interface RosterCharacterSpec {
  id: 'barkeep' | 'dm-dice-master' | PlayerAvatarId;
  role: CharacterRosterRole;
  nameAz: string;
  nameEn: string;
  subtitleAz: string;
  subtitleEn: string;
  portraitFrontUrl: string;
  portraitBackUrl?: string;
  /** Exact path where the Meshy AI rigged `.glb` should be placed once exported. */
  targetGlbPath: string;
  /** Fallback rigged `.glb` currently bundled in the repo until custom Meshy `.glb` is dropped in. */
  fallbackGlbPath: string;
  targetHeightMeters: number;
  recommendedAnimations: readonly string[];
  accent: string;
}

export const BARKEEP_CHARACTER: RosterCharacterSpec = {
  id: 'barkeep',
  role: 'npc-barkeep',
  nameAz: 'Taverna Barmeni',
  nameEn: 'Tavern Barkeep',
  subtitleAz: 'Önlü-arxalı hazır · Taverna sahibi & görəv verən',
  subtitleEn: 'Front & back ready · Innkeeper & quest giver',
  portraitFrontUrl: './concept-3d/characters/roster/barkeep_front.png',
  portraitBackUrl: './concept-3d/characters/roster/barkeep_back.png',
  targetGlbPath: './models/external/npc_barkeep_rigged.glb',
  fallbackGlbPath: './models/external/npc_barkeep_rigged.glb',
  targetHeightMeters: 1.38,
  recommendedAnimations: ['Idle', 'Talk with Hands Open', 'Chair Sit Idle Male', 'Walking', 'Running', 'Attack'],
  accent: '#d49b3e',
};

export const DM_CHARACTER: RosterCharacterSpec = {
  id: 'dm-dice-master',
  role: 'dm',
  nameAz: 'Zər Ustası (Master DM)',
  nameEn: 'Dice Master (DM)',
  subtitleAz: 'Qızıl D20 talisman · Dünya və qızıl idarəçisi',
  subtitleEn: 'Golden D20 talisman · World & economy master',
  portraitFrontUrl: './concept-3d/characters/roster/dm_dice_master.png',
  targetGlbPath: './models/external/dm_dice_master_rigged.glb',
  fallbackGlbPath: './models/external/dm_dice_master_rigged.glb',
  targetHeightMeters: 1.72,
  recommendedAnimations: ['Idle', 'Talk with Hands Open', 'Chair Sit Idle Male', 'Over Shoulder Throw', 'Walking', 'Running', 'Attack'],
  accent: '#a855f7',
};

export const PLAYER_ROSTER_CHARACTERS: readonly RosterCharacterSpec[] = [
  {
    id: 'dwarf-warrior',
    role: 'player',
    nameAz: 'Cücə Döyüşçü',
    nameEn: 'Dwarf Warrior',
    subtitleAz: 'Buynuzlu dəbilqə · Tank & yaxın döyüş',
    subtitleEn: 'Horned helm · Frontline tank & melee',
    portraitFrontUrl: './concept-3d/characters/roster/hero_dwarf_warrior.png',
    targetGlbPath: './models/external/hero_dwarf_warrior_rigged.glb',
    fallbackGlbPath: './models/external/hero_dwarf_warrior_rigged.glb',
    targetHeightMeters: 1.42,
    recommendedAnimations: ['Idle', 'Talk with Hands Open', 'Chair Sit Idle Male', 'Over Shoulder Throw', 'Walking', 'Running', 'Attack'],
    accent: '#f59e0b',
  },
  {
    id: 'fryingpan-adventurer',
    role: 'player',
    nameAz: 'Tavalı Səyyah',
    nameEn: 'Skillet Adventurer',
    subtitleAz: 'Belində tava & kəndir · Çevik macəraçı',
    subtitleEn: 'Frying pan & rope · Scrappy explorer',
    portraitFrontUrl: './concept-3d/characters/roster/hero_fryingpan_adventurer.png',
    targetGlbPath: './models/external/hero_fryingpan_adventurer_rigged.glb',
    fallbackGlbPath: './models/external/hero_fryingpan_adventurer_rigged.glb',
    targetHeightMeters: 1.74,
    recommendedAnimations: ['Idle', 'Talk with Hands Open', 'Chair Sit Idle Male', 'Over Shoulder Throw', 'Walking', 'Running', 'Attack'],
    accent: '#38bdf8',
  },
  {
    id: 'jolly-elf-archer',
    role: 'player',
    nameAz: 'Şən Elf Oxçu',
    nameEn: 'Jolly Elf Archer',
    subtitleAz: 'Zınqırovlu papaq & yay · Uzaq məsafə',
    subtitleEn: 'Bell cap & bow · Cheerful ranger',
    portraitFrontUrl: './concept-3d/characters/roster/hero_jolly_elf_archer.png',
    targetGlbPath: './models/external/hero_jolly_elf_archer_rigged.glb',
    fallbackGlbPath: './models/external/hero_jolly_elf_archer_rigged.glb',
    targetHeightMeters: 1.36,
    recommendedAnimations: ['Idle', 'Talk with Hands Open', 'Chair Sit Idle Male', 'Over Shoulder Throw', 'Walking', 'Running', 'Attack'],
    accent: '#4ade80',
  },
];

export const ALL_ROSTER_CHARACTERS: readonly RosterCharacterSpec[] = [
  BARKEEP_CHARACTER,
  DM_CHARACTER,
  ...PLAYER_ROSTER_CHARACTERS,
];

export function isValidPlayerAvatarId(value: unknown): value is PlayerAvatarId {
  return (
    value === 'dwarf-warrior' ||
    value === 'fryingpan-adventurer' ||
    value === 'jolly-elf-archer'
  );
}
