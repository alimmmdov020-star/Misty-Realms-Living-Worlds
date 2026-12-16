import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { GameModeId, LobbyCameraAngle, useLandingStore } from '../store/useLandingStore';

interface CameraPreset {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
}

type PresetKey = 'exterior' | LobbyCameraAngle | GameModeId;

/**
 * Calibrated strictly to `timber_lobby_master.glb` (17.3m x 24.0m x 12.2m):
 * - Interior Main Hall: X = [-7.25, +7.25], Z = [-5.16, +9.71], floor Y = 0.000
 * - Table 1 (Hearth Story & Cards): [-3.85, 0, 3.65]
 * - Table 2 (3D Battle Map & Figurines): [-0.10, 0, 0.95]
 * - Table 3 (3D Living World & Grimoire): [3.10, 0, 4.45]
 */
const CAMERA_PRESETS: Record<PresetKey, CameraPreset> = {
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
    // Standing just inside the front double doors (Z = +9.71), framing full fireplace, 3 tables, bar, 2F gallery & stairs
    position: [0.15, 2.96, 8.95],
    lookAt: [-0.28, 2.12, -1.55],
    fov: 58,
    minDistance: 1.6,
    maxDistance: 15.0,
    minPolarAngle: 0.26,
    maxPolarAngle: Math.PI * 0.64,
  },
  hearth: {
    // Cozy fireside angle across Table 1 toward the Stone Chimney & Blazing Hearth ([-6.65, 0, 2.05])
    position: [1.15, 2.18, 5.45],
    lookAt: [-6.25, 1.45, 2.15],
    fov: 50,
    minDistance: 1.5,
    maxDistance: 14.0,
    minPolarAngle: 0.28,
    maxPolarAngle: Math.PI * 0.62,
  },
  bar: {
    // Closer view toward the Under-Gallery L-Bar & Glowing Bottle Shelf (Z = -3.65 .. -4.96)
    position: [-0.15, 2.15, 2.45],
    lookAt: [-0.20, 1.72, -4.85],
    fov: 50,
    minDistance: 1.5,
    maxDistance: 14.0,
    minPolarAngle: 0.28,
    maxPolarAngle: Math.PI * 0.62,
  },
  balcony: {
    // Dramatic elevated gallery overview from near the top of the baluster staircase
    position: [4.65, 4.65, 5.25],
    lookAt: [-1.45, 1.45, 0.35],
    fov: 53,
    minDistance: 1.8,
    maxDistance: 15.0,
    minPolarAngle: 0.24,
    maxPolarAngle: Math.PI * 0.66,
  },
  'story-cards': {
    // Closeup of Table 1 ([-3.55, 0, 3.35])
    position: [-3.35, 1.84, 4.76],
    lookAt: [-3.55, 0.88, 3.28],
    fov: 43,
    minDistance: 0.85,
    maxDistance: 6.2,
    minPolarAngle: 0.22,
    maxPolarAngle: Math.PI * 0.46,
  },
  'figurine-map': {
    // Tactical diorama closeup of Table 2 ([-0.10, 0, 0.95])
    position: [-0.10, 2.05, 2.74],
    lookAt: [-0.10, 0.88, 0.95],
    fov: 43,
    minDistance: 0.9,
    maxDistance: 6.5,
    minPolarAngle: 0.2,
    maxPolarAngle: Math.PI * 0.46,
  },
  'living-world': {
    // Closeup of Table 3 ([2.95, 0, 4.10])
    position: [2.78, 1.86, 5.52],
    lookAt: [2.95, 0.89, 4.04],
    fov: 43,
    minDistance: 0.85,
    maxDistance: 6.2,
    minPolarAngle: 0.22,
    maxPolarAngle: Math.PI * 0.46,
  },
};

export function CameraRig() {
  const lobbyStage = useLandingStore((s) => s.lobbyStage);
  const cameraAngle = useLandingStore((s) => s.cameraAngle);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const cameraResetNonce = useLandingStore((s) => s.cameraResetNonce);
  const { camera } = useThree();

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isTransitioning = useRef(true);
  const isUserInteracting = useRef(false);
  const hasInitialized = useRef(false);
  const goalPos = useRef(new THREE.Vector3());
  const goalTarget = useRef(new THREE.Vector3());

  const activeKey: PresetKey =
    lobbyStage === 'exterior' ? 'exterior' : selectedMode ?? cameraAngle;
  const preset = CAMERA_PRESETS[activeKey];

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
  }, [activeKey, cameraResetNonce, camera, preset]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;

    if (isTransitioning.current && !isUserInteracting.current) {
      const smooth = 4.2;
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

      // Keep camera & orbit pivot comfortably inside `timber_lobby_master.glb` walls (X=[-7.25,7.25], Z=[-5.16,9.71])
      if (lobbyStage === 'interior') {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -6.85, 6.85);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.85, 6.2);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -4.65, 9.15);

        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -6.4, 6.4);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.65, 5.2);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -4.85, 8.2);
      } else {
        camera.position.y = Math.max(1.2, camera.position.y);
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.65}
      zoomSpeed={0.85}
      panSpeed={0.6}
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
