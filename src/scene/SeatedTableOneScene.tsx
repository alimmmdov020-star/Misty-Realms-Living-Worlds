import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';
import { useTableSettingsStore, type StoryToneId } from '../store/useTableSettingsStore';
import { useTableMapBoardStore } from '../store/useTableMapBoardStore';
import { normalizedMapToTableLocal } from '../engine/tableMapBoardLogic';
import { AssetModelLoader } from './AssetModelLoader';
import { RollingDie3D } from './RollingDie3D';
import { FirstPersonHeldCards3D } from './FirstPersonHeldCards3D';
import { detectSoftwareWebGL } from './glPerf';
import { SoftwareGlFramePacer } from './SoftwareGlFramePacer';
import { TimberLobbyBuilding } from './TimberLobbyBuilding';
import { createSimpleMapTexture, createTacticalMapTexture } from './proceduralTextures';
import { DM_CHARACTER, PLAYER_ROSTER_CHARACTERS } from '../engine/characterRoster';

const MAP_PLANE_WIDTH = 1.34;
const MAP_PLANE_DEPTH = 0.84;

const TABLE_ONE_TONE_THEMES: Record<
  StoryToneId,
  {
    background: string;
    fog: string;
    skyLight: string;
    groundLight: string;
    sunLight: string;
    sunIntensity: number;
    lantern: string;
  }
> = {
  'classic-fantasy': {
    background: '#140d0a',
    fog: '#140d0a',
    skyLight: '#ffdcb8',
    groundLight: '#2a1c28',
    sunLight: '#ffe2ba',
    sunIntensity: 1.28,
    lantern: '#ffbe6b',
  },
  'dark-mystery': {
    background: '#100b18',
    fog: '#100b18',
    skyLight: '#c4b5fd',
    groundLight: '#21162c',
    sunLight: '#b8a2dc',
    sunIntensity: 0.78,
    lantern: '#a78bfa',
  },
  'tavern-comedy': {
    background: '#17120a',
    fog: '#17120a',
    skyLight: '#fff0bd',
    groundLight: '#34401e',
    sunLight: '#ffe6a3',
    sunIntensity: 1.55,
    lantern: '#facc64',
  },
  'epic-war': {
    background: '#1b0909',
    fog: '#1b0909',
    skyLight: '#ffc7a6',
    groundLight: '#381313',
    sunLight: '#ffb28e',
    sunIntensity: 1.05,
    lantern: '#fb704c',
  },
};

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
    const t = clock.getElapsedTime();
    const isDm = activeRoleView === 'dm';

    const presets = isDm
      ? {
          companions: { pos: [0, 1.72, -1.32], look: [0, 1.24, 1.02] },
          balanced: { pos: [0, 1.82, -1.26], look: [0, 1.02, 0.32] },
          'table-map': { pos: [0, 2.04, -0.92], look: [0, 0.91, 0.02] },
        }[seatTilt]
      : {
          companions: { pos: [0, 1.62, 1.48], look: [0, 1.32, -1.06] },
          balanced: { pos: [0, 1.74, 1.44], look: [0, 1.04, -0.28] },
          'table-map': { pos: [0, 2.02, 1.02], look: [0, 0.91, 0.02] },
        }[seatTilt];

    const dirSign = isDm ? -1 : 1;
    const headLookX = pointer.x * 0.34 * dirSign;
    const headLookY = pointer.y * 0.14;
    const breathY = Math.sin(t * 1.1) * 0.009;

    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      presets.pos[0] + pointer.x * 0.05 * dirSign,
      4.2,
      delta
    );
    camera.position.y = THREE.MathUtils.damp(camera.position.y, presets.pos[1] + breathY, 4.2, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, presets.pos[2], 4.2, delta);

    currentLook.current.x = THREE.MathUtils.damp(
      currentLook.current.x,
      presets.look[0] + headLookX,
      4.8,
      delta
    );
    currentLook.current.y = THREE.MathUtils.damp(
      currentLook.current.y,
      presets.look[1] + headLookY,
      4.8,
      delta
    );
    currentLook.current.z = THREE.MathUtils.damp(
      currentLook.current.z,
      presets.look[2],
      4.8,
      delta
    );

    camera.lookAt(currentLook.current);
  });

  return null;
}

/**
 * Framed 2D Image Map Sheet resting directly on the 3D oak tabletop.
 * - Displays the DM's uploaded image or chosen preset + live 3D pin markers.
 * - Smoothly slides aside (`isMapTuckedAside`) to open the wooden center for 3D dice throws.
 * - Clicking the map sheet opens the 2D Map & Annotation Board.
 */
function Tabletop2DImageSheet3D() {
  const activeMap = useGameEngineStore((s) => s.activeMap);
  const fogOfWarEnabled = useGameEngineStore((s) => s.fogOfWarEnabled);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const isMapTuckedAside = useTableMapBoardStore((s) => s.isMapTuckedAside);
  const pins = useTableMapBoardStore((s) => s.pins);
  const setBoardOpen = useTableMapBoardStore((s) => s.setBoardOpen);

  const groupRef = useRef<THREE.Group>(null);
  const [imageTex, setImageTex] = useState<THREE.Texture | null>(null);

  const proceduralTex = useMemo(() => {
    if (activeMap.kind === 'tactical') return createTacticalMapTexture();
    return createSimpleMapTexture();
  }, [activeMap.kind]);

  useEffect(() => {
    return () => {
      proceduralTex.dispose();
    };
  }, [proceduralTex]);

  useEffect(() => {
    if (!activeMap.imageUrl) {
      setImageTex(null);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      activeMap.imageUrl,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setImageTex(tex);
      },
      undefined,
      () => {
        if (!cancelled) setImageTex(null);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [activeMap.imageUrl]);

  useEffect(() => {
    return () => {
      imageTex?.dispose();
    };
  }, [imageTex]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const targetX = isMapTuckedAside ? -0.92 : 0.0;
    const targetZ = isMapTuckedAside ? -0.04 : 0.0;
    const targetRotY = isMapTuckedAside ? 0.16 : 0.0;
    const targetScale = isMapTuckedAside ? 0.56 : 1.0;

    g.position.x = THREE.MathUtils.damp(g.position.x, targetX, 7.5, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, targetZ, 7.5, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, targetRotY, 7.5, dt);
    const nextScale = THREE.MathUtils.damp(g.scale.x, targetScale, 7.5, dt);
    g.scale.setScalar(nextScale);
  });

  if (activeMap.kind === 'none') return null;

  const activeTex = imageTex ?? proceduralTex;

  return (
    <group
      ref={groupRef}
      position={[0, 0.916, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setBoardOpen(true);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Subtle Aged Parchment Backing / Frame */}
      <mesh position={[0, 0.002, 0]} receiveShadow>
        <boxGeometry args={[MAP_PLANE_WIDTH + 0.06, 0.006, MAP_PLANE_DEPTH + 0.06]} />
        <meshStandardMaterial color="#3a2819" roughness={0.82} metalness={0.12} />
      </mesh>

      {/* Main 2D Map Image Surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} receiveShadow>
        <planeGeometry args={[MAP_PLANE_WIDTH, MAP_PLANE_DEPTH]} />
        <meshStandardMaterial map={activeTex} roughness={0.78} metalness={0.02} />
      </mesh>

      {/* Optional Fog-of-War Veil */}
      {fogOfWarEnabled && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.009, 0]}>
          <planeGeometry args={[MAP_PLANE_WIDTH, MAP_PLANE_DEPTH]} />
          <meshStandardMaterial
            color="#0e1424"
            transparent
            opacity={activeRoleView === 'dm' ? 0.34 : 0.78}
            roughness={0.95}
          />
        </mesh>
      )}

      {/* Synced 3D Brass & Enamel Pin Pegs matching the 2D Map Board */}
      {pins.map((pin) => {
        const [lx, lz] = normalizedMapToTableLocal(pin.x, pin.y, MAP_PLANE_WIDTH, MAP_PLANE_DEPTH);
        return (
          <group key={pin.id} position={[lx, 0.008, lz]}>
            <mesh position={[0, 0.018, 0]} castShadow>
              <cylinderGeometry args={[0.006, 0.012, 0.036, 10]} />
              <meshStandardMaterial color="#d4a84b" roughness={0.35} metalness={0.75} />
            </mesh>
            <mesh position={[0, 0.042, 0]} castShadow>
              <sphereGeometry args={[0.018, 12, 12]} />
              <meshStandardMaterial
                color={pin.color}
                emissive={pin.color}
                emissiveIntensity={0.28}
                roughness={0.28}
                metalness={0.25}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/**
 * Seated rigged Meshy 3D character at Table One with clickable selection & toggleable nameplate.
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
  seatHeight,
  isSelected,
  hideLabel,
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
  seatHeight?: number;
  isSelected: boolean;
  hideLabel: boolean;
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
        seatHeight={seatHeight}
        castShadow
        receiveShadow
      />
      {!hideLabel && (
        <Html position={[0, targetHeightMeters + 0.14, 0]} center distanceFactor={6} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              padding: '2px 8px',
              borderRadius: 999,
              background: isSelected ? 'rgba(212, 168, 75, 0.94)' : 'rgba(18, 12, 8, 0.85)',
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
      )}
    </group>
  );
}

export function SeatedTableOneScene({ hideTableHud = false }: { hideTableHud?: boolean }) {
  const language = useLandingStore((s) => s.language);
  const tone = useTableSettingsStore((s) => s.table1.tone);
  const characters = useGameEngineStore((s) => s.characters);
  const activeCharacterId = useGameEngineStore((s) => s.activeCharacterId);
  const setActiveCharacterId = useGameEngineStore((s) => s.setActiveCharacterId);
  const active3DRoll = useGameEngineStore((s) => s.active3DRoll);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const theme = TABLE_ONE_TONE_THEMES[tone];

  // Seats 0 (Head / DM end), 1 (Left), 2 (Right) are the 3 visible companions at the single long table
  const acrossChar = characters.find((c) => c.seatIndex === 0);
  const leftChar = characters.find((c) => c.seatIndex === 1);
  const rightChar = characters.find((c) => c.seatIndex === 2);

  return (
    <Canvas
      frameloop={isSoftwareGl ? 'demand' : 'always'}
      shadows={!isSoftwareGl}
      dpr={isSoftwareGl ? 0.7 : [1, 1.75]}
      gl={{
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      camera={{ position: [0, 1.74, 1.88], fov: 48, near: 0.08, far: 120 }}
    >
      <SoftwareGlFramePacer enabled={isSoftwareGl} idleGapMs={240} />
      <color attach="background" args={[theme.background]} />
      <fog attach="fog" args={[theme.fog, 9.5, 24]} />

      <hemisphereLight args={[theme.skyLight, theme.groundLight, 0.85]} />
      <directionalLight position={[-2.5, 5.2, 3.2]} intensity={theme.sunIntensity} color={theme.sunLight} castShadow={!isSoftwareGl} />
      <pointLight position={[0, 2.45, -0.15]} color={theme.lantern} intensity={7.8} distance={11} decay={1.75} />
      <pointLight position={[0, 2.8, -4.8]} color={theme.lantern} intensity={7.5} distance={14} decay={1.8} />

      <SeatedFirstPersonCamera />

      {/* Grounded Cozy Tavern Hall Surrounding the Single Central Long Table (flush wall props, no lobby NPC clutter) */}
      <group position={[0, 0, -1.65]}>
        <TimberLobbyBuilding />
        <AssetModelLoader
          url="./models/tavern_bar_counter.glb"
          position={[0.0, 0, -3.38]}
          targetHeightMeters={1.14}
          castShadow
          receiveShadow
        />
        <AssetModelLoader
          url="./models/external/tavern_alchemist_shelf.glb"
          position={[0.0, 1.56, -4.96]}
          targetHeightMeters={0.88}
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

      {/* Grand Long Oak Table oriented wide (X: -1.4..+1.4, Z: -0.52..+0.52) */}
      <group position={[0, 0, 0]} rotation={[0, 0, 0]}>
        <AssetModelLoader
          url="./models/tavern_table_long.glb"
          targetHeightMeters={0.91}
          castShadow
          receiveShadow
        />
      </group>

      {/* DM Throne at North Head (z = -1.18, facing South +Z) */}
      <group position={[0, 0, -1.18]} rotation={[0, 0, 0]}>
        <AssetModelLoader url="./models/tavern_dm_throne.glb" targetHeightMeters={1.72} castShadow receiveShadow />
      </group>
      {activeRoleView === 'player' && acrossChar && (
        <SeatedMeshyCompanion
          glbUrl={DM_CHARACTER.targetGlbPath}
          name={acrossChar.name}
          roleLabel={acrossChar.roleTitle[language]}
          position={[0, 0.04, -1.00]}
          rotationY={0}
          targetHeightMeters={1.66}
          animation="Chair_Sit_Idle_M"
          seatedPose
          isSelected={activeCharacterId === acrossChar.id}
          hideLabel={hideTableHud}
          onSelect={() => setActiveCharacterId(acrossChar.id)}
        />
      )}

      {/* 3 Wooden Player Chairs lined up cleanly SIDE-BY-SIDE on the South side (z = +1.06, facing North -Z) */}
      <group position={[-0.92, 0, 1.06]} rotation={[0, Math.PI, 0]}>
        <AssetModelLoader url="./models/tavern_chair.glb" targetHeightMeters={1.02} castShadow receiveShadow />
      </group>
      <SeatedMeshyCompanion
        glbUrl={PLAYER_ROSTER_CHARACTERS[0].targetGlbPath}
        name={leftChar?.name ?? (language === 'az' ? 'Cücə Döyüşçü' : 'Dwarf Warrior')}
        roleLabel={leftChar?.roleTitle[language] ?? 'Tank'}
        position={[-0.92, 0.06, 0.94]}
        rotationY={Math.PI - 0.14}
        targetHeightMeters={1.42}
        animation="Idle"
        seatedPose
        seatHeight={0.46}
        isSelected={Boolean(leftChar && activeCharacterId === leftChar.id)}
        hideLabel={hideTableHud}
        onSelect={() => leftChar && setActiveCharacterId(leftChar.id)}
      />

      {/* Center Player Chair: Visible seated when you are DM; hidden when YOU sit here as Player */}
      <group position={[0.0, 0, 1.06]} rotation={[0, Math.PI, 0]}>
        <AssetModelLoader url="./models/tavern_chair.glb" targetHeightMeters={1.02} castShadow receiveShadow />
      </group>
      {activeRoleView === 'dm' && (
        <SeatedMeshyCompanion
          glbUrl={PLAYER_ROSTER_CHARACTERS[1].targetGlbPath}
          name={rightChar?.name ?? (language === 'az' ? 'Tavalı Səyyah' : 'Skillet Adventurer')}
          roleLabel={rightChar?.roleTitle[language] ?? (language === 'az' ? 'Səyyah' : 'Adventurer')}
          position={[0.0, 0.06, 0.94]}
          rotationY={Math.PI}
          targetHeightMeters={1.58}
          animation="Idle"
          seatedPose
          seatHeight={0.46}
          isSelected={Boolean(rightChar && activeCharacterId === rightChar.id)}
          hideLabel={hideTableHud}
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
        position={[0.92, 0.06, 0.94]}
        rotationY={Math.PI + 0.14}
        targetHeightMeters={1.40}
        animation="Idle"
        seatedPose
        seatHeight={0.46}
        isSelected={false}
        hideLabel={hideTableHud}
        onSelect={() => rightChar && setActiveCharacterId(rightChar.id)}
      />

      {/* Framed 2D Image Map Sheet on the Oak Table (slides aside cleanly for 3D dice rolls!) */}
      <Tabletop2DImageSheet3D />

      {/* First-Person 3D Held Enchanted Card Hand */}
      <FirstPersonHeldCards3D />

      {/* Brass Candlestick & Ale Tankard neatly at table flanks (clear of map & dice landing zone!) */}
      <group position={[1.14, 0.91, -0.22]}>
        <AssetModelLoader url="./models/tavern_candlestick.glb" targetHeightMeters={0.26} castShadow />
        <Sparkles
          position={[0, 0.27, 0]}
          scale={[0.12, 0.14, 0.12]}
          count={5}
          speed={0.55}
          size={1.4}
          color={theme.lantern}
          opacity={0.85}
        />
        <pointLight position={[0, 0.34, 0]} color="#ffaf45" intensity={3.4} distance={4.5} decay={2} />
      </group>
      <group position={[-1.12, 0.91, 0.24]} rotation={[0, 0.65, 0]}>
        <AssetModelLoader url="./models/ale_tankard.glb" targetHeightMeters={0.22} castShadow />
      </group>

      {/* Live Dual-Mode 3D Rolling Die landing on the center table (when map tucked) or beside the map */}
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
      <Sparkles count={40} scale={[8, 3.2, 8]} position={[0, 2.0, -1.2]} size={1.9} speed={0.2} opacity={0.4} color={theme.lantern} />
    </Canvas>
  );
}
