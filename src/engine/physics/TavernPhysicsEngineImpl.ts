/**
 * TavernPhysicsEngineImpl.ts
 * ---------------------------------------------------------------------------
 * Implements `TavernPhysicsInteractionEngine` by composing:
 *   TavernCollisionWorld  (static + dynamic colliders, stairs, capsule controller)
 *   PropPhysicsSystem     (rigid props, grab / rotate / place / throw / drink)
 *   BarkeepServiceController (ale service state machine)
 *   TavernInteractionSystem  (doors, sit, sleep, prompts)
 *
 * The engine is renderer-agnostic and DOM-free: it can run in node (unit tests) or inside R3F.
 */
import { Euler, MathUtils, Vector3 } from 'three';
import {
  TAVERN_DOOR_IDS,
  TIMBER_LOBBY_WORLD_REGISTRY,
  type CameraLike,
  type CameraMode,
  type DoorSnapshot,
  type HumanoidAnimState,
  type TavernDoorId,
  type TavernEngineFrame,
  type TavernEngineHooks,
  type TavernEvent,
  type TavernLayoutStoreApi,
  type TavernPhysicsInteractionEngine,
  type TavernWorldRegistry,
} from '../tavernInteractionContract';
import { useTavernLayoutStore } from '../../store/useTavernLayoutStore';
import { BarkeepServiceController, createBarkeepSnapshot, type BarkeepTimings } from './BarkeepServiceController';
import { PropPhysicsSystem, type AimState } from './PropPhysicsSystem';
import { TavernCollisionWorld, CapsuleCharacterController } from './TavernCollisionWorld';
import { TavernInteractionSystem, type PlayerContext } from './TavernInteractionSystem';

export interface TavernEngineOptions {
  registry?: TavernWorldRegistry;
  /** defaults to the app-wide `useTavernLayoutStore` */
  layoutStore?: TavernLayoutStoreApi;
  hooks?: TavernEngineHooks;
  world?: TavernCollisionWorld;
  barkeepTimings?: Partial<BarkeepTimings>;
  /** spawn the registry's chairs / mugs / barrels etc. (default true) */
  spawnProps?: boolean;
}

export const WALK_SPEED = 2.1;
export const RUN_SPEED = 4.2;
export const EYE_HEIGHT = 1.58;
const MAX_CHARGE_SECONDS = 1.1;
const THIRD_PERSON_DEFAULT = 2.6;

export class TavernPhysicsEngineImpl implements TavernPhysicsInteractionEngine {
  readonly registry: TavernWorldRegistry;
  readonly world: TavernCollisionWorld;
  readonly controller: CapsuleCharacterController;
  readonly props: PropPhysicsSystem;
  readonly barkeep: BarkeepServiceController;
  readonly interaction: TavernInteractionSystem;
  private readonly layoutStore: TavernLayoutStoreApi;

  private hooks: TavernEngineHooks;
  private readonly frame: TavernEngineFrame;
  private readonly events: TavernEvent[] = [];

  /* look */
  private yaw = 0;
  private pitch = 0;
  private bodyYaw = 0;
  private cameraMode: CameraMode = 'first';
  private cameraDistance = THIRD_PERSON_DEFAULT;

  /* input */
  private moveX = 0;
  private moveZ = 0;
  private run = false;
  private jumpBuffer = 0;
  private standArmed = false;
  private wasStanding = true;

  /* throw charge */
  private charging = false;
  private charge = 0;

  /* animation one-shots */
  private oneShot: { state: HumanoidAnimState; remaining: number } | null = null;

  /* visual smoothing */
  private visualY = 0;
  private time = 0;
  private disposed = false;

  private readonly eye = new Vector3();
  private readonly forward = new Vector3();
  private readonly aim: AimState;
  private readonly ctx: PlayerContext;
  private readonly avatarPos = new Vector3();
  private readonly tmpDir = new Vector3();
  private readonly camPos = new Vector3();
  private readonly aimCamera: CameraLike;
  private readonly euler = new Euler();

  constructor(opts: TavernEngineOptions = {}) {
    this.registry = opts.registry ?? TIMBER_LOBBY_WORLD_REGISTRY;
    this.layoutStore = opts.layoutStore ?? useTavernLayoutStore;
    this.hooks = opts.hooks ?? {};
    this.world = opts.world ?? new TavernCollisionWorld(this.registry);
    this.controller = new CapsuleCharacterController(this.world);

    this.props = new PropPhysicsSystem(this.world);
    this.props.setEventSink((e) => this.pushEvent(e));

    if (opts.spawnProps !== false) {
      for (const p of this.registry.props) {
        this.props.spawn({
          id: p.id, kind: p.kind, position: p.position, yaw: p.yaw, liquid: p.liquid, asleep: true,
        });
      }
    }

    this.barkeep = new BarkeepServiceController({
      registry: this.registry,
      props: this.props,
      world: this.world,
      emit: (e) => this.pushEvent(e),
      timings: opts.barkeepTimings,
    });

    this.interaction = new TavernInteractionSystem({
      registry: this.registry,
      world: this.world,
      props: this.props,
      barkeep: this.barkeep,
      layoutStore: this.layoutStore,
      controller: this.controller,
      emit: (e) => this.pushEvent(e),
      getHooks: () => this.hooks,
    });

    const sp = this.registry.spawn;
    this.teleportPlayer(sp.position[0], sp.position[1], sp.position[2], sp.yaw);

    this.aim = { origin: this.eye, direction: this.forward, yaw: 0, pitch: 0 };
    this.ctx = { position: this.avatarPos, eye: this.eye, forward: this.forward, yaw: 0 };
    this.aimCamera = {
      position: this.eye,
      getWorldDirection: (target: Vector3): Vector3 => {
        this.computeForward();
        return target.copy(this.forward);
      },
    };

    const doors = {} as Record<TavernDoorId, DoorSnapshot>;
    for (const id of TAVERN_DOOR_IDS) doors[id] = { id, open: false, angle: 0, pivotYawDelta: 0, blocked: false };
    this.frame = {
      time: 0,
      player: {
        position: { x: 0, y: 0, z: 0 }, visualPosition: { x: 0, y: 0, z: 0 }, eye: { x: 0, y: 0, z: 0 },
        yaw: 0, pitch: 0, bodyYaw: 0, velocity: { x: 0, y: 0, z: 0 }, speed: 0, grounded: true,
        floorLevel: 1, onStairs: false, posture: 'stand', postureTransition: 'none', postureBlend: 0,
        seatId: null, bedId: null,
      },
      camera: { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, mode: 'first' },
      prompt: null,
      highlightedPropId: null,
      heldPropId: null,
      isCharging: false,
      throwCharge: 0,
      isDrinking: false,
      doors,
      props: [],
      propsVersion: -1,
      barkeep: createBarkeepSnapshot(),
      animation: { state: 'idle', timeScale: 1 },
      fade: 0,
      timeOfDay: this.layoutStore.getState().timeOfDay,
      events: this.events,
    };
    this.visualY = this.controller.position.y;
    this.update(0);
  }

  /* ================================================================ helpers */

  private pushEvent(e: TavernEvent): void {
    this.events.push(e);
    if (e.type === 'door_toggle' || e.type === 'order_ale') this.triggerOneShot('interact', 0.8);
    if (e.type === 'throw') this.triggerOneShot('throw', 0.7);
    this.hooks.onEvent?.(e);
  }

  private triggerOneShot(state: HumanoidAnimState, seconds: number): void {
    this.oneShot = { state, remaining: seconds };
  }

  private computeForward(): Vector3 {
    const cp = Math.cos(this.pitch);
    this.forward.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
    return this.forward;
  }

  /** Test / tooling helper: place the avatar on the ground at (x, y, z). */
  teleportPlayer(x: number, y: number, z: number, yaw = this.yaw): void {
    this.interaction?.reset();
    this.controller.teleport(x, y, z);
    this.yaw = yaw;
    this.bodyYaw = yaw;
    this.pitch = 0;
    this.visualY = y;
  }

  /** The avatar's current feet position (pose override while seated / lying). */
  getAvatarPosition(out: Vector3): Vector3 {
    if (this.interaction.poseActive) {
      const p = this.interaction.pose;
      return out.set(p.x, p.y, p.z);
    }
    return out.copy(this.controller.position);
  }

  setHooks(hooks: TavernEngineHooks): void {
    this.hooks = hooks;
  }

  /* ================================================================ input */

  setMoveInput(strafe: number, forward: number, run: boolean): void {
    this.moveX = MathUtils.clamp(strafe, -1, 1);
    this.moveZ = MathUtils.clamp(forward, -1, 1);
    this.run = run;
  }

  look(deltaYaw: number, deltaPitch: number): void {
    this.yaw += deltaYaw;
    this.pitch = MathUtils.clamp(this.pitch + deltaPitch, -1.45, 1.45);
  }

  jump(): void {
    this.jumpBuffer = 0.15;
  }

  toggleCameraMode(): CameraMode {
    this.cameraMode = this.cameraMode === 'first' ? 'third' : 'first';
    if (this.cameraMode === 'third' && this.cameraDistance < 1) this.cameraDistance = THIRD_PERSON_DEFAULT;
    return this.cameraMode;
  }

  zoomCamera(wheelDelta: number): CameraMode {
    if (wheelDelta === 0) return this.cameraMode;
    const step = Math.sign(wheelDelta) * 0.35;
    if (this.cameraMode === 'first') {
      if (step > 0) {
        this.cameraMode = 'third';
        this.cameraDistance = 1.2;
      }
    } else {
      this.cameraDistance = MathUtils.clamp(this.cameraDistance + step, 0.7, 5.5);
      if (step < 0 && this.cameraDistance <= 0.75) this.cameraMode = 'first';
    }
    return this.cameraMode;
  }

  interact(): boolean {
    this.refreshContext();
    return this.interaction.interact(this.ctx);
  }

  orderAle(): boolean {
    this.refreshContext();
    if (!this.interaction.isNearBar(this.ctx)) return false;
    return this.barkeep.orderAle({ x: this.avatarPos.x, z: this.avatarPos.z });
  }

  grabOrRelease(): boolean {
    this.refreshContext();
    if (this.props.getHeld()) {
      this.charging = false;
      this.charge = 0;
      return this.props.placeHeld();
    }
    return this.props.grab();
  }

  primaryAction(down: boolean): void {
    const held = this.props.getHeld();
    if (held) {
      this.props.setDrinking(down);
      return;
    }
    if (down) {
      this.refreshContext();
      this.props.updateHighlight(this.aim);
      this.props.grab();
    }
  }

  setThrowCharging(charging: boolean): void {
    if (charging) {
      if (this.props.getHeld() && !this.charging) {
        this.charging = true;
        this.charge = 0;
      }
      return;
    }
    if (!this.charging) return;
    const ratio = this.charge;
    this.charging = false;
    this.charge = 0;
    if (ratio >= 0.04) this.throwHeldProp(this.aimCamera, ratio);
  }

  /** Abort a throw charge without throwing (pointer unlock, window blur). */
  cancelThrowCharge(): void {
    this.charging = false;
    this.charge = 0;
  }

  rotateHeldProp(yawDelta: number, pitchDelta: number, rollDelta = 0): void {
    this.props.rotateHeldProp(yawDelta, pitchDelta, rollDelta);
  }

  throwHeldProp(camera: CameraLike, chargeRatio: number): boolean {
    this.charging = false;
    this.charge = 0;
    return this.props.throwHeldProp(camera, chargeRatio);
  }

  /* ================================================================ update */

  private refreshContext(): void {
    this.getAvatarPosition(this.avatarPos);
    this.computeForward();
    const inter = this.interaction;
    let eyeH = EYE_HEIGHT;
    if (inter.poseActive) eyeH = MathUtils.lerp(EYE_HEIGHT, inter.poseEye, inter.blend);
    const visY = inter.poseActive ? this.avatarPos.y : this.visualY;
    this.eye.set(this.avatarPos.x, visY + eyeH, this.avatarPos.z);
    this.aim.yaw = this.yaw;
    this.aim.pitch = this.pitch;
    this.ctx.yaw = this.yaw;
  }

  update(dt: number): TavernEngineFrame {
    if (this.disposed) return this.frame;
    const step = MathUtils.clamp(dt, 0, 0.05);
    this.events.length = 0;
    this.time += step;
    const inter = this.interaction;
    const ctrl = this.controller;

    // --- posture machine + doors
    this.getAvatarPosition(this.avatarPos);
    inter.update(step, this.avatarPos);

    // --- locomotion / stand-up keys
    const anyMove = Math.abs(this.moveX) > 0.1 || Math.abs(this.moveZ) > 0.1;
    if (inter.poseActive || inter.posture !== 'stand') {
      if (this.wasStanding) this.standArmed = false;
      if (!anyMove && this.jumpBuffer <= 0) this.standArmed = true;
      if (this.standArmed && inter.transition === 'settled' && (anyMove || this.jumpBuffer > 0)) {
        inter.requestStand();
      }
      if (inter.transition === 'entering') {
        this.yaw += angleDelta(this.yaw, inter.pose.yaw) * (1 - Math.exp(-4 * step));
      }
      this.wasStanding = false;
    } else {
      this.wasStanding = true;
      this.locomote(step);
    }
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - step);

    if (ctrl.position.y < -12 && !inter.poseActive) {
      const sp = this.registry.spawn;
      this.teleportPlayer(sp.position[0], sp.position[1], sp.position[2], sp.yaw);
    }

    // --- avatar / eye / aim
    this.getAvatarPosition(this.avatarPos);
    this.updateVisualY(step);
    this.refreshContext();

    // --- props (hold spring, rigid bodies, highlight)
    this.props.update(step, this.aim);
    if (this.charging) {
      if (!this.props.getHeld()) {
        this.charging = false;
        this.charge = 0;
      } else {
        this.charge = Math.min(1, this.charge + step / MAX_CHARGE_SECONDS);
      }
    }

    // --- NPC
    this.barkeep.update(step, { x: this.avatarPos.x, z: this.avatarPos.z });

    // --- prompt
    inter.scan(this.ctx);

    this.updateAnimationState(step);
    this.writeFrame();
    return this.frame;
  }

  private locomote(dt: number): void {
    const ctrl = this.controller;
    const held = this.props.getHeld();
    let mx = this.moveX;
    let mz = this.moveZ;
    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }
    let speed = this.run ? RUN_SPEED : WALK_SPEED;
    if (held) speed *= held.shape.mass > 10 ? 0.55 : held.kind === 'chair' ? 0.8 : 0.92;
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    const wishX = (rx * mx + fx * mz) * speed;
    const wishZ = (rz * mx + fz * mz) * speed;
    const wasGrounded = ctrl.grounded;
    const jumping = this.jumpBuffer > 0 && ctrl.grounded;
    ctrl.step(dt, wishX, wishZ, jumping);
    if (jumping) {
      this.jumpBuffer = 0;
      this.pushEvent({ type: 'jump' });
    }
    if (ctrl.landedSpeed > 0) {
      if (!wasGrounded || ctrl.landedSpeed > 2) this.pushEvent({ type: 'land', speed: ctrl.landedSpeed });
      ctrl.landedSpeed = 0;
    }

    // body facing: follows the camera in first person / while handling props, otherwise the move direction
    const moving = Math.hypot(ctrl.velocity.x, ctrl.velocity.z) > 0.3;
    if (this.cameraMode === 'first' || held || this.charging) {
      this.bodyYaw += angleDelta(this.bodyYaw, this.yaw) * (1 - Math.exp(-14 * dt));
    } else if (moving) {
      const target = Math.atan2(-ctrl.velocity.x, -ctrl.velocity.z);
      this.bodyYaw += angleDelta(this.bodyYaw, target) * (1 - Math.exp(-12 * dt));
    }
  }

  private updateVisualY(dt: number): void {
    const y = this.avatarPos.y;
    if (this.interaction.poseActive || !this.controller.grounded || Math.abs(y - this.visualY) > 0.8) {
      this.visualY = y;
    } else {
      this.visualY += (y - this.visualY) * (1 - Math.exp(-18 * dt));
    }
  }

  private updateAnimationState(dt: number): void {
    const inter = this.interaction;
    const anim = this.frame.animation;
    if (this.oneShot) {
      this.oneShot.remaining -= dt;
      if (this.oneShot.remaining <= 0) this.oneShot = null;
    }
    const ctrl = this.controller;
    const hspeed = Math.hypot(ctrl.velocity.x, ctrl.velocity.z);
    const held = this.props.getHeld();
    let state: HumanoidAnimState = 'idle';
    let timeScale = 1;
    if (inter.posture === 'sleep') state = 'sleep';
    else if (inter.posture === 'sit') state = 'sit';
    else if (inter.poseActive) state = 'idle';
    else if (this.oneShot) state = this.oneShot.state;
    else if (this.props.isDrinking()) state = 'drink';
    else if (held && held.kind !== 'mug' && hspeed < 0.2) state = 'hold_prop';
    else if (held && hspeed >= 0.2) {
      state = 'hold_prop';
      timeScale = MathUtils.clamp(hspeed / WALK_SPEED, 0.5, 1.6);
    } else if (hspeed > RUN_SPEED * 0.75) {
      state = 'run';
      timeScale = MathUtils.clamp(hspeed / RUN_SPEED, 0.6, 1.4);
    } else if (hspeed > 0.15) {
      state = 'walk';
      timeScale = MathUtils.clamp(hspeed / WALK_SPEED, 0.5, 1.5);
    } else if (held) state = 'hold_prop';
    anim.state = state;
    anim.timeScale = timeScale;
  }

  private writeFrame(): void {
    const f = this.frame;
    const inter = this.interaction;
    const ctrl = this.controller;
    f.time = this.time;

    const p = f.player;
    p.position.x = this.avatarPos.x;
    p.position.y = this.avatarPos.y;
    p.position.z = this.avatarPos.z;
    p.visualPosition.x = this.avatarPos.x;
    p.visualPosition.y = inter.poseActive ? this.avatarPos.y : this.visualY;
    p.visualPosition.z = this.avatarPos.z;
    p.eye.x = this.eye.x;
    p.eye.y = this.eye.y;
    p.eye.z = this.eye.z;
    p.yaw = this.yaw;
    p.pitch = this.pitch;
    p.bodyYaw = inter.poseActive ? inter.pose.yaw : this.bodyYaw;
    p.velocity.x = inter.poseActive ? 0 : ctrl.velocity.x;
    p.velocity.y = inter.poseActive ? 0 : ctrl.velocity.y;
    p.velocity.z = inter.poseActive ? 0 : ctrl.velocity.z;
    p.speed = Math.hypot(p.velocity.x, p.velocity.z);
    p.grounded = inter.poseActive ? true : ctrl.grounded;
    p.floorLevel = this.world.floorLevelAt(this.avatarPos.y);
    p.onStairs = this.world.isOnStairs(this.avatarPos.x, this.avatarPos.z, this.avatarPos.y);
    p.posture = inter.posture;
    p.postureTransition = inter.transition;
    p.postureBlend = inter.blend;
    p.seatId = inter.seatId;
    p.bedId = inter.bedId;

    this.writeCamera();

    f.prompt = inter.prompt;
    const hl = this.props.getHighlighted();
    f.highlightedPropId = hl ? hl.id : null;
    const held = this.props.getHeld();
    f.heldPropId = held ? held.id : null;
    f.isCharging = this.charging;
    f.throwCharge = this.charge;
    f.isDrinking = this.props.isDrinking();
    inter.writeDoorSnapshots(f.doors);
    f.props = this.props.writeSnapshots();
    f.propsVersion = this.props.version;
    this.barkeep.getSnapshot(f.barkeep);
    f.fade = inter.fade;
    f.timeOfDay = this.layoutStore.getState().timeOfDay;
  }

  private writeCamera(): void {
    const cam = this.frame.camera;
    cam.mode = this.cameraMode;
    cam.yaw = this.yaw;
    cam.pitch = this.pitch;
    const pos = this.camPos.copy(this.eye);
    if (this.cameraMode === 'third') {
      const back = this.tmpDir.copy(this.computeForward()).multiplyScalar(-1);
      let dist = this.cameraDistance;
      const ignore = this.controller.ignore;
      const hit = this.world.raycast(this.eye, back, dist + 0.25, { mask: 'player', ignore });
      if (hit) dist = Math.max(0.3, hit.t - 0.25);
      pos.addScaledVector(back, dist);
      const floor = this.world.getSupportY(pos.x, pos.z, pos.y + 0.3);
      if (floor !== null && pos.y < floor + 0.15) pos.y = floor + 0.15;
    }
    cam.position.x = pos.x;
    cam.position.y = pos.y;
    cam.position.z = pos.z;
  }

  /** Euler (YXZ) camera orientation for the renderer. */
  getCameraEuler(out: Euler = this.euler): Euler {
    return out.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  getFrame(): TavernEngineFrame {
    return this.frame;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.interaction.reset();
    this.props.dispose();
    this.hooks = {};
    this.events.length = 0;
  }
}

function angleDelta(from: number, to: number): number {
  return ((to - from + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
}
