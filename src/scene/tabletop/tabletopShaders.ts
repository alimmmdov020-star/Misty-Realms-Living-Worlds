/** GLSL for the tabletop living map (terrain relief + swirling fog of war). */

export const TERRAIN_VERTEX = /* glsl */ `
attribute float aRelief;
attribute float aWater;
attribute float aForest;
attribute float aFlat;

uniform vec2 uSize;

varying float vRelief;
varying float vWater;
varying float vForest;
varying float vFlat;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec2 vMapUv;

void main() {
  vRelief = aRelief;
  vWater = aWater;
  vForest = aForest;
  vFlat = aFlat;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vLocal = position;
  vMapUv = vec2(position.x / uSize.x + 0.5, position.z / uSize.y + 0.5);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const TERRAIN_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uTime;
uniform vec2 uSize;
uniform sampler2D uMask;
uniform float uFogOpacity;
uniform float uContours;

varying float vRelief;
varying float vWater;
varying float vForest;
varying float vFlat;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec2 vMapUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  // Hard clip to the rectangular frame â€“ the relief can never spill off the table.
  if (abs(vLocal.x) > uSize.x * 0.5 + 1e-4 || abs(vLocal.z) > uSize.y * 0.5 + 1e-4) discard;

  vec3 n = normalize(vNormalW);
  float slope = 1.0 - n.y;
  float h = vRelief;

  // ---- land palette
  vec3 sand   = vec3(0.82, 0.74, 0.52);
  vec3 grass  = vec3(0.60, 0.68, 0.42);
  vec3 forest = vec3(0.30, 0.45, 0.31);
  vec3 rock   = vec3(0.43, 0.47, 0.54);
  vec3 snow   = vec3(0.95, 0.97, 1.00);
  vec3 dirt   = vec3(0.66, 0.53, 0.35);

  vec3 land = mix(sand, grass, smoothstep(0.04, 0.2, h));
  float forestMask = vForest * smoothstep(0.12, 0.2, h) * (1.0 - smoothstep(0.5, 0.68, h)) * (1.0 - vFlat);
  land = mix(land, forest, forestMask * 0.9);
  land = mix(land, rock, smoothstep(0.5, 0.72, h));
  land = mix(land, rock * 0.9, smoothstep(0.35, 0.75, slope));
  land = mix(land, snow, smoothstep(0.8, 0.92, h) * (1.0 - smoothstep(0.55, 0.9, slope)));
  land = mix(land, dirt, vFlat * 0.75);

  // ---- golden topographic contours
  float v = h * uContours;
  float fw = max(fwidth(v), 1e-4);
  float minor = 1.0 - clamp(abs(fract(v - 0.5) - 0.5) / fw, 0.0, 1.0);
  float vm = v * 0.25;
  float fwm = max(fwidth(vm), 1e-4);
  float major = 1.0 - clamp(abs(fract(vm - 0.5) - 0.5) / (fwm * 1.6), 0.0, 1.0);
  float landMask = 1.0 - smoothstep(0.0, 0.06, vWater);
  vec3 gold = vec3(0.96, 0.77, 0.30);
  land = mix(land, gold, clamp(minor * 0.32 + major * 0.55, 0.0, 0.75) * landMask * smoothstep(0.03, 0.08, h));

  // ---- water: deep shimmering teal
  vec3 deepTeal = vec3(0.02, 0.22, 0.28);
  vec3 shallow  = vec3(0.14, 0.58, 0.58);
  vec3 water = mix(shallow, deepTeal, smoothstep(0.0, 0.7, vWater));
  float s1 = sin(vLocal.x * 95.0 + uTime * 1.7 + sin(vLocal.z * 40.0 + uTime) * 1.5);
  float s2 = sin(vLocal.z * 80.0 - uTime * 1.3 + sin(vLocal.x * 33.0 - uTime * 0.7) * 2.0);
  float glint = pow(clamp(s1 * s2 * 0.5 + 0.5, 0.0, 1.0), 7.0);
  water += vec3(0.30, 0.52, 0.50) * glint * 0.55 + vec3(0.02, 0.05, 0.06) * (s1 * 0.5 + 0.5);

  vec3 col = mix(land, water, smoothstep(0.0, 0.05, vWater));

  // ---- stylised lighting + parchment tint
  vec3 L = normalize(vec3(-0.45, 0.8, 0.5));
  float diff = max(dot(n, L), 0.0);
  float light = 0.58 + 0.62 * diff;
  col *= light;
  col = mix(col, col * vec3(1.06, 0.97, 0.82), 0.4);
  float grain = hash21(floor(vLocal.xz * 900.0));
  col *= 0.97 + grain * 0.05;

  // ---- fog of war
  float revealed = texture2D(uMask, vMapUv).r;
  vec3 darkParchment = vec3(0.17, 0.125, 0.085) * (0.8 + 0.25 * grain) + vec3(0.1, 0.07, 0.04) * smoothstep(0.4, 0.9, light);
  col = mix(col, darkParchment, (1.0 - revealed) * uFogOpacity);

  // soft edge vignette
  vec2 e = (0.5 - abs(vLocal.xz / uSize));
  float edge = smoothstep(0.0, 0.05, min(e.x, e.y));
  col *= 0.82 + 0.18 * edge;

  gl_FragColor = vec4(col, 1.0);
}
`;

export const CLOUD_VERTEX = /* glsl */ `
uniform float uTime;
uniform vec2 uSize;
varying vec3 vLocal;
varying vec2 vMapUv;

void main() {
  vLocal = position;
  vMapUv = vec2(position.x / uSize.x + 0.5, position.z / uSize.y + 0.5);
  vec3 p = position;
  p.y += 0.014 + 0.006 * sin(position.x * 24.0 + uTime * 0.6) * cos(position.z * 21.0 - uTime * 0.5);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

export const CLOUD_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uTime;
uniform vec2 uSize;
uniform sampler2D uMask;
uniform float uFogOpacity;

varying vec3 vLocal;
varying vec2 vMapUv;

float hash(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 5; i++) {
    s += noise(p) * a;
    p = p * 2.02 + vec2(7.3, 1.7);
    a *= 0.5;
  }
  return s;
}

void main() {
  if (abs(vLocal.x) > uSize.x * 0.5 + 1e-4 || abs(vLocal.z) > uSize.y * 0.5 + 1e-4) discard;

  float revealed = texture2D(uMask, vMapUv).r;
  float unexplored = 1.0 - revealed;
  if (unexplored < 0.01) discard;

  vec2 p = vLocal.xz * 7.0;
  float t = uTime * 0.07;
  vec2 q = vec2(fbm(p + vec2(t, t * 0.6)), fbm(p + vec2(5.2 - t, 1.3 + t * 0.8)));
  float dens = fbm(p * 1.1 + q * 2.2 + vec2(t * 0.5, -t * 0.4));
  dens = smoothstep(0.28, 0.82, dens);

  vec3 mistLow  = vec3(0.34, 0.37, 0.50);
  vec3 mistHigh = vec3(0.78, 0.80, 0.90);
  vec3 col = mix(mistLow, mistHigh, dens);
  // arcane violet shimmer on the boundary of the revealed area
  float rim = smoothstep(0.0, 0.45, revealed) * (1.0 - smoothstep(0.45, 0.95, revealed));
  col += vec3(0.35, 0.22, 0.65) * rim * (0.35 + 0.4 * sin(uTime * 1.4 + dens * 6.0));
  col += vec3(0.10, 0.07, 0.18) * (1.0 - dens) * 0.4;

  float alpha = unexplored * uFogOpacity * (0.62 + 0.38 * dens);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.97));
}
`;

