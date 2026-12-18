/**
 * CharacterAnimationController.ts
 * ---------------------------------------------------------------------------
 * Clip-driven + procedural humanoid animation for rigged GLBs (Meshy / Mixamo / Blender).
 * Depends only on `three` (>= 0.170) and `./boneMapper`. No React, no hooks:
 * drop it straight into an R3F `useFrame` loop.
 *
 * Frame order inside `update()`:
 *   1. AnimationMixer.update            (clip layer)
 *   2. detect which bones the mixer wrote this frame
 *   3. procedural layer, built from the BIND POSE (never from the current pose)
 *   4. slerp(mixerPose, proceduralPose, eased weight) -> bones
 *
 * ---------------------------------------------------------------------------
 * R3F usage:
 *
 *   const { scene, animations } = useGLTF('/hero.glb');
 *   const model = useMemo(() => SkeletonUtils.clone(scene), [scene]);        // bind pose!
 *   const ctrl = useMemo(() => new CharacterAnimationController(model, animations,
 *                  { rootHeight: 1.8 }), [model, animations]);
 *   useEffect(() => () => ctrl.dispose(), [ctrl]);
 *   const pos = useMemo(() => new THREE.Vector3(), []);
 *   const quat = useMemo(() => new THREE.Quaternion(), []);
 *   useFrame((_, delta) => {
 *     ctrl.setState(sitting ? 'sit' : speed > 3 ? 'run' : speed > 0.1 ? 'walk' : 'idle');
 *     ctrl.update(delta, { speed, forceProceduralSit: sitting && !ctrl.hasClip('sit'), seatHeight: 0.46 });
 *     ctrl.getSocketWorldTransform('rightHand', pos, quat);  // -> weapon / mug / dice
 *     if (attackPressed) ctrl.setState('attack');            // returns to locomotion automatically
 *   });
 * ---------------------------------------------------------------------------
 */
import * as THREE from 'three';
import {
  HUMANOID_BONE_NAMES,
  HumanoidRig,
  RigPose,
  createLocalPose,
  normalizeBoneKey,
  type HumanoidBoneName,
  type LocalPose,
} from './boneMapper';

/* ------------------------------------------------------------------------ */
/* Public types                                                              */
/* ------------------------------------------------------------------------ */

export type AnimationState =
  | 'idle' | 'walk' | 'run' | 'sit' | 'talk'
  | 'attack' | 'cast' | 'interact' | 'hit' | 'die';

export const ANIMATION_STATES: readonly AnimationState[] = [
  'idle', 'walk', 'run', 'sit', 'talk', 'attack', 'cast', 'interact', 'hit', 'die',
];

export type SocketName = 'leftHand' | 'rightHand' | 'headEye';

export interface CharacterAnimationOptions {
  /** Character height in root space (metres). Estimated from the skeleton when omitted. */
  rootHeight?: number;
  /** Strip Hips translation along the ground plane from every clip (default true). */
  inPlace?: boolean;
  /** Cross-fade / procedural blend time in seconds (default 0.25). */
  fadeDuration?: number;
  /** Force a state to use a specific clip by exact clip name. */
  clipOverrides?: Partial<Record<AnimationState, string>>;
  /** Re-target clip tracks whose node names differ only by prefix (`mixamorig:Hips` -> `Hips`). Default true. */
  retargetByName?: boolean;
}

export interface AnimationUpdateParams {
  /** Ground speed in m/s; drives the procedural walk/run cadence and amplitude. */
  speed?: number;
  /** Use the procedural seat pose even when a `sit` clip exists. */
  forceProceduralSit?: boolean;
  /** Seat surface height above the floor (root space units). Omit to keep feet on the floor. */
  seatHeight?: number;
  /** Hips-joint to seat-surface distance. Default 5% of character height. */
  sitBoneOffset?: number;
}

export type ClipStateMap = Partial<Record<AnimationState, THREE.AnimationClip>>;

/* ------------------------------------------------------------------------ */
/* Constants & math helpers                                                  */
/* ------------------------------------------------------------------------ */

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

const LOOPING_STATES: ReadonlySet<AnimationState> = new Set<AnimationState>([
  'idle', 'walk', 'run', 'sit', 'talk',
]);
const ONE_SHOT_STATES: ReadonlySet<AnimationState> = new Set<AnimationState>([
  'attack', 'cast', 'interact', 'hit', 'die',
]);
const ONE_SHOT_DURATION: Partial<Record<AnimationState, number>> = {
  attack: 0.85, cast: 1.2, interact: 1.0, hit: 0.5, die: 1.6,
};

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smoothstep = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const ARM_SIDES = [
  { arm: 'leftArm', fore: 'leftForeArm', outward: 'left' },
  { arm: 'rightArm', fore: 'rightForeArm', outward: 'right' },
] as const;

const LEG_SIDES = [
  { up: 'leftUpLeg', leg: 'leftLeg', foot: 'leftFoot', sign: 1, phase: 0 },
  { up: 'rightUpLeg', leg: 'rightLeg', foot: 'rightFoot', sign: -1, phase: Math.PI },
] as const;

/* ------------------------------------------------------------------------ */
/* Fuzzy clip -> state mapping                                               */
/* ------------------------------------------------------------------------ */

/** Checked in this order, so "sit_idle" is a sit and "attack_hit" is an attack. */
const STATE_PATTERNS: ReadonlyArray<readonly [AnimationState, RegExp]> = [
  ['die', /(^| )(die|dies|dying|death|dead|knock ?out)/],
  ['cast', /(^| )(cast|spell|magic|conjure|zap|summon)/],
  ['attack', /(^| )(attack|punch|slash|strike|swing|kick|stab|shoot|melee|sword|jab|smash)/],
  ['hit', /(^| )(hit|hurt|damage|impact|flinch|react|stagger|pain)/],
  ['interact', /(^| )(interact|pick ?up|use|open|press|push|pull|grab|loot|activate|button|lever)( |$|[a-z])/],
  ['sit', /(^| )(sit|seat|chair|bench)/],
  ['talk', /(^| )(talk|speak|chat|convers|gestur|explain|dialog|argu|lectur|say)/],
  ['run', /(^| )(run|jog|sprint)/],
  ['walk', /(^| )(walk|stroll|march)/],
  ['idle', /(^| )(idle|stand|breath|rest|wait|neutral|relax)/],
];

function normalizeClipName(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Classify clips (`Armature|Idle_3|baselayer`, `Walking`, `sit_down` ...) into canonical states. */
export function mapClipsToStates(
  clips: readonly THREE.AnimationClip[],
  overrides: Partial<Record<AnimationState, string>> = {},
): ClipStateMap {
  const result: ClipStateMap = {};
  const best = new Map<AnimationState, { clip: THREE.AnimationClip; score: number }>();

  for (const clip of clips) {
    const norm = normalizeClipName(clip.name);
    for (const [state, pattern] of STATE_PATTERNS) {
      if (!pattern.test(norm)) continue;
      // Prefer the simplest (shortest) name when several clips qualify: "idle" beats "idle_variation_3".
      const score = norm.length;
      const prev = best.get(state);
      if (!prev || score < prev.score) best.set(state, { clip, score });
      break;
    }
  }
  for (const [state, entry] of best) result[state] = entry.clip;

  for (const state of ANIMATION_STATES) {
    const wanted = overrides[state];
    if (!wanted) continue;
    const clip = clips.find((c) => c.name === wanted);
    if (clip) result[state] = clip;
  }
  return result;
}

/* ------------------------------------------------------------------------ */
/* Controller                                                                */
/* ------------------------------------------------------------------------ */

interface ResolvedOptions {
  rootHeight: number | undefined;
  inPlace: boolean;
  fadeDuration: number;
  clipOverrides: Partial<Record<AnimationState, string>>;
  retargetByName: boolean;
}

interface ResolvedClip {
  clip: THREE.AnimationClip;
  timeScale: number;
}

export class CharacterAnimationController {
  readonly root: THREE.Object3D;
  readonly rig: HumanoidRig;
  readonly mixer: THREE.AnimationMixer;
  /** Called when a one-shot (attack/cast/interact/hit) finishes, just before returning to the base state. */
  onOneShotFinished: ((state: AnimationState) => void) | null = null;

  private readonly options: ResolvedOptions;
  private readonly clips: THREE.AnimationClip[];
  private readonly clipsByState: ClipStateMap;
  private readonly actions = new Map<THREE.AnimationClip, THREE.AnimationAction>();
  private readonly fadingOut = new Set<THREE.AnimationAction>();

  private currentState: AnimationState = 'idle';
  private baseState: AnimationState = 'idle';
  private activeAction: THREE.AnimationAction | null = null;
  /** Clip that keeps playing at full weight while the procedural layer fades in over it. */
  private holdOver: THREE.AnimationAction | null = null;
  private forceSit = false;
  private pendingReturn = false;
  private disposed = false;

  private time = 0;
  private phase = 0;
  private oneShotTime = 0;

  /** 0 = pure mixer, 1 = pure procedural. */
  private procWeight = 0;
  private procBlend = 1;
  private procReady = false;

  private readonly pose = new RigPose();
  private readonly target: LocalPose = createLocalPose();
  private readonly procFrom: LocalPose = createLocalPose();
  private readonly procOut: LocalPose = createLocalPose();

  private readonly mixerQ = createRecordQ();
  private readonly lastQ = createRecordQ();
  private readonly mixerHips = new THREE.Vector3();
  private readonly lastHips = new THREE.Vector3();
  private readonly finalQ = new THREE.Quaternion();

  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpV = new THREE.Vector3();
  private readonly tmpV2 = new THREE.Vector3();

  constructor(
    root: THREE.Object3D,
    animations: THREE.AnimationClip[],
    options: CharacterAnimationOptions = {},
  ) {
    this.root = root;
    this.options = {
      rootHeight: options.rootHeight,
      inPlace: options.inPlace ?? true,
      fadeDuration: Math.max(0, options.fadeDuration ?? 0.25),
      clipOverrides: options.clipOverrides ?? {},
      retargetByName: options.retargetByName ?? true,
    };

    // Bind pose is captured exactly once, here.
    this.rig = new HumanoidRig(root, { rootHeight: options.rootHeight });
    this.mixer = new THREE.AnimationMixer(root);

    this.clips = this.sanitizeClips(animations);
    this.clipsByState = mapClipsToStates(this.clips, this.options.clipOverrides);

    for (const name of HUMANOID_BONE_NAMES) {
      const s = this.rig.snapshots[name];
      if (!s) continue;
      this.lastQ[name].copy(s.bone.quaternion);
      this.mixerQ[name].copy(s.localQuaternion);
    }
    const hips = this.rig.snapshots.hips;
    if (hips) {
      this.lastHips.copy(hips.bone.position);
      this.mixerHips.copy(hips.localPosition);
    }

    this.mixer.addEventListener('finished', this.handleFinished);
    this.applyState('idle', true);
  }

  /* ---------------------------------------------------------------------- */
  /* Public API                                                              */
  /* ---------------------------------------------------------------------- */

  get state(): AnimationState {
    return this.currentState;
  }

  /** The locomotion/idle state a one-shot returns to. */
  get returnState(): AnimationState {
    return this.baseState;
  }

  /** True while no clip drives the character (procedural fallback fully active). */
  get isProcedural(): boolean {
    return this.activeAction === null;
  }

  /** 0..1 amount of procedural layer currently blended in. */
  get proceduralWeight(): number {
    return this.procWeight;
  }

  hasClip(state: AnimationState): boolean {
    return this.clipsByState[state] !== undefined;
  }

  getClipName(state: AnimationState): string | null {
    return this.clipsByState[state]?.name ?? null;
  }

  /**
   * Request a state. Looping states replace the base state; one-shots
   * (attack/cast/interact/hit) play once and then return to the previous base state
   * automatically. `die` clamps on its last frame until another state is requested.
   */
  setState(state: AnimationState): void {
    if (this.disposed) return;
    const oneShot = ONE_SHOT_STATES.has(state);
    if (state === this.currentState && !oneShot) return;
    if (!oneShot) this.baseState = state;
    this.currentState = state;
    this.pendingReturn = false;
    this.applyState(state, false);
  }

  update(delta: number, params: AnimationUpdateParams = {}): void {
    if (this.disposed) return;
    const dt = Math.min(Math.max(delta, 0), 0.1);

    const force = params.forceProceduralSit === true;
    if (force !== this.forceSit) {
      this.forceSit = force;
      if (this.currentState === 'sit') this.applyState('sit', false);
    }

    this.time += dt;

    // 1. clip layer
    this.mixer.update(dt);
    for (const a of Array.from(this.fadingOut)) {
      if (!a.enabled || a.getEffectiveWeight() < 1e-3) {
        a.stop();
        this.fadingOut.delete(a);
      }
    }

    // One-shot completion -> back to the base state (never inside the mixer callback).
    const duration = ONE_SHOT_DURATION[this.currentState];
    if (
      this.pendingReturn ||
      (this.activeAction === null &&
        this.currentState !== 'die' &&
        duration !== undefined &&
        this.oneShotTime >= duration)
    ) {
      const finished = this.currentState;
      this.pendingReturn = false;
      this.onOneShotFinished?.(finished);
      this.setState(this.baseState);
    }

    // 2. which bones did the mixer write?
    const driving =
      this.activeAction !== null || this.holdOver !== null || this.fadingOut.size > 0;
    this.captureMixerPose(driving);

    // 3. procedural weight (eased) and layer
    const fade = this.options.fadeDuration;
    const step = fade > 0 ? dt / fade : 1;
    const wTarget = this.activeAction ? 0 : 1;
    this.procWeight =
      this.procWeight < wTarget
        ? Math.min(wTarget, this.procWeight + step)
        : Math.max(wTarget, this.procWeight - step);
    if (this.holdOver && this.procWeight >= 1) {
      this.holdOver.stop();
      this.holdOver = null;
    }
    if (this.procWeight > 0) this.updateProcedural(dt, params);

    // 4. final write
    this.writePose(smoothstep(0, 1, this.procWeight));
  }

  /**
   * World-space anchor for attachments.
   *  - 'leftHand' / 'rightHand': palm centre. Orientation: X = character left, Y = up, Z = forward
   *    (as at bind pose), rotated by the hand bone.
   *  - 'headEye': eye midpoint. Orientation is camera-ready (looks down local -Z along the character's forward).
   */
  getSocketWorldTransform(
    socket: SocketName,
    outPos: THREE.Vector3,
    outQuat: THREE.Quaternion,
  ): void {
    const rig = this.rig;
    const frame = rig.frame;
    const H = rig.height;
    const boneName: HumanoidBoneName = socket === 'headEye' ? 'head' : socket;
    const bone = rig.bones[boneName];
    const snap = rig.snapshots[boneName];
    if (!bone || !snap) {
      this.root.getWorldPosition(outPos);
      this.root.getWorldQuaternion(outQuat);
      return;
    }
    bone.updateWorldMatrix(true, false);

    if (socket === 'headEye') {
      const { left, right } = rig.eyes;
      if (left && right) {
        left.updateWorldMatrix(true, false);
        right.updateWorldMatrix(true, false);
        left.getWorldPosition(this.tmpV);
        right.getWorldPosition(this.tmpV2);
        outPos.addVectors(this.tmpV, this.tmpV2).multiplyScalar(0.5);
      } else {
        this.tmpV.copy(frame.up).multiplyScalar(0.055 * H).addScaledVector(frame.forward, 0.05 * H);
        rig.rootVectorToBoneLocal('head', this.tmpV, this.tmpV2);
        outPos.copy(this.tmpV2);
        bone.localToWorld(outPos);
      }
    } else {
      // Palm centre: halfway to the finger bones if they exist, else a fixed fraction of the height.
      const dir = snap.limbDirection;
      if (dir && snap.limbLength > 0) this.tmpV.copy(dir).multiplyScalar(snap.limbLength * 0.5);
      else this.tmpV.copy(frame.up).multiplyScalar(-0.04 * H);
      rig.rootVectorToBoneLocal(socket, this.tmpV, this.tmpV2);
      outPos.copy(this.tmpV2);
      bone.localToWorld(outPos);
    }

    // orientation = boneWorld * qBind^-1 * basis   (the root's own world rotation cancels out)
    bone.getWorldQuaternion(outQuat);
    outQuat
      .multiply(snap.rootQuaternionInverse)
      .multiply(socket === 'headEye' ? frame.cameraQuaternion : frame.basisQuaternion);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.mixer.removeEventListener('finished', this.handleFinished);
    this.mixer.stopAllAction();
    for (const clip of this.clips) this.mixer.uncacheClip(clip);
    this.mixer.uncacheRoot(this.root);
    this.actions.clear();
    this.fadingOut.clear();
    this.activeAction = null;
    this.holdOver = null;
    this.rig.restoreBindPose();
  }

  /* ---------------------------------------------------------------------- */
  /* Clip sanitising                                                         */
  /* ---------------------------------------------------------------------- */

  private sanitizeClips(source: readonly THREE.AnimationClip[]): THREE.AnimationClip[] {
    const objectNames = new Set<string>();
    const nameIndex = new Map<string, string>();
    this.root.traverse((o) => {
      if (!o.name) return;
      objectNames.add(o.name);
      const key = normalizeBoneKey(o.name);
      if (key && !nameIndex.has(key)) nameIndex.set(key, o.name);
    });

    const hips = this.rig.bones.hips;
    const upLocal = hips
      ? this.rig.rootDirectionToParentLocal('hips', this.rig.frame.up, new THREE.Vector3())
      : null;

    return source.map((original) => {
      const clip = original.clone(); // never mutate the caller's (possibly shared) clip
      const kept: THREE.KeyframeTrack[] = [];

      for (const track of clip.tracks) {
        const dot = track.name.lastIndexOf('.');
        if (dot <= 0) {
          kept.push(track);
          continue;
        }
        let node = track.name.slice(0, dot);
        const prop = track.name.slice(dot + 1);

        if (this.options.retargetByName && !objectNames.has(node) && !node.includes('[')) {
          const mapped = nameIndex.get(normalizeBoneKey(node));
          if (!mapped) continue; // node does not exist on this character -> drop
          node = mapped;
          track.name = `${node}.${prop}`;
        }

        if (
          this.options.inPlace &&
          upLocal &&
          hips &&
          node === hips.name &&
          prop === 'position' &&
          track.values.length >= 3
        ) {
          stripGroundTranslation(track.values, upLocal);
        }
        kept.push(track);
      }
      clip.tracks = kept;
      clip.resetDuration();
      return clip;
    });
  }

  /* ---------------------------------------------------------------------- */
  /* State machine                                                           */
  /* ---------------------------------------------------------------------- */

  private readonly handleFinished = (event: { action: THREE.AnimationAction }): void => {
    if (
      event.action === this.activeAction &&
      ONE_SHOT_STATES.has(this.currentState) &&
      this.currentState !== 'die'
    ) {
      this.pendingReturn = true;
    }
  };

  private resolveClip(state: AnimationState): ResolvedClip | null {
    if (state === 'sit' && this.forceSit) return null;
    const clip = this.clipsByState[state];
    if (clip) return { clip, timeScale: 1 };
    if (state === 'run') {
      const walk = this.clipsByState.walk;
      if (walk) return { clip: walk, timeScale: 1.65 };
    }
    return null;
  }

  private getAction(clip: THREE.AnimationClip): THREE.AnimationAction {
    let action = this.actions.get(clip);
    if (!action) {
      action = this.mixer.clipAction(clip);
      this.actions.set(clip, action);
    }
    return action;
  }

  private applyState(state: AnimationState, instant: boolean): void {
    const fade = instant ? 0 : this.options.fadeDuration;
    const resolved = this.resolveClip(state);
    this.oneShotTime = 0;

    if (!resolved) {
      // ---- procedural target ----
      const wasProcedural = this.activeAction === null && this.procWeight >= 1 && this.procReady;
      if (this.activeAction) {
        if (this.holdOver && this.holdOver !== this.activeAction) this.holdOver.stop();
        this.holdOver = this.activeAction;
        this.activeAction = null;
      }
      if (wasProcedural && !instant) {
        copyLocalPose(this.procOut, this.procFrom);
        this.procBlend = 0;
      } else {
        this.procBlend = 1;
      }
      if (instant) {
        this.procWeight = 1;
        if (this.holdOver) {
          this.holdOver.stop();
          this.holdOver = null;
        }
      }
      return;
    }

    // ---- clip target ----
    const { clip, timeScale } = resolved;
    const action = this.getAction(clip);
    const looping = LOOPING_STATES.has(state);
    const outgoing = this.activeAction ?? this.holdOver;

    action.reset();
    action.setLoop(looping ? THREE.LoopRepeat : THREE.LoopOnce, looping ? Infinity : 1);
    action.clampWhenFinished = !looping;
    action.setEffectiveTimeScale(timeScale);
    action.setEffectiveWeight(1);
    action.play();

    if (outgoing && outgoing !== action && fade > 0) {
      outgoing.crossFadeTo(action, fade, false);
      this.fadingOut.add(outgoing);
    } else {
      if (outgoing && outgoing !== action) outgoing.stop();
      if (!outgoing && fade > 0) action.fadeIn(fade);
    }

    this.activeAction = action;
    this.holdOver = null;
    this.procBlend = 1;
    if (instant) this.procWeight = 0;
  }

  /* ---------------------------------------------------------------------- */
  /* Mixer <-> procedural layering                                            */
  /* ---------------------------------------------------------------------- */

  /**
   * The mixer only writes a property when its value changed, so a bone we overrode last frame keeps
   * our value. We therefore remember the last value we wrote and treat any difference as "mixer wrote".
   */
  private captureMixerPose(driving: boolean): void {
    for (const name of HUMANOID_BONE_NAMES) {
      const s = this.rig.snapshots[name];
      if (!s) continue;
      if (driving) {
        if (!s.bone.quaternion.equals(this.lastQ[name])) this.mixerQ[name].copy(s.bone.quaternion);
      } else {
        this.mixerQ[name].copy(s.localQuaternion);
      }
    }
    const hips = this.rig.snapshots.hips;
    if (hips) {
      if (driving) {
        if (!hips.bone.position.equals(this.lastHips)) this.mixerHips.copy(hips.bone.position);
      } else {
        this.mixerHips.copy(hips.localPosition);
      }
    }
  }

  private writePose(e: number): void {
    for (const name of HUMANOID_BONE_NAMES) {
      const s = this.rig.snapshots[name];
      if (!s) continue;
      if (e >= 1) this.finalQ.copy(this.procOut.quaternions[name]);
      else if (e <= 0) this.finalQ.copy(this.mixerQ[name]);
      else this.finalQ.slerpQuaternions(this.mixerQ[name], this.procOut.quaternions[name], e);
      s.bone.quaternion.copy(this.finalQ);
      this.lastQ[name].copy(s.bone.quaternion);
    }
    const hips = this.rig.snapshots.hips;
    if (hips) {
      if (e >= 1) hips.bone.position.copy(this.procOut.hipsPosition);
      else if (e <= 0) hips.bone.position.copy(this.mixerHips);
      else hips.bone.position.lerpVectors(this.mixerHips, this.procOut.hipsPosition, e);
      this.lastHips.copy(hips.bone.position);
    }
  }

  private updateProcedural(dt: number, params: AnimationUpdateParams): void {
    const state = this.currentState;
    const speed = params.speed ?? (state === 'run' ? 4 : 1.4);
    if (state === 'walk' || state === 'run') {
      this.phase = (this.phase + dt * (0.55 + 0.28 * Math.max(speed, 0))) % 1;
    }
    if (ONE_SHOT_STATES.has(state) && this.activeAction === null) this.oneShotTime += dt;

    this.buildPose(state, params, speed);

    // Procedural -> procedural transitions blend from the previous procedural output.
    if (this.procBlend < 1) {
      this.procBlend = Math.min(1, this.procBlend + dt / Math.max(this.options.fadeDuration, 1e-3));
    }
    const k = smoothstep(0, 1, this.procBlend);
    for (const name of HUMANOID_BONE_NAMES) {
      if (!this.rig.snapshots[name]) continue;
      const out = this.procOut.quaternions[name];
      if (k >= 1) out.copy(this.target.quaternions[name]);
      else out.slerpQuaternions(this.procFrom.quaternions[name], this.target.quaternions[name], k);
    }
    if (k >= 1) this.procOut.hipsPosition.copy(this.target.hipsPosition);
    else this.procOut.hipsPosition.lerpVectors(this.procFrom.hipsPosition, this.target.hipsPosition, k);
    this.procReady = true;
  }

  /* ---------------------------------------------------------------------- */
  /* Procedural poses (all rotations are WORLD-AXIS, solved by the rig)       */
  /* ---------------------------------------------------------------------- */

  private pitch(bone: HumanoidBoneName, angle: number): void {
    // +angle: a limb hanging down swings FORWARD (thigh / arm / forearm flexion).
    this.pose.rotate(bone, this.rig.frame.right, angle);
  }

  private lean(bone: HumanoidBoneName, angle: number): void {
    // +angle: an upright chain (spine / neck / head) leans FORWARD.
    this.pose.rotate(bone, this.rig.frame.right, -angle);
  }

  private yaw(bone: HumanoidBoneName, angle: number): void {
    // +angle: turn toward the character's LEFT.
    this.pose.rotate(bone, this.rig.frame.up, angle);
  }

  private buildPose(state: AnimationState, params: AnimationUpdateParams, speed: number): void {
    this.pose.reset();
    switch (state) {
      case 'walk':
        this.poseLocomotion(speed, false);
        break;
      case 'run':
        this.poseLocomotion(speed, true);
        break;
      case 'sit':
        this.poseSit(params);
        break;
      case 'talk':
        this.poseTalk();
        break;
      case 'attack':
      case 'cast':
      case 'interact':
      case 'hit':
      case 'die':
        this.poseOneShot(state);
        break;
      default:
        this.poseIdle();
    }
    this.rig.solve(this.pose, this.target);
  }

  /** Arms hang down relative to the TRUE up axis (fixes T-pose / A-pose rigs), optional elbow flex. */
  private relaxArms(outwardDeg: number, elbowDeg: number, forwardDeg: number): void {
    const frame = this.rig.frame;
    const o = outwardDeg * DEG;
    const f = forwardDeg * DEG;
    for (const side of ARM_SIDES) {
      this.tmpDir
        .copy(frame.up)
        .multiplyScalar(-Math.cos(o))
        .addScaledVector(frame[side.outward], Math.sin(o))
        .multiplyScalar(Math.cos(f))
        .addScaledVector(frame.forward, Math.sin(f))
        .normalize();
      this.pose.aim(side.arm, this.tmpDir, 1);
      this.pitch(side.fore, elbowDeg * DEG);
    }
  }

  private breathe(weight: number): void {
    const s = Math.sin(this.time * TAU * 0.23);
    this.lean('spine', -0.8 * DEG * s * weight);
    this.lean('chest', -1.4 * DEG * s * weight);
    this.lean('head', 0.7 * DEG * s * weight);
  }

  private headLook(weight: number): void {
    const t = this.time;
    const yawA = (4 * Math.sin(t * 0.31) + 2.5 * Math.sin(t * 0.77 + 1.3)) * DEG * weight;
    const pitchA = 1.8 * Math.sin(t * 0.53 + 0.4) * DEG * weight;
    this.yaw('neck', yawA * 0.4);
    this.yaw('head', yawA * 0.6);
    this.lean('head', pitchA);
  }

  private legLengths(): { upper: number; lower: number } {
    const rig = this.rig;
    const upper = rig.limbLength('leftUpLeg') || rig.limbLength('rightUpLeg') || 0.245 * rig.height;
    const lower = rig.limbLength('leftLeg') || rig.limbLength('rightLeg') || 0.246 * rig.height;
    return { upper, lower };
  }

  /**
   * Flex both legs in the sagittal plane. `thigh` and `shankWorld` are absolute pitches from vertical
   * (+ = forward). Returns how far the hips must drop to keep the ankles on the floor.
   */
  private bendLegs(thigh: number, shankWorld: number, spreadYaw = 0): number {
    const { upper, lower } = this.legLengths();
    for (const side of LEG_SIDES) {
      this.pitch(side.up, thigh);
      if (spreadYaw !== 0) this.yaw(side.up, spreadYaw * side.sign);
      this.pitch(side.leg, shankWorld - thigh);
      this.pitch(side.foot, -shankWorld);
    }
    return upper + lower - upper * Math.cos(thigh) - lower * Math.cos(shankWorld);
  }

  private poseIdle(): void {
    this.relaxArms(9, 10, 0);
    this.breathe(1);
    this.headLook(1);
    // tiny weight shift
    const sway = Math.sin(this.time * 0.6);
    this.pose.hipsOffsetRoot.copy(this.rig.frame.left).multiplyScalar(0.004 * this.rig.height * sway);
  }

  private poseLocomotion(speed: number, run: boolean): void {
    const frame = this.rig.frame;
    const H = this.rig.height;
    const runT = clamp01((speed - 1.2) / 3) * (run ? 1 : 0.6);
    const gate = smoothstep(0, 0.6, Math.max(speed, 0));
    const ph = this.phase * TAU;

    const thighA = lerp(24, 46, runT) * DEG * gate;
    const kneeA = lerp(28, 80, runT) * DEG * gate;
    const armA = lerp(20, 48, runT) * DEG * gate;
    const elbowBase = lerp(14, 70, runT) * DEG;
    const elbowSwing = lerp(6, 18, runT) * DEG * gate;

    const s = Math.sin(ph);
    const twist = lerp(4, 8, runT) * DEG * gate * s;

    for (const side of LEG_SIDES) {
      const a = Math.sin(ph + side.phase);
      const c = Math.cos(ph + side.phase);
      const thigh = thighA * a;
      const flex = kneeA * (0.15 + 0.85 * Math.max(0, c));
      // Cancel the pelvis yaw on the thigh (yaw first, pitch second) so the legs keep swinging
      // in the forward plane instead of drifting sideways with the hips.
      this.yaw(side.up, twist);
      this.pitch(side.up, thigh);
      this.pitch(side.leg, -flex);
      this.pitch(side.foot, -(thigh - flex) * 0.7);
    }

    this.relaxArms(8, 0, 0);
    for (const [i, side] of ARM_SIDES.entries()) {
      // each arm swings opposite to the leg on the same side
      const a = Math.sin(ph + LEG_SIDES[i].phase);
      this.pitch(side.arm, -armA * a);
      this.pitch(side.fore, elbowBase + elbowSwing * Math.max(0, -a));
    }

    this.lean('spine', lerp(2, 9, runT) * DEG * gate * 0.6);
    this.lean('chest', lerp(1, 5, runT) * DEG * gate * 0.4);
    this.yaw('hips', -twist);
    this.yaw('spine', twist * 0.8);
    this.yaw('chest', twist * 0.8);
    this.headLook(0.4);
    this.breathe(0.3);

    const bob = H * lerp(0.012, 0.03, runT) * gate * Math.cos(ph * 2);
    this.pose.hipsOffsetRoot
      .copy(frame.up)
      .multiplyScalar(bob)
      .addScaledVector(frame.left, H * 0.008 * gate * s);
  }

  private poseSit(params: AnimationUpdateParams): void {
    const rig = this.rig;
    const frame = rig.frame;
    const H = rig.height;
    const { upper, lower } = this.legLengths();
    const thigh = 85 * DEG;
    const footDrop = upper + lower - upper * Math.cos(thigh) - lower;

    let drop = footDrop;
    if (params.seatHeight !== undefined) {
      const hipsTarget = params.seatHeight + (params.sitBoneOffset ?? 0.05 * H);
      drop = rig.hipsHeight - hipsTarget;
    }
    // Lowest reachable hips: shins may tuck back up to 70 degrees before the feet would sink.
    const maxDrop = upper + lower - upper * Math.cos(thigh) - lower * Math.cos(70 * DEG);
    drop = Math.min(Math.max(drop, 0), maxDrop);

    // Seat lower than the legs reach -> shins slant backwards; higher -> feet dangle (shin vertical).
    const c = (upper + lower - upper * Math.cos(thigh) - drop) / lower;
    const shankWorld = c >= 1 ? 0 : -Math.acos(Math.max(c, Math.cos(70 * DEG)));

    this.bendLegs(thigh, shankWorld, 5 * DEG);
    this.pose.hipsOffsetRoot.copy(frame.up).multiplyScalar(-drop);

    this.relaxArms(6, 70, 28);
    this.lean('spine', 2 * DEG);
    this.breathe(1);
    this.headLook(0.9);
  }

  private poseTalk(): void {
    const t = this.time;
    this.relaxArms(8, 0, 6);
    this.breathe(1);
    this.headLook(0.8);

    const g = Math.sin(t * 2.1) * 0.5 + 0.5;
    const g2 = Math.sin(t * 1.3 + 1) * 0.5 + 0.5;
    const beat = Math.max(0, Math.sin(t * 4.2));
    this.pitch('rightArm', (28 + 14 * g) * DEG);
    this.pitch('rightForeArm', (50 + 22 * g2) * DEG);
    this.pitch('leftArm', (12 + 8 * g2) * DEG);
    this.pitch('leftForeArm', (35 + 10 * g) * DEG);
    this.lean('head', beat * 4 * DEG);
    this.yaw('head', 3 * DEG * Math.sin(t * 0.9));
    this.yaw('spine', 3 * DEG * Math.sin(t * 0.7));
  }

  private poseOneShot(state: AnimationState): void {
    const H = this.rig.height;
    const frame = this.rig.frame;
    const p = clamp01(this.oneShotTime / (ONE_SHOT_DURATION[state] ?? 1));
    this.relaxArms(8, 10, 0);
    this.breathe(0.5);
    this.headLook(0.3);

    switch (state) {
      case 'attack': {
        const wind = smoothstep(0, 0.35, p);
        const strike = smoothstep(0.35, 0.55, p);
        const recover = smoothstep(0.65, 1, p);
        this.pitch('rightArm', (160 * wind - 130 * strike - 30 * recover) * DEG);
        this.pitch('rightForeArm', (45 * wind - 40 * strike - 5 * recover) * DEG);
        this.pitch('leftArm', 25 * DEG * (wind - recover));
        this.pitch('leftForeArm', 40 * DEG * (wind - recover));
        const twist = (-25 * wind + 45 * strike - 20 * recover) * DEG;
        const lunge = (14 * strike - 14 * recover) * DEG;
        this.yaw('spine', twist * 0.5);
        this.yaw('chest', twist * 0.5);
        this.yaw('head', -twist * 0.4);
        this.lean('spine', lunge * 0.6);
        this.lean('chest', lunge * 0.4);
        const crouch = this.bendLegs(12 * DEG * (wind - recover), 0);
        this.pose.hipsOffsetRoot.copy(frame.up).multiplyScalar(-crouch);
        break;
      }
      case 'cast': {
        const env = smoothstep(0, 0.3, p) * (1 - smoothstep(0.8, 1, p));
        const pulse = Math.sin(p * Math.PI * 8) * 0.04 * env;
        for (const side of ARM_SIDES) {
          this.pitch(side.arm, 100 * DEG * env + pulse);
          this.pitch(side.fore, 25 * DEG * env);
        }
        this.lean('spine', -6 * DEG * env);
        this.lean('head', -8 * DEG * env);
        break;
      }
      case 'interact': {
        const env = Math.pow(Math.sin(Math.PI * p), 0.7);
        this.pitch('rightArm', 75 * DEG * env);
        this.pitch('rightForeArm', 20 * DEG * env);
        this.lean('spine', 10 * DEG * env);
        this.lean('head', 8 * DEG * env);
        break;
      }
      case 'hit': {
        const e = p < 0.2 ? p / 0.2 : (1 - p) / 0.8;
        this.lean('spine', -14 * DEG * e);
        this.lean('chest', -8 * DEG * e);
        this.lean('head', -14 * DEG * e);
        for (const side of ARM_SIDES) this.pitch(side.arm, -20 * DEG * e);
        const drop = this.bendLegs(10 * DEG * e, 0);
        this.pose.hipsOffsetRoot
          .copy(frame.up)
          .multiplyScalar(-drop)
          .addScaledVector(frame.forward, -0.04 * H * e);
        break;
      }
      case 'die': {
        const e = 1 - Math.pow(1 - p, 3);
        const drop = this.bendLegs(25 * DEG * e, -95 * DEG * e, 4 * DEG * e);
        this.pose.hipsOffsetRoot.copy(frame.up).multiplyScalar(-drop);
        this.lean('spine', 25 * DEG * e);
        this.lean('chest', 18 * DEG * e);
        this.lean('head', 20 * DEG * e);
        for (const side of ARM_SIDES) this.pitch(side.arm, 12 * DEG * e);
        break;
      }
      default:
        break;
    }
  }
}

/* ------------------------------------------------------------------------ */
/* Module-private helpers                                                    */
/* ------------------------------------------------------------------------ */

function createRecordQ(): Record<HumanoidBoneName, THREE.Quaternion> {
  const out = {} as Record<HumanoidBoneName, THREE.Quaternion>;
  for (const n of HUMANOID_BONE_NAMES) out[n] = new THREE.Quaternion();
  return out;
}

function copyLocalPose(src: LocalPose, dst: LocalPose): void {
  for (const n of HUMANOID_BONE_NAMES) dst.quaternions[n].copy(src.quaternions[n]);
  dst.hipsPosition.copy(src.hipsPosition);
}

/**
 * Remove travel on the ground plane from a Hips position track while keeping its vertical
 * motion. "Vertical" is the character's true up axis expressed in the Hips' parent space, so it
 * works for Y-up, Z-up or rotated-armature exports. The horizontal offset is pinned to the
 * clip's first keyframe.
 */
function stripGroundTranslation(values: ArrayLike<number> & { [i: number]: number }, up: THREE.Vector3): void {
  const d0 = values[0] * up.x + values[1] * up.y + values[2] * up.z;
  const hx = values[0] - up.x * d0;
  const hy = values[1] - up.y * d0;
  const hz = values[2] - up.z * d0;
  for (let i = 0; i + 2 < values.length; i += 3) {
    const d = values[i] * up.x + values[i + 1] * up.y + values[i + 2] * up.z;
    values[i] = up.x * d + hx;
    values[i + 1] = up.y * d + hy;
    values[i + 2] = up.z * d + hz;
  }
}
