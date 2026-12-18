/**
 * TavernCollisionWorld.ts
 * ---------------------------------------------------------------------------
 * Pure TypeScript collision layer for the Timber Lobby (no WASM, no network).
 *
 *  - Analytic colliders: vertical AABBs, vertical OBBs (door leaves) and vertical cylinders.
 *    Every collider carries a Y interval, so one 2D "circle vs shape" routine serves the player
 *    capsule, held / thrown props and the barkeep alike.
 *  - Walkable surfaces: flat floor patches (with holes, e.g. the stairwell), the sloped east ramp
 *    and the walkable tops of furniture (tables, bar counter, beds).
 *  - `CapsuleCharacterController`: radius 0.34 m, height 1.68 m, wall sliding along the contact
 *    normal, automatic step-up (0.42 m), ramp grounding up to Y = 3.42 m, gravity and jumping.
 *  - Door leaves are real oriented boxes that follow the swing angle (`setDoorAngle`).
 *
 * Complex GLB meshes can be added with `addBoxFromObject3D` (e.g. nodes named `COL_*`), which keeps
 * the runtime free of heavy mesh BVH builds while remaining drop-in friendly for
 * `three-mesh-bvh` should a triangle-accurate layer ever be needed.
 */
import { Box3, Vector3, type Object3D } from 'three';
import {
  TIMBER_LOBBY_WORLD_REGISTRY,
  type DoorDef,
  type TavernDoorId,
  type TavernWorldRegistry,
} from '../tavernInteractionContract';

export const PLAYER_RADIUS = 0.34;
export const PLAYER_HEIGHT = 1.68;
export const MAX_STEP_HEIGHT = 0.42;
export const GRAVITY = 9.81;
export const JUMP_SPEED = 4.6;
export const SECOND_FLOOR_Y = 3.42;

export type ColliderKind =
  | 'wall'
  | 'railing'
  | 'furniture'
  | 'fireplace'
  | 'door'
  | 'bed'
  | 'stairs'
  | 'prop'
  | 'custom';

export type SurfaceKind =
  | 'floor'
  | 'porch'
  | 'upper_floor'
  | 'stairs'
  | 'table'
  | 'bar'
  | 'bed'
  | 'furniture';

interface ColliderCommon {
  readonly id: string;
  readonly kind: ColliderKind;
  y0: number;
  y1: number;
  enabled: boolean;
  blocksPlayer: boolean;
  blocksProps: boolean;
  /** the collider's top face can be stood on / used as a resting plane */
  walkableTop: boolean;
  surface: SurfaceKind;
  friction: number;
}

export interface BoxCollider extends ColliderCommon {
  readonly shape: 'box';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ObbCollider extends ColliderCommon {
  readonly shape: 'obb';
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  /** unit direction of the local X axis in world (x, z); local Z axis is (-uz, ux) */
  ux: number;
  uz: number;
}

export interface CylinderCollider extends ColliderCommon {
  readonly shape: 'cylinder';
  cx: number;
  cz: number;
  r: number;
}

export type Collider = BoxCollider | ObbCollider | CylinderCollider;

export interface ColliderOptions {
  kind?: ColliderKind;
  blocksPlayer?: boolean;
  blocksProps?: boolean;
  walkableTop?: boolean;
  surface?: SurfaceKind;
  friction?: number;
}

/** Result of a 2D circle-vs-collider test: push the circle along (nx, nz) by `depth`. */
export interface Contact2D {
  nx: number;
  nz: number;
  depth: number;
}

export class SupportHit {
  y = 0;
  nx = 0;
  ny = 1;
  nz = 0;
  friction = 0.6;
  surface: SurfaceKind = 'floor';
  id = '';
  copy(o: SupportHit): this {
    this.y = o.y;
    this.nx = o.nx;
    this.ny = o.ny;
    this.nz = o.nz;
    this.friction = o.friction;
    this.surface = o.surface;
    this.id = o.id;
    return this;
  }
}

export interface RayHit {
  t: number;
  colliderId: string;
  nx: number;
  ny: number;
  nz: number;
  x: number;
  y: number;
  z: number;
}

export interface RayOptions {
  ignore?: ReadonlySet<string> | null;
  /** which colliders participate */
  mask?: 'all' | 'player' | 'props';
}

interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface FloorPatch extends Rect {
  readonly id: string;
  /** Y at z = refZ */
  y: number;
  refZ: number;
  /** dY/dZ */
  slope: number;
  holes: Rect[];
  surface: SurfaceKind;
  friction: number;
}

interface DoorRuntime {
  def: DoorDef;
  collider: ObbCollider;
  angle: number;
}

export interface FloorPatchInfo {
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly y: number;
  readonly refZ: number;
  readonly slope: number;
  readonly holes: readonly Rect[];
  readonly surface: SurfaceKind;
}

export interface CircleBlocker {
  x: number;
  z: number;
  r: number;
  y0: number;
  y1: number;
}

/* ------------------------------------------------------------ math ---- */

const EPS = 1e-6;
const SCRATCH_CONTACT: Contact2D = { nx: 0, nz: 0, depth: 0 };
const EMPTY_IGNORE: ReadonlySet<string> = new Set<string>();

/**
 * Circle vs axis-aligned rectangle. `hintX/hintZ` is the circle's previous centre; it is used only to
 * choose the exit face when the centre has ended up inside the rectangle.
 */
function circleVsRect(
  cx: number,
  cz: number,
  r: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  hintX: number,
  hintZ: number,
  out: Contact2D,
): boolean {
  const qx = cx < minX ? minX : cx > maxX ? maxX : cx;
  const qz = cz < minZ ? minZ : cz > maxZ ? maxZ : cz;
  const dx = cx - qx;
  const dz = cz - qz;
  const d2 = dx * dx + dz * dz;
  if (d2 > r * r) return false;
  if (d2 > EPS) {
    const d = Math.sqrt(d2);
    out.nx = dx / d;
    out.nz = dz / d;
    out.depth = r - d;
    return true;
  }
  // centre inside the rectangle: leave through the face the hint point lies beyond
  const outL = minX - hintX;
  const outR = hintX - maxX;
  const outB = minZ - hintZ;
  const outF = hintZ - maxZ;
  const best = Math.max(outL, outR, outB, outF);
  if (best > 0) {
    if (best === outL) {
      out.nx = -1;
      out.nz = 0;
      out.depth = cx - minX + r;
    } else if (best === outR) {
      out.nx = 1;
      out.nz = 0;
      out.depth = maxX - cx + r;
    } else if (best === outB) {
      out.nx = 0;
      out.nz = -1;
      out.depth = cz - minZ + r;
    } else {
      out.nx = 0;
      out.nz = 1;
      out.depth = maxZ - cz + r;
    }
    return true;
  }
  const pl = cx - minX;
  const pr = maxX - cx;
  const pb = cz - minZ;
  const pf = maxZ - cz;
  const m = Math.min(pl, pr, pb, pf);
  if (m === pl) {
    out.nx = -1;
    out.nz = 0;
  } else if (m === pr) {
    out.nx = 1;
    out.nz = 0;
  } else if (m === pb) {
    out.nx = 0;
    out.nz = -1;
  } else {
    out.nx = 0;
    out.nz = 1;
  }
  out.depth = m + r;
  return true;
}

/** Circle vs any collider footprint (Y intervals are tested by the caller). */
export function circleVsCollider(
  c: Collider,
  x: number,
  z: number,
  r: number,
  hintX: number,
  hintZ: number,
  out: Contact2D,
): boolean {
  switch (c.shape) {
    case 'box':
      return circleVsRect(x, z, r, c.minX, c.maxX, c.minZ, c.maxZ, hintX, hintZ, out);
    case 'cylinder': {
      const dx = x - c.cx;
      const dz = z - c.cz;
      const rr = r + c.r;
      const d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr) return false;
      const d = Math.sqrt(d2);
      if (d > EPS) {
        out.nx = dx / d;
        out.nz = dz / d;
      } else {
        out.nx = 1;
        out.nz = 0;
      }
      out.depth = rr - d;
      return true;
    }
    case 'obb': {
      const rx = x - c.cx;
      const rz = z - c.cz;
      const lx = rx * c.ux + rz * c.uz;
      const lz = -rx * c.uz + rz * c.ux;
      const hxr = hintX - c.cx;
      const hzr = hintZ - c.cz;
      const hlx = hxr * c.ux + hzr * c.uz;
      const hlz = -hxr * c.uz + hzr * c.ux;
      if (!circleVsRect(lx, lz, r, -c.hx, c.hx, -c.hz, c.hz, hlx, hlz, out)) return false;
      const nlx = out.nx;
      const nlz = out.nz;
      out.nx = nlx * c.ux - nlz * c.uz;
      out.nz = nlx * c.uz + nlz * c.ux;
      return true;
    }
  }
}

function rayBox(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number,
  maxT: number,
  out: { t: number; nx: number; ny: number; nz: number },
): boolean {
  let tmin = 0;
  let tmax = maxT;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  const o = [ox, oy, oz];
  const d = [dx, dy, dz];
  const lo = [minX, minY, minZ];
  const hi = [maxX, maxY, maxZ];
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) {
      if (o[a] < lo[a] || o[a] > hi[a]) return false;
      continue;
    }
    let t1 = (lo[a] - o[a]) / d[a];
    let t2 = (hi[a] - o[a]) / d[a];
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = a === 0 ? sign : 0;
      ny = a === 1 ? sign : 0;
      nz = a === 2 ? sign : 0;
    }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return false;
  }
  out.t = tmin;
  out.nx = nx;
  out.ny = ny;
  out.nz = nz;
  return true;
}

const RAY_SCRATCH = { t: 0, nx: 0, ny: 0, nz: 0 };

/** Ray vs the collider volume. Returns true and fills `out` when t is within [0, maxT]. */
export function rayVsCollider(
  c: Collider,
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  maxT: number,
  out: { t: number; nx: number; ny: number; nz: number },
): boolean {
  if (c.shape === 'box') {
    return rayBox(ox, oy, oz, dx, dy, dz, c.minX, c.maxX, c.y0, c.y1, c.minZ, c.maxZ, maxT, out);
  }
  if (c.shape === 'obb') {
    const rx = ox - c.cx;
    const rz = oz - c.cz;
    const lox = rx * c.ux + rz * c.uz;
    const loz = -rx * c.uz + rz * c.ux;
    const ldx = dx * c.ux + dz * c.uz;
    const ldz = -dx * c.uz + dz * c.ux;
    if (!rayBox(lox, oy, loz, ldx, dy, ldz, -c.hx, c.hx, c.y0, c.y1, -c.hz, c.hz, maxT, out)) return false;
    const nlx = out.nx;
    const nlz = out.nz;
    out.nx = nlx * c.ux - nlz * c.uz;
    out.nz = nlx * c.uz + nlz * c.ux;
    return true;
  }
  // vertical cylinder
  const px = ox - c.cx;
  const pz = oz - c.cz;
  const a = dx * dx + dz * dz;
  let bestT = Infinity;
  let bnx = 0;
  let bny = 0;
  let bnz = 0;
  if (a > 1e-12) {
    const b = 2 * (px * dx + pz * dz);
    const cc = px * px + pz * pz - c.r * c.r;
    const disc = b * b - 4 * a * cc;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      let t = (-b - s) / (2 * a);
      if (t < 0) t = (-b + s) / (2 * a);
      if (t >= 0 && t <= maxT) {
        const y = oy + dy * t;
        if (y >= c.y0 && y <= c.y1) {
          bestT = t;
          const hx = px + dx * t;
          const hz = pz + dz * t;
          const l = Math.hypot(hx, hz) || 1;
          bnx = hx / l;
          bnz = hz / l;
        }
      }
    }
  }
  if (Math.abs(dy) > 1e-9) {
    const cap = dy < 0 ? c.y1 : c.y0;
    const t = (cap - oy) / dy;
    if (t >= 0 && t <= maxT && t < bestT) {
      const hx = px + dx * t;
      const hz = pz + dz * t;
      if (hx * hx + hz * hz <= c.r * c.r) {
        bestT = t;
        bnx = 0;
        bnz = 0;
        bny = dy < 0 ? 1 : -1;
      }
    }
  }
  if (bestT === Infinity) return false;
  out.t = bestT;
  out.nx = bnx;
  out.ny = bny;
  out.nz = bnz;
  return true;
}

/* -------------------------------------------------------------- world ---- */

export class TavernCollisionWorld {
  readonly registry: TavernWorldRegistry;
  readonly colliders: Collider[] = [];
  private readonly byId = new Map<string, Collider>();
  private readonly patches: FloorPatch[] = [];
  private readonly doors = new Map<TavernDoorId, DoorRuntime>();

  constructor(registry: TavernWorldRegistry = TIMBER_LOBBY_WORLD_REGISTRY) {
    this.registry = registry;
    this.buildFloors();
    this.buildStatics();
    this.buildDoors();
  }

  /* --- collider management --- */

  addBox(
    id: string, minX: number, maxX: number, y0: number, y1: number, minZ: number, maxZ: number,
    opts: ColliderOptions = {},
  ): BoxCollider {
    const c: BoxCollider = {
      shape: 'box', id, kind: opts.kind ?? 'custom', y0, y1, minX, maxX, minZ, maxZ,
      enabled: true, blocksPlayer: opts.blocksPlayer ?? true, blocksProps: opts.blocksProps ?? true,
      walkableTop: opts.walkableTop ?? false, surface: opts.surface ?? 'furniture', friction: opts.friction ?? 0.6,
    };
    this.register(c);
    return c;
  }

  addCylinder(
    id: string, cx: number, cz: number, r: number, y0: number, y1: number, opts: ColliderOptions = {},
  ): CylinderCollider {
    const c: CylinderCollider = {
      shape: 'cylinder', id, kind: opts.kind ?? 'custom', y0, y1, cx, cz, r,
      enabled: true, blocksPlayer: opts.blocksPlayer ?? true, blocksProps: opts.blocksProps ?? true,
      walkableTop: false, surface: opts.surface ?? 'furniture', friction: opts.friction ?? 0.6,
    };
    this.register(c);
    return c;
  }

  addOrientedBox(
    id: string, cx: number, cz: number, hx: number, hz: number, yaw: number, y0: number, y1: number,
    opts: ColliderOptions = {},
  ): ObbCollider {
    const c: ObbCollider = {
      shape: 'obb', id, kind: opts.kind ?? 'custom', y0, y1, cx, cz, hx, hz, ux: Math.cos(yaw), uz: Math.sin(yaw),
      enabled: true, blocksPlayer: opts.blocksPlayer ?? true, blocksProps: opts.blocksProps ?? true,
      walkableTop: false, surface: opts.surface ?? 'furniture', friction: opts.friction ?? 0.6,
    };
    this.register(c);
    return c;
  }

  /** Bakes the world-space bounds of a GLB node (e.g. `COL_*`) into a box collider. */
  addBoxFromObject3D(object: Object3D, id: string, opts: ColliderOptions = {}): BoxCollider {
    object.updateWorldMatrix(true, true);
    const b = new Box3().setFromObject(object);
    return this.addBox(id, b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z, opts);
  }

  /** Create or move a dynamic cylinder (used for chairs / barrels that the player must not walk through). */
  upsertCylinder(
    id: string, cx: number, cz: number, r: number, y0: number, y1: number, opts: ColliderOptions = {},
  ): CylinderCollider {
    const ex = this.byId.get(id);
    if (ex && ex.shape === 'cylinder') {
      ex.cx = cx;
      ex.cz = cz;
      ex.r = r;
      ex.y0 = y0;
      ex.y1 = y1;
      return ex;
    }
    return this.addCylinder(id, cx, cz, r, y0, y1, { kind: 'prop', blocksProps: false, ...opts });
  }

  removeCollider(id: string): boolean {
    const c = this.byId.get(id);
    if (!c) return false;
    this.byId.delete(id);
    const i = this.colliders.indexOf(c);
    if (i >= 0) this.colliders.splice(i, 1);
    return true;
  }

  getCollider(id: string): Collider | undefined {
    return this.byId.get(id);
  }

  private register(c: Collider): void {
    if (this.byId.has(c.id)) this.removeCollider(c.id);
    this.byId.set(c.id, c);
    this.colliders.push(c);
  }

  /* --- doors --- */

  private buildDoors(): void {
    for (const def of this.registry.doors) {
      const collider = this.addOrientedBox(
        `door:${def.id}`, def.hinge[0], def.hinge[1], def.leafLength / 2, def.leafThickness / 2, 0,
        def.baseY, def.baseY + def.leafHeight, { kind: 'door', surface: 'furniture' },
      );
      const rt: DoorRuntime = { def, collider, angle: 0 };
      this.doors.set(def.id, rt);
      this.applyDoorAngle(rt.collider, def, 0);
    }
  }

  private applyDoorAngle(c: ObbCollider, def: DoorDef, angle: number): void {
    const phi = def.closedAngle + def.swingSign * angle;
    const ux = Math.cos(phi);
    const uz = Math.sin(phi);
    c.ux = ux;
    c.uz = uz;
    c.cx = def.hinge[0] + ux * def.leafLength * 0.5;
    c.cz = def.hinge[1] + uz * def.leafLength * 0.5;
  }

  getDoorDef(id: TavernDoorId): DoorDef {
    const d = this.doors.get(id);
    if (!d) throw new Error(`Unknown door ${id}`);
    return d.def;
  }

  getDoorAngle(id: TavernDoorId): number {
    return this.doors.get(id)?.angle ?? 0;
  }

  /** Moves the door leaf collider to the swing angle (0 = closed). */
  setDoorAngle(id: TavernDoorId, angle: number): void {
    const d = this.doors.get(id);
    if (!d) return;
    d.angle = angle;
    this.applyDoorAngle(d.collider, d.def, angle);
  }

  /** World position of the leaf's centre at the current angle (for prompts / look cones). */
  getDoorLeafCenter(id: TavernDoorId, out: Vector3): Vector3 {
    const d = this.doors.get(id);
    if (!d) return out.set(0, 0, 0);
    return out.set(d.collider.cx, d.def.baseY + d.def.leafHeight * 0.5, d.collider.cz);
  }

  /** Would the leaf, placed at `angle`, intersect any of the given circles? */
  doorOverlapsBlockers(id: TavernDoorId, angle: number, blockers: readonly CircleBlocker[]): boolean {
    const d = this.doors.get(id);
    if (!d) return false;
    const c = d.collider;
    const saveUx = c.ux;
    const saveUz = c.uz;
    const saveCx = c.cx;
    const saveCz = c.cz;
    this.applyDoorAngle(c, d.def, angle);
    let hit = false;
    for (const b of blockers) {
      if (b.y1 <= c.y0 || b.y0 >= c.y1) continue;
      if (circleVsCollider(c, b.x, b.z, b.r, b.x, b.z, SCRATCH_CONTACT) && SCRATCH_CONTACT.depth > 0.01) {
        hit = true;
        break;
      }
    }
    c.ux = saveUx;
    c.uz = saveUz;
    c.cx = saveCx;
    c.cz = saveCz;
    return hit;
  }

  /* --- static geometry --- */

  private buildFloors(): void {
    const r = this.registry;
    const g = r.groundFloor;
    this.patches.push({
      id: 'floor-1f', minX: g.x[0], maxX: g.x[1], minZ: g.z[0], maxZ: g.z[1],
      y: g.y, refZ: 0, slope: 0, holes: [], surface: 'floor', friction: 0.6,
    });
    // entry porch
    this.patches.push({
      id: 'porch', minX: -1.5, maxX: 1.5, minZ: 9.2, maxZ: 11.5,
      y: g.y, refZ: 0, slope: 0, holes: [], surface: 'porch', friction: 0.7,
    });
    const s = r.stairs;
    const y2 = r.secondFloor.y;
    const gal = r.secondFloor.eastGallery;
    const hall = r.secondFloor.northHallway;
    const stairWell: Rect = {
      minX: s.x[0], maxX: s.x[1], minZ: Math.min(s.startZ, s.endZ), maxZ: Math.max(s.startZ, s.endZ),
    };
    this.patches.push({
      id: 'gallery-2f', minX: gal.x[0], maxX: gal.x[1], minZ: gal.z[0], maxZ: gal.z[1],
      y: y2, refZ: 0, slope: 0, holes: [stairWell], surface: 'upper_floor', friction: 0.6,
    });
    this.patches.push({
      id: 'hallway-2f', minX: hall.x[0], maxX: hall.x[1], minZ: hall.z[0], maxZ: hall.z[1],
      y: y2, refZ: 0, slope: 0, holes: [], surface: 'upper_floor', friction: 0.6,
    });
    this.patches.push({
      id: 'ramp-east', minX: s.x[0], maxX: s.x[1], minZ: stairWell.minZ, maxZ: stairWell.maxZ,
      y: s.startY, refZ: s.startZ, slope: (s.endY - s.startY) / (s.endZ - s.startZ), holes: [],
      surface: 'stairs', friction: 0.7,
    });
  }

  private buildStatics(): void {
    const r = this.registry;
    const g = r.groundFloor;
    const wallTop1 = 3.3;
    const y2 = r.secondFloor.y;
    const W = (id: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
      this.addBox(id, x0, x1, y0, y1, z0, z1, { kind: 'wall' });

    // --- ground-floor shell (door gap x in [-1.1, 1.1] on the south wall is sealed by the entry doors)
    W('wall-1f-west', g.x[0] - 0.5, g.x[0], -1, wallTop1, g.z[0] - 0.5, g.z[1] + 0.5);
    W('wall-1f-east', g.x[1], g.x[1] + 0.5, -1, wallTop1, g.z[0] - 0.5, g.z[1] + 0.5);
    W('wall-1f-north', g.x[0] - 0.5, g.x[1] + 0.5, -1, wallTop1, g.z[0] - 0.5, g.z[0]);
    W('wall-1f-south-l', g.x[0] - 0.5, -1.1, -1, wallTop1, g.z[1], g.z[1] + 0.5);
    W('wall-1f-south-r', 1.1, g.x[1] + 0.5, -1, wallTop1, g.z[1], g.z[1] + 0.5);
    // porch rails
    W('porch-w', -1.7, -1.5, -1, 3, 9.7, 11.7);
    W('porch-e', 1.5, 1.7, -1, 3, 9.7, 11.7);
    W('porch-s', -1.7, 1.7, -1, 3, 11.5, 11.7);

    // --- second-floor shell (only matters for players standing on level 2)
    const hall = r.secondFloor.northHallway;
    const gal = r.secondFloor.eastGallery;
    W('wall-2f-west', hall.x[0] - 0.6, hall.x[0], y2 - 0.12, 7, gal.z[0] - 0.6, hall.z[1] + 0.2);
    W('wall-2f-east', gal.x[1], gal.x[1] + 0.6, y2 - 0.12, 7, gal.z[0] - 0.6, gal.z[1] + 0.2);
    W('wall-2f-north', hall.x[0] - 0.6, gal.x[1] + 0.6, y2 - 0.12, 7, gal.z[0] - 0.6, gal.z[0]);

    // --- balcony railings (jumpable: top is 1.03 m above the walking surface)
    const railTop = y2 + 1.03;
    this.addBox('rail-hall-south', hall.x[0], gal.x[0], y2 - 0.12, railTop, hall.z[1] - 0.1, hall.z[1] + 0.1, { kind: 'railing' });
    this.addBox('rail-gallery-west', gal.x[0] - 0.1, gal.x[0] + 0.1, y2 - 0.12, railTop, hall.z[1] - 0.1, gal.z[1] + 0.1, { kind: 'railing' });

    // --- stair west wall / banister (full height so nobody drops under the ramp)
    const s = r.stairs;
    this.addBox('stair-west-wall', s.x[0] - 0.05, s.x[0] + 0.05, 0, y2 + 1.2, Math.min(s.startZ, s.endZ), Math.max(s.startZ, s.endZ), { kind: 'stairs' });

    // --- guest room partitions (ground floor, then second floor)
    this.buildRooms('1f', 0, wallTop1, g.x[0], g.x[1], g.z[0], [
      { center: -5.65, x0: -7.1, x1: -4.3 },
      { center: 5.65, x0: 4.3, x1: 6.8 },
    ]);
    this.buildRooms('2f', y2 - 0.12, y2 + 3.2, hall.x[0], gal.x[1], gal.z[0], [
      { center: -5.65, x0: -7.0, x1: -4.3 },
      { center: -0.0, x0: -1.4, x1: 1.4 },
      { center: 5.65, x0: 4.3, x1: 6.9 },
    ]);

    // --- bar counter
    const bar = r.barCounter;
    this.addBox(
      'bar-counter',
      bar.position[0] - bar.halfExtents[0], bar.position[0] + bar.halfExtents[0], 0, bar.topY,
      bar.position[2] - bar.halfExtents[1], bar.position[2] + bar.halfExtents[1],
      { kind: 'furniture', walkableTop: true, surface: 'bar', friction: 0.35 },
    );

    // --- tables
    for (const t of r.tables) {
      this.addBox(
        t.id, t.position[0] - t.halfExtents[0], t.position[0] + t.halfExtents[0], 0, t.height,
        t.position[2] - t.halfExtents[1], t.position[2] + t.halfExtents[1],
        { kind: 'furniture', walkableTop: true, surface: 'table', friction: 0.45 },
      );
    }

    // --- fireplace
    const f = r.fireplace;
    this.addBox('fireplace', f.min[0], f.max[0], f.min[1], f.max[1], f.min[2], f.max[2], { kind: 'fireplace' });

    // --- beds
    for (const b of r.beds) {
      this.addBox(
        b.id, b.position[0] - b.halfExtents[0], b.position[0] + b.halfExtents[0], 0, b.mattressY,
        b.position[2] - b.halfExtents[1], b.position[2] + b.halfExtents[1],
        { kind: 'bed', walkableTop: true, surface: 'bed', friction: 0.8 },
      );
    }

    // --- bar stools (static anchors; chairs & barrels register dynamically through the prop system)
    for (const st of r.stools) {
      this.addCylinder(st.id, st.position[0], st.position[2], st.radius, 0, st.seatHeight, { kind: 'furniture' });
    }
  }

  private buildRooms(
    tag: string, y0: number, y1: number, westX: number, eastX: number, northZ: number,
    rooms: ReadonlyArray<{ center: number; x0: number; x1: number }>,
  ): void {
    const wallZ = -6.6;
    const t = 0.1;
    rooms.forEach((room, i) => {
      const n = i + 1;
      // door gap: hinge side is the registry hinge; gaps are always 1.0 m wide starting at the hinge
      const hinge = this.hingeXForRoom(tag, room.center);
      const gapLo = hinge;
      const gapHi = hinge + 1.0;
      if (gapLo > room.x0) this.addBox(`room-${tag}-${n}-front-a`, room.x0, gapLo, y0, y1, wallZ - t, wallZ + t, { kind: 'wall' });
      if (gapHi < room.x1) this.addBox(`room-${tag}-${n}-front-b`, gapHi, room.x1, y0, y1, wallZ - t, wallZ + t, { kind: 'wall' });
      // side partitions between rooms and the neighbouring space (skip the shell side)
      if (room.x0 > westX + 0.01) this.addBox(`room-${tag}-${n}-side-w`, room.x0 - t, room.x0 + t, y0, y1, northZ, wallZ + t, { kind: 'wall' });
      if (room.x1 < eastX - 0.01) this.addBox(`room-${tag}-${n}-side-e`, room.x1 - t, room.x1 + t, y0, y1, northZ, wallZ + t, { kind: 'wall' });
    });
  }

  private hingeXForRoom(tag: string, center: number): number {
    const floor = tag === '1f' ? 1 : 2;
    let best: DoorDef | null = null;
    let bestD = Infinity;
    for (const d of this.registry.doors) {
      if (d.floor !== floor || d.hinge[1] !== -6.6) continue;
      const mid = d.hinge[0] + d.leafLength * 0.5;
      const dist = Math.abs(mid - center);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    return best ? best.hinge[0] : center - 0.5;
  }

  /* --- surfaces --- */

  /** Read-only description of the walkable floor patches (used by renderers to draw matching geometry). */
  listFloorPatches(): readonly FloorPatchInfo[] {
    return this.patches;
  }

  /** Highest walkable / resting surface at (x, z) whose height is <= maxY. */
  getSupport(x: number, z: number, maxY: number, out: SupportHit = new SupportHit()): SupportHit | null {
    let best = -Infinity;
    for (const p of this.patches) {
      if (x < p.minX - EPS || x > p.maxX + EPS || z < p.minZ - EPS || z > p.maxZ + EPS) continue;
      let inHole = false;
      for (const h of p.holes) {
        if (x > h.minX + EPS && x < h.maxX - EPS && z > h.minZ + EPS && z < h.maxZ - EPS) {
          inHole = true;
          break;
        }
      }
      if (inHole) continue;
      const y = p.y + p.slope * (z - p.refZ);
      if (y <= maxY && y > best) {
        best = y;
        out.y = y;
        const l = Math.hypot(1, p.slope);
        out.nx = 0;
        out.ny = 1 / l;
        out.nz = p.slope === 0 ? 0 : -p.slope / l;
        out.friction = p.friction;
        out.surface = p.surface;
        out.id = p.id;
      }
    }
    for (const c of this.colliders) {
      if (!c.walkableTop || !c.enabled || c.shape !== 'box') continue;
      if (c.y1 > maxY || c.y1 <= best) continue;
      if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
      best = c.y1;
      out.y = c.y1;
      out.nx = 0;
      out.ny = 1;
      out.nz = 0;
      out.friction = c.friction;
      out.surface = c.surface;
      out.id = c.id;
    }
    return best === -Infinity ? null : out;
  }

  getSupportY(x: number, z: number, maxY: number): number | null {
    const h = this.getSupport(x, z, maxY, TMP_SUPPORT);
    return h ? h.y : null;
  }

  floorLevelAt(y: number): 1 | 2 {
    return y > SECOND_FLOOR_Y * 0.7 ? 2 : 1;
  }

  isOnStairs(x: number, z: number, y: number): boolean {
    const s = this.registry.stairs;
    if (x < s.x[0] || x > s.x[1]) return false;
    const lo = Math.min(s.startZ, s.endZ);
    const hi = Math.max(s.startZ, s.endZ);
    if (z < lo || z > hi) return false;
    const rampY = s.startY + ((z - s.startZ) / (s.endZ - s.startZ)) * (s.endY - s.startY);
    return Math.abs(y - rampY) < 0.3;
  }

  /* --- queries --- */

  /** Deepest overlap of a vertical cylinder with solid colliders (0 when free). */
  penetration(
    x: number, z: number, r: number, y0: number, y1: number,
    mask: 'player' | 'props', ignore: ReadonlySet<string> = EMPTY_IGNORE,
  ): number {
    let worst = 0;
    for (const c of this.colliders) {
      if (!c.enabled || (mask === 'player' ? !c.blocksPlayer : !c.blocksProps)) continue;
      if (c.y1 <= y0 || c.y0 >= y1 || ignore.has(c.id)) continue;
      if (circleVsCollider(c, x, z, r, x, z, SCRATCH_CONTACT) && SCRATCH_CONTACT.depth > worst) {
        worst = SCRATCH_CONTACT.depth;
      }
    }
    return worst;
  }

  /** A standing capsule at feet position (x, y, z) fits: no overlap and supported ground within reach. */
  isCapsuleFree(x: number, y: number, z: number, ignore: ReadonlySet<string> = EMPTY_IGNORE): boolean {
    if (this.penetration(x, z, PLAYER_RADIUS, y + MAX_STEP_HEIGHT, y + PLAYER_HEIGHT, 'player', ignore) > 0.005) return false;
    const sup = this.getSupport(x, z, y + MAX_STEP_HEIGHT + 1e-4, TMP_SUPPORT);
    return sup !== null && sup.y >= y - 0.5;
  }

  raycast(
    origin: Vector3, dir: Vector3, maxDist: number, opts: RayOptions = {},
  ): RayHit | null {
    const mask = opts.mask ?? 'all';
    const ignore = opts.ignore ?? EMPTY_IGNORE;
    let bestT = maxDist;
    let hitId: string | null = null;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (const c of this.colliders) {
      if (!c.enabled || ignore.has(c.id)) continue;
      if (mask === 'player' && !c.blocksPlayer) continue;
      if (mask === 'props' && !c.blocksProps) continue;
      if (mask === 'all' && c.kind === 'prop') continue;
      if (rayVsCollider(c, origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, bestT, RAY_SCRATCH) && RAY_SCRATCH.t < bestT) {
        bestT = RAY_SCRATCH.t;
        hitId = c.id;
        nx = RAY_SCRATCH.nx;
        ny = RAY_SCRATCH.ny;
        nz = RAY_SCRATCH.nz;
      }
    }
    if (hitId === null) return null;
    return {
      t: bestT, colliderId: hitId, nx, ny, nz,
      x: origin.x + dir.x * bestT, y: origin.y + dir.y * bestT, z: origin.z + dir.z * bestT,
    };
  }

  /** Collects blocker circles for dynamic-door stall tests. */
  static circleBlocker(x: number, z: number, r: number, y0: number, y1: number): CircleBlocker {
    return { x, z, r, y0, y1 };
  }
}

const TMP_SUPPORT = new SupportHit();

/* ------------------------------------------------- capsule controller ---- */

export interface CapsuleControllerOptions {
  radius?: number;
  height?: number;
  maxStepHeight?: number;
  gravity?: number;
  jumpSpeed?: number;
  groundAccel?: number;
  airAccel?: number;
  snapDownDistance?: number;
}

export class CapsuleCharacterController {
  readonly world: TavernCollisionWorld;
  readonly radius: number;
  readonly height: number;
  readonly maxStepHeight: number;
  readonly gravity: number;
  readonly jumpSpeed: number;
  readonly groundAccel: number;
  readonly airAccel: number;
  readonly snapDownDistance: number;

  /** feet position */
  readonly position = new Vector3();
  readonly velocity = new Vector3();
  readonly support = new SupportHit();
  grounded = false;
  /** true when the last step touched a wall; `wallNormal` is the last contact normal */
  touchedWall = false;
  readonly wallNormal = { x: 0, z: 0 };
  /** fall speed of the last landing (reset by the reader) */
  landedSpeed = 0;
  readonly ignore = new Set<string>();

  private readonly contact: Contact2D = { nx: 0, nz: 0, depth: 0 };
  private readonly tmpSupport = new SupportHit();

  constructor(world: TavernCollisionWorld, opts: CapsuleControllerOptions = {}) {
    this.world = world;
    this.radius = opts.radius ?? PLAYER_RADIUS;
    this.height = opts.height ?? PLAYER_HEIGHT;
    this.maxStepHeight = opts.maxStepHeight ?? MAX_STEP_HEIGHT;
    this.gravity = opts.gravity ?? GRAVITY;
    this.jumpSpeed = opts.jumpSpeed ?? JUMP_SPEED;
    this.groundAccel = opts.groundAccel ?? 42;
    this.airAccel = opts.airAccel ?? 7;
    this.snapDownDistance = opts.snapDownDistance ?? 0.45;
  }

  teleport(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    const sup = this.world.getSupport(x, z, y + this.maxStepHeight + 1e-4, this.tmpSupport);
    this.grounded = sup !== null && Math.abs(sup.y - y) < 0.05;
    if (this.grounded && sup) this.support.copy(sup);
  }

  /**
   * Advance the controller. `wishX/wishZ` is the desired horizontal velocity in m/s.
   * Internally sub-stepped so that no sub-step moves further than ~0.07 m.
   */
  step(dt: number, wishX: number, wishZ: number, jump: boolean): void {
    if (dt <= 0) return;
    const n = Math.max(1, Math.ceil(dt / (1 / 90)));
    const h = dt / n;
    let wantJump = jump;
    for (let i = 0; i < n; i++) {
      this.substep(h, wishX, wishZ, wantJump);
      wantJump = false;
    }
  }

  private substep(h: number, wishX: number, wishZ: number, jump: boolean): void {
    const v = this.velocity;
    const accel = (this.grounded ? this.groundAccel : this.airAccel) * h;
    const dvx = wishX - v.x;
    const dvz = wishZ - v.z;
    const dl = Math.hypot(dvx, dvz);
    if (dl <= accel || dl < 1e-6) {
      v.x = wishX;
      v.z = wishZ;
    } else {
      v.x += (dvx / dl) * accel;
      v.z += (dvz / dl) * accel;
    }

    if (jump && this.grounded) {
      v.y = this.jumpSpeed;
      this.grounded = false;
    }

    this.moveHorizontal(v.x * h, v.z * h);
    this.moveVertical(h);
  }

  /**
   * Externally push the capsule (e.g. a swinging door). Fully collision-resolved, so a cornered player
   * simply does not move; the caller decides what to do then.
   */
  nudge(dx: number, dz: number): void {
    const vx = this.velocity.x;
    const vz = this.velocity.z;
    this.moveHorizontal(dx, dz);
    this.velocity.x = vx;
    this.velocity.z = vz;
  }

  private moveHorizontal(dx: number, dz: number): void {
    const world = this.world;
    const p = this.position;
    const px = p.x;
    const pz = p.z;
    const yLo = p.y + this.maxStepHeight;
    const yHi = p.y + this.height;
    const r = this.radius;
    const ct = this.contact;
    let x = px + dx;
    let z = pz + dz;
    this.touchedWall = false;

    for (let it = 0; it < 6; it++) {
      let pushed = false;
      for (const c of world.colliders) {
        if (!c.enabled || !c.blocksPlayer) continue;
        if (c.y1 <= yLo || c.y0 >= yHi) continue;
        if (this.ignore.has(c.id)) continue;
        if (circleVsCollider(c, x, z, r, px, pz, ct)) {
          const push = ct.depth + 1e-4;
          x += ct.nx * push;
          z += ct.nz * push;
          pushed = true;
          this.touchedWall = true;
          this.wallNormal.x = ct.nx;
          this.wallNormal.z = ct.nz;
          // slide: strip the velocity component pushing into the surface
          const vn = this.velocity.x * ct.nx + this.velocity.z * ct.nz;
          if (vn < 0) {
            this.velocity.x -= vn * ct.nx;
            this.velocity.z -= vn * ct.nz;
          }
        }
      }
      if (!pushed) break;
    }

    // safety net: never accept a pose that still clips solid geometry
    if (world.penetration(x, z, r, yLo, yHi, 'player', this.ignore) > 0.02) {
      if (world.penetration(px, pz, r, yLo, yHi, 'player', this.ignore) <= 0.02) {
        x = px;
        z = pz;
        this.velocity.x = 0;
        this.velocity.z = 0;
      }
    }
    p.x = x;
    p.z = z;
  }

  private moveVertical(h: number): void {
    const p = this.position;
    const v = this.velocity;
    const reach = p.y + this.maxStepHeight + 1e-4;
    if (this.grounded && v.y <= 0) {
      const sup = this.world.getSupport(p.x, p.z, reach, this.tmpSupport);
      if (sup && sup.y >= p.y - this.snapDownDistance) {
        p.y = sup.y;
        v.y = 0;
        this.support.copy(sup);
        return;
      }
      this.grounded = false;
    }
    v.y -= this.gravity * h;
    const newY = p.y + v.y * h;
    if (v.y <= 0) {
      const sup = this.world.getSupport(p.x, p.z, reach, this.tmpSupport);
      if (sup && newY <= sup.y) {
        this.landedSpeed = Math.max(this.landedSpeed, -v.y);
        p.y = sup.y;
        v.y = 0;
        this.grounded = true;
        this.support.copy(sup);
        return;
      }
    }
    p.y = newY;
  }
}
