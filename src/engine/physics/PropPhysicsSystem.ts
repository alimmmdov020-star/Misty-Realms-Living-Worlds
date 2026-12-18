/**
 * PropPhysicsSystem.ts
 * ---------------------------------------------------------------------------
 * Lightweight, dependency-free rigid-body solver for interactive tavern props
 * (`chair`, `mug`, `barrel`, `candlestick`, `dice_cup`) plus Skyrim / Amnesia-style manipulation:
 *
 *   crosshair highlight (2.6 m)  ->  grab (spring-damped hold at 1.15 m)  ->  rotate  ->
 *   set down upright on the nearest surface, or charge + throw.
 *
 * Model
 *  - Every prop is a rigid body described by a cloud of local contact points (feet, rims, bulge rings).
 *    Points are tested against horizontal / sloped support planes (floor, tabletops, bar counter, ramp,
 *    beds) with sequential impulses: restitution, Coulomb friction and angular response, so chairs tip over,
 *    mugs roll and barrels thud.
 *  - Walls / furniture / door leaves collide through the shared 2D circle-vs-collider routine from
 *    `TavernCollisionWorld` (with sub-stepping to prevent tunnelling at throw speeds).
 *  - Props rest and go to sleep; scripted "bar slides" use exact Coulomb deceleration.
 */
import { Euler, Quaternion, Vector3 } from 'three';
import type {
  CameraLike,
  PropKind,
  PropSnapshot,
  TavernEvent,
  Vec3Tuple,
} from '../tavernInteractionContract';
import {
  GRAVITY,
  SupportHit,
  circleVsCollider,
  type CircleBlocker,
  type Contact2D,
  type TavernCollisionWorld,
} from './TavernCollisionWorld';

export const GRAB_RANGE = 2.6;
export const HOLD_DISTANCE = 1.15;
export const MAX_THROW_SPEED = 12.5;
export const MIN_THROW_SPEED = 2.4;

const FIXED_STEP = 1 / 120;
const MAX_STEPS_PER_UPDATE = 8;
const SUPPORT_MARGIN = 0.1;
const SLEEP_LINEAR = 0.06;
const SLEEP_ANGULAR = 0.25;
const SLEEP_TIME = 0.45;
const MAX_MOTION_PER_SUBSTEP = 0.04;

/* ------------------------------------------------------------- shapes ---- */

export interface PropShape {
  kind: PropKind;
  mass: number;
  /** centre of mass in origin-local coordinates */
  com: Vec3Tuple;
  /** contact points in origin-local coordinates */
  points: Vec3Tuple[];
  /** box used for inertia (w, h, d) */
  inertiaBox: Vec3Tuple;
  /** ray-pick AABB in origin-local coordinates */
  pickMin: Vec3Tuple;
  pickMax: Vec3Tuple;
  /** horizontal collision radius when upright / lying */
  footRadius: number;
  lyingRadius: number;
  restitution: number;
  throwScale: number;
  /** registers a blocking cylinder in the collision world (player cannot walk through) */
  blocksPlayer: boolean;
  /** upright height (origin-local) */
  height: number;
}

function ring(r: number, y: number, n: number, phase = 0): Vec3Tuple[] {
  const out: Vec3Tuple[] = [];
  for (let i = 0; i < n; i++) {
    const a = phase + (i / n) * Math.PI * 2;
    out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  return out;
}

export const PROP_SHAPES: Record<PropKind, PropShape> = {
  chair: {
    kind: 'chair', mass: 4.5, com: [0, 0.44, -0.04],
    points: [
      [-0.21, 0, -0.21], [0.21, 0, -0.21], [-0.21, 0, 0.21], [0.21, 0, 0.21],
      [-0.23, 0.46, -0.23], [0.23, 0.46, -0.23], [-0.23, 0.46, 0.23], [0.23, 0.46, 0.23],
      [-0.23, 0.92, -0.22], [0.23, 0.92, -0.22],
    ],
    inertiaBox: [0.46, 0.92, 0.46], pickMin: [-0.26, 0, -0.26], pickMax: [0.26, 0.95, 0.26],
    footRadius: 0.26, lyingRadius: 0.42, restitution: 0.25, throwScale: 0.6, blocksPlayer: true, height: 0.92,
  },
  mug: {
    kind: 'mug', mass: 0.4, com: [0, 0.065, 0],
    points: [...ring(0.055, 0, 8), ...ring(0.055, 0.13, 8, Math.PI / 8), [0, 0, 0], [0, 0.13, 0]],
    inertiaBox: [0.11, 0.13, 0.11], pickMin: [-0.075, 0, -0.075], pickMax: [0.075, 0.15, 0.075],
    footRadius: 0.07, lyingRadius: 0.07, restitution: 0.3, throwScale: 1, blocksPlayer: false, height: 0.13,
  },
  barrel: {
    kind: 'barrel', mass: 18, com: [0, 0.45, 0],
    points: [
      ...ring(0.32, 0, 8), ...ring(0.38, 0.45, 8, Math.PI / 8), ...ring(0.32, 0.9, 8), [0, 0, 0], [0, 0.9, 0],
    ],
    inertiaBox: [0.76, 0.9, 0.76], pickMin: [-0.4, 0, -0.4], pickMax: [0.4, 0.92, 0.4],
    footRadius: 0.4, lyingRadius: 0.5, restitution: 0.2, throwScale: 0.35, blocksPlayer: true, height: 0.9,
  },
  candlestick: {
    kind: 'candlestick', mass: 0.35, com: [0, 0.13, 0],
    points: [...ring(0.05, 0, 6), ...ring(0.03, 0.3, 6), [0, 0, 0], [0, 0.3, 0]],
    inertiaBox: [0.1, 0.3, 0.1], pickMin: [-0.07, 0, -0.07], pickMax: [0.07, 0.36, 0.07],
    footRadius: 0.06, lyingRadius: 0.06, restitution: 0.25, throwScale: 1, blocksPlayer: false, height: 0.3,
  },
  dice_cup: {
    kind: 'dice_cup', mass: 0.2, com: [0, 0.045, 0],
    points: [...ring(0.045, 0, 8), ...ring(0.05, 0.09, 8, Math.PI / 8), [0, 0, 0], [0, 0.09, 0]],
    inertiaBox: [0.1, 0.09, 0.1], pickMin: [-0.065, 0, -0.065], pickMax: [0.065, 0.11, 0.065],
    footRadius: 0.055, lyingRadius: 0.055, restitution: 0.3, throwScale: 1, blocksPlayer: false, height: 0.09,
  },
};

export const PROP_LABELS: Record<PropKind, { en: string; az: string }> = {
  chair: { en: 'Chair', az: 'Stul' },
  mug: { en: 'Ale Mug', az: 'Ale Qədəhi' },
  barrel: { en: 'Barrel', az: 'Çəllək' },
  candlestick: { en: 'Candlestick', az: 'Şamdan' },
  dice_cup: { en: 'Dice Cup', az: 'Zər Fincanı' },
};

/* -------------------------------------------------------------- body ---- */

export interface SlideScript {
  startX: number;
  startY: number;
  startZ: number;
  dirX: number;
  dirZ: number;
  v0: number;
  decel: number;
  t: number;
  duration: number;
}

export class PropBody {
  readonly id: string;
  readonly kind: PropKind;
  readonly shape: PropShape;
  /** centre of mass */
  readonly pos = new Vector3();
  readonly quat = new Quaternion();
  readonly vel = new Vector3();
  readonly angVel = new Vector3();
  mass: number;
  invMass: number;
  readonly invI = new Vector3();
  /** contact points relative to the centre of mass */
  readonly pointsRel: Vector3[];

  liquid = 0;
  foam = 0;
  lit = false;
  modelUrl: string | null = null;

  held = false;
  occupied = false;
  kinematic = false;
  grabbable = true;
  attachedTo: string | null = null;
  asleep = false;
  sleepTimer = 0;
  impactCooldown = 0;
  spilled = false;
  script: SlideScript | null = null;
  /** world Y extents of the contact cloud (updated every step) */
  yMin = 0;
  yMax = 0;
  prevX = 0;
  prevZ = 0;
  lastSurface: SupportHit['surface'] = 'floor';
  /** time in seconds since the body was last released from the player's hand */
  sinceRelease = 99;

  constructor(id: string, shape: PropShape) {
    this.id = id;
    this.kind = shape.kind;
    this.shape = shape;
    this.mass = shape.mass;
    this.invMass = 1 / shape.mass;
    this.pointsRel = shape.points.map((p) => new Vector3(p[0] - shape.com[0], p[1] - shape.com[1], p[2] - shape.com[2]));
    this.refreshInertia();
  }

  refreshInertia(): void {
    const [w, h, d] = this.shape.inertiaBox;
    const m = this.mass;
    this.invI.set(12 / (m * (h * h + d * d)), 12 / (m * (w * w + d * d)), 12 / (m * (w * w + h * h)));
  }

  setLiquid(level: number): void {
    this.liquid = Math.min(1, Math.max(0, level));
    if (this.kind === 'mug') {
      this.mass = 0.4 + 0.45 * this.liquid;
      this.invMass = 1 / this.mass;
      this.refreshInertia();
    }
  }

  /** origin (base-centre) = COM - R * comLocal */
  getOrigin(out: Vector3): Vector3 {
    const c = this.shape.com;
    return out.set(c[0], c[1], c[2]).applyQuaternion(this.quat).sub(this.pos).negate();
  }

  setOrigin(x: number, y: number, z: number): void {
    const c = this.shape.com;
    TMP_A.set(c[0], c[1], c[2]).applyQuaternion(this.quat);
    this.pos.set(x + TMP_A.x, y + TMP_A.y, z + TMP_A.z);
  }

  /** world-up component of the prop's local Y axis (1 = upright, -1 = upside-down) */
  uprightness(): number {
    const q = this.quat;
    return 1 - 2 * (q.x * q.x + q.z * q.z);
  }

  speed(): number {
    return this.vel.length();
  }
}

/* ----------------------------------------------------------- scratch ---- */

const TMP_A = new Vector3();
const TMP_B = new Vector3();
const TMP_C = new Vector3();
const TMP_D = new Vector3();
const TMP_E = new Vector3();
const TMP_Q = new Quaternion();
const TMP_Q2 = new Quaternion();
const TMP_EULER = new Euler();
const UP = new Vector3(0, 1, 0);
const CONTACT: Contact2D = { nx: 0, nz: 0, depth: 0 };

export interface AimState {
  origin: Vector3;
  direction: Vector3;
  yaw: number;
  pitch: number;
}

export interface PropSpawnOptions {
  id?: string;
  kind: PropKind;
  /** origin (base-centre) position */
  position: Vec3Tuple | Vector3;
  yaw?: number;
  liquid?: number;
  /** settle on the nearest support and start asleep */
  asleep?: boolean;
  modelUrl?: string | null;
  grabbable?: boolean;
  kinematic?: boolean;
  lit?: boolean;
}

export type PropEventSink = (event: TavernEvent) => void;

/* ------------------------------------------------------------ system ---- */

export class PropPhysicsSystem {
  readonly world: TavernCollisionWorld;
  readonly bodies: PropBody[] = [];
  private readonly byId = new Map<string, PropBody>();
  private readonly snapshots = new Map<string, PropSnapshot>();
  private snapshotList: PropSnapshot[] = [];
  private snapshotVersion = -1;

  /** incremented whenever props are spawned / removed */
  version = 0;
  holdDistance = HOLD_DISTANCE;
  grabRange = GRAB_RANGE;

  private held: PropBody | null = null;
  private highlighted: PropBody | null = null;
  private readonly heldRot = { yaw: 0, pitch: 0, roll: 0 };
  private drinking = false;
  private drinkBlend = 0;
  private drinkTimer = 0;
  private accumulator = 0;
  private spawnCounter = 0;
  private emit: PropEventSink = () => undefined;
  private readonly tmpSupport = new SupportHit();
  private readonly heldVel = new Vector3();
  private readonly contactPool: SupportContact[] = Array.from({ length: 40 }, () => ({
    r: new Vector3(), n: new Vector3(), mu: 0.6, target: 0, accN: 0, accT: new Vector3(), denomN: 1,
  }));

  constructor(world: TavernCollisionWorld) {
    this.world = world;
  }

  setEventSink(sink: PropEventSink): void {
    this.emit = sink;
  }

  /* --- lifecycle --- */

  spawn(opts: PropSpawnOptions): PropBody {
    const shape = PROP_SHAPES[opts.kind];
    const id = opts.id ?? `${opts.kind}-dyn-${++this.spawnCounter}`;
    if (this.byId.has(id)) this.remove(id);
    const b = new PropBody(id, shape);
    const p = opts.position;
    const px = Array.isArray(p) ? p[0] : (p as Vector3).x;
    let py = Array.isArray(p) ? p[1] : (p as Vector3).y;
    const pz = Array.isArray(p) ? p[2] : (p as Vector3).z;
    b.quat.setFromEuler(TMP_EULER.set(0, opts.yaw ?? 0, 0, 'YXZ'));
    let surface: SupportHit['surface'] = 'floor';
    if (opts.asleep) {
      const sup = this.world.getSupport(px, pz, py + 0.3, this.tmpSupport);
      if (sup) {
        py = sup.y + 0.001;
        surface = sup.surface;
      }
    }
    b.setOrigin(px, py, pz);
    b.lastSurface = surface;
    b.modelUrl = opts.modelUrl ?? null;
    b.grabbable = opts.grabbable ?? true;
    b.kinematic = opts.kinematic ?? false;
    b.lit = opts.lit ?? opts.kind === 'candlestick';
    if (opts.liquid !== undefined) b.setLiquid(opts.liquid);
    b.asleep = opts.asleep ?? false;
    b.prevX = b.pos.x;
    b.prevZ = b.pos.z;
    this.updateBounds(b);
    this.bodies.push(b);
    this.byId.set(id, b);
    this.syncCollider(b);
    this.version++;
    return b;
  }

  remove(id: string): boolean {
    const b = this.byId.get(id);
    if (!b) return false;
    if (this.held === b) this.held = null;
    if (this.highlighted === b) this.highlighted = null;
    this.byId.delete(id);
    this.snapshots.delete(id);
    const i = this.bodies.indexOf(b);
    if (i >= 0) this.bodies.splice(i, 1);
    this.world.removeCollider(`prop:${id}`);
    this.version++;
    return true;
  }

  get(id: string): PropBody | undefined {
    return this.byId.get(id);
  }

  getHeld(): PropBody | null {
    return this.held;
  }

  getHighlighted(): PropBody | null {
    return this.highlighted;
  }

  isDrinking(): boolean {
    return this.drinking && this.drinkBlend > 0.05;
  }

  /** Releases hold state, releases the collider registrations and clears scratch state. */
  dispose(): void {
    for (const b of this.bodies) this.world.removeCollider(`prop:${b.id}`);
    this.bodies.length = 0;
    this.byId.clear();
    this.snapshots.clear();
    this.snapshotList = [];
    this.held = null;
    this.highlighted = null;
  }

  wake(b: PropBody): void {
    b.asleep = false;
    b.sleepTimer = 0;
  }

  /* --- highlight / grab --- */

  /** Ray from the crosshair; picks the nearest grabbable prop within `grabRange`, occlusion-tested. */
  updateHighlight(aim: AimState): PropBody | null {
    this.highlighted = null;
    if (this.held) return null;
    let bestT = this.grabRange;
    let best: PropBody | null = null;
    const o = aim.origin;
    const d = aim.direction;
    for (const b of this.bodies) {
      if (!b.grabbable || b.held || b.occupied || b.attachedTo) continue;
      const t = this.rayVsBody(b, o, d, bestT);
      if (t !== null && t < bestT) {
        bestT = t;
        best = b;
      }
    }
    if (best) {
      const blocked = this.world.raycast(o, d, bestT, { mask: 'all' });
      if (blocked && blocked.t < bestT - 0.03) best = null;
    }
    this.highlighted = best;
    return best;
  }

  private rayVsBody(b: PropBody, o: Vector3, d: Vector3, maxT: number): number | null {
    const s = b.shape;
    const origin = b.getOrigin(TMP_A);
    TMP_Q.copy(b.quat).invert();
    const lo = TMP_B.copy(o).sub(origin).applyQuaternion(TMP_Q);
    const ld = TMP_C.copy(d).applyQuaternion(TMP_Q);
    const pad = 0.03;
    let tmin = 0;
    let tmax = maxT;
    const lov = [lo.x, lo.y, lo.z];
    const ldv = [ld.x, ld.y, ld.z];
    for (let a = 0; a < 3; a++) {
      const mn = s.pickMin[a] - pad;
      const mx = s.pickMax[a] + pad;
      if (Math.abs(ldv[a]) < 1e-9) {
        if (lov[a] < mn || lov[a] > mx) return null;
        continue;
      }
      let t1 = (mn - lov[a]) / ldv[a];
      let t2 = (mx - lov[a]) / ldv[a];
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
    return tmin;
  }

  /** Pick up the highlighted prop (or `id`). */
  grab(id?: string): boolean {
    if (this.held) return false;
    const b = id ? this.byId.get(id) : this.highlighted;
    if (!b || !b.grabbable || b.occupied || b.attachedTo) return false;
    this.held = b;
    b.held = true;
    b.asleep = false;
    b.script = null;
    b.sleepTimer = 0;
    b.vel.set(0, 0, 0);
    b.angVel.set(0, 0, 0);
    this.heldRot.yaw = 0;
    this.heldRot.pitch = 0;
    this.heldRot.roll = 0;
    this.drinking = false;
    this.drinkBlend = 0;
    this.heldVel.set(0, 0, 0);
    this.highlighted = null;
    this.syncCollider(b);
    this.emit({ type: 'grab', propId: b.id });
    return true;
  }

  /** Smooth rotation of the held prop (radians). */
  rotateHeldProp(yawDelta: number, pitchDelta: number, rollDelta = 0): void {
    if (!this.held) return;
    const wrap = (v: number) => {
      const t = Math.PI * 2;
      return v - Math.floor((v + Math.PI) / t) * t;
    };
    this.heldRot.yaw = wrap(this.heldRot.yaw + yawDelta);
    this.heldRot.pitch = wrap(this.heldRot.pitch + pitchDelta);
    this.heldRot.roll = wrap(this.heldRot.roll + rollDelta);
  }

  getHeldRotation(): { yaw: number; pitch: number; roll: number } {
    return this.heldRot;
  }

  setDrinking(on: boolean): void {
    const h = this.held;
    this.drinking = on && !!h && h.kind === 'mug' && h.liquid > 0.001;
    if (!this.drinking) this.drinkTimer = 0;
  }

  /** Gently set the held prop down upright on the nearest surface (tabletop, bar counter or floor). */
  placeHeld(): boolean {
    const b = this.held;
    if (!b) return false;
    const yaw = TMP_EULER.setFromQuaternion(b.quat, 'YXZ').y;
    const x = b.pos.x;
    const z = b.pos.z;
    const sup = this.world.getSupportY(x, z, b.pos.y + 0.55) ?? 0;
    b.quat.setFromEuler(TMP_EULER.set(0, yaw, 0, 'YXZ'));
    b.pos.set(x, sup + b.shape.com[1] + 0.004, z);
    this.releaseHeldState(b);
    b.vel.set(0, 0, 0);
    b.angVel.set(0, 0, 0);
    this.emit({ type: 'place', propId: b.id });
    return true;
  }

  /** Throw with a realistic arc and tumble. Direction comes from `camera`, speed from `chargeRatio` (0..1). */
  throwHeldProp(camera: CameraLike, chargeRatio: number): boolean {
    const b = this.held;
    if (!b) return false;
    const charge = Math.min(1, Math.max(0, chargeRatio));
    const dir = camera.getWorldDirection(TMP_D.set(0, 0, 0));
    dir.y += 0.1;
    dir.normalize();
    const speed = (MIN_THROW_SPEED + (MAX_THROW_SPEED - MIN_THROW_SPEED) * charge) * b.shape.throwScale;
    this.releaseHeldState(b);
    b.vel.copy(dir).multiplyScalar(speed);
    // spin: forward tumble about the camera's right axis plus a little side spin
    const right = TMP_E.crossVectors(dir, UP).normalize();
    const spin = (2 + 7 * charge) * b.shape.throwScale;
    b.angVel.copy(right).multiplyScalar(-spin);
    b.angVel.y += (b.id.length % 2 === 0 ? 1 : -1) * 1.5 * charge;
    this.emit({ type: 'throw', propId: b.id, speed });
    return true;
  }

  private releaseHeldState(b: PropBody): void {
    b.held = false;
    b.asleep = false;
    b.sleepTimer = 0;
    b.sinceRelease = 0;
    this.held = null;
    this.drinking = false;
    this.drinkBlend = 0;
    this.syncCollider(b);
    b.prevX = b.pos.x;
    b.prevZ = b.pos.z;
  }

  /** Mark a chair as occupied (frozen, non-grabbable) while the player sits on it. */
  setOccupied(id: string, occupied: boolean): void {
    const b = this.byId.get(id);
    if (!b) return;
    b.occupied = occupied;
    if (occupied) {
      b.vel.set(0, 0, 0);
      b.angVel.set(0, 0, 0);
      b.asleep = true;
    }
  }

  /**
   * Scripted bar slide with exact Coulomb deceleration: the prop leaves `from` with the speed that makes
   * it stop precisely on (toX, toZ) given friction coefficient `mu`.
   */
  slideProp(id: string, fromX: number, fromY: number, fromZ: number, toX: number, toZ: number, mu: number): boolean {
    const b = this.byId.get(id);
    if (!b) return false;
    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const dist = Math.hypot(dx, dz);
    const decel = mu * GRAVITY;
    const v0 = Math.sqrt(2 * decel * dist);
    b.attachedTo = null;
    b.kinematic = false;
    b.grabbable = true;
    b.asleep = false;
    b.setOrigin(fromX, fromY, fromZ);
    b.script = {
      startX: b.pos.x, startY: b.pos.y, startZ: b.pos.z,
      dirX: dist > 1e-6 ? dx / dist : 0, dirZ: dist > 1e-6 ? dz / dist : 0,
      v0, decel, t: 0, duration: decel > 0 ? v0 / decel : 0,
    };
    b.vel.set(b.script.dirX * v0, 0, b.script.dirZ * v0);
    b.angVel.set(0, 0, 0);
    return true;
  }

  /** Pose a kinematic (hand-held by an NPC) prop; origin-based. */
  setKinematicPose(id: string, x: number, y: number, z: number, yaw: number): void {
    const b = this.byId.get(id);
    if (!b) return;
    b.quat.setFromEuler(TMP_EULER.set(0, yaw, 0, 'YXZ'));
    b.setOrigin(x, y, z);
    b.vel.set(0, 0, 0);
    b.angVel.set(0, 0, 0);
    b.asleep = false;
  }

  /** Circle blockers for door-swing stall tests. */
  collectBlockers(out: CircleBlocker[]): CircleBlocker[] {
    out.length = 0;
    for (const b of this.bodies) {
      if (b.held || !b.shape.blocksPlayer) continue;
      out.push({ x: b.pos.x, z: b.pos.z, r: b.shape.footRadius, y0: b.yMin, y1: b.yMax });
    }
    return out;
  }

  /* --- simulation --- */

  update(dt: number, aim: AimState): void {
    const clamped = Math.min(Math.max(dt, 0), 0.05);
    this.accumulator += clamped;
    let steps = 0;
    while (this.accumulator >= FIXED_STEP && steps < MAX_STEPS_PER_UPDATE) {
      this.step(FIXED_STEP, aim);
      this.accumulator -= FIXED_STEP;
      steps++;
    }
    if (steps === MAX_STEPS_PER_UPDATE) this.accumulator = 0;
    this.updateDrinking(clamped);
    for (const b of this.bodies) {
      this.syncCollider(b);
    }
    this.updateHighlight(aim);
  }

  private step(h: number, aim: AimState): void {
    if (this.held) this.stepHeld(this.held, h, aim);
    for (const b of this.bodies) {
      b.impactCooldown = Math.max(0, b.impactCooldown - h);
      b.sinceRelease += h;
      if (b.held || b.occupied || b.kinematic) continue;
      if (b.script) {
        this.stepScript(b, h);
        continue;
      }
      if (b.asleep) continue;
      this.stepBody(b, h);
    }
    this.resolvePairs();
    for (const b of this.bodies) {
      if (b.held || b.asleep || b.kinematic || b.occupied || b.script) continue;
      this.updateSleep(b, h);
      this.updateSpill(b, h);
    }
  }

  private stepScript(b: PropBody, h: number): void {
    const s = b.script;
    if (!s) return;
    s.t = Math.min(s.t + h, s.duration);
    const dist = s.v0 * s.t - 0.5 * s.decel * s.t * s.t;
    b.pos.set(s.startX + s.dirX * dist, s.startY, s.startZ + s.dirZ * dist);
    const v = Math.max(0, s.v0 - s.decel * s.t);
    b.vel.set(s.dirX * v, 0, s.dirZ * v);
    // a wall in the way ends the slide
    this.resolveStatics(b);
    if (s.t >= s.duration) {
      b.script = null;
      b.vel.set(0, 0, 0);
      b.asleep = true;
    }
    this.updateBounds(b);
  }

  private stepHeld(b: PropBody, h: number, aim: AimState): void {
    const drinkT = this.drinkBlend;
    const dist = this.holdDistance + (0.42 - this.holdDistance) * drinkT;
    const down = 0.12 + 0.08 * drinkT;
    // clip the hold distance against walls so the prop never pokes through them
    let d = dist;
    const hit = this.world.raycast(aim.origin, aim.direction, dist + b.shape.footRadius, { mask: 'props' });
    if (hit) d = Math.max(0.32, Math.min(dist, hit.t - b.shape.footRadius - 0.03));
    const target = TMP_A.copy(aim.direction).multiplyScalar(d).add(aim.origin);
    target.y -= down;

    // target orientation: yaw follows the player's view, pitch/roll from the user and the drink tilt
    const tilt = drinkT * 1.7;
    TMP_Q.setFromEuler(TMP_EULER.set(this.heldRot.pitch + tilt, aim.yaw + this.heldRot.yaw, this.heldRot.roll, 'YXZ'));

    // keep the lowest point above the support below the target
    let lowest = Infinity;
    for (const p of b.pointsRel) {
      TMP_B.copy(p).applyQuaternion(TMP_Q);
      if (TMP_B.y < lowest) lowest = TMP_B.y;
    }
    const supY = this.world.getSupportY(target.x, target.z, target.y + 0.5) ?? 0;
    const minY = supY - lowest + 0.01;
    if (target.y < minY) target.y = minY;

    // critically-damped spring on the centre of mass
    const k = 150;
    const c = 2 * Math.sqrt(k) * 0.95;
    const v = this.heldVel;
    v.x += ((target.x - b.pos.x) * k - c * v.x) * h;
    v.y += ((target.y - b.pos.y) * k - c * v.y) * h;
    v.z += ((target.z - b.pos.z) * k - c * v.z) * h;
    const sp = v.length();
    if (sp > 9) v.multiplyScalar(9 / sp);
    b.prevX = b.pos.x;
    b.prevZ = b.pos.z;
    b.pos.addScaledVector(v, h);
    b.vel.copy(v);
    b.angVel.set(0, 0, 0);
    b.quat.slerp(TMP_Q, 1 - Math.exp(-14 * h));

    this.updateBounds(b);
    this.resolveStatics(b, true);
    // hold velocity must not accumulate into walls
    v.copy(b.vel);
  }

  private stepBody(b: PropBody, h: number): void {
    const speed = b.vel.length() + b.angVel.length() * b.shape.footRadius * 0.5;
    const n = Math.min(6, Math.max(1, Math.ceil((speed * h) / MAX_MOTION_PER_SUBSTEP)));
    const sh = h / n;
    for (let i = 0; i < n; i++) this.subStep(b, sh);
  }

  private subStep(b: PropBody, h: number): void {
    b.prevX = b.pos.x;
    b.prevZ = b.pos.z;
    b.vel.y -= GRAVITY * h;
    const lin = Math.exp(-0.04 * h);
    b.vel.multiplyScalar(lin);
    const ang = Math.exp(-0.5 * h);
    b.angVel.multiplyScalar(ang);

    b.pos.addScaledVector(b.vel, h);
    this.integrateOrientation(b, h);

    const contacts = this.resolveSupport(b);
    if (contacts > 0) b.angVel.multiplyScalar(Math.exp(-2.4 * h));
    this.updateBounds(b);
    this.resolveStatics(b);
  }

  private integrateOrientation(b: PropBody, h: number): void {
    const q = b.quat;
    const w = b.angVel;
    if (w.lengthSq() < 1e-12) return;
    const hh = 0.5 * h;
    const dx = hh * (w.x * q.w + w.y * q.z - w.z * q.y);
    const dy = hh * (w.y * q.w + w.z * q.x - w.x * q.z);
    const dz = hh * (w.z * q.w + w.x * q.y - w.y * q.x);
    const dw = hh * (-w.x * q.x - w.y * q.y - w.z * q.z);
    q.set(q.x + dx, q.y + dy, q.z + dz, q.w + dw).normalize();
  }

  private updateBounds(b: PropBody): void {
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of b.pointsRel) {
      const y = TMP_A.copy(p).applyQuaternion(b.quat).y + b.pos.y;
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
    b.yMin = lo;
    b.yMax = hi;
  }

  private applyImpulse(b: PropBody, j: Vector3, r: Vector3): void {
    b.vel.addScaledVector(j, b.invMass);
    const torque = TMP_E.crossVectors(r, j);
    this.applyInvInertia(b, torque, TMP_E);
    b.angVel.add(TMP_E);
  }

  private applyInvInertia(b: PropBody, v: Vector3, out: Vector3): Vector3 {
    TMP_Q2.copy(b.quat).invert();
    out.copy(v).applyQuaternion(TMP_Q2);
    out.set(out.x * b.invI.x, out.y * b.invI.y, out.z * b.invI.z).applyQuaternion(b.quat);
    return out;
  }

  /**
   * Normal + friction impulse at body-relative point `r` against a static surface with normal `n`.
   * Returns the approach speed (0 if separating).
   */
  private resolveContact(b: PropBody, r: Vector3, n: Vector3, mu: number, e: number): number {
    const vp = TMP_A.crossVectors(b.angVel, r).add(b.vel);
    const vn = vp.dot(n);
    if (vn >= 0) return 0;
    const rn = TMP_B.crossVectors(r, n);
    const irn = this.applyInvInertia(b, rn, TMP_C);
    const denom = b.invMass + TMP_D.crossVectors(irn, r).dot(n);
    const eff = -vn > 1.2 ? e : 0;
    const jn = (-(1 + eff) * vn) / denom;
    const J = TMP_D.copy(n).multiplyScalar(jn);
    this.applyImpulse(b, J, r);

    const vp2 = TMP_A.crossVectors(b.angVel, r).add(b.vel);
    const vt = vp2.addScaledVector(n, -vp2.dot(n));
    const l = vt.length();
    if (l > 1e-5) {
      const t = vt.multiplyScalar(1 / l);
      const rt = TMP_B.crossVectors(r, t);
      const irt = this.applyInvInertia(b, rt, TMP_C);
      const dT = b.invMass + TMP_D.crossVectors(irt, r).dot(t);
      const jt = Math.min(l / dT, mu * jn);
      const Jt = TMP_D.copy(t).multiplyScalar(-jt);
      this.applyImpulse(b, Jt, r);
    }
    return -vn;
  }

  /**
   * Contact points vs floor / table / bar / ramp support planes, solved as one simultaneous system with
   * accumulated sequential impulses (so a flat landing stays flat). Returns the number of touching points.
   */
  private resolveSupport(b: PropBody): number {
    const sup = this.tmpSupport;
    const pool = this.contactPool;
    let count = 0;
    let maxPen = 0;
    let px = 0;
    let py = 1;
    let pz = 0;
    let maxImpact = 0;

    for (const p of b.pointsRel) {
      const c = pool[count];
      c.r.copy(p).applyQuaternion(b.quat);
      const wx = b.pos.x + c.r.x;
      const wy = b.pos.y + c.r.y;
      const wz = b.pos.z + c.r.z;
      const s = this.world.getSupport(wx, wz, wy + SUPPORT_MARGIN, sup);
      if (!s) continue;
      const pen = (s.y - wy) * s.ny;
      if (pen <= 0) continue;
      c.n.set(s.nx, s.ny, s.nz);
      c.mu = s.friction;
      c.accN = 0;
      c.accT.set(0, 0, 0);
      b.lastSurface = s.surface;
      // pre-solve approach speed -> restitution target
      const vp = TMP_A.crossVectors(b.angVel, c.r).add(b.vel);
      const vn = vp.dot(c.n);
      c.target = vn < -1.2 ? -b.shape.restitution * vn : 0;
      if (-vn > maxImpact) maxImpact = -vn;
      const rn = TMP_B.crossVectors(c.r, c.n);
      const irn = this.applyInvInertia(b, rn, TMP_C);
      c.denomN = b.invMass + TMP_D.crossVectors(irn, c.r).dot(c.n);
      if (pen > maxPen) {
        maxPen = pen;
        px = s.nx;
        py = s.ny;
        pz = s.nz;
      }
      count++;
      if (count >= pool.length) break;
    }
    if (count === 0) return 0;

    for (let iter = 0; iter < 10; iter++) {
      for (let i = 0; i < count; i++) {
        const c = pool[i];
        // normal
        let vp = TMP_A.crossVectors(b.angVel, c.r).add(b.vel);
        const vn = vp.dot(c.n);
        let jn = (c.target - vn) / c.denomN;
        const newAcc = Math.max(0, c.accN + jn);
        jn = newAcc - c.accN;
        c.accN = newAcc;
        if (jn !== 0) this.applyImpulse(b, TMP_D.copy(c.n).multiplyScalar(jn), c.r);

        // friction (accumulated, clamped to the Coulomb cone)
        vp = TMP_A.crossVectors(b.angVel, c.r).add(b.vel);
        const vt = vp.addScaledVector(c.n, -vp.dot(c.n));
        const l = vt.length();
        if (l < 1e-6) continue;
        const t = vt.multiplyScalar(1 / l);
        const rt = TMP_B.crossVectors(c.r, t);
        const irt = this.applyInvInertia(b, rt, TMP_C);
        const dT = b.invMass + TMP_D.crossVectors(irt, c.r).dot(t);
        const jt = TMP_E2.copy(t).multiplyScalar(-l / dT);
        const next = TMP_E3.copy(c.accT).add(jt);
        const maxF = c.mu * c.accN;
        const nl = next.length();
        if (nl > maxF) next.multiplyScalar(maxF / (nl || 1));
        const delta = jt.copy(next).sub(c.accT);
        c.accT.copy(next);
        if (delta.lengthSq() > 0) this.applyImpulse(b, delta, c.r);
      }
    }

    if (maxImpact > 1.5 && b.impactCooldown <= 0) {
      b.impactCooldown = 0.15;
      this.emit({ type: 'impact', propId: b.id, speed: maxImpact });
    }
    if (maxPen > 0.001) {
      const corr = (maxPen - 0.0005) * 0.85;
      b.pos.x += px * corr;
      b.pos.y += py * corr;
      b.pos.z += pz * corr;
    }
    return count;
  }

  /** Horizontal collision vs walls, furniture, doors (circle of `footRadius` around the COM). */
  private resolveStatics(b: PropBody, positionOnly = false): void {
    const lying = b.uprightness() < 0.6;
    const radius = lying ? b.shape.lyingRadius : b.shape.footRadius;
    const y0 = b.yMin + 0.03;
    const y1 = b.yMax;
    const normal = SUPPORT_NORMAL;
    const r = SUPPORT_R;
    for (let it = 0; it < 3; it++) {
      let any = false;
      for (const c of this.world.colliders) {
        if (!c.enabled || !c.blocksProps) continue;
        if (c.y1 <= y0 || c.y0 >= y1) continue;
        if (circleVsCollider(c, b.pos.x, b.pos.z, radius, b.prevX, b.prevZ, CONTACT)) {
          any = true;
          b.pos.x += CONTACT.nx * (CONTACT.depth + 1e-4);
          b.pos.z += CONTACT.nz * (CONTACT.depth + 1e-4);
          normal.set(CONTACT.nx, 0, CONTACT.nz);
          if (positionOnly) {
            const vn = b.vel.x * CONTACT.nx + b.vel.z * CONTACT.nz;
            if (vn < 0) {
              b.vel.x -= vn * CONTACT.nx;
              b.vel.z -= vn * CONTACT.nz;
            }
          } else {
            r.set(-CONTACT.nx * radius, 0, -CONTACT.nz * radius);
            const impact = this.resolveContact(b, r, normal, 0.4, b.shape.restitution * 0.8);
            if (impact > 1.5 && b.impactCooldown <= 0) {
              b.impactCooldown = 0.15;
              this.emit({ type: 'impact', propId: b.id, speed: impact });
            }
            if (b.script) {
              b.script.t = b.script.duration;
            }
          }
        }
      }
      if (!any) break;
    }
  }

  private resolvePairs(): void {
    const list = this.bodies;
    const n = list.length;
    for (let i = 0; i < n; i++) {
      const a = list[i];
      if (a.held || a.occupied) continue;
      for (let j = i + 1; j < n; j++) {
        const c = list[j];
        if (c.held || c.occupied) continue;
        if (a.asleep && c.asleep) continue;
        const dx = c.pos.x - a.pos.x;
        const dz = c.pos.z - a.pos.z;
        const ra = a.shape.footRadius;
        const rc = c.shape.footRadius;
        const rr = ra + rc;
        if (dx * dx + dz * dz >= rr * rr) continue;
        if (Math.abs(a.yMin - c.yMin) > 0.35) continue;
        if (a.yMax <= c.yMin || c.yMax <= a.yMin) continue;
        const d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
        const nx = dx / d;
        const nz = dz / d;
        const depth = rr - d;
        const ia = a.kinematic || a.script ? 0 : a.invMass;
        const ic = c.kinematic || c.script ? 0 : c.invMass;
        const sum = ia + ic;
        if (sum === 0) continue;
        const pa = ia / sum;
        const pc = ic / sum;
        a.pos.x -= nx * depth * pa;
        a.pos.z -= nz * depth * pa;
        c.pos.x += nx * depth * pc;
        c.pos.z += nz * depth * pc;
        const vn = (c.vel.x - a.vel.x) * nx + (c.vel.z - a.vel.z) * nz;
        if (vn < 0) {
          const e = 0.25;
          const j2 = (-(1 + e) * vn) / sum;
          if (ia > 0) {
            a.vel.x -= nx * j2 * ia;
            a.vel.z -= nz * j2 * ia;
          }
          if (ic > 0) {
            c.vel.x += nx * j2 * ic;
            c.vel.z += nz * j2 * ic;
          }
          if (-vn > 0.15) {
            this.wake(a);
            this.wake(c);
          }
          if (-vn > 1.5) {
            const id = a.shape.mass >= c.shape.mass ? c.id : a.id;
            const body = this.byId.get(id);
            if (body && body.impactCooldown <= 0) {
              body.impactCooldown = 0.15;
              this.emit({ type: 'impact', propId: id, speed: -vn });
            }
          }
        } else if (depth > 0.01) {
          if (a.asleep && c.vel.lengthSq() > 0.01) this.wake(a);
          if (c.asleep && a.vel.lengthSq() > 0.01) this.wake(c);
        }
      }
    }
  }

  private updateSleep(b: PropBody, h: number): void {
    if (b.vel.lengthSq() < SLEEP_LINEAR * SLEEP_LINEAR && b.angVel.lengthSq() < SLEEP_ANGULAR * SLEEP_ANGULAR) {
      b.sleepTimer += h;
      if (b.sleepTimer > SLEEP_TIME) {
        b.asleep = true;
        b.vel.set(0, 0, 0);
        b.angVel.set(0, 0, 0);
      }
    } else {
      b.sleepTimer = 0;
    }
  }

  /** Mugs spill their ale when tipped over. */
  private updateSpill(b: PropBody, h: number): void {
    if (b.kind !== 'mug' || b.liquid <= 0) return;
    if (b.uprightness() < 0.45) {
      b.setLiquid(b.liquid - 0.6 * h);
      b.foam = 0;
      if (!b.spilled) {
        b.spilled = true;
        this.emit({ type: 'spill', propId: b.id });
      }
    } else {
      b.spilled = false;
    }
  }

  private updateDrinking(dt: number): void {
    const b = this.held;
    const target = this.drinking && b && b.kind === 'mug' && b.liquid > 0.001 ? 1 : 0;
    this.drinkBlend += (target - this.drinkBlend) * (1 - Math.exp(-5 * dt));
    if (Math.abs(this.drinkBlend - target) < 0.002) this.drinkBlend = target;
    if (!b || target === 0) return;
    if (this.drinkBlend > 0.8) {
      b.setLiquid(b.liquid - 0.2 * dt);
      b.foam = Math.max(0, b.foam - 0.3 * dt);
      this.drinkTimer += dt;
      if (this.drinkTimer >= 0.7) {
        this.drinkTimer = 0;
        this.emit({ type: 'drink', propId: b.id, liquid: b.liquid });
      }
      if (b.liquid <= 0.001) {
        b.setLiquid(0);
        b.foam = 0;
        this.drinking = false;
      }
    }
  }

  /** Keep dynamic cylinder colliders (chairs, barrels) in sync so the player cannot walk through them. */
  private syncCollider(b: PropBody): void {
    if (!b.shape.blocksPlayer) return;
    const id = `prop:${b.id}`;
    if (b.held) {
      const c = this.world.getCollider(id);
      if (c) c.enabled = false;
      return;
    }
    const lying = b.uprightness() < 0.6;
    const r = lying ? b.shape.lyingRadius : b.shape.footRadius;
    const c = this.world.upsertCylinder(id, b.pos.x, b.pos.z, r, b.yMin, Math.max(b.yMax, b.yMin + 0.3), {
      blocksPlayer: true,
      blocksProps: false,
    });
    c.enabled = true;
  }

  /* --- snapshots for rendering --- */

  writeSnapshots(): PropSnapshot[] {
    if (this.snapshotVersion !== this.version) {
      this.snapshotList = [];
      for (const b of this.bodies) {
        let s = this.snapshots.get(b.id);
        if (!s) {
          s = {
            id: b.id, kind: b.kind, position: { x: 0, y: 0, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 },
            liquid: 0, foam: 0, lit: false, held: false, occupied: false, highlighted: false, asleep: false,
            modelUrl: null,
          };
          this.snapshots.set(b.id, s);
        }
        this.snapshotList.push(s);
      }
      this.snapshotVersion = this.version;
    }
    const origin = TMP_A;
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      const s = this.snapshotList[i];
      b.getOrigin(origin);
      s.position.x = origin.x;
      s.position.y = origin.y;
      s.position.z = origin.z;
      s.quaternion.x = b.quat.x;
      s.quaternion.y = b.quat.y;
      s.quaternion.z = b.quat.z;
      s.quaternion.w = b.quat.w;
      s.liquid = b.liquid;
      s.foam = b.foam;
      s.lit = b.lit;
      s.held = b.held;
      s.occupied = b.occupied;
      s.highlighted = b === this.highlighted;
      s.asleep = b.asleep;
      s.modelUrl = b.modelUrl;
    }
    return this.snapshotList;
  }
}

const SUPPORT_NORMAL = new Vector3();
const SUPPORT_R = new Vector3();
const TMP_E2 = new Vector3();
const TMP_E3 = new Vector3();

interface SupportContact {
  r: Vector3;
  n: Vector3;
  mu: number;
  target: number;
  accN: number;
  accT: Vector3;
  denomN: number;
}
