/**
 * DM Click-to-Place Sandbox.
 *
 * - `raycastHeightfield()` intersects a camera ray with the *analytic* terrain (sampler.sampleHeight),
 *   so it works anywhere in the infinite world, independent of which chunk meshes are loaded.
 * - `buildDmPropObject()` re-uses the cached GLTF geometry/materials from chunkPopulator (no re-download).
 */
import * as THREE from 'three';
import type { HybridWorldStylePreset } from '../data/cc0KitCatalog';
import { ASSET_URLS, MODEL_HEIGHT_M, loadPropAsset, type AssetUrl } from './chunkPopulator';
import type { InfiniteWorldSampler } from './worldSampler';

export type DmBrushId = 'house' | 'forge' | 'horse' | 'carriage' | 'campfire' | 'crystal';

export interface DmBrushDef {
  id: DmBrushId;
  emoji: string;
  labelEn: string;
  labelAz: string;
}

export const DM_BRUSHES: readonly DmBrushDef[] = [
  { id: 'house', emoji: '🏠', labelEn: 'House', labelAz: 'Ev' },
  { id: 'forge', emoji: '🔨', labelEn: 'Forge', labelAz: 'Dəmirxana' },
  { id: 'horse', emoji: '🐴', labelEn: 'Horse', labelAz: 'At' },
  { id: 'carriage', emoji: '🎃', labelEn: 'Carriage', labelAz: 'Karet' },
  { id: 'campfire', emoji: '🔥', labelEn: 'Campfire', labelAz: 'Tonqal' },
  { id: 'crystal', emoji: '💎', labelEn: 'Crystal', labelAz: 'Kristal' },
];

/** A prop the DM dropped by hand. Plain JSON-serialisable (goes straight into world-blueprint.json). */
export interface DmPlacedProp {
  id: string;
  brush: DmBrushId;
  url: AssetUrl;
  x: number;
  y: number;
  z: number;
  rotY: number;
  height: number;
}

const A = ASSET_URLS;
const HORSES: readonly AssetUrl[] = [A.horseBrown, A.horseBay, A.horseAppaloosa, A.horseMidnight, A.horseIronclad];

const BRUSH_MODELS: Readonly<Record<DmBrushId, Readonly<Record<HybridWorldStylePreset, readonly AssetUrl[]>>>> = {
  house: {
    'stylized-pbr': [A.cottage, A.inn],
    'stylized-lowpoly': [A.kkHomeA, A.kkHomeB],
    'hybrid-blend': [A.cottage, A.kkHomeB, A.inn],
  },
  forge: {
    'stylized-pbr': [A.forge],
    'stylized-lowpoly': [A.kkBlacksmith],
    'hybrid-blend': [A.forge],
  },
  horse: { 'stylized-pbr': HORSES, 'stylized-lowpoly': HORSES, 'hybrid-blend': HORSES },
  carriage: { 'stylized-pbr': [A.carriage], 'stylized-lowpoly': [A.carriage], 'hybrid-blend': [A.carriage] },
  campfire: { 'stylized-pbr': [A.campfire], 'stylized-lowpoly': [A.campfire], 'hybrid-blend': [A.campfire] },
  crystal: { 'stylized-pbr': [A.crystals], 'stylized-lowpoly': [A.crystals], 'hybrid-blend': [A.crystals] },
};

export function resolveBrushUrl(brush: DmBrushId, style: HybridWorldStylePreset, serial: number): AssetUrl {
  const list = BRUSH_MODELS[brush][style];
  return list[Math.abs(serial) % list.length] as AssetUrl;
}

export function createDmPlacedProp(
  brush: DmBrushId,
  style: HybridWorldStylePreset,
  hit: { x: number; y: number; z: number },
  serial: number,
  rotY: number,
): DmPlacedProp {
  const url = resolveBrushUrl(brush, style, serial);
  return {
    id: `dm-${serial}-${Math.round(hit.x)}-${Math.round(hit.z)}`,
    brush,
    url,
    x: hit.x,
    y: hit.y,
    z: hit.z,
    rotY,
    height: MODEL_HEIGHT_M[url],
  };
}

/**
 * March a ray against the analytic heightfield. Returns the ground hit or null.
 * 2 m steps (fine enough for 0.4-frequency noise terrain) + 14 bisection refinements.
 */
export function raycastHeightfield(
  sampler: InfiniteWorldSampler,
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  maxDistance = 1200,
): THREE.Vector3 | null {
  const dir = direction.clone().normalize();
  const at = (t: number, out: THREE.Vector3): THREE.Vector3 => out.copy(dir).multiplyScalar(t).add(origin);
  const p = new THREE.Vector3();
  const above = (t: number): boolean => {
    at(t, p);
    return p.y > sampler.sampleHeight(p.x, p.z);
  };

  if (!above(0)) return null; // camera below ground
  const step = 2;
  let prev = 0;
  for (let t = step; t <= maxDistance; t += step) {
    if (above(t)) {
      prev = t;
      continue;
    }
    let lo = prev;
    let hi = t;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if (above(mid)) lo = mid;
      else hi = mid;
    }
    const hit = at((lo + hi) / 2, new THREE.Vector3());
    hit.y = sampler.sampleHeight(hit.x, hit.z);
    return hit;
  }
  return null;
}

/** Builds a (non-instanced) Object3D for one DM prop, sharing cached geometry & materials. */
export async function buildDmPropObject(prop: DmPlacedProp): Promise<THREE.Group> {
  const asset = await loadPropAsset(prop.url);
  const group = new THREE.Group();
  group.name = prop.id;
  group.userData.dmId = prop.id;
  for (const part of asset.parts) {
    const mesh = new THREE.Mesh(part.geometry, part.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.position.set(prop.x, prop.y, prop.z);
  group.rotation.y = prop.rotY;
  group.scale.setScalar(prop.height);
  return group;
}
