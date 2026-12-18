import type { WorldArchetypeId } from '../store/useTableSettingsStore';

/**
 * DM World Builder Engine — pure TypeScript, zero React, zero three.js.
 *
 * Everything in here is deterministic and unit-testable:
 *  - WorldBlueprintV2 schema + defensive parser
 *  - FlattenPad maths (smoothstep falloff) and `sampleFlattenedHeight`
 *  - Item catalog (Meshy .glb only)
 *  - Auto-village / boss-lair stamp generators (collision-free circle packing)
 *  - Placement validation (overlap / underwater)
 *  - Heightfield ray-marching
 *  - `dmBuilderReducer` with snap, rotation step and a 30-step undo/redo stack
 *
 * Conventions
 *  - World units are metres, +Y is up.
 *  - `rotY` is a yaw in radians. A model with rotY = 0 looks towards +Z
 *    (its "front door" faces +Z). `faceRotation()` returns the yaw that makes a
 *    model at A look at B.
 */

/* ───────────────────────────── Basic types ───────────────────────────── */

export type HeightFn = (x: number, z: number) => number;

export const DM_ARCHETYPES = [
  'alpine-valley',
  'coastal-peninsula',
  'twin-river-basin',
  'highland-archipelago',
] as const satisfies readonly WorldArchetypeId[];
export type DmArchetypeId = (typeof DM_ARCHETYPES)[number];

export type DmItemKind =
  // structures
  | 'tavern'
  | 'inn'
  | 'cottage'
  | 'forge'
  | 'stone_arena'
  | 'crystal_sanctuary'
  // props
  | 'market_stand'
  | 'supply_cart'
  | 'carriage'
  | 'crystals'
  | 'chest'
  | 'anvil'
  | 'horse_bay'
  | 'horse_ironclad'
  // npcs
  | 'barkeep'
  | 'blacksmith'
  | 'sage'
  // bosses & enemies
  | 'orc_warlord'
  | 'shadow_spider'
  | 'goblin'
  | 'skeleton';

export type DmCategory = 'structure' | 'prop' | 'npc' | 'boss';

export interface LocalizedText {
  az: string;
  en: string;
}

export interface DmCatalogEntry {
  kind: DmItemKind;
  category: DmCategory;
  /** Relative URL (served from public/models). */
  url: string;
  /** Nominal real-world height; the 3D layer normalises the GLB to this. */
  heightM: number;
  /** Collision circle radius (metres) used for overlap checks and village packing. */
  footprint: number;
  /** Flat radius of the auto ground pad created when placed (0 = no pad). */
  padRadius: number;
  label: LocalizedText;
  /** Default encounter level for npc/boss entries. */
  defaultLevel: number;
}

const M = './models/';
const X = './models/external/';

export const DM_CATALOG: Readonly<Record<DmItemKind, DmCatalogEntry>> = {
  tavern: { kind: 'tavern', category: 'structure', url: `${M}tavern_lobby_exterior_hero.glb`, heightM: 10.5, footprint: 7, padRadius: 9, label: { az: 'Tavern', en: 'Tavern' }, defaultLevel: 1 },
  inn: { kind: 'inn', category: 'structure', url: `${X}bldg_hearthstone_inn.glb`, heightM: 8.5, footprint: 5.8, padRadius: 7.5, label: { az: 'Karvansara', en: 'Inn' }, defaultLevel: 1 },
  cottage: { kind: 'cottage', category: 'structure', url: `${X}bldg_merchant_cottage.glb`, heightM: 6.8, footprint: 4.4, padRadius: 5.8, label: { az: 'Kənd evi', en: 'Cottage' }, defaultLevel: 1 },
  forge: { kind: 'forge', category: 'structure', url: `${X}bldg_old_forge.glb`, heightM: 7.2, footprint: 4.6, padRadius: 6, label: { az: 'Dəmirçi emalatxanası', en: 'Forge' }, defaultLevel: 1 },
  stone_arena: { kind: 'stone_arena', category: 'structure', url: `${X}arena_gladiator_stone.glb`, heightM: 6.5, footprint: 9, padRadius: 11, label: { az: 'Daş Arena', en: 'Stone Arena' }, defaultLevel: 1 },
  crystal_sanctuary: { kind: 'crystal_sanctuary', category: 'structure', url: `${X}arena_crystal_sanctuary.glb`, heightM: 7.5, footprint: 9.5, padRadius: 11.5, label: { az: 'Kristal Məbəd', en: 'Crystal Sanctuary' }, defaultLevel: 1 },

  market_stand: { kind: 'market_stand', category: 'prop', url: `${X}prop_herbal_market_stand.glb`, heightM: 2.8, footprint: 2, padRadius: 0, label: { az: 'Bazar piştaxtası', en: 'Market Stand' }, defaultLevel: 1 },
  supply_cart: { kind: 'supply_cart', category: 'prop', url: `${X}prop_wooden_supply_cart.glb`, heightM: 1.9, footprint: 1.6, padRadius: 0, label: { az: 'Təchizat arabası', en: 'Supply Cart' }, defaultLevel: 1 },
  carriage: { kind: 'carriage', category: 'prop', url: `${X}carriage_spectral_pumpkin_rigged.glb`, heightM: 2.8, footprint: 2.4, padRadius: 0, label: { az: 'Karet', en: 'Carriage' }, defaultLevel: 1 },
  crystals: { kind: 'crystals', category: 'prop', url: `${X}prop_arcane_crystals.glb`, heightM: 2.2, footprint: 1.6, padRadius: 0, label: { az: 'Sehrli kristallar', en: 'Arcane Crystals' }, defaultLevel: 1 },
  chest: { kind: 'chest', category: 'prop', url: `${X}prop_treasure_chest_gold.glb`, heightM: 1, footprint: 0.7, padRadius: 0, label: { az: 'Xəzinə sandığı', en: 'Treasure Chest' }, defaultLevel: 1 },
  anvil: { kind: 'anvil', category: 'prop', url: `${X}prop_blacksmith_anvil.glb`, heightM: 0.95, footprint: 0.7, padRadius: 0, label: { az: 'Dəmirçi zindanı', en: 'Anvil' }, defaultLevel: 1 },
  horse_bay: { kind: 'horse_bay', category: 'prop', url: `${X}horse_bay_standing.glb`, heightM: 1.7, footprint: 1.1, padRadius: 0, label: { az: 'At (Qəhvəyi)', en: 'Bay Horse' }, defaultLevel: 1 },
  horse_ironclad: { kind: 'horse_ironclad', category: 'prop', url: `${X}horse_ironclad_steed_rigged.glb`, heightM: 1.7, footprint: 1.1, padRadius: 0, label: { az: 'Zirehli at', en: 'Ironclad Steed' }, defaultLevel: 1 },

  barkeep: { kind: 'barkeep', category: 'npc', url: `${X}npc_barkeep_rigged.glb`, heightM: 1.8, footprint: 0.6, padRadius: 0, label: { az: 'Meyxanaçı', en: 'Barkeep' }, defaultLevel: 1 },
  blacksmith: { kind: 'blacksmith', category: 'npc', url: `${X}npc_blacksmith_tinker_rigged.glb`, heightM: 1.8, footprint: 0.6, padRadius: 0, label: { az: 'Dəmirçi', en: 'Blacksmith' }, defaultLevel: 1 },
  sage: { kind: 'sage', category: 'npc', url: `${X}dm_dice_master_rigged.glb`, heightM: 1.8, footprint: 0.6, padRadius: 0, label: { az: 'Müdrik (Tapşırıq verən)', en: 'Sage (Quest Giver)' }, defaultLevel: 1 },

  orc_warlord: { kind: 'orc_warlord', category: 'boss', url: `${X}boss_orc_warlord_rigged.glb`, heightM: 2.7, footprint: 1.4, padRadius: 0, label: { az: 'Ork Sərkərdəsi', en: 'Orc Warlord' }, defaultLevel: 12 },
  shadow_spider: { kind: 'shadow_spider', category: 'boss', url: `${X}boss_shadow_spider_rigged.glb`, heightM: 2.4, footprint: 2.2, padRadius: 0, label: { az: 'Kölgə Hörümçəyi', en: 'Shadow Spider' }, defaultLevel: 14 },
  goblin: { kind: 'goblin', category: 'boss', url: `${X}enemy_goblin_guardian_rigged.glb`, heightM: 1.3, footprint: 0.6, padRadius: 0, label: { az: 'Qoblin', en: 'Goblin Guard' }, defaultLevel: 3 },
  skeleton: { kind: 'skeleton', category: 'boss', url: `${X}enemy_chained_skeleton_rigged.glb`, heightM: 1.8, footprint: 0.6, padRadius: 0, label: { az: 'Skelet', en: 'Skeleton Warrior' }, defaultLevel: 4 },
};

export const DM_ITEM_KINDS = Object.keys(DM_CATALOG) as DmItemKind[];

export function isDmItemKind(value: unknown): value is DmItemKind {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(DM_CATALOG, value);
}

/* ───────────────────────────── Blueprint schema ───────────────────────────── */

export interface FlattenPad {
  id: string;
  x: number;
  z: number;
  /** Fully flat radius (metres). */
  radius: number;
  /** Width of the smoothstep blend ring outside `radius` (metres). */
  falloff: number;
  /** Absolute terrain height inside the pad. */
  targetY: number;
}

export interface DmEncounterTag {
  level: number;
  title: string;
}

export interface DmWorldPlacement {
  id: string;
  kind: DmItemKind;
  x: number;
  z: number;
  /** Yaw in radians. */
  rotY: number;
  scale: number;
  /** Set for items created by a village / boss-lair stamp. */
  groupId?: string;
  /** Set for NPCs and bosses. */
  encounter?: DmEncounterTag;
}

export type SettlementKind = 'village' | 'boss_lair';

export interface SettlementSpec {
  id: string;
  kind: SettlementKind;
  name: string;
  x: number;
  z: number;
  /** Radius of the flat area (matches the unified FlattenPad radius). */
  radius: number;
}

/** Free-form DM quest pin. Preserved through import/export. */
export interface QuestMarker {
  id: string;
  x: number;
  z: number;
  title: string;
  note?: string;
}

export interface WorldBlueprintV2 {
  version: 2;
  seed: string;
  archetype: string;
  flattenPads: FlattenPad[];
  placements: DmWorldPlacement[];
  settlementCenters: SettlementSpec[];
  questMarkers?: QuestMarker[];
}

export function createEmptyBlueprint(seed: string, archetype: string): WorldBlueprintV2 {
  return { version: 2, seed, archetype, flattenPads: [], placements: [], settlementCenters: [], questMarkers: [] };
}

/* ───────────────────────────── Small math helpers ───────────────────────────── */

const TAU = Math.PI * 2;

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export type SnapStep = 0 | 1 | 2;
export type RotationStepDeg = 15 | 45;

export function snapValue(v: number, step: SnapStep): number {
  return step === 0 ? v : Math.round(v / step) * step;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function normalizeAngle(a: number): number {
  const r = a % TAU;
  return r > Math.PI ? r - TAU : r < -Math.PI ? r + TAU : r;
}

/** Yaw so that a model at (fromX, fromZ) (front = +Z) looks at (toX, toZ). */
export function faceRotation(fromX: number, fromZ: number, toX: number, toZ: number): number {
  return Math.atan2(toX - fromX, toZ - fromZ);
}

/** FNV-1a 32-bit string hash. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministic PRNG (mulberry32) seeded from a string. */
export function createRng(seed: string): () => number {
  let a = hashString(seed) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ───────────────────────────── Flatten pads ───────────────────────────── */

/** 0..1 influence of a pad at (x, z): 1 inside `radius`, smoothstep → 0 across `falloff`. */
export function padBlendWeight(pad: FlattenPad, x: number, z: number): number {
  const d = Math.hypot(x - pad.x, z - pad.z);
  if (d <= pad.radius) return 1;
  const outer = pad.radius + pad.falloff;
  if (d >= outer) return 0;
  return 1 - smoothstep(pad.radius, outer, d);
}

/** Blend a single height value towards a pad's targetY. */
export function applyFlattenPad(height: number, x: number, z: number, pad: FlattenPad): number {
  const w = padBlendWeight(pad, x, z);
  return w <= 0 ? height : height + (pad.targetY - height) * w;
}

/**
 * Final ground height: base terrain with every pad blended on top, in order.
 * Pads are applied sequentially so later pads win where they overlap.
 */
export function sampleFlattenedHeight(
  baseHeightFn: HeightFn,
  x: number,
  z: number,
  pads: readonly FlattenPad[],
): number {
  let h = baseHeightFn(x, z);
  for (let i = 0; i < pads.length; i++) h = applyFlattenPad(h, x, z, pads[i]);
  return h;
}

export interface PadBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Axis-aligned bounds of the full influence of a pad (radius + falloff). */
export function padBounds(pad: FlattenPad): PadBounds {
  const r = pad.radius + pad.falloff;
  return { minX: pad.x - r, maxX: pad.x + r, minZ: pad.z - r, maxZ: pad.z + r };
}

/** Pads that can influence the given rect — use this to rebuild only dirty terrain chunks. */
export function padsIntersectingRect(
  pads: readonly FlattenPad[],
  minX: number,
  minZ: number,
  maxX: number,
  maxZ: number,
): FlattenPad[] {
  return pads.filter((p) => {
    const b = padBounds(p);
    return b.maxX >= minX && b.minX <= maxX && b.maxZ >= minZ && b.minZ <= maxZ;
  });
}

/** Mean height of the centre + 8 ring samples at 70% radius. Used as a pad's targetY. */
export function computePadTargetY(heightFn: HeightFn, x: number, z: number, radius: number): number {
  let sum = heightFn(x, z);
  const r = radius * 0.7;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    sum += heightFn(x + Math.cos(a) * r, z + Math.sin(a) * r);
  }
  return sum / 9;
}

/** targetY for a placement that needs a ground pad, or `undefined` if it doesn't. */
export function computePlacementTargetY(
  kind: DmItemKind,
  x: number,
  z: number,
  scale: number,
  heightFn: HeightFn,
): number | undefined {
  const entry = DM_CATALOG[kind];
  if (entry.padRadius <= 0) return undefined;
  return computePadTargetY(heightFn, x, z, entry.padRadius * scale);
}

/* ───────────────────────────── Placement validation ───────────────────────────── */

export type PlacementStatus = 'valid' | 'overlap' | 'water';

export interface ValidatePlacementArgs {
  kind: DmItemKind;
  x: number;
  z: number;
  scale: number;
  placements: readonly DmWorldPlacement[];
  /** Should be the *flattened* height function. */
  heightFn: HeightFn;
  waterLevel: number;
  /** Ignore this placement (when moving it). */
  ignoreId?: string;
}

export function validatePlacement(args: ValidatePlacementArgs): PlacementStatus {
  const { kind, x, z, scale, placements, heightFn, waterLevel, ignoreId } = args;
  const entry = DM_CATALOG[kind];
  const r = entry.footprint * scale;

  const waterMargin = 0.05;
  if (heightFn(x, z) < waterLevel + waterMargin) return 'water';
  if (entry.category === 'structure') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      if (heightFn(x + Math.cos(a) * r, z + Math.sin(a) * r) < waterLevel + waterMargin) return 'water';
    }
  }

  for (const p of placements) {
    if (p.id === ignoreId) continue;
    const other = DM_CATALOG[p.kind].footprint * p.scale;
    if (Math.hypot(p.x - x, p.z - z) < r + other) return 'overlap';
  }
  return 'valid';
}

/**
 * Spiral search for flat, dry, unobstructed ground suitable for a settlement.
 * Returns the best candidate found (falls back to the requested centre).
 */
export function findBuildableSpot(
  heightFn: HeightFn,
  waterLevel: number,
  centerX: number,
  centerZ: number,
  clearRadius: number,
  obstacles: readonly DmWorldPlacement[],
  maxSearchRadius = 240,
): { x: number; z: number } {
  const isOk = (x: number, z: number): boolean => {
    const h0 = heightFn(x, z);
    if (h0 < waterLevel + 0.6) return false;
    let minH = h0;
    let maxH = h0;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const h = heightFn(x + Math.cos(a) * clearRadius, z + Math.sin(a) * clearRadius);
      if (h < waterLevel + 0.4) return false;
      minH = Math.min(minH, h);
      maxH = Math.max(maxH, h);
    }
    if (maxH - minH > clearRadius * 0.55) return false;
    for (const p of obstacles) {
      if (Math.hypot(p.x - x, p.z - z) < clearRadius + DM_CATALOG[p.kind].footprint * p.scale) return false;
    }
    return true;
  };

  if (isOk(centerX, centerZ)) return { x: centerX, z: centerZ };
  for (let ring = 8; ring <= maxSearchRadius; ring += 8) {
    const samples = Math.max(8, Math.round((TAU * ring) / 12));
    for (let i = 0; i < samples; i++) {
      const a = (i / samples) * TAU;
      const x = centerX + Math.cos(a) * ring;
      const z = centerZ + Math.sin(a) * ring;
      if (isOk(x, z)) return { x, z };
    }
  }
  return { x: centerX, z: centerZ };
}

/* ───────────────────────────── Heightfield ray-march ───────────────────────────── */

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

/** Ray-marches a heightfield. Returns the first hit point, or `null`. Works for infinite terrain. */
export function marchHeightfield(
  origin: Vec3Like,
  dir: Vec3Like,
  heightFn: HeightFn,
  maxDist = 700,
): Vec3Like | null {
  const len = Math.hypot(dir.x, dir.y, dir.z) || 1;
  const dx = dir.x / len;
  const dy = dir.y / len;
  const dz = dir.z / len;
  const at = (t: number): Vec3Like => ({ x: origin.x + dx * t, y: origin.y + dy * t, z: origin.z + dz * t });
  const delta = (t: number): number => {
    const p = at(t);
    return p.y - heightFn(p.x, p.z);
  };

  let prevT = 0;
  if (delta(0) < 0) return null;
  let t = 0;
  while (t < maxDist) {
    t += Math.max(0.6, t * 0.012);
    if (delta(t) <= 0) {
      let lo = prevT;
      let hi = t;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        if (delta(mid) > 0) lo = mid;
        else hi = mid;
      }
      const hit = at((lo + hi) / 2);
      return { x: hit.x, y: heightFn(hit.x, hit.z), z: hit.z };
    }
    prevT = t;
  }
  return null;
}

/* ───────────────────────────── Stamps (village / boss lair) ───────────────────────────── */

export interface PlacementStamp {
  placements: DmWorldPlacement[];
  pad: FlattenPad;
  settlement: SettlementSpec;
}

export type VillagePresetId = 'hamlet' | 'village' | 'town';

export interface VillagePreset {
  cottageCount: 3 | 4 | 5;
  plazaRadius: number;
  tavernKind: 'tavern' | 'inn';
}

export const VILLAGE_PRESETS: Readonly<Record<VillagePresetId, VillagePreset>> = {
  hamlet: { cottageCount: 3, plazaRadius: 7, tavernKind: 'inn' },
  village: { cottageCount: 4, plazaRadius: 8, tavernKind: 'tavern' },
  town: { cottageCount: 5, plazaRadius: 9, tavernKind: 'tavern' },
};

const NAME_HEAD = ['Mist', 'Elder', 'Raven', 'Amber', 'Thorn', 'Silver', 'Gloom', 'Willow', 'Stone', 'Fern', 'Ash', 'Hollow'];
const NAME_TAIL = ['brook', 'hearth', 'ford', 'hollow', 'wick', 'haven', 'moor', 'stead', 'glen', 'reach', 'fall', 'watch'];

function generateSettlementName(rng: () => number): string {
  return `${NAME_HEAD[Math.floor(rng() * NAME_HEAD.length)]}${NAME_TAIL[Math.floor(rng() * NAME_TAIL.length)]}`;
}

interface Circle {
  x: number;
  z: number;
  r: number;
  pinned: boolean;
}

/**
 * Iterative circle relaxation: pushes overlapping circles apart (pinned ones never move) and keeps
 * everything outside `keepOutRadius` around (cx, cz). Guarantees a gap of `gap` between all circles
 * unless the budget of iterations runs out (practically never for our radii).
 */
function relaxCircles(circles: Circle[], cx: number, cz: number, keepOutRadius: number, gap: number, rng: () => number): void {
  for (let iter = 0; iter < 120; iter++) {
    let moved = false;
    for (let i = 0; i < circles.length; i++) {
      for (let j = i + 1; j < circles.length; j++) {
        const a = circles[i];
        const b = circles[j];
        if (a.pinned && b.pinned) continue;
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        let d = Math.hypot(dx, dz);
        const need = a.r + b.r + gap;
        if (d >= need) continue;
        if (d < 1e-4) {
          const ang = rng() * TAU;
          dx = Math.cos(ang);
          dz = Math.sin(ang);
          d = 1;
        }
        const push = need - d + 0.01;
        const nx = dx / d;
        const nz = dz / d;
        if (a.pinned) {
          b.x += nx * push;
          b.z += nz * push;
        } else if (b.pinned) {
          a.x -= nx * push;
          a.z -= nz * push;
        } else {
          a.x -= nx * push * 0.5;
          a.z -= nz * push * 0.5;
          b.x += nx * push * 0.5;
          b.z += nz * push * 0.5;
        }
        moved = true;
      }
      const c = circles[i];
      if (!c.pinned) {
        const dx = c.x - cx;
        const dz = c.z - cz;
        const d = Math.hypot(dx, dz) || 1;
        const min = keepOutRadius + c.r;
        if (d < min) {
          c.x = cx + (dx / d) * min;
          c.z = cz + (dz / d) * min;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
}

/** Smallest edge-to-edge gap between any two circles (negative ⇒ overlap). Exported for unit tests. */
export function minCircleGap(circles: readonly { x: number; z: number; r: number }[]): number {
  let g = Infinity;
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      g = Math.min(g, Math.hypot(circles[i].x - circles[j].x, circles[i].z - circles[j].z) - circles[i].r - circles[j].r);
    }
  }
  return g;
}

/** Smallest edge-to-edge gap between any two placements' footprints. */
export function minPlacementGap(placements: readonly DmWorldPlacement[]): number {
  return minCircleGap(placements.map((p) => ({ x: p.x, z: p.z, r: DM_CATALOG[p.kind].footprint * p.scale })));
}

/** Fisher–Yates with a provided rng. */
function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Generates an organic medieval hamlet:
 *  - 1 Tavern/Inn at the edge of a central square, facing it
 *  - 3–5 cottages + 1 forge in a ring around the square, all facing the centre
 *  - 1 market stand + 1 supply cart inside the square
 *  - Barkeep + Blacksmith standing at their doors
 *  - 1 unified FlattenPad covering the whole settlement
 * Circle packing guarantees no two footprints overlap.
 *
 * `baseHeightFn` should be the *currently visible* ground (i.e. already flattened by existing pads)
 * so that the new pad merges with what the DM sees.
 * Ids inside the stamp are local; the reducer re-ids them when the stamp is applied.
 */
export function generateVillageStamp(
  seed: string,
  centerX: number,
  centerZ: number,
  baseHeightFn: HeightFn,
  preset: VillagePresetId | VillagePreset = 'village',
): PlacementStamp {
  const spec: VillagePreset = typeof preset === 'string' ? VILLAGE_PRESETS[preset] : preset;
  const rng = createRng(`${seed}|village|${Math.round(centerX)}|${Math.round(centerZ)}`);
  const gap = 1.6;

  const ringKinds: DmItemKind[] = [
    spec.tavernKind,
    ...shuffle<DmItemKind>([...Array.from({ length: spec.cottageCount }, (): DmItemKind => 'cottage'), 'forge'], rng),
  ];
  const radii = ringKinds.map((k) => DM_CATALOG[k].footprint);
  const count = ringKinds.length;
  const maxR = Math.max(...radii);

  // Ring radius so adjacent chords fit: chord = 2·R·sin(π/n) ≥ ri + rj + gap.
  const chordFactor = 2 * Math.sin(Math.PI / count);
  let ringR = spec.plazaRadius + maxR + 1.5;
  for (let i = 0; i < count; i++) {
    const need = (radii[i] + radii[(i + 1) % count] + gap + 0.8) / chordFactor;
    ringR = Math.max(ringR, need);
  }

  const theta0 = rng() * TAU;
  const step = TAU / count;
  const circles: Circle[] = ringKinds.map((_, i) => {
    const angle = theta0 + i * step + (i === 0 ? 0 : (rng() - 0.5) * step * 0.3);
    const rad = ringR + (i === 0 ? 0 : (rng() - 0.5) * 2);
    return {
      x: centerX + Math.cos(angle) * rad,
      z: centerZ + Math.sin(angle) * rad,
      r: radii[i],
      pinned: i === 0,
    };
  });
  relaxCircles(circles, centerX, centerZ, spec.plazaRadius, gap, rng);

  const placements: DmWorldPlacement[] = [];
  let n = 0;
  const push = (kind: DmItemKind, x: number, z: number, rotY: number, encounter?: DmEncounterTag): void => {
    const p: DmWorldPlacement = { id: `s${n++}`, kind, x, z, rotY: normalizeAngle(rotY), scale: 1 };
    if (encounter) p.encounter = encounter;
    placements.push(p);
  };

  ringKinds.forEach((kind, i) => {
    const c = circles[i];
    push(kind, c.x, c.z, faceRotation(c.x, c.z, centerX, centerZ) + (i === 0 ? 0 : (rng() - 0.5) * 0.16));
  });

  // NPCs at the doors of the tavern and forge.
  const doorSpot = (c: Circle): { x: number; z: number } => {
    const dx = centerX - c.x;
    const dz = centerZ - c.z;
    const d = Math.hypot(dx, dz) || 1;
    const off = c.r + 1.1;
    return { x: c.x + (dx / d) * off, z: c.z + (dz / d) * off };
  };
  const forgeIdx = ringKinds.indexOf('forge');
  const allCircles: Circle[] = circles.map((c) => ({ ...c, pinned: true }));
  const barkeepSpot = doorSpot(circles[0]);
  const smithSpot = doorSpot(circles[forgeIdx]);
  push('barkeep', barkeepSpot.x, barkeepSpot.z, faceRotation(barkeepSpot.x, barkeepSpot.z, centerX, centerZ), {
    level: 1,
    title: 'Barkeep',
  });
  push('blacksmith', smithSpot.x, smithSpot.z, faceRotation(smithSpot.x, smithSpot.z, centerX, centerZ), {
    level: 1,
    title: 'Blacksmith',
  });
  allCircles.push(
    { x: barkeepSpot.x, z: barkeepSpot.z, r: DM_CATALOG.barkeep.footprint, pinned: true },
    { x: smithSpot.x, z: smithSpot.z, r: DM_CATALOG.blacksmith.footprint, pinned: true },
  );

  // Plaza props: rejection sampling off-centre so the square stays open, expanding outwards if needed.
  const propGap = 0.9;
  const placeProp = (kind: DmItemKind): void => {
    const r = DM_CATALOG[kind].footprint;
    for (let attempt = 0; attempt < 400; attempt++) {
      const grow = Math.floor(attempt / 80) * 2.5;
      const rad = spec.plazaRadius * (0.3 + rng() * 0.45) + grow;
      const a = rng() * TAU;
      const x = centerX + Math.cos(a) * rad;
      const z = centerZ + Math.sin(a) * rad;
      if (allCircles.every((c) => Math.hypot(c.x - x, c.z - z) >= c.r + r + propGap)) {
        allCircles.push({ x, z, r, pinned: true });
        push(kind, x, z, faceRotation(x, z, centerX, centerZ) + (rng() - 0.5) * 0.6);
        return;
      }
    }
    // Absolute fallback: park it just outside the ring.
    const a = rng() * TAU;
    const rad = ringR + maxR + r + 2;
    const x = centerX + Math.cos(a) * rad;
    const z = centerZ + Math.sin(a) * rad;
    allCircles.push({ x, z, r, pinned: true });
    push(kind, x, z, faceRotation(x, z, centerX, centerZ));
  };
  placeProp('market_stand');
  placeProp('supply_cart');

  const padRadius = ringR + maxR + 3;
  const pad: FlattenPad = {
    id: 'pad:stamp',
    x: centerX,
    z: centerZ,
    radius: padRadius,
    falloff: Math.max(12, padRadius * 0.6),
    targetY: computePadTargetY(baseHeightFn, centerX, centerZ, padRadius * 0.6),
  };
  const settlement: SettlementSpec = {
    id: 'stamp',
    kind: 'village',
    name: generateSettlementName(rng),
    x: centerX,
    z: centerZ,
    radius: padRadius,
  };
  return { placements, pad, settlement };
}

export type BossLairBoss = 'orc_warlord' | 'shadow_spider';

/**
 * A boss encounter zone: arena (stone for the orc, crystal sanctuary for the spider), the boss at its
 * heart, three guards on the approach, loot, and one unified flatten pad.
 */
export function generateBossLairStamp(
  seed: string,
  centerX: number,
  centerZ: number,
  baseHeightFn: HeightFn,
  boss: BossLairBoss = 'orc_warlord',
  lang: 'az' | 'en' = 'en',
): PlacementStamp {
  const rng = createRng(`${seed}|lair|${boss}|${Math.round(centerX)}|${Math.round(centerZ)}`);
  const arenaKind: DmItemKind = boss === 'orc_warlord' ? 'stone_arena' : 'crystal_sanctuary';
  const guardKind: DmItemKind = boss === 'orc_warlord' ? 'goblin' : 'skeleton';
  const arena = DM_CATALOG[arenaKind];
  const level = 8 + Math.floor(rng() * 10);
  const placements: DmWorldPlacement[] = [];
  let n = 0;
  const push = (kind: DmItemKind, x: number, z: number, rotY: number, encounter?: DmEncounterTag): void => {
    const p: DmWorldPlacement = { id: `s${n++}`, kind, x, z, rotY: normalizeAngle(rotY), scale: 1 };
    if (encounter) p.encounter = encounter;
    placements.push(p);
  };

  const entranceAngle = rng() * TAU;
  push(arenaKind, centerX, centerZ, entranceAngle + Math.PI / 2);
  const bossTitle =
    boss === 'orc_warlord'
      ? lang === 'az' ? 'Ork Sərkərdəsi' : 'Orc Warlord'
      : lang === 'az' ? 'Kölgə Hörümçəyi Ana' : 'Shadow Spider Matriarch';
  push(boss, centerX, centerZ, entranceAngle, { level, title: bossTitle });

  const guardTitle = lang === 'az' ? 'Yuva Qarovulçusu' : 'Lair Guard';
  const guardRadius = arena.footprint + 3.2;
  for (let i = 0; i < 3; i++) {
    const a = entranceAngle + (i - 1) * 0.7 + (rng() - 0.5) * 0.2;
    const x = centerX + Math.cos(a) * guardRadius;
    const z = centerZ + Math.sin(a) * guardRadius;
    push(guardKind, x, z, faceRotation(x, z, centerX, centerZ), { level: Math.max(1, level - 3), title: guardTitle });
  }

  // Loot sits opposite the entrance.
  const lootAngle = entranceAngle + Math.PI;
  const lootR = arena.footprint + 2.6;
  push('chest', centerX + Math.cos(lootAngle) * lootR, centerZ + Math.sin(lootAngle) * lootR, lootAngle + Math.PI / 2);
  if (boss === 'shadow_spider') {
    for (const off of [-0.55, 0.55]) {
      const a = lootAngle + off;
      push('crystals', centerX + Math.cos(a) * (lootR + 1.5), centerZ + Math.sin(a) * (lootR + 1.5), rng() * TAU);
    }
  } else {
    const a = lootAngle + 0.6;
    push('anvil', centerX + Math.cos(a) * (lootR + 0.5), centerZ + Math.sin(a) * (lootR + 0.5), a + Math.PI / 2);
  }

  const padRadius = arena.footprint + 8;
  const pad: FlattenPad = {
    id: 'pad:stamp',
    x: centerX,
    z: centerZ,
    radius: padRadius,
    falloff: Math.max(10, padRadius * 0.7),
    targetY: computePadTargetY(baseHeightFn, centerX, centerZ, padRadius * 0.6),
  };
  const settlement: SettlementSpec = {
    id: 'stamp',
    kind: 'boss_lair',
    name: generateSettlementName(rng),
    x: centerX,
    z: centerZ,
    radius: padRadius,
  };
  return { placements, pad, settlement };
}

/** Re-ids a stamp under a fresh group id so stamping twice never collides. */
export function remapStamp(stamp: PlacementStamp, groupId: string): PlacementStamp {
  return {
    placements: stamp.placements.map((p, i) => ({ ...p, id: `${groupId}_${i}`, groupId })),
    pad: { ...stamp.pad, id: `pad:${groupId}` },
    settlement: { ...stamp.settlement, id: groupId },
  };
}

/* ───────────────────────────── Parsing / serialization ───────────────────────────── */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function parsePad(v: unknown): FlattenPad | null {
  if (!isRecord(v)) return null;
  const { id, x, z, radius, falloff, targetY } = v;
  if (typeof id !== 'string' || !isNum(x) || !isNum(z) || !isNum(radius) || !isNum(falloff) || !isNum(targetY)) return null;
  return { id, x, z, radius: Math.max(0, radius), falloff: Math.max(0, falloff), targetY };
}

function parseEncounter(v: unknown): DmEncounterTag | undefined {
  if (!isRecord(v) || !isNum(v.level) || typeof v.title !== 'string') return undefined;
  return { level: clamp(Math.round(v.level), 1, 99), title: v.title.slice(0, 48) };
}

function parsePlacement(v: unknown): DmWorldPlacement | null {
  if (!isRecord(v)) return null;
  const { id, kind, x, z, rotY, scale, groupId } = v;
  if (typeof id !== 'string' || !isDmItemKind(kind) || !isNum(x) || !isNum(z)) return null;
  const p: DmWorldPlacement = {
    id,
    kind,
    x,
    z,
    rotY: isNum(rotY) ? rotY : 0,
    scale: isNum(scale) ? clamp(scale, MIN_SCALE, MAX_SCALE) : 1,
  };
  if (typeof groupId === 'string') p.groupId = groupId;
  const enc = parseEncounter(v.encounter);
  if (enc) p.encounter = enc;
  return p;
}

function parseSettlement(v: unknown): SettlementSpec | null {
  if (!isRecord(v)) return null;
  const { id, kind, name, x, z, radius } = v;
  if (typeof id !== 'string' || (kind !== 'village' && kind !== 'boss_lair') || typeof name !== 'string') return null;
  if (!isNum(x) || !isNum(z) || !isNum(radius)) return null;
  return { id, kind, name, x, z, radius };
}

function parseQuestMarker(v: unknown): QuestMarker | null {
  if (!isRecord(v)) return null;
  const { id, x, z, title, note } = v;
  if (typeof id !== 'string' || !isNum(x) || !isNum(z) || typeof title !== 'string') return null;
  return typeof note === 'string' ? { id, x, z, title, note } : { id, x, z, title };
}

function parseList<T>(v: unknown, fn: (item: unknown) => T | null): T[] {
  return Array.isArray(v) ? v.map(fn).filter((x): x is T => x !== null) : [];
}

/** Defensive parser: returns a sanitised blueprint or `null` if the input isn't a v2 blueprint. */
export function parseWorldBlueprint(input: unknown): WorldBlueprintV2 | null {
  if (!isRecord(input)) return null;
  if (input.version !== 2 || typeof input.seed !== 'string' || typeof input.archetype !== 'string') return null;
  return {
    version: 2,
    seed: input.seed,
    archetype: input.archetype,
    flattenPads: parseList(input.flattenPads, parsePad),
    placements: parseList(input.placements, parsePlacement),
    settlementCenters: parseList(input.settlementCenters, parseSettlement),
    questMarkers: parseList(input.questMarkers, parseQuestMarker),
  };
}

const r2 = (n: number): number => Math.round(n * 100) / 100;
const r3 = (n: number): number => Math.round(n * 1000) / 1000;

/** Compact JSON (no indentation, rounded numbers). */
export function serializeBlueprint(bp: WorldBlueprintV2): string {
  const out: WorldBlueprintV2 = {
    version: 2,
    seed: bp.seed,
    archetype: bp.archetype,
    flattenPads: bp.flattenPads.map((p) => ({ ...p, x: r2(p.x), z: r2(p.z), radius: r2(p.radius), falloff: r2(p.falloff), targetY: r2(p.targetY) })),
    placements: bp.placements.map((p) => ({ ...p, x: r2(p.x), z: r2(p.z), rotY: r3(p.rotY), scale: r2(p.scale) })),
    settlementCenters: bp.settlementCenters.map((s) => ({ ...s, x: r2(s.x), z: r2(s.z), radius: r2(s.radius) })),
    questMarkers: (bp.questMarkers ?? []).map((q) => ({ ...q, x: r2(q.x), z: r2(q.z) })),
  };
  return JSON.stringify(out);
}

/* ───────────────────────────── Reducer ───────────────────────────── */

export const HISTORY_LIMIT = 30;
export const MIN_SCALE = 0.4;
export const MAX_SCALE = 2.5;

export interface DmBuilderState {
  blueprint: WorldBlueprintV2;
  past: WorldBlueprintV2[];
  future: WorldBlueprintV2[];
  snap: SnapStep;
  rotationStepDeg: RotationStepDeg;
  nextId: number;
  lastError: string | null;
}

export type DmBuilderAction =
  | { type: 'PLACE_ITEM'; kind: DmItemKind; x: number; z: number; rotY?: number; scale?: number; encounter?: DmEncounterTag; targetY?: number }
  | { type: 'MOVE_ITEM'; id: string; x: number; z: number; targetY?: number }
  | { type: 'ROTATE_ITEM'; id: string; steps?: number; rotY?: number }
  | { type: 'SCALE_ITEM'; id: string; scale: number }
  | { type: 'SET_ENCOUNTER'; id: string; encounter: DmEncounterTag }
  | { type: 'DELETE_ITEM'; id: string }
  | { type: 'STAMP_VILLAGE'; stamp: PlacementStamp }
  | { type: 'STAMP_BOSS_LAIR'; stamp: PlacementStamp }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'CLEAR_ALL' }
  | { type: 'IMPORT_JSON'; json: string | WorldBlueprintV2 }
  | { type: 'SET_WORLD'; seed: string; archetype: string }
  | { type: 'SET_SNAP'; snap: SnapStep }
  | { type: 'SET_ROTATION_STEP'; deg: RotationStepDeg };

export function createInitialBuilderState(seed: string, archetype: string): DmBuilderState {
  return {
    blueprint: createEmptyBlueprint(seed, archetype),
    past: [],
    future: [],
    snap: 1,
    rotationStepDeg: 15,
    nextId: 1,
    lastError: null,
  };
}

/** Id that the next PLACE_ITEM / STAMP_* will receive (lets the UI select it right after dispatch). */
export function peekNextPlacementId(state: DmBuilderState): string {
  return `p${state.nextId}`;
}

export function peekNextGroupId(state: DmBuilderState): string {
  return `g${state.nextId}`;
}

const padIdFor = (ownerId: string): string => `pad:${ownerId}`;

function commit(state: DmBuilderState, next: WorldBlueprintV2, patch: Partial<DmBuilderState> = {}): DmBuilderState {
  return {
    ...state,
    ...patch,
    blueprint: next,
    past: [...state.past, state.blueprint].slice(-HISTORY_LIMIT),
    future: [],
    lastError: null,
  };
}

/** Drops auto-pads / settlements whose owning placement or group no longer exists. */
function pruneOrphans(bp: WorldBlueprintV2): WorldBlueprintV2 {
  const owners = new Set<string>();
  for (const p of bp.placements) {
    owners.add(p.id);
    if (p.groupId) owners.add(p.groupId);
  }
  return {
    ...bp,
    flattenPads: bp.flattenPads.filter((pad) => !pad.id.startsWith('pad:') || owners.has(pad.id.slice(4))),
    settlementCenters: bp.settlementCenters.filter((s) => !/^g\d+$/.test(s.id) || owners.has(s.id)),
  };
}

function maxIdNumber(bp: WorldBlueprintV2): number {
  let max = 0;
  const scan = (id: string): void => {
    const m = /^[pg](\d+)/.exec(id.startsWith('pad:') ? id.slice(4) : id);
    if (m) max = Math.max(max, Number(m[1]));
  };
  bp.placements.forEach((p) => {
    scan(p.id);
    if (p.groupId) scan(p.groupId);
  });
  bp.flattenPads.forEach((p) => scan(p.id));
  bp.settlementCenters.forEach((s) => scan(s.id));
  return max;
}

function updatePlacement(
  bp: WorldBlueprintV2,
  id: string,
  fn: (p: DmWorldPlacement) => DmWorldPlacement,
): WorldBlueprintV2 | null {
  const idx = bp.placements.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  const placements = bp.placements.slice();
  placements[idx] = fn(placements[idx]);
  return { ...bp, placements };
}

export function dmBuilderReducer(state: DmBuilderState, action: DmBuilderAction): DmBuilderState {
  const bp = state.blueprint;
  switch (action.type) {
    case 'PLACE_ITEM': {
      const entry = DM_CATALOG[action.kind];
      const id = peekNextPlacementId(state);
      const scale = clamp(action.scale ?? 1, MIN_SCALE, MAX_SCALE);
      const x = snapValue(action.x, state.snap);
      const z = snapValue(action.z, state.snap);
      const placement: DmWorldPlacement = { id, kind: action.kind, x, z, rotY: normalizeAngle(action.rotY ?? 0), scale };
      if (entry.category === 'npc' || entry.category === 'boss') {
        placement.encounter = action.encounter ?? { level: entry.defaultLevel, title: entry.label.en };
      }
      const pads = bp.flattenPads.slice();
      if (entry.padRadius > 0 && action.targetY !== undefined) {
        const radius = entry.padRadius * scale;
        pads.push({ id: padIdFor(id), x, z, radius, falloff: Math.max(6, radius * 0.9), targetY: action.targetY });
      }
      return commit(state, { ...bp, placements: [...bp.placements, placement], flattenPads: pads }, { nextId: state.nextId + 1 });
    }

    case 'MOVE_ITEM': {
      const x = snapValue(action.x, state.snap);
      const z = snapValue(action.z, state.snap);
      const next = updatePlacement(bp, action.id, (p) => ({ ...p, x, z }));
      if (!next) return state;
      const pid = padIdFor(action.id);
      const flattenPads = next.flattenPads.map((pad) =>
        pad.id === pid ? { ...pad, x, z, targetY: action.targetY ?? pad.targetY } : pad,
      );
      return commit(state, { ...next, flattenPads });
    }

    case 'ROTATE_ITEM': {
      const stepRad = degToRad(state.rotationStepDeg);
      const next = updatePlacement(bp, action.id, (p) => ({
        ...p,
        rotY: normalizeAngle(action.rotY !== undefined ? action.rotY : p.rotY + (action.steps ?? 1) * stepRad),
      }));
      return next ? commit(state, next) : state;
    }

    case 'SCALE_ITEM': {
      const scale = clamp(action.scale, MIN_SCALE, MAX_SCALE);
      const next = updatePlacement(bp, action.id, (p) => ({ ...p, scale }));
      if (!next) return state;
      const pid = padIdFor(action.id);
      const target = bp.placements.find((p) => p.id === action.id);
      const base = target ? DM_CATALOG[target.kind].padRadius : 0;
      const flattenPads = next.flattenPads.map((pad) =>
        pad.id === pid && base > 0 ? { ...pad, radius: base * scale, falloff: Math.max(6, base * scale * 0.9) } : pad,
      );
      return commit(state, { ...next, flattenPads });
    }

    case 'SET_ENCOUNTER': {
      const level = clamp(Math.round(action.encounter.level), 1, 99);
      const title = action.encounter.title.slice(0, 48);
      const next = updatePlacement(bp, action.id, (p) => ({ ...p, encounter: { level, title } }));
      return next ? commit(state, next) : state;
    }

    case 'DELETE_ITEM': {
      if (!bp.placements.some((p) => p.id === action.id)) return state;
      const placements = bp.placements.filter((p) => p.id !== action.id);
      return commit(state, pruneOrphans({ ...bp, placements }));
    }

    case 'STAMP_VILLAGE':
    case 'STAMP_BOSS_LAIR': {
      const groupId = peekNextGroupId(state);
      const stamp = remapStamp(action.stamp, groupId);
      return commit(
        state,
        {
          ...bp,
          placements: [...bp.placements, ...stamp.placements],
          flattenPads: [...bp.flattenPads, stamp.pad],
          settlementCenters: [...bp.settlementCenters, stamp.settlement],
        },
        { nextId: state.nextId + 1 },
      );
    }

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const prev = state.past[state.past.length - 1];
      return {
        ...state,
        blueprint: prev,
        past: state.past.slice(0, -1),
        future: [bp, ...state.future].slice(0, HISTORY_LIMIT),
        lastError: null,
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        ...state,
        blueprint: next,
        past: [...state.past, bp].slice(-HISTORY_LIMIT),
        future: rest,
        lastError: null,
      };
    }

    case 'CLEAR_ALL': {
      if (bp.placements.length === 0 && bp.flattenPads.length === 0 && bp.settlementCenters.length === 0) return state;
      return commit(state, createEmptyBlueprint(bp.seed, bp.archetype));
    }

    case 'IMPORT_JSON': {
      let parsed: WorldBlueprintV2 | null;
      if (typeof action.json === 'string') {
        try {
          parsed = parseWorldBlueprint(JSON.parse(action.json) as unknown);
        } catch {
          parsed = null;
        }
      } else {
        parsed = parseWorldBlueprint(action.json);
      }
      if (!parsed) return { ...state, lastError: 'invalid-blueprint' };
      return commit(state, parsed, { nextId: Math.max(state.nextId, maxIdNumber(parsed) + 1) });
    }

    case 'SET_WORLD': {
      if (bp.seed === action.seed && bp.archetype === action.archetype) return state;
      // Terrain changes → pads/placements would be stale, so start a fresh (undoable) world.
      return commit(state, createEmptyBlueprint(action.seed, action.archetype));
    }

    case 'SET_SNAP':
      return { ...state, snap: action.snap };

    case 'SET_ROTATION_STEP':
      return { ...state, rotationStepDeg: action.deg };

    default:
      return state;
  }
}
