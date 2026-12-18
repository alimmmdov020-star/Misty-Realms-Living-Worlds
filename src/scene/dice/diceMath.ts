/**
 * diceMath.ts — Misty Realms: Living Worlds
 *
 * Pure math for the arcane dice engine:
 *  - exact face-up landing quaternion solvers for the D6 (1..6) and D20 (1..20)
 *  - dodecahedral "holo die" landing orientation
 *  - deterministic multi-bounce table-toss curve with damped rebounds,
 *    angular deceleration and exact table-surface clamping.
 *
 * Conventions (world space, metres):
 *  +Y is up, the camera sits on the +Z side of the table looking toward -Z.
 *  A face that lands "upright toward the viewer" has its text-up vector pointing to -Z.
 */
import * as THREE from 'three';

/* -------------------------------------------------------------------------- */
/* Constants & small helpers                                                   */
/* -------------------------------------------------------------------------- */

/** Oak tavern table top surface height. */
export const TABLE_Y = 0.91;

export type Vec3Tuple = readonly [number, number, number];
export type DieKind = 'd6' | 'd20' | 'custom-holo';

export const PHI = (1 + Math.sqrt(5)) / 2;

/** Physical dimensions of each die (metres). */
export const D6_SIZE = 0.062;
export const D20_RADIUS = 0.048;
export const HOLO_RADIUS = 0.052;
/** Radius of the gold vertex studs on the D20 (also the D20 rest padding). */
export const D20_STUD_RADIUS = D20_RADIUS * 0.055;
/** Radius of the D20 edge ribs. */
export const D20_RIB_RADIUS = D20_RADIUS * 0.028;
/** How far the D6 gold brackets protrude from the body faces. */
export const D6_BRACKET_PROTRUSION = 0.0015;

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
export function clamp01(v: number): number {
  return clamp(v, 0, 1);
}
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/** Deterministic PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a string hash — handy for seeding with arbitrary labels. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/* -------------------------------------------------------------------------- */
/* Face frames & the generic "face up" quaternion solver                       */
/* -------------------------------------------------------------------------- */

export interface FaceFrame {
  /** Outward unit normal in object space. */
  readonly normal: THREE.Vector3;
  /** Unit vector in the face plane pointing to the "top" of the printed numeral. */
  readonly up: THREE.Vector3;
  /** Unit vector in the face plane pointing to the right of the numeral (up × normal). */
  readonly right: THREE.Vector3;
}

const WORLD_X = new THREE.Vector3(1, 0, 0);
const WORLD_Y = new THREE.Vector3(0, 1, 0);
/** Where numeral "up" ends up once landed: away from the camera (-Z). */
const WORLD_TEXT_UP = new THREE.Vector3(0, 0, -1);

const _objBasis = new THREE.Matrix4();
const _worldBasis = new THREE.Matrix4();
const _yawQ = new THREE.Quaternion();

export function makeFaceFrame(normal: THREE.Vector3, up: THREE.Vector3): FaceFrame {
  const n = normal.clone().normalize();
  const u = up.clone().sub(n.clone().multiplyScalar(up.dot(n))).normalize();
  const r = new THREE.Vector3().crossVectors(u, n).normalize();
  return { normal: n, up: u, right: r };
}

/**
 * Exact quaternion that rotates the die so that `frame.normal` points to +Y and
 * `frame.up` points to -Z (numerals read upright from the camera side).
 * Solved as M = B · Aᵀ where A = [right up normal] (object basis) and
 * B = [+X  -Z  +Y] (world basis).
 */
export function faceUpQuaternion(frame: FaceFrame, yaw = 0, out: THREE.Quaternion = new THREE.Quaternion()): THREE.Quaternion {
  _objBasis.makeBasis(frame.right, frame.up, frame.normal);
  _worldBasis.makeBasis(WORLD_X, WORLD_TEXT_UP, WORLD_Y);
  _worldBasis.multiply(_objBasis.transpose());
  out.setFromRotationMatrix(_worldBasis);
  if (yaw !== 0) out.premultiply(_yawQ.setFromAxisAngle(WORLD_Y, yaw));
  return out;
}

/* -------------------------------------------------------------------------- */
/* D6                                                                          */
/* -------------------------------------------------------------------------- */

export type D6Value = 1 | 2 | 3 | 4 | 5 | 6;

/** Opposite faces sum to 7. Right-handed (1-2-3 counter-clockwise around a corner). */
export const D6_FACE_FRAMES: Readonly<Record<D6Value, FaceFrame>> = {
  1: makeFaceFrame(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)),
  2: makeFaceFrame(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)),
  3: makeFaceFrame(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)),
  4: makeFaceFrame(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)),
  5: makeFaceFrame(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)),
  6: makeFaceFrame(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1)),
};

export const D6_VALUES: readonly D6Value[] = [1, 2, 3, 4, 5, 6];

/**
 * THE exact D6 landing table: result 1..6 -> quaternion placing that face on +Y
 * (index 0 is unused so the table can be read with the rolled value directly).
 */
export const D6_LANDING_QUATERNION_TABLE: readonly THREE.Quaternion[] = [
  new THREE.Quaternion(),
  ...D6_VALUES.map((v) => faceUpQuaternion(D6_FACE_FRAMES[v])),
];

export function normalizeD6(result: number): D6Value {
  return clamp(Math.round(Number.isFinite(result) ? result : 1), 1, 6) as D6Value;
}

export function getD6LandingQuaternion(result: number, out: THREE.Quaternion = new THREE.Quaternion()): THREE.Quaternion {
  return out.copy(D6_LANDING_QUATERNION_TABLE[normalizeD6(result)]);
}

/** Verification helper: which D6 face is pointing up for orientation `q`? */
export function detectD6UpFace(q: THREE.Quaternion): D6Value {
  let best: D6Value = 1;
  let bestDot = -Infinity;
  const v = new THREE.Vector3();
  for (const value of D6_VALUES) {
    v.copy(D6_FACE_FRAMES[value].normal).applyQuaternion(q);
    if (v.y > bestDot) {
      bestDot = v.y;
      best = value;
    }
  }
  return best;
}

/* -------------------------------------------------------------------------- */
/* D20 — icosahedron                                                           */
/* -------------------------------------------------------------------------- */

/** Unit-circumradius icosahedron vertices. */
export const ICOSA_VERTICES: readonly THREE.Vector3[] = [
  [-1, PHI, 0],
  [1, PHI, 0],
  [-1, -PHI, 0],
  [1, -PHI, 0],
  [0, -1, PHI],
  [0, 1, PHI],
  [0, -1, -PHI],
  [0, 1, -PHI],
  [PHI, 0, -1],
  [PHI, 0, 1],
  [-PHI, 0, -1],
  [-PHI, 0, 1],
].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());

const ICOSA_TRIANGLES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];

export interface D20Face extends FaceFrame {
  readonly index: number;
  /** CCW (outward) vertex indices into ICOSA_VERTICES. The first vertex is the numeral apex. */
  readonly vertexIndices: readonly [number, number, number];
  /** Face centroid on the unit-circumradius icosahedron. */
  readonly centroid: THREE.Vector3;
  /** The number engraved on this triangle (1..20). */
  readonly number: number;
}

function buildD20Faces(): readonly D20Face[] {
  const raw = ICOSA_TRIANGLES.map((tri, index) => {
    let [a, b, c] = tri;
    const va = ICOSA_VERTICES[a];
    const vb = ICOSA_VERTICES[b];
    const vc = ICOSA_VERTICES[c];
    const centroid = new THREE.Vector3().add(va).add(vb).add(vc).divideScalar(3);
    let normal = new THREE.Vector3().subVectors(vb, va).cross(new THREE.Vector3().subVectors(vc, va)).normalize();
    if (normal.dot(centroid) < 0) {
      [b, c] = [c, b];
      normal = normal.negate();
    }
    return { index, tri: [a, b, c] as [number, number, number], centroid, normal };
  });

  // Opposite faces sum to 21 (1↔20, 2↔19, ...).
  const numbers = new Array<number>(raw.length).fill(0);
  let k = 0;
  for (let i = 0; i < raw.length; i++) {
    if (numbers[i] !== 0) continue;
    let opposite = -1;
    for (let j = 0; j < raw.length; j++) {
      if (j !== i && numbers[j] === 0 && raw[i].normal.dot(raw[j].normal) < -0.999) {
        opposite = j;
        break;
      }
    }
    numbers[i] = k + 1;
    if (opposite >= 0) numbers[opposite] = 20 - k;
    k++;
  }

  return raw.map((f) => {
    const apex = ICOSA_VERTICES[f.tri[0]].clone().sub(f.centroid);
    const frame = makeFaceFrame(f.normal, apex);
    return {
      ...frame,
      index: f.index,
      vertexIndices: f.tri,
      centroid: f.centroid,
      number: numbers[f.index],
    };
  });
}

export const D20_FACES: readonly D20Face[] = buildD20Faces();

/** number (1..20) -> face. Index 0 unused. */
export const D20_FACE_BY_NUMBER: readonly D20Face[] = (() => {
  const table: D20Face[] = new Array<D20Face>(21);
  for (const f of D20_FACES) table[f.number] = f;
  return table;
})();

/** Inradius / circumradius of an icosahedron (and dodecahedron). */
export const POLYHEDRON_INRADIUS_RATIO = D20_FACES[0].centroid.length();

export function normalizeD20(result: number): number {
  return clamp(Math.round(Number.isFinite(result) ? result : 1), 1, 20);
}

/** Exact face normal of triangle `result` (object space, unit). */
export function getD20FaceNormal(result: number, out: THREE.Vector3 = new THREE.Vector3()): THREE.Vector3 {
  return out.copy(D20_FACE_BY_NUMBER[normalizeD20(result)].normal);
}

const D20_QUATERNION_CACHE: Array<THREE.Quaternion | undefined> = new Array<THREE.Quaternion | undefined>(21);

/** Exact 20-face solver: triangle `result` faces +Y, apex toward -Z (upright for the viewer). */
export function getD20LandingQuaternion(result: number, out: THREE.Quaternion = new THREE.Quaternion()): THREE.Quaternion {
  const n = normalizeD20(result);
  let q = D20_QUATERNION_CACHE[n];
  if (!q) {
    q = faceUpQuaternion(D20_FACE_BY_NUMBER[n]);
    D20_QUATERNION_CACHE[n] = q;
  }
  return out.copy(q);
}

/** Verification helper: which D20 number is pointing up for orientation `q`? */
export function detectD20UpFace(q: THREE.Quaternion): number {
  let best = 1;
  let bestDot = -Infinity;
  const v = new THREE.Vector3();
  for (const f of D20_FACES) {
    v.copy(f.normal).applyQuaternion(q);
    if (v.y > bestDot) {
      bestDot = v.y;
      best = f.number;
    }
  }
  return best;
}

/* -------------------------------------------------------------------------- */
/* Holo die — dodecahedron                                                     */
/* -------------------------------------------------------------------------- */

const R_INV = 1 / PHI;

/** Unit-circumradius dodecahedron vertices (same layout as THREE.DodecahedronGeometry). */
export const DODECA_VERTICES: readonly THREE.Vector3[] = [
  [-1, -1, -1], [-1, -1, 1], [-1, 1, -1], [-1, 1, 1],
  [1, -1, -1], [1, -1, 1], [1, 1, -1], [1, 1, 1],
  [0, -R_INV, -PHI], [0, -R_INV, PHI], [0, R_INV, -PHI], [0, R_INV, PHI],
  [-R_INV, -PHI, 0], [-R_INV, PHI, 0], [R_INV, -PHI, 0], [R_INV, PHI, 0],
  [-PHI, 0, -R_INV], [-PHI, 0, R_INV], [PHI, 0, -R_INV], [PHI, 0, R_INV],
].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());

/** The 12 pentagonal face normals of the dodecahedron. */
export const DODECA_FACE_NORMALS: readonly THREE.Vector3[] = (() => {
  const out: THREE.Vector3[] = [];
  for (const s1 of [-1, 1]) {
    for (const s2 of [-1, 1]) {
      out.push(new THREE.Vector3(s1, 0, s2 * PHI).normalize());
      out.push(new THREE.Vector3(0, s1 * PHI, s2).normalize());
      out.push(new THREE.Vector3(s1 * PHI, s2, 0).normalize());
    }
  }
  return out;
})();

/** A pentagonal face rests on the table; (1,0,φ) face with +Y as its in-plane up reference. */
export const HOLO_LANDING_FRAME: FaceFrame = makeFaceFrame(DODECA_FACE_NORMALS[0], new THREE.Vector3(0, 1, 0));

export function getHoloLandingQuaternion(out: THREE.Quaternion = new THREE.Quaternion()): THREE.Quaternion {
  return faceUpQuaternion(HOLO_LANDING_FRAME, 0, out);
}

/* -------------------------------------------------------------------------- */
/* Body profiles used by the table collision clamp                             */
/* -------------------------------------------------------------------------- */

export interface TossBodyProfile {
  /** Convex hull support points in object space (metres). */
  readonly hull: readonly THREE.Vector3[];
  /** Extra clearance added below the hull (stud / bracket protrusion). */
  readonly padding: number;
}

const PROFILE_CACHE = new Map<DieKind, TossBodyProfile>();

export function getBodyProfile(kind: DieKind): TossBodyProfile {
  const cached = PROFILE_CACHE.get(kind);
  if (cached) return cached;
  let profile: TossBodyProfile;
  if (kind === 'd6') {
    const h = D6_SIZE / 2 + D6_BRACKET_PROTRUSION;
    const hull: THREE.Vector3[] = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) hull.push(new THREE.Vector3(x * h, y * h, z * h));
    profile = { hull, padding: 0 };
  } else if (kind === 'd20') {
    profile = { hull: ICOSA_VERTICES.map((v) => v.clone().multiplyScalar(D20_RADIUS)), padding: D20_STUD_RADIUS };
  } else {
    profile = { hull: DODECA_VERTICES.map((v) => v.clone().multiplyScalar(HOLO_RADIUS)), padding: 0.0012 };
  }
  PROFILE_CACHE.set(kind, profile);
  return profile;
}

const _sv = new THREE.Vector3();
function supportHeight(profile: TossBodyProfile, q: THREE.Quaternion): number {
  let lowest = 0;
  for (const p of profile.hull) {
    _sv.copy(p).applyQuaternion(q);
    if (-_sv.y > lowest) lowest = -_sv.y;
  }
  return lowest + profile.padding;
}

/** Height of the body centre above the table when resting in orientation `q`. */
export function restingCentreHeight(profile: TossBodyProfile, q: THREE.Quaternion): number {
  return supportHeight(profile, q);
}

/* -------------------------------------------------------------------------- */
/* Table toss physics curve                                                    */
/* -------------------------------------------------------------------------- */

/** Relative durations of: flight, rebound 1, rebound 2, rebound 3 (then the final slide/settle). */
const FLIGHT_WEIGHTS = [1.0, 0.56, 0.31, 0.17] as const;
const SETTLE_WEIGHT = 0.5;
const WEIGHT_TOTAL = FLIGHT_WEIGHTS.reduce((a, b) => a + b, 0) + SETTLE_WEIGHT;

/** Progress (0..1) at which the die strikes the table, for each bounce. */
export const TOSS_IMPACT_TIMES: readonly number[] = (() => {
  const times: number[] = [];
  let acc = 0;
  for (const w of FLIGHT_WEIGHTS) {
    acc += w;
    times.push(acc / WEIGHT_TOTAL);
  }
  return times;
})();

/** Relative impact energy of each bounce (restitution² cascade). */
export const TOSS_IMPACT_STRENGTH: readonly number[] = [1, 0.55, 0.3, 0.16];

/** Rebound apex heights above the resting height (metres). */
const REBOUND_APEX = [0.082, 0.026, 0.0082] as const;

export interface DiceTossState {
  /** Body centre position in world space. */
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  /** 0..1 progress used for this sample. */
  progress: number;
  /** Number of table impacts that have already happened. */
  bounceIndex: number;
  /** 0..1 impact pulse that decays right after each strike. */
  impact: number;
  /** True once the die is in contact with the table (or resting on it). */
  grounded: boolean;
  settled: boolean;
}

export function createTossState(): DiceTossState {
  return {
    position: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(),
    progress: 0,
    bounceIndex: 0,
    impact: 0,
    grounded: false,
    settled: false,
  };
}

const _axis1 = new THREE.Vector3();
const _axis2 = new THREE.Vector3();
const _axisW = new THREE.Vector3();
const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
const _qw = new THREE.Quaternion();

function randomUnitVector(rand: () => number, out: THREE.Vector3): THREE.Vector3 {
  const z = rand() * 2 - 1;
  const a = rand() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return out.set(r * Math.cos(a), z, r * Math.sin(a)).normalize();
}

/**
 * Samples the dice toss at `progress` ∈ [0,1].
 *
 *  - parabolic flight from `startPos` to the first table strike
 *  - three damped parabolic rebounds (apex heights fall off with restitution²)
 *  - angular velocity decelerates to zero, composed of two spin axes + a settle wobble
 *  - the centre is clamped so the *lowest hull point* never sinks below the table surface
 *    (`landPos[1]`, 0.91 by default)
 *  - at progress 1 the quaternion equals `targetQuat` exactly (face up)
 */
export function sampleDiceTossState(
  progress: number,
  seed: number,
  targetQuat: THREE.Quaternion,
  startPos: Vec3Tuple,
  landPos: Vec3Tuple,
  body: TossBodyProfile = getBodyProfile('d6'),
  out: DiceTossState = createTossState(),
): DiceTossState {
  const p = clamp01(progress);
  const rand = mulberry32(seed);

  const surface = landPos[1];
  const restY = surface + supportHeight(body, targetQuat);

  // ---- seeded parameters (fixed draw order => deterministic) ----
  const latAmp = (rand() - 0.5) * 0.35;
  randomUnitVector(rand, _axis1);
  randomUnitVector(rand, _axis2);
  const spin1 = (2.5 + rand() * 1.5) * Math.PI * 2 * (rand() < 0.5 ? -1 : 1);
  const spin2 = (1 + rand()) * Math.PI * 2 * (rand() < 0.5 ? -1 : 1);
  const launchHump = 0.11 + rand() * 0.06;
  const reboundScale = 0.85 + rand() * 0.3;
  const wobbleAmp = 0.05 + rand() * 0.04;
  const wobbleAngle = rand() * Math.PI * 2;

  // ---- horizontal travel: fast early, decelerating (surface friction) ----
  const s = 1 - Math.pow(1 - p, 2.4);
  const dx = landPos[0] - startPos[0];
  const dz = landPos[2] - startPos[2];
  const len = Math.hypot(dx, dz) || 1;
  const lat = latAmp * Math.sin(Math.PI * s) * (1 - s);
  const x = startPos[0] + dx * s + (-dz / len) * lat;
  const z = startPos[2] + dz * s + (dx / len) * lat;

  // ---- vertical: damped parabolic arcs ----
  const t0 = TOSS_IMPACT_TIMES[0];
  let y: number;
  let bounceIndex = 0;
  for (const t of TOSS_IMPACT_TIMES) if (p >= t) bounceIndex++;

  if (p < t0) {
    const u = p / t0;
    const y0 = Math.max(startPos[1], restY);
    y = restY + (y0 - restY) * (1 - u) + launchHump * 4 * u * (1 - u);
  } else if (p < TOSS_IMPACT_TIMES[3]) {
    let k = 1;
    while (k < 3 && p >= TOSS_IMPACT_TIMES[k]) k++;
    const a = TOSS_IMPACT_TIMES[k - 1];
    const b = TOSS_IMPACT_TIMES[k];
    const u = (p - a) / (b - a);
    y = restY + REBOUND_APEX[k - 1] * reboundScale * 4 * u * (1 - u);
  } else {
    y = restY;
  }

  // ---- angular motion: two decelerating spins + decaying settle wobble ----
  const tSpin = clamp01(p / 0.9);
  const decay1 = Math.pow(1 - tSpin, 2.2);
  const decay2 = Math.pow(1 - tSpin, 3);
  _qa.setFromAxisAngle(_axis1, spin1 * decay1);
  _qb.setFromAxisAngle(_axis2, spin2 * decay2);

  const q = out.quaternion.copy(targetQuat).premultiply(_qb).premultiply(_qa);

  const wobbleGate = smoothstep(TOSS_IMPACT_TIMES[2], TOSS_IMPACT_TIMES[3] + 0.02, p);
  if (wobbleGate > 0 && p < 1) {
    const w = wobbleAmp * wobbleGate * Math.pow(1 - p, 2.5) * Math.sin((p - TOSS_IMPACT_TIMES[2]) * 70);
    _axisW.set(Math.cos(wobbleAngle), 0, Math.sin(wobbleAngle));
    _qw.setFromAxisAngle(_axisW, w);
    q.premultiply(_qw);
  }

  // ---- table clamp: lowest hull point can never go under the surface ----
  const minY = surface + supportHeight(body, q);
  if (y < minY) y = minY;

  // ---- impact pulse ----
  let impact = 0;
  for (let i = 0; i < TOSS_IMPACT_TIMES.length; i++) {
    const dt = p - TOSS_IMPACT_TIMES[i];
    if (dt >= 0) impact += TOSS_IMPACT_STRENGTH[i] * Math.exp(-dt / 0.025);
  }

  out.position.set(x, y, z);
  out.progress = p;
  out.bounceIndex = bounceIndex;
  out.impact = Math.min(1, impact);
  out.grounded = p >= t0 && y <= minY + 1e-4;
  out.settled = p >= 1;

  if (p >= 1) {
    out.position.set(landPos[0], restY, landPos[2]);
    out.quaternion.copy(targetQuat);
    out.impact = 0;
    out.grounded = true;
  }
  return out;
}

/** Convenience: landing quaternion for any die kind. */
export function getLandingQuaternion(kind: DieKind, result: number, out: THREE.Quaternion = new THREE.Quaternion()): THREE.Quaternion {
  if (kind === 'd6') return getD6LandingQuaternion(result, out);
  if (kind === 'd20') return getD20LandingQuaternion(result, out);
  return getHoloLandingQuaternion(out);
}
