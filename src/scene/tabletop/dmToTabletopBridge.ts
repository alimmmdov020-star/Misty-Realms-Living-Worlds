import {
  DM_CATALOG,
  type WorldBlueprintV2 as DmBuilderBlueprint,
} from '../../world-forge/dmWorldBuilderEngine';
import {
  sampleFlattenedHeight,
  type BuildingKind,
  type FlattenZone,
  type PoiKind,
  type WorldBlueprintV2 as TabletopBlueprint,
  type WorldBuilding,
  type WorldNpc,
  type WorldPoi,
} from './tabletopBlueprint';
import { getWorldSampler } from './tabletopSampler';
import { useTabletopMapStore, type PlayerMapState } from '../../store/useTabletopMapStore';
import { DEMO_HEROES } from './demoSession';

function hashSeedToNumber(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 999983) + 17;
}

function mapBuildingKind(kind: string): BuildingKind | null {
  if (kind === 'tavern' || kind === 'inn') return 'tavern';
  if (kind === 'cottage') return 'house';
  if (kind === 'forge') return 'forge';
  if (kind === 'stone_arena' || kind === 'crystal_sanctuary') return 'arena';
  return null;
}

function mapPoiKind(kind: string): PoiKind | null {
  if (kind === 'tavern' || kind === 'inn') return 'tavern';
  if (kind === 'forge') return 'forge';
  if (kind === 'stone_arena' || kind === 'crystal_sanctuary') return 'arena';
  if (kind === 'orc_warlord' || kind === 'shadow_spider' || kind === 'goblin' || kind === 'skeleton') return 'bossLair';
  return null;
}

/**
 * Converts a Mode 3 DM World Builder blueprint into a live Mode 1 Tabletop Living Map blueprint,
 * automatically centering and scaling the projected region to fit every village, structure, and boss lair!
 */
export function convertDmBuilderToTabletopBlueprint(dm: DmBuilderBlueprint): TabletopBlueprint {
  const flattenZones: FlattenZone[] = dm.flattenPads.map((p) => ({
    id: p.id,
    x: p.x,
    z: p.z,
    radius: p.radius,
    blendRadius: Math.max(4, p.falloff),
    targetHeight: p.targetY,
  }));

  const buildings: WorldBuilding[] = [];
  const pois: WorldPoi[] = [];
  const npcs: WorldNpc[] = [];

  for (const settlement of dm.settlementCenters) {
    pois.push({
      id: `poi-settlement-${settlement.id}`,
      kind: 'village',
      x: settlement.x,
      z: settlement.z,
      name: { az: settlement.name || 'Kənd Meydanı', en: settlement.name || 'Village Square' },
      description: { az: 'DM tərəfindən salınmış yaşayış məntəqəsi', en: 'DM-crafted settlement' },
      active: true,
    });
  }

  for (const item of dm.placements) {
    const entry = DM_CATALOG[item.kind];
    if (!entry) continue;

    const bKind = mapBuildingKind(item.kind);
    if (bKind) {
      buildings.push({
        id: item.id,
        kind: bKind,
        x: item.x,
        z: item.z,
        width: Math.max(4, entry.footprint * 1.35 * item.scale),
        depth: Math.max(4, entry.footprint * 1.35 * item.scale),
        height: Math.max(3.5, entry.heightM * item.scale),
        rotationY: item.rotY,
        wallColor: bKind === 'forge' ? '#5e554f' : bKind === 'arena' ? '#7a746c' : '#c8b392',
        roofColor: bKind === 'tavern' ? '#7d3025' : bKind === 'forge' ? '#3a3430' : '#65452e',
      });
    }

    const pKind = mapPoiKind(item.kind);
    if (pKind) {
      const title = item.encounter?.title?.trim();
      pois.push({
        id: `poi-${item.id}`,
        kind: pKind,
        x: item.x,
        z: item.z,
        name: {
          az: title || entry.label.az,
          en: title || entry.label.en,
        },
        description: {
          az: item.encounter ? `Səviyyə ${item.encounter.level} · DM Qarşılaşması` : entry.label.az,
          en: item.encounter ? `Level ${item.encounter.level} · DM Encounter` : entry.label.en,
        },
        active: true,
      });
    }

    if (entry.category === 'npc') {
      npcs.push({
        id: item.id,
        name: {
          az: item.encounter?.title || entry.label.az,
          en: item.encounter?.title || entry.label.en,
        },
        role: entry.label,
        x: item.x,
        z: item.z,
        color: item.kind === 'sage' ? '#a855f7' : item.kind === 'blacksmith' ? '#f97316' : '#f59e0b',
      });
    }
  }

  // Fit region bounds around all placements (or default around origin)
  let minX = -65;
  let maxX = 65;
  let minZ = -65;
  let maxZ = 65;
  if (dm.placements.length > 0) {
    minX = Infinity;
    maxX = -Infinity;
    minZ = Infinity;
    maxZ = -Infinity;
    for (const p of dm.placements) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
  }
  const regionCenterX = (minX + maxX) / 2;
  const regionCenterZ = (minZ + maxZ) / 2;
  const span = Math.max(maxX - minX, maxZ - minZ);
  const regionRadiusMeters = Math.min(260, Math.max(85, span * 0.72 + 45));

  return {
    version: 2,
    id: `dm-live-${dm.seed}`,
    name: { az: `DM Dünyası · ${dm.seed}`, en: `DM Realm · ${dm.seed}` },
    seed: hashSeedToNumber(dm.seed),
    regionCenterX,
    regionCenterZ,
    regionRadiusMeters,
    waterLevel: dm.archetype === 'ashen-wastes' ? -2 : 0.4,
    terrainFeatures: [],
    flattenZones,
    pois,
    buildings,
    npcs,
  };
}

/**
 * Pushes the DM's Mode 3 world directly onto the Mode 1 Tabletop Living Map store,
 * preserving existing player positions or seating the party near the starting village.
 */
export function syncDmBlueprintToTabletopMap(dm: DmBuilderBlueprint): void {
  const tabletopBp = convertDmBuilderToTabletopBlueprint(dm);
  const store = useTabletopMapStore.getState();
  const hasPlayers = Object.keys(store.playerStates).length > 0;
  const cx = tabletopBp.regionCenterX;
  const cz = tabletopBp.regionCenterZ;

  const sampler = getWorldSampler(tabletopBp.seed);
  store.setBlueprint(tabletopBp);

  const players: PlayerMapState[] = hasPlayers
    ? Object.values(store.playerStates).map((p) => ({
        ...p,
        y: sampleFlattenedHeight(p.x, p.z, tabletopBp, sampler),
      }))
    : DEMO_HEROES.map((h, i) => {
        const px = cx + (i - 1) * 9;
        const pz = cz + (i === 1 ? -8 : 7);
        return {
          playerId: h.id,
          name: h.name,
          color: h.color,
          x: px,
          y: sampleFlattenedHeight(px, pz, tabletopBp, sampler),
          z: pz,
          visionRadius: 68,
          revealedZones: [{ x: px, z: pz, radius: 56 }],
        };
      });

  store.setPlayers(players);
}
