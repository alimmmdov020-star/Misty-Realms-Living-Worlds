/**
 * boneMapper.ts
 * ---------------------------------------------------------------------------
 * Rig-agnostic humanoid bone discovery + bind-pose capture + world-axis solver.
 *
 *  - Maps Mixamo (`mixamorig*`), Meshy AI, Unreal / Ready-Player-Me and generic
 *    names onto 19 canonical humanoid bones.
 *  - Captures every mapped bone's bind-pose local position/quaternion ONCE
 *    (`BindPoseSnapshot`). All procedural poses are written as
 *    `bind * delta`, never `current * delta`, so nothing can drift or compound.
 *  - Derives the character's true forward / right / up axes (in root space)
 *    from the bind pose and converts desired *world-axis* rotations into local
 *    bone quaternions, so inconsistent local bone axes (very common in Meshy
 *    rigs) can never twist a limb sideways or backwards.
 *
 * Dependencies: `three` (>= 0.170) only.
 *
 * IMPORTANT: construct `HumanoidRig` while the skeleton is in its bind/rest
 * pose (i.e. before any AnimationMixer has played anything on it).
 *
 * Conventions (root space, right-handed, derived from the skeleton itself):
 *   up      : hips -> head
 *   left    : character's left hand side   (+X for a +Z facing glTF character)
 *   right   : character's right hand side  (-X for a +Z facing glTF character)
 *   forward : up x right                   (+Z for a +Z facing glTF character)
 */
import * as THREE from 'three';

/* ------------------------------------------------------------------------ */
/* Public types                                                              */
/* ------------------------------------------------------------------------ */

/** Topologically ordered (parents always precede children). */
export const HUMANOID_BONE_NAMES = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'leftShoulder',
  'leftArm',
  'leftForeArm',
  'leftHand',
  'rightShoulder',
  'rightArm',
  'rightForeArm',
  'rightHand',
  'leftUpLeg',
  'leftLeg',
  'leftFoot',
  'rightUpLeg',
  'rightLeg',
  'rightFoot',
] as const;

export type HumanoidBoneName = (typeof HUMANOID_BONE_NAMES)[number];
export type BoneMap = Partial<Record<HumanoidBoneName, THREE.Object3D>>;

export interface EyeBones {
  left?: THREE.Object3D;
  right?: THREE.Object3D;
}

export interface BoneMapResult {
  bones: BoneMap;
  eyes: EyeBones;
  /** Canonical bones that could not be found. */
  missing: HumanoidBoneName[];
}

/** Everything captured ONCE from the bind pose. All vectors/quats are owned copies. */
export interface BindPoseSnapshot {
  readonly name: HumanoidBoneName;
  readonly bone: THREE.Object3D;
  /** Nearest mapped ancestor (skips unmapped helper bones such as Spine2). */
  readonly parentKey: HumanoidBoneName | null;
  /** Bind-pose local transform (what the file was exported with). */
  readonly localPosition: THREE.Vector3;
  readonly localQuaternion: THREE.Quaternion;
  readonly localScale: THREE.Vector3;
  /** Bind pose expressed in ROOT space (root's own transform removed). */
  readonly rootPosition: THREE.Vector3;
  /** qBindWorld (in root space). */
  readonly rootQuaternion: THREE.Quaternion;
  readonly rootQuaternionInverse: THREE.Quaternion;
  /** Unit bone->child direction in root space (null when no child is known). */
  readonly limbDirection: THREE.Vector3 | null;
  /** Bone->child distance in root space (metres of the root's space). */
  readonly limbLength: number;
  /** Linear part of inverse(parent bind matrix in root space): root vector -> this bone's local-position space. */
  readonly parentRootToLocal: THREE.Matrix3;
  /** Linear part of inverse(bone bind matrix in root space): root vector -> this bone's own local space. */
  readonly rootToBoneLocal: THREE.Matrix3;
}

export interface CharacterFrame {
  readonly forward: THREE.Vector3;
  readonly right: THREE.Vector3;
  readonly left: THREE.Vector3;
  readonly up: THREE.Vector3;
  /** Root-space orientation with X = left, Y = up, Z = forward (three.js "character" convention). */
  readonly basisQuaternion: THREE.Quaternion;
  /** Root-space orientation with X = right, Y = up, -Z = forward (camera / eye convention). */
  readonly cameraQuaternion: THREE.Quaternion;
}

export interface HumanoidRigOptions {
  /** Known character height in root space. Estimated from the bones when omitted. */
  rootHeight?: number;
  /** Snap derived axes to the nearest root axis when within ~8 degrees (default true). */
  snapAxes?: boolean;
}

/** Output of `HumanoidRig.solve`: absolute local transforms, always derived from the bind pose. */
export interface LocalPose {
  readonly quaternions: Record<HumanoidBoneName, THREE.Quaternion>;
  readonly hipsPosition: THREE.Vector3;
}

/* ------------------------------------------------------------------------ */
/* Small utilities                                                           */
/* ------------------------------------------------------------------------ */

export function createBoneRecord<T>(factory: () => T): Record<HumanoidBoneName, T> {
  const out = {} as Record<HumanoidBoneName, T>;
  for (const name of HUMANOID_BONE_NAMES) out[name] = factory();
  return out;
}

export function createLocalPose(): LocalPose {
  return {
    quaternions: createBoneRecord(() => new THREE.Quaternion()),
    hipsPosition: new THREE.Vector3(),
  };
}

/** Desired pose expressed as WORLD-AXIS rotations (root space) on top of the bind pose. */
export class RigPose {
  /** Per-bone world-axis rotation, applied after the parent's rotation (identity = bind). */
  readonly rotations = createBoneRecord(() => new THREE.Quaternion());
  /** Optional per-bone "aim the limb along this root-space direction" request. */
  readonly aimDirections = createBoneRecord(() => new THREE.Vector3(0, -1, 0));
  readonly aimWeights = createBoneRecord(() => 0);
  /** Hips translation delta in ROOT space. */
  readonly hipsOffsetRoot = new THREE.Vector3();
  private readonly tmp = new THREE.Quaternion();

  reset(): this {
    for (const name of HUMANOID_BONE_NAMES) {
      this.rotations[name].identity();
      this.aimWeights[name] = 0;
    }
    this.hipsOffsetRoot.set(0, 0, 0);
    return this;
  }

  /** Rotate `name` by `angle` radians about a unit ROOT-space axis (stacks with earlier calls, in call order). */
  rotate(name: HumanoidBoneName, axisRoot: THREE.Vector3, angle: number): this {
    this.tmp.setFromAxisAngle(axisRoot, angle);
    this.rotations[name].premultiply(this.tmp);
    return this;
  }

  /** Swing the bone so its bind limb direction (bone -> child) points along `dirRoot`. */
  aim(name: HumanoidBoneName, dirRoot: THREE.Vector3, weight = 1): this {
    this.aimDirections[name].copy(dirRoot).normalize();
    this.aimWeights[name] = weight;
    return this;
  }
}

/* ------------------------------------------------------------------------ */
/* Name parsing                                                              */
/* ------------------------------------------------------------------------ */

type Side = 'left' | 'right' | 'center';
type Slot =
  | 'hips' | 'spine' | 'neck' | 'head' | 'shoulder' | 'arm' | 'forearm'
  | 'hand' | 'upleg' | 'leg' | 'foot' | 'eye';

const SLOT_PATTERNS: ReadonlyArray<readonly [Slot, RegExp]> = [
  ['hips', /^(hips?|pelvis)$/],
  ['spine', /^(spine|chest|upperchest|torso)\d*$/],
  ['neck', /^neck\d*$/],
  ['head', /^head$/],
  ['shoulder', /^(shoulder|clavicle|collar|collarbone)$/],
  ['arm', /^(arm|upperarm|uparm)$/],
  ['forearm', /^(forearm|lowerarm|loarm)$/],
  ['hand', /^(hand|wrist)$/],
  ['upleg', /^(upleg|upperleg|thigh)$/],
  ['leg', /^(leg|lowerleg|calf|shin)$/],
  ['foot', /^(foot|ankle)$/],
  ['eye', /^eye$/],
];

const CENTER_SLOTS: ReadonlySet<Slot> = new Set<Slot>(['hips', 'spine', 'neck', 'head']);

/** Removes namespaces / exporter prefixes: `mixamorig:Hips`, `mixamorig1Hips`, `Armature|Hips`, `CC_Base_`, `Bip01 `. */
export function stripBonePrefix(name: string): string {
  let n = name;
  const pipe = n.lastIndexOf('|');
  if (pipe >= 0) n = n.slice(pipe + 1);
  n = n.replace(/^mixamorig\d*[:_.]?/i, '');
  const colon = n.lastIndexOf(':');
  if (colon >= 0) n = n.slice(colon + 1);
  n = n.replace(/^(cc_base_|bip\d*[ _])/i, '');
  return n;
}

/** Lower-case alphanumeric key that is identical for `mixamorig:Hips`, `mixamorigHips` and `Hips`. */
export function normalizeBoneKey(name: string): string {
  return stripBonePrefix(name).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseBoneName(name: string): { side: Side; core: string } {
  const tokens = stripBonePrefix(name)
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .split(/[^A-Za-z0-9]+/)
    .filter((t) => t.length > 0)
    .map((t) => t.toLowerCase());

  let side: Side = 'center';
  const rest: string[] = [];
  for (const tok of tokens) {
    if (tok === 'left' || tok === 'l') side = 'left';
    else if (tok === 'right' || tok === 'r') side = 'right';
    else rest.push(tok);
  }
  if (side === 'center' && rest.length === 1) {
    const fused = /^(left|right)(.+)$/.exec(rest[0]);
    if (fused) {
      side = fused[1] === 'left' ? 'left' : 'right';
      rest[0] = fused[2];
    }
  }
  return { side, core: rest.join('') };
}

interface Candidate {
  object: THREE.Object3D;
  core: string;
  side: Side;
  slot: Slot;
  depth: number;
}

function depthOf(obj: THREE.Object3D, root: THREE.Object3D): number {
  let d = 0;
  let p: THREE.Object3D | null = obj.parent;
  while (p && p !== root) {
    d++;
    p = p.parent;
  }
  return d;
}

function collectCandidates(root: THREE.Object3D): Candidate[] {
  const all: Candidate[] = [];
  const bonesOnly: Candidate[] = [];
  root.traverse((obj) => {
    if (!obj.name) return;
    const { side, core } = parseBoneName(obj.name);
    for (const [slot, pattern] of SLOT_PATTERNS) {
      if (!pattern.test(core)) continue;
      if (CENTER_SLOTS.has(slot) ? side !== 'center' : side === 'center') continue;
      const cand: Candidate = { object: obj, core, side, slot, depth: depthOf(obj, root) };
      all.push(cand);
      if ((obj as THREE.Bone).isBone) bonesOnly.push(cand);
      break;
    }
  });
  // Prefer real skeleton bones; fall back to any named node (e.g. plain Object3D rigs).
  return bonesOnly.some((c) => c.slot === 'hips') ? bonesOnly : all;
}

const LIMB_TABLE: ReadonlyArray<readonly [Slot, HumanoidBoneName, HumanoidBoneName]> = [
  ['shoulder', 'leftShoulder', 'rightShoulder'],
  ['arm', 'leftArm', 'rightArm'],
  ['forearm', 'leftForeArm', 'rightForeArm'],
  ['hand', 'leftHand', 'rightHand'],
  ['upleg', 'leftUpLeg', 'rightUpLeg'],
  ['leg', 'leftLeg', 'rightLeg'],
  ['foot', 'leftFoot', 'rightFoot'],
];

/**
 * Discover canonical humanoid bones under `root`.
 * Spine family: Mixamo `Spine/Spine1/Spine2`, Meshy `Spine/Spine01/Spine02` and
 * Unreal `spine_01/02/03` all resolve to spine = 1st, chest = 2nd (by hierarchy depth).
 */
export function mapHumanoidBones(root: THREE.Object3D): BoneMapResult {
  const cands = collectCandidates(root);
  const bones: BoneMap = {};

  const pick = (slot: Slot, side: Side): Candidate | undefined => {
    let best: Candidate | undefined;
    for (const c of cands) {
      if (c.slot === slot && c.side === side && (!best || c.depth < best.depth)) best = c;
    }
    return best;
  };
  const assign = (name: HumanoidBoneName, c: Candidate | undefined): void => {
    if (c) bones[name] = c.object;
  };

  assign('hips', pick('hips', 'center'));

  const family = cands
    .filter((c) => c.slot === 'spine' && c.side === 'center')
    .sort((a, b) => a.depth - b.depth);
  const spineNamed = family.filter((c) => c.core.startsWith('spine'));
  const chestNamed = family.find((c) => /^(chest|torso)/.test(c.core));
  const spine: Candidate | undefined = spineNamed[0] ?? family[0];
  let chest: Candidate | undefined = chestNamed ?? spineNamed[1];
  if (chest === spine) chest = undefined;
  assign('spine', spine);
  assign('chest', chest);

  assign('neck', pick('neck', 'center'));
  assign('head', pick('head', 'center'));
  for (const [slot, leftName, rightName] of LIMB_TABLE) {
    assign(leftName, pick(slot, 'left'));
    assign(rightName, pick(slot, 'right'));
  }

  // Fallback: root-most skinned bone is almost always the hips.
  if (!bones.hips) {
    root.traverse((obj) => {
      if (bones.hips || !(obj as THREE.SkinnedMesh).isSkinnedMesh) return;
      const top = (obj as THREE.SkinnedMesh).skeleton.bones.find(
        (b) => !(b.parent && (b.parent as THREE.Bone).isBone),
      );
      if (top) bones.hips = top;
    });
  }

  const eyes: EyeBones = {};
  const leftEye = pick('eye', 'left');
  const rightEye = pick('eye', 'right');
  if (leftEye) eyes.left = leftEye.object;
  if (rightEye) eyes.right = rightEye.object;

  const missing = HUMANOID_BONE_NAMES.filter((n) => !bones[n]);
  return { bones, eyes, missing };
}

/* ------------------------------------------------------------------------ */
/* HumanoidRig                                                               */
/* ------------------------------------------------------------------------ */

const CHILD_CANDIDATES: Partial<Record<HumanoidBoneName, HumanoidBoneName[]>> = {
  hips: ['spine', 'chest'],
  spine: ['chest', 'neck'],
  chest: ['neck', 'head'],
  neck: ['head'],
  leftShoulder: ['leftArm'],
  leftArm: ['leftForeArm'],
  leftForeArm: ['leftHand'],
  rightShoulder: ['rightArm'],
  rightArm: ['rightForeArm'],
  rightForeArm: ['rightHand'],
  leftUpLeg: ['leftLeg'],
  leftLeg: ['leftFoot'],
  rightUpLeg: ['rightLeg'],
  rightLeg: ['rightFoot'],
};

const IDENTITY_Q: Readonly<THREE.Quaternion> = new THREE.Quaternion();

function snapToDominantAxis(v: THREE.Vector3, toleranceRad: number): THREE.Vector3 {
  const len = v.length();
  if (len < 1e-8) return v;
  const ax = Math.abs(v.x);
  const ay = Math.abs(v.y);
  const az = Math.abs(v.z);
  const max = Math.max(ax, ay, az);
  if (max / len < Math.cos(toleranceRad)) return v.normalize();
  if (max === ax) return v.set(Math.sign(v.x), 0, 0);
  if (max === ay) return v.set(0, Math.sign(v.y), 0);
  return v.set(0, 0, Math.sign(v.z));
}

export class HumanoidRig {
  readonly root: THREE.Object3D;
  readonly bones: BoneMap;
  readonly eyes: EyeBones;
  readonly missing: HumanoidBoneName[];
  readonly snapshots: Partial<Record<HumanoidBoneName, BindPoseSnapshot>> = {};
  readonly frame: CharacterFrame;
  /** Character height in root space (options.rootHeight or estimated from the bones). */
  readonly height: number;
  /** Floor level along `frame.up` in root space (lowest foot bone minus an ankle allowance). */
  readonly floorLevel: number;
  /** Bind-pose hips height above `floorLevel`. */
  readonly hipsHeight: number;

  private readonly accum = createBoneRecord(() => new THREE.Quaternion());
  private readonly qR = new THREE.Quaternion();
  private readonly qA = new THREE.Quaternion();
  private readonly qB = new THREE.Quaternion();
  private readonly qC = new THREE.Quaternion();
  private readonly vTmp = new THREE.Vector3();

  constructor(root: THREE.Object3D, options: HumanoidRigOptions = {}) {
    this.root = root;
    root.updateWorldMatrix(true, true);

    const mapped = mapHumanoidBones(root);
    this.bones = mapped.bones;
    this.eyes = mapped.eyes;
    this.missing = mapped.missing;

    const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const nameOf = new Map<THREE.Object3D, HumanoidBoneName>();
    for (const n of HUMANOID_BONE_NAMES) {
      const b = this.bones[n];
      if (b) nameOf.set(b, n);
    }

    // Pass 1: raw bind transforms in root space.
    interface Raw { matrix: THREE.Matrix4; position: THREE.Vector3; quaternion: THREE.Quaternion }
    const raw = new Map<HumanoidBoneName, Raw>();
    const scratchScale = new THREE.Vector3();
    for (const n of HUMANOID_BONE_NAMES) {
      const bone = this.bones[n];
      if (!bone) continue;
      const matrix = new THREE.Matrix4().multiplyMatrices(rootInv, bone.matrixWorld);
      const position = new THREE.Vector3();
      const quaternion = new THREE.Quaternion();
      matrix.decompose(position, quaternion, scratchScale);
      raw.set(n, { matrix, position, quaternion });
    }

    // Pass 2: snapshots (needs raw positions of children for limb directions).
    for (const n of HUMANOID_BONE_NAMES) {
      const bone = this.bones[n];
      const r = raw.get(n);
      if (!bone || !r) continue;

      let parentKey: HumanoidBoneName | null = null;
      for (let p = bone.parent; p && p !== root; p = p.parent) {
        const k = nameOf.get(p);
        if (k) {
          parentKey = k;
          break;
        }
      }

      // Limb direction: first mapped child candidate, else average of direct bone children.
      let childPos: THREE.Vector3 | null = null;
      for (const c of CHILD_CANDIDATES[n] ?? []) {
        const cr = raw.get(c);
        if (cr) {
          childPos = cr.position;
          break;
        }
      }
      if (!childPos) {
        const sum = new THREE.Vector3();
        let count = 0;
        for (const child of bone.children) {
          if (!(child as THREE.Bone).isBone) continue;
          const cm = new THREE.Matrix4().multiplyMatrices(rootInv, child.matrixWorld);
          sum.add(new THREE.Vector3().setFromMatrixPosition(cm));
          count++;
        }
        if (count > 0) childPos = sum.multiplyScalar(1 / count);
      }
      let limbDirection: THREE.Vector3 | null = null;
      let limbLength = 0;
      if (childPos) {
        const d = childPos.clone().sub(r.position);
        limbLength = d.length();
        if (limbLength > 1e-6) limbDirection = d.multiplyScalar(1 / limbLength);
      }

      const parentMatrix = bone.parent
        ? new THREE.Matrix4().multiplyMatrices(rootInv, bone.parent.matrixWorld)
        : new THREE.Matrix4();
      const parentRootToLocal = new THREE.Matrix3().setFromMatrix4(parentMatrix.invert());
      const rootToBoneLocal = new THREE.Matrix3().setFromMatrix4(r.matrix.clone().invert());

      this.snapshots[n] = {
        name: n,
        bone,
        parentKey,
        localPosition: bone.position.clone(),
        localQuaternion: bone.quaternion.clone(),
        localScale: bone.scale.clone(),
        rootPosition: r.position.clone(),
        rootQuaternion: r.quaternion.clone(),
        rootQuaternionInverse: r.quaternion.clone().invert(),
        limbDirection,
        limbLength,
        parentRootToLocal,
        rootToBoneLocal,
      };
    }

    this.frame = this.computeFrame(options.snapAxes !== false);

    // Height / floor / hips height (all along frame.up).
    const up = this.frame.up;
    const headY = this.snapshots.head?.rootPosition.dot(up);
    let footY = Number.POSITIVE_INFINITY;
    for (const f of ['leftFoot', 'rightFoot'] as const) {
      const s = this.snapshots[f];
      if (s) footY = Math.min(footY, s.rootPosition.dot(up));
    }
    if (!Number.isFinite(footY)) footY = 0;
    const estimated = headY !== undefined ? Math.max((headY - footY) / 0.88, 0.1) : 1.7;
    this.height = options.rootHeight ?? estimated;
    this.floorLevel = footY - 0.04 * this.height;
    const hipsY = this.snapshots.hips?.rootPosition.dot(up) ?? 0.55 * this.height;
    this.hipsHeight = hipsY - this.floorLevel;
  }

  /* ---- queries ---- */

  has(name: HumanoidBoneName): boolean {
    return this.snapshots[name] !== undefined;
  }

  getBone(name: HumanoidBoneName): THREE.Object3D | undefined {
    return this.bones[name];
  }

  getSnapshot(name: HumanoidBoneName): BindPoseSnapshot | undefined {
    return this.snapshots[name];
  }

  /** Bind-pose bone -> child distance (0 if unknown). */
  limbLength(name: HumanoidBoneName): number {
    return this.snapshots[name]?.limbLength ?? 0;
  }

  /** `{ hips: 'mixamorigHips', ... }` for debugging / UI. */
  getMappingReport(): Partial<Record<HumanoidBoneName, string>> {
    const out: Partial<Record<HumanoidBoneName, string>> = {};
    for (const n of HUMANOID_BONE_NAMES) {
      const b = this.bones[n];
      if (b) out[n] = b.name;
    }
    return out;
  }

  /* ---- bind pose helpers ---- */

  /** Writes the captured bind pose back to the (mapped) bones. */
  restoreBindPose(): void {
    for (const n of HUMANOID_BONE_NAMES) {
      const s = this.snapshots[n];
      if (!s) continue;
      s.bone.position.copy(s.localPosition);
      s.bone.quaternion.copy(s.localQuaternion);
      s.bone.scale.copy(s.localScale);
    }
  }

  /**
   * The canonical conversion: a rotation `angle` about a ROOT-space axis becomes a
   * LOCAL bone delta   qLocalDelta = qBindWorldInv * qWorldAxisAngle * qBindWorld
   * which is applied as  bone.quaternion = bindLocal * qLocalDelta.
   * (Exact when the bone's ancestors are at bind pose; `solve()` generalises this
   *  to posed ancestors.)
   */
  worldAxisDeltaToLocalDelta(
    name: HumanoidBoneName,
    axisRoot: THREE.Vector3,
    angle: number,
    out: THREE.Quaternion,
  ): THREE.Quaternion {
    const s = this.snapshots[name];
    if (!s) return out.identity();
    this.qA.setFromAxisAngle(axisRoot, angle);
    return out.copy(s.rootQuaternionInverse).multiply(this.qA).multiply(s.rootQuaternion);
  }

  /** Same as above but returns the final absolute local quaternion `bindLocal * qLocalDelta`. */
  worldAxisToLocalQuaternion(
    name: HumanoidBoneName,
    axisRoot: THREE.Vector3,
    angle: number,
    out: THREE.Quaternion,
  ): THREE.Quaternion {
    const s = this.snapshots[name];
    if (!s) return out.identity();
    this.worldAxisDeltaToLocalDelta(name, axisRoot, angle, out);
    return out.premultiply(s.localQuaternion);
  }

  /** Root-space direction -> unit direction in the parent-local space the bone's `position` lives in. */
  rootDirectionToParentLocal(
    name: HumanoidBoneName,
    dirRoot: THREE.Vector3,
    out: THREE.Vector3,
  ): THREE.Vector3 {
    const s = this.snapshots[name];
    if (!s) return out.copy(dirRoot);
    return out.copy(dirRoot).applyMatrix3(s.parentRootToLocal).normalize();
  }

  /** Root-space bind vector (with length) -> the bone's own local space (for sockets / offsets). */
  rootVectorToBoneLocal(
    name: HumanoidBoneName,
    vecRoot: THREE.Vector3,
    out: THREE.Vector3,
  ): THREE.Vector3 {
    const s = this.snapshots[name];
    if (!s) return out.copy(vecRoot);
    return out.copy(vecRoot).applyMatrix3(s.rootToBoneLocal);
  }

  /**
   * Turn a `RigPose` (world-axis rotations / limb aims / hips offset) into absolute local
   * transforms. Bones are processed parents-first. Each bone's world rotation becomes
   *   R_total * A_parent * qBindWorld
   * so rotations stack naturally down the chain but are always specified in true
   * character axes, whatever the local axes of the rig look like.
   */
  solve(pose: RigPose, out: LocalPose): void {
    for (const name of HUMANOID_BONE_NAMES) {
      const s = this.snapshots[name];
      if (!s) continue;
      const ap = s.parentKey ? this.accum[s.parentKey] : IDENTITY_Q;
      const r = this.qR.copy(pose.rotations[name]);

      const w = pose.aimWeights[name];
      if (w > 0 && s.limbDirection) {
        this.vTmp.copy(s.limbDirection).applyQuaternion(ap);
        this.qA.setFromUnitVectors(this.vTmp, pose.aimDirections[name]);
        this.qB.identity().slerp(this.qA, w);
        r.multiply(this.qB);
      }

      this.accum[name].copy(r).multiply(ap);
      // conj = Ap^-1 * R * Ap  (world rotation re-expressed relative to the posed parent)
      const conj = this.qC.copy(ap).invert().multiply(r).multiply(ap);
      out.quaternions[name]
        .copy(s.localQuaternion)
        .multiply(s.rootQuaternionInverse)
        .multiply(conj)
        .multiply(s.rootQuaternion);
    }

    const hips = this.snapshots.hips;
    if (hips) {
      this.vTmp.copy(pose.hipsOffsetRoot).applyMatrix3(hips.parentRootToLocal);
      out.hipsPosition.copy(hips.localPosition).add(this.vTmp);
    }
  }

  /* ---- internals ---- */

  private computeFrame(snap: boolean): CharacterFrame {
    const s = this.snapshots;
    const pos = (n: HumanoidBoneName): THREE.Vector3 | undefined => s[n]?.rootPosition;

    // up: hips -> head (or neck / chest as fallback)
    const hips = pos('hips');
    const top = pos('head') ?? pos('neck') ?? pos('chest') ?? pos('spine');
    const up = hips && top ? top.clone().sub(hips) : new THREE.Vector3(0, 1, 0);
    if (up.lengthSq() < 1e-10) up.set(0, 1, 0);
    up.normalize();

    // left: right-side bones -> left-side bones (arms + legs averaged)
    const left = new THREE.Vector3();
    const pairs: ReadonlyArray<readonly [HumanoidBoneName, HumanoidBoneName]> = [
      ['leftArm', 'rightArm'],
      ['leftUpLeg', 'rightUpLeg'],
      ['leftShoulder', 'rightShoulder'],
    ];
    for (const [l, r] of pairs) {
      const pl = pos(l);
      const pr = pos(r);
      if (pl && pr) left.add(pl.clone().sub(pr));
    }
    if (left.lengthSq() < 1e-10) left.set(1, 0, 0);

    left.addScaledVector(up, -left.dot(up));
    if (left.lengthSq() < 1e-10) left.set(1, 0, 0).addScaledVector(up, -up.x);
    left.normalize();

    if (snap) {
      const tol = (8 * Math.PI) / 180;
      snapToDominantAxis(up, tol);
      left.addScaledVector(up, -left.dot(up));
      snapToDominantAxis(left, tol);
      left.addScaledVector(up, -left.dot(up)).normalize();
    }

    const right = left.clone().negate();
    const forward = new THREE.Vector3().crossVectors(up, right).normalize();
    const upOrtho = new THREE.Vector3().crossVectors(right, forward).normalize();

    const basisQuaternion = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(left, upOrtho, forward),
    );
    const cameraQuaternion = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(right, upOrtho, forward.clone().negate()),
    );
    return { forward, right, left, up: upOrtho, basisQuaternion, cameraQuaternion };
  }
}
