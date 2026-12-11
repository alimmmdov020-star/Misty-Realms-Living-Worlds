import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GameModeId, useLandingStore } from '../store/useLandingStore';

interface CameraPreset {
  position: [number, number, number];
  lookAt: [number, number, number];
}

// Offset lookAt targets slightly left so the focused 3D table & wizard frame cleanly
// in the open right/center stage alongside the left-side UI accordion panel.
const CAMERA_PRESETS: Record<'overview' | GameModeId, CameraPreset> = {
  overview: {
    position: [0.45, 3.85, 7.25],
    lookAt: [-0.45, 1.05, -0.35],
  },
  'story-cards': {
    position: [-2.15, 2.22, 3.05],
    lookAt: [-3.12, 0.96, 0.52],
  },
  'figurine-map': {
    position: [1.45, 2.32, 1.05],
    lookAt: [0.78, 0.98, -1.62],
  },
  'living-world': {
    position: [4.25, 2.28, 3.75],
    lookAt: [4.45, 1.15, 0.52],
  },
};

export function CameraRig() {
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const { camera, pointer, size } = useThree();

  const currentLookAt = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.lookAt));
  const goalPos = useRef(new THREE.Vector3());
  const goalLook = useRef(new THREE.Vector3());

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const key = selectedMode ?? 'overview';
    const preset = CAMERA_PRESETS[key];

    // On narrower viewports (< 900px), center the table instead of offsetting right
    const isNarrow = size.width < 900;
    const xShift = isNarrow ? (selectedMode ? 0.52 : 0.45) : 0;

    // Gentle tavern breathing & subtle pointer parallax
    const parallaxX = pointer.x * 0.16;
    const parallaxY = pointer.y * 0.09;
    const swayX = Math.sin(t * 0.45) * 0.04;
    const swayY = Math.cos(t * 0.35) * 0.025;

    goalPos.current.set(
      preset.position[0] + parallaxX + swayX,
      preset.position[1] + parallaxY + swayY,
      preset.position[2] + (isNarrow ? 0.65 : 0)
    );
    goalLook.current.set(preset.lookAt[0] + xShift, preset.lookAt[1], preset.lookAt[2]);

    const smooth = 3.8;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.current.x, smooth, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.current.y, smooth, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.current.z, smooth, delta);

    currentLookAt.current.x = THREE.MathUtils.damp(currentLookAt.current.x, goalLook.current.x, smooth, delta);
    currentLookAt.current.y = THREE.MathUtils.damp(currentLookAt.current.y, goalLook.current.y, smooth, delta);
    currentLookAt.current.z = THREE.MathUtils.damp(currentLookAt.current.z, goalLook.current.z, smooth, delta);

    camera.lookAt(currentLookAt.current);
  });

  return null;
}
