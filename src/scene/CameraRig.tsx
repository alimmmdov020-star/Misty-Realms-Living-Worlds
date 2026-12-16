import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GameModeId, useLandingStore } from '../store/useLandingStore';

interface CameraPreset {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

const CAMERA_PRESETS: Record<'exterior' | 'overview' | GameModeId, CameraPreset> = {
  exterior: {
    position: [7.8, 5.4, 15.2],
    lookAt: [-0.2, 4.1, 0.2],
    fov: 42,
  },
  overview: {
    // Strictly inside Z = +7.0 front entrance wall, framing fireplace (left), staircase (right), chandelier (top), and all 3 tables!
    position: [0.05, 2.78, 6.46],
    lookAt: [-0.08, 2.18, -2.55],
    fov: 55,
  },
  'story-cards': {
    // Seated / angled-overhead tabletop closeup of Table 1 ([-3.80, 0, 1.85])
    position: [-3.62, 1.86, 3.28],
    lookAt: [-3.80, 0.88, 1.78],
    fov: 43,
  },
  'figurine-map': {
    // Tactical overhead-angled diorama closeup of Table 2 ([0.15, 0, -0.35])
    position: [0.15, 2.08, 1.48],
    lookAt: [0.15, 0.88, -0.35],
    fov: 43,
  },
  'living-world': {
    // Angled tabletop closeup of Table 3 Grimoire & World Parchment ([2.95, 0, 1.90])
    position: [2.80, 1.88, 3.35],
    lookAt: [2.95, 0.89, 1.84],
    fov: 43,
  },
};

export function CameraRig() {
  const lobbyStage = useLandingStore((s) => s.lobbyStage);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hideLobbyHud = useLandingStore((s) => s.hideLobbyHud);
  const { camera, pointer, size } = useThree();

  const initialKey = lobbyStage === 'exterior' ? 'exterior' : selectedMode ?? 'overview';
  const currentLookAt = useRef(new THREE.Vector3(...CAMERA_PRESETS[initialKey].lookAt));
  const goalPos = useRef(new THREE.Vector3());
  const goalLook = useRef(new THREE.Vector3());

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const key: 'exterior' | 'overview' | GameModeId =
      lobbyStage === 'exterior' ? 'exterior' : selectedMode ?? 'overview';
    const preset = CAMERA_PRESETS[key];

    const isWideWithLeftPanel = !hideLobbyHud && size.width >= 960;
    const panelOffset =
      !isWideWithLeftPanel
        ? 0
        : key === 'exterior'
          ? -1.35
          : selectedMode
            ? -0.32
            : -0.55;

    // Gentle living breathing motion & subtle mouse parallax
    const breatheAmp = selectedMode ? 0.018 : 0.055;
    const parallaxScale = selectedMode ? 0.07 : 0.18;
    const parallaxX = pointer.x * parallaxScale;
    const parallaxY = pointer.y * (parallaxScale * 0.55);
    const swayX = Math.sin(t * 0.42) * breatheAmp;
    const swayY = Math.cos(t * 0.34) * (breatheAmp * 0.65);

    goalPos.current.set(
      preset.position[0] + parallaxX + swayX,
      preset.position[1] + parallaxY + swayY,
      preset.position[2]
    );
    goalLook.current.set(preset.lookAt[0] + panelOffset, preset.lookAt[1], preset.lookAt[2]);

    const smooth = 3.6;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.current.x, smooth, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.current.y, smooth, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.current.z, smooth, delta);

    currentLookAt.current.x = THREE.MathUtils.damp(currentLookAt.current.x, goalLook.current.x, smooth, delta);
    currentLookAt.current.y = THREE.MathUtils.damp(currentLookAt.current.y, goalLook.current.y, smooth, delta);
    currentLookAt.current.z = THREE.MathUtils.damp(currentLookAt.current.z, goalLook.current.z, smooth, delta);

    if (camera instanceof THREE.PerspectiveCamera) {
      const nextFov = THREE.MathUtils.damp(camera.fov, preset.fov, smooth, delta);
      if (Math.abs(nextFov - camera.fov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }

    camera.lookAt(currentLookAt.current);
  });

  return null;
}
