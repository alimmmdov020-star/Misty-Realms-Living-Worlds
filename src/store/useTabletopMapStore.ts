import { create } from 'zustand';
import {
  sampleFlattenedHeight,
  type Locale,
  type WorldBlueprintV2,
} from '../scene/tabletop/tabletopBlueprint';
import { getWorldSampler } from '../scene/tabletop/tabletopSampler';
import { MAP_DEPTH, MAP_WIDTH } from '../scene/tabletop/tabletopConstants';

/* -------------------------------------------------------------------------- */
/*  Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface TableSize {
  width: number;
  depth: number;
}

/** World-space rectangle (meters) currently projected onto the table. */
export interface FocusBounds {
  centerX: number;
  centerZ: number;
  halfWidth: number;
  halfDepth: number;
}

export interface RevealedZone {
  x: number;
  z: number;
  radius: number;
}

export interface PlayerMapState {
  playerId: string;
  name: string;
  color: string;
  /** World coordinates (meters). `y` is the terrain height under the token. */
  x: number;
  y: number;
  z: number;
  revealedZones: RevealedZone[];
  /** Fog-of-war vision distance (meters). */
  visionRadius: number;
}

/** Independent first-person scry point-of-view of one player. */
export interface ScryPovState {
  worldX: number;
  worldZ: number;
  yaw: number;
  revealRadius: number;
}

export type MapViewMode = 'tabletop' | 'scrying';
export type TransitionPhase = 'idle' | 'diving' | 'returning';
export type MapTool = 'inspect' | 'reveal' | 'move';
export type DmTarget = 'party' | string;

export interface DmRevealMode {
  target: DmTarget;
  brushRadius: number;
}

export interface Vec2 {
  x: number;
  z: number;
}

/* -------------------------------------------------------------------------- */
/*  Coordinate helpers                                                         */
/* -------------------------------------------------------------------------- */

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * World meters -> tabletop-local meters (origin = map centre, +x east, +z south).
 * Result is strictly clamped to the table rectangle so nothing can spill off.
 */
export function worldToTabletopCoords(wx: number, wz: number, bounds: FocusBounds, tableSize: TableSize): Vec2 {
  const nx = (wx - bounds.centerX) / bounds.halfWidth; // -1..1
  const nz = (wz - bounds.centerZ) / bounds.halfDepth;
  return {
    x: clamp(nx, -1, 1) * (tableSize.width / 2),
    z: clamp(nz, -1, 1) * (tableSize.depth / 2),
  };
}

/** Inverse of `worldToTabletopCoords` â€“ clamped to the focus bounds. */
export function tabletopToWorldCoords(tx: number, tz: number, bounds: FocusBounds, tableSize: TableSize): Vec2 {
  const nx = clamp(tx / (tableSize.width / 2), -1, 1);
  const nz = clamp(tz / (tableSize.depth / 2), -1, 1);
  return {
    x: bounds.centerX + nx * bounds.halfWidth,
    z: bounds.centerZ + nz * bounds.halfDepth,
  };
}

/** Meters-on-table per world meter (uniform when bounds were fitted). */
export function tabletopScale(bounds: FocusBounds, tableSize: TableSize): number {
  return tableSize.width / (2 * bounds.halfWidth);
}

/** Soft fog-of-war weight 0..1 of a world point against a list of zones. */
export function fogRevealWeight(zones: readonly RevealedZone[], wx: number, wz: number): number {
  let best = 0;
  for (const zone of zones) {
    const d = Math.hypot(wx - zone.x, wz - zone.z);
    const inner = zone.radius * 0.55;
    if (d <= inner) return 1;
    if (d < zone.radius) {
      const t = 1 - (d - inner) / (zone.radius - inner);
      best = Math.max(best, t * t * (3 - 2 * t));
    }
  }
  return best;
}

/** Computes the tabletop bounds that fit a blueprint region without distortion. */
export function computeBoundsForBlueprint(blueprint: WorldBlueprintV2, tableSize: TableSize): FocusBounds {
  const aspect = tableSize.depth / tableSize.width;
  return {
    centerX: blueprint.regionCenterX,
    centerZ: blueprint.regionCenterZ,
    halfWidth: blueprint.regionRadiusMeters,
    halfDepth: blueprint.regionRadiusMeters * aspect,
  };
}

/* -------------------------------------------------------------------------- */
/*  Store                                                                      */
/* -------------------------------------------------------------------------- */

const MAX_ZONES_PER_PLAYER = 64;
const SCRY_MIN_RADIUS = 40;
const SCRY_MAX_RADIUS = 160;

function mergeZone(zones: readonly RevealedZone[], zone: RevealedZone): RevealedZone[] {
  // Already fully covered -> nothing to add
  for (const z of zones) {
    if (Math.hypot(z.x - zone.x, z.z - zone.z) + zone.radius <= z.radius) return zones.slice();
  }
  // Drop zones swallowed by the new one
  const kept = zones.filter((z) => Math.hypot(z.x - zone.x, z.z - zone.z) + z.radius > zone.radius);
  kept.push(zone);
  return kept.length > MAX_ZONES_PER_PLAYER ? kept.slice(kept.length - MAX_ZONES_PER_PLAYER) : kept;
}

function scryFromPlayer(player: PlayerMapState, yaw: number): ScryPovState {
  return {
    worldX: player.x,
    worldZ: player.z,
    yaw,
    revealRadius: clamp(player.visionRadius, SCRY_MIN_RADIUS, SCRY_MAX_RADIUS),
  };
}

export interface TabletopMapState {
  activeBlueprint: WorldBlueprintV2 | null;
  mapViewMode: MapViewMode;
  activeScryPlayerId: string | null;
  focusBounds: FocusBounds;
  tableSize: TableSize;
  playerStates: Record<string, PlayerMapState>;
  scryStates: Record<string, ScryPovState>;

  locale: Locale;
  mapTool: MapTool;
  dmRevealMode: DmRevealMode;
  scryAutoOrbit: boolean;

  /** Bumped whenever fog changes so GPU masks know to repaint. */
  fogVersion: number;
  /** Bumped when the blueprint / bounds change so geometry rebuilds. */
  mapVersion: number;

  transitionPhase: TransitionPhase;
  transitionProgress: number;

  setBlueprint: (blueprint: WorldBlueprintV2 | null) => void;
  fitBoundsToBlueprint: (tableSize?: TableSize) => void;
  setPlayers: (players: PlayerMapState[]) => void;
  setLocale: (locale: Locale) => void;
  setMapTool: (tool: MapTool) => void;
  setDmRevealMode: (patch: Partial<DmRevealMode>) => void;

  revealForPlayer: (playerId: string, zone: RevealedZone) => void;
  revealForAll: (zone: RevealedZone) => void;
  hideFogForPlayer: (playerId: string) => void;
  resetFog: () => void;
  revealEverything: (target: DmTarget) => void;
  movePlayerToken: (playerId: string, worldX: number, worldZ: number, revealAround?: boolean) => void;

  enterScryMode: (playerId: string) => void;
  exitScryMode: () => void;
  setScryYaw: (playerId: string, yaw: number) => void;
  setScryAutoOrbit: (on: boolean) => void;
  setTransitionProgress: (progress: number) => void;
  finishTransition: () => void;
}

const DEFAULT_TABLE: TableSize = { width: MAP_WIDTH, depth: MAP_DEPTH };

export const useTabletopMapStore = create<TabletopMapState>()((set, get) => ({
  activeBlueprint: null,
  mapViewMode: 'tabletop',
  activeScryPlayerId: null,
  focusBounds: { centerX: 0, centerZ: 0, halfWidth: 100, halfDepth: 100 * (MAP_DEPTH / MAP_WIDTH) },
  tableSize: DEFAULT_TABLE,
  playerStates: {},
  scryStates: {},

  locale: 'az',
  mapTool: 'inspect',
  dmRevealMode: { target: 'party', brushRadius: 45 },
  scryAutoOrbit: false,

  fogVersion: 0,
  mapVersion: 0,

  transitionPhase: 'idle',
  transitionProgress: 0,

  setBlueprint: (blueprint) => {
    set((s) => ({ activeBlueprint: blueprint, mapVersion: s.mapVersion + 1 }));
    if (blueprint) get().fitBoundsToBlueprint();
  },

  fitBoundsToBlueprint: (tableSize) => {
    const { activeBlueprint, tableSize: current } = get();
    if (!activeBlueprint) return;
    const size = tableSize ?? current;
    set((s) => ({
      tableSize: size,
      focusBounds: computeBoundsForBlueprint(activeBlueprint, size),
      mapVersion: s.mapVersion + 1,
    }));
  },

  setPlayers: (players) => {
    const playerStates: Record<string, PlayerMapState> = {};
    for (const p of players) playerStates[p.playerId] = p;
    set((s) => ({ playerStates, fogVersion: s.fogVersion + 1 }));
  },

  setLocale: (locale) => set({ locale }),
  setMapTool: (mapTool) => set({ mapTool }),
  setDmRevealMode: (patch) => set((s) => ({ dmRevealMode: { ...s.dmRevealMode, ...patch } })),

  revealForPlayer: (playerId, zone) =>
    set((s) => {
      const player = s.playerStates[playerId];
      if (!player) return s;
      return {
        playerStates: {
          ...s.playerStates,
          [playerId]: { ...player, revealedZones: mergeZone(player.revealedZones, zone) },
        },
        fogVersion: s.fogVersion + 1,
      };
    }),

  revealForAll: (zone) =>
    set((s) => {
      const next: Record<string, PlayerMapState> = {};
      for (const [id, p] of Object.entries(s.playerStates)) {
        next[id] = { ...p, revealedZones: mergeZone(p.revealedZones, zone) };
      }
      return { playerStates: next, fogVersion: s.fogVersion + 1 };
    }),

  hideFogForPlayer: (playerId) =>
    set((s) => {
      const player = s.playerStates[playerId];
      if (!player) return s;
      return {
        playerStates: {
          ...s.playerStates,
          [playerId]: { ...player, revealedZones: [{ x: player.x, z: player.z, radius: player.visionRadius }] },
        },
        fogVersion: s.fogVersion + 1,
      };
    }),

  resetFog: () =>
    set((s) => {
      const next: Record<string, PlayerMapState> = {};
      for (const [id, p] of Object.entries(s.playerStates)) {
        next[id] = { ...p, revealedZones: [{ x: p.x, z: p.z, radius: p.visionRadius }] };
      }
      return { playerStates: next, fogVersion: s.fogVersion + 1 };
    }),

  revealEverything: (target) => {
    const { activeBlueprint, focusBounds } = get();
    if (!activeBlueprint) return;
    const radius = Math.hypot(focusBounds.halfWidth, focusBounds.halfDepth) * 1.05;
    const zone: RevealedZone = { x: focusBounds.centerX, z: focusBounds.centerZ, radius };
    if (target === 'party') get().revealForAll(zone);
    else get().revealForPlayer(target, zone);
  },

  movePlayerToken: (playerId, worldX, worldZ, revealAround = true) => {
    const { activeBlueprint, focusBounds, tableSize, playerStates } = get();
    const player = playerStates[playerId];
    if (!player) return;
    // Strict clamp into the projected region â€“ tokens can never leave the table.
    const t = worldToTabletopCoords(worldX, worldZ, focusBounds, tableSize);
    const w = tabletopToWorldCoords(t.x, t.z, focusBounds, tableSize);
    const y = activeBlueprint ? sampleFlattenedHeight(w.x, w.z, activeBlueprint, getWorldSampler(activeBlueprint.seed)) : player.y;
    set((s) => {
      const current = s.playerStates[playerId];
      if (!current) return s;
      const moved: PlayerMapState = {
        ...current,
        x: w.x,
        y,
        z: w.z,
        revealedZones: revealAround
          ? mergeZone(current.revealedZones, { x: w.x, z: w.z, radius: current.visionRadius })
          : current.revealedZones,
      };
      const scry = s.scryStates[playerId];
      return {
        playerStates: { ...s.playerStates, [playerId]: moved },
        scryStates: scry ? { ...s.scryStates, [playerId]: { ...scry, worldX: w.x, worldZ: w.z } } : s.scryStates,
        fogVersion: s.fogVersion + 1,
      };
    });
  },

  enterScryMode: (playerId) => {
    const s = get();
    const player = s.playerStates[playerId];
    if (!player || !s.activeBlueprint || s.transitionPhase !== 'idle' || s.mapViewMode === 'scrying') return;
    const existing = s.scryStates[playerId];
    // Default: face the nearest active village/tavern landmark.
    let yaw = existing?.yaw ?? 0;
    if (!existing) {
      let bestD = Infinity;
      for (const poi of s.activeBlueprint.pois) {
        const d = Math.hypot(poi.x - player.x, poi.z - player.z);
        if (d > 6 && d < bestD) {
          bestD = d;
          yaw = Math.atan2(-(poi.x - player.x), -(poi.z - player.z));
        }
      }
    }
    const pov = existing
      ? { ...existing, worldX: player.x, worldZ: player.z, revealRadius: clamp(player.visionRadius, SCRY_MIN_RADIUS, SCRY_MAX_RADIUS) }
      : scryFromPlayer(player, yaw);
    set({
      mapViewMode: 'scrying',
      activeScryPlayerId: playerId,
      scryStates: { ...s.scryStates, [playerId]: pov },
      transitionPhase: 'diving',
      transitionProgress: 0,
      mapTool: 'inspect',
    });
  },

  exitScryMode: () => {
    const s = get();
    if (s.mapViewMode !== 'scrying' || s.transitionPhase !== 'idle') return;
    set({ mapViewMode: 'tabletop', transitionPhase: 'returning', transitionProgress: 0 });
  },

  setScryYaw: (playerId, yaw) =>
    set((s) => {
      const pov = s.scryStates[playerId];
      if (!pov) return s;
      return { scryStates: { ...s.scryStates, [playerId]: { ...pov, yaw } } };
    }),

  setScryAutoOrbit: (scryAutoOrbit) => set({ scryAutoOrbit }),
  setTransitionProgress: (transitionProgress) => set({ transitionProgress }),

  finishTransition: () => {
    const s = get();
    if (s.transitionPhase === 'returning') {
      set({ transitionPhase: 'idle', transitionProgress: 0, activeScryPlayerId: null });
    } else {
      set({ transitionPhase: 'idle', transitionProgress: 0 });
    }
  },
}));

/** True while the real-scale scry world (instead of the tavern) is on screen. */
export function isWorldLayerVisible(s: TabletopMapState): boolean {
  if (s.transitionPhase === 'diving') return s.transitionProgress >= 0.5;
  if (s.transitionPhase === 'returning') return s.transitionProgress < 0.5;
  return s.mapViewMode === 'scrying';
}

