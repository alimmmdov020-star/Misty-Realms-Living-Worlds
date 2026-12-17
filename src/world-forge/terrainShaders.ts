import * as THREE from 'three';
import type { WorldLightingPreset } from '../store/useTableSettingsStore';

export type ForgeLightingId = WorldLightingPreset | 'moonlit-night';

export interface ForgeAtmosphereTheme {
  readonly id: ForgeLightingId;
  readonly labelAz: string;
  readonly labelEn: string;
  readonly horizon: string;
  readonly zenith: string;
  readonly ground: string;
  readonly fogColor: string;
  readonly fogDensity: number;
  readonly sunDir: [number, number, number];
  readonly sunColor: string;
  readonly sunIntensity: number;
  readonly hemiSky: string;
  readonly hemiGround: string;
  readonly hemiIntensity: number;
  readonly exposure: number;
}

export const FORGE_LIGHTING_THEMES: Record<ForgeLightingId, ForgeAtmosphereTheme> = {
  'golden-hour': {
    id: 'golden-hour',
    labelAz: 'Qürub',
    labelEn: 'Golden Hour',
    horizon: '#e6c89e',
    zenith: '#3e6d9e',
    ground: '#2d261e',
    fogColor: '#dfc198',
    fogDensity: 0.0012,
    sunDir: [0.58, 0.48, 0.65],
    sunColor: '#ffe3b3',
    sunIntensity: 3.25,
    hemiSky: '#ffe9c9',
    hemiGround: '#6c5842',
    hemiIntensity: 1.38,
    exposure: 1.14,
  },
  'crisp-noon': {
    id: 'crisp-noon',
    labelAz: 'Gündüz',
    labelEn: 'Crisp Noon',
    horizon: '#c8def2',
    zenith: '#2f6db0',
    ground: '#3a4636',
    fogColor: '#c3d9ee',
    fogDensity: 0.00115,
    sunDir: [0.36, 0.84, 0.41],
    sunColor: '#fff6e5',
    sunIntensity: 3.35,
    hemiSky: '#d9ecff',
    hemiGround: '#5d5748',
    hemiIntensity: 1.15,
    exposure: 1.04,
  },
  'misty-dawn': {
    id: 'misty-dawn',
    labelAz: 'Dumanlı Səhər',
    labelEn: 'Misty Dawn',
    horizon: '#d8c5cf',
    zenith: '#4a5a7f',
    ground: '#2c2e38',
    fogColor: '#cfc0cb',
    fogDensity: 0.00195,
    sunDir: [-0.62, 0.28, -0.73],
    sunColor: '#ffd4be',
    sunIntensity: 2.55,
    hemiSky: '#e8d8e6',
    hemiGround: '#4a4552',
    hemiIntensity: 1.0,
    exposure: 1.08,
  },
  'moonlit-night': {
    id: 'moonlit-night',
    labelAz: 'Aylı Gecə',
    labelEn: 'Moonlit Night',
    horizon: '#1e2c44',
    zenith: '#090f1d',
    ground: '#0a0d14',
    fogColor: '#1a273c',
    fogDensity: 0.00185,
    sunDir: [-0.48, 0.56, 0.67],
    sunColor: '#9fc4ff',
    sunIntensity: 1.55,
    hemiSky: '#4e6f9c',
    hemiGround: '#1a1f2b',
    hemiIntensity: 0.72,
    exposure: 0.96,
  },
};

export interface TerrainPbrBundle {
  material: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

function loadTiledTex(
  loader: THREE.TextureLoader,
  url: string,
  isColor: boolean,
  anisotropy: number
): THREE.Texture {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * PolyHaven 1K CC0 PBR World-Space Terrain Material:
 * - Uses 10 texture units (5 Diffuse + 3 Normal + 1 Rock Roughness + headroom for shadows)
 *   so it runs safely on every WebGL2 GPU (MAX_TEXTURE_IMAGE_UNITS >= 16).
 * - Multi-scale rotated anti-tiling prevents grid repetition from high altitude.
 * - True triplanar cliff_rock projection eliminates stretching on steep mountain walls.
 * - Seamless across infinite chunk boundaries because all UVs derive from world coordinates!
 */
export function createPolyHavenTerrainMaterial(
  renderer: THREE.WebGLRenderer,
  seaLevel = 0
): TerrainPbrBundle {
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const texGrass = loadTiledTex(loader, './textures/terrain/grass_diffuse.jpg', true, maxAniso);
  const texForest = loadTiledTex(loader, './textures/terrain/forest_floor_diffuse.jpg', true, maxAniso);
  const texRoad = loadTiledTex(loader, './textures/terrain/road_diffuse.jpg', true, maxAniso);
  const texRock = loadTiledTex(loader, './textures/terrain/cliff_rock_diffuse.jpg', true, maxAniso);
  const texSnow = loadTiledTex(loader, './textures/terrain/snow_diffuse.jpg', true, maxAniso);

  const norGrass = loadTiledTex(loader, './textures/terrain/grass_nor_gl.jpg', false, maxAniso);
  const norRock = loadTiledTex(loader, './textures/terrain/cliff_rock_nor_gl.jpg', false, maxAniso);
  const norRoad = loadTiledTex(loader, './textures/terrain/road_nor_gl.jpg', false, maxAniso);
  const roughRock = loadTiledTex(loader, './textures/terrain/cliff_rock_rough.jpg', false, maxAniso);

  const textures = [
    texGrass,
    texForest,
    texRoad,
    texRock,
    texSnow,
    norGrass,
    norRock,
    norRoad,
    roughRock,
  ];

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.FrontSide,
  });

  material.customProgramCacheKey = () => 'misty-polyhaven-infinite-terrain-v1';

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTexGrass = { value: texGrass };
    shader.uniforms.uTexForest = { value: texForest };
    shader.uniforms.uTexRoad = { value: texRoad };
    shader.uniforms.uTexRock = { value: texRock };
    shader.uniforms.uTexSnow = { value: texSnow };
    shader.uniforms.uNorGrass = { value: norGrass };
    shader.uniforms.uNorRock = { value: norRock };
    shader.uniforms.uNorRoad = { value: norRoad };
    shader.uniforms.uRoughRock = { value: roughRock };
    shader.uniforms.uSeaLevel = { value: seaLevel };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aWeights;
        attribute vec2 aExtra;
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;
        varying vec4 vTerrainWeights;
        varying vec2 vTerrainExtra;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 mrWorldPos = modelMatrix * vec4(transformed, 1.0);
        vTerrainWorldPos = mrWorldPos.xyz;
        vTerrainWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
        vTerrainWeights = aWeights;
        vTerrainExtra = aExtra;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uTexGrass;
        uniform sampler2D uTexForest;
        uniform sampler2D uTexRoad;
        uniform sampler2D uTexRock;
        uniform sampler2D uTexSnow;
        uniform sampler2D uNorGrass;
        uniform sampler2D uNorRock;
        uniform sampler2D uNorRoad;
        uniform sampler2D uRoughRock;
        uniform float uSeaLevel;

        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;
        varying vec4 vTerrainWeights;
        varying vec2 vTerrainExtra;

        const mat2 MR_ROT = mat2(0.80, -0.60, 0.60, 0.80);

        vec3 sampleAntiTile(sampler2D tex, vec2 wp, float freq, float distFade) {
          vec3 nearS = texture2D(tex, wp * freq).rgb;
          vec3 farS  = texture2D(tex, (MR_ROT * wp) * (freq * 0.27) + vec2(3.7, 1.9)).rgb;
          return mix(nearS, farS, 0.34 + 0.36 * distFade);
        }

        vec3 sampleTriplanar(sampler2D tex, vec3 wp, vec3 wn, float freq) {
          vec3 blend = pow(abs(wn), vec3(4.0));
          blend /= max(blend.x + blend.y + blend.z, 0.0001);
          vec3 cx = texture2D(tex, wp.zy * freq).rgb;
          vec3 cy = texture2D(tex, wp.xz * freq).rgb;
          vec3 cz = texture2D(tex, wp.xy * freq).rgb;
          return cx * blend.x + cy * blend.y + cz * blend.z;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 wn = normalize(vTerrainWorldNorm);
        float camDist = length(cameraPosition - vTerrainWorldPos);
        float distFade = smoothstep(35.0, 260.0, camDist);

        // World-space multi-scale PolyHaven PBR sampling (zero chunk seams!)
        vec3 colGrass  = sampleAntiTile(uTexGrass,  vTerrainWorldPos.xz, 0.085, distFade);
        vec3 colForest = sampleAntiTile(uTexForest, vTerrainWorldPos.xz, 0.095, distFade);
        vec3 colRoad   = sampleAntiTile(uTexRoad,   vTerrainWorldPos.xz, 0.14,  distFade);
        vec3 colSnow   = sampleAntiTile(uTexSnow,   vTerrainWorldPos.xz, 0.055, distFade);
        vec3 colRock   = mix(
          sampleTriplanar(uTexRock, vTerrainWorldPos, wn, 0.065),
          sampleTriplanar(uTexRock, vTerrainWorldPos, wn, 0.019),
          0.35 + 0.35 * distFade
        );

        // Enrich stylized fantasy sunlit vibrancy while keeping real PolyHaven PBR micro-grain
        colGrass  *= vec3(1.14, 1.36, 0.96);
        colForest *= vec3(1.14, 1.12, 0.98);
        colRock   *= vec3(1.12, 1.10, 1.06);
        colSnow   *= vec3(1.04, 1.06, 1.10);

        vec4 bw = vTerrainWeights;
        float wSum = max(bw.x + bw.y + bw.z + bw.w, 0.0001);
        bw /= wSum;

        // Steep mountain slopes reveal triplanar cliff_rock naturally
        float slope = 1.0 - clamp(wn.y, 0.0, 1.0);
        float cliffMask = smoothstep(0.20, 0.48, slope) * (1.0 - bw.w * 0.55);

        vec3 landCol =
          colGrass  * bw.x +
          colForest * bw.y +
          colRock   * bw.z +
          colSnow   * bw.w;

        landCol = mix(landCol, colRock, cliffMask);

        // Scenic PolyHaven gravel road network (suppressed on sheer cliffs)
        float roadMask = clamp(vTerrainExtra.x, 0.0, 1.0) * (1.0 - cliffMask * 0.85);
        landCol = mix(landCol, colRoad * vec3(1.22, 1.14, 1.02), roadMask * 0.86);

        // Riverbed / sandy shoreline transition & wet darkening
        float aboveSea = vTerrainWorldPos.y - uSeaLevel;
        float shoreMask = clamp(vTerrainExtra.y, 0.0, 1.0);
        vec3 wetSand = colRoad * vec3(0.68, 0.63, 0.52);
        landCol = mix(landCol, wetSand, smoothstep(2.2, -1.2, aboveSea) * (1.0 - cliffMask * 0.55));
        landCol *= mix(1.0, 0.72, shoreMask * smoothstep(2.6, 0.0, aboveSea));

        diffuseColor.rgb = landCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float rockRough = texture2D(uRoughRock, vTerrainWorldPos.xz * 0.055).g;
        float wetShore = clamp(vTerrainExtra.y, 0.0, 1.0) * smoothstep(2.4, -0.4, vTerrainWorldPos.y - uSeaLevel);
        float snowGloss = vTerrainWeights.w * 0.25;
        roughnessFactor = clamp(mix(0.86, 0.68 + rockRough * 0.28, vTerrainWeights.z) - snowGloss, 0.35, 0.98);
        roughnessFactor = mix(roughnessFactor, 0.24, wetShore);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float detailFade = 1.0 - smoothstep(45.0, 210.0, length(cameraPosition - vTerrainWorldPos));
        if (detailFade > 0.01) {
          vec3 nG = texture2D(uNorGrass, vTerrainWorldPos.xz * 0.085).xyz * 2.0 - 1.0;
          vec3 nR = texture2D(uNorRock,  vTerrainWorldPos.xz * 0.065).xyz * 2.0 - 1.0;
          vec3 nD = texture2D(uNorRoad,  vTerrainWorldPos.xz * 0.14).xyz  * 2.0 - 1.0;
          float slopeN = smoothstep(0.20, 0.48, 1.0 - clamp(normalize(vTerrainWorldNorm).y, 0.0, 1.0));
          vec3 nBlend = mix(nG, nR, clamp(vTerrainWeights.z + slopeN, 0.0, 1.0));
          nBlend = mix(nBlend, nD, clamp(vTerrainExtra.x, 0.0, 1.0) * 0.85);
          vec3 worldPerturb = vec3(nBlend.x, 0.0, nBlend.y) * (0.42 * detailFade);
          vec3 viewPerturb = (viewMatrix * vec4(worldPerturb, 0.0)).xyz;
          normal = normalize(normal + viewPerturb);
        }`
      );
  };

  return {
    material,
    textures,
    dispose: () => {
      material.dispose();
      textures.forEach((t) => t.dispose());
    },
  };
}

export const WORLD_WATER_VERT = /* glsl */ `
attribute float aDepth;
attribute vec2 aFlow;
varying vec3 vWorldPos;
varying float vDepth;
varying vec2 vFlow;

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vDepth = aDepth;
  vFlow = aFlow;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const WORLD_WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uHorizon;
uniform vec3 uZenith;
uniform vec3 uFogColor;
uniform float uFogDensity;

varying vec3 vWorldPos;
varying float vDepth;
varying vec2 vFlow;

float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vn2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
    mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float waveHeight(vec2 p, float t) {
  vec2 q1 = p * 0.19 + vec2(t * 0.34, -t * 0.21);
  vec2 q2 = p * 0.58 + vec2(-t * 0.45, t * 0.38);
  vec2 q3 = p * 1.45 + vec2(t * 0.62, t * 0.28);
  return vn2(q1) * 0.55 + vn2(q2) * 0.32 + vn2(q3) * 0.13;
}

void main() {
  if (vDepth <= 0.01) discard;

  vec2 p = vWorldPos.xz - vFlow * uTime * 2.2;
  float eps = 0.48;
  float h0 = waveHeight(p, uTime);
  float hx = waveHeight(p + vec2(eps, 0.0), uTime);
  float hz = waveHeight(p + vec2(0.0, eps), uTime);
  vec3 N = normalize(vec3((h0 - hx) * 0.65, 1.0, (h0 - hz) * 0.65));

  vec3 V = normalize(cameraPosition - vWorldPos);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0) * 0.82 + 0.06;
  vec3 R = reflect(-V, N);
  vec3 skyRefl = mix(uHorizon, uZenith, clamp(R.y * 1.35, 0.0, 1.0));

  float dd = max(vDepth, 0.0);
  vec3 shallowCol = vec3(0.07, 0.26, 0.27);
  vec3 deepCol    = vec3(0.015, 0.06, 0.11);
  float absorb = 1.0 - exp(-dd * 0.24);
  vec3 waterBody = mix(shallowCol, deepCol, absorb);

  vec3 col = mix(waterBody, skyRefl, fresnel);

  // Crisp sun specular sparkle
  float spec = pow(max(dot(R, normalize(uSunDir)), 0.0), 190.0) * 1.65;
  col += uSunColor * spec;

  // Animated shoreline foam
  float foamNoise = vn2(p * 1.25 + vec2(uTime * 0.18, -uTime * 0.12));
  float shore = 1.0 - smoothstep(0.0, 1.35, dd);
  float foam = shore * smoothstep(0.32, 0.82, foamNoise + shore * 0.42) * 0.78;
  col = mix(col, vec3(0.84, 0.90, 0.92), clamp(foam, 0.0, 0.62));

  float alpha = smoothstep(0.01, 0.55, dd) * (0.64 + 0.32 * absorb);
  alpha = max(alpha, foam * 0.72);

  // Seamless exponential horizon fog
  float dist = length(cameraPosition - vWorldPos);
  float fogFactor = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const WORLD_SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = clip.xyww;
}
`;

export const WORLD_SKY_FRAG = /* glsl */ `
uniform vec3 uHorizon;
uniform vec3 uZenith;
uniform vec3 uGround;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uTime;

varying vec3 vDir;

float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vn2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
    mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = mix(uHorizon, uZenith, pow(clamp(y, 0.0, 1.0), 0.52));
  col = mix(col, uGround, smoothstep(0.0, -0.25, y));

  float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSunColor * (pow(sunDot, 6.0) * 0.22 + pow(sunDot, 220.0) * 1.25);

  vec2 cp = d.xz / (abs(y) + 0.28) * 2.2 + vec2(uTime * 0.005, uTime * 0.002);
  float cloud = vn2(cp) * 0.58 + vn2(cp * 2.3 + 4.0) * 0.28 + vn2(cp * 5.1) * 0.14;
  float cloudMask = smoothstep(0.53, 0.84, cloud) * smoothstep(0.02, 0.24, y) * (1.0 - smoothstep(0.55, 0.92, y));
  col = mix(col, mix(uHorizon, vec3(1.0, 0.97, 0.92), 0.6), cloudMask * 0.42);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createWorldWaterMaterial(theme: ForgeAtmosphereTheme): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: WORLD_WATER_VERT,
    fragmentShader: WORLD_WATER_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(...theme.sunDir).normalize() },
      uSunColor: { value: new THREE.Color(theme.sunColor) },
      uHorizon: { value: new THREE.Color(theme.horizon) },
      uZenith: { value: new THREE.Color(theme.zenith) },
      uFogColor: { value: new THREE.Color(theme.fogColor) },
      uFogDensity: { value: theme.fogDensity },
    },
  });
}

export function createWorldSkyMaterial(theme: ForgeAtmosphereTheme): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: WORLD_SKY_VERT,
    fragmentShader: WORLD_SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uHorizon: { value: new THREE.Color(theme.horizon) },
      uZenith: { value: new THREE.Color(theme.zenith) },
      uGround: { value: new THREE.Color(theme.ground) },
      uSunDir: { value: new THREE.Vector3(...theme.sunDir).normalize() },
      uSunColor: { value: new THREE.Color(theme.sunColor) },
      uTime: { value: 0 },
    },
  });
}
