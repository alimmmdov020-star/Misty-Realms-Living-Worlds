import { useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GameModeId, useLandingStore } from '../store/useLandingStore';
import { useTavernLayoutStore } from '../store/useTavernLayoutStore';
import { translations } from '../i18n/translations';
import { TavernExteriorShowcase, TavernHall } from './TavernHall';
import { EditableTavernPropsLayer } from './EditableTavernPropsLayer';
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
  const selectMode = useLandingStore((s) => s.selectMode);

  const info = translations[language].modes[mode];
  const isSelected = selectedMode === mode;
  const isHovered = hoveredMode === mode;

  return (
    <Html position={position} center zIndexRange={[10, 0]}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          selectMode(mode);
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
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const showPlayPicker = useLandingStore((s) => s.showPlayPicker);

  const editMode = useTavernLayoutStore((s) => s.editMode);
  const selectItem = useTavernLayoutStore((s) => s.selectItem);
  const items = useTavernLayoutStore((s) => s.items);

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const isExterior = lobbyStage === 'exterior';

  // Ensure R3F ResizeObserver measures cleanly after switching back from another full-screen WebGL view (e.g. 3D Vitrin)
  useEffect(() => {
    const id = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 60);
    return () => window.clearTimeout(id);
  }, []);

  const tableItems = useMemo(
    () => items.filter((it): it is typeof it & { tableMode: GameModeId } => Boolean(it.tableMode)),
    [items]
  );

  const hoveredTableItem = useMemo(
    () => (hoveredMode ? tableItems.find((it) => it.tableMode === hoveredMode) ?? null : null),
    [hoveredMode, tableItems]
  );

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
          toneMappingExposure: isExterior ? 1.14 : 1.1,
        }}
        camera={{ position: [0.15, 2.96, 8.95], fov: 58, near: 0.1, far: 95 }}
        onPointerMissed={() => {
          if (editMode) {
            selectItem(null);
          }
        }}
      >
        <color attach="background" args={[isExterior ? '#141923' : '#130c08']} />
        <fog
          attach="fog"
          args={isExterior ? ['#18202c', 28, 68] : ['#180f0a', 15, 34]}
        />

        {!isSoftwareGl && <WarmPbrEnvironment intensity={isExterior ? 0.65 : 0.44} />}
        {isSoftwareGl && <ambientLight intensity={0.45} color="#ffdfb8" />}

        {isExterior ? (
          <>
            <hemisphereLight args={['#bcd4ff', '#3a2b1f', 0.75]} />
            <directionalLight
              position={[14, 19, 15]}
              intensity={2.35}
              color="#ffe4b8"
              castShadow={!isSoftwareGl}
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
              shadow-camera-left={-18}
              shadow-camera-right={18}
              shadow-camera-top={18}
              shadow-camera-bottom={-18}
            />
            <directionalLight position={[-12, 9, -11]} intensity={0.65} color="#7dd3fc" />
            <CameraRig />
            <TavernExteriorShowcase onEnterTavern={handleEnter} />
          </>
        ) : (
          <>
            <ambientLight intensity={0.52} color="#ffe2c2" />
            <hemisphereLight args={['#ffd9a8', '#2c1910', 0.46]} />
            <directionalLight
              position={[-6.8, 8.2, 3.6]}
              intensity={1.35}
              color="#ffe6bd"
              castShadow={!isSoftwareGl}
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
              shadow-bias={-0.0004}
            />

            <CameraRig />
            <TavernHall />
            <EditableTavernPropsLayer />

            {/* Spotlight ALL 3 interactive tables in the tavern hall when Play Picker is open! */}
            {!hideLobbyHud && !editMode && selectedMode === null && showPlayPicker
              ? tableItems.map((tableItem) => (
                  <TableFloatingPin
                    key={tableItem.id}
                    mode={tableItem.tableMode}
                    position={[
                      tableItem.position[0],
                      tableItem.position[1] + 1.38,
                      tableItem.position[2],
                    ]}
                  />
                ))
              : !hideLobbyHud && !editMode && selectedMode === null && hoveredMode && hoveredTableItem && (
                  <TableFloatingPin
                    mode={hoveredMode}
                    position={[
                      hoveredTableItem.position[0],
                      hoveredTableItem.position[1] + 1.32,
                      hoveredTableItem.position[2],
                    ]}
                  />
                )}
          </>
        )}
      </Canvas>
    </div>
  );
}
