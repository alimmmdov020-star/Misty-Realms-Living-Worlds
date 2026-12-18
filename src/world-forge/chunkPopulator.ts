/**
 * Misty Realms: Living Worlds — Phase 4: Chunk Populator
 *
 *  1. `planChunkDecorations()`  → PURE + deterministic (no WebGL, unit-testable in Node).
 *  2. `loadPropAsset()`         → GLTF is parsed ONCE per URL, geometry baked + normalised
 *                                 (feet at y = 0, centred on XZ, height = 1), shared by every chunk.
 *  3. `populateChunkGroup()`    → turns a plan into THREE.InstancedMesh objects and returns dispose().
 *  4. `PropInstancePool`        → OPTIONAL world-wide batching: one InstancedMesh per asset part for ALL
 *                                 chunks, so draw calls scale with the number of distinct asset parts in view
 *                                 (≈ a dozen), NOT with the number of chunks.
 *
 * Only `stream.next()` of the Phase 1 RngStream is used.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createDracoGltfLoader } from '../scene/dracoGltfLoader';
import type { HybridWorldStylePreset } from '../data/cc0KitCatalog';
import { streamFor } from './rng';
import type { InfiniteWorldSampler } from './worldSampler';

/* ────────────────────────────────────────────────────────────────────────── */
/* Verified asset table (exactly the files that exist on disk)                */
/* ────────────────────────────────────────────────────────────────────────── */

const NATURE = './models/kits/kenney-nature/';
const MESHY = './models/external/';
const KAYKIT = './models/kits/kaykit-medieval/buildings/blue/';

export const ASSET_URLS = {
  // Kenney nature (CC0)
  pineDefaultA: `${NATURE}tree_pineDefaultA.glb`,
  pineTallA: `${NATURE}tree_pineTallA.glb`,
  oak: `${NATURE}tree_oak.glb`,
  treeDetailed: `${NATURE}tree_detailed.glb`,
  rockLargeA: `${NATURE}rock_largeA.glb`,
  rockTallA: `${NATURE}rock_tallA.glb`,
  stoneLargeA: `${NATURE}stone_largeA.glb`,
  campfire: `${NATURE}campfire_stones.glb`,
  tent: `${NATURE}tent_detailedOpen.glb`,
  logStack: `${NATURE}log_stack.glb`,
  bridge: `${NATURE}bridge_center_wood.glb`,
  // Meshy stylized PBR
  forge: `${MESHY}bldg_old_forge.glb`,
  cottage: `${MESHY}bldg_merchant_cottage.glb`,
  inn: `${MESHY}bldg_hearthstone_inn.glb`,
  horseIronclad: `${MESHY}horse_ironclad_steed_rigged.glb`,
  horseAppaloosa: `${MESHY}horse_appaloosa_rigged.glb`,
  horseMidnight: `${MESHY}horse_midnight_stallion.glb`,
  horseBrown: `${MESHY}horse_brown_standing.glb`,
  horseBay: `${MESHY}horse_bay_standing.glb`,
  carriage: `${MESHY}carriage_spectral_pumpkin_rigged.glb`,
  cart: `${MESHY}prop_wooden_supply_cart.glb`,
  anvil: `${MESHY}prop_blacksmith_anvil.glb`,
  marketStand: `${MESHY}prop_herbal_market_stand.glb`,
  chest: `${MESHY}prop_treasure_chest_gold.glb`,
  crystals: `${MESHY}prop_arcane_crystals.glb`,
  // KayKit medieval (low-poly)
  kkHomeA: `${KAYKIT}building_home_A_blue.gltf`,
  kkHomeB: `${KAYKIT}building_home_B_blue.gltf`,
  kkTower: `${KAYKIT}building_tower_A_blue.gltf`,
  kkBlacksmith: `${KAYKIT}building_blacksmith_blue.gltf`,
  kkCastle: `${KAYKIT}building_castle_blue.gltf`,
  kkTavern: `${KAYKIT}building_tavern_blue.gltf`,
  kkMarket: `${KAYKIT}building_market_blue.gltf`,
  kkMine: `${KAYKIT}building_mine_blue.gltf`,
} as const;

export type AssetKey = keyof typeof ASSET_URLS;
export type AssetUrl = (typeof ASSET_URLS)[AssetKey];
export const VERIFIED_ASSET_URLS: readonly AssetUrl[] = Object.values(ASSET_URLS);

const A = ASSET_URLS;

/** Real-world height (metres) each normalised asset is scaled to. */
export const MODEL_HEIGHT_M: Readonly<Record<AssetUrl, number>> = {
  [A.pineDefaultA]: 8,
  [A.pineTallA]: 12,
  [A.oak]: 7,
  [A.treeDetailed]: 7.5,
  [A.rockLargeA]: 1.8,
  [A.rockTallA]: 3.4,
  [A.stoneLargeA]: 1.2,
  [A.campfire]: 0.55,
  [A.tent]: 2.4,
  [A.logStack]: 1.1,
  [A.bridge]: 1.2,
  [A.forge]: 7.5,
  [A.cottage]: 7,
  [A.inn]: 9,
  [A.horseIronclad]: 2.3,
  [A.horseAppaloosa]: 2.3,
  [A.horseMidnight]: 2.3,
  [A.horseBrown]: 2.3,
  [A.horseBay]: 2.3,
  [A.carriage]: 3.4,
  [A.cart]: 1.9,
  [A.anvil]: 0.9,
  [A.marketStand]: 2.6,
  [A.chest]: 0.8,
  [A.crystals]: 2.2,
  [A.kkHomeA]: 6.5,
  [A.kkHomeB]: 6.5,
  [A.kkTower]: 15,
  [A.kkBlacksmith]: 6.5,
  [A.kkCastle]: 18,
  [A.kkTavern]: 8,
  [A.kkMarket]: 5.5,
  [A.kkMine]: 6,
};

/* ────────────────────────────────────────────────────────────────────────── */
/* Plan types                                                                 */
/* ────────────────────────────────────────────────────────────────────────── */

export type PoiKind = 'HAMLET' | 'WATCHTOWER' | 'CAMP' | 'HORSE_HERD' | 'ARCANE_SHRINE';

export type PoiRole =
  | 'home' | 'forge' | 'inn' | 'market' | 'tower' | 'keep'
  | 'horse' | 'cart' | 'carriage' | 'campfire' | 'tent' | 'logs'
  | 'crystal' | 'chest' | 'anvil' | 'rockTall' | 'stone';

export type PropRole = 'tree' | 'rock' | PoiRole;

export interface PropPlacement {
  url: AssetUrl;
  role: PropRole;
  /** World-space position (feet on the terrain). */
  x: number;
  y: number;
  z: number;
  /** Rotation around +Y in radians. */
  rotY: number;
  /** Final height in metres (assets are normalised to height 1, so this is also the uniform scale). */
  height: number;
}

export interface PoiPlan {
  kind: PoiKind;
  name: string;
  variant: 'standard' | 'caravan';
  center: { x: number; y: number; z: number };
  radius: number;
  props: PropPlacement[];
}

export interface ChunkPropPlan {
  seed: string;
  cx: number;
  cz: number;
  stylePreset: HybridWorldStylePreset;
  nature: PropPlacement[];
  poi: PoiPlan | null;
  /** nature + poi.props, flattened. */
  placements: PropPlacement[];
  /** Unique asset URLs used by this plan (sorted). */
  urls: AssetUrl[];
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Rules & tuning constants                                                   */
/* ────────────────────────────────────────────────────────────────────────── */

/** Mirrors CHUNK_SIZE from InfiniteChunkManager (not imported to avoid a circular import). */
const SPAN = 128;
export const SPAWN_EXCLUSION_RADIUS = 44;
export const MIN_ABOVE_SEA = 0.6;
export const MAX_ROAD_MASK = 0.35;
export const MIN_NORMAL_Y = 0.72;
export const POI_CHANCE = 0.18;

const NATURE_SPAWN_BUFFER = 2;
const NATURE_CELLS = 26;
const MAX_NATURE_PER_CHUNK = 650;
const POI_EDGE_MARGIN = 34;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const frac = (v: number): number => v - Math.floor(v);

type WorldSampleResult = ReturnType<InfiniteWorldSampler['sample']>;

interface GroundHit {
  y: number;
  normalY: number;
  sample: WorldSampleResult;
}

/**
 * The single source of truth for "may a prop stand here?":
 * outside the spawn village, above water, off roads, off sheer cliffs.
 */
function groundAt(sampler: InfiniteWorldSampler, x: number, z: number, minSpawnDist: number): GroundHit | null {
  if (Math.hypot(x, z) < minSpawnDist) return null;
  const sample = sampler.sample(x, z);
  if (sample.height < sample.seaLevel + MIN_ABOVE_SEA) return null;
  if (sample.roadMask > MAX_ROAD_MASK) return null;
  const normalY = sampler.sampleNormal(x, z)[1];
  if (normalY < MIN_NORMAL_Y) return null;
  return { y: sample.height, normalY, sample };
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Style → model tables                                                       */
/* ────────────────────────────────────────────────────────────────────────── */

const HORSES: readonly AssetUrl[] = [A.horseBrown, A.horseBay, A.horseAppaloosa, A.horseMidnight, A.horseIronclad];

const COMMON_ROLES = {
  horse: HORSES,
  cart: [A.cart],
  carriage: [A.carriage],
  campfire: [A.campfire],
  tent: [A.tent],
  logs: [A.logStack],
  crystal: [A.crystals],
  chest: [A.chest],
  anvil: [A.anvil],
  rockTall: [A.rockTallA],
  stone: [A.stoneLargeA],
} satisfies Partial<Record<PoiRole, readonly AssetUrl[]>>;

const STYLE_MODELS: Readonly<Record<HybridWorldStylePreset, Readonly<Record<PoiRole, readonly AssetUrl[]>>>> = {
  /** Meshy hero buildings. */
  'stylized-pbr': {
    ...COMMON_ROLES,
    home: [A.cottage, A.inn],
    forge: [A.forge],
    inn: [A.inn],
    market: [A.marketStand],
    tower: [A.forge], // no Meshy tower exists → tall "smoke tower" forge
    keep: [A.inn],
  },
  /** KayKit medieval buildings. */
  'stylized-lowpoly': {
    ...COMMON_ROLES,
    home: [A.kkHomeA, A.kkHomeB],
    forge: [A.kkBlacksmith],
    inn: [A.kkTavern],
    market: [A.kkMarket],
    tower: [A.kkTower],
    keep: [A.kkCastle],
  },
  /** Meshy hero buildings + KayKit towers/market + Kenney nature + roaming Meshy horses. */
  'hybrid-blend': {
    ...COMMON_ROLES,
    home: [A.cottage, A.kkHomeB, A.inn],
    forge: [A.forge],
    inn: [A.inn],
    market: [A.marketStand, A.kkMarket],
    tower: [A.kkTower],
    keep: [A.kkCastle],
  },
};

function modelFor(style: HybridWorldStylePreset, role: PoiRole, u: number): AssetUrl {
  const list = STYLE_MODELS[style][role];
  return list[Math.min(list.length - 1, Math.floor(u * list.length))] as AssetUrl;
}

/** Role-aware height (a Meshy forge standing in for a tower must be taller than a forge). */
export function heightFor(role: PropRole, url: AssetUrl): number {
  if (role === 'tower') return url === A.kkTower ? MODEL_HEIGHT_M[url] : 11;
  if (role === 'keep') return url === A.kkCastle ? MODEL_HEIGHT_M[url] : 12;
  return MODEL_HEIGHT_M[url];
}

const BUILDING_ROLES: ReadonlySet<PropRole> = new Set<PropRole>(['home', 'forge', 'inn', 'market', 'tower', 'keep']);

/* ────────────────────────────────────────────────────────────────────────── */
/* PURE planner                                                               */
/* ────────────────────────────────────────────────────────────────────────── */

export function planChunkDecorations(
  sampler: InfiniteWorldSampler,
  cx: number,
  cz: number,
  stylePreset: HybridWorldStylePreset,
): ChunkPropPlan {
  const stream = streamFor(sampler.seed, `pop:${cx}:${cz}`);
  const rand = (): number => stream.next();
  const x0 = cx * SPAN - SPAN / 2;
  const z0 = cz * SPAN - SPAN / 2;

  // POI layout is decided BEFORE nature and never depends on the style → switching style keeps the map identical.
  const isOrigin = cx === 0 && cz === 0;
  const poi = !isOrigin && rand() < POI_CHANCE ? planPoi(sampler, rand, x0, z0, stylePreset) : null;
  const nature = planNature(sampler, rand, x0, z0, poi);

  const placements = poi ? [...nature, ...poi.props] : nature;
  const urls = [...new Set(placements.map((p) => p.url))].sort();
  return { seed: sampler.seed, cx, cz, stylePreset, nature, poi, placements, urls };
}

/* ── Nature ────────────────────────────────────────────────────────────── */

function planNature(
  sampler: InfiniteWorldSampler,
  rand: () => number,
  x0: number,
  z0: number,
  poi: PoiPlan | null,
): PropPlacement[] {
  const out: PropPlacement[] = [];
  const cell = SPAN / NATURE_CELLS;

  for (let iz = 0; iz < NATURE_CELLS; iz++) {
    for (let ix = 0; ix < NATURE_CELLS; ix++) {
      // Fixed number of draws per cell keeps the stream aligned no matter which cells are rejected.
      const jx = rand();
      const jz = rand();
      const roll = rand();
      const pick = rand();
      const rot = rand();
      const size = rand();

      const x = x0 + (ix + jx) * cell;
      const z = z0 + (iz + jz) * cell;
      if (Math.hypot(x, z) < SPAWN_EXCLUSION_RADIUS + NATURE_SPAWN_BUFFER) continue;
      if (poi && Math.hypot(x - poi.center.x, z - poi.center.z) < poi.radius + 4) continue;

      const s = sampler.sample(x, z);
      if (s.height < s.seaLevel + MIN_ABOVE_SEA || s.roadMask > MAX_ROAD_MASK) continue;

      const [grass, forest, rock, snow] = s.weights;
      const elev = s.height - s.seaLevel;
      const cold = clamp01(Math.max(snow * 1.2, (elev - 22) / 26));

      let treeP = forest * (0.5 + 0.35 * cold) + grass * 0.05 * (1 - cold) + snow * 0.05;
      treeP *= (1 - 0.5 * s.shoreWetness) * (1 - 0.8 * s.riverMask);
      const rockBase = rock * 0.1;
      if (roll >= treeP + rockBase + 0.18) continue;

      const normalY = sampler.sampleNormal(x, z)[1];
      if (normalY < MIN_NORMAL_Y) continue;
      const rockP = rockBase + clamp01((0.93 - normalY) / 0.2) * 0.18;

      let url: AssetUrl;
      let role: PropRole;
      let jitter: number;
      const variant = frac(pick * 997.13);
      if (roll < treeP) {
        role = 'tree';
        const pineShare = 0.12 + 0.88 * cold; // cold / high forests → pines, meadows & valleys → oaks
        if (pick < pineShare) url = variant < 0.6 ? A.pineDefaultA : A.pineTallA;
        else url = variant < 0.62 ? A.oak : A.treeDetailed;
        jitter = 0.75 + 0.6 * size;
      } else if (roll < treeP + rockP) {
        role = 'rock';
        url = variant < 0.45 ? A.rockLargeA : variant < 0.8 ? A.rockTallA : A.stoneLargeA;
        jitter = 0.7 + 0.8 * size;
      } else {
        continue;
      }

      out.push({ url, role, x, y: s.height - 0.1, z, rotY: rot * Math.PI * 2, height: MODEL_HEIGHT_M[url] * jitter });
      if (out.length >= MAX_NATURE_PER_CHUNK) return out;
    }
  }
  return out;
}

/* ── Points of interest ────────────────────────────────────────────────── */

const POI_RADIUS: Readonly<Record<PoiKind, number>> = {
  HAMLET: 26,
  WATCHTOWER: 16,
  CAMP: 18,
  HORSE_HERD: 20,
  ARCANE_SHRINE: 14,
};

const POI_ADJ = ['Mistfall', 'Ashen', 'Lantern', 'Hollow', 'Silver', 'Raven', 'Thistle', 'Ember', 'Moonlit', 'Wyrm'] as const;
const POI_NOUN: Readonly<Record<PoiKind, readonly string[]>> = {
  HAMLET: ['Hamlet', 'Crossing', 'Green'],
  WATCHTOWER: ['Watch', 'Beacon', 'Lookout'],
  CAMP: ['Camp', 'Rest', 'Bivouac'],
  HORSE_HERD: ['Meadow', 'Paddock', 'Run'],
  ARCANE_SHRINE: ['Shrine', 'Spire', 'Circle'],
};

function pickKind(u: number): PoiKind {
  if (u < 0.3) return 'HAMLET';
  if (u < 0.5) return 'WATCHTOWER';
  if (u < 0.7) return 'CAMP';
  if (u < 0.85) return 'HORSE_HERD';
  return 'ARCANE_SHRINE';
}

function findPoiSite(
  sampler: InfiniteWorldSampler,
  rand: () => number,
  x0: number,
  z0: number,
  radius: number,
): { x: number; y: number; z: number } | null {
  for (let attempt = 0; attempt < 10; attempt++) {
    const x = x0 + POI_EDGE_MARGIN + rand() * (SPAN - 2 * POI_EDGE_MARGIN);
    const z = z0 + POI_EDGE_MARGIN + rand() * (SPAN - 2 * POI_EDGE_MARGIN);
    if (Math.hypot(x, z) < SPAWN_EXCLUSION_RADIUS + radius + 6) continue;
    const c = groundAt(sampler, x, z, SPAWN_EXCLUSION_RADIUS);
    if (!c || c.normalY < 0.94 || c.y < c.sample.seaLevel + 1.5) continue;

    let ok = true;
    for (let i = 0; i < 12 && ok; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? radius * 0.85 : radius * 0.5;
      const g = groundAt(sampler, x + Math.cos(a) * r, z + Math.sin(a) * r, SPAWN_EXCLUSION_RADIUS);
      ok = g !== null && g.normalY >= 0.86 && Math.abs(g.y - c.y) <= 3.2;
    }
    if (ok) return { x, y: c.y, z };
  }
  return null;
}

function planPoi(
  sampler: InfiniteWorldSampler,
  rand: () => number,
  x0: number,
  z0: number,
  style: HybridWorldStylePreset,
): PoiPlan | null {
  const kind = pickKind(rand());
  const radius = POI_RADIUS[kind];
  const site = findPoiSite(sampler, rand, x0, z0, radius);
  if (!site) return null;

  const adj = POI_ADJ[Math.floor(rand() * POI_ADJ.length)] as string;
  const nouns = POI_NOUN[kind];
  const noun = nouns[Math.floor(rand() * nouns.length)] as string;
  const caravan = kind === 'CAMP' && rand() < 0.35;

  const props: PropPlacement[] = [];
  const faceCentre = (x: number, z: number): number => Math.atan2(site.x - x, site.z - z);

  /** Adds one prop at an offset from the site centre. ALWAYS consumes 2 draws → layout is style-independent. */
  const add = (role: PoiRole, dx: number, dz: number, rotY: number, scaleMul = 1): { x: number; z: number } => {
    const variantU = rand();
    const sizeU = rand();
    const x = site.x + dx;
    const z = site.z + dz;
    const g = groundAt(sampler, x, z, SPAWN_EXCLUSION_RADIUS);
    if (!g) return { x, z };
    const url = modelFor(style, role, variantU);
    const sink = BUILDING_ROLES.has(role) ? 0.25 : 0;
    props.push({
      url,
      role,
      x,
      y: g.y - sink,
      z,
      rotY,
      height: heightFor(role, url) * scaleMul * (0.94 + 0.12 * sizeU),
    });
    return { x, z };
  };
  const addFacing = (role: PoiRole, dx: number, dz: number, scaleMul = 1): { x: number; z: number } =>
    add(role, dx, dz, faceCentre(site.x + dx, site.z + dz), scaleMul);

  const spin = rand() * Math.PI * 2;

  switch (kind) {
    case 'HAMLET': {
      const count = 3 + Math.floor(rand() * 3); // 3..5 buildings
      const ring = 17 + rand() * 3;
      const order: readonly PoiRole[] = ['inn', 'forge', 'home', 'market', 'home'];
      for (let i = 0; i < count; i++) {
        const a = spin + (i / count) * Math.PI * 2;
        const role = order[i] as PoiRole;
        addFacing(role, Math.cos(a) * ring, Math.sin(a) * ring);
        if (role === 'forge') add('anvil', Math.cos(a) * (ring - 6), Math.sin(a) * (ring - 6), a);
      }
      addFacing('campfire', 0, 0);
      add('cart', 5, -4, spin + 0.6);
      add('horse', -4, 4, spin + 2.1);
      break;
    }
    case 'WATCHTOWER': {
      const keep = rand() < 0.25;
      add(keep ? 'keep' : 'tower', 0, 0, spin);
      addFacing('campfire', 8, 3);
      addFacing('logs', -7, 5);
      for (let i = 0; i < 4; i++) {
        const a = spin + (i / 4) * Math.PI * 2 + 0.4;
        add('stone', Math.cos(a) * 11, Math.sin(a) * 11, a);
      }
      add('horse', 10, -6, spin + 1.3);
      add('cart', -9, -7, spin + 0.4);
      break;
    }
    case 'CAMP': {
      addFacing('campfire', 0, 0);
      const tents = 2 + Math.floor(rand() * 2);
      for (let i = 0; i < tents; i++) {
        const a = spin + (i / tents) * Math.PI * 2;
        addFacing('tent', Math.cos(a) * 6.5, Math.sin(a) * 6.5);
      }
      addFacing('logs', Math.cos(spin + 3.5) * 4.2, Math.sin(spin + 3.5) * 4.2);
      if (caravan) {
        add('carriage', 12, -2, spin);
        add('cart', -11, 3, spin + 0.5);
        add('horse', 9, 5, spin + 0.9);
        add('horse', 14, 4, spin + 1.7);
      } else {
        add('horse', -8, -5, spin + 1.1);
        if (rand() < 0.5) add('chest', 2.5, 2.5, spin);
      }
      break;
    }
    case 'HORSE_HERD': {
      const count = 4 + Math.floor(rand() * 4); // 4..7 horses
      for (let i = 0; i < count; i++) {
        const a = spin + i * 2.399963; // golden angle spread
        const r = 4 + 2.6 * Math.sqrt(i + 0.5) * (0.8 + 0.4 * rand());
        add('horse', Math.cos(a) * r, Math.sin(a) * r, rand() * Math.PI * 2);
      }
      for (let i = 0; i < 3; i++) {
        const a = spin + (i / 3) * Math.PI * 2 + 0.7;
        add('stone', Math.cos(a) * 15, Math.sin(a) * 15, a);
      }
      break;
    }
    case 'ARCANE_SHRINE': {
      add('crystal', 0, 0, spin, 1.35);
      for (let i = 0; i < 3; i++) {
        const a = spin + (i / 3) * Math.PI * 2;
        add('crystal', Math.cos(a) * 3.4, Math.sin(a) * 3.4, a, 0.55);
      }
      const stones = 6 + Math.floor(rand() * 3);
      for (let i = 0; i < stones; i++) {
        const a = spin + (i / stones) * Math.PI * 2;
        add('rockTall', Math.cos(a) * 8.5, Math.sin(a) * 8.5, a);
      }
      add('chest', 0, -5.5, spin);
      break;
    }
  }

  if (props.length === 0) return null;
  return {
    kind,
    name: `${adj} ${noun}`,
    variant: caravan ? 'caravan' : 'standard',
    center: site,
    radius,
    props,
  };
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Cached GLTF extraction (ONCE per URL)                                      */
/* ────────────────────────────────────────────────────────────────────────── */

export interface PropAssetPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
}

export interface LoadedPropAsset {
  url: string;
  /** Geometry is baked into world space of the GLTF and normalised: feet at y = 0, XZ-centred, height = 1. */
  parts: readonly PropAssetPart[];
  /** Original height in GLTF units (before normalisation). */
  nativeHeight: number;
}

let sharedLoader: GLTFLoader | null = null;
const assetCache = new Map<string, Promise<LoadedPropAsset>>();
const loadedAssets = new Map<string, LoadedPropAsset>();

function extractAsset(url: string, scene: THREE.Object3D): LoadedPropAsset {
  scene.updateMatrixWorld(true);
  const parts: PropAssetPart[] = [];
  const box = new THREE.Box3();

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.clone();
    // Rigged assets are drawn in bind pose: for a SkinnedMesh the bind-pose vertex is simply (local pos × matrixWorld).
    geometry.applyMatrix4(mesh.matrixWorld);
    geometry.deleteAttribute('skinIndex');
    geometry.deleteAttribute('skinWeight');
    geometry.computeBoundingBox();
    if (geometry.boundingBox) box.union(geometry.boundingBox);
    parts.push({ geometry, material: mesh.material });
    mesh.geometry.dispose(); // original was never uploaded; frees CPU memory of the source copy
  });

  if (parts.length === 0 || box.isEmpty()) throw new Error(`[chunkPopulator] no mesh geometry in ${url}`);

  const nativeHeight = Math.max(box.max.y - box.min.y, 1e-4);
  const k = 1 / nativeHeight;
  const cx = (box.min.x + box.max.x) / 2;
  const cz = (box.min.z + box.max.z) / 2;
  const normalise = new THREE.Matrix4()
    .makeScale(k, k, k)
    .multiply(new THREE.Matrix4().makeTranslation(-cx, -box.min.y, -cz));
  for (const part of parts) {
    part.geometry.applyMatrix4(normalise);
    part.geometry.computeBoundingSphere();
    part.geometry.computeBoundingBox();
  }
  return { url, parts, nativeHeight };
}

/** Loads + extracts an asset once; concurrent callers share the same promise. */
export function loadPropAsset(url: string): Promise<LoadedPropAsset> {
  const hit = assetCache.get(url);
  if (hit) return hit;
  sharedLoader ??= createDracoGltfLoader();
  const loader = sharedLoader;
  const promise = loader
    .loadAsync(url)
    .then((gltf) => {
      const asset = extractAsset(url, gltf.scene);
      loadedAssets.set(url, asset);
      return asset;
    })
    .catch((err: unknown) => {
      assetCache.delete(url); // allow a retry later
      throw err;
    });
  assetCache.set(url, promise);
  return promise;
}

export function preloadPlanAssets(plan: ChunkPropPlan): Promise<unknown> {
  return Promise.allSettled(plan.urls.map(loadPropAsset));
}

export function getLoadedPropAsset(url: string): LoadedPropAsset | undefined {
  return loadedAssets.get(url);
}

export function disposePropAssetCache(): void {
  for (const asset of loadedAssets.values()) {
    for (const part of asset.parts) {
      part.geometry.dispose();
      const mats = Array.isArray(part.material) ? part.material : [part.material];
      for (const m of mats) {
        for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
        m.dispose();
      }
    }
  }
  loadedAssets.clear();
  assetCache.clear();
}

/* ────────────────────────────────────────────────────────────────────────── */
/* World-wide instance pool (optional, ≈ 1 draw call per asset part)          */
/* ────────────────────────────────────────────────────────────────────────── */

interface Batch {
  mesh: THREE.InstancedMesh;
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  capacity: number;
  used: number;
  free: number[];
}

const ZERO_MATRIX = new THREE.Matrix4().makeScale(0, 0, 0);

export interface PropInstancePoolOptions {
  initialCapacity?: number;
  castShadow?: boolean;
}

/**
 * One growable InstancedMesh per (asset, part), shared by every chunk.
 * Add `pool.root` to the scene ONCE. Chunks lease slots and give them back on unload.
 * Instance matrices are in WORLD space, so chunk groups must sit at the origin (or be ignored by the pool).
 */
export class PropInstancePool {
  readonly root = new THREE.Group();
  private readonly batches = new Map<string, Batch>();
  private readonly initialCapacity: number;
  private readonly castShadow: boolean;

  constructor(opts: PropInstancePoolOptions = {}) {
    this.root.name = 'prop-instance-pool';
    this.initialCapacity = opts.initialCapacity ?? 1024;
    this.castShadow = opts.castShadow ?? false;
  }

  /** Number of InstancedMesh draw calls the pool currently contributes (one per non-empty batch). */
  get drawCalls(): number {
    let n = 0;
    for (const b of this.batches.values()) if (b.used > b.free.length) n += Array.isArray(b.material) ? b.material.length : 1;
    return n;
  }

  /** Total live instances across all batches. */
  get liveInstances(): number {
    let n = 0;
    for (const b of this.batches.values()) n += b.used - b.free.length;
    return n;
  }

  lease(asset: LoadedPropAsset, matrices: readonly THREE.Matrix4[]): () => void {
    const leases: Array<{ batch: Batch; slots: number[] }> = [];
    asset.parts.forEach((part, index) => {
      const batch = this.batchFor(`${asset.url}#${index}`, part);
      const slots: number[] = [];
      for (const m of matrices) {
        const slot = this.allocate(batch);
        batch.mesh.setMatrixAt(slot, m);
        slots.push(slot);
      }
      batch.mesh.count = batch.used;
      batch.mesh.instanceMatrix.needsUpdate = true;
      leases.push({ batch, slots });
    });

    let released = false;
    return () => {
      if (released) return;
      released = true;
      for (const { batch, slots } of leases) {
        for (const slot of slots) {
          batch.mesh.setMatrixAt(slot, ZERO_MATRIX);
          batch.free.push(slot);
        }
        batch.mesh.instanceMatrix.needsUpdate = true;
      }
    };
  }

  dispose(): void {
    for (const b of this.batches.values()) {
      b.mesh.removeFromParent();
      b.mesh.dispose();
    }
    this.batches.clear();
  }

  private batchFor(key: string, part: PropAssetPart): Batch {
    let batch = this.batches.get(key);
    if (!batch) {
      batch = {
        mesh: this.createMesh(part, this.initialCapacity),
        geometry: part.geometry,
        material: part.material,
        capacity: this.initialCapacity,
        used: 0,
        free: [],
      };
      this.batches.set(key, batch);
      this.root.add(batch.mesh);
    }
    return batch;
  }

  private createMesh(part: PropAssetPart, capacity: number): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(part.geometry, part.material, capacity);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; // one huge batch spanning the whole streamed area
    mesh.castShadow = this.castShadow;
    mesh.receiveShadow = true;
    mesh.count = 0;
    return mesh;
  }

  private allocate(batch: Batch): number {
    const reused = batch.free.pop();
    if (reused !== undefined) return reused;
    if (batch.used === batch.capacity) this.grow(batch);
    return batch.used++;
  }

  private grow(batch: Batch): void {
    const old = batch.mesh;
    const capacity = batch.capacity * 2;
    const next = this.createMesh({ geometry: batch.geometry, material: batch.material }, capacity);
    (next.instanceMatrix.array as Float32Array).set(old.instanceMatrix.array as Float32Array);
    next.count = batch.used;
    next.instanceMatrix.needsUpdate = true;
    this.root.add(next);
    old.removeFromParent();
    old.dispose();
    batch.mesh = next;
    batch.capacity = capacity;
  }
}

/* ────────────────────────────────────────────────────────────────────────── */
/* populateChunkGroup                                                         */
/* ────────────────────────────────────────────────────────────────────────── */

export interface PopulateOptions {
  /** If given, instances go into the shared world pool instead of per-chunk InstancedMeshes. */
  pool?: PropInstancePool;
  castShadow?: boolean;
}

const UP = new THREE.Vector3(0, 1, 0);
const warnedUrls = new Set<string>();

function placementMatrix(p: PropPlacement, ox: number, oz: number): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(p.x - ox, p.y, p.z - oz),
    new THREE.Quaternion().setFromAxisAngle(UP, p.rotY),
    new THREE.Vector3(p.height, p.height, p.height),
  );
}

/**
 * Builds the InstancedMeshes for a plan and attaches them to `targetGroup`
 * (or to the shared pool). Assets stream in asynchronously; the returned function
 * cancels pending work, removes the meshes and frees the per-chunk GPU buffers.
 * Shared geometry/materials are NEVER disposed here (see disposePropAssetCache()).
 *
 * Plan coordinates are world-space; if `targetGroup` is offset, that offset is subtracted automatically.
 */
export function populateChunkGroup(
  plan: ChunkPropPlan,
  targetGroup: THREE.Group,
  options: PopulateOptions = {},
): () => void {
  let disposed = false;
  const cleanups: Array<() => void> = [];

  const byUrl = new Map<AssetUrl, PropPlacement[]>();
  for (const p of plan.placements) {
    const list = byUrl.get(p.url);
    if (list) list.push(p);
    else byUrl.set(p.url, [p]);
  }

  for (const [url, list] of byUrl) {
    loadPropAsset(url)
      .then((asset) => {
        if (disposed) return;
        const pool = options.pool;
        const ox = pool ? 0 : targetGroup.position.x;
        const oz = pool ? 0 : targetGroup.position.z;
        const matrices = list.map((p) => placementMatrix(p, ox, oz));

        if (pool) {
          cleanups.push(pool.lease(asset, matrices));
          return;
        }
        const meshes = asset.parts.map((part, i) => {
          const mesh = new THREE.InstancedMesh(part.geometry, part.material, matrices.length);
          matrices.forEach((m, idx) => mesh.setMatrixAt(idx, m));
          mesh.instanceMatrix.needsUpdate = true;
          mesh.computeBoundingSphere();
          mesh.castShadow = options.castShadow ?? false;
          mesh.receiveShadow = true;
          mesh.name = `props:${plan.cx},${plan.cz}:${url}#${i}`;
          targetGroup.add(mesh);
          return mesh;
        });
        cleanups.push(() => {
          for (const mesh of meshes) {
            mesh.removeFromParent();
            mesh.dispose(); // frees the instance buffer only
          }
        });
      })
      .catch((err: unknown) => {
        if (warnedUrls.has(url)) return;
        warnedUrls.add(url);
        console.warn(`[chunkPopulator] could not load ${url}`, err);
      });
  }

  return () => {
    disposed = true;
    for (const c of cleanups) c();
    cleanups.length = 0;
  };
}
