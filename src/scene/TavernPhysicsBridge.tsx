/**
 * TavernPhysicsBridge.tsx
 * ---------------------------------------------------------------------------
 * Clean React Three Fiber integration for the Tavern physics & interaction engine.
 *
 *   const engine = useTavernPhysicsEngine({ onEvent });          // creates / disposes the engine
 *   <Canvas>  <TavernPhysicsBridge engine={engine} animator={humanoidController} />  </Canvas>
 *   <TavernPhysicsHud engine={engine} />                           // DOM overlay (no backdrop-filter)
 *
 * The bridge
 *   - steps the engine every frame and drives the first / third person camera (V or scroll zoom),
 *   - renders props (chairs, mugs with ale + foam, barrels, candlesticks, dice cups), the barkeep, the ale
 *     pour stream and a fallback avatar,
 *   - rotates the real hinged door nodes (`Door_Entry_L` ... `Door_Room_05`) found by name in the scene graph
 *     (GLB nodes or the procedural shell),
 *   - forwards `HumanoidAnimState` changes to the existing rig through the typed `HumanoidAnimationAdapter`.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactElement, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  TAVERN_DOOR_IDS,
  type BarkeepSnapshot,
  type CameraMode,
  type HumanoidAnimationAdapter,
  type HumanoidAnimState,
  type PlayerInteractionPrompt,
  type PlayerPosture,
  type PropKind,
  type PropSnapshot,
  type TavernDoorId,
  type TavernEngineFrame,
  type TavernEvent,
  type TimeOfDay,
} from '../engine/tavernInteractionContract';
import { TavernPhysicsEngineImpl, type TavernEngineOptions } from '../engine/physics/TavernPhysicsEngineImpl';

/* ====================================================================== */
/*  Hook                                                                   */
/* ====================================================================== */

export interface UseTavernPhysicsEngineOptions {
  /** SFX / VFX hook for every engine event (grab, throw, drink, door, pour, ...) */
  onEvent?: (event: TavernEvent) => void;
  engineOptions?: TavernEngineOptions;
  enabled?: boolean;
}

/**
 * Creates the physics engine once (StrictMode-safe: created in an effect, disposed on unmount).
 * Returns `null` for the first render.
 */
export function useTavernPhysicsEngine(options: UseTavernPhysicsEngineOptions = {}): TavernPhysicsEngineImpl | null {
  const [engine, setEngine] = useState<TavernPhysicsEngineImpl | null>(null);
  const onEventRef = useRef(options.onEvent);
  useEffect(() => {
    onEventRef.current = options.onEvent;
  }, [options.onEvent]);
  const engineOptions = options.engineOptions;
  const enabled = options.enabled ?? true;

  useEffect(() => {
    if (!enabled) {
      setEngine(null);
      return;
    }
    const e = new TavernPhysicsEngineImpl({
      ...engineOptions,
      hooks: { onEvent: (ev) => onEventRef.current?.(ev) },
    });
    setEngine(e);
    return () => {
      e.dispose();
      setEngine(null);
    };
  }, [enabled, engineOptions]);

  return engine;
}

/* ====================================================================== */
/*  HUD store (engine -> DOM, updated only when something visible changes) */
/* ====================================================================== */

export interface TavernHudState {
  prompt: PlayerInteractionPrompt | null;
  targeting: boolean;
  holding: boolean;
  charging: boolean;
  charge: number;
  drinking: boolean;
  fade: number;
  cameraMode: CameraMode;
  posture: PlayerPosture;
  timeOfDay: TimeOfDay;
  locked: boolean;
  dragLook: boolean;
}

const EMPTY_HUD: TavernHudState = {
  prompt: null, targeting: false, holding: false, charging: false, charge: 0, drinking: false, fade: 0,
  cameraMode: 'first', posture: 'stand', timeOfDay: 'day', locked: false, dragLook: false,
};

function promptKey(p: PlayerInteractionPrompt | null): string {
  if (!p) return '';
  return `${p.targetId}|${p.kind}|${p.keyHint}|${p.labelEn}|${p.enabled}|${promptKey(p.secondary)}`;
}

export class TavernHudStore {
  private state: TavernHudState = EMPTY_HUD;
  private key = '';
  private readonly listeners = new Set<() => void>();
  private lockRequester: (() => void) | null = null;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly getSnapshot = (): TavernHudState => this.state;

  private commit(next: TavernHudState): void {
    this.state = next;
    for (const l of this.listeners) l();
  }

  publish(frame: TavernEngineFrame): void {
    const s = this.state;
    const prompt = frame.prompt;
    const key = promptKey(prompt);
    const charge = Math.round(frame.throwCharge * 40) / 40;
    const fade = Math.round(frame.fade * 50) / 50;
    const targeting = !!prompt && (prompt.enabled || prompt.secondary !== null);
    const holding = frame.heldPropId !== null;
    if (
      key === this.key && targeting === s.targeting && holding === s.holding && frame.isCharging === s.charging &&
      charge === s.charge && frame.isDrinking === s.drinking && fade === s.fade && frame.camera.mode === s.cameraMode &&
      frame.player.posture === s.posture && frame.timeOfDay === s.timeOfDay
    ) {
      return;
    }
    this.key = key;
    this.commit({
      ...s, prompt, targeting, holding, charging: frame.isCharging, charge, drinking: frame.isDrinking, fade,
      cameraMode: frame.camera.mode, posture: frame.player.posture, timeOfDay: frame.timeOfDay,
    });
  }

  setLocked(locked: boolean): void {
    if (this.state.locked !== locked) this.commit({ ...this.state, locked });
  }

  setDragLook(dragLook: boolean): void {
    if (this.state.dragLook !== dragLook) this.commit({ ...this.state, dragLook });
  }

  setLockRequester(fn: (() => void) | null): void {
    this.lockRequester = fn;
  }

  requestLock(): void {
    this.lockRequester?.();
  }
}

const hudStores = new WeakMap<object, TavernHudStore>();

export function getTavernHudStore(engine: object): TavernHudStore {
  let s = hudStores.get(engine);
  if (!s) {
    s = new TavernHudStore();
    hudStores.set(engine, s);
  }
  return s;
}

/* ====================================================================== */
/*  Input                                                                  */
/* ====================================================================== */

const LOOK_SENSITIVITY = 0.0022;
const ROTATE_SENSITIVITY = 0.012;

function isTypingTarget(t: EventTarget | null): boolean {
  return t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
}

/** Keyboard / mouse / pointer-lock controller. Every listener is removed in `detach()`. */
class TavernInputController {
  private readonly keys = new Set<string>();
  private rotateKey: 'KeyR' | 'KeyQ' | null = null;
  private readonly disposers: Array<() => void> = [];

  constructor(
    private readonly engine: TavernPhysicsEngineImpl,
    private readonly element: HTMLElement,
    private readonly hud: TavernHudStore,
  ) {}

  private listen(target: EventTarget, type: string, handler: (e: Event) => void, options?: AddEventListenerOptions): void {
    target.addEventListener(type, handler, options);
    this.disposers.push(() => target.removeEventListener(type, handler, options));
  }

  private get active(): boolean {
    const s = this.hud.getSnapshot();
    return s.locked || s.dragLook;
  }

  attach(): void {
    const el = this.element;
    this.hud.setLockRequester(() => this.requestLock());

    this.listen(window, 'keydown', (e) => {
      if (!(e instanceof KeyboardEvent) || isTypingTarget(e.target) || !this.active) return;
      this.onKeyDown(e);
    });
    this.listen(window, 'keyup', (e) => {
      if (!(e instanceof KeyboardEvent)) return;
      this.onKeyUp(e);
    });
    this.listen(window, 'blur', () => this.releaseAll());
    this.listen(window, 'mousemove', (e) => {
      if (e instanceof MouseEvent) this.onMouseMove(e);
    });
    this.listen(el, 'mousedown', (e) => {
      if (e instanceof MouseEvent) this.onMouseDown(e);
    });
    this.listen(window, 'mouseup', (e) => {
      if (e instanceof MouseEvent) this.onMouseUp(e);
    });
    this.listen(el, 'contextmenu', (e) => e.preventDefault());
    this.listen(
      el,
      'wheel',
      (e) => {
        if (!(e instanceof WheelEvent)) return;
        e.preventDefault();
        if (!this.active) return;
        if (this.engine.getFrame().heldPropId) this.engine.rotateHeldProp(-Math.sign(e.deltaY) * 0.2, 0);
        else this.engine.zoomCamera(e.deltaY);
      },
      { passive: false },
    );
    this.listen(document, 'pointerlockchange', () => {
      const locked = document.pointerLockElement === el;
      this.hud.setLocked(locked);
      if (locked) this.hud.setDragLook(false);
      else this.releaseAll();
    });
    this.listen(document, 'pointerlockerror', () => this.hud.setDragLook(true));
  }

  detach(): void {
    this.releaseAll();
    for (const d of this.disposers) d();
    this.disposers.length = 0;
    this.hud.setLockRequester(null);
    if (document.pointerLockElement === this.element) document.exitPointerLock();
    this.hud.setLocked(false);
  }

  private requestLock(): void {
    try {
      const r: unknown = this.element.requestPointerLock();
      if (r instanceof Promise) r.catch(() => this.hud.setDragLook(true));
    } catch {
      this.hud.setDragLook(true);
    }
  }

  private releaseAll(): void {
    this.keys.clear();
    this.rotateKey = null;
    this.engine.setMoveInput(0, 0, false);
    this.engine.cancelThrowCharge();
    this.engine.primaryAction(false);
  }

  private updateMove(): void {
    const k = this.keys;
    const forward = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const strafe = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    this.engine.setMoveInput(strafe, forward, k.has('ShiftLeft') || k.has('ShiftRight'));
  }

  private onKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    switch (code) {
      case 'KeyW': case 'KeyA': case 'KeyS': case 'KeyD':
      case 'ArrowUp': case 'ArrowDown': case 'ArrowLeft': case 'ArrowRight':
      case 'ShiftLeft': case 'ShiftRight':
        e.preventDefault();
        this.keys.add(code);
        this.updateMove();
        break;
      case 'Space':
        e.preventDefault();
        if (!e.repeat) this.engine.jump();
        break;
      case 'KeyE':
        if (!e.repeat) this.engine.interact();
        break;
      case 'KeyF':
        if (!e.repeat) this.engine.grabOrRelease();
        break;
      case 'KeyG':
        this.engine.setThrowCharging(true);
        break;
      case 'KeyB':
        if (!e.repeat) this.engine.orderAle();
        break;
      case 'KeyV':
        if (!e.repeat) this.engine.toggleCameraMode();
        break;
      case 'KeyR':
      case 'KeyQ':
        this.rotateKey = code;
        break;
      default:
        break;
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    const code = e.code;
    if (this.keys.delete(code)) this.updateMove();
    if (code === 'KeyG') this.engine.setThrowCharging(false);
    if ((code === 'KeyR' || code === 'KeyQ') && this.rotateKey === code) this.rotateKey = null;
  }

  private onMouseMove(e: MouseEvent): void {
    const s = this.hud.getSnapshot();
    const dragging = s.dragLook && !s.locked && e.buttons !== 0;
    if (!s.locked && !dragging) return;
    const dx = e.movementX;
    const dy = e.movementY;
    if (this.rotateKey && this.engine.getFrame().heldPropId) {
      if (this.rotateKey === 'KeyR') this.engine.rotateHeldProp(-dx * ROTATE_SENSITIVITY, -dy * ROTATE_SENSITIVITY, 0);
      else this.engine.rotateHeldProp(0, -dy * ROTATE_SENSITIVITY, dx * ROTATE_SENSITIVITY);
      return;
    }
    this.engine.look(-dx * LOOK_SENSITIVITY, -dy * LOOK_SENSITIVITY);
  }

  private onMouseDown(e: MouseEvent): void {
    const s = this.hud.getSnapshot();
    if (!s.locked && !s.dragLook) {
      this.requestLock();
      return;
    }
    if (e.button === 2) this.engine.setThrowCharging(true);
    // in drag-look fallback the left button is reserved for looking around
    if (e.button === 0 && s.locked) this.engine.primaryAction(true);
  }

  private onMouseUp(e: MouseEvent): void {
    if (e.button === 2) this.engine.setThrowCharging(false);
    if (e.button === 0) this.engine.primaryAction(false);
  }
}

/* ====================================================================== */
/*  Procedural prop / NPC visuals                                          */
/* ====================================================================== */

interface PropInstance {
  group: THREE.Group;
  kind: PropKind;
  materials: THREE.MeshStandardMaterial[];
  liquid: THREE.Mesh | null;
  foam: THREE.Mesh | null;
  flame: THREE.Mesh | null;
  highlighted: boolean;
}

/** Shared geometries / base materials; per-prop material clones allow independent highlight glow. */
class PropVisuals {
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly baseMaterials: THREE.Material[] = [];
  readonly wood = this.material(new THREE.MeshStandardMaterial({ color: '#7a4a26', roughness: 0.82 }));
  readonly darkWood = this.material(new THREE.MeshStandardMaterial({ color: '#4d301a', roughness: 0.85 }));
  readonly metal = this.material(new THREE.MeshStandardMaterial({ color: '#7d7f86', roughness: 0.4, metalness: 0.7 }));
  readonly pewter = this.material(new THREE.MeshStandardMaterial({ color: '#a7acb4', roughness: 0.35, metalness: 0.65, side: THREE.DoubleSide }));
  readonly leather = this.material(new THREE.MeshStandardMaterial({ color: '#5d3b24', roughness: 0.7, side: THREE.DoubleSide }));
  readonly wax = this.material(new THREE.MeshStandardMaterial({ color: '#f1e6c8', roughness: 0.6 }));
  readonly liquidMat = this.material(
    new THREE.MeshStandardMaterial({ color: '#d98d24', emissive: '#5b2d00', emissiveIntensity: 0.45, roughness: 0.25, transparent: true, opacity: 0.93 }),
  );
  readonly foamMat = this.material(new THREE.MeshStandardMaterial({ color: '#f7e8bb', roughness: 0.9 }));
  readonly flameMat = new THREE.MeshBasicMaterial({ color: '#ffb54a' });

  readonly chairSeat = this.geo(new THREE.BoxGeometry(0.46, 0.05, 0.46));
  readonly chairBack = this.geo(new THREE.BoxGeometry(0.46, 0.46, 0.04));
  readonly chairLeg = this.geo(new THREE.BoxGeometry(0.05, 0.43, 0.05));
  readonly mugBody = this.geo(new THREE.CylinderGeometry(0.055, 0.05, 0.13, 20, 1, true));
  readonly mugBottom = this.geo(new THREE.CircleGeometry(0.05, 20).rotateX(-Math.PI / 2));
  readonly mugHandle = this.geo(new THREE.TorusGeometry(0.035, 0.008, 8, 16, Math.PI * 1.2));
  readonly liquidGeo = this.geo(new THREE.CylinderGeometry(0.0495, 0.0465, 1, 20));
  readonly barrelBody = this.geo(
    new THREE.LatheGeometry(
      [new THREE.Vector2(0.3, 0), new THREE.Vector2(0.355, 0.2), new THREE.Vector2(0.38, 0.45), new THREE.Vector2(0.355, 0.7), new THREE.Vector2(0.3, 0.9)],
      20,
    ),
  );
  readonly barrelHoop = this.geo(new THREE.TorusGeometry(0.364, 0.012, 6, 24).rotateX(Math.PI / 2));
  readonly barrelLid = this.geo(new THREE.CircleGeometry(0.3, 20).rotateX(-Math.PI / 2));
  readonly candleBase = this.geo(new THREE.CylinderGeometry(0.05, 0.06, 0.02, 16));
  readonly candleStem = this.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.18, 10));
  readonly candleCup = this.geo(new THREE.CylinderGeometry(0.03, 0.015, 0.03, 12));
  readonly candleWax = this.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.08, 10));
  readonly flameGeo = this.geo(new THREE.SphereGeometry(0.013, 8, 8));
  readonly cupBody = this.geo(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 16, 1, true));

  private geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private material<T extends THREE.Material>(m: T): T {
    this.baseMaterials.push(m);
    return m;
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.baseMaterials) m.dispose();
    this.flameMat.dispose();
    this.geometries.length = 0;
    this.baseMaterials.length = 0;
  }

  create(kind: PropKind, tankard: THREE.Object3D | null): PropInstance {
    const group = new THREE.Group();
    group.name = `prop:${kind}`;
    const materials: THREE.MeshStandardMaterial[] = [];
    const std = (base: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
      const m = base.clone();
      materials.push(m);
      return m;
    };
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    const inst: PropInstance = { group, kind, materials, liquid: null, foam: null, flame: null, highlighted: false };

    switch (kind) {
      case 'chair': {
        const wood = std(this.wood);
        const dark = std(this.darkWood);
        add(this.chairSeat, wood, 0, 0.435, 0);
        add(this.chairBack, dark, 0, 0.69, -0.21);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(this.chairLeg, dark, sx * 0.195, 0.215, sz * 0.195);
        break;
      }
      case 'mug': {
        const body = std(this.pewter);
        if (tankard) {
          const clone = tankard.clone(true);
          group.add(clone);
        } else {
          add(this.mugBody, body, 0, 0.065, 0);
          add(this.mugBottom, body, 0, 0.002, 0);
          const handle = add(this.mugHandle, body, 0.058, 0.065, 0);
          handle.rotation.z = -Math.PI * 0.6;
        }
        inst.liquid = add(this.liquidGeo, std(this.liquidMat), 0, 0.012, 0);
        inst.foam = add(this.liquidGeo, std(this.foamMat), 0, 0.12, 0);
        inst.liquid.visible = false;
        inst.foam.visible = false;
        break;
      }
      case 'barrel': {
        add(this.barrelBody, std(this.wood), 0, 0, 0);
        add(this.barrelLid, std(this.darkWood), 0, 0.9, 0);
        const metal = std(this.metal);
        add(this.barrelHoop, metal, 0, 0.2, 0);
        add(this.barrelHoop, metal, 0, 0.7, 0);
        add(this.barrelHoop, metal, 0, 0.45, 0).scale.set(1.045, 1, 1.045);
        break;
      }
      case 'candlestick': {
        const metal = std(this.metal);
        add(this.candleBase, metal, 0, 0.01, 0);
        add(this.candleStem, metal, 0, 0.11, 0);
        add(this.candleCup, metal, 0, 0.215, 0);
        add(this.candleWax, std(this.wax), 0, 0.26, 0);
        const flame = add(this.flameGeo, this.flameMat, 0, 0.325, 0);
        flame.scale.set(1, 1.8, 1);
        flame.castShadow = false;
        inst.flame = flame;
        break;
      }
      case 'dice_cup': {
        const leather = std(this.leather);
        add(this.cupBody, leather, 0, 0.045, 0);
        add(this.mugBottom, leather, 0, 0.002, 0).scale.set(0.9, 1, 0.9);
        break;
      }
    }
    return inst;
  }
}

interface HumanoidProxy {
  root: THREE.Group;
  body: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  head: THREE.Mesh;
  dispose(): void;
}

function createHumanoidProxy(colors: { skin: string; shirt: string; pants: string; apron?: string }): HumanoidProxy {
  const geoms: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const g = <T extends THREE.BufferGeometry>(x: T): T => {
    geoms.push(x);
    return x;
  };
  const m = (c: string): THREE.MeshStandardMaterial => {
    const x = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
    mats.push(x);
    return x;
  };
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const limb = (w: number, h: number, mat: THREE.Material, px: number, py: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(px, py, 0);
    const mesh = new THREE.Mesh(g(new THREE.BoxGeometry(w, h, w)), mat);
    mesh.position.y = -h / 2;
    mesh.castShadow = true;
    pivot.add(mesh);
    body.add(pivot);
    return pivot;
  };
  const pants = m(colors.pants);
  const shirt = m(colors.shirt);
  const skin = m(colors.skin);
  const legL = limb(0.15, 0.82, pants, -0.1, 0.82);
  const legR = limb(0.15, 0.82, pants, 0.1, 0.82);
  const torso = new THREE.Mesh(g(new THREE.BoxGeometry(0.44, 0.58, 0.24)), shirt);
  torso.position.y = 1.11;
  torso.castShadow = true;
  body.add(torso);
  if (colors.apron) {
    const apron = new THREE.Mesh(g(new THREE.BoxGeometry(0.4, 0.55, 0.02)), m(colors.apron));
    apron.position.set(0, 1.0, -0.13);
    body.add(apron);
  }
  const armL = limb(0.11, 0.55, shirt, -0.28, 1.38);
  const armR = limb(0.11, 0.55, shirt, 0.28, 1.38);
  const head = new THREE.Mesh(g(new THREE.SphereGeometry(0.125, 16, 12)), skin);
  head.position.y = 1.56;
  head.castShadow = true;
  body.add(head);
  return {
    root, body, armL, armR, legL, legR, head,
    dispose() {
      for (const x of geoms) x.dispose();
      for (const x of mats) x.dispose();
    },
  };
}

function poseHumanoid(
  h: HumanoidProxy,
  mode: 'idle' | 'walk' | 'run' | 'sit' | 'sleep' | 'carry' | 'pour' | 'slide' | 'greet' | 'hold' | 'throw' | 'drink',
  speed: number,
  t: number,
): void {
  h.body.position.set(0, 0, 0);
  h.body.rotation.set(0, 0, 0);
  h.legL.rotation.set(0, 0, 0);
  h.legR.rotation.set(0, 0, 0);
  h.armL.rotation.set(0, 0, 0);
  h.armR.rotation.set(0, 0, 0);
  const swing = Math.sin(t * (mode === 'run' ? 11 : 7)) * (mode === 'run' ? 0.9 : 0.55);
  switch (mode) {
    case 'walk':
    case 'run':
      h.legL.rotation.x = swing * Math.min(1, speed);
      h.legR.rotation.x = -swing * Math.min(1, speed);
      h.armL.rotation.x = -swing * 0.8;
      h.armR.rotation.x = swing * 0.8;
      break;
    case 'carry':
      h.legL.rotation.x = swing * 0.8;
      h.legR.rotation.x = -swing * 0.8;
      h.armL.rotation.x = -1.2;
      h.armR.rotation.x = -1.2;
      break;
    case 'hold':
      h.armL.rotation.x = -1.2;
      h.armR.rotation.x = -1.2;
      h.legL.rotation.x = swing * Math.min(1, speed) * 0.8;
      h.legR.rotation.x = -swing * Math.min(1, speed) * 0.8;
      break;
    case 'throw':
      h.armR.rotation.x = -2.4 + Math.sin(t * 14) * 0.5;
      break;
    case 'drink':
      h.armR.rotation.x = -2.1;
      h.head.position.y = 1.56;
      break;
    case 'pour':
      h.armR.rotation.x = -1.5 + Math.sin(t * 5) * 0.08;
      h.armL.rotation.x = -0.4;
      break;
    case 'slide':
      h.armR.rotation.x = -1.35;
      h.armL.rotation.x = -1.35;
      break;
    case 'greet':
      h.armR.rotation.z = -2.5 + Math.sin(t * 6) * 0.25;
      break;
    case 'sit':
      h.body.position.y = -0.36;
      h.legL.rotation.x = -Math.PI / 2;
      h.legR.rotation.x = -Math.PI / 2;
      h.armL.rotation.x = -0.5;
      h.armR.rotation.x = -0.5;
      break;
    case 'sleep':
      h.body.rotation.x = -Math.PI / 2;
      h.body.position.set(0, 0.16, 0.0);
      break;
    case 'idle':
      h.armL.rotation.x = Math.sin(t * 1.6) * 0.04;
      h.armR.rotation.x = -Math.sin(t * 1.6) * 0.04;
      break;
  }
}

/* ====================================================================== */
/*  Bridge component                                                       */
/* ====================================================================== */

export interface TavernPhysicsBridgeProps {
  engine: TavernPhysicsEngineImpl | null;
  /** existing rigged `HumanoidAnimationController`, wrapped in the typed adapter */
  animator?: HumanoidAnimationAdapter | null;
  /** optional rigged barkeeper, driven by the physics engine's service state */
  barkeepAnimator?: HumanoidAnimationAdapter | null;
  /** render a placeholder avatar in third person (default: only when no animator is supplied) */
  showFallbackAvatar?: boolean;
  /** optional loaded `ale_tankard.glb` scene used for served mugs */
  tankardModel?: THREE.Object3D | null;
  onFrame?: (frame: TavernEngineFrame) => void;
}

export function TavernPhysicsBridge(props: TavernPhysicsBridgeProps): ReactElement | null {
  if (!props.engine) return null;
  return <BridgeInner {...props} engine={props.engine} />;
}

const ONE_SHOT_STATES: ReadonlySet<HumanoidAnimState> = new Set<HumanoidAnimState>(['interact', 'throw']);
const UP = new THREE.Vector3(0, 1, 0);

function BridgeInner({
  engine,
  animator = null,
  barkeepAnimator = null,
  showFallbackAvatar,
  tankardModel = null,
  onFrame,
}: TavernPhysicsBridgeProps & { engine: TavernPhysicsEngineImpl }): ReactElement {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  const hud = useMemo(() => getTavernHudStore(engine), [engine]);
  const visuals = useMemo(() => new PropVisuals(), []);
  useEffect(() => () => visuals.dispose(), [visuals]);

  const propsRoot = useRef<THREE.Group>(null);
  const instances = useRef(new Map<string, PropInstance>());
  const lastPropsVersion = useRef(-1);
  const doorNodes = useRef(new Map<TavernDoorId, { node: THREE.Object3D; baseYaw: number }>());
  const lastAnim = useRef<{ state: HumanoidAnimState | ''; scale: number }>({ state: '', scale: 1 });
  const lastBarkeepAnim = useRef<HumanoidAnimState | ''>('');

  const barkeep = useMemo(() => createHumanoidProxy({ skin: '#d8a984', shirt: '#7a2e2e', pants: '#3a2c22', apron: '#e8dcc0' }), []);
  const avatar = useMemo(() => createHumanoidProxy({ skin: '#e0b48f', shirt: '#2f5d8a', pants: '#3b3b46' }), []);
  useEffect(() => () => barkeep.dispose(), [barkeep]);
  useEffect(() => () => avatar.dispose(), [avatar]);

  const droplets = useRef<THREE.InstancedMesh>(null);
  const stream = useRef<THREE.Mesh>(null);
  const dropGeo = useMemo(() => new THREE.SphereGeometry(0.011, 6, 6), []);
  const streamGeo = useMemo(() => new THREE.CylinderGeometry(0.007, 0.006, 1, 6), []);
  const ale = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e29a2c', emissive: '#6b3600', emissiveIntensity: 0.5, roughness: 0.2 }), []);
  useEffect(
    () => () => {
      dropGeo.dispose();
      streamGeo.dispose();
      ale.dispose();
    },
    [dropGeo, streamGeo, ale],
  );

  // input listeners
  useEffect(() => {
    const input = new TavernInputController(engine, gl.domElement, hud);
    input.attach();
    return () => input.detach();
  }, [engine, gl, hud]);

  // dispose prop instances on unmount
  useEffect(() => {
    const map = instances.current;
    return () => {
      for (const inst of map.values()) {
        inst.group.removeFromParent();
        for (const m of inst.materials) m.dispose();
      }
      map.clear();
      lastPropsVersion.current = -1;
    };
  }, []);

  const tmpV = useMemo(() => new THREE.Vector3(), []);
  const tmpV2 = useMemo(() => new THREE.Vector3(), []);
  const tmpQ = useMemo(() => new THREE.Quaternion(), []);
  const tmpM = useMemo(() => new THREE.Matrix4(), []);
  const tmpS = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  const reconcileProps = (list: readonly PropSnapshot[]): void => {
    const root = propsRoot.current;
    if (!root) return;
    const seen = new Set<string>();
    for (const p of list) {
      seen.add(p.id);
      let inst = instances.current.get(p.id);
      if (!inst) {
        inst = visuals.create(p.kind, p.modelUrl ? tankardModel : null);
        inst.group.name = p.id;
        root.add(inst.group);
        instances.current.set(p.id, inst);
      }
    }
    for (const [id, inst] of instances.current) {
      if (seen.has(id)) continue;
      inst.group.removeFromParent();
      for (const m of inst.materials) m.dispose();
      instances.current.delete(id);
    }
  };

  const bindDoors = (): void => {
    for (const id of TAVERN_DOOR_IDS) {
      const cur = doorNodes.current.get(id);
      if (cur && cur.node.parent) continue;
      const node = scene.getObjectByName(id);
      if (node) doorNodes.current.set(id, { node, baseYaw: node.rotation.y });
      else doorNodes.current.delete(id);
    }
  };

  useFrame((state, delta) => {
    const frame = engine.update(delta);
    const t = frame.time;

    // camera
    const cam = state.camera;
    cam.rotation.order = 'YXZ';
    cam.position.set(frame.camera.position.x, frame.camera.position.y, frame.camera.position.z);
    cam.rotation.set(frame.camera.pitch, frame.camera.yaw, 0);

    // props
    if (frame.propsVersion !== lastPropsVersion.current) {
      reconcileProps(frame.props);
      lastPropsVersion.current = frame.propsVersion;
    }
    for (const p of frame.props) {
      const inst = instances.current.get(p.id);
      if (!inst) continue;
      inst.group.position.set(p.position.x, p.position.y, p.position.z);
      inst.group.quaternion.set(p.quaternion.x, p.quaternion.y, p.quaternion.z, p.quaternion.w);
      if (inst.highlighted !== p.highlighted) {
        inst.highlighted = p.highlighted;
        for (const m of inst.materials) {
          m.emissive.set(p.highlighted ? '#ffcf5a' : '#000000');
          m.emissiveIntensity = p.highlighted ? 0.45 : 0;
        }
        // keep the ale glow
        if (inst.liquid) {
          const lm = inst.liquid.material;
          if (lm instanceof THREE.MeshStandardMaterial) {
            lm.emissive.set('#5b2d00');
            lm.emissiveIntensity = p.highlighted ? 0.9 : 0.45;
          }
        }
      }
      if (inst.liquid && inst.foam) {
        const level = Math.min(1, Math.max(0, p.liquid));
        const hasLiquid = level > 0.004;
        inst.liquid.visible = hasLiquid;
        if (hasLiquid) {
          const h = 0.105 * level;
          inst.liquid.scale.set(1, Math.max(0.001, h), 1);
          inst.liquid.position.y = 0.012 + h / 2;
        }
        const foamH = p.foam * 0.5;
        inst.foam.visible = hasLiquid && foamH > 0.002;
        if (inst.foam.visible) {
          inst.foam.scale.set(1.02, foamH, 1.02);
          inst.foam.position.y = 0.012 + 0.105 * level + foamH / 2;
        }
      }
      if (inst.flame) {
        inst.flame.visible = p.lit;
        const f = 1 + Math.sin(t * 17 + p.position.x * 9) * 0.12 + Math.sin(t * 29 + p.position.z * 5) * 0.08;
        inst.flame.scale.set(f * 0.95, 1.8 * f, f * 0.95);
      }
    }

    // doors
    bindDoors();
    for (const id of TAVERN_DOOR_IDS) {
      const d = doorNodes.current.get(id);
      if (d) d.node.rotation.y = d.baseYaw + frame.doors[id].pivotYawDelta;
    }

    // barkeep
    if (barkeepAnimator) {
      const state: HumanoidAnimState =
        frame.barkeep.anim === 'walk' || frame.barkeep.anim === 'carry' || frame.barkeep.anim === 'slide'
          ? 'walk'
          : frame.barkeep.anim === 'pour' || frame.barkeep.anim === 'greet'
            ? 'interact'
            : 'idle';
      if (state !== lastBarkeepAnim.current) {
        lastBarkeepAnim.current = state;
        barkeepAnimator.setState(state, {
          timeScale: 1,
          loop: state !== 'interact',
          fadeSeconds: 0.2,
        });
      }
      barkeepAnimator.setRootPose?.(frame.barkeep.position, frame.barkeep.yaw, true);
      barkeep.root.visible = false;
    } else {
      barkeep.root.visible = true;
      poseBarkeep(barkeep, frame.barkeep, t);
    }

    // pour stream
    updateStream(frame.barkeep, t);

    // avatar
    const third = frame.camera.mode === 'third';
    const showAvatar = showFallbackAvatar ?? !animator;
    avatar.root.visible = third && showAvatar;
    if (avatar.root.visible) {
      const pl = frame.player;
      avatar.root.position.set(pl.visualPosition.x, pl.visualPosition.y, pl.visualPosition.z);
      avatar.root.rotation.y = pl.bodyYaw;
      poseHumanoid(avatar, avatarMode(frame.animation.state), frame.player.speed / 2, t);
    }

    // existing humanoid rig
    if (animator) {
      const a = frame.animation;
      if (a.state !== lastAnim.current.state || Math.abs(a.timeScale - lastAnim.current.scale) > 0.08) {
        lastAnim.current = { state: a.state, scale: a.timeScale };
        animator.setState(a.state, {
          timeScale: a.timeScale,
          loop: !ONE_SHOT_STATES.has(a.state),
          fadeSeconds: a.state === 'sit' || a.state === 'sleep' ? 0.35 : 0.2,
        });
      }
      animator.setRootPose?.(frame.player.visualPosition, frame.player.bodyYaw, third || frame.player.posture !== 'stand');
    }

    hud.publish(frame);
    onFrame?.(frame);
  });

  const updateStream = (b: BarkeepSnapshot, t: number): void => {
    const mesh = stream.current;
    const inst = droplets.current;
    if (!mesh || !inst) return;
    mesh.visible = b.stream.active;
    inst.visible = b.stream.active;
    if (!b.stream.active) return;
    const from = tmpV.set(b.stream.from.x, b.stream.from.y, b.stream.from.z);
    const to = tmpV2.set(b.stream.to.x, b.stream.to.y, b.stream.to.z);
    const len = from.distanceTo(to);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.scale.set(1, Math.max(0.001, len), 1);
    tmpQ.setFromUnitVectors(UP, to.clone().sub(from).normalize());
    mesh.quaternion.copy(tmpQ);
    const n = inst.count;
    for (let i = 0; i < n; i++) {
      const k = (t * 2.4 + i / n) % 1;
      tmpM.compose(
        tmpV.clone().lerp(to, k).add(new THREE.Vector3(Math.sin(i * 7.3 + t * 9) * 0.012 * k, 0, Math.cos(i * 5.1 + t * 8) * 0.012 * k)),
        tmpQ.identity(),
        tmpS,
      );
      inst.setMatrixAt(i, tmpM);
    }
    inst.instanceMatrix.needsUpdate = true;
  };

  const poseBarkeep = (h: HumanoidProxy, b: BarkeepSnapshot, t: number): void => {
    h.root.position.set(b.position.x, b.position.y, b.position.z);
    h.root.rotation.y = b.yaw;
    const mode =
      b.anim === 'walk' ? 'walk' : b.anim === 'carry' ? 'carry' : b.anim === 'pour' ? 'pour' : b.anim === 'slide' ? 'slide' : b.anim === 'greet' ? 'greet' : 'idle';
    poseHumanoid(h, mode, 1, t);
  };

  return (
    <group name="tavern-physics-bridge">
      <group ref={propsRoot} name="tavern-props" />
      <primitive object={barkeep.root} name="Barkeep" />
      <primitive object={avatar.root} name="PlayerFallbackAvatar" />
      <mesh ref={stream} geometry={streamGeo} material={ale} visible={false} frustumCulled={false} />
      <instancedMesh ref={droplets} args={[dropGeo, ale, 14]} visible={false} frustumCulled={false} />
    </group>
  );
}

function avatarMode(state: HumanoidAnimState): Parameters<typeof poseHumanoid>[1] {
  switch (state) {
    case 'hold_prop':
      return 'hold';
    case 'interact':
      return 'greet';
    case 'sit':
    case 'sleep':
    case 'walk':
    case 'run':
    case 'throw':
    case 'drink':
    case 'idle':
      return state;
  }
}

/* ====================================================================== */
/*  HUD (DOM) — zero backdrop-filter                                       */
/* ====================================================================== */

const noopSubscribe = (): (() => void) => () => undefined;
const getEmptyHud = (): TavernHudState => EMPTY_HUD;

function KeyCap({ children, dim }: { children: string; dim?: boolean }): ReactElement {
  return (
    <span
      className={`inline-flex min-w-[1.6rem] items-center justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-bold ${
        dim ? 'border-stone-500 bg-stone-700 text-stone-300' : 'border-amber-300 bg-amber-100 text-stone-900'
      }`}
    >
      {children}
    </span>
  );
}

function PromptPill({ prompt }: { prompt: PlayerInteractionPrompt }): ReactElement {
  return (
    <div
      className={`flex items-center gap-2.5 rounded-full border px-4 py-2 shadow-lg ${
        prompt.enabled ? 'border-amber-200/40 bg-stone-900/90 text-amber-50' : 'border-stone-600 bg-stone-900/80 text-stone-400'
      }`}
      data-testid="tavern-prompt"
    >
      <KeyCap dim={!prompt.enabled}>{prompt.keyHint}</KeyCap>
      <div className="leading-tight">
        <div className="text-sm font-semibold">{prompt.labelEn}</div>
        <div className="text-[11px] opacity-70">{prompt.labelAz}</div>
      </div>
    </div>
  );
}

export interface TavernPhysicsHudProps {
  engine: TavernPhysicsEngineImpl | null;
  language?: 'en' | 'az';
  /** extra content (controls list) shown on the "click to enter" card */
  helpContent?: ReactNode;
}

/** Diegetic crosshair, contextual `[E] / [F]` prompt pill, throw charge bar, rest fade and pointer capture card. */
export function TavernPhysicsHud({ engine, language = 'en', helpContent }: TavernPhysicsHudProps): ReactElement | null {
  const store = useMemo(() => (engine ? getTavernHudStore(engine) : null), [engine]);
  const hud = useSyncExternalStore(store ? store.subscribe : noopSubscribe, store ? store.getSnapshot : getEmptyHud);
  if (!engine || !store) return null;

  const playing = hud.locked || hud.dragLook;
  const isAz = language === 'az';
  const prompt = hud.prompt;
  const secondary = prompt?.secondary ?? null;

  return (
    <div className="pointer-events-none absolute inset-0 select-none" aria-live="polite">
      {/* rest / day-night transition */}
      <div className="absolute inset-0 bg-black" style={{ opacity: hud.fade }} />

      {playing && (
        <>
          {/* crosshair */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" data-testid="tavern-crosshair">
            <div
              className={`rounded-full border transition-all duration-150 ${
                hud.targeting ? 'h-6 w-6 border-amber-300' : 'h-3.5 w-3.5 border-white/60'
              }`}
              style={{ boxShadow: '0 0 0 1px rgba(0,0,0,0.55)' }}
            />
            <div
              className={`absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                hud.targeting ? 'bg-amber-300' : 'bg-white'
              }`}
            />
          </div>

          {/* throw charge */}
          {hud.charging && (
            <div className="absolute left-1/2 top-1/2 mt-10 -translate-x-1/2" data-testid="tavern-charge">
              <div className="h-2.5 w-56 overflow-hidden rounded-full border border-stone-900 bg-stone-900/90">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-500 to-red-600"
                  style={{ width: `${Math.round(hud.charge * 100)}%` }}
                />
              </div>
              <div className="mt-1 text-center text-[11px] font-semibold uppercase tracking-widest text-amber-100">Throw</div>
            </div>
          )}

          {/* held-prop hint */}
          {hud.holding && !hud.charging && (
            <div className="absolute bottom-32 left-1/2 -translate-x-1/2 rounded-md bg-stone-900/85 px-3 py-1 text-[11px] text-stone-200">
              Scroll or hold <b>R</b>/<b>Q</b> + move mouse to rotate · <b>F</b> set down · hold <b>RMB</b>/<b>G</b> to throw
              {hud.drinking
                ? isAz
                  ? ' · içir…'
                  : ' · drinking…'
                : isAz
                  ? ' · içmək üçün sol düyməni saxla'
                  : ' · hold LMB to drink'}
            </div>
          )}

          {/* contextual prompt pills */}
          {(prompt || secondary) && (
            <div className="absolute bottom-16 left-1/2 flex -translate-x-1/2 items-center gap-3">
              {prompt && <PromptPill prompt={prompt} />}
              {prompt && secondary && <PromptPill prompt={secondary} />}
            </div>
          )}

          {hud.posture !== 'stand' && (
            <div className="absolute left-1/2 top-6 -translate-x-1/2 rounded-md bg-stone-900/85 px-3 py-1 text-xs text-stone-200">
              {hud.posture === 'sleep'
                ? isAz
                  ? 'Dincəlir…'
                  : 'Resting…'
                : isAz
                  ? 'Oturub'
                  : 'Seated'} — {isAz ? 'qalxmaq üçün W A S D, Space və ya E bas' : 'press W A S D, Space or E to get up'}
            </div>
          )}
        </>
      )}

      {!playing && (
        <button
          type="button"
          className="pointer-events-auto absolute inset-0 flex cursor-pointer items-center justify-center bg-stone-950/70"
          onClick={() => store.requestLock()}
        >
          <span className="rounded-2xl border border-amber-200/30 bg-stone-900 px-8 py-6 text-center text-amber-50 shadow-2xl">
            <span className="block text-2xl font-bold tracking-wide">
              {isAz ? 'Misty Realms · Taxta Lobbi' : 'Misty Realms · The Timber Lobby'}
            </span>
            <span className="mt-2 block text-sm text-stone-300">
              {isAz ? 'Tavernaya daxil olmaq və idarəetməni başlamaq üçün kliklə' : 'Click to enter the tavern and capture the mouse'}
            </span>
            <span className="mt-4 block text-xs text-stone-400">
              {isAz ? 'Esc siçan kilidini açır' : 'Esc releases the mouse'}
            </span>
            {helpContent}
          </span>
        </button>
      )}
    </div>
  );
}
