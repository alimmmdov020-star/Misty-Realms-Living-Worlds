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
  /** If true and the GLB has no native sit clip, applies a clean Mixamo seated leg bend so the hero sits in their chair */
  seatedPose?: boolean;
  /** Optional 0..1 live microphone voice amplitude for subtle Mixamo puppet head-nod speaking feedback */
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
  talkingPulse = 0,
  fallback = null,
  onLoadedStatusChange,
}: AssetModelLoaderProps) {
  const invalidate = useThree((s) => s.invalidate);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const headBoneRef = useRef<THREE.Object3D | null>(null);
  const seatBonesRef = useRef<{
    hips?: THREE.Object3D;
    hipsBaseY?: number;
    lUpLeg?: THREE.Object3D;
    rUpLeg?: THREE.Object3D;
    lLeg?: THREE.Object3D;
    rLeg?: THREE.Object3D;
  }>({});
  const hasNativeSitRef = useRef(false);
  const seatedPoseRef = useRef(seatedPose);
  seatedPoseRef.current = seatedPose;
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

  useEffect(() => {
    headBoneRef.current = null;
    const sb: typeof seatBonesRef.current = {};
    if (normalizedInstance) {
      normalizedInstance.traverse((obj) => {
        const n = obj.name;
        if (!headBoneRef.current && /head$/i.test(n) && !/end/i.test(n)) {
          headBoneRef.current = obj;
        }
        if (/hips$/i.test(n)) {
          sb.hips = obj;
          sb.hipsBaseY = obj.position.y;
        } else if (/leftupleg$/i.test(n)) sb.lUpLeg = obj;
        else if (/rightupleg$/i.test(n)) sb.rUpLeg = obj;
        else if (/leftleg$/i.test(n)) sb.lLeg = obj;
        else if (/rightleg$/i.test(n)) sb.rLeg = obj;
      });
    }
    seatBonesRef.current = sb;
    hasNativeSitRef.current = Boolean(
      payload?.animations.some((a) => a.name.toLowerCase().includes('sit')),
    );
  }, [normalizedInstance, payload]);

  useEffect(() => {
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
  }, [normalizedInstance, payload, playAnimation, invalidate]);

  useFrame(({ clock }, delta) => {
    if (mixerRef.current) {
      mixerRef.current.update(Math.min(delta, 0.05));
      invalidate();
    }
    if (seatedPoseRef.current && !hasNativeSitRef.current) {
      const sb = seatBonesRef.current;
      if (sb.lUpLeg) sb.lUpLeg.rotation.x = -1.24;
      if (sb.rUpLeg) sb.rUpLeg.rotation.x = -1.24;
      if (sb.lLeg) sb.lLeg.rotation.x = 1.28;
      if (sb.rLeg) sb.rLeg.rotation.x = 1.28;
      if (sb.hips && sb.hipsBaseY !== undefined) {
        sb.hips.position.y = sb.hipsBaseY * 0.78;
      }
      invalidate();
    }
    const pulse = talkingPulseRef.current;
    if (headBoneRef.current && pulse > 0.04) {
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
