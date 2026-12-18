import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createDracoGltfLoader } from '../scene/dracoGltfLoader';
import { DM_CATALOG, type DmCatalogEntry, type DmItemKind } from './dmWorldBuilderEngine';

/**
 * GLB template cache for the DM World Builder.
 *
 *  - Every model is loaded ONCE through `createDracoGltfLoader()`.
 *  - It is normalised: centred on XZ, minY = 0 (sits flush on the ground), scaled to its catalog height.
 *  - Placements get cheap SkeletonUtils clones that SHARE geometry / materials / textures.
 *  - `disposeDmModelCache()` frees all GPU resources owned by the templates.
 *  - If a .glb is missing or fails to parse, a clearly-marked proxy mesh is used so the DM can keep working.
 */
export interface DmModelAsset {
  /** Normalised template. Never add this to a scene directly — clone it. */
  template: THREE.Group;
  animations: THREE.AnimationClip[];
  isFallback: boolean;
}

const pending = new Map<DmItemKind, Promise<DmModelAsset>>();
const resolved = new Map<DmItemKind, DmModelAsset>();
let generation = 0;
let loader: GLTFLoader | null = null;

const FALLBACK_COLORS: Record<DmCatalogEntry['category'], number> = {
  structure: 0x9a8268,
  prop: 0x8f6f4a,
  npc: 0x5b8fa8,
  boss: 0xa84a4a,
};

function disposeMaterial(material: THREE.Material): void {
  for (const value of Object.values(material)) {
    if (value instanceof THREE.Texture) value.dispose();
  }
  material.dispose();
}

function disposeAsset(asset: DmModelAsset): void {
  asset.template.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const mats: THREE.Material[] = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach(disposeMaterial);
    }
  });
}

function prepareMeshes(root: THREE.Object3D): void {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      // Skinned bounds are computed in bind pose and routinely clip animated rigs.
      if (child instanceof THREE.SkinnedMesh) child.frustumCulled = false;
    }
  });
}

function buildFallback(entry: DmCatalogEntry): THREE.Group {
  const group = new THREE.Group();
  const color = FALLBACK_COLORS[entry.category];
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05 });
  const h = entry.heightM;
  const r = entry.footprint;

  if (entry.category === 'structure') {
    const bodyH = h * 0.62;
    const body = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, bodyH, r * 1.5), mat);
    body.position.y = bodyH / 2;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, h - bodyH, 4), new THREE.MeshStandardMaterial({ color: 0x7a3b2e, roughness: 0.9 }));
    roof.position.y = bodyH + (h - bodyH) / 2;
    roof.rotation.y = Math.PI / 4;
    group.add(body, roof);
  } else if (entry.category === 'prop') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(r * 1.4, h, r * 1.4), mat);
    body.position.y = h / 2;
    group.add(body);
  } else {
    const bodyH = h * 0.72;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.7, bodyH, 10), mat);
    body.position.y = bodyH / 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(Math.min(r * 0.55, h * 0.14), 12, 10), mat);
    head.position.y = bodyH + h * 0.12;
    group.add(body, head);
  }
  prepareMeshes(group);
  return group;
}

async function buildAsset(kind: DmItemKind): Promise<DmModelAsset> {
  const entry = DM_CATALOG[kind];
  try {
    if (!loader) loader = createDracoGltfLoader();
    const gltf = await loader.loadAsync(entry.url);
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = size.y > 1e-4 ? entry.heightM / size.y : 1;

    root.position.set(-center.x, -box.min.y, -center.z);
    const scaler = new THREE.Group();
    scaler.add(root);
    scaler.scale.setScalar(scale);
    const template = new THREE.Group();
    template.add(scaler);
    prepareMeshes(template);
    return { template, animations: gltf.animations, isFallback: false };
  } catch (error) {
    console.warn(`[DM Builder] "${entry.url}" unavailable — using proxy mesh.`, error);
    return { template: buildFallback(entry), animations: [], isFallback: true };
  }
}

/** Loads (or returns the cached promise for) a normalised model template. */
export function loadDmModel(kind: DmItemKind): Promise<DmModelAsset> {
  const hit = pending.get(kind);
  if (hit) return hit;
  const gen = generation;
  const promise = buildAsset(kind).then((asset) => {
    if (gen !== generation) disposeAsset(asset);
    else resolved.set(kind, asset);
    return asset;
  });
  pending.set(kind, promise);
  return promise;
}

/** Creates an instance that shares GPU resources with the template. */
export function cloneDmModel(asset: DmModelAsset): THREE.Object3D {
  return cloneSkinned(asset.template);
}

/** Releases per-instance resources of a clone (skeleton bone textures). Geometry/materials are shared. */
export function disposeDmClone(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (child instanceof THREE.SkinnedMesh) child.skeleton.dispose();
  });
}

/** Frees every cached template (call when the Mode 3 view unmounts). */
export function disposeDmModelCache(): void {
  generation++;
  resolved.forEach(disposeAsset);
  resolved.clear();
  pending.clear();
}
