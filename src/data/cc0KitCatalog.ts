/**
 * Misty Realms: Living Worlds — Mode 2 & Mode 3 Hybrid CC0 Asset & Terrain PBR Manifest
 *
 * Supports dual visual themes in Mode 3 (DM Hybrid & World Forge):
 * - 'stylized-pbr': Meshy AI hero buildings + PolyHaven 1K PBR terrain + Quaternius Medieval Village
 * - 'stylized-lowpoly': KayKit Dungeon & Medieval Hexagon + Kenney Fantasy Town & Nature (ultra-fast 60 FPS)
 *
 * All entries use OpenGame-compliant relative './' URLs and CC0 1.0 Public Domain assets.
 */

export type HybridWorldStylePreset = 'stylized-pbr' | 'stylized-lowpoly' | 'hybrid-blend';

export interface TerrainPbrTextureSet {
  readonly id: 'grass' | 'forest_floor' | 'road' | 'cliff_rock' | 'snow';
  readonly polyHavenId: string;
  readonly diffuseUrl: string;
  readonly normalUrl: string;
  readonly roughnessUrl: string;
}

export const TERRAIN_PBR_SETS: readonly TerrainPbrTextureSet[] = [
  {
    id: 'grass',
    polyHavenId: 'aerial_grass_rock',
    diffuseUrl: './textures/terrain/grass_diffuse.jpg',
    normalUrl: './textures/terrain/grass_nor_gl.jpg',
    roughnessUrl: './textures/terrain/grass_rough.jpg',
  },
  {
    id: 'forest_floor',
    polyHavenId: 'brown_mud_leaves_01',
    diffuseUrl: './textures/terrain/forest_floor_diffuse.jpg',
    normalUrl: './textures/terrain/forest_floor_nor_gl.jpg',
    roughnessUrl: './textures/terrain/forest_floor_rough.jpg',
  },
  {
    id: 'road',
    polyHavenId: 'gravel_road',
    diffuseUrl: './textures/terrain/road_diffuse.jpg',
    normalUrl: './textures/terrain/road_nor_gl.jpg',
    roughnessUrl: './textures/terrain/road_rough.jpg',
  },
  {
    id: 'cliff_rock',
    polyHavenId: 'rock_face_03',
    diffuseUrl: './textures/terrain/cliff_rock_diffuse.jpg',
    normalUrl: './textures/terrain/cliff_rock_nor_gl.jpg',
    roughnessUrl: './textures/terrain/cliff_rock_rough.jpg',
  },
  {
    id: 'snow',
    polyHavenId: 'snow_02',
    diffuseUrl: './textures/terrain/snow_diffuse.jpg',
    normalUrl: './textures/terrain/snow_nor_gl.jpg',
    roughnessUrl: './textures/terrain/snow_rough.jpg',
  },
];

export interface Cc0KitPackMeta {
  readonly id:
    | 'quaternius-village'
    | 'kaykit-dungeon'
    | 'kaykit-medieval'
    | 'kenney-town'
    | 'kenney-nature';
  readonly labelAz: string;
  readonly labelEn: string;
  readonly creator: string;
  readonly license: 'CC0 1.0';
  readonly styleTier: 'stylized-pbr' | 'stylized-lowpoly';
  readonly basePath: string;
  readonly modelCount: number;
  readonly roleAz: string;
  readonly roleEn: string;
}

export const CC0_KIT_PACKS: readonly Cc0KitPackMeta[] = [
  {
    id: 'quaternius-village',
    labelAz: 'Orta Əsr Kənd MegaKit (Modulyar)',
    labelEn: 'Medieval Village MegaKit (Modular)',
    creator: 'Quaternius',
    license: 'CC0 1.0',
    styleTier: 'stylized-pbr',
    basePath: './models/kits/quaternius-village/',
    modelCount: 176,
    roleAz: 'Mod 3 kənd evləri, damlar, balkonlar & DM bina tikintisi',
    roleEn: 'Mode 3 village houses, roofs, balconies & DM building',
  },
  {
    id: 'kaykit-dungeon',
    labelAz: 'KayKit Zindan Remastered',
    labelEn: 'KayKit Dungeon Remastered',
    creator: 'Kay Lousberg',
    license: 'CC0 1.0',
    styleTier: 'stylized-lowpoly',
    basePath: './models/kits/kaykit-dungeon/',
    modelCount: 203,
    roleAz: 'Mod 2 Kompakt VS Arenaları & Mod 3 yeraltı zindanlar',
    roleEn: 'Mode 2 Compact VS Arenas & Mode 3 underground dungeons',
  },
  {
    id: 'kaykit-medieval',
    labelAz: 'KayKit Orta Əsr Qala & Heksagon',
    labelEn: 'KayKit Medieval Hexagon Pack',
    creator: 'Kay Lousberg',
    license: 'CC0 1.0',
    styleTier: 'stylized-lowpoly',
    basePath: './models/kits/kaykit-medieval/',
    modelCount: 221,
    roleAz: 'Mod 3 qalalar, qüllələr, dəyirmanlar & strateji maket',
    roleEn: 'Mode 3 castles, towers, windmills & strategic tabletop',
  },
  {
    id: 'kenney-town',
    labelAz: 'Kenney Fentezi Şəhər Dəsti',
    labelEn: 'Kenney Fantasy Town Kit 2.0',
    creator: 'Kenney',
    license: 'CC0 1.0',
    styleTier: 'stylized-lowpoly',
    basePath: './models/kits/kenney-town/',
    modelCount: 167,
    roleAz: 'Sürətli 60 FPS kənd tikintisi, bazar, araba və hasarlar',
    roleEn: 'Ultra-light 60 FPS town building, stalls, carts & fences',
  },
  {
    id: 'kenney-nature',
    labelAz: 'Kenney Təbiət & Meşə Dəsti',
    labelEn: 'Kenney Nature Kit',
    creator: 'Kenney',
    license: 'CC0 1.0',
    styleTier: 'stylized-lowpoly',
    basePath: './models/kits/kenney-nature/',
    modelCount: 329,
    roleAz: '4 km World Forge meşələri, qayalar, körpülər və düşərgələr',
    roleEn: '4 km World Forge instanced forests, cliffs, bridges & camps',
  },
];
