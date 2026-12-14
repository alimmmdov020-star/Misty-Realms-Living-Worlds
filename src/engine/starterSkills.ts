import { PlayableCardItem } from './types';
import { getSkillArtworkDataUrl, SkillArtMotif } from '../scene/skillCardArt';

interface SkillSeed {
  id: string;
  type: 'ACTIVE_ABILITY' | 'PASSIVE_TRAIT' | 'REACTION_SKILL';
  rarity: PlayableCardItem['rarity'];
  motif: SkillArtMotif;
  accentColor: string;
  title: { en: string; az: string };
  levelLabel: { en: string; az: string };
  cooldownLabel: { en: string; az: string };
  linkedDieId?: string;
  isBound?: boolean;
  modifiers: PlayableCardItem['modifiers'];
  traits: { en: string[]; az: string[] };
  flowingLore: { en: string[]; az: string[] };
  secretDmNote?: { en: string; az: string };
}

const PURE_SKILL_SEEDS: SkillSeed[] = [
  {
    id: 'skill-01-astral-nova',
    type: 'ACTIVE_ABILITY',
    rarity: 'MYTHIC',
    motif: 'astral-nova',
    accentColor: '#67e8f9',
    title: { en: 'Astral Nova', az: 'Astral Partlayış' },
    levelLabel: { en: 'Active Skill · Tier IV', az: 'Aktiv Bacarıq · Səv. IV' },
    cooldownLabel: { en: '1/Encounter', az: '1/Döyüş' },
    linkedDieId: 'die-tome-skin-d20',
    isBound: true,
    modifiers: [
      { targetType: 'diceStat', statCode: 'INT', flatBonus: 2 },
      { targetType: 'physicalStat', statCode: 'RESONANCE', percentBonus: 12 },
    ],
    traits: {
      en: [
        '✦ Active Cast: Unleashes a starlight pulse (Astral D20 + INT)',
        '✦ Attuned Bonus: +2 INT & +12% Spirit Resonance',
        '✦ Illuminates hidden foes within 15m of the crossroads',
      ],
      az: [
        '✦ Aktiv İstifadə: Ulduz işığı dalğası buraxır (Astral D20 + INT)',
        '✦ Aktiv Bağ: +2 Zəka və +12% Rezonans artırır',
        '✦ 15m radiusda gizlənən düşmənləri üzə çıxarır',
      ],
    },
    flowingLore: {
      en: [
        'Drawn directly from constellations above the Whispering Owl tavern, collapsing into a blinding ring of sapphire runes.',
      ],
      az: [
        'Pıçıldayan Bayquş tavernasının üstündəki ulduzlardan güc alaraq parlaq mavi runa halqası kimi yayılır.',
      ],
    },
    secretDmNote: {
      en: 'DM Note: Deals double resonance damage to shadow illusions.',
      az: 'DM Qeydi: Kölgə illüziyalarına ikiqat təsir göstərir.',
    },
  },
  {
    id: 'skill-02-mist-step',
    type: 'ACTIVE_ABILITY',
    rarity: 'LEGENDARY',
    motif: 'mist-step',
    accentColor: '#5eead4',
    title: { en: 'Mist-Step Blink', az: 'Duman Addımı Sıçrayışı' },
    levelLabel: { en: 'Active Skill · Tier III', az: 'Aktiv Bacarıq · Səv. III' },
    cooldownLabel: { en: '2 Turns', az: '2 Gediş' },
    linkedDieId: 'die-bloodmoon-d12',
    modifiers: [
      { targetType: 'diceStat', statCode: 'DEX', flatBonus: 2 },
      { targetType: 'physicalStat', statCode: 'SPEED', flatBonus: 1.2 },
    ],
    traits: {
      en: [
        '✦ Instant Blink: Dissolve into silver fog and reappear 12m away',
        '✦ Avoids opportunity attacks while crossing ambush lines',
        '✦ Attuned Bonus: +2 DEX & +1.2 m/s Move Speed',
      ],
      az: [
        '✦ Ani Sıçrayış: Gümüşü dumana çevrilərək 12m kənarda peyda ol',
        '✦ Pusqu xəttini keçəndə əks-zərbədən yayınır',
        '✦ Aktiv Bağ: +2 Çeviklik və +1.2 m/s Sürət',
      ],
    },
    flowingLore: {
      en: ['Where your boot leaves the wet cobblestone, only a curl of cool tavern mist lingers.'],
      az: ['Addım atdığın daşın üstündə yalnız sərin duman burulğanı qalır.'],
    },
  },
  {
    id: 'skill-03-ember-surge',
    type: 'ACTIVE_ABILITY',
    rarity: 'LEGENDARY',
    motif: 'ember-surge',
    accentColor: '#fb923c',
    title: { en: 'Crimson Ember Surge', az: 'Alov Dalğası' },
    levelLabel: { en: 'Active Skill · Tier III', az: 'Aktiv Bacarıq · Səv. III' },
    cooldownLabel: { en: '1 Turn', az: '1 Gediş' },
    linkedDieId: 'die-arcane-d6',
    modifiers: [
      { targetType: 'diceStat', statCode: 'STR', flatBonus: 2 },
      { targetType: 'physicalStat', statCode: 'STRIKE', flatBonus: 18 },
    ],
    traits: {
      en: [
        '✦ Flame Burst: Rolls Ember D6 + STR across a 6m cone',
        '✦ Ignites dry brush and breaks wooden barricades',
        '✦ Attuned Bonus: +2 STR & +18 kg Strike Force',
      ],
      az: [
        '✦ Alov Zərbəsi: 6m qarşıya Köz D6 + STR zəri atır',
        '✦ Taxta maneələri yandırır və düşməni geri itələyir',
        '✦ Aktiv Bağ: +2 Güc və +18 kq Zərbə Gücü',
      ],
    },
    flowingLore: {
      en: ['A roaring wave of hearth-born sparks forged from raw willpower rather than steel.'],
      az: ['Silah olmadan, sırf iradə gücü ilə çağırılan köz və alov dalğası.'],
    },
  },
  {
    id: 'skill-04-frost-chains',
    type: 'ACTIVE_ABILITY',
    rarity: 'RARE',
    motif: 'frost-chains',
    accentColor: '#93c5fd',
    title: { en: 'Frostbind Chains', az: 'Şaxta Zəncirləri' },
    levelLabel: { en: 'Active Skill · Tier II', az: 'Aktiv Bacarıq · Səv. II' },
    cooldownLabel: { en: '2 Turns', az: '2 Gediş' },
    linkedDieId: 'die-tome-skin-d20',
    modifiers: [{ targetType: 'diceStat', statCode: 'INT', flatBonus: 1 }],
    traits: {
      en: [
        '✦ Root Target: Conjures crystalline frost tethers around a foe',
        '✦ Cuts target movement speed by 60% for 2 rounds',
        '✦ Shatters for bonus damage on a Critical Roll',
      ],
      az: [
        '✦ Düşməni Kilidlə: Hədəfin ətrafında buz zəncirləri yaradır',
        '✦ 2 gediş ərzində hədəfin sürətini 60% azaldır',
        '✦ Kritik zərdə buz qırılaraq əlavə zərər verir',
      ],
    },
    flowingLore: {
      en: ['Rime creeps up from the ground in geometric fractals, freezing ambushers mid-stride.'],
      az: ['Yerdən yüksələn şaxta naxışları hücumçunu hərəkət ortasında dondurur.'],
    },
  },
  {
    id: 'skill-05-storm-bolt',
    type: 'ACTIVE_ABILITY',
    rarity: 'LEGENDARY',
    motif: 'storm-bolt',
    accentColor: '#c4b5fd',
    title: { en: 'Stormcaller Arc', az: 'Şimşək Qövsü' },
    levelLabel: { en: 'Active Skill · Tier III', az: 'Aktiv Bacarıq · Səv. III' },
    cooldownLabel: { en: '2 Turns', az: '2 Gediş' },
    linkedDieId: 'die-obsidian-d20',
    modifiers: [{ targetType: 'diceStat', statCode: 'DEX', flatBonus: 2 }],
    traits: {
      en: [
        '✦ Chain Lightning: Jumps cleanly between up to 3 nearby targets',
        '✦ Rolls Divine D20 with advantage during rain or night storms',
        '✦ Stuns low-resolve foes on Natural ≥ 16',
      ],
      az: [
        '✦ Zəncirvari Şimşək: Yaxındakı 3 hədəfə qədər sıçrayır',
        '✦ Yağışlı və gecə səhnələrində üstünlüklə zər atır',
        '✦ Zərdə ≥ 16 düşəndə düşməni qısa müddətə keyidir',
      ],
    },
    flowingLore: {
      en: ['Ozone snaps between your fingertips before a violet spear of skyfire splits the dark.'],
      az: ['Barmaqlarının ucunda toplanan ildırım qaranlıq yolu bir anda işıqlandırır.'],
    },
  },
  {
    id: 'skill-06-shadow-veil',
    type: 'ACTIVE_ABILITY',
    rarity: 'RARE',
    motif: 'shadow-veil',
    accentColor: '#c084fc',
    title: { en: 'Shadow Veil Cloak', az: 'Kölgə Pərdəsi' },
    levelLabel: { en: 'Active Skill · Tier II', az: 'Aktiv Bacarıq · Səv. II' },
    cooldownLabel: { en: '3 Turns', az: '3 Gediş' },
    linkedDieId: 'die-bloodmoon-d12',
    modifiers: [{ targetType: 'diceStat', statCode: 'DEX', flatBonus: 2 }],
    traits: {
      en: [
        '✦ Stealth Shroud: Renders your silhouette nearly invisible in dim light',
        '✦ Next surprise skill gains +4 bonus to the roll',
        '✦ Silences footsteps on gravel, snow, and wooden planks',
      ],
      az: [
        '✦ Gizlənmə Pərdəsi: Alaqaranlıqda görünməzliyə yaxın kamuflyaj verir',
        '✦ Növbəti qəfil bacarıq atışına +4 bonus qazandırır',
        '✦ Çınqıl, qar və taxta üstündə ayaq səslərini tam kəsir',
      ],
    },
    flowingLore: {
      en: ['You borrow the dusk itself, slipping cleanly past watchful lanterns unseen.'],
      az: ['Gecənin öz kölgəsini üzərinə çəkərək keşikçilərin gözündən itirsən.'],
    },
  },
  {
    id: 'skill-07-gravity-well',
    type: 'ACTIVE_ABILITY',
    rarity: 'MYTHIC',
    motif: 'gravity-well',
    accentColor: '#e879f9',
    title: { en: 'Void Gravity Crush', az: 'Cazibə Burulğanı' },
    levelLabel: { en: 'Active Skill · Tier IV', az: 'Aktiv Bacarıq · Səv. IV' },
    cooldownLabel: { en: '1/Encounter', az: '1/Döyüş' },
    linkedDieId: 'die-fate-d45',
    modifiers: [{ targetType: 'diceStat', statCode: 'INT', flatBonus: 3 }],
    traits: {
      en: [
        '✦ Singularity Pull: Drags all foes within 8m toward one focal point',
        '✦ Grounds flying creatures and disrupts enemy formations',
        '✦ Rolls Cosmic D45 for heavy crushing distortion',
      ],
      az: [
        '✦ Cazibə Çəkimi: 8m içindəki bütün düşmənləri tək nöqtəyə çəkir',
        '✦ Uçan varlıqları yerə endirir və düşmən sırasını dağıdır',
        '✦ Güclü təzyiq üçün Kosmik D45 zəri atır',
      ],
    },
    flowingLore: {
      en: ['Air folds inward with a low hum as weight multiplies threefold across the clearing.'],
      az: ['Hava bir nöqtəyə doğru bükülür və ərazidə ağırlıq üçqat artır.'],
    },
  },
  {
    id: 'skill-08-soul-siphon',
    type: 'ACTIVE_ABILITY',
    rarity: 'LEGENDARY',
    motif: 'soul-siphon',
    accentColor: '#fb7185',
    title: { en: 'Crimson Soul Siphon', az: 'Ruh Əmici Dalğa' },
    levelLabel: { en: 'Active Skill · Tier III', az: 'Aktiv Bacarıq · Səv. III' },
    cooldownLabel: { en: '2 Turns', az: '2 Gediş' },
    linkedDieId: 'die-bloodmoon-d12',
    modifiers: [{ targetType: 'physicalStat', statCode: 'RESONANCE', flatBonus: 12 }],
    traits: {
      en: [
        '✦ Drain Essence: Siphons enemy vitality to restore +6 HP',
        '✦ Restores +5% Sanity when defeating a corrupted foe',
        '✦ Attuned Bonus: +12 Spirit Resonance',
      ],
      az: [
        '✦ Həyat Çəkimi: Düşməndən enerji çəkərək +6 HP bərpa edir',
        '✦ Qaranlıq varlığı məğlub edəndə +5% Ağıl qaytarır',
        '✦ Aktiv Bağ: +12 Rezonans bonusu',
      ],
    },
    flowingLore: {
      en: ['Scarlet wisps peel from wavering adversaries and knit your own wounds closed.'],
      az: ['Zəifləyən düşmənin enerjisi qırmızı zərrəciklər kimi qayıdaraq yaralarını sağaldır.'],
    },
  },
  {
    id: 'skill-09-chrono-rewind',
    type: 'ACTIVE_ABILITY',
    rarity: 'MYTHIC',
    motif: 'chrono-rewind',
    accentColor: '#fcd34d',
    title: { en: 'Chrono Pulse Rewind', az: 'Zamanı Geri Çəkmə' },
    levelLabel: { en: 'Active Skill · Tier IV', az: 'Aktiv Bacarıq · Səv. IV' },
    cooldownLabel: { en: '1/Session', az: '1/Sessiya' },
    linkedDieId: 'die-obsidian-d20',
    modifiers: [{ targetType: 'diceStat', statCode: 'LUCK', flatBonus: 2 }],
    traits: {
      en: [
        '✦ Temporal Undo: Reroll any failed check and keep the higher verdict',
        '✦ Steps your position back 3 seconds before an ambush strike',
        '✦ Attuned Bonus: +2 LUCK / Fate',
      ],
      az: [
        '✦ Zaman Geriləməsi: Uğursuz zəri yenidən at və yüksək nəticəni seç',
        '✦ Pusqu zərbəsindən 3 saniyə əvvəlki mövqeyə qayıt',
        '✦ Aktiv Bağ: +2 Şans / Tale',
      ],
    },
    flowingLore: {
      en: ['Golden sand drifts upward inside an unseen hourglass while fate grants a second breath.'],
      az: ['Görünməz qum saatında qızılı qum yuxarı axır və tale sənə ikinci fürsət verir.'],
    },
    secretDmNote: {
      en: 'DM Note: Leaves a faint golden echo visible to Seer-pathway NPCs.',
      az: 'DM Qeydi: Görücü yolundakı NPC-lər qızılı zaman izini görə bilir.',
    },
  },
  {
    id: 'skill-10-eclipse-barrage',
    type: 'ACTIVE_ABILITY',
    rarity: 'LEGENDARY',
    motif: 'eclipse-barrage',
    accentColor: '#f9a8d4',
    title: { en: 'Eclipse Star-Barrage', az: 'Tutulma Ulduz Yağışı' },
    levelLabel: { en: 'Active Skill · Tier III', az: 'Aktiv Bacarıq · Səv. III' },
    cooldownLabel: { en: '2 Turns', az: '2 Gediş' },
    linkedDieId: 'die-tome-skin-d20',
    modifiers: [{ targetType: 'physicalStat', statCode: 'STRIKE', flatBonus: 22 }],
    traits: {
      en: [
        '✦ Five-Star Volley: Launches 5 pure-energy lances without ammo',
        '✦ Split targets freely across the tactical table map',
        '✦ Ignores non-magical wooden cover',
      ],
      az: [
        '✦ Beşli Zərbə: Heç bir silah və ox olmadan 5 enerji nizəsi atır',
        '✦ Taktiki xəritədə bir neçə hədəf arasında bölünə bilir',
        '✦ Adi taxta sipərləri deşib keçir',
      ],
    },
    flowingLore: {
      en: ['Five shimmering crescent bolts materialize behind your shoulders and streak downward in unison.'],
      az: ['Çiyinlərinin arxasında yaranan beş parlaq enerji nizəsi eyni anda hədəfə şığıyır.'],
    },
  },
  {
    id: 'skill-11-sixth-sense',
    type: 'PASSIVE_TRAIT',
    rarity: 'LEGENDARY',
    motif: 'sixth-sense',
    accentColor: '#a5b4fc',
    title: { en: 'Sixth Sense of the Veil', az: 'Pərdənin Altıncı Hissi' },
    levelLabel: { en: 'Passive Trait · Innate', az: 'Passiv Özəllik · Təbii' },
    cooldownLabel: { en: 'Always On', az: 'Həmişə Aktiv' },
    isBound: true,
    modifiers: [{ targetType: 'diceStat', statCode: 'WIS', flatBonus: 3 }],
    traits: {
      en: [
        '◈ Passive Aura: +3 Perception (WIS) whenever attuned',
        '◈ Feels killing intent through walls and roadside fog',
        '◈ Cannot be caught flat-footed during Night-Road ambushes',
      ],
      az: [
        '◈ Passiv Aura: Aktiv olduqda +3 Hissiyyat (WIS) verir',
        '◈ Divar və yol dumanı arxasındakı gizli təhlükəni hiss edir',
        '◈ Gecə Yolu pusqularında qəfil yaxalanmırsan',
      ],
    },
    flowingLore: {
      en: ['A cold tingle at the nape of your neck warns you a heartbeat before any bowstring releases.'],
      az: ['Boynunun arxasında yaranan soyuq titrəyiş düşmən hücum etməzdən saniyə əvvəl xəbər verir.'],
    },
  },
  {
    id: 'skill-12-iron-will',
    type: 'PASSIVE_TRAIT',
    rarity: 'RARE',
    motif: 'iron-will',
    accentColor: '#f6c46e',
    title: { en: 'Iron Will Resolve', az: 'Dəmir İradə' },
    levelLabel: { en: 'Passive Trait · Mental', az: 'Passiv Özəllik · Zehni' },
    cooldownLabel: { en: 'Always On', az: 'Həmişə Aktiv' },
    isBound: true,
    modifiers: [
      { targetType: 'diceStat', statCode: 'WIS', flatBonus: 2 },
      { targetType: 'diceStat', statCode: 'STR', flatBonus: 1 },
    ],
    traits: {
      en: [
        '◈ Mental Fortress: Halves Sanity loss from whispers & curses',
        '◈ Grants +15% threshold on Sanity Stability % checks',
        '◈ Attuned Bonus: +2 WIS & +1 STR',
      ],
      az: [
        '◈ Zehni Qala: Lənət və pıçıltılardan gələn Ağıl itkisini yarıya endirir',
        '◈ Ağıl Sabitliyi % yoxlamalarına +15% üstünlük verir',
        '◈ Aktiv Bağ: +2 Hissiyyat və +1 Güc',
      ],
    },
    flowingLore: {
      en: ['Even when eldritch mist curls across the tavern floorboards, your pulse stays steady as forged iron.'],
      az: ['Ətrafı qaranlıq duman bürüyəndə belə nəbzin və düşüncən dəmir kimi sabit qalır.'],
    },
  },
  {
    id: 'skill-13-lucky-ricochet',
    type: 'PASSIVE_TRAIT',
    rarity: 'MYTHIC',
    motif: 'lucky-ricochet',
    accentColor: '#fde047',
    title: { en: 'Lucky Ricochet Instinct', az: 'Şanslı Bumeranq İnstinkti' },
    levelLabel: { en: 'Passive Trait · Fate', az: 'Passiv Özəllik · Tale' },
    cooldownLabel: { en: 'Always On', az: 'Həmişə Aktiv' },
    linkedDieId: 'die-obsidian-d20',
    modifiers: [{ targetType: 'diceStat', statCode: 'LUCK', flatBonus: 4 }],
    traits: {
      en: [
        '◈ Twist of Fate: +4 LUCK / Fate while attuned',
        '◈ Enemy misses on Natural ≤ 4 bounce back toward their allies',
        '◈ Boosts Lucky Ricochet % check success chance',
      ],
      az: [
        '◈ Taleyin Dönüşü: Aktiv olduqda +4 Şans / Tale verir',
        '◈ Düşmən zərdə ≤ 4 atanda oxu öz yoldaşlarına doğru səkir',
        '◈ Şanslı Bumeranq % yoxlamasında uğur faizini artırır',
      ],
    },
    flowingLore: {
      en: ['Stray twigs, loose cobbles, and rogue breezes seem mysteriously eager to protect you.'],
      az: ['Yoldakı kiçik daşlar, ağac budaqları və külək belə qəribə şəkildə sənin xeyrinə işləyir.'],
    },
  },
  {
    id: 'skill-14-night-owl',
    type: 'PASSIVE_TRAIT',
    rarity: 'COMMON',
    motif: 'night-owl',
    accentColor: '#fbbf24',
    title: { en: 'Night-Owl Darkvision', az: 'Gecə Bayquşu Görüşü' },
    levelLabel: { en: 'Passive Trait · Sense', az: 'Passiv Özəllik · Görüş' },
    cooldownLabel: { en: 'Always On', az: 'Həmişə Aktiv' },
    modifiers: [{ targetType: 'diceStat', statCode: 'WIS', flatBonus: 2 }],
    traits: {
      en: [
        '◈ Clear Night Sight: See clearly up to 40m in pitch darkness',
        '◈ Spots subtle footprints, tripwires, and ridge snipers at dusk',
        '◈ Immune to low-light accuracy penalties',
      ],
      az: [
        '◈ Qaranlıqda Görüş: Zülmət gecədə 40m məsafəni aydın görür',
        '◈ Torpaqdakı izləri, tələləri və təpədəki pusquları seçir',
        '◈ Qaranlıq səbəbindən dəqiqlik cəzası almır',
      ],
    },
    flowingLore: {
      en: ['Moonlight alone feels like high noon to eyes trained beneath the Whispering Owl eaves.'],
      az: ['Zəif ay işığı belə sənin gözlərin üçün günorta işığı qədər aydın olur.'],
    },
  },
  {
    id: 'skill-15-resonance-flow',
    type: 'PASSIVE_TRAIT',
    rarity: 'RARE',
    motif: 'resonance-flow',
    accentColor: '#34d399',
    title: { en: 'Resonance Attunement', az: 'Rezonans Harmoniyası' },
    levelLabel: { en: 'Passive Trait · Arcane', az: 'Passiv Özəllik · Enerji' },
    cooldownLabel: { en: 'Always On', az: 'Həmişə Aktiv' },
    modifiers: [
      { targetType: 'diceStat', statCode: 'INT', flatBonus: 2 },
      { targetType: 'physicalStat', statCode: 'RESONANCE', percentBonus: 15 },
    ],
    traits: {
      en: [
        '◈ Energy Flow: +15% Spirit Resonance & +2 INT while attuned',
        '◈ Reduces cooldown stress on chained active abilities',
        '◈ Amplifies nearby party support skills by +1',
      ],
      az: [
        '◈ Enerji Axını: Aktiv olduqda +15% Rezonans və +2 Zəka verir',
        '◈ Ardıcıl aktiv bacarıqların enerji yükünü azaldır',
        '◈ Yaxındakı komanda yoldaşlarının dəstək bacarığını +1 gücləndirir',
      ],
    },
    flowingLore: {
      en: ['Your breath syncs naturally with the ambient ley lines flowing under the crossroads.'],
      az: ['Nəfəsin yolayrıcının altından keçən qədim enerji xətləri ilə bir ritmdə döyünür.'],
    },
  },
  {
    id: 'skill-16-swift-footwork',
    type: 'PASSIVE_TRAIT',
    rarity: 'COMMON',
    motif: 'swift-footwork',
    accentColor: '#6ee7b7',
    title: { en: 'Windrunner Footwork', az: 'Külək Addımı Çevikliyi' },
    levelLabel: { en: 'Passive Trait · Agility', az: 'Passiv Özəllik · Sürət' },
    cooldownLabel: { en: 'Always On', az: 'Həmişə Aktiv' },
    modifiers: [
      { targetType: 'diceStat', statCode: 'DEX', flatBonus: 2 },
      { targetType: 'physicalStat', statCode: 'SPEED', flatBonus: 1.8 },
    ],
    traits: {
      en: [
        '◈ Agile Stride: +1.8 m/s Move Speed & +2 DEX',
        '◈ Cross mud, steep ridges, and tavern tables without slowing',
        '◈ Always acts first when initiative ties occur',
      ],
      az: [
        '◈ Çevik Addım: +1.8 m/s Sürət və +2 Çeviklik verir',
        '◈ Palçıqlı yol və dik yamaclarda sürət itirmədən qaçır',
        '◈ Bərabər növbə zamanı həmişə ilk sən hərəkət edirsən',
      ],
    },
    flowingLore: {
      en: ['Weightless balance lets you pivot from cover to cover before an archer can redraw.'],
      az: ['Yüngül tarazlığın sayəsində düşmən oxunu çəkməmiş mövqeyini dəyişirsən.'],
    },
  },
  {
    id: 'skill-17-arcane-ward',
    type: 'REACTION_SKILL',
    rarity: 'LEGENDARY',
    motif: 'arcane-ward',
    accentColor: '#38bdf8',
    title: { en: 'Arcane Counter-Ward', az: 'Sehrli Qoruma Qalxanı' },
    levelLabel: { en: 'Reaction Skill · Instant', az: 'Reaksiya Bacarığı · Ani' },
    cooldownLabel: { en: '1/Round', az: '1/Tur' },
    linkedDieId: 'die-tome-skin-d20',
    modifiers: [{ targetType: 'physicalStat', statCode: 'RESONANCE', flatBonus: 10 }],
    traits: {
      en: [
        '⛨ Instant Barrier: Snap up a translucent rune dome against incoming fire',
        '⛨ Negates up to 14 damage or deflects 1 ranged spell',
        '⛨ Roll Astral D20 to reflect half force back at the caster',
      ],
      az: [
        '⛨ Ani Qalxan: Gələn zərbəyə qarşı dərhal şəffaf runa qübbəsi açır',
        '⛨ 14-ə qədər zərəri udur və ya 1 uzaq büyünü dayandırır',
        '⛨ Astral D20 uğurlu olsa gücün yarısını geri qaytarır',
      ],
    },
    flowingLore: {
      en: ['A flick of the wrist weaves hexagonal glass-blue light in midair right before impact.'],
      az: ['Biləyinin bir hərəkəti ilə zərbədən bir an əvvəl havada mavi runa qalxanı açılır.'],
    },
  },
  {
    id: 'skill-18-phantom-parry',
    type: 'REACTION_SKILL',
    rarity: 'RARE',
    motif: 'phantom-parry',
    accentColor: '#a78bfa',
    title: { en: 'Phantom Deflect', az: 'Kabus Qaytarışı' },
    levelLabel: { en: 'Reaction Skill · Instant', az: 'Reaksiya Bacarığı · Ani' },
    cooldownLabel: { en: '1/Round', az: '1/Tur' },
    linkedDieId: 'die-bloodmoon-d12',
    modifiers: [{ targetType: 'diceStat', statCode: 'DEX', flatBonus: 1 }],
    traits: {
      en: [
        '⛨ Kinetic Redirect: Turn an attacker’s momentum harmlessly aside',
        '⛨ Opens a counter-window giving +3 on your next skill roll',
        '⛨ Works bare-handed without needing any equipped weapon',
      ],
      az: [
        '⛨ Zərbəni Yönləndir: Hücumçunun gücünü yan tərəfə sovurur',
        '⛨ Növbəti bacarıq zərinə +3 əks-hücum üstünlüyü açır',
        '⛨ Heç bir silah olmadan əliyalın işləyir',
      ],
    },
    flowingLore: {
      en: ['Pure reflex and aura timing redirect lethal strikes with a resonant shimmer.'],
      az: ['Sırf refleks və aura tarazlığı ilə ən sərt hücumu havada yan keçirirsən.'],
    },
  },
  {
    id: 'skill-19-mirror-decoy',
    type: 'REACTION_SKILL',
    rarity: 'LEGENDARY',
    motif: 'mirror-decoy',
    accentColor: '#67e8f9',
    title: { en: 'Mirror-Mist Decoy', az: 'Güzgü İllüziya Əksi' },
    levelLabel: { en: 'Reaction Skill · Trick', az: 'Reaksiya Bacarığı · Hiylə' },
    cooldownLabel: { en: '2 Turns', az: '2 Gediş' },
    linkedDieId: 'die-tome-skin-d20',
    modifiers: [{ targetType: 'diceStat', statCode: 'INT', flatBonus: 1 }],
    traits: {
      en: [
        '⛨ Shatter Clone: Leave a shimmering decoy in your place when targeted',
        '⛨ Foe’s strike shatters the mirage into blinding sparkles',
        '⛨ Grants free 4m sidestep into flank position',
      ],
      az: [
        '⛨ Parıltılı Əks: Hədəfə alınanda yerində aldadıcı əksini qoyur',
        '⛨ Düşmən zərbəsi illüziyanı qırıb gözqamaşdırıcı toza çevirir',
        '⛨ Sənə pulsuz 4m yan mövqeyə keçid verir',
      ],
    },
    flowingLore: {
      en: ['Your foe strikes only refracted lantern light while you are already smiling from the flank.'],
      az: ['Düşmən yalnız fənər işığındakı əksini vurur, sən isə artıq yan tərəfdən gülümsəyirsən.'],
    },
  },
  {
    id: 'skill-20-fate-thread',
    type: 'REACTION_SKILL',
    rarity: 'MYTHIC',
    motif: 'fate-thread',
    accentColor: '#f0abfc',
    title: { en: 'Fate-Thread Sidestep', az: 'Tale İpi Yayınışı' },
    levelLabel: { en: 'Reaction Skill · Apex', az: 'Reaksiya Bacarığı · Zirvə' },
    cooldownLabel: { en: '1/Encounter', az: '1/Döyüş' },
    linkedDieId: 'die-obsidian-d20',
    modifiers: [{ targetType: 'diceStat', statCode: 'LUCK', flatBonus: 2 }],
    traits: {
      en: [
        '⛨ Thread Tug: Tug an invisible destiny strand to dodge a fatal blow',
        '⛨ Forces the DM’s attack die to reroll with disadvantage',
        '⛨ Triggers Lucky Star expression across the table on success',
      ],
      az: [
        '⛨ Tale İpini Çək: Ölümcül zərbədən yayınmaq üçün görünməz tale ipini tərpət',
        '⛨ DM hücum zərini dezavantajla yenidən atmağa məcbur edir',
        '⛨ Uğurlu olduqda masada Şans Ulduzu reaksiyası yaradır',
      ],
    },
    flowingLore: {
      en: ['Between heartbeats, golden threads appear in the air—you pluck one and step outside disaster.'],
      az: ['İki ürək döyüntüsü arasında havada görünən qızılı ipi çəkib fəlakətdən kənara çıxırsan.'],
    },
    secretDmNote: {
      en: 'DM Note: Counts toward the Fate’s Chosen narrative milestone.',
      az: 'DM Qeydi: Talenin Seçilmişi hekayə mərhələsinə təsir edir.',
    },
  },
];

function buildSkillCard(seed: SkillSeed): PlayableCardItem {
  const skillCategory: PlayableCardItem['skillCategory'] =
    seed.type === 'PASSIVE_TRAIT'
      ? 'PASSIVE'
      : seed.type === 'REACTION_SKILL'
      ? 'REACTION'
      : 'ACTIVE';

  return {
    id: seed.id,
    sourceTemplateId: seed.id,
    visibility: 'GLOBAL',
    type: seed.type,
    rarity: seed.rarity,
    title: seed.title,
    artUrl: getSkillArtworkDataUrl(seed.motif),
    levelLabel: seed.levelLabel,
    skillCategory,
    skillMotif: seed.motif,
    skillAccentColor: seed.accentColor,
    cooldownLabel: seed.cooldownLabel,
    price: 0,
    quantity: 1,
    isBound: Boolean(seed.isBound),
    linkedDieId: seed.linkedDieId,
    modifiers: seed.modifiers,
    traits: seed.traits,
    flowingLore: seed.flowingLore,
    secretDmNote: seed.secretDmNote,
  };
}

/**
 * Complete deck of 20 pure Skill / Ability / Trait Enchanted Cards.
 * Strictly zero weapons, zero characters, zero artifacts, and zero inventory items.
 */
export function createDefaultSkillCards(): PlayableCardItem[] {
  return PURE_SKILL_SEEDS.map(buildSkillCard);
}

export const DEFAULT_SKILL_CARDS: PlayableCardItem[] = createDefaultSkillCards();
