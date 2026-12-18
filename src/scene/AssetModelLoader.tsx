import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { createDracoGltfLoader } from './dracoGltfLoader';
import {
  applyFaceTextureToObject,
  FaceTextureOverrides,
} from './modularTextures';
import {
  CharacterAnimationController,
  mapHumanoidBones,
  type AnimationState,
} from './animation';

function resolveAnimationState(playAnimation: boolean | string, seatedPose: boolean): AnimationState {
  if (seatedPose) return 'sit';
  if (typeof playAnimation !== 'string') return 'idle';
  const s = playAnimation.toLowerCase();
  if (/sit|seat|chair|bench/.test(s)) return 'sit';
  if (/die|death|dead/.test(s)) return 'die';
  if (/cast|spell|magic|summon/.test(s)) return 'cast';
  if (/attack|slash|lunge|throw|over_shoulder|swing|punch|strike|chop|stab|shoot|spin/.test(s)) return 'attack';
  if (/hit|hurt|damage/.test(s)) return 'hit';
  if (/interact|pickup|grab|open|use/.test(s)) return 'interact';
  if (/talk|speak|chat|cheer/.test(s)) return 'talk';
  if (/run|sprint|jog/.test(s)) return 'run';
  if (/walk|stroll|march/.test(s)) return 'walk';
  return 'idle';
}

function isHumanoidSkeleton(root: THREE.Object3D): boolean {
  let hasSkinned = false;
  root.traverse((obj) => {
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) hasSkinned = true;
  });
  if (!hasSkinned) return false;
  const mapped = mapHumanoidBones(root);
  const count = Object.keys(mapped.bones).length;
  const hasCore = Boolean(mapped.bones.hips && (mapped.bones.spine || mapped.bones.chest || mapped.bones.head));
  const hasLimbs = Boolean(
    mapped.bones.leftUpLeg || mapped.bones.rightUpLeg || mapped.bones.leftArm || mapped.bones.rightArm,
  );
  return count >= 5 && hasCore && hasLimbs;
}

interface CachedGlbPayload {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

type GlbCacheStatus =
  | { state: 'loading'; promise: Promise<CachedGlbPayload | null> }
  | { state: 'ready'; payload: CachedGlbPayload }
  | { state: 'missing' };

const glbCache = new Map<string, GlbCacheStatus>();
let sharedGltfLoader: GLTFLoader | null = null;

function getGltfLoader(): GLTFLoader {
  if (!sharedGltfLoader) {
    sharedGltfLoader = createDracoGltfLoader();
  }
  return sharedGltfLoader;
}

/**
 * Checks whether a local .glb file exists under `public/models/` before handing it to GLTFLoader.
 * Prevents noisy parser errors when Vite returns index.html for missing .glb files.
 * Preserves both scene graph and skeletal AnimationClips (e.g. Blender 8-leg spider or Mixamo NPCs).
 */
async function loadNormalizedGlb(url: string): Promise<CachedGlbPayload | null> {
  const existing = glbCache.get(url);
  if (existing) {
    if (existing.state === 'ready') return existing.payload;
    if (existing.state === 'missing') return null;
    return existing.promise;
  }

  const promise = (async () => {
    try {
      const head = await fetch(url, { method: 'HEAD' });
      const contentType = head.headers.get('content-type') || '';
      if (!head.ok || contentType.includes('text/html')) {
        glbCache.set(url, { state: 'missing' });
        return null;
      }

      const gltf = await new Promise<{ scene: THREE.Group; animations?: THREE.AnimationClip[] }>(
        (resolve, reject) => {
          getGltfLoader().load(url, resolve, undefined, reject);
        }
      );

      const payload: CachedGlbPayload = {
        scene: gltf.scene,
        animations: gltf.animations ?? [],
      };
      glbCache.set(url, { state: 'ready', payload });
      return payload;
    } catch {
      glbCache.set(url, { state: 'missing' });
      return null;
    }
  })();

  glbCache.set(url, { state: 'loading', promise });
  return promise;
}

/**
 * Allows forcing a refresh of a .glb URL after the user pulls a new model from Meshy.
 */
export function invalidateGlbCache(url?: string): void {
  if (url) {
    glbCache.delete(url);
  } else {
    glbCache.clear();
  }
}

export type ClipName = 'Idle' | 'Walk' | 'Attack_Lunge' | 'Attack_Slash' | (string & {});

export interface AssetModelLoaderProps {
  /** Relative URL (OpenGame compliant, e.g. './models/tavern_table_round.glb') */
  url: string;
  /** Target real-world height in meters for automatic Box3 scaling */
  targetHeightMeters?: number;
  /** Optional target real-world width in meters (used if targetHeightMeters omitted) */
  targetWidthMeters?: number;
  /** Optional exact non-uniform [width, height, depth] bounding-box fit in meters for seamless 2m modular grid snapping! */
  fitBoxMeters?: [number, number, number];
  /**
   * Pivot alignment after normalization:
   * - 'bottom-center': X/Z centered, minY = 0 (default for furniture, props, walls, NPCs)
   * - 'top-center': X/Z centered, maxY = 0 (for floor tiles)
   * - 'hinge-left': minX = 0, minY = 0, Z centered (for swinging doors & window leaves!)
   * - 'origin': preserves authored (0, 0, 0) world origin untouched (for full architectural shells!)
   */
  pivotMode?: 'bottom-center' | 'top-center' | 'hinge-left' | 'origin';
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  /** Optional dynamic tint for mat_recolor / neutral fabric slots */
  recolorTint?: string;
  /** Optional texture overrides for multi-face / BoxUV swappable models */
  faceOverrides?: FaceTextureOverrides;
  /** Recompute planar/box UVs so seamless 512x512 textures apply cleanly onto raw Meshy meshes */
  forceBoxUv?: boolean;
  tileScaleMeters?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Play an embedded skeletal animation clip (smart normalized match; never falls back to Running when Idle/Sit requested) */
  playAnimation?: boolean | string;
  /** If true and the GLB has no native sit clip, applies a clean world-axis procedural seated pose so the hero sits in their chair */
  seatedPose?: boolean;
  /** Optional ground speed in m/s to drive procedural walk/run cadence on humanoid rigs */
  movementSpeed?: number;
  /** Optional seat surface height in meters (root space) for procedural sitting */
  seatHeight?: number;
  /** Force procedural seated pose even if a broken/misaligned sit clip exists */
  forceProceduralSit?: boolean;
  /** Hide head bone in first-person mode while keeping torso, arms, hands, and legs visible */
  firstPersonHideHead?: boolean;
  /** Optional callback exposing the humanoid CharacterAnimationController (for headEye/hand sockets & live state control) */
  onControllerReady?: (controller: CharacterAnimationController | null) => void;
  /** Optional 0..1 live microphone voice amplitude for subtle puppet head-nod speaking feedback */
  talkingPulse?: number;
  /** Fallback Three.js elements rendered cleanly if the .glb file is not in public/models/ yet */
  fallback?: ReactNode;
  onLoadedStatusChange?: (loaded: boolean) => void;
}

/**
 * Universal .glb Asset Loader & Auto-Normalizer (Master Handoff Step 1).
 * Automatically grounds models to Y = 0, scales to target meters, preserves SkinnedMesh rigs + animations,
 * supports mat_recolor & BoxUV texture swapping, and falls back gracefully without crashing.
 */
export function AssetModelLoader({
  url,
  targetHeightMeters,
  targetWidthMeters,
  fitBoxMeters,
  pivotMode = 'bottom-center',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  recolorTint,
  faceOverrides,
  forceBoxUv = false,
  tileScaleMeters = 2.0,
  castShadow = true,
  receiveShadow = true,
  playAnimation = false,
  seatedPose = false,
  movementSpeed,
  seatHeight,
  forceProceduralSit = false,
  firstPersonHideHead = false,
  onControllerReady,
  talkingPulse = 0,
  fallback = null,
  onLoadedStatusChange,
}: AssetModelLoaderProps) {
  const invalidate = useThree((s) => s.invalidate);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const controllerRef = useRef<CharacterAnimationController | null>(null);
  const headBoneRef = useRef<THREE.Object3D | null>(null);
  const seatedPoseRef = useRef(seatedPose);
  seatedPoseRef.current = seatedPose;
  const movementSpeedRef = useRef(movementSpeed);
  movementSpeedRef.current = movementSpeed;
  const seatHeightRef = useRef(seatHeight);
  seatHeightRef.current = seatHeight;
  const forceProceduralSitRef = useRef(forceProceduralSit);
  forceProceduralSitRef.current = forceProceduralSit;
  const firstPersonHideHeadRef = useRef(firstPersonHideHead);
  firstPersonHideHeadRef.current = firstPersonHideHead;
  const talkingPulseRef = useRef(talkingPulse);
  talkingPulseRef.current = talkingPulse;
  const [payload, setPayload] = useState<CachedGlbPayload | null>(() => {
    const cached = glbCache.get(url);
    return cached?.state === 'ready' ? cached.payload : null;
  });

  useEffect(() => {
    let cancelled = false;
    void loadNormalizedGlb(url).then((loaded) => {
      if (cancelled) return;
      setPayload(loaded);
      onLoadedStatusChange?.(Boolean(loaded));
      invalidate();
    });
    return () => {
      cancelled = true;
    };
  }, [url, invalidate, onLoadedStatusChange]);

  const normalizedInstance = useMemo(() => {
    if (!payload?.scene) return null;

    const rawScene = payload.scene;
    // Detect SkinnedMesh so rigged models (e.g. Blender 8-leg Spider Boss) clone skeleton bindings intact!
    let hasSkinned = false;
    rawScene.traverse((obj) => {
      if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
        hasSkinned = true;
      }
    });

    const clone = (hasSkinned ? SkeletonUtils.clone(rawScene) : rawScene.clone(true)) as THREE.Group;
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const wrapper = new THREE.Group();
    wrapper.name = `NormalizedGLB:${url}`;

    if (fitBoxMeters && size.x > 0.0001 && size.y > 0.0001 && size.z > 0.0001) {
      clone.scale.set(
        (clone.scale.x * fitBoxMeters[0]) / size.x,
        (clone.scale.y * fitBoxMeters[1]) / size.y,
        (clone.scale.z * fitBoxMeters[2]) / size.z
      );
    } else {
      let uniformScale = 1;
      if (targetHeightMeters && size.y > 0.0001) {
        uniformScale = targetHeightMeters / size.y;
      } else if (targetWidthMeters && size.x > 0.0001) {
        uniformScale = targetWidthMeters / size.x;
      }
      clone.scale.multiplyScalar(uniformScale);
    }
    clone.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(clone);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    if (pivotMode === 'origin') {
      clone.position.set(0, 0, 0);
    } else if (pivotMode === 'hinge-left') {
      clone.position.set(-scaledBox.min.x, -scaledBox.min.y, -scaledCenter.z);
    } else if (pivotMode === 'top-center') {
      clone.position.set(-scaledCenter.x, -scaledBox.max.y, -scaledCenter.z);
    } else {
      // Default: bottom-center (Y = 0 flush on floor)
      clone.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
    }

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = castShadow;
        child.receiveShadow = receiveShadow;
        if ((child as THREE.SkinnedMesh).isSkinnedMesh) {
          child.frustumCulled = false;
        }
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m) m.side = THREE.FrontSide;
        });
      }
    });

    const combinedOverrides: FaceTextureOverrides = {
      ...faceOverrides,
      ...(recolorTint ? { recolorTint } : {}),
    };
    if (forceBoxUv || Object.keys(combinedOverrides).length > 0) {
      applyFaceTextureToObject(clone, combinedOverrides, {
        forceBoxUv,
        tileScaleMeters,
        onTextureReady: invalidate,
      });
    }

    wrapper.add(clone);
    return wrapper;
  }, [
    payload,
    url,
    targetHeightMeters,
    targetWidthMeters,
    fitBoxMeters,
    pivotMode,
    recolorTint,
    faceOverrides,
    forceBoxUv,
    tileScaleMeters,
    castShadow,
    receiveShadow,
    invalidate,
  ]);

  const wantsController = Boolean(playAnimation || seatedPose || onControllerReady);

  useEffect(() => {
    headBoneRef.current = null;
    controllerRef.current?.dispose();
    controllerRef.current = null;

    if (!normalizedInstance || !payload) {
      onControllerReady?.(null);
      return;
    }

    normalizedInstance.traverse((obj) => {
      if (!headBoneRef.current && /head$/i.test(obj.name) && !/end/i.test(obj.name)) {
        headBoneRef.current = obj;
      }
    });

    const humanoid = isHumanoidSkeleton(normalizedInstance);

    if (humanoid && wantsController) {
      const ctrl = new CharacterAnimationController(normalizedInstance, payload.animations, {
        rootHeight: targetHeightMeters,
        inPlace: true,
        fadeDuration: 0.22,
      });
      const mappedHead = ctrl.rig.getBone('head');
      if (mappedHead) headBoneRef.current = mappedHead;
      controllerRef.current = ctrl;
      onControllerReady?.(ctrl);
      invalidate();
      return () => {
        ctrl.dispose();
        if (controllerRef.current === ctrl) controllerRef.current = null;
        onControllerReady?.(null);
      };
    }

    onControllerReady?.(null);
    return undefined;
  }, [normalizedInstance, payload, targetHeightMeters, wantsController, onControllerReady, invalidate]);

  useEffect(() => {
    const ctrl = controllerRef.current;
    if (ctrl) {
      if (playAnimation || seatedPose) {
        const targetState = resolveAnimationState(playAnimation, seatedPose);
        ctrl.setState(targetState);
        invalidate();
      }
      return;
    }

    if (!normalizedInstance || !payload?.animations.length || !playAnimation) {
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
      return;
    }

    const norm = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, '');
    const anims = payload.animations;
    const findIdleClip = () =>
      anims.find((a) => norm(a.name) === 'idle') ??
      anims.find((a) => norm(a.name).includes('idle') && !norm(a.name).includes('sit')) ??
      anims.find((a) => !/run|walk/i.test(a.name)) ??
      anims[0];

    let clip: THREE.AnimationClip | undefined;
    if (typeof playAnimation === 'string') {
      const target = norm(playAnimation);
      clip =
        anims.find((a) => norm(a.name) === target) ??
        (target.includes('sit') ? anims.find((a) => norm(a.name).includes('sit')) : undefined) ??
        (target.includes('talk') || target.includes('interact')
          ? anims.find((a) => norm(a.name).includes('talk'))
          : undefined) ??
        (target.includes('throw') ? anims.find((a) => norm(a.name).includes('throw')) : undefined) ??
        (target.includes('attack') ? anims.find((a) => norm(a.name).includes('attack')) : undefined) ??
        (target.includes('walk') ? anims.find((a) => norm(a.name).includes('walk')) : undefined) ??
        (target.includes('run') ? anims.find((a) => norm(a.name).includes('run')) : undefined) ??
        anims.find((a) => norm(a.name).includes(target)) ??
        findIdleClip();
    } else {
      clip = findIdleClip();
    }

    const mixer = new THREE.AnimationMixer(normalizedInstance);
    if (clip) {
      const action = mixer.clipAction(clip);
      action.reset();
      if (typeof playAnimation === 'string' && /^(attack|throw|over_shoulder)/i.test(playAnimation)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      action.fadeIn(0.16).play();
      mixerRef.current = mixer;
      invalidate();
    }
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(normalizedInstance);
      mixerRef.current = null;
    };
  }, [normalizedInstance, payload, playAnimation, seatedPose, invalidate]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const ctrl = controllerRef.current;
    if (ctrl) {
      ctrl.update(dt, {
        speed: movementSpeedRef.current,
        seatHeight: seatHeightRef.current,
        forceProceduralSit: forceProceduralSitRef.current || (seatedPoseRef.current && !ctrl.hasClip('sit')),
      });
      const headSnap = ctrl.rig.getSnapshot('head');
      if (headSnap) {
        if (firstPersonHideHeadRef.current) {
          headSnap.bone.scale.setScalar(0.0001);
        } else {
          headSnap.bone.scale.copy(headSnap.localScale);
        }
      }
      invalidate();
    } else if (mixerRef.current) {
      mixerRef.current.update(dt);
      invalidate();
    }

    const pulse = talkingPulseRef.current;
    if (headBoneRef.current && pulse > 0.04 && !firstPersonHideHeadRef.current) {
      const t = clock.elapsedTime;
      headBoneRef.current.rotation.x += Math.sin(t * 16) * 0.14 * pulse;
      headBoneRef.current.rotation.z += Math.cos(t * 11) * 0.08 * pulse;
      invalidate();
    }
  });

  if (!normalizedInstance) {
    return (
      <group position={position} rotation={rotation} scale={scale}>
        {fallback}
      </group>
    );
  }

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={normalizedInstance} />
    </group>
  );
}
