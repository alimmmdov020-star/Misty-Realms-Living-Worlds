import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { GameModeId, LobbyCameraAngle, useLandingStore } from '../store/useLandingStore';
import { useTavernLayoutStore } from '../store/useTavernLayoutStore';
import { detectSoftwareWebGL } from './glPerf';

interface CameraPreset {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
}

const STATIC_PRESETS: Record<'exterior' | LobbyCameraAngle, CameraPreset> = {
  exterior: {
    position: [12.4, 8.2, 23.8],
    lookAt: [-0.2, 4.3, 0.8],
    fov: 42,
    minDistance: 8.5,
    maxDistance: 42,
    minPolarAngle: 0.2,
    maxPolarAngle: Math.PI * 0.485,
  },
  overview: {
    position: [-0.15, 4.35, 8.65],
    lookAt: [-0.15, 1.05, 1.25],
    fov: 58,
    minDistance: 1.4,
    maxDistance: 17.5,
    minPolarAngle: 0.24,
    maxPolarAngle: Math.PI * 0.68,
  },
  hearth: {
    position: [0.65, 2.25, 5.15],
    lookAt: [-6.65, 1.35, 2.05],
    fov: 50,
    minDistance: 1.4,
    maxDistance: 15.0,
    minPolarAngle: 0.26,
    maxPolarAngle: Math.PI * 0.66,
  },
  bar: {
    position: [0.0, 2.25, 1.2],
    lookAt: [0.0, 1.55, -4.85],
    fov: 50,
    minDistance: 1.4,
    maxDistance: 15.0,
    minPolarAngle: 0.26,
    maxPolarAngle: Math.PI * 0.66,
  },
  balcony: {
    position: [4.65, 4.85, 6.2],
    lookAt: [-1.2, 1.45, 1.2],
    fov: 53,
    minDistance: 1.5,
    maxDistance: 16.0,
    minPolarAngle: 0.22,
    maxPolarAngle: Math.PI * 0.68,
  },
};

const CUTAWAY_OVERVIEW_PRESET: CameraPreset = {
  position: [-0.15, 10.6, 10.8],
  lookAt: [-0.15, 0.75, 2.1],
  fov: 46,
  minDistance: 2.2,
  maxDistance: 22.0,
  minPolarAngle: 0.12,
  maxPolarAngle: Math.PI * 0.48,
};

export function CameraRig() {
  const lobbyStage = useLandingStore((s) => s.lobbyStage);
  const lobbyCutaway = useLandingStore((s) => s.lobbyCutaway);
  const cameraAngle = useLandingStore((s) => s.cameraAngle);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const cameraResetNonce = useLandingStore((s) => s.cameraResetNonce);

  const isDraggingItem = useTavernLayoutStore((s) => s.isDraggingItem);
  const items = useTavernLayoutStore((s) => s.items);

  const { camera } = useThree();
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isTransitioning = useRef(true);
  const isUserInteracting = useRef(false);
  const hasInitialized = useRef(false);
  const goalPos = useRef(new THREE.Vector3());
  const goalTarget = useRef(new THREE.Vector3());

  // Dynamically compute tabletop camera preset from the table's CURRENT live position!
  const preset: CameraPreset = useMemo(() => {
    if (lobbyStage === 'exterior') {
      return STATIC_PRESETS.exterior;
    }
    if (selectedMode) {
      const tableItem = items.find((it) => it.tableMode === selectedMode);
      const [tx, ty, tz] = tableItem ? tableItem.position : [0, 0, 2.0];
      const elevBoost = lobbyCutaway ? 1.15 : 0;
      if (selectedMode === 'story-cards') {
        return {
          position: [tx + 2.15, ty + 2.15 + elevBoost, Math.min(8.8, tz + 2.15)],
          lookAt: [tx, ty + 0.85, tz],
          fov: 45,
          minDistance: 0.85,
          maxDistance: 12.0,
          minPolarAngle: 0.16,
          maxPolarAngle: Math.PI * 0.54,
        };
      }
      if (selectedMode === 'living-world') {
        return {
          position: [tx - 2.15, ty + 2.15 + elevBoost, Math.min(8.8, tz + 2.15)],
          lookAt: [tx, ty + 0.85, tz],
          fov: 45,
          minDistance: 0.85,
          maxDistance: 12.0,
          minPolarAngle: 0.16,
          maxPolarAngle: Math.PI * 0.54,
        };
      }
      // Center Grand Table (DM Throne + 3 Heroes side-by-side)
      return {
        position: [tx, ty + 2.25 + elevBoost, Math.min(8.8, tz + 3.15)],
        lookAt: [tx, ty + 0.92, tz - 0.12],
        fov: 45,
        minDistance: 0.85,
        maxDistance: 12.0,
        minPolarAngle: 0.16,
        maxPolarAngle: Math.PI * 0.54,
      };
    }
    if (cameraAngle === 'overview' && lobbyCutaway) {
      return CUTAWAY_OVERVIEW_PRESET;
    }
    return STATIC_PRESETS[cameraAngle];
  }, [lobbyStage, lobbyCutaway, selectedMode, cameraAngle, items]);

  const activeKey: string =
    lobbyStage === 'exterior'
      ? 'exterior'
      : `${selectedMode ?? cameraAngle}-${lobbyCutaway ? 'cut' : 'full'}`;

  useEffect(() => {
    goalPos.current.set(...preset.position);
    goalTarget.current.set(...preset.lookAt);

    if (!hasInitialized.current) {
      hasInitialized.current = true;
      camera.position.copy(goalPos.current);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = preset.fov;
        camera.updateProjectionMatrix();
      }
      if (controlsRef.current) {
        controlsRef.current.target.copy(goalTarget.current);
        controlsRef.current.update();
      } else {
        camera.lookAt(goalTarget.current);
      }
      isTransitioning.current = false;
      return;
    }

    isTransitioning.current = true;
    // Only trigger transition when activeKey or cameraResetNonce changes (not while dragging a table!)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, cameraResetNonce, camera]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;

    if (isTransitioning.current && !isUserInteracting.current && !isDraggingItem) {
      // Silky slow cinematic glide when panning smoothly between the 3 tables
      const smooth = selectedMode ? 2.15 : 2.75;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.current.x, smooth, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.current.y, smooth, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.current.z, smooth, delta);

      if (controls) {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, goalTarget.current.x, smooth, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goalTarget.current.y, smooth, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goalTarget.current.z, smooth, delta);
      }

      if (camera instanceof THREE.PerspectiveCamera) {
        const nextFov = THREE.MathUtils.damp(camera.fov, preset.fov, smooth, delta);
        if (Math.abs(nextFov - camera.fov) > 0.01) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        }
      }

      const posDist = camera.position.distanceTo(goalPos.current);
      const tgtDist = controls ? controls.target.distanceTo(goalTarget.current) : 0;
      if (posDist < 0.03 && tgtDist < 0.03) {
        isTransitioning.current = false;
      }
    }

    if (controls) {
      controls.update();

      if (lobbyStage === 'interior') {
        if (lobbyCutaway) {
          camera.position.x = THREE.MathUtils.clamp(camera.position.x, -13.5, 13.5);
          camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.1, 15.5);
          camera.position.z = THREE.MathUtils.clamp(camera.position.z, -12.0, 14.5);
        } else {
          camera.position.x = THREE.MathUtils.clamp(camera.position.x, -7.25, 7.25);
          camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.82, 6.45);
          camera.position.z = THREE.MathUtils.clamp(camera.position.z, -9.4, 9.4);
        }

        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -7.0, 7.0);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 5.2);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -8.8, 8.8);
      } else {
        camera.position.y = Math.max(1.2, camera.position.y);
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingItem}
      enableDamping={!isSoftwareGl}
      dampingFactor={0.075}
      rotateSpeed={0.65}
      zoomSpeed={0.85}
      panSpeed={0.65}
      enablePan={lobbyStage === 'interior'}
      minDistance={preset.minDistance}
      maxDistance={preset.maxDistance}
      minPolarAngle={preset.minPolarAngle}
      maxPolarAngle={preset.maxPolarAngle}
      onStart={() => {
        isUserInteracting.current = true;
        isTransitioning.current = false;
      }}
      onEnd={() => {
        isUserInteracting.current = false;
      }}
    />
  );
}
