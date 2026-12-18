/**
 * TavernInteractionSystem.ts
 * ---------------------------------------------------------------------------
 * Contextual [E] interactions:
 *   - proximity + look-cone scanner emitting ONE clean `PlayerInteractionPrompt`
 *     (optionally carrying the companion [F] prop prompt as `secondary`)
 *   - hinged doors (Door_Entry_L/R, Door_Room_01..05): animated swing, collider follows the leaf, the swing stalls
 *     rather than clipping through the player / a chair, and every toggle goes through
 *     `useTavernLayoutStore.getState().toggleDoor(doorId)`
 *   - chairs & bar stools: smooth transition into a seated pose, stand-up at a collision-free exit
 *   - guest-room beds: lying pose, short rest fade (Day <-> Night hook), wake up beside the bed
 */
import { Euler, Vector3 } from 'three';
import {
  TAVERN_DOOR_IDS,
  type DoorSnapshot,
  type PlayerInteractionPrompt,
  type PlayerPosture,
  type PostureTransition,
  type TavernDoorId,
  type TavernEngineHooks,
  type TavernEvent,
  type TavernLayoutStoreApi,
  type TavernWorldRegistry,
} from '../tavernInteractionContract';
import type { BarkeepServiceController } from './BarkeepServiceController';
import { PROP_LABELS, type PropBody, type PropPhysicsSystem } from './PropPhysicsSystem';
import {
  PLAYER_HEIGHT,
  PLAYER_RADIUS,
  type CapsuleCharacterController,
  type CircleBlocker,
  type TavernCollisionWorld,
} from './TavernCollisionWorld';

export interface PlayerContext {
  /** feet position */
  position: Vector3;
  eye: Vector3;
  /** unit aim direction */
  forward: Vector3;
  yaw: number;
}

export interface InteractionDeps {
  registry: TavernWorldRegistry;
  world: TavernCollisionWorld;
  props: PropPhysicsSystem;
  barkeep: BarkeepServiceController;
  layoutStore: TavernLayoutStoreApi;
  controller: CapsuleCharacterController;
  emit: (event: TavernEvent) => void;
  getHooks: () => TavernEngineHooks;
}

export interface PoseOverride {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface DoorState {
  angle: number;
  blocked: boolean;
}

interface SeatTarget {
  id: string;
  kind: 'chair' | 'stool';
  propId: string | null;
  /** feet / root pose while seated */
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** facing direction (unit, x,z) of the seat */
  fx: number;
  fz: number;
  floorY: number;
}

interface Candidate {
  score: number;
  prompt: PlayerInteractionPrompt;
  run: () => boolean;
}

const DOOR_SWING_SPEED = 2.1;
const DOOR_RANGE = 1.9;
const SEAT_RANGE = 1.7;
const BED_RANGE = 2.2;
const BAR_ORDER_RANGE = 1.5;
const REST_FADE_OUT = 0.8;
const REST_FADE_IN = 0.9;

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

function lerpAngle(a: number, b: number, t: number): number {
  const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * t;
}

const DOOR_NAMES: Record<TavernDoorId, { en: string; az: string }> = {
  Door_Entry_L: { en: 'Tavern Door', az: 'Meyxana Qapısı' },
  Door_Entry_R: { en: 'Tavern Door', az: 'Meyxana Qapısı' },
  Door_Room_01: { en: 'Guest Room 1', az: 'Qonaq Otağı 1' },
  Door_Room_02: { en: 'Guest Room 2', az: 'Qonaq Otağı 2' },
  Door_Room_03: { en: 'Room 3 (upstairs)', az: 'Otaq 3 (yuxarı)' },
  Door_Room_04: { en: 'Room 4 (upstairs)', az: 'Otaq 4 (yuxarı)' },
  Door_Room_05: { en: 'Room 5 (upstairs)', az: 'Otaq 5 (yuxarı)' },
};

export class TavernInteractionSystem {
  private readonly d: InteractionDeps;

  /* posture state */
  posture: PlayerPosture = 'stand';
  transition: PostureTransition = 'none';
  blend = 0;
  seatId: string | null = null;
  bedId: string | null = null;
  fade = 0;
  readonly pose: PoseOverride = { x: 0, y: 0, z: 0, yaw: 0 };
  /** eye height above the pose root while seated / lying */
  poseEye = 1.18;

  prompt: PlayerInteractionPrompt | null = null;

  private readonly doors = new Map<TavernDoorId, DoorState>();
  private candidate: Candidate | null = null;
  private readonly blockers: CircleBlocker[] = [];

  private from: PoseOverride = { x: 0, y: 0, z: 0, yaw: 0 };
  private to: PoseOverride = { x: 0, y: 0, z: 0, yaw: 0 };
  private phaseT = 0;
  private phaseDur = 0.7;
  private seat: SeatTarget | null = null;
  private standBackup: PoseOverride = { x: 0, y: 0, z: 0, yaw: 0 };
  private exitKind: 'seat' | 'bed' = 'seat';
  private restPhase: 'none' | 'fade_out' | 'fade_in' | 'done' = 'none';
  private restT = 0;
  private wakeQueued = false;
  private readonly occupiedStools = new Set<string>();
  private readonly tmpA = new Vector3();
  private readonly tmpB = new Vector3();
  private readonly tmpEuler = new Euler();
  private readonly exitIgnore = new Set<string>();

  constructor(deps: InteractionDeps) {
    this.d = deps;
    for (const id of TAVERN_DOOR_IDS) this.doors.set(id, { angle: 0, blocked: false });
  }

  /** True while the avatar pose is driven by the posture machine instead of the capsule controller. */
  get poseActive(): boolean {
    return this.transition !== 'none';
  }

  /* ================================================================ doors */

  private maxAngle(id: TavernDoorId): number {
    return this.d.world.getDoorDef(id).maxOpenAngle;
  }

  isDoorOpen(id: TavernDoorId): boolean {
    return this.d.layoutStore.getState().openDoors[id];
  }

  getDoorAngle(id: TavernDoorId): number {
    return this.doors.get(id)?.angle ?? 0;
  }

  /** Animate door leaves toward the layout store state and keep their colliders in sync. */
  updateDoors(dt: number, playerPos: Vector3): void {
    const open = this.d.layoutStore.getState().openDoors;
    const blockers = this.blockers;
    this.d.props.collectBlockers(blockers);
    let playerBlocker: CircleBlocker | null = null;
    if (!this.poseActive || this.posture === 'stand') {
      playerBlocker = {
        x: playerPos.x, z: playerPos.z, r: PLAYER_RADIUS, y0: playerPos.y + 0.1, y1: playerPos.y + PLAYER_HEIGHT,
      };
      blockers.push(playerBlocker);
    }
    for (const id of TAVERN_DOOR_IDS) {
      const st = this.doors.get(id);
      if (!st) continue;
      const target = open[id] ? this.maxAngle(id) : 0;
      if (Math.abs(st.angle - target) < 1e-4) {
        st.angle = target;
        st.blocked = false;
        continue;
      }
      const step = DOOR_SWING_SPEED * dt;
      const next = st.angle < target ? Math.min(target, st.angle + step) : Math.max(target, st.angle - step);
      const hitsNow = this.d.world.doorOverlapsBlockers(id, st.angle, blockers);
      let hitsNext = this.d.world.doorOverlapsBlockers(id, next, blockers);
      if (hitsNext && !hitsNow && playerBlocker && this.poseFree()) {
        // the leaf meets the player: nudge them out of the way (collision-resolved, so never into a wall)
        if (this.d.world.doorOverlapsBlockers(id, next, [playerBlocker])) {
          this.pushPlayerFromLeaf(id, next, playerBlocker);
          hitsNext = this.d.world.doorOverlapsBlockers(id, next, blockers);
        }
      }
      if (hitsNext && !hitsNow) {
        if (!st.blocked) this.d.emit({ type: 'door_blocked', doorId: id });
        st.blocked = true;
        continue;
      }
      st.blocked = false;
      st.angle = next;
      this.d.world.setDoorAngle(id, next);
    }
  }

  private poseFree(): boolean {
    return this.transition === 'none';
  }

  private pushPlayerFromLeaf(id: TavernDoorId, angle: number, blocker: CircleBlocker): void {
    const def = this.d.world.getDoorDef(id);
    const phi = def.closedAngle + def.swingSign * angle;
    const tipX = def.hinge[0] + Math.cos(phi) * def.leafLength;
    const tipZ = def.hinge[1] + Math.sin(phi) * def.leafLength;
    const dist = this.pointToSegment(blocker.x, blocker.z, def.hinge[0], def.hinge[1], tipX, tipZ, this.tmpA);
    const need = PLAYER_RADIUS + def.leafThickness * 0.5 + 0.03 - dist;
    if (need <= 0) return;
    let dx = blocker.x - this.tmpA.x;
    let dz = blocker.z - this.tmpA.z;
    const l = Math.hypot(dx, dz);
    if (l < 1e-5) {
      dx = -Math.sin(phi);
      dz = Math.cos(phi);
    } else {
      dx /= l;
      dz /= l;
    }
    const amount = Math.min(need, 0.07);
    const ctrl = this.d.controller;
    ctrl.nudge(dx * amount, dz * amount);
    blocker.x = ctrl.position.x;
    blocker.z = ctrl.position.z;
  }

  writeDoorSnapshots(out: Record<TavernDoorId, DoorSnapshot>): void {
    const open = this.d.layoutStore.getState().openDoors;
    for (const id of TAVERN_DOOR_IDS) {
      const st = this.doors.get(id);
      const def = this.d.world.getDoorDef(id);
      const snap = out[id];
      if (!st) continue;
      snap.open = open[id];
      snap.angle = st.angle;
      snap.pivotYawDelta = -def.swingSign * st.angle;
      snap.blocked = st.blocked;
    }
  }

  toggleDoor(id: TavernDoorId): void {
    const store = this.d.layoutStore.getState();
    store.toggleDoor(id);
    this.d.emit({ type: 'door_toggle', doorId: id, open: this.d.layoutStore.getState().openDoors[id] });
  }

  /* ================================================================ scanning */

  private pointToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number, out: Vector3): number {
    const abx = bx - ax;
    const abz = bz - az;
    const l2 = abx * abx + abz * abz;
    let t = l2 > 0 ? ((px - ax) * abx + (pz - az) * abz) / l2 : 0;
    t = Math.min(1, Math.max(0, t));
    out.set(ax + abx * t, 0, az + abz * t);
    return Math.hypot(px - out.x, pz - out.z);
  }

  private cone(ctx: PlayerContext, x: number, y: number, z: number): number {
    const v = this.tmpB.set(x - ctx.eye.x, y - ctx.eye.y, z - ctx.eye.z);
    const l = v.length();
    if (l < 1e-5) return 1;
    return v.multiplyScalar(1 / l).dot(ctx.forward);
  }

  private mk(
    targetId: string,
    kind: PlayerInteractionPrompt['kind'],
    keyHint: PlayerInteractionPrompt['keyHint'],
    en: string,
    az: string,
    enabled = true,
    secondary: PlayerInteractionPrompt | null = null,
  ): PlayerInteractionPrompt {
    return { targetId, kind, keyHint, labelEn: en, labelAz: az, enabled, secondary };
  }

  private chairSeat(b: PropBody): SeatTarget {
    const origin = b.getOrigin(this.tmpA);
    const psi = this.tmpEuler.setFromQuaternion(b.quat, 'YXZ').y;
    const fx = Math.sin(psi);
    const fz = Math.cos(psi);
    return {
      id: b.id, kind: 'chair', propId: b.id, x: origin.x, y: origin.y, z: origin.z,
      yaw: Math.atan2(-fx, -fz), fx, fz, floorY: origin.y,
    };
  }

  private stoolSeat(index: number): SeatTarget {
    const s = this.d.registry.stools[index];
    const fx = -Math.sin(s.sitYaw);
    const fz = -Math.cos(s.sitYaw);
    return {
      id: s.id, kind: 'stool', propId: null, x: s.position[0], y: s.position[1] + Math.max(0, s.seatHeight - 0.46),
      z: s.position[2], yaw: s.sitYaw, fx, fz, floorY: s.position[1],
    };
  }

  isNearBar(ctx: PlayerContext): boolean {
    const bar = this.d.registry.barCounter;
    const px = ctx.position.x;
    const pz = ctx.position.z;
    if (ctx.position.y > 1) return false;
    const edge = bar.position[2] + bar.halfExtents[1];
    return (
      Math.abs(px - bar.position[0]) <= bar.halfExtents[0] + 0.3 &&
      pz >= edge - 0.05 &&
      pz <= edge + BAR_ORDER_RANGE
    );
  }

  /** Recompute the single best prompt for this frame. */
  scan(ctx: PlayerContext): PlayerInteractionPrompt | null {
    this.candidate = null;
    const held = this.d.props.getHeld();
    const grabPrompt = this.buildPropPrompt(held);

    if (this.transition !== 'none' || this.posture !== 'stand') {
      let p: PlayerInteractionPrompt | null = null;
      if (this.posture === 'sit') p = this.mk(this.seatId ?? 'seat', 'stand', 'E', 'Stand up', 'Qalx');
      if (this.posture === 'sleep') p = this.mk(this.bedId ?? 'bed', 'wake', 'E', 'Wake up', 'Oyan');
      if (this.transition === 'entering' && p) p.enabled = false;
      if (p) p.secondary = grabPrompt;
      this.prompt = p ?? grabPrompt;
      return this.prompt;
    }

    const cands: Candidate[] = [];
    this.collectDoorCandidates(ctx, cands);
    this.collectSeatCandidates(ctx, cands);
    this.collectBedCandidate(ctx, cands);
    this.collectBarCandidate(ctx, cands);

    let best: Candidate | null = null;
    for (const c of cands) if (!best || c.score < best.score) best = c;
    this.candidate = best;

    if (best) {
      this.prompt = { ...best.prompt, secondary: grabPrompt };
    } else {
      this.prompt = grabPrompt;
    }
    return this.prompt;
  }

  private buildPropPrompt(held: PropBody | null): PlayerInteractionPrompt | null {
    const props = this.d.props;
    if (held) {
      const label = PROP_LABELS[held.kind];
      const drink =
        held.kind === 'mug' && held.liquid > 0.01
          ? this.mk(held.id, 'drink', 'LMB', `Drink (hold)`, 'İç (basılı saxla)')
          : null;
      return this.mk(held.id, 'drop', 'F', `Set down ${label.en} · RMB throw`, `${label.az} yerə qoy · SAĞ klik at`, true, drink);
    }
    const h = props.getHighlighted();
    if (!h) return null;
    const label = PROP_LABELS[h.kind];
    return this.mk(h.id, 'grab', 'F', `Pick up ${label.en}`, `${label.az} götür`);
  }

  private collectDoorCandidates(ctx: PlayerContext, out: Candidate[]): void {
    const { registry } = this.d;
    const pos = ctx.position;
    for (const def of registry.doors) {
      if (Math.abs(pos.y - def.baseY) > 1.7) continue;
      const st = this.doors.get(def.id);
      const angle = st ? st.angle : 0;
      const phi = def.closedAngle + def.swingSign * angle;
      const tipX = def.hinge[0] + Math.cos(phi) * def.leafLength;
      const tipZ = def.hinge[1] + Math.sin(phi) * def.leafLength;
      const dist = this.pointToSegment(pos.x, pos.z, def.hinge[0], def.hinge[1], tipX, tipZ, this.tmpA);
      if (dist > DOOR_RANGE) continue;
      const near = this.tmpA;
      const dot = this.cone(ctx, near.x, def.baseY + 1.1, near.z);
      if (dist > 0.9 && dot < 0.55) continue;
      const isOpen = this.isDoorOpen(def.id);
      const name = DOOR_NAMES[def.id];
      const id = def.id;
      out.push({
        score: dist + (1 - dot) * 1.2,
        prompt: this.mk(
          id, 'door', 'E',
          `${isOpen ? 'Close' : 'Open'} ${name.en}`,
          `${name.az} ${isOpen ? 'bağla' : 'aç'}`,
        ),
        run: () => {
          this.toggleDoor(id);
          return true;
        },
      });
    }
  }

  private collectSeatCandidates(ctx: PlayerContext, out: Candidate[]): void {
    const pos = ctx.position;
    for (const b of this.d.props.bodies) {
      if (b.kind !== 'chair' || b.held || b.occupied || b.attachedTo) continue;
      if (b.uprightness() < 0.85 || b.speed() > 0.4) continue;
      const seat = this.chairSeat(b);
      if (Math.abs(seat.y - pos.y) > 1.0) continue;
      const dist = Math.hypot(seat.x - pos.x, seat.z - pos.z);
      if (dist > SEAT_RANGE) continue;
      const dot = this.cone(ctx, seat.x, seat.y + 0.45, seat.z);
      if (dist > 0.9 && dot < 0.55) continue;
      out.push({
        score: dist + (1 - dot) * 1.2 + 0.05,
        prompt: this.mk(b.id, 'sit', 'E', 'Sit on Chair', 'Stulda otur'),
        run: () => this.beginSit(seat, ctx),
      });
    }
    this.d.registry.stools.forEach((s, i) => {
      if (this.occupiedStools.has(s.id)) return;
      const seat = this.stoolSeat(i);
      if (Math.abs(seat.floorY - pos.y) > 1.0) return;
      const dist = Math.hypot(seat.x - pos.x, seat.z - pos.z);
      if (dist > SEAT_RANGE) return;
      const dot = this.cone(ctx, seat.x, s.seatHeight, seat.z);
      if (dist > 0.9 && dot < 0.55) return;
      out.push({
        score: dist + (1 - dot) * 1.2 + 0.05,
        prompt: this.mk(s.id, 'sit', 'E', 'Sit on Bar Stool', 'Bar stulunda otur'),
        run: () => this.beginSit(seat, ctx),
      });
    });
  }

  private collectBedCandidate(ctx: PlayerContext, out: Candidate[]): void {
    const pos = ctx.position;
    if (pos.y > 1.2) return;
    for (const bed of this.d.registry.beds) {
      const dist = Math.hypot(bed.position[0] - pos.x, bed.position[2] - pos.z);
      if (dist > BED_RANGE) continue;
      const dot = this.cone(ctx, bed.position[0], bed.mattressY, bed.position[2]);
      if (dist > 1.3 && dot < 0.3) continue;
      const id = bed.id;
      out.push({
        score: dist * 0.9 + (1 - dot),
        prompt: this.mk(id, 'sleep', 'E', 'Rest in Bed', 'Yatağa uzan və dincəl'),
        run: () => this.beginSleep(id, ctx),
      });
    }
  }

  private collectBarCandidate(ctx: PlayerContext, out: Candidate[]): void {
    if (!this.isNearBar(ctx)) return;
    const bar = this.d.registry.barCounter;
    const dot = this.cone(ctx, ctx.position.x, bar.topY, bar.position[2]);
    if (dot < 0.2) return;
    const busy = this.d.barkeep.isBusy();
    const dist = Math.abs(ctx.position.z - (bar.position[2] + bar.halfExtents[1]));
    out.push({
      score: dist * 0.8 + (1 - dot) * 0.8 + 0.6,
      prompt: busy
        ? this.mk('barkeep', 'order_ale', 'E', 'Barkeep is busy…', 'Bufetçi məşğuldur…', false)
        : this.mk('barkeep', 'order_ale', 'E', 'Order Ale', 'Ale sifariş et'),
      run: () => (busy ? false : this.d.barkeep.orderAle({ x: ctx.position.x, z: ctx.position.z })),
    });
  }

  /* ================================================================ actions */

  /** Execute the contextual [E] action. While seated / lying it stands the player up. */
  interact(ctx: PlayerContext): boolean {
    if (this.posture !== 'stand' || this.transition !== 'none') return this.requestStand();
    this.scan(ctx);
    const c = this.candidate;
    if (!c || !c.prompt.enabled) return false;
    return c.run();
  }

  private beginSit(seat: SeatTarget, ctx: PlayerContext): boolean {
    this.seat = seat;
    this.seatId = seat.id;
    this.posture = 'sit';
    this.exitKind = 'seat';
    this.poseEye = 1.18;
    this.standBackup = { x: ctx.position.x, y: ctx.position.y, z: ctx.position.z, yaw: ctx.yaw };
    this.from = { x: ctx.position.x, y: ctx.position.y, z: ctx.position.z, yaw: ctx.yaw };
    this.to = { x: seat.x, y: seat.y, z: seat.z, yaw: seat.yaw };
    this.startTransition('entering', 0.7);
    if (seat.propId) {
      this.d.props.setOccupied(seat.propId, true);
      this.d.controller.ignore.add(`prop:${seat.propId}`);
    } else {
      this.occupiedStools.add(seat.id);
      this.d.controller.ignore.add(seat.id);
    }
    this.d.emit({ type: 'sit', seatId: seat.id });
    return true;
  }

  private beginSleep(bedId: string, ctx: PlayerContext): boolean {
    const bed = this.d.registry.beds.find((b) => b.id === bedId);
    if (!bed) return false;
    this.seat = null;
    this.bedId = bed.id;
    this.posture = 'sleep';
    this.exitKind = 'bed';
    this.poseEye = 0.5;
    this.standBackup = { x: ctx.position.x, y: ctx.position.y, z: ctx.position.z, yaw: ctx.yaw };
    this.from = { x: ctx.position.x, y: ctx.position.y, z: ctx.position.z, yaw: ctx.yaw };
    this.to = { x: bed.position[0], y: bed.mattressY, z: bed.position[2], yaw: bed.lyingYaw };
    this.restPhase = 'none';
    this.restT = 0;
    this.wakeQueued = false;
    this.d.controller.ignore.add(bed.id);
    this.startTransition('entering', 1.0);
    this.d.emit({ type: 'sleep', bedId: bed.id });
    return true;
  }

  private startTransition(kind: PostureTransition, duration: number): void {
    this.transition = kind;
    this.phaseT = 0;
    this.phaseDur = duration;
    this.blend = kind === 'exiting' ? 1 : 0;
    this.pose.x = this.from.x;
    this.pose.y = this.from.y;
    this.pose.z = this.from.z;
    this.pose.yaw = this.from.yaw;
  }

  /** Stand up / wake up (smoothly, at a collision-free exit offset). Returns false if not possible right now. */
  requestStand(): boolean {
    if (this.posture === 'stand' && this.transition === 'none') return false;
    if (this.transition === 'entering' || this.transition === 'exiting') return false;
    if (this.posture === 'sleep' && this.restPhase !== 'done') {
      this.wakeQueued = true;
      return true;
    }
    return this.beginExit();
  }

  private beginExit(): boolean {
    const exit = this.exitKind === 'bed' ? this.findBedExit() : this.findSeatExit();
    this.from = { x: this.pose.x, y: this.pose.y, z: this.pose.z, yaw: this.pose.yaw };
    this.to = { x: exit.x, y: exit.y, z: exit.z, yaw: this.pose.yaw };
    const wasSleep = this.posture === 'sleep';
    this.posture = 'stand';
    this.startTransition('exiting', wasSleep ? 0.8 : 0.6);
    this.blend = 1;
    this.wakeQueued = false;
    return true;
  }

  private exitFree(x: number, y: number, z: number, fromX: number, fromZ: number, fromY: number): boolean {
    const { world } = this.d;
    if (!world.isCapsuleFree(x, y, z, this.exitIgnore)) return false;
    // the straight path from the seat must not cross a wall / table
    const dx = x - fromX;
    const dz = z - fromZ;
    const len = Math.hypot(dx, dz);
    if (len < 1e-4) return true;
    this.tmpA.set(fromX, fromY + 0.6, fromZ);
    this.tmpB.set(dx / len, 0, dz / len);
    const hit = world.raycast(this.tmpA, this.tmpB, len + PLAYER_RADIUS * 0.5, { mask: 'player', ignore: this.exitIgnore });
    return !hit;
  }

  private findSeatExit(): { x: number; y: number; z: number } {
    const seat = this.seat;
    const fallback = this.standBackup;
    if (!seat) return { x: fallback.x, y: fallback.y, z: fallback.z };
    this.exitIgnore.clear();
    if (seat.propId) this.exitIgnore.add(`prop:${seat.propId}`);
    else this.exitIgnore.add(seat.id);
    const rx = -seat.fz;
    const rz = seat.fx;
    const dirs: Array<[number, number]> = [
      [-seat.fx, -seat.fz],
      [rx, rz],
      [-rx, -rz],
      [seat.fx, seat.fz],
      [-seat.fx + rx, -seat.fz + rz],
      [-seat.fx - rx, -seat.fz - rz],
    ];
    for (const dist of [0.8, 1.0, 1.25]) {
      for (const [dx, dz] of dirs) {
        const l = Math.hypot(dx, dz) || 1;
        const x = seat.x + (dx / l) * dist;
        const z = seat.z + (dz / l) * dist;
        if (this.exitFree(x, seat.floorY, z, seat.x, seat.z, seat.floorY)) return { x, y: seat.floorY, z };
      }
    }
    const ring = this.searchRing(seat.x, seat.floorY, seat.z);
    if (ring) return ring;
    return { x: fallback.x, y: fallback.y, z: fallback.z };
  }

  private findBedExit(): { x: number; y: number; z: number } {
    const bed = this.d.registry.beds.find((b) => b.id === this.bedId);
    const fallback = this.standBackup;
    if (!bed) return { x: fallback.x, y: fallback.y, z: fallback.z };
    this.exitIgnore.clear();
    this.exitIgnore.add(bed.id);
    const bx = bed.position[0];
    const bz = bed.position[2];
    const y = bed.position[1];
    for (const side of [bed.wakeSideZ, -bed.wakeSideZ]) {
      for (const dx of [0, 0.5, -0.5, 0.9, -0.9]) {
        const z = bz + side * (bed.halfExtents[1] + PLAYER_RADIUS + 0.12);
        const x = bx + dx;
        if (this.exitFree(x, y, z, bx, bz, y)) return { x, y, z };
      }
    }
    const ring = this.searchRing(bx, y, bz);
    if (ring) return ring;
    return { x: fallback.x, y: fallback.y, z: fallback.z };
  }

  private searchRing(cx: number, y: number, cz: number): { x: number; y: number; z: number } | null {
    for (let r = 0.8; r <= 2.2; r += 0.2) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const x = cx + Math.cos(a) * r;
        const z = cz + Math.sin(a) * r;
        if (this.exitFree(x, y, z, cx, cz, y)) return { x, y, z };
      }
    }
    return null;
  }

  /* ================================================================ update */

  update(dt: number, ctxPos: Vector3): void {
    this.updateDoors(dt, ctxPos);
    switch (this.transition) {
      case 'entering': {
        this.phaseT += dt / this.phaseDur;
        const k = smooth(this.phaseT);
        this.blend = k;
        this.applyBlend(k);
        if (this.phaseT >= 1) {
          this.transition = 'settled';
          this.blend = 1;
          this.applyBlend(1);
          if (this.posture === 'sleep') {
            this.restPhase = 'fade_out';
            this.restT = 0;
          }
        }
        break;
      }
      case 'settled': {
        if (this.posture === 'sleep') this.updateRest(dt);
        break;
      }
      case 'exiting': {
        this.phaseT += dt / this.phaseDur;
        const k = smooth(this.phaseT);
        this.blend = 1 - k;
        this.applyBlend(k);
        if (this.phaseT >= 1) this.finishExit();
        break;
      }
      case 'none':
        break;
    }
  }

  private applyBlend(k: number): void {
    const a = this.from;
    const b = this.to;
    this.pose.x = a.x + (b.x - a.x) * k;
    this.pose.y = a.y + (b.y - a.y) * k;
    this.pose.z = a.z + (b.z - a.z) * k;
    this.pose.yaw = lerpAngle(a.yaw, b.yaw, k);
  }

  private updateRest(dt: number): void {
    switch (this.restPhase) {
      case 'fade_out': {
        this.restT += dt;
        this.fade = Math.min(1, this.restT / REST_FADE_OUT);
        if (this.restT >= REST_FADE_OUT) {
          const store = this.d.layoutStore.getState();
          const next = store.timeOfDay === 'day' ? 'night' : 'day';
          const hooks = this.d.getHooks();
          if (hooks.onToggleDayNight) hooks.onToggleDayNight(next);
          else store.toggleTimeOfDay();
          this.d.emit({ type: 'rest_cycle', to: next });
          this.restPhase = 'fade_in';
          this.restT = 0;
        }
        break;
      }
      case 'fade_in': {
        this.restT += dt;
        this.fade = Math.max(0, 1 - this.restT / REST_FADE_IN);
        if (this.restT >= REST_FADE_IN) {
          this.fade = 0;
          this.restPhase = 'done';
          if (this.wakeQueued) this.beginExit();
        }
        break;
      }
      default:
        break;
    }
  }

  private finishExit(): void {
    const { controller, props } = this.d;
    const wasBed = this.exitKind === 'bed';
    controller.teleport(this.to.x, this.to.y, this.to.z);
    if (this.seat) {
      if (this.seat.propId) {
        props.setOccupied(this.seat.propId, false);
        const b = props.get(this.seat.propId);
        if (b) b.asleep = true;
        controller.ignore.delete(`prop:${this.seat.propId}`);
      } else {
        this.occupiedStools.delete(this.seat.id);
        controller.ignore.delete(this.seat.id);
      }
      this.d.emit({ type: 'stand', seatId: this.seat.id });
    }
    if (wasBed && this.bedId) {
      controller.ignore.delete(this.bedId);
      this.d.emit({ type: 'wake', bedId: this.bedId });
    }
    this.transition = 'none';
    this.posture = 'stand';
    this.blend = 0;
    this.seat = null;
    this.seatId = null;
    this.bedId = null;
    this.restPhase = 'none';
    this.fade = 0;
  }

  /** Release every ignore / occupied registration (engine dispose / teleport). */
  reset(): void {
    if (this.seat?.propId) this.d.props.setOccupied(this.seat.propId, false);
    this.d.controller.ignore.clear();
    this.occupiedStools.clear();
    this.transition = 'none';
    this.posture = 'stand';
    this.seat = null;
    this.seatId = null;
    this.bedId = null;
    this.restPhase = 'none';
    this.fade = 0;
    this.blend = 0;
  }
}
