/**
 * DM World Builder Engine (Mode 3)
 * --------------------------------
 * Data model + height evaluation for DM-crafted worlds (`WorldBlueprintV2`).
 * Everything here is pure TypeScript (no React / three) so it can be shared by
 * the tabletop miniature, the real-scale scry view and the DM tooling.
 */
import { getWorldSampler, type InfiniteWorldSampler } from './tabletopSampler';

export type Locale = 'az' | 'en';

export interface LocalizedText {
  az: string;
  en: string;
}

export type PoiKind = 'village' | 'tavern' | 'forge' | 'arena' | 'bossLair';

export interface WorldPoi {
  id: string;
  kind: PoiKind;
  x: number;
  z: number;
  name: LocalizedText;
  description: LocalizedText;
  /** Boss lairs are only displayed on the map while active. */
  active: boolean;
}

export type TerrainFeatureKind = 'mountain' | 'hill' | 'lake';

export interface TerrainFeature {
  id: string;
  kind: TerrainFeatureKind;
  x: number;
  z: number;
  radius: number;
  /** Meters of added (mountain/hill) or removed (lake) elevation. */
  amplitude: number;
}

export interface FlattenZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  blendRadius: number;
  /** null => automatically derived from the surrounding terrain. */
  targetHeight: number | null;
}

export type BuildingKind = 'house' | 'tavern' | 'forge' | 'arena' | 'lairTower';

export interface WorldBuilding {
  id: string;
  kind: BuildingKind;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotationY: number;
  wallColor: string;
  roofColor: string;
}

export interface WorldNpc {
  id: string;
  name: LocalizedText;
  role: LocalizedText;
  x: number;
  z: number;
  color: string;
}

export interface WorldBlueprintV2 {
  version: 2;
  id: string;
  name: LocalizedText;
  seed: number;
  regionCenterX: number;
  regionCenterZ: number;
  regionRadiusMeters: number;
  waterLevel: number;
  terrainFeatures: TerrainFeature[];
  flattenZones: FlattenZone[];
  pois: WorldPoi[];
  buildings: WorldBuilding[];
  npcs: WorldNpc[];
}

/* -------------------------------------------------------------------------- */
/*  Height evaluation                                                          */
/* -------------------------------------------------------------------------- */

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function featureOffset(feature: TerrainFeature, sampler: InfiniteWorldSampler, x: number, z: number): number {
  const d = Math.hypot(x - feature.x, z - feature.z);
  if (d >= feature.radius) return 0;
  const f = 1 - d / feature.radius;
  switch (feature.kind) {
    case 'mountain': {
      const ridge = 0.55 + 0.45 * sampler.ridged(x * 0.012, z * 0.012);
      return feature.amplitude * f * f * (1.2 - 0.2 * f) * ridge;
    }
    case 'hill': {
      const s = smoothstep(0, 1, f);
      return feature.amplitude * s * s;
    }
    case 'lake':
      return -feature.amplitude * smoothstep(0, 0.9, f);
  }
}

/** Terrain height before flatten zones are applied. */
function sampleRawHeight(x: number, z: number, blueprint: WorldBlueprintV2, sampler: InfiniteWorldSampler): number {
  let h = sampler.sampleBaseHeight(x, z);
  for (const feature of blueprint.terrainFeatures) h += featureOffset(feature, sampler, x, z);
  return h;
}

const zoneTargetCache = new WeakMap<FlattenZone, number>();

function resolveZoneTarget(zone: FlattenZone, blueprint: WorldBlueprintV2, sampler: InfiniteWorldSampler): number {
  if (zone.targetHeight !== null) return zone.targetHeight;
  const cached = zoneTargetCache.get(zone);
  if (cached !== undefined) return cached;
  const target = Math.max(blueprint.waterLevel + 1.4, sampleRawHeight(zone.x, zone.z, blueprint, sampler));
  zoneTargetCache.set(zone, target);
  return target;
}

/**
 * Final terrain height in meters at world (x, z): base noise + DM features
 * + flatten pads (villages, arenas, lairs).
 */
export function sampleFlattenedHeight(
  x: number,
  z: number,
  blueprint: WorldBlueprintV2,
  sampler: InfiniteWorldSampler = getWorldSampler(blueprint.seed),
): number {
  let h = sampleRawHeight(x, z, blueprint, sampler);
  for (const zone of blueprint.flattenZones) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    const w = 1 - smoothstep(zone.radius, zone.radius + zone.blendRadius, d);
    if (w <= 0) continue;
    const target = resolveZoneTarget(zone, blueprint, sampler);
    h = h + (target - h) * w;
  }
  return h;
}

/** 0..1 â€“ how strongly (x, z) lies inside a built-up flat pad. */
export function sampleFlattenWeight(x: number, z: number, blueprint: WorldBlueprintV2): number {
  let best = 0;
  for (const zone of blueprint.flattenZones) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    const w = 1 - smoothstep(zone.radius * 0.7, zone.radius + zone.blendRadius * 0.4, d);
    if (w > best) best = w;
  }
  return best;
}

/* -------------------------------------------------------------------------- */
/*  Demo blueprint                                                             */
/* -------------------------------------------------------------------------- */

export function createDemoBlueprint(): WorldBlueprintV2 {
  const buildings: WorldBuilding[] = [];
  const wallPalette = ['#d9c5a0', '#cdb48a', '#e0d2b4', '#bfa57c'];
  const roofPalette = ['#8a3b2c', '#7a4a2a', '#6d3a35', '#8f5a34'];

  // Village houses spiral around the commons
  const houseCount = 13;
  for (let i = 0; i < houseCount; i++) {
    const angle = i * 2.399963; // golden angle
    const r = 20 + Math.sqrt(i + 1) * 9.5;
    buildings.push({
      id: `house-${i}`,
      kind: 'house',
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
      width: 6.5 + (i % 3) * 1.2,
      depth: 5.5 + ((i + 1) % 3) * 1.1,
      height: 3.4 + (i % 2) * 0.8,
      rotationY: -angle + Math.PI / 2,
      wallColor: wallPalette[i % wallPalette.length],
      roofColor: roofPalette[(i * 3) % roofPalette.length],
    });
  }
  buildings.push(
    {
      id: 'tavern-main',
      kind: 'tavern',
      x: -11,
      z: 12,
      width: 13,
      depth: 9,
      height: 5.2,
      rotationY: 0.25,
      wallColor: '#e6d6b2',
      roofColor: '#6b2f27',
    },
    {
      id: 'forge-main',
      kind: 'forge',
      x: 22,
      z: -9,
      width: 8,
      depth: 7,
      height: 3.8,
      rotationY: -0.5,
      wallColor: '#8a8d92',
      roofColor: '#3d3f45',
    },
    {
      id: 'arena-main',
      kind: 'arena',
      x: 150,
      z: -90,
      width: 34,
      depth: 34,
      height: 5,
      rotationY: 0,
      wallColor: '#b9a98a',
      roofColor: '#7d6f57',
    },
    {
      id: 'lair-tower',
      kind: 'lairTower',
      x: -170,
      z: -140,
      width: 12,
      depth: 12,
      height: 26,
      rotationY: 0.4,
      wallColor: '#2c2a33',
      roofColor: '#3b1620',
    },
  );

  return {
    version: 2,
    id: 'demo-misty-hollow',
    name: { az: 'DumanlÄ± Vadi', en: 'Misty Hollow' },
    seed: 1337,
    regionCenterX: 20,
    regionCenterZ: -20,
    regionRadiusMeters: 260,
    waterLevel: 2,
    terrainFeatures: [
      { id: 'm-north', kind: 'mountain', x: 60, z: -175, radius: 140, amplitude: 70 },
      { id: 'm-west', kind: 'mountain', x: -195, z: -60, radius: 105, amplitude: 52 },
      { id: 'h-east', kind: 'hill', x: 205, z: 95, radius: 90, amplitude: 20 },
      { id: 'l-lake', kind: 'lake', x: -95, z: 88, radius: 95, amplitude: 24 },
    ],
    flattenZones: [
      { id: 'z-village', x: 0, z: 0, radius: 50, blendRadius: 32, targetHeight: null },
      { id: 'z-arena', x: 150, z: -90, radius: 26, blendRadius: 20, targetHeight: null },
      { id: 'z-lair', x: -170, z: -140, radius: 16, blendRadius: 18, targetHeight: null },
    ],
    pois: [
      {
        id: 'poi-village',
        kind: 'village',
        x: 0,
        z: 0,
        name: { az: 'DumanlÄ± KÉ™nd', en: 'Misty Hollow Village' },
        description: { az: 'SÉ™ssiz kÉ™nd â€” macÉ™ranÄ±n baÅŸlanÄŸÄ±c nÃ¶qtÉ™si.', en: 'A quiet hamlet â€” the starting point of the adventure.' },
        active: true,
      },
      {
        id: 'poi-tavern',
        kind: 'tavern',
        x: -11,
        z: 12,
        name: { az: 'PalÄ±d QÉ™dÉ™h MeyxanasÄ±', en: 'The Oaken Goblet Tavern' },
        description: { az: 'Ä°sti od, soyuq pivÉ™ vÉ™ qÉ™ribÉ™ ÅŸayiÉ™lÉ™r.', en: 'Warm fire, cold ale and strange rumours.' },
        active: true,
      },
      {
        id: 'poi-forge',
        kind: 'forge',
        x: 22,
        z: -9,
        name: { az: 'DÉ™mirÃ§i HÃ¶rÃ¼k', en: 'HÃ¶rÃ¼k the Smith' },
        description: { az: 'QÄ±lÄ±nc, zireh vÉ™ sehrli dÉ™mir.', en: 'Blades, armor and enchanted iron.' },
        active: true,
      },
      {
        id: 'poi-arena',
        kind: 'arena',
        x: 150,
        z: -90,
        name: { az: 'QÄ±zÄ±l Qum ArenasÄ±', en: 'Goldensand Arena' },
        description: { az: 'QÉ™hrÉ™manlarÄ±n sÄ±naq meydanÄ±.', en: 'The proving ground of heroes.' },
        active: true,
      },
      {
        id: 'poi-lair',
        kind: 'bossLair',
        x: -170,
        z: -140,
        name: { az: 'KÃ¶lgÉ™ HÃ¶kmdarÄ±nÄ±n YuvasÄ±', en: "Shadow Lord's Lair" },
        description: { az: 'Aktiv boss! QaranlÄ±q qÃ¼vvÉ™lÉ™r oyanÄ±b.', en: 'Active boss! Dark powers have awakened.' },
        active: true,
      },
      {
        id: 'poi-lair-dormant',
        kind: 'bossLair',
        x: 215,
        z: 105,
        name: { az: 'YatmÄ±ÅŸ Yuva', en: 'Dormant Lair' },
        description: { az: 'HÉ™lÉ™lik yatÄ±r.', en: 'Still asleep.' },
        active: false,
      },
    ],
    buildings,
    npcs: [
      { id: 'npc-innkeeper', name: { az: 'GÃ¼lnar', en: 'Gulnar' }, role: { az: 'MeyxanaÃ§Ä±', en: 'Innkeeper' }, x: -5, z: 19, color: '#b4553c' },
      { id: 'npc-smith', name: { az: 'HÃ¶rÃ¼k', en: 'HÃ¶rÃ¼k' }, role: { az: 'DÉ™mirÃ§i', en: 'Blacksmith' }, x: 26, z: -4, color: '#4a4f5a' },
      { id: 'npc-elder', name: { az: 'AÄŸsaqqal BabÉ™k', en: 'Elder Babek' }, role: { az: 'KÉ™nd aÄŸsaqqalÄ±', en: 'Village Elder' }, x: 4, z: 6, color: '#6e5aa8' },
      { id: 'npc-guard', name: { az: 'GÃ¶zÉ™tÃ§i SÉ™mÉ™d', en: 'Guard Samad' }, role: { az: 'GÃ¶zÉ™tÃ§i', en: 'Guard' }, x: -22, z: -6, color: '#3f6a8f' },
      { id: 'npc-child', name: { az: 'Aysel', en: 'Aysel' }, role: { az: 'UÅŸaq', en: 'Child' }, x: 12, z: 18, color: '#c98a3a' },
      { id: 'npc-fisher', name: { az: 'BalÄ±qÃ§Ä± ElÃ§in', en: 'Fisher Elchin' }, role: { az: 'BalÄ±qÃ§Ä±', en: 'Fisherman' }, x: -58, z: 38, color: '#3d7f74' },
      { id: 'npc-gladiator', name: { az: 'Qladiator Tahir', en: 'Gladiator Tahir' }, role: { az: 'Arena dÃ¶yÃ¼ÅŸÃ§Ã¼sÃ¼', en: 'Arena fighter' }, x: 144, z: -82, color: '#a8452f' },
    ],
  };
}

