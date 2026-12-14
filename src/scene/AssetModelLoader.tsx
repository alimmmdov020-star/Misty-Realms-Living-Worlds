import { ReactNode, useEffect, useMemo, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  applyFaceTextureToObject,
  FaceTextureOverrides,
} from './modularTextures';

type GlbCacheStatus =
  | { state: 'loading'; promise: Promise<THREE.Group | null> }
  | { state: 'ready'; scene: THREE.Group }
  | { state: 'missing' };

const glbCache = new Map<string, GlbCacheStatus>();
let sharedGltfLoader: GLTFLoader | null = null;

function getGltfLoader(): GLTFLoader {
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
  }
  return sharedGltfLoader;
}

/**
 * Checks whether a local .glb file exists under `public/models/` before handing it to GLTFLoader.
 * Prevents noisy parser errors when Vite returns index.html for missing .glb files.
 */
async function loadNormalizedGlb(url: string): Promise<THREE.Group | null> {
  const existing = glbCache.get(url);
  if (existing) {
    if (existing.state === 'ready') return existing.scene;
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

      const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
        getGltfLoader().load(url, resolve, undefined, reject);
      });

      glbCache.set(url, { state: 'ready', scene: gltf.scene });
      return gltf.scene;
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

export interface AssetModelLoaderProps {
  /** Relative URL (OpenGame compliant, e.g. './models/tavern_table_round.glb') */
  url: string;
  /** Target real-world height in meters for automatic Box3 scaling */
  targetHeightMeters?: number;
  /** Optional target real-world width in meters (used if targetHeightMeters omitted) */
  targetWidthMeters?: number;
  /**
   * Pivot alignment after normalization:
   * - 'bottom-center': X/Z centered, minY = 0 (default for furniture, props, walls, NPCs)
   * - 'top-center': X/Z centered, maxY = 0 (for floor tiles)
   * - 'hinge-left': minX = 0, minY = 0, Z centered (for swinging doors & window leaves!)
   */
  pivotMode?: 'bottom-center' | 'top-center' | 'hinge-left';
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
  /** Fallback Three.js elements rendered cleanly if the .glb file is not in public/models/ yet */
  fallback?: ReactNode;
  onLoadedStatusChange?: (loaded: boolean) => void;
}

/**
 * Universal .glb Asset Loader & Auto-Normalizer (Master Handoff Step 1).
 * Automatically grounds models to Y = 0, scales to target meters, supports mat_recolor & BoxUV
 * texture swapping, and falls back gracefully without crashing when a .glb isn't exported yet.
 */
export function AssetModelLoader({
  url,
  targetHeightMeters,
  targetWidthMeters,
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
  fallback = null,
  onLoadedStatusChange,
}: AssetModelLoaderProps) {
  const invalidate = useThree((s) => s.invalidate);
  const [rawScene, setRawScene] = useState<THREE.Group | null>(() => {
    const cached = glbCache.get(url);
    return cached?.state === 'ready' ? cached.scene : null;
  });

  useEffect(() => {
    let cancelled = false;
    void loadNormalizedGlb(url).then((scene) => {
      if (cancelled) return;
      setRawScene(scene);
      onLoadedStatusChange?.(Boolean(scene));
      invalidate();
    });
    return () => {
      cancelled = true;
    };
  }, [url, invalidate, onLoadedStatusChange]);

  const normalizedInstance = useMemo(() => {
    if (!rawScene) return null;

    const clone = rawScene.clone(true);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    let uniformScale = 1;
    if (targetHeightMeters && size.y > 0.0001) {
      uniformScale = targetHeightMeters / size.y;
    } else if (targetWidthMeters && size.x > 0.0001) {
      uniformScale = targetWidthMeters / size.x;
    }

    const wrapper = new THREE.Group();
    wrapper.name = `NormalizedGLB:${url}`;

    clone.scale.multiplyScalar(uniformScale);
    clone.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(clone);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    if (pivotMode === 'hinge-left') {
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
    rawScene,
    url,
    targetHeightMeters,
    targetWidthMeters,
    pivotMode,
    recolorTint,
    faceOverrides,
    forceBoxUv,
    tileScaleMeters,
    castShadow,
    receiveShadow,
    invalidate,
  ]);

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
