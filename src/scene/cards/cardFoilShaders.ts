import * as THREE from 'three';
import {
  BURST_COLORS,
  CARD_HEIGHT,
  CARD_WIDTH,
  ELEMENT_STYLES,
  RARITY_STYLES,
  type BurstTint,
  type CardElement,
  type CardRarity,
} from './cardTypes';

/* ====================================================================== */
/* Shared GLSL snippets                                                     */
/* ====================================================================== */

const GLSL_COMMON = /* glsl */ `
float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}
float roundedBoxSDF(vec2 p, vec2 halfSize, float r) {
  vec2 q = abs(p) - halfSize + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec3 hueRamp(float t) {
  return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}
`;

/* ====================================================================== */
/* Card face / back foil shader                                             */
/* ====================================================================== */

export const cardFoilVertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vTangentW;
varying vec3 vBitangentW;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  mat3 m3 = mat3(modelMatrix);
  vWorldNormal = normalize(m3 * normal);
  vTangentW = normalize(m3 * vec3(1.0, 0.0, 0.0));
  vBitangentW = normalize(m3 * vec3(0.0, 1.0, 0.0));
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const cardFoilFragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform vec2 uSize;
uniform float uRadius;
uniform vec3 uRarityA;
uniform vec3 uRarityB;
uniform vec3 uGlow;
uniform vec3 uElement;
uniform float uRarityIdx;
uniform float uHover;
uniform float uInspect;
uniform float uCooldown;
uniform float uDissolve;
uniform float uFoil;
uniform float uIsBack;
uniform float uDim;
uniform float uRune;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vTangentW;
varying vec3 vBitangentW;

${GLSL_COMMON}

void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float sd = roundedBoxSDF(p, uSize * 0.5, uRadius);
  if (sd > 0.0) discard;
  float edgeDist = -sd;

  // ---- dissolve (cast burn-away / reform) ----
  float dissolveEdge = 0.0;
  if (uDissolve > 0.0) {
    float n = fbm(vUv * 7.0 + 3.1);
    float k = n * 0.85 + (1.0 - vUv.y) * 0.15;
    float th = uDissolve * 1.15 - 0.075;
    if (k < th) discard;
    dissolveEdge = 1.0 - smoothstep(0.0, 0.085, k - th);
  }

  vec3 col = texture2D(uMap, vUv).rgb;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));

  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 3.0);
  vec3 T = normalize(vTangentW);
  vec3 B = normalize(vBitangentW);
  vec2 vo = vec2(dot(V, T), dot(V, B));

  // ---- masks ----
  float borderMask = 1.0 - smoothstep(0.0055, 0.0088, edgeDist);
  float metalMask = smoothstep(0.38, 0.85, lum);
  vec2 aMin = vec2(0.084, 0.4604);
  vec2 aMax = vec2(0.916, 0.8776);
  vec2 inArt = step(aMin, vUv) * step(vUv, aMax);
  float artMask = inArt.x * inArt.y;
  float foilMask = max(borderMask, metalMask * 0.55) + artMask * 0.35;
  foilMask = mix(foilMask, borderMask * 0.8 + metalMask * 0.4, uIsBack);

  // ---- holographic diagonal foil (view-angle driven) ----
  float sweepCoord = dot(vUv, vec2(0.82, 0.57)) * 1.15 + dot(vo, vec2(1.9, 1.4)) + uTime * 0.035;
  float s1 = fract(sweepCoord);
  float band1 = smoothstep(0.0, 0.14, s1) * (1.0 - smoothstep(0.14, 0.34, s1));
  float s2 = fract(sweepCoord * 1.7 + 0.31);
  float band2 = pow(clamp(1.0 - abs(s2 - 0.5) * 2.0, 0.0, 1.0), 6.0);
  float rain = mix(0.18, 1.0, uRarityIdx / 5.0);
  float grain = vnoise(vUv * 90.0);
  vec3 holo = mix(mix(uRarityB, vec3(1.0), 0.35), hueRamp(sweepCoord * 0.7 + fres * 0.6 + grain * 0.12), rain);
  float foilAmt = uFoil * (0.6 + 0.8 * uHover + 0.9 * uInspect);
  col += holo * (band1 * 0.9 + band2 * 0.45) * foilMask * foilAmt;
  col = mix(col, col * (0.78 + 0.55 * hueRamp(sweepCoord * 0.5 + vUv.y)), foilMask * 0.16 * rain * foilAmt);

  // ---- specular glint ----
  vec3 R = reflect(-V, N);
  float spec = pow(max(dot(R, normalize(vec3(-0.35, 0.8, 0.5))), 0.0), 48.0);
  col += vec3(1.0, 0.94, 0.78) * spec * (metalMask * 0.7 + borderMask * 0.5) * (0.5 + uHover + uInspect);

  // ---- fresnel rim + floating rune inlay on the bezel ----
  float rimAmt = 0.5 + uHover + uInspect + uRune;
  col += uGlow * fres * 0.22 * rimAmt * mix(1.0, 0.5, uIsBack);
  float ang = atan(p.y * 0.7, p.x) + 3.14159;
  float seg = floor(ang / 6.28318 * 44.0);
  float sh = hash11(seg + 3.7);
  float pulse = 0.5 + 0.5 * sin(uTime * 2.2 + sh * 6.28318);
  float runeOn = step(0.42, sh);
  float inlay = 1.0 - smoothstep(0.0, 0.0010, abs(edgeDist - 0.0025));
  float runeScale = smoothstep(-0.5, 2.0, uRarityIdx);
  col += uGlow * inlay * runeOn * (0.25 + 0.75 * pulse) * runeScale * (0.35 + 0.9 * uRune + 0.7 * uHover) * (1.0 - uIsBack * 0.6);

  // ---- cooldown: darkened frosty glass shimmer ----
  if (uCooldown > 0.001) {
    vec3 frost = vec3(0.55, 0.80, 0.97);
    float fn = fbm(vUv * 12.0 + vec2(0.0, uTime * 0.03));
    vec3 g = mix(vec3(lum) * 0.42, frost * 0.34, 0.55);
    g += frost * (0.14 + 0.26 * fn);
    float glint = pow(max(0.0, sin((vUv.x * 1.3 + vUv.y) * 18.0 - uTime * 1.6 + vo.x * 6.0)), 24.0) * 0.4;
    float crust = (1.0 - smoothstep(0.0, 0.022, edgeDist + (fn - 0.5) * 0.012)) * 0.6;
    g += frost * glint + vec3(0.85, 0.95, 1.0) * crust;
    col = mix(col, g, uCooldown * 0.84);
  }

  // ---- ember edge for dissolve ----
  vec3 emberCol = mix(uElement, vec3(1.0, 0.55, 0.12), 0.55);
  col = mix(col, emberCol * 2.2, dissolveEdge);

  col *= uDim * (1.0 + uHover * 0.06);

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

/* ====================================================================== */
/* Rarity aura (soft glow halo behind each card)                            */
/* ====================================================================== */

export const auraVertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const auraFragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform vec2 uCardSize;
uniform vec2 uPlaneSize;
uniform float uIntensity;
uniform float uTime;
uniform float uRarityIdx;
varying vec2 vUv;

${GLSL_COMMON}

void main() {
  vec2 p = (vUv - 0.5) * uPlaneSize;
  float sd = roundedBoxSDF(p, uCardSize * 0.5, 0.009);
  float margin = 0.045;
  float k = clamp(sd / margin, 0.0, 1.0);
  float glow = exp(-k * 3.2) * (1.0 - smoothstep(0.5, 1.0, k));
  vec3 c = uColor;
  if (uRarityIdx > 4.5) {
    c = mix(c, hueRamp(uTime * 0.12 + vUv.y * 0.8 + vUv.x * 0.4), 0.45);
  }
  float breathe = 0.85 + 0.15 * sin(uTime * 2.0 + uRarityIdx);
  float a = glow * uIntensity * breathe;
  gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

/* ====================================================================== */
/* Cast rune shockwave burst (lies flat on the table beneath the card)      */
/* ====================================================================== */

export const castBurstVertexShader = auraVertexShader;

export const castBurstFragmentShader = /* glsl */ `
uniform float uProgress;
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uAccent;
varying vec2 vUv;

${GLSL_COMMON}

float glyph(vec2 uv, float seed) {
  float h1 = hash11(seed);
  float h2 = hash11(seed + 7.3);
  float h3 = hash11(seed + 13.1);
  float l1 = step(abs(uv.x - mix(0.25, 0.75, h1)), 0.08) * step(0.12, uv.y) * step(uv.y, 0.88);
  float l2 = step(abs(uv.y - mix(0.3, 0.7, h2)), 0.08) * step(0.2, uv.x) * step(uv.x, 0.8);
  float dir = h3 > 0.5 ? 1.0 : -1.0;
  float l3 = step(abs((uv.x - 0.5) - (uv.y - 0.5) * dir), 0.09)
    * step(0.15, uv.y) * step(uv.y, 0.85) * step(0.15, uv.x) * step(uv.x, 0.85) * step(0.35, h3);
  return clamp(l1 + l2 + l3, 0.0, 1.0);
}

void main() {
  vec2 q = (vUv - 0.5) * 2.0;
  float r = length(q);
  if (r > 1.0) discard;
  float a = atan(q.y, q.x);
  float t = clamp(uProgress, 0.0, 1.0);
  float ease = 1.0 - pow(1.0 - t, 3.0);
  float R = mix(0.1, 0.9, ease);
  float w = mix(0.07, 0.014, t);

  float ringMain = smoothstep(w, 0.0, abs(r - R));
  float ring2 = smoothstep(0.012, 0.0, abs(r - R * 0.66)) * 0.6;

  // glyph band inside the main ring, rotating
  float bandLo = R * 0.78;
  float bandHi = R * 0.93;
  float inBand = step(bandLo, r) * step(r, bandHi);
  float segs = 28.0;
  float a2 = (a + 3.14159) / 6.28318 * segs + uTime * 0.9;
  float segId = floor(a2);
  vec2 guv = vec2(fract(a2), (r - bandLo) / max(bandHi - bandLo, 0.0001));
  float gl = inBand * glyph(guv, segId);

  // inner counter-rotating dashed ring
  float dashes = step(0.5, fract((a + 3.14159) / 6.28318 * 40.0 - uTime * 0.6));
  float ring3 = smoothstep(0.01, 0.0, abs(r - R * 0.5)) * dashes * 0.7;

  float spokes = pow(abs(cos(a * 6.0 + uTime * 1.3)), 28.0) * smoothstep(R, 0.0, r) * 0.45;
  float flash = exp(-t * 7.0) * exp(-r * 3.5) * 1.9;

  float life = (1.0 - smoothstep(0.5, 1.0, t)) * smoothstep(0.0, 0.03, t);
  float edgeFade = 1.0 - smoothstep(0.82, 1.0, r);
  vec3 c = mix(uColor, uAccent, clamp(ringMain * 0.55 + flash * 0.8 + gl * 0.3, 0.0, 1.0));
  float alpha = (ringMain * 1.25 + gl * 0.95 + ring2 + ring3 + spokes + flash) * life * edgeFade;
  gl_FragColor = vec4(c * 1.15, clamp(alpha, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

/* ====================================================================== */
/* Ember particles released on dissolve                                     */
/* ====================================================================== */

export const emberVertexShader = /* glsl */ `
attribute vec4 aSeed;
uniform float uProgress;
uniform float uSize;
uniform float uScale;
varying float vLife;
varying float vVis;

void main() {
  float delay = aSeed.w * 0.3;
  float life = clamp((uProgress - delay) / (1.0 - delay), 0.0, 1.0);
  vVis = step(0.0001, life) * (1.0 - step(0.9999, life));
  vLife = life;
  vec3 start = vec3((aSeed.x - 0.5) * ${CARD_WIDTH.toFixed(4)}, (aSeed.y - 0.5) * ${CARD_HEIGHT.toFixed(4)}, 0.004);
  float speed = 0.04 + aSeed.z * 0.14;
  vec2 drift = vec2(sin(life * 6.0 + aSeed.z * 20.0), cos(life * 5.0 + aSeed.x * 20.0)) * 0.014 * life;
  vec3 pos = start;
  pos.xy += (aSeed.xy - 0.5) * 0.08 * life + drift;
  pos.z += 0.02 + speed * 2.4 * life;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uScale * (1.0 - life * 0.8) * (0.55 + aSeed.z) / max(-mv.z, 0.05);
}
`;

export const emberFragmentShader = /* glsl */ `
uniform vec3 uColor;
varying float vLife;
varying float vVis;

void main() {
  if (vVis < 0.5) discard;
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  vec3 hot = vec3(1.0, 0.82, 0.42);
  vec3 c = mix(hot, uColor, smoothstep(0.0, 0.8, vLife));
  float alpha = a * a * (1.0 - vLife) * 1.4;
  gl_FragColor = vec4(c * 1.4, clamp(alpha, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

/* ====================================================================== */
/* Arcane rim particles (active / legendary / mythic)                       */
/* ====================================================================== */

export const rimVertexShader = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime;
uniform float uIntensity;
uniform float uSize;
uniform float uScale;
varying float vAlpha;

vec2 rectPerimeter(float s, vec2 hs) {
  float W = hs.x * 2.0;
  float H = hs.y * 2.0;
  float P = 2.0 * (W + H);
  float d = fract(s) * P;
  if (d < W) return vec2(-hs.x + d, -hs.y);
  d -= W;
  if (d < H) return vec2(hs.x, -hs.y + d);
  d -= H;
  if (d < W) return vec2(hs.x - d, hs.y);
  d -= W;
  return vec2(-hs.x, hs.y - d);
}

void main() {
  vec2 hs = vec2(${(CARD_WIDTH / 2).toFixed(4)}, ${(CARD_HEIGHT / 2).toFixed(4)});
  float phase = fract(uTime * (0.18 + aSeed.z * 0.22) + aSeed.y);
  float s = aSeed.x + uTime * 0.012 * (aSeed.z - 0.5);
  vec2 rim = rectPerimeter(s, hs);
  vec2 outward = normalize(rim / hs + vec2(0.0001));
  vec3 pos = vec3(rim + outward * phase * 0.022, 0.004 + phase * 0.05 * (0.4 + aSeed.w));
  pos.x += sin(uTime * 1.7 + aSeed.w * 30.0) * 0.003 * phase;
  vAlpha = sin(phase * 3.14159) * uIntensity * (0.6 + 0.4 * sin(uTime * 3.0 + aSeed.x * 40.0));
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uScale * (0.5 + aSeed.w * 0.8) * (1.0 - phase * 0.4) / max(-mv.z, 0.05);
}
`;

export const rimFragmentShader = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  float alpha = a * a * vAlpha;
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.35) * 1.3, clamp(alpha, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

/* ====================================================================== */
/* Typed uniform interfaces + material factories                            */
/* ====================================================================== */

type U<T> = THREE.IUniform<T>;

export interface CardFoilUniforms {
  [uniform: string]: THREE.IUniform;
  uMap: U<THREE.Texture | null>;
  uTime: U<number>;
  uSize: U<THREE.Vector2>;
  uRadius: U<number>;
  uRarityA: U<THREE.Color>;
  uRarityB: U<THREE.Color>;
  uGlow: U<THREE.Color>;
  uElement: U<THREE.Color>;
  uRarityIdx: U<number>;
  uHover: U<number>;
  uInspect: U<number>;
  uCooldown: U<number>;
  uDissolve: U<number>;
  uFoil: U<number>;
  uIsBack: U<number>;
  uDim: U<number>;
  uRune: U<number>;
}
export type CardFoilMaterial = THREE.ShaderMaterial & { uniforms: CardFoilUniforms };

/** Face plane size (inset inside the gilded bezel). */
export const FACE_WIDTH = CARD_WIDTH - 0.0036;
export const FACE_HEIGHT = CARD_HEIGHT - 0.0036;
export const FACE_RADIUS = 0.0078;

const RARITY_FOIL_STRENGTH: Record<CardRarity, number> = {
  common: 0.55,
  uncommon: 0.75,
  rare: 0.95,
  epic: 1.2,
  legendary: 1.45,
  mythic: 1.75,
};

export function createCardFoilMaterial(
  rarity: CardRarity,
  element: CardElement,
  isBack: boolean,
): CardFoilMaterial {
  const r = RARITY_STYLES[rarity];
  const e = ELEMENT_STYLES[element];
  const uniforms: CardFoilUniforms = {
    uMap: { value: null },
    uTime: { value: 0 },
    uSize: { value: new THREE.Vector2(FACE_WIDTH, FACE_HEIGHT) },
    uRadius: { value: FACE_RADIUS },
    uRarityA: { value: new THREE.Color(r.primary) },
    uRarityB: { value: new THREE.Color(r.secondary) },
    uGlow: { value: new THREE.Color(r.glow) },
    uElement: { value: new THREE.Color(e.color) },
    uRarityIdx: { value: r.index },
    uHover: { value: 0 },
    uInspect: { value: 0 },
    uCooldown: { value: 0 },
    uDissolve: { value: 0 },
    uFoil: { value: isBack ? 0.5 : RARITY_FOIL_STRENGTH[rarity] },
    uIsBack: { value: isBack ? 1 : 0 },
    uDim: { value: 1 },
    uRune: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: cardFoilVertexShader,
    fragmentShader: cardFoilFragmentShader,
    toneMapped: false,
  });
  return material as CardFoilMaterial;
}

export interface AuraUniforms {
  [uniform: string]: THREE.IUniform;
  uColor: U<THREE.Color>;
  uCardSize: U<THREE.Vector2>;
  uPlaneSize: U<THREE.Vector2>;
  uIntensity: U<number>;
  uTime: U<number>;
  uRarityIdx: U<number>;
}
export type AuraMaterial = THREE.ShaderMaterial & { uniforms: AuraUniforms };

export const AURA_PLANE_WIDTH = CARD_WIDTH + 0.09;
export const AURA_PLANE_HEIGHT = CARD_HEIGHT + 0.09;

export function createAuraMaterial(rarity: CardRarity): AuraMaterial {
  const r = RARITY_STYLES[rarity];
  const uniforms: AuraUniforms = {
    uColor: { value: new THREE.Color(r.glow) },
    uCardSize: { value: new THREE.Vector2(CARD_WIDTH, CARD_HEIGHT) },
    uPlaneSize: { value: new THREE.Vector2(AURA_PLANE_WIDTH, AURA_PLANE_HEIGHT) },
    uIntensity: { value: r.aura },
    uTime: { value: 0 },
    uRarityIdx: { value: r.index },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: auraVertexShader,
    fragmentShader: auraFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  return material as AuraMaterial;
}

export interface CastBurstUniforms {
  [uniform: string]: THREE.IUniform;
  uProgress: U<number>;
  uTime: U<number>;
  uColor: U<THREE.Color>;
  uAccent: U<THREE.Color>;
}
export type CastBurstMaterial = THREE.ShaderMaterial & { uniforms: CastBurstUniforms };

export function createCastBurstMaterial(tint: BurstTint): CastBurstMaterial {
  const c = BURST_COLORS[tint];
  const uniforms: CastBurstUniforms = {
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(c.main) },
    uAccent: { value: new THREE.Color(c.accent) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: castBurstVertexShader,
    fragmentShader: castBurstFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  return material as CastBurstMaterial;
}

export interface ParticleUniforms {
  [uniform: string]: THREE.IUniform;
  uColor: U<THREE.Color>;
  uSize: U<number>;
  uScale: U<number>;
  uProgress: U<number>;
  uTime: U<number>;
  uIntensity: U<number>;
}
export type EmberMaterial = THREE.ShaderMaterial & { uniforms: ParticleUniforms };
export type RimMaterial = THREE.ShaderMaterial & { uniforms: ParticleUniforms };

export function createEmberMaterial(tint: BurstTint): EmberMaterial {
  const uniforms: ParticleUniforms = {
    uColor: { value: new THREE.Color(BURST_COLORS[tint].main) },
    uSize: { value: 0.006 },
    uScale: { value: 800 },
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uIntensity: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: emberVertexShader,
    fragmentShader: emberFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  return material as EmberMaterial;
}

export function createRimParticleMaterial(rarity: CardRarity): RimMaterial {
  const uniforms: ParticleUniforms = {
    uColor: { value: new THREE.Color(RARITY_STYLES[rarity].glow) },
    uSize: { value: 0.0042 },
    uScale: { value: 800 },
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uIntensity: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: rimVertexShader,
    fragmentShader: rimFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  return material as RimMaterial;
}

/** Deterministic-ish seeded particle geometry (aSeed: vec4 of random values). */
export function createSeededPointsGeometry(count: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const seeds = new Float32Array(count * 4);
  const positions = new Float32Array(count * 3); // required by three for draw range; unused by shaders
  let s = seed >>> 0;
  const rnd = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < count * 4; i++) seeds[i] = rnd();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  return geo;
}
