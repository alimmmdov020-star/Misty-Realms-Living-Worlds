import { useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GameModeId, useLandingStore } from '../store/useLandingStore';
import { translations } from '../i18n/translations';
import { TavernExteriorShowcase, TavernHall } from './TavernHall';
import { TavernGlbPropsLayer } from './TavernGlbPropsLayer';
import { TABLE_ONE_POS, TableOneStoryCards } from './TableOneStoryCards';
import { TABLE_TWO_POS, TableTwoFigurineMap } from './TableTwoFigurineMap';
import { TABLE_THREE_POS, TableThreeWizardWorld } from './TableThreeWizardWorld';
import { CameraRig } from './CameraRig';
import { detectSoftwareWebGL } from './glPerf';

function WarmPbrEnvironment({ intensity = 0.45 }: { intensity?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new RoomEnvironment();
    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      rt.dispose();
      envScene.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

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
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);
  const toggleMode = useLandingStore((s) => s.toggleMode);

  const info = translations[language].modes[mode];
  const isSelected = selectedMode === mode;
  const isHovered = hoveredMode === mode;

  return (
    <Html position={position} center zIndexRange={[10, 0]}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleMode(mode);
        }}
        onMouseEnter={() => setHoveredMode(mode)}
        onMouseLeave={() => setHoveredMode(null)}
        className={`table-pin ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''}`}
      >
        <span className="table-pin-roman">{info.roman}</span>
        <span className="table-pin-text">{info.title}</span>
      </button>
    </Html>
  );
}

export function TavernSceneCanvas({ onEnterInterior }: { onEnterInterior?: () => void }) {
  const lobbyStage = useLandingStore((s) => s.lobbyStage);
  const setLobbyStage = useLandingStore((s) => s.setLobbyStage);
  const hideLobbyHud = useLandingStore((s) => s.hideLobbyHud);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const selectMode = useLandingStore((s) => s.selectMode);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const isExterior = lobbyStage === 'exterior';

  const handleEnter = () => {
    if (onEnterInterior) {
      onEnterInterior();
    } else {
      setLobbyStage('interior');
    }
  };

  return (
    <div className={`canvas-stage ${hideLobbyHud ? 'is-clean-view' : ''}`}>
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 1.75]}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isExterior ? 1.12 : 1.08,
        }}
        camera={{ position: [0.25, 3.05, 6.22], fov: 50, near: 0.1, far: 65 }}
        onPointerMissed={() => selectMode(null)}
      >
        <color attach="background" args={[isExterior ? '#141923' : '#130c08']} />
        <fog
          attach="fog"
          args={isExterior ? ['#18202c', 22, 52] : ['#180f0a', 11.5, 28]}
        />

        <WarmPbrEnvironment intensity={isExterior ? 0.65 : 0.42} />

        {isExterior ? (
          <>
            <hemisphereLight args={['#bcd4ff', '#3a2b1f', 0.72]} />
            <directionalLight
              position={[11, 16, 12]}
              intensity={2.35}
              color="#ffe4b8"
              castShadow={!isSoftwareGl}
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
              shadow-camera-left={-14}
              shadow-camera-right={14}
              shadow-camera-top={14}
              shadow-camera-bottom={-14}
            />
            <directionalLight position={[-10, 8, -9]} intensity={0.65} color="#7dd3fc" />
            <CameraRig />
            <TavernExteriorShowcase onEnterTavern={handleEnter} />
          </>
        ) : (
          <>
            <ambientLight intensity={0.48} color="#ffe0bd" />
            <hemisphereLight args={['#ffd9a8', '#2c1910', 0.42]} />
            <directionalLight
              position={[-6.8, 7.2, 2.4]}
              intensity={1.35}
              color="#ffe6bd"
              castShadow={!isSoftwareGl}
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
              shadow-bias={-0.0004}
            />

            <CameraRig />
            <TavernHall />
            <TavernGlbPropsLayer />

            {/* The 3 Interactive Game Tables inside the Dressed Shell */}
            <TableOneStoryCards />
            <TableTwoFigurineMap />
            <TableThreeWizardWorld />

            {!hideLobbyHud && selectedMode === null && (
              <>
                <TableFloatingPin
                  mode="story-cards"
                  position={[TABLE_ONE_POS[0] + 0.35, 1.52, TABLE_ONE_POS[2]]}
                />
                <TableFloatingPin
                  mode="figurine-map"
                  position={[TABLE_TWO_POS[0], 1.56, TABLE_TWO_POS[2]]}
                />
                <TableFloatingPin
                  mode="living-world"
                  position={[TABLE_THREE_POS[0] - 0.30, 1.52, TABLE_THREE_POS[2]]}
                />
              </>
            )}
          </>
        )}
      </Canvas>
    </div>
  );
}
