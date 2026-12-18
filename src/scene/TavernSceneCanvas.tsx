import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GameModeId, TavernTimeOfDay, useLandingStore } from '../store/useLandingStore';
import { useTavernLayoutStore } from '../store/useTavernLayoutStore';
import { translations } from '../i18n/translations';
import { TavernExteriorShowcase, TavernHall } from './TavernHall';
import { EditableTavernPropsLayer } from './EditableTavernPropsLayer';
import { CameraRig } from './CameraRig';
import { AssetModelLoader } from './AssetModelLoader';
import {
  TavernPhysicsBridge,
  TavernPhysicsHud,
  useTavernPhysicsEngine,
} from './TavernPhysicsBridge';
import type { CharacterAnimationController } from './animation/CharacterAnimationController';
import {
  BARKEEP_CHARACTER,
  PLAYER_ROSTER_CHARACTERS,
} from '../engine/characterRoster';
import type { HumanoidAnimationAdapter } from '../engine/tavernInteractionContract';
import { useTableSettingsStore } from '../store/useTableSettingsStore';
import { detectSoftwareWebGL } from './glPerf';
import { SoftwareGlFramePacer } from './SoftwareGlFramePacer';

function WarmPbrEnvironment({
  isExterior,
  timeOfDay,
}: {
  isExterior: boolean;
  timeOfDay: TavernTimeOfDay;
}) {
  const { gl, scene } = useThree();
  const targetIntensity = isExterior
    ? timeOfDay === 'day'
      ? 0.78
      : 0.34
    : timeOfDay === 'day'
      ? 0.56
      : 0.24;

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new RoomEnvironment();
    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = targetIntensity;
    return () => {
      scene.environment = null;
      rt.dispose();
      envScene.dispose();
      pmrem.dispose();
    };
    // Create PMREM once per renderer mount; intensity is smoothly damped in useFrame below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene]);

  useFrame((_, delta) => {
    scene.environmentIntensity = THREE.MathUtils.damp(
      scene.environmentIntensity,
      targetIntensity,
      4.0,
      Math.min(delta, 0.1)
    );
  });

  return null;
}

interface LightingPreset {
  bg: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientColor: string;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyPos: [number, number, number];
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
}

const LIGHTING_PRESETS: Record<'exterior' | 'interior', Record<TavernTimeOfDay, LightingPreset>> = {
  exterior: {
    day: {
      bg: '#7fb3e2',
      fogColor: '#a6cbe8',
      fogNear: 30,
      fogFar: 78,
      ambientColor: '#fff5e0',
      ambientIntensity: 0.38,
      hemiSky: '#cfe8ff',
      hemiGround: '#594835',
      hemiIntensity: 0.92,
      keyPos: [16, 22, 14],
      keyColor: '#fff0cc',
      keyIntensity: 2.75,
      rimColor: '#93c5fd',
      rimIntensity: 0.45,
    },
    night: {
      bg: '#0c1324',
      fogColor: '#121b30',
      fogNear: 22,
      fogFar: 60,
      ambientColor: '#3b4f78',
      ambientIntensity: 0.24,
      hemiSky: '#3b5998',
      hemiGround: '#15121d',
      hemiIntensity: 0.45,
      keyPos: [-14, 19, -10],
      keyColor: '#93bbfc',
      keyIntensity: 1.05,
      rimColor: '#60a5fa',
      rimIntensity: 0.55,
    },
  },
  interior: {
    day: {
      bg: '#1c1510',
      fogColor: '#251a12',
      fogNear: 18,
      fogFar: 40,
      ambientColor: '#ffecd1',
      ambientIntensity: 0.68,
      hemiSky: '#fff0d4',
      hemiGround: '#422918',
      hemiIntensity: 0.64,
      keyPos: [-7.2, 9.2, 4.2],
      keyColor: '#fff0c8',
      keyIntensity: 2.15,
      rimColor: '#fde68a',
      rimIntensity: 0.35,
    },
    night: {
      bg: '#0d090b',
      fogColor: '#110c11',
      fogNear: 13,
      fogFar: 30,
      ambientColor: '#2c3352',
      ambientIntensity: 0.22,
      hemiSky: '#4f6aa0',
      hemiGround: '#1a0e09',
      hemiIntensity: 0.28,
      keyPos: [-7.0, 8.4, 3.6],
      keyColor: '#7ea8eb',
      keyIntensity: 0.52,
      rimColor: '#5b82cc',
      rimIntensity: 0.28,
    },
  },
};

function TavernDynamicLighting({
  isExterior,
  timeOfDay,
  isSoftwareGl,
}: {
  isExterior: boolean;
  timeOfDay: TavernTimeOfDay;
  isSoftwareGl: boolean;
}) {
  const { scene } = useThree();
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);

  const tmpColor = useMemo(() => new THREE.Color(), []);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);

  const stageKey = isExterior ? 'exterior' : 'interior';
  const target = LIGHTING_PRESETS[stageKey][timeOfDay];
  const initialRef = useRef(target);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const lerpAlpha = 1 - Math.exp(-3.8 * dt);

    if (scene.background instanceof THREE.Color) {
      tmpColor.set(target.bg);
      scene.background.lerp(tmpColor, lerpAlpha);
    }

    if (scene.fog instanceof THREE.Fog) {
      tmpColor.set(target.fogColor);
      scene.fog.color.lerp(tmpColor, lerpAlpha);
      scene.fog.near = THREE.MathUtils.damp(scene.fog.near, target.fogNear, 3.8, dt);
      scene.fog.far = THREE.MathUtils.damp(scene.fog.far, target.fogFar, 3.8, dt);
    }

    if (ambientRef.current) {
      tmpColor.set(target.ambientColor);
      ambientRef.current.color.lerp(tmpColor, lerpAlpha);
      const swBoost = isSoftwareGl ? 0.16 : 0;
      ambientRef.current.intensity = THREE.MathUtils.damp(
        ambientRef.current.intensity,
        target.ambientIntensity + swBoost,
        3.8,
        dt
      );
    }

    if (hemiRef.current) {
      tmpColor.set(target.hemiSky);
      hemiRef.current.color.lerp(tmpColor, lerpAlpha);
      tmpColor.set(target.hemiGround);
      hemiRef.current.groundColor.lerp(tmpColor, lerpAlpha);
      hemiRef.current.intensity = THREE.MathUtils.damp(
        hemiRef.current.intensity,
        target.hemiIntensity,
        3.8,
        dt
      );
    }

    if (keyRef.current) {
      tmpColor.set(target.keyColor);
      keyRef.current.color.lerp(tmpColor, lerpAlpha);
      keyRef.current.intensity = THREE.MathUtils.damp(
        keyRef.current.intensity,
        target.keyIntensity,
        3.8,
        dt
      );
      tmpPos.set(target.keyPos[0], target.keyPos[1], target.keyPos[2]);
      keyRef.current.position.lerp(tmpPos, lerpAlpha);
    }

    if (rimRef.current) {
      tmpColor.set(target.rimColor);
      rimRef.current.color.lerp(tmpColor, lerpAlpha);
      rimRef.current.intensity = THREE.MathUtils.damp(
        rimRef.current.intensity,
        target.rimIntensity,
        3.8,
        dt
      );
    }
  });

  const initial = initialRef.current;

  return (
    <>
      <color attach="background" args={[initial.bg]} />
      <fog attach="fog" args={[initial.fogColor, initial.fogNear, initial.fogFar]} />
      <ambientLight ref={ambientRef} color={initial.ambientColor} intensity={initial.ambientIntensity} />
      <hemisphereLight
        ref={hemiRef}
        args={[initial.hemiSky, initial.hemiGround, initial.hemiIntensity]}
      />
      <directionalLight
        ref={keyRef}
        position={initial.keyPos}
        intensity={initial.keyIntensity}
        color={initial.keyColor}
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={isExterior ? -18 : -11}
        shadow-camera-right={isExterior ? 18 : 11}
        shadow-camera-top={isExterior ? 18 : 11}
        shadow-camera-bottom={isExterior ? -18 : -11}
        shadow-bias={-0.0004}
      />
      <directionalLight
        ref={rimRef}
        position={isExterior ? [-12, 9, -11] : [7, 5.5, -5]}
        intensity={initial.rimIntensity}
        color={initial.rimColor}
      />
    </>
  );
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
  const language = useLandingStore((s) => s.language);
  const lobbyStage = useLandingStore((s) => s.lobbyStage);
  const setLobbyStage = useLandingStore((s) => s.setLobbyStage);
  const tavernTimeOfDay = useLandingStore((s) => s.tavernTimeOfDay);
  const hideLobbyHud = useLandingStore((s) => s.hideLobbyHud);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const showPlayPicker = useLandingStore((s) => s.showPlayPicker);
  const walkMode = useLandingStore((s) => s.walkMode);

  const editMode = useTavernLayoutStore((s) => s.editMode);
  const selectItem = useTavernLayoutStore((s) => s.selectItem);
  const items = useTavernLayoutStore((s) => s.items);

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const isExterior = lobbyStage === 'exterior';
  const physicsEngine = useTavernPhysicsEngine({ enabled: walkMode && !isExterior });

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
        frameloop={isSoftwareGl && !walkMode ? 'demand' : 'always'}
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 0.7 : [1, 1.75]}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isExterior ? 1.15 : 1.12,
        }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
        camera={{ position: [-0.15, 4.35, 8.65], fov: 58, near: 0.1, far: 95 }}
        onPointerMissed={() => {
          if (editMode) {
            selectItem(null);
          }
        }}
      >
        <SoftwareGlFramePacer enabled={isSoftwareGl && !walkMode} idleGapMs={240} />
        <TavernDynamicLighting
          isExterior={isExterior}
          timeOfDay={tavernTimeOfDay}
          isSoftwareGl={isSoftwareGl}
        />

        <WarmPbrEnvironment isExterior={isExterior} timeOfDay={tavernTimeOfDay} />

        {isExterior ? (
          <>
            <CameraRig />
            <TavernExteriorShowcase onEnterTavern={handleEnter} />
          </>
        ) : (
          <>
            {walkMode ? <TavernPhysicsSession engine={physicsEngine} /> : <CameraRig />}
            <TavernHall />
            <EditableTavernPropsLayer readOnly={walkMode} physicsMode={walkMode} />

            {/* Spotlight ALL 3 interactive tables in the tavern hall when Play Picker is open! */}
            {!walkMode && !hideLobbyHud && !editMode && selectedMode === null && showPlayPicker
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
              : !walkMode &&
                !hideLobbyHud &&
                !editMode &&
                selectedMode === null &&
                hoveredMode &&
                hoveredTableItem && (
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
      {walkMode && !isExterior && (
        <TavernPhysicsHud
          engine={physicsEngine}
          language={language}
          helpContent={
            <span className="mt-4 block text-xs text-stone-400">
              {language === 'az'
                ? 'WASD hərəkət · Shift qaç · E qarşılıqlı · F götür/qoy · Space tullan'
                : 'WASD move · Shift run · E interact · F grab/drop · Space jump'}
            </span>
          }
        />
      )}
    </div>
  );
}

function TavernPhysicsSession({ engine }: { engine: ReturnType<typeof useTavernPhysicsEngine> }) {
  const avatarId = useTableSettingsStore((state) => state.table1.playerAvatarId);
  const [playerController, setPlayerController] = useState<CharacterAnimationController | null>(null);
  const [barkeepController, setBarkeepController] = useState<CharacterAnimationController | null>(null);
  const player = PLAYER_ROSTER_CHARACTERS.find((character) => character.id === avatarId) ?? PLAYER_ROSTER_CHARACTERS[1];
  const playerAnimator = useMemo(() => toPhysicsAnimator(playerController), [playerController]);
  const barkeeperAnimator = useMemo(() => toPhysicsAnimator(barkeepController), [barkeepController]);

  if (!engine) return null;

  return (
    <>
      <AssetModelLoader
        url={player.targetGlbPath}
        targetHeightMeters={player.targetHeightMeters}
        onControllerReady={setPlayerController}
      />
      <AssetModelLoader
        url={BARKEEP_CHARACTER.targetGlbPath}
        targetHeightMeters={BARKEEP_CHARACTER.targetHeightMeters}
        onControllerReady={setBarkeepController}
      />
      <TavernPhysicsBridge
        engine={engine}
        animator={playerAnimator}
        barkeepAnimator={barkeeperAnimator}
        showFallbackAvatar={!playerAnimator}
      />
    </>
  );
}

function toPhysicsAnimator(controller: CharacterAnimationController | null): HumanoidAnimationAdapter | null {
  if (!controller) return null;
  return {
    setState: (state, options) => {
      const animationState =
        state === 'sleep'
          ? 'sit'
          : state === 'hold_prop' || state === 'drink'
            ? 'interact'
            : state === 'throw'
              ? 'attack'
              : state;
      controller.setState(animationState);
      controller.mixer.timeScale = options.timeScale;
    },
    setRootPose: (position, yaw, visible) => {
      controller.root.position.set(position.x, position.y, position.z);
      controller.root.rotation.y = yaw;
      controller.root.visible = visible;
    },
  };
}
