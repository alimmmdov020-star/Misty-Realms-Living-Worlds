import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { GameModeId, useLandingStore } from '../store/useLandingStore';
import { translations } from '../i18n/translations';
import { TavernHall } from './TavernHall';
import { TableOneStoryCards } from './TableOneStoryCards';
import { TableTwoFigurineMap } from './TableTwoFigurineMap';
import { TableThreeWizardWorld } from './TableThreeWizardWorld';
import { CameraRig } from './CameraRig';
import { detectSoftwareWebGL } from './glPerf';

function TableFloatingPin({
  mode,
  position,
}: {
  mode: GameModeId;
  position: [number, number, number];
}) {
  const language = useLandingStore((s) => s.language);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const toggleMode = useLandingStore((s) => s.toggleMode);

  const info = translations[language].modes[mode];
  const isSelected = selectedMode === mode;
  const isHovered = hoveredMode === mode;

  return (
    <Html position={position} center distanceFactor={8} zIndexRange={[10, 0]}>
      <button
        type="button"
        onClick={() => toggleMode(mode)}
        className={`table-pin ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''}`}
      >
        <span className="table-pin-roman">{info.roman}</span>
        <span className="table-pin-text">{info.title}</span>
      </button>
    </Html>
  );
}

export function TavernSceneCanvas() {
  const selectMode = useLandingStore((s) => s.selectMode);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  return (
    <div className="canvas-stage">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 1.75]}
        gl={{ antialias: !isSoftwareGl, powerPreference: 'high-performance' }}
        camera={{ position: [0.45, 3.85, 7.25], fov: 44, near: 0.1, far: 45 }}
        onPointerMissed={() => selectMode(null)}
      >
        <color attach="background" args={['#120b09']} />
        <fog attach="fog" args={['#140c0a', 8.5, 20]} />

        {/* Balanced warm tavern ambient + cool misty rim light */}
        <ambientLight intensity={0.55} color="#ffdcb8" />
        <directionalLight
          position={[-3.5, 6.5, 4.5]}
          intensity={1.15}
          color="#ffe1b5"
          castShadow={!isSoftwareGl}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <CameraRig />
        <TavernHall />

        {/* The 3 Interactive Tables in the Tavern */}
        <TableOneStoryCards />
        <TableTwoFigurineMap />
        <TableThreeWizardWorld />

        {/* Crisp clickable 3D floating pins above each table */}
        <TableFloatingPin mode="story-cards" position={[-2.6, 1.85, 0.6]} />
        <TableFloatingPin mode="figurine-map" position={[1.4, 1.85, -1.6]} />
        <TableFloatingPin mode="living-world" position={[4.85, 2.15, 0.65]} />
      </Canvas>
    </div>
  );
}
