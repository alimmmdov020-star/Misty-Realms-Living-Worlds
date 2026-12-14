import * as THREE from 'three';

export interface ModularTextureDef {
  id: string;
  category: 'wood' | 'stone' | 'plaster' | 'roof' | 'special' | 'custom';
  label: { en: string; az: string };
  url?: string; // Relative './textures/modular/...' or user dataURL
  fallbackColor: string;
  roughness: number;
  metalness: number;
  defaultTileMeters?: number;
}

export interface BuildingThemePreset {
  id: string;
  label: { en: string; az: string };
  faces: {
    inner: string;
    outer: string;
    top: string;
    bottom: string;
    trim: string;
    roofOuter: string;
    roofInner: string;
  };
  innerTint?: string;
  outerTint?: string;
}

export const MODULAR_TEXTURES: readonly ModularTextureDef[] = [
  {
    id: 'whitebox',
    category: 'special',
    label: { en: 'Whitebox Clay', az: 'Rəngsiz Gil (Whitebox)' },
    fallbackColor: '#d9d4cb',
    roughness: 0.92,
    metalness: 0,
  },
  {
    id: 'wood_oak_warm_planks',
    category: 'wood',
    label: { en: 'Warm Oak Planks', az: 'İsti Palıd Taxta' },
    url: './textures/modular/wood_oak_warm_planks.jpg',
    fallbackColor: '#a6713f',
    roughness: 0.82,
    metalness: 0,
    defaultTileMeters: 2.0,
  },
  {
    id: 'wood_ceiling_beams',
    category: 'wood',
    label: { en: 'Dark Ceiling Beams', az: 'Tünd Tavan Tirləri' },
    url: './textures/modular/wood_ceiling_beams.jpg',
    fallbackColor: '#5c3c24',
    roughness: 0.88,
    metalness: 0,
    defaultTileMeters: 2.0,
  },
  {
    id: 'wood_pine_cabin_logs',
    category: 'wood',
    label: { en: 'Nordic Frosted Pine', az: 'Şimal Şam Taxtası' },
    url: './textures/modular/wood_pine_cabin_logs.jpg',
    fallbackColor: '#9c9282',
    roughness: 0.85,
    metalness: 0,
    defaultTileMeters: 2.0,
  },
  {
    id: 'plaster_cream_warm',
    category: 'plaster',
    label: { en: 'Warm Tavern Plaster', az: 'İsti Krem Suvaq' },
    url: './textures/modular/plaster_cream_warm.jpg',
    fallbackColor: '#d6c3a1',
    roughness: 0.95,
    metalness: 0,
    defaultTileMeters: 2.4,
  },
  {
    id: 'stone_cobble_medieval',
    category: 'stone',
    label: { en: 'Medieval Cobblestone', az: 'Çay Daşı Hörgü' },
    url: './textures/modular/stone_cobble_medieval.jpg',
    fallbackColor: '#7f776c',
    roughness: 0.93,
    metalness: 0,
    defaultTileMeters: 2.0,
  },
  {
    id: 'brick_warm_tavern',
    category: 'stone',
    label: { en: 'Tavern Aged Brick', az: 'Köhnə Taverna Kərpici' },
    url: './textures/modular/brick_warm_tavern.jpg',
    fallbackColor: '#94533c',
    roughness: 0.91,
    metalness: 0,
    defaultTileMeters: 2.0,
  },
  {
    id: 'stone_ashlar_castle',
    category: 'stone',
    label: { en: 'Dark Castle Granite', az: 'Tünd Qala Qraniti' },
    url: './textures/modular/stone_ashlar_castle.jpg',
    fallbackColor: '#565c63',
    roughness: 0.89,
    metalness: 0.04,
    defaultTileMeters: 2.0,
  },
  {
    id: 'roof_slate_blue_dark',
    category: 'roof',
    label: { en: 'Slate & Wood Shingles', az: 'Şifer & Taxta Kirəmit' },
    url: './textures/modular/roof_slate_blue_dark.jpg',
    fallbackColor: '#4c5157',
    roughness: 0.86,
    metalness: 0.05,
    defaultTileMeters: 2.0,
  },
  {
    id: 'iron_forged_dark',
    category: 'special',
    label: { en: 'Forged Dark Iron', az: 'Döyülmüş Qara Dəmir' },
    fallbackColor: '#3f3d3b',
    roughness: 0.48,
    metalness: 0.72,
  },
  {
    id: 'glass_leaded_amber',
    category: 'special',
    label: { en: 'Amber Leaded Glass', az: 'Kəhrəba Pəncərə Şüşəsi' },
    fallbackColor: '#f3b75c',
    roughness: 0.22,
    metalness: 0.08,
  },
];

export const BUILDING_THEME_PRESETS: readonly BuildingThemePreset[] = [
  {
    id: 'stylized_warm_tavern',
    label: { en: 'Stylized Warm Tavern', az: 'Stilize İsti Taverna' },
    faces: {
      inner: 'plaster_cream_warm',
      outer: 'stone_cobble_medieval',
      top: 'wood_oak_warm_planks',
      bottom: 'wood_ceiling_beams',
      trim: 'wood_ceiling_beams',
      roofOuter: 'roof_slate_blue_dark',
      roofInner: 'wood_ceiling_beams',
    },
  },
  {
    id: 'dark_stone_tavern',
    label: { en: 'Stone Keep & Heavy Oak', az: 'Daş Qala & Ağır Palıd' },
    faces: {
      inner: 'stone_cobble_medieval',
      outer: 'stone_ashlar_castle',
      top: 'stone_ashlar_castle',
      bottom: 'wood_ceiling_beams',
      trim: 'wood_ceiling_beams',
      roofOuter: 'roof_slate_blue_dark',
      roofInner: 'wood_ceiling_beams',
    },
  },
  {
    id: 'nordic_snow_cabin',
    label: { en: 'Nordic Snow Cabin', az: 'Qarlı Şimal Koması' },
    faces: {
      inner: 'wood_pine_cabin_logs',
      outer: 'wood_pine_cabin_logs',
      top: 'wood_oak_warm_planks',
      bottom: 'wood_pine_cabin_logs',
      trim: 'wood_ceiling_beams',
      roofOuter: 'roof_slate_blue_dark',
      roofInner: 'wood_pine_cabin_logs',
    },
    outerTint: '#e8eff7',
  },
  {
    id: 'arcane_noble_manor',
    label: { en: 'Brick & Noble Manor', az: 'Kərpic & Zadəgan Evi' },
    faces: {
      inner: 'plaster_cream_warm',
      outer: 'brick_warm_tavern',
      top: 'wood_oak_warm_planks',
      bottom: 'wood_ceiling_beams',
      trim: 'wood_ceiling_beams',
      roofOuter: 'roof_slate_blue_dark',
      roofInner: 'wood_ceiling_beams',
    },
    innerTint: '#f2ded2',
  },
  {
    id: 'ruined_dungeon_keep',
    label: { en: 'Ruined Dungeon Keep', az: 'Qaranlıq Zindan Qalası' },
    faces: {
      inner: 'stone_ashlar_castle',
      outer: 'stone_cobble_medieval',
      top: 'stone_ashlar_castle',
      bottom: 'stone_ashlar_castle',
      trim: 'iron_forged_dark',
      roofOuter: 'stone_ashlar_castle',
      roofInner: 'stone_ashlar_castle',
    },
    innerTint: '#b8c0c8',
    outerTint: '#9da5ad',
  },
  {
    id: 'whitebox',
    label: { en: 'Whitebox (Build First)', az: 'Rəngsiz Tik (Whitebox)' },
    faces: {
      inner: 'whitebox',
      outer: 'whitebox',
      top: 'whitebox',
      bottom: 'whitebox',
      trim: 'whitebox',
      roofOuter: 'whitebox',
      roofInner: 'whitebox',
    },
  },
];

// Global caches — 1 GPU texture / material shared across hundreds of modular blocks
const textureCache = new Map<string, THREE.Texture>();
const materialCache = new Map<string, THREE.MeshStandardMaterial>();
const customTextureRegistry = new Map<string, ModularTextureDef>();
let sharedLoader: THREE.TextureLoader | null = null;

function getTextureLoader(): THREE.TextureLoader {
  if (!sharedLoader) {
    sharedLoader = new THREE.TextureLoader();
  }
  return sharedLoader;
}

export function getAllModularTextures(): ModularTextureDef[] {
  return [...MODULAR_TEXTURES, ...Array.from(customTextureRegistry.values())];
}

export function getModularTextureDef(id: string): ModularTextureDef | undefined {
  return (
    customTextureRegistry.get(id) ?? MODULAR_TEXTURES.find((item) => item.id === id)
  );
}

export function registerCustomModularTexture(
  id: string,
  label: string,
  dataUrl: string
): ModularTextureDef {
  const def: ModularTextureDef = {
    id,
    category: 'custom',
    label: { en: label, az: label },
    url: dataUrl,
    fallbackColor: '#d9d4cb',
    roughness: 0.88,
    metalness: 0,
    defaultTileMeters: 2.0,
  };
  customTextureRegistry.set(id, def);
  // Invalidate any stale cache for this id
  for (const [key, tex] of textureCache.entries()) {
    if (key.startsWith(`${id}|`)) {
      tex.dispose();
      textureCache.delete(key);
    }
  }
  for (const [key, mat] of materialCache.entries()) {
    if (key.startsWith(`${id}|`)) {
      mat.dispose();
      materialCache.delete(key);
    }
  }
  return def;
}

export function getOrLoadModularTexture(
  textureId: string,
  repeatX = 1,
  repeatY = 1,
  onLoaded?: () => void
): THREE.Texture | null {
  const def = getModularTextureDef(textureId);
  const url = def?.url ?? (textureId.startsWith('data:image/') || textureId.startsWith('blob:') ? textureId : undefined);
  if (!url) return null;

  const rx = Number(repeatX.toFixed(2));
  const ry = Number(repeatY.toFixed(2));
  const key = `${textureId}|${rx}|${ry}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const tex = getTextureLoader().load(url, () => {
    tex.needsUpdate = true;
    onLoaded?.();
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

export function getModularMaterial(
  textureId: string,
  opts: {
    repeatX?: number;
    repeatY?: number;
    tint?: string;
    transparent?: boolean;
    opacity?: number;
    onTextureReady?: () => void;
  } = {}
): THREE.MeshStandardMaterial {
  const rx = Number((opts.repeatX ?? 1).toFixed(2));
  const ry = Number((opts.repeatY ?? 1).toFixed(2));
  const tint = (opts.tint ?? '').toLowerCase();
  const opacity = opts.opacity ?? (textureId === 'glass_leaded_amber' ? 0.62 : 1);
  const transparent = opts.transparent ?? opacity < 1;

  const key = `${textureId}|${rx}|${ry}|${tint}|${opacity}`;
  const cached = materialCache.get(key);
  if (cached) return cached;

  const def = getModularTextureDef(textureId);
  const map = getOrLoadModularTexture(textureId, rx, ry, opts.onTextureReady);

  const color = map
    ? tint || '#ffffff'
    : tint || def?.fallbackColor || '#d9d4cb';

  const mat = new THREE.MeshStandardMaterial({
    map: map ?? undefined,
    color,
    roughness: def?.roughness ?? 0.88,
    metalness: def?.metalness ?? 0,
    side: THREE.FrontSide,
    transparent,
    opacity,
  });

  if (textureId === 'glass_leaded_amber') {
    mat.emissive = new THREE.Color('#c77b24');
    mat.emissiveIntensity = 0.25;
  }

  materialCache.set(key, mat);
  return mat;
}

/**
 * Generates clean world-aligned Box/Planar UVs on any BufferGeometry (including raw Meshy .glb meshes
 * that have irregular packed UV islands) so seamless 512x512 textures tile cleanly without distortion.
 */
export function computeBoxUV(geometry: THREE.BufferGeometry, tileScaleMeters = 2.0): void {
  const pos = geometry.getAttribute('position');
  if (!pos) return;
  if (!geometry.getAttribute('normal')) {
    geometry.computeVertexNormals();
  }
  const norm = geometry.getAttribute('normal');
  const uvArr = new Float32Array(pos.count * 2);
  const invScale = 1 / Math.max(0.1, tileScaleMeters);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      // Top / Bottom face -> project XZ
      u = x * invScale;
      v = z * invScale;
    } else if (nx >= ny && nx >= nz) {
      // Left / Right face -> project ZY
      u = z * invScale;
      v = y * invScale;
    } else {
      // Front / Back face -> project XY
      u = x * invScale;
      v = y * invScale;
    }
    uvArr[i * 2] = u;
    uvArr[i * 2 + 1] = v;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  geometry.attributes.uv.needsUpdate = true;
}

export interface FaceTextureOverrides {
  inner?: string;
  outer?: string;
  top?: string;
  bottom?: string;
  trim?: string;
  recolorTint?: string;
}

/**
 * Applies multi-face texture overrides and/or mat_recolor tinting onto a loaded 3D Object3D (.glb).
 * Recognizes standard Master Handoff slot names (mat_inner, mat_outer, mat_floor_top,
 * mat_ceiling_bottom, mat_edge_trim, mat_recolor), or applies BoxUV + texture override when requested.
 */
export function applyFaceTextureToObject(
  root: THREE.Object3D,
  overrides: FaceTextureOverrides,
  opts: { forceBoxUv?: boolean; tileScaleMeters?: number; onTextureReady?: () => void } = {}
): void {
  const { forceBoxUv = false, tileScaleMeters = 2.0, onTextureReady } = opts;

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const mesh = child;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

    if (forceBoxUv && mesh.geometry) {
      mesh.geometry = mesh.geometry.clone();
      computeBoxUV(mesh.geometry, tileScaleMeters);
    }

    const updated = mats.map((origMat) => {
      if (!origMat) return origMat;
      const matName = (origMat.name || mesh.name || '').toLowerCase();

      // Dynamic zero-cost recolor slot (beds, rugs, banners, potions)
      if (overrides.recolorTint && (matName.includes('recolor') || matName.includes('fabric') || matName.includes('blanket') || matName.includes('liquid'))) {
        const cloned = origMat.clone() as THREE.MeshStandardMaterial;
        if ('color' in cloned && cloned.color) {
          cloned.color.set(overrides.recolorTint);
        }
        return cloned;
      }

      let targetTexId: string | undefined;
      if (matName.includes('inner') && overrides.inner) targetTexId = overrides.inner;
      else if (matName.includes('outer') && overrides.outer) targetTexId = overrides.outer;
      else if ((matName.includes('floor_top') || matName.includes('top')) && overrides.top) targetTexId = overrides.top;
      else if ((matName.includes('ceiling_bottom') || matName.includes('bottom')) && overrides.bottom) targetTexId = overrides.bottom;
      else if (matName.includes('trim') && overrides.trim) targetTexId = overrides.trim;
      else if (forceBoxUv && (overrides.outer || overrides.inner || overrides.top)) {
        targetTexId = overrides.outer ?? overrides.inner ?? overrides.top;
      }

      if (targetTexId) {
        return getModularMaterial(targetTexId, { onTextureReady });
      }
      return origMat;
    });

    mesh.material = Array.isArray(mesh.material) ? updated : updated[0];
  });
}
