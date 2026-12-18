/**
 * diceShaders.ts — custom GLSL for the Misty Realms arcane dice.
 *
 *  1. Gothic Purple Lightning Nebula Core  (ray-marched swirling plasma + branching veins)
 *  2. Hologram Projection (additive CanvasTexture plane, scanlines, chromatic edge, fade-in beam)
 *  3. Impact Rune Shockwave Ring (gold = crit, crimson = fail, cyan/violet = normal / secret)
 *  4. Soft additive particle sprites (sparks, embers, smoke)
 */
import * as THREE from 'three';

type UniformMap = { [uniform: string]: THREE.IUniform };

/* -------------------------------------------------------------------------- */
/* 1. Nebula core                                                              */
/* -------------------------------------------------------------------------- */

export const nebulaCoreVertex = /* glsl */ `
  varying vec3 vObjPos;
  varying vec3 vObjCam;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vObjPos = position;
    vObjCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const nebulaCoreFragment = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uChaos;     // 0 calm .. 1 violent (tumbling)
  uniform float uSettle;    // 0..1 once settled
  uniform float uFlash;     // impact flash
  uniform float uSeed;
  uniform float uRadius;    // object-space radius of the core sphere

  varying vec3 vObjPos;
  varying vec3 vObjCam;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i);
    float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
    return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
               mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
  }

  float fbm(vec3 p) {
    float a = 0.5;
    float s = 0.0;
    for (int i = 0; i < 4; i++) {
      s += a * noise3(p);
      p = p * 2.03 + vec3(17.1, 3.7, 9.2);
      a *= 0.5;
    }
    return s;
  }

  vec3 swirl(vec3 p, float t) {
    float r = length(p.xz);
    float ang = t * 0.35 + 2.4 * (1.0 - smoothstep(0.0, 1.0, r));
    float c = cos(ang);
    float s = sin(ang);
    return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
  }

  void main() {
    // ---- ray through the core sphere (object space, unit sphere coordinates) ----
    vec3 ro = vObjPos / uRadius;
    vec3 rd = normalize(vObjPos - vObjCam);
    float b = dot(ro, rd);
    float c = dot(ro, ro) - 1.0;
    float h = sqrt(max(b * b - c, 0.0));
    float tFar = max(-b + h, 0.0);

    const int STEPS = 14;
    float dt = tFar / float(STEPS);

    float t = uTime * (1.0 + uChaos * 2.5) + uSeed * 13.0;
    float flick = mix(1.0, 0.45 + 1.9 * hash11(floor(uTime * 26.0) + uSeed), uChaos);
    float jitter = hash13(vec3(gl_FragCoord.xy, uTime));

    vec3 acc = vec3(0.0);
    float glowAcc = 0.0;

    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * (float(i) + jitter) * dt;
      float r = length(p);
      vec3 dir = p / max(r, 1e-3);
      vec3 q = swirl(p, t * 0.6);

      // cosmic plasma
      float cloud = fbm(q * 2.2 + vec3(0.0, t * 0.08, 0.0));
      // radial branching veins: low frequency along radius -> ridges radiate outward
      float nr = fbm(dir * 3.6 + vec3(r * 1.3) + cloud * 0.8 + t * 0.04);
      float veinR = pow(1.0 - abs(nr * 2.0 - 1.0), 9.0);
      // fine twisting tendrils
      float ns = noise3(q * 6.5 + cloud * 1.6 - t * 0.15);
      float veinS = pow(1.0 - abs(ns * 2.0 - 1.0), 14.0);
      float veins = max(veinR, veinS * 0.65);

      // dark vortex in the middle, plasma + veins toward the shell
      float voidMask = smoothstep(0.08, 0.62, r);
      float shellMask = smoothstep(0.30, 0.98, r);

      float plasma = pow(cloud, 2.2) * 1.5 * shellMask;
      vec3 plasmaCol = mix(vec3(0.10, 0.02, 0.30), vec3(0.50, 0.12, 0.85), cloud) * plasma;

      float pulse = 0.75 + 0.25 * sin(t * 2.0 + r * 9.0);
      vec3 veinCol = mix(vec3(0.75, 0.15, 1.0), vec3(1.0, 0.55, 1.0), veinR) * veins * voidMask * pulse;
      // hot white filaments in chaos mode
      veinCol += vec3(0.9, 0.8, 1.0) * pow(veins, 3.0) * uChaos * 0.9 * voidMask;

      acc += (plasmaCol + veinCol * 1.6 * flick) * dt * 3.2;
      glowAcc += veins * voidMask * dt;
    }

    // soft violet ember wisps drifting in the void
    float starfield = pow(hash13(floor(ro * 40.0 + rd * 2.0)), 40.0) * 0.8;
    acc += vec3(0.7, 0.4, 1.0) * starfield * 0.4;

    // deep void base colour
    vec3 base = vec3(0.020, 0.004, 0.055);
    vec3 col = base + acc;

    // fresnel rim glow
    float fres = pow(1.0 - max(dot(normalize(vNormalW), normalize(vViewDir)), 0.0), 2.6);
    col += vec3(0.62, 0.18, 1.0) * fres * (0.55 + 0.7 * uChaos + 0.25 * uSettle);

    // impact flash and gentle breathing once settled
    col += vec3(0.8, 0.45, 1.0) * uFlash * (0.25 + 0.6 * fres);
    col *= 1.0 + 0.12 * sin(uTime * 1.7) * uSettle;

    gl_FragColor = vec4(col, 0.94);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface NebulaUniforms extends UniformMap {
  uTime: THREE.IUniform<number>;
  uChaos: THREE.IUniform<number>;
  uSettle: THREE.IUniform<number>;
  uFlash: THREE.IUniform<number>;
  uSeed: THREE.IUniform<number>;
  uRadius: THREE.IUniform<number>;
}

export function createNebulaUniforms(radius: number, seed = 0): NebulaUniforms {
  return {
    uTime: { value: 0 },
    uChaos: { value: 1 },
    uSettle: { value: 0 },
    uFlash: { value: 0 },
    uSeed: { value: seed },
    uRadius: { value: radius },
  };
}

/* -------------------------------------------------------------------------- */
/* 2. Hologram projection (+ beam)                                             */
/* -------------------------------------------------------------------------- */

export const hologramVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const hologramFragment = /* glsl */ `
  precision highp float;

  uniform sampler2D uTex;
  uniform float uTime;
  uniform float uReveal;     // 0..1 materialise
  uniform float uOpacity;
  uniform float uGlitch;     // 0..1 instability
  uniform vec3 uTintA;       // violet
  uniform vec3 uTintB;       // gold
  uniform vec2 uUvScale;
  uniform vec2 uUvOffset;

  varying vec2 vUv;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  void main() {
    // horizontal glitch tear
    float band = floor(vUv.y * 24.0 + uTime * 3.0);
    float tear = (hash11(band + floor(uTime * 12.0)) - 0.5) * 0.02 * uGlitch;
    vec2 base = vUv + vec2(tear, 0.0);
    vec2 uv = base * uUvScale + uUvOffset;

    float ca = 0.0035 + 0.01 * uGlitch;
    vec4 tr = texture2D(uTex, uv + vec2(ca, 0.0));
    vec4 tg = texture2D(uTex, uv);
    vec4 tb = texture2D(uTex, uv - vec2(ca, 0.0));

    float a = tg.a;
    // colour detail (emoji) via luminance; plain white text -> 1.0
    float lum = dot(tg.rgb / max(a, 0.001), vec3(0.3, 0.59, 0.11));
    float core = smoothstep(0.55, 0.92, a) * mix(0.55, 1.0, lum);
    float halo = a * 0.55;

    // chromatic fringe: where the shifted samples disagree
    vec3 fringe = max(vec3(tr.a, tg.a, tb.a) - vec3(a), 0.0);
    fringe += max(vec3(a) - vec3(tr.a, tg.a, tb.a), 0.0) * vec3(0.4, 0.2, 0.6);

    // violet -> gold shimmering gradient
    float shimmer = 0.5 + 0.5 * sin(vUv.x * 9.0 + vUv.y * 6.0 - uTime * 2.2);
    float g = clamp(vUv.y * 0.85 + shimmer * 0.35 - 0.1, 0.0, 1.0);
    vec3 grad = mix(uTintA, uTintB, g);

    // scanlines + slow rolling bar
    float scan = 0.80 + 0.20 * sin(vUv.y * 260.0 - uTime * 7.0);
    float bar = 0.25 * (1.0 - smoothstep(0.0, 0.06, abs(fract(vUv.y - uTime * 0.18) - 0.5) * 2.0 - 0.9));

    // fade-in: sweeping reveal from the bottom up with a hot leading edge
    float front = uReveal * 1.35 - vUv.y * 0.35;
    float reveal = smoothstep(0.0, 0.18, front);
    float edge = smoothstep(0.0, 0.1, front) * (1.0 - smoothstep(0.1, 0.3, front));

    float flicker = 0.93 + 0.07 * sin(uTime * 41.0) + uGlitch * 0.25 * (hash11(floor(uTime * 30.0)) - 0.5);

    vec3 col = grad * (core * 1.7 + halo * 0.9) + fringe * vec3(1.0, 0.5, 1.2) * 1.4;
    col += vec3(1.0, 0.95, 0.85) * core * 0.35;          // hot white core
    col += vec3(1.0, 0.8, 1.0) * edge * (core + halo);   // reveal sweep
    float alpha = (core + halo + fringe.r + fringe.b) * (scan + bar) * reveal * flicker * uOpacity;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface HologramUniforms extends UniformMap {
  uTex: THREE.IUniform<THREE.Texture | null>;
  uTime: THREE.IUniform<number>;
  uReveal: THREE.IUniform<number>;
  uOpacity: THREE.IUniform<number>;
  uGlitch: THREE.IUniform<number>;
  uTintA: THREE.IUniform<THREE.Color>;
  uTintB: THREE.IUniform<THREE.Color>;
  uUvScale: THREE.IUniform<THREE.Vector2>;
  uUvOffset: THREE.IUniform<THREE.Vector2>;
}

export function createHologramUniforms(texture: THREE.Texture | null): HologramUniforms {
  return {
    uTex: { value: texture },
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uOpacity: { value: 1 },
    uGlitch: { value: 0 },
    uTintA: { value: new THREE.Color(0.62, 0.3, 1.0) },
    uTintB: { value: new THREE.Color(1.0, 0.78, 0.32) },
    uUvScale: { value: new THREE.Vector2(1, 1) },
    uUvOffset: { value: new THREE.Vector2(0, 0) },
  };
}

/** Light-beam that "projects" the hologram out of the crystal. */
export const beamFragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float along = vUv.y;                       // 0 bottom (crystal) .. 1 top (label)
    float fade = smoothstep(0.0, 0.18, along) * (1.0 - smoothstep(0.75, 1.0, along));
    float streak = 0.55 + 0.45 * sin(vUv.x * 40.0 + along * 18.0 - uTime * 5.0);
    float rise = smoothstep(along - 0.2, along, uReveal * 1.2);
    float a = fade * streak * rise * 0.22;
    gl_FragColor = vec4(uColor * (0.8 + 0.6 * (1.0 - along)), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface BeamUniforms extends UniformMap {
  uTime: THREE.IUniform<number>;
  uReveal: THREE.IUniform<number>;
  uColor: THREE.IUniform<THREE.Color>;
}

export function createBeamUniforms(): BeamUniforms {
  return {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uColor: { value: new THREE.Color(0.7, 0.35, 1.0) },
  };
}

/* -------------------------------------------------------------------------- */
/* 3. Impact rune shockwave ring                                               */
/* -------------------------------------------------------------------------- */

export const runeRingVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const runeRingFragment = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uProgress;     // 0..1 expansion (shockwave mode)
  uniform float uPersistent;   // 1 => steady pulsing ring beneath a levitating die
  uniform float uIntensity;
  uniform float uRunes;        // number of rune cells around the ring
  uniform vec3 uColor;         // main tint
  uniform vec3 uColor2;        // secondary tint

  varying vec2 vUv;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  // distance-ish stroke helpers
  float band(float d, float w) { return 1.0 - smoothstep(0.0, w, abs(d)); }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float ang = atan(p.y, p.x);
    float TAU = 6.2831853;

    float prog = clamp(uProgress, 0.0, 1.0);
    float eased = 1.0 - pow(1.0 - prog, 3.0);

    float radius = mix(0.14 + 0.0 * prog, 0.94, eased);
    radius = mix(radius, 0.78 + 0.02 * sin(uTime * 2.4), uPersistent);

    float width = mix(0.085 * (1.0 - prog) + 0.018, 0.02 + 0.006 * sin(uTime * 3.0), uPersistent);

    float ring = band(r - radius, width);
    float glowRing = band(r - radius, width * 4.0) * 0.35;

    // rune ticks riding the ring: each cell gets a pseudo-random glyph-like pattern
    float spin = uTime * mix(0.4, 0.15, uPersistent);
    float cellF = (ang / TAU + 0.5 + spin * 0.1) * uRunes;
    float cell = floor(cellF);
    float cf = fract(cellF);
    float rnd = hash11(cell * 7.13);
    float stave = (1.0 - smoothstep(0.0, 0.08, abs(cf - 0.5))) * step(0.35, rnd);
    float diag = (1.0 - smoothstep(0.0, 0.07, abs((cf - 0.5) - (rnd - 0.5) * 0.9 * ((r - radius) / (width * 5.0 + 0.001))))) * step(rnd, 0.75);
    float runeBand = 1.0 - smoothstep(width * 1.6, width * 5.5, abs(r - radius + width * 3.2));
    float runes = (stave + diag * 0.9) * runeBand * step(0.2, hash11(cell * 3.7 + 1.0));

    // inner decorative circles (persistent seal)
    float inner1 = band(r - radius * 0.66, 0.006) * uPersistent;
    float inner2 = band(r - radius * 0.52, 0.004) * uPersistent;
    float star = 0.0;
    if (uPersistent > 0.5) {
      float k = abs(fract(ang / TAU * 5.0 - uTime * 0.05) - 0.5) * 2.0;
      float pent = band((r * (0.55 + 0.45 * k)) - radius * 0.55, 0.01);
      star = pent * (1.0 - smoothstep(radius * 0.5, radius * 0.7, r)) * 0.9;
    }

    float fade = mix(pow(1.0 - prog, 1.2), 1.0, uPersistent);
    float edgeFade = 1.0 - smoothstep(0.86, 1.0, r);
    float inside = smoothstep(0.0, 0.2, r);

    float strength = (ring + glowRing + runes * 0.9 + inner1 + inner2 + star) * fade * edgeFade * inside;
    float hue = clamp(0.5 + 0.5 * sin(ang * 3.0 + uTime * 1.3), 0.0, 1.0);
    vec3 tint = mix(uColor, uColor2, hue * 0.7 + runes * 0.3);
    vec3 col = tint * (1.0 + ring * 1.2) + vec3(1.0) * ring * 0.35;

    gl_FragColor = vec4(col, clamp(strength * uIntensity, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface RuneRingUniforms extends UniformMap {
  uTime: THREE.IUniform<number>;
  uProgress: THREE.IUniform<number>;
  uPersistent: THREE.IUniform<number>;
  uIntensity: THREE.IUniform<number>;
  uRunes: THREE.IUniform<number>;
  uColor: THREE.IUniform<THREE.Color>;
  uColor2: THREE.IUniform<THREE.Color>;
}

export type RingTone = 'gold' | 'crimson' | 'arcane' | 'violet';

export const RING_TONE_COLORS: Readonly<Record<RingTone, readonly [THREE.Color, THREE.Color]>> = {
  gold: [new THREE.Color(1.0, 0.72, 0.16), new THREE.Color(1.0, 0.95, 0.55)],
  crimson: [new THREE.Color(1.0, 0.05, 0.1), new THREE.Color(1.0, 0.4, 0.25)],
  arcane: [new THREE.Color(0.2, 0.85, 1.0), new THREE.Color(0.6, 0.35, 1.0)],
  violet: [new THREE.Color(0.65, 0.2, 1.0), new THREE.Color(1.0, 0.35, 0.95)],
};

export function createRuneRingUniforms(tone: RingTone = 'arcane'): RuneRingUniforms {
  const [c1, c2] = RING_TONE_COLORS[tone];
  return {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uPersistent: { value: 0 },
    uIntensity: { value: 1 },
    uRunes: { value: 28 },
    uColor: { value: c1.clone() },
    uColor2: { value: c2.clone() },
  };
}

export function setRuneRingTone(u: RuneRingUniforms, tone: RingTone): void {
  const [c1, c2] = RING_TONE_COLORS[tone];
  u.uColor.value.copy(c1);
  u.uColor2.value.copy(c2);
}

/* -------------------------------------------------------------------------- */
/* 4. Particles                                                                */
/* -------------------------------------------------------------------------- */

export const particleVertex = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  uniform float uScale;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = max(aSize * uScale / max(-mv.z, 0.01), 0.0);
    gl_Position = projectionMatrix * mv;
  }
`;

export const particleFragment = /* glsl */ `
  precision highp float;
  uniform float uStar;   // 1 => four-point sparkle, 0 => round soft dot
  uniform float uSoft;   // 1 => very soft smoke puff
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float d = length(c);
    float disc = 1.0 - smoothstep(mix(0.0, -0.4, uSoft), 1.0, d);
    float spark = max(0.0, 1.0 - abs(c.x) * 6.0) * (1.0 - abs(c.y)) + max(0.0, 1.0 - abs(c.y) * 6.0) * (1.0 - abs(c.x));
    float core = 1.0 - smoothstep(0.0, 0.35, d);
    float shape = mix(disc * disc, max(spark, core), uStar);
    float a = shape * vAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vColor, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface ParticleUniforms extends UniformMap {
  uScale: THREE.IUniform<number>;
  uStar: THREE.IUniform<number>;
  uSoft: THREE.IUniform<number>;
}

export function createParticleUniforms(star: boolean, soft: boolean): ParticleUniforms {
  return {
    uScale: { value: 800 },
    uStar: { value: star ? 1 : 0 },
    uSoft: { value: soft ? 1 : 0 },
  };
}
