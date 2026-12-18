import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';
import { isWorldLayerVisible, useTabletopMapStore } from '../store/useTabletopMapStore';
import { useMultiplayerRoomStore } from '../store/useMultiplayerRoomStore';
import { AssetModelLoader } from './AssetModelLoader';
import { RollingDie3D } from './RollingDie3D';
import { FirstPersonHeldCards3D } from './FirstPersonHeldCards3D';
import { detectSoftwareWebGL } from './glPerf';
import { TimberLobbyBuilding } from './TimberLobbyBuilding';
import { TavernInteriorNpcs } from './TavernHall';
import { TabletopLivingMap3D } from './tabletop/TabletopLivingMap3D';
import { ScryWorld3D } from './tabletop/ScryWorld3D';
import { CameraDirector } from './tabletop/CameraDirector';
import { DEMO_HEROES, initializeDemoSession } from './tabletop/demoSession';
import { MAP_DEPTH, MAP_ORIGIN, MAP_WIDTH } from './tabletop/tabletopConstants';
import { DM_CHARACTER, PLAYER_ROSTER_CHARACTERS } from '../engine/characterRoster';

/**
 * Role-Aware First-Person Seated Camera at Table 01:
 * - As DM (`activeRoleView === 'dm'`): sits IN the North DM Throne looking South (+Z) at all 3 seated players!
 * - As Player (`activeRoleView === 'player'`): sits IN the South Player chair looking North (-Z) at DM across the table!
 */
function SeatedFirstPersonCamera() {
  const seatTilt = useGameEngineStore((s) => s.seatTilt);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const { camera, pointer } = useThree();
  const currentLook = useRef(new THREE.Vector3(0, 1.12, 0));

  useFrame(({ clock }, delta) => {
    const mapState = useTabletopMapStore.getState();
    if (mapState.mapViewMode === 'scrying' || mapState.transitionPhase !== 'idle') {
      return;
    }
    const t = clock.getElapsedTime();
    const isDm = activeRoleView === 'dm';

    const presets = isDm
      ? {
          companions: { pos: [0, 1.72, -1.32], look: [0, 1.24, 1.02] },
          balanced: { pos: [0, 1.82, -1.26], look: [0, 1.02, 0.32] },
          'table-map': { pos: [0, 2.02, -0.96], look: [0, 0.92, -0.02] },
        }[seatTilt]
      : {
          companions: { pos: [0, 1.62, 1.48], look: [0, 1.32, -1.06] },
          balanced: { pos: [0, 1.74, 1.44], look: [0, 1.04, -0.28] },
          'table-map': { pos: [0, 1.98, 1.05], look: [0, 0.92, -0.02] },
        }[seatTilt];

    const dirSign = isDm ? -1 : 1;
    const headLookX = pointer.x * 0.36 * dirSign;
    const headLookY = pointer.y * 0.16;
    const breathY = Math.sin(t * 1.1) * 0.01;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, presets.pos[0] + pointer.x * 0.06 * dirSign, 4.2, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, presets.pos[1] + breathY, 4.2, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, presets.pos[2], 4.2, delta);

    currentLook.current.x = THREE.MathUtils.damp(currentLook.current.x, presets.look[0] + headLookX, 4.8, delta);
    currentLook.current.y = THREE.MathUtils.damp(currentLook.current.y, presets.look[1] + headLookY, 4.8, delta);
    currentLook.current.z = THREE.MathUtils.damp(currentLook.current.z, presets.look[2], 4.8, delta);

    camera.lookAt(currentLook.current);
  });

  return null;
}

/**
 * Seated rigged Meshy 3D character at Table One with clickable selection & nameplate.
 */
function SeatedMeshyCompanion({
  glbUrl,
  name,
  roleLabel,
  position,
  rotationY,
  targetHeightMeters,
  animation,
  seatedPose = false,
  talkingPulse = 0,
  isSelected,
  onSelect,
}: {
  glbUrl: string;
  name: string;
  roleLabel: string;
  position: [number, number, number];
  rotationY: number;
  targetHeightMeters: number;
  animation: string;
  seatedPose?: boolean;
  talkingPulse?: number;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <AssetModelLoader
        url={glbUrl}
        targetHeightMeters={targetHeightMeters}
        playAnimation={animation}
        seatedPose={seatedPose}
        talkingPulse={talkingPulse}
        castShadow
        receiveShadow
      />
      <Html position={[0, targetHeightMeters + 0.16, 0]} center distanceFactor={6} style={{ pointerEvents: 'none' }}>
        <div
          style={{
            padding: '2px 8px',
            borderRadius: 999,
            background: isSelected ? 'rgba(212, 168, 75, 0.92)' : 'rgba(18, 12, 8, 0.78)',
            border: isSelected ? '1px solid #fff3c4' : '1px solid rgba(212, 168, 75, 0.35)',
            color: isSelected ? '#170f06' : '#f3e7d3',
            fontSize: 10,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            textAlign: 'center',
            boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
          }}
        >
          {name} <span style={{ opacity: 0.75, fontWeight: 500 }}>· {roleLabel}</span>
        </div>
      </Html>
    </group>
  );
}

export function SeatedTableOneScene() {
  const language = useLandingStore((s) => s.language);
  const characters = useGameEngineStore((s) => s.characters);
  const activeCharacterId = useGameEngineStore((s) => s.activeCharacterId);
  const setActiveCharacterId = useGameEngineStore((s) => s.setActiveCharacterId);
  const active3DRoll = useGameEngineStore((s) => s.active3DRoll);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const activeMap = useGameEngineStore((s) => s.activeMap);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const enterScryMode = useTabletopMapStore((s) => s.enterScryMode);
  const playerStates = useTabletopMapStore((s) => s.playerStates);
  const worldVisible = useTabletopMapStore(isWorldLayerVisible);
  const localPosture = useMultiplayerRoomStore((s) => s.localPosture);
  const localGesture = useMultiplayerRoomStore((s) => s.localGesture);
  const voiceLevel = useMultiplayerRoomStore((s) => s.voiceLevel);
  const dmAnim =
    localGesture === 'throw'
      ? 'Over_Shoulder_Throw'
      : localGesture === 'talk'
        ? 'Talk_with_Hands_Open'
        : localPosture === 'seated'
          ? 'Chair_Sit_Idle_M'
          : 'Idle';

  useEffect(() => {
    if (!useTabletopMapStore.getState().activeBlueprint) {
      initializeDemoSession();
    }
  }, []);

  useEffect(() => {
    useTabletopMapStore.getState().setLocale(language);
  }, [language]);

  const currentMapPlayerId = playerStates[activeCharacterId]
    ? activeCharacterId
    : Object.keys(playerStates)[0] ?? DEMO_HEROES[0].id;

  // Seats 0 (Head / DM end), 1 (Left), 2 (Right) are the 3 visible companions at the single long table
  const acrossChar = characters.find((c) => c.seatIndex === 0);
  const leftChar = characters.find((c) => c.seatIndex === 1);
  const rightChar = characters.find((c) => c.seatIndex === 2);

  return (
    <Canvas
      shadows={!isSoftwareGl}
      dpr={isSoftwareGl ? 1 : [1, 1.75]}
      gl={{
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      camera={{ position: [0, 1.74, 1.88], fov: 48, near: 0.08, far: 3000 }}
    >
      {!worldVisible && (
        <>
          <color attach="background" args={['#140d0a']} />
          <fog attach="fog" args={['#140d0a', 8.5, 22]} />
        </>
      )}

      <hemisphereLight args={['#ffdcb8', '#2a1c28', 0.78]} />
      <directionalLight position={[-2.5, 5.2, 3.2]} intensity={1.15} color="#ffe2ba" castShadow={!isSoftwareGl} />
      <pointLight position={[0, 2.55, -0.3]} color="#ffaa4c" intensity={6.5} distance={12} decay={1.8} />
      <pointLight position={[0, 2.8, -4.8]} color="#ffb766" intensity={7.5} distance={14} decay={1.8} />

      <SeatedFirstPersonCamera />
      <CameraDirector />
      <ScryWorld3D />

      {/* Real Cozy Tavern Hall Surrounding the Single Central Long Table (barkeep only behind bar, zero duplicate heroes!) */}
      <group position={[0, 0, -1.65]}>
        <TimberLobbyBuilding />
        <TavernInteriorNpcs barkeepOnly />
        {/* L-Bar Counter & Fireplace in the background hall */}
        <AssetModelLoader
          url="./models/tavern_bar_counter.glb"
          position={[0.0, 0, -3.72]}
          targetHeightMeters={1.14}
          castShadow
          receiveShadow
        />
        <AssetModelLoader
          url="./models/external/tavern_alchemist_shelf.glb"
          position={[0.0, 1.45, -4.90]}
          targetHeightMeters={0.86}
        />
        <AssetModelLoader
          url="./models/tavern_fireplace.glb"
          position={[-6.82, 0, 2.05]}
          rotation={[0, Math.PI / 2, 0]}
          targetHeightMeters={3.05}
          castShadow
          receiveShadow
        />
      </group>

      {/* Grand Long Oak Table oriented wide (X: -1.4..+1.4, Z: -0.52..+0.52) with zero overlap */}
      <group position={[0, 0, 0]} rotation={[0, 0, 0]}>
        <AssetModelLoader
          url="./models/tavern_table_long.glb"
          targetHeightMeters={0.91}
          castShadow
          receiveShadow
        />
      </group>

      {/* DM Throne at North Head (z = -1.16, facing South +Z):
          - Hidden when YOU are sitting in the DM Throne (`activeRoleView === 'dm'`)
          - Visible seated across from you when you are a Player (`activeRoleView === 'player'`)! */}
      <group position={[0, 0, -1.18]} rotation={[0, 0, 0]}>
        <AssetModelLoader url="./models/tavern_dm_throne.glb" targetHeightMeters={1.72} castShadow receiveShadow />
      </group>
      {activeRoleView === 'player' && acrossChar && (
        <SeatedMeshyCompanion
          glbUrl={DM_CHARACTER.targetGlbPath}
          name={acrossChar.name}
          roleLabel={acrossChar.roleTitle[language]}
          position={[0, 0, -1.04]}
          rotationY={0}
          targetHeightMeters={1.68}
          animation={dmAnim}
          talkingPulse={0}
          isSelected={activeCharacterId === acrossChar.id}
          onSelect={() => setActiveCharacterId(acrossChar.id)}
        />
      )}

      {/* 3 Wooden Player Chairs lined up cleanly SIDE-BY-SIDE on the South side (z = +1.04, facing North -Z at DM!) */}
      <group position={[-0.92, 0, 1.06]} rotation={[0, Math.PI, 0]}>
        <AssetModelLoader url="./models/tavern_chair.glb" targetHeightMeters={1.02} castShadow receiveShadow />
      </group>
      <SeatedMeshyCompanion
        glbUrl={PLAYER_ROSTER_CHARACTERS[0].targetGlbPath}
        name={leftChar?.name ?? (language === 'az' ? 'Cücə Döyüşçü' : 'Dwarf Warrior')}
        roleLabel={leftChar?.roleTitle[language] ?? (language === 'az' ? 'Tank' : 'Tank')}
        position={[-0.92, 0, 1.02]}
        rotationY={Math.PI - 0.14}
        targetHeightMeters={1.45}
        animation="Idle"
        seatedPose={localPosture === 'seated'}
        talkingPulse={activeRoleView === 'player' ? voiceLevel : 0}
        isSelected={Boolean(leftChar && activeCharacterId === leftChar.id)}
        onSelect={() => leftChar && setActiveCharacterId(leftChar.id)}
      />

      {/* Center Player Chair: Visible seated when you are DM; hidden when YOU sit here as Player! */}
      <group position={[0.0, 0, 1.06]} rotation={[0, Math.PI, 0]}>
        <AssetModelLoader url="./models/tavern_chair.glb" targetHeightMeters={1.02} castShadow receiveShadow />
      </group>
      {activeRoleView === 'dm' && (
        <SeatedMeshyCompanion
          glbUrl={PLAYER_ROSTER_CHARACTERS[1].targetGlbPath}
          name={rightChar?.name ?? (language === 'az' ? 'Tavalı Səyyah' : 'Skillet Adventurer')}
          roleLabel={rightChar?.roleTitle[language] ?? (language === 'az' ? 'Səyyah' : 'Adventurer')}
          position={[0.0, 0, 1.02]}
          rotationY={Math.PI}
          targetHeightMeters={1.64}
          animation="Idle"
          seatedPose={localPosture === 'seated'}
          talkingPulse={0}
          isSelected={Boolean(rightChar && activeCharacterId === rightChar.id)}
          onSelect={() => rightChar && setActiveCharacterId(rightChar.id)}
        />
      )}

      <group position={[0.92, 0, 1.06]} rotation={[0, Math.PI, 0]}>
        <AssetModelLoader url="./models/tavern_chair.glb" targetHeightMeters={1.02} castShadow receiveShadow />
      </group>
      <SeatedMeshyCompanion
        glbUrl={PLAYER_ROSTER_CHARACTERS[2].targetGlbPath}
        name={language === 'az' ? 'Şən Elf Oxçu' : 'Jolly Elf Archer'}
        roleLabel={language === 'az' ? 'Oxçu' : 'Archer'}
        position={[0.92, 0, 1.02]}
        rotationY={Math.PI + 0.14}
        targetHeightMeters={1.42}
        animation="Idle"
        seatedPose={localPosture === 'seated'}
        talkingPulse={0}
        isSelected={false}
        onSelect={() => rightChar && setActiveCharacterId(rightChar.id)}
      />

      {/* Enchanted Living 3D Tabletop Map synced with DM's Mode 3 World Builder */}
      {activeMap.kind !== 'none' && (
        <TabletopLivingMap3D
          position={[MAP_ORIGIN[0], MAP_ORIGIN[1], MAP_ORIGIN[2]]}
          width={MAP_WIDTH}
          depth={MAP_DEPTH}
          isDmView={activeRoleView === 'dm'}
          currentPlayerId={currentMapPlayerId}
          onEnterScry={(pid) => enterScryMode(pid)}
        />
      )}

      {/* First-Person 3D Held Enchanted Card Hand */}
      <FirstPersonHeldCards3D />

      {/* Brass Candlestick & Ale Tankard neatly at table flanks (clear of map & dice landing zone!) */}
      <group position={[1.08, 0.91, -0.18]}>
        <AssetModelLoader url="./models/tavern_candlestick.glb" targetHeightMeters={0.26} castShadow />
        <Sparkles
          position={[0, 0.27, 0]}
          scale={[0.12, 0.14, 0.12]}
          count={5}
          speed={0.55}
          size={1.4}
          color="#ffca6a"
          opacity={0.85}
        />
        <pointLight position={[0, 0.34, 0]} color="#ffaf45" intensity={3.4} distance={4.5} decay={2} />
      </group>
      <group position={[-1.06, 0.91, 0.22]} rotation={[0, 0.65, 0]}>
        <AssetModelLoader url="./models/ale_tankard.glb" targetHeightMeters={0.22} castShadow />
      </group>

      {/* Live Dual-Mode 3D Rolling Die landing right in front of you! */}
      {active3DRoll && (
        <RollingDie3D
          nonce={active3DRoll.nonce}
          die={active3DRoll.die}
          resultNumber={active3DRoll.resultNumber}
          isSecret={active3DRoll.isSecret}
          isCrit={active3DRoll.isCrit}
          isFail={active3DRoll.isFail}
          viewerRole={activeRoleView}
        />
      )}

      {/* Warm floating tavern embers */}
      <Sparkles count={45} scale={[8, 3.2, 8]} position={[0, 2.0, -1.2]} size={2.0} speed={0.22} opacity={0.42} color="#ffd085" />
    </Canvas>
  );
}
