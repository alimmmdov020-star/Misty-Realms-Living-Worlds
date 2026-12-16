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

const CAMERA_PRESETS: Record<PresetKey, CameraPreset> = {
  exterior: {
    position: [8.4, 5.2, 15.2],
    lookAt: [0.0, 3.85, 0.0],
    fov: 42,
    minDistance: 6.2,
    maxDistance: 28,
    minPolarAngle: 0.22,
    maxPolarAngle: Math.PI * 0.485,
  },
  overview: {
    // Classic warm establishing RPG lobby view: fireplace left, 3 tables center, glowing bar back, stairs right
    position: [0.08, 2.74, 6.26],
    lookAt: [-0.04, 2.02, -2.18],
    fov: 54,
    minDistance: 1.6,
    maxDistance: 12.2,
    minPolarAngle: 0.28,
    maxPolarAngle: Math.PI * 0.62,
  },
  hearth: {
    // Cozy fireside view across Table 1 toward the crackling stone hearth
    position: [1.35, 2.08, 3.15],
    lookAt: [-6.4, 1.48, -0.35],
    fov: 50,
    minDistance: 1.5,
    maxDistance: 11.5,
    minPolarAngle: 0.3,
    maxPolarAngle: Math.PI * 0.6,
  },
  bar: {
    // Closer view toward the L-bar counter and illuminated jewel potion shelf
    position: [0.15, 2.08, 1.35],
    lookAt: [-0.05, 1.68, -6.05],
    fov: 50,
    minDistance: 1.5,
    maxDistance: 11.5,
    minPolarAngle: 0.3,
    maxPolarAngle: Math.PI * 0.6,
  },
  balcony: {
    // Dramatic elevated grand-hall angle from near the staircase overlooking all 3 tables & fireplace
    position: [4.85, 4.35, 3.35],
    lookAt: [-1.45, 1.35, -1.05],
    fov: 52,
    minDistance: 1.8,
    maxDistance: 12.5,
    minPolarAngle: 0.25,
    maxPolarAngle: Math.PI * 0.64,
  },
  'story-cards': {
    // Seated / angled-overhead tabletop closeup of Table 1 ([-3.80, 0, 1.85])
    position: [-3.58, 1.82, 3.24],
    lookAt: [-3.80, 0.88, 1.78],
    fov: 43,
    minDistance: 0.85,
    maxDistance: 5.8,
    minPolarAngle: 0.22,
    maxPolarAngle: Math.PI * 0.46,
  },
  'figurine-map': {
    // Tactical overhead-angled diorama closeup of Table 2 ([0.15, 0, -0.35])
    position: [0.15, 2.04, 1.44],
    lookAt: [0.15, 0.88, -0.35],
    fov: 43,
    minDistance: 0.9,
    maxDistance: 6.2,
    minPolarAngle: 0.2,
    maxPolarAngle: Math.PI * 0.46,
  },
  'living-world': {
    // Angled tabletop closeup of Table 3 Grimoire & World Parchment ([2.95, 0, 1.90])
    position: [2.78, 1.86, 3.30],
    lookAt: [2.95, 0.89, 1.84],
    fov: 43,
    minDistance: 0.85,
    maxDistance: 5.8,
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

  // Snap instantly on first mount, smoothly glide on every subsequent preset/table/stage change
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

      // Keep camera & orbit pivot comfortably inside the 16x14m tavern shell so manual mouse orbit never clips outside walls!
      if (lobbyStage === 'interior') {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -7.2, 7.2);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.85, 5.4);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -6.05, 6.5);

        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -6.5, 6.5);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.65, 4.4);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -5.8, 5.2);
      } else {
        camera.position.y = Math.max(1.1, camera.position.y);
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
