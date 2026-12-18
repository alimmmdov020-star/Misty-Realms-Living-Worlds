/**
 * BarkeepServiceController.ts
 * ---------------------------------------------------------------------------
 * Interactive barkeep NPC behind the bar. State machine:
 *
 *   idle -> taking_order -> walking_to_tap -> pouring_ale -> sliding_mug -> served -> idle
 *
 *  - `orderAle()` is triggered by the player's [E] prompt, or automatically when the player places an
 *    empty mug on the bar counter.
 *  - The barkeep turns to the customer, walks to the keg tap (tapPos), attaches an `ale_tankard.glb` mug,
 *    pours (liquid 0 -> 1 with a foam head and a particle stream), carries the mug along the bar and slides
 *    it to `serveCounterPos` with exact Coulomb wood-friction deceleration.
 *  - The mug is a regular grabbable `PropBody` from the moment it leaves the barkeep's hand.
 */
import { Vector3 } from 'three';
import type { BarkeepSnapshot, BarkeepStateId, TavernEvent, TavernWorldRegistry } from '../tavernInteractionContract';
import type { PropBody, PropPhysicsSystem } from './PropPhysicsSystem';
import type { TavernCollisionWorld } from './TavernCollisionWorld';

export interface BarkeepTimings {
  takeOrderSeconds: number;
  pourSeconds: number;
  walkSpeed: number;
  reachSeconds: number;
  servedSeconds: number;
  slideTimeoutSeconds: number;
}

export const DEFAULT_BARKEEP_TIMINGS: BarkeepTimings = {
  takeOrderSeconds: 1.0,
  pourSeconds: 2.6,
  walkSpeed: 1.7,
  reachSeconds: 0.3,
  servedSeconds: 1.4,
  slideTimeoutSeconds: 4,
};

const BAR_X_LIMIT = 2.8;
const REST_YAW = Math.PI; // facing the hall (+Z)

export interface PlayerXZ {
  x: number;
  z: number;
}

export interface BarkeepDeps {
  registry: TavernWorldRegistry;
  props: PropPhysicsSystem;
  world: TavernCollisionWorld;
  emit: (event: TavernEvent) => void;
  timings?: Partial<BarkeepTimings>;
}

function yawToward(dx: number, dz: number): number {
  return Math.atan2(-dx, -dz);
}

function turnToward(current: number, target: number, maxStep: number): number {
  let d = target - current;
  d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  if (Math.abs(d) <= maxStep) return target;
  return current + Math.sign(d) * maxStep;
}

function angleDiff(a: number, b: number): number {
  const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return Math.abs(d);
}

export class BarkeepServiceController {
  private readonly registry: TavernWorldRegistry;
  private readonly props: PropPhysicsSystem;
  private readonly world: TavernCollisionWorld;
  private readonly emit: (event: TavernEvent) => void;
  private readonly timings: BarkeepTimings;

  state: BarkeepStateId = 'idle';
  subPhase: BarkeepSnapshot['subPhase'] = 'none';
  anim: BarkeepSnapshot['anim'] = 'idle';
  readonly position = new Vector3();
  yaw = REST_YAW;
  mugId: string | null = null;
  pourProgress = 0;
  servedCount = 0;

  private timer = 0;
  private scanTimer = 0;
  private serveX = 0;
  private orderMugId: string | null = null;
  private mugCounter = 0;
  private slideStarted = false;
  private readonly streamFrom = new Vector3();
  private readonly streamTo = new Vector3();
  private streamActive = false;
  private readonly tmp = new Vector3();

  constructor(deps: BarkeepDeps) {
    this.registry = deps.registry;
    this.props = deps.props;
    this.world = deps.world;
    this.emit = deps.emit;
    this.timings = { ...DEFAULT_BARKEEP_TIMINGS, ...deps.timings };
    const s = deps.registry.barCounter.barkeepStandPos;
    this.position.set(s[0], 0, s[2]);
  }

  /** Player pressed [E] Order Ale. */
  orderAle(player: PlayerXZ): boolean {
    if (this.state !== 'idle') return false;
    this.beginOrder(player, null);
    return true;
  }

  isBusy(): boolean {
    return this.state !== 'idle';
  }

  private setState(next: BarkeepStateId): void {
    this.state = next;
    this.timer = 0;
    this.emit({ type: 'barkeep_state', state: next });
  }

  private clampServeX(x: number): number {
    return Math.min(BAR_X_LIMIT, Math.max(-BAR_X_LIMIT, x));
  }

  private beginOrder(player: PlayerXZ, mugId: string | null): void {
    this.orderMugId = mugId;
    const m = mugId ? this.props.get(mugId) : undefined;
    this.serveX = this.clampServeX(m ? m.pos.x : player.x);
    this.pourProgress = 0;
    this.slideStarted = false;
    this.emit({ type: 'order_ale' });
    this.setState('taking_order');
  }

  /** The nearest empty, resting mug the player left on the counter top. */
  private findEmptyMugOnCounter(): PropBody | null {
    const bar = this.registry.barCounter;
    for (const b of this.props.bodies) {
      if (b.kind !== 'mug' || b.held || b.attachedTo || b.script || b.kinematic) continue;
      if (b.liquid > 0.05 || b.sinceRelease < 0.8 || b.speed() > 0.1) continue;
      if (b.lastSurface !== 'bar') continue;
      if (Math.abs(b.pos.x - bar.position[0]) > bar.halfExtents[0]) continue;
      if (Math.abs(b.pos.z - bar.position[2]) > bar.halfExtents[1]) continue;
      if (Math.abs(b.yMin - bar.topY) > 0.04) continue;
      if (b.uprightness() < 0.9) continue;
      return b;
    }
    return null;
  }

  update(dt: number, player: PlayerXZ): void {
    this.streamActive = false;
    const t = this.timings;
    this.timer += dt;
    const bar = this.registry.barCounter;
    const stand = bar.barkeepStandPos;
    const tap = bar.tapPos;

    switch (this.state) {
      case 'idle': {
        this.subPhase = 'none';
        const home = this.walkTo(stand[0], stand[2], dt);
        if (home) {
          this.yaw = turnToward(this.yaw, REST_YAW, 4 * dt);
          this.anim = 'idle';
        }
        this.scanTimer -= dt;
        if (this.scanTimer <= 0) {
          this.scanTimer = 0.25;
          const mug = this.findEmptyMugOnCounter();
          if (mug) this.beginOrder(player, mug.id);
        }
        break;
      }
      case 'taking_order': {
        const target = yawToward(player.x - this.position.x, player.z - this.position.z);
        this.yaw = turnToward(this.yaw, target, 7 * dt);
        const facing = angleDiff(this.yaw, target) < 0.15;
        this.anim = facing ? 'greet' : 'turn';
        if (this.timer >= t.takeOrderSeconds && facing) {
          if (this.orderMugId) {
            const m = this.props.get(this.orderMugId);
            if (m) {
              m.attachedTo = 'barkeep';
              m.kinematic = true;
              m.grabbable = false;
              m.script = null;
              this.mugId = m.id;
            } else {
              this.orderMugId = null;
            }
          }
          this.setState('walking_to_tap');
        }
        break;
      }
      case 'walking_to_tap': {
        const arrived = this.walkTo(tap[0], stand[2], dt);
        this.anim = this.mugId ? 'carry' : 'walk';
        this.carryMug();
        if (arrived) {
          this.faceTap(dt, true);
          this.beginPour();
        }
        break;
      }
      case 'pouring_ale': {
        this.faceTap(dt, false);
        this.anim = 'pour';
        this.updatePour(dt);
        break;
      }
      case 'sliding_mug': {
        this.updateSlide(dt, player);
        break;
      }
      case 'served': {
        const target = yawToward(player.x - this.position.x, player.z - this.position.z);
        this.yaw = turnToward(this.yaw, target, 5 * dt);
        this.anim = 'greet';
        if (this.timer >= t.servedSeconds) {
          this.mugId = null;
          this.orderMugId = null;
          this.setState('idle');
        }
        break;
      }
    }
  }

  private faceTap(dt: number, snap: boolean): void {
    const tap = this.registry.barCounter.tapPos;
    const target = yawToward(tap[0] - this.position.x, tap[2] - this.position.z);
    this.yaw = snap ? target : turnToward(this.yaw, target, 8 * dt);
  }

  private beginPour(): void {
    const bar = this.registry.barCounter;
    const tap = bar.tapPos;
    if (this.mugId) {
      this.props.setKinematicPose(this.mugId, tap[0], bar.topY, tap[2], 0);
    } else {
      this.mugCounter++;
      const mug = this.props.spawn({
        id: `ale-mug-${this.mugCounter}`,
        kind: 'mug',
        position: [tap[0], bar.topY, tap[2]],
        liquid: 0,
        kinematic: true,
        grabbable: false,
        modelUrl: this.registry.aleTankardModelUrl,
      });
      mug.attachedTo = 'barkeep';
      this.mugId = mug.id;
    }
    const m = this.mugId ? this.props.get(this.mugId) : undefined;
    if (m) {
      m.setLiquid(0);
      m.foam = 0;
    }
    this.pourProgress = 0;
    this.emit({ type: 'pour_start' });
    this.setState('pouring_ale');
  }

  private updatePour(dt: number): void {
    const bar = this.registry.barCounter;
    const tap = bar.tapPos;
    this.pourProgress = Math.min(1, this.pourProgress + dt / this.timings.pourSeconds);
    const p = this.pourProgress;
    const m = this.mugId ? this.props.get(this.mugId) : undefined;
    if (m) {
      const fill = Math.min(1, p / 0.88);
      m.setLiquid(fill * fill * (3 - 2 * fill));
      const foamT = Math.max(0, (p - 0.55) / 0.45);
      m.foam = foamT * foamT * (3 - 2 * foamT) * 0.14;
      this.props.setKinematicPose(m.id, tap[0], bar.topY, tap[2], 0);
      // particle stream: spout -> surface of the rising ale
      this.streamFrom.set(tap[0], bar.topY + 0.34, tap[2]);
      this.streamTo.set(tap[0], bar.topY + 0.01 + 0.12 * m.liquid, tap[2]);
    }
    this.streamActive = p < 0.94;
    if (p >= 1) {
      if (m) m.setLiquid(1);
      this.emit({ type: 'pour_end' });
      this.subPhase = 'carrying';
      this.slideStarted = false;
      this.setState('sliding_mug');
    }
  }

  private carryMug(): void {
    if (!this.mugId) return;
    const bar = this.registry.barCounter;
    const f = this.tmp.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.props.setKinematicPose(
      this.mugId,
      this.position.x + f.x * 0.5,
      bar.topY,
      this.position.z + f.z * 0.5,
      this.yaw,
    );
  }

  private updateSlide(dt: number, player: PlayerXZ): void {
    const bar = this.registry.barCounter;
    const stand = bar.barkeepStandPos;
    const m = this.mugId ? this.props.get(this.mugId) : undefined;
    if (!m) {
      // the mug disappeared; reset gracefully
      this.subPhase = 'none';
      this.setState('idle');
      return;
    }
    if (!this.slideStarted) {
      this.subPhase = 'carrying';
      // follow the customer while carrying, within the bar's length
      this.serveX = this.clampServeX(player.x);
      const arrived = this.walkTo(this.serveX, stand[2], dt);
      this.anim = 'carry';
      this.carryMug();
      if (arrived) {
        this.yaw = turnToward(this.yaw, REST_YAW, 9 * dt);
        this.anim = 'slide';
        if (this.timer >= this.timeToReach() && angleDiff(this.yaw, REST_YAW) < 0.1) {
          this.releaseSlide(m);
        }
      } else {
        this.timer = 0;
      }
      return;
    }
    // sliding: wait for the mug to come to rest (or be grabbed)
    this.subPhase = 'sliding';
    this.anim = 'slide';
    const done = !m.script || m.held;
    if (done || this.timer > this.timings.slideTimeoutSeconds) {
      this.servedCount++;
      this.emit({ type: 'mug_served', propId: m.id });
      this.subPhase = 'none';
      this.setState('served');
    }
  }

  private timeToReach(): number {
    return this.timings.reachSeconds;
  }

  private releaseSlide(m: PropBody): void {
    const bar = this.registry.barCounter;
    const serve = bar.serveCounterPos;
    const stand = bar.barkeepStandPos;
    const startZ = stand[2] + 0.5;
    const sup = this.world.getSupport(this.serveX, serve[2], bar.topY + 0.05);
    const mu = sup ? sup.friction : 0.35;
    this.props.slideProp(m.id, this.serveX, bar.topY, startZ, this.serveX, serve[2], mu);
    this.slideStarted = true;
    this.timer = 0;
  }

  /** Move toward (tx, tz); returns true once arrived. */
  private walkTo(tx: number, tz: number, dt: number): boolean {
    const dx = tx - this.position.x;
    const dz = tz - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.02) {
      this.position.x = tx;
      this.position.z = tz;
      return true;
    }
    const step = Math.min(dist, this.timings.walkSpeed * dt);
    this.position.x += (dx / dist) * step;
    this.position.z += (dz / dist) * step;
    this.yaw = turnToward(this.yaw, yawToward(dx, dz), 9 * dt);
    this.anim = this.mugId && this.state !== 'idle' ? 'carry' : 'walk';
    return dist - step < 0.02;
  }

  getSnapshot(out: BarkeepSnapshot): BarkeepSnapshot {
    out.state = this.state;
    out.subPhase = this.subPhase;
    out.position.x = this.position.x;
    out.position.y = this.position.y;
    out.position.z = this.position.z;
    out.yaw = this.yaw;
    out.anim = this.anim;
    out.mugId = this.mugId;
    out.pourProgress = this.pourProgress;
    out.stream.active = this.streamActive;
    out.stream.from.x = this.streamFrom.x;
    out.stream.from.y = this.streamFrom.y;
    out.stream.from.z = this.streamFrom.z;
    out.stream.to.x = this.streamTo.x;
    out.stream.to.y = this.streamTo.y;
    out.stream.to.z = this.streamTo.z;
    out.servedCount = this.servedCount;
    return out;
  }
}

export function createBarkeepSnapshot(): BarkeepSnapshot {
  return {
    state: 'idle',
    subPhase: 'none',
    position: { x: 0, y: 0, z: 0 },
    yaw: REST_YAW,
    anim: 'idle',
    mugId: null,
    pourProgress: 0,
    stream: { active: false, from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 } },
    servedCount: 0,
  };
}
