import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';
import {
  createSimpleMapTexture,
  createTacticalMapTexture,
} from './proceduralTextures';
import { AssetModelLoader } from './AssetModelLoader';
import { ModularPawn3D } from './ModularPawn3D';
import { RollingDie3D } from './RollingDie3D';
import { FirstPersonHeldCards3D } from './FirstPersonHeldCards3D';
import { detectSoftwareWebGL } from './glPerf';
import { TimberLobbyBuilding } from './TimberLobbyBuilding';
import { TavernInteriorNpcs } from './TavernHall';

/**
 * Buckshot Roulette / Liar's Bar First-Person Seated Camera at Table 01!
 * Smoothly tilts between looking up at companions, balanced seat view, and looking down at the map & dice.
 */
function SeatedFirstPersonCamera() {
  const seatTilt = useGameEngineStore((s) => s.seatTilt);
  const { camera, pointer } = useThree();
  const currentLook = useRef(new THREE.Vector3(0, 1.15, -0.3));

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const presets = {
      companions: { pos: [0, 1.66, 1.98], look: [0, 1.36, -1.15] },
      balanced: { pos: [0, 1.74, 1.88], look: [0, 1.06, -0.35] },
      'table-map': { pos: [0, 1.98, 1.32], look: [0, 0.91, 0.04] },
    }[seatTilt];

    const headLookX = pointer.x * 0.42;
    const headLookY = pointer.y * 0.18;
    const breathY = Math.sin(t * 1.1) * 0.012;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, presets.pos[0] + pointer.x * 0.08, 4.5, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, presets.pos[1] + breathY, 4.5, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, presets.pos[2], 4.5, delta);

    currentLook.current.x = THREE.MathUtils.damp(currentLook.current.x, presets.look[0] + headLookX, 5, delta);
    currentLook.current.y = THREE.MathUtils.damp(currentLook.current.y, presets.look[1] + headLookY, 5, delta);
    currentLook.current.z = THREE.MathUtils.damp(currentLook.current.z, presets.look[2], 5, delta);

    camera.lookAt(currentLook.current);
  });

  return null;
}

/**
 * Live Map placed directly onto Table 01 with smooth unroll animation & optional Fog of War!
 */
function LiveTableOneMap() {
  const activeMap = useGameEngineStore((s) => s.activeMap);
  const fogOfWarEnabled = useGameEngineStore((s) => s.fogOfWarEnabled);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);

  const parchmentTex = useMemo(() => createSimpleMapTexture(), []);
  const tacticalTex = useMemo(() => createTacticalMapTexture(), []);
  const [customImageTex, setCustomImageTex] = useState<THREE.Texture | null>(null);
  const mapGroupRef = useRef<THREE.Group>(null);
  const unrollProgress = useRef(0.05);

  useEffect(() => {
    unrollProgress.current = 0.08;
    if ((activeMap.kind === 'night-road' || activeMap.kind === 'custom-image') && activeMap.imageUrl) {
      const loader = new THREE.TextureLoader();
      loader.load(activeMap.imageUrl, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        setCustomImageTex(tex);
      });
    } else {
      setCustomImageTex(null);
    }
  }, [activeMap.id, activeMap.kind, activeMap.imageUrl]);

  useFrame((_, delta) => {
    if (!mapGroupRef.current) return;
    const target = activeMap.kind === 'none' ? 0.001 : 1;
    unrollProgress.current = THREE.MathUtils.damp(unrollProgress.current, target, 5.5, delta);
    mapGroupRef.current.scale.set(unrollProgress.current, 1, 1);
    mapGroupRef.current.visible = unrollProgress.current > 0.02;
  });

  const mapTexture =
    activeMap.kind === 'tactical'
      ? tacticalTex
      : (activeMap.kind === 'night-road' || activeMap.kind === 'custom-image') && customImageTex
      ? customImageTex
      : parchmentTex;

  return (
    <group ref={mapGroupRef} position={[0, 0.916, -0.02]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.08, 1.32]} />
        <meshStandardMaterial map={mapTexture} roughness={0.82} />
      </mesh>

      {fogOfWarEnabled && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -0.28]}>
          <planeGeometry args={[1.04, 0.56]} />
          <meshBasicMaterial
            color="#0b101d"
            transparent
            opacity={activeRoleView === 'player' ? 0.92 : 0.48}
          />
        </mesh>
      )}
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
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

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
      camera={{ position: [0, 1.74, 1.88], fov: 48, near: 0.08, far: 36 }}
    >
      <color attach="background" args={['#140d0a']} />
      <fog attach="fog" args={['#140d0a', 8.5, 22]} />

      <hemisphereLight args={['#ffdcb8', '#2a1c28', 0.78]} />
      <directionalLight position={[-2.5, 5.2, 3.2]} intensity={1.15} color="#ffe2ba" castShadow={!isSoftwareGl} />
      <pointLight position={[0, 2.55, -0.3]} color="#ffaa4c" intensity={6.5} distance={12} decay={1.8} />
      <pointLight position={[0, 2.8, -4.8]} color="#ffb766" intensity={7.5} distance={14} decay={1.8} />

      <SeatedFirstPersonCamera />

      {/* Real Cozy Tavern Hall Surrounding the Single Central Long Table (offset so bar & NPCs frame the background!) */}
      <group position={[0, 0, -1.65]}>
        <TimberLobbyBuilding />
        <TavernInteriorNpcs />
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

      {/* ONLY ONE Grand Long Oak Table centered in the middle of the Tavern! */}
      <group position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <AssetModelLoader
          url="./models/tavern_table_long.glb"
          targetHeightMeters={0.91}
          castShadow
          receiveShadow
        />
      </group>

      {/* Grand DM Throne positioned strictly at the HEAD of the Long Table! */}
      {acrossChar && (
        <>
          <group position={[0, 0, -1.86]} rotation={[0, 0, 0]}>
            <AssetModelLoader url="./models/tavern_dm_throne.glb" targetHeightMeters={1.72} castShadow receiveShadow />
          </group>
          <ModularPawn3D
            name={acrossChar.name}
            roleLabel={acrossChar.roleTitle[language]}
            appearance={acrossChar.appearance}
            position={[0, 0, -1.72]}
            rotationY={0}
            talkPhase={0}
            isSelected={activeCharacterId === acrossChar.id}
            onSelect={() => setActiveCharacterId(acrossChar.id)}
          />
        </>
      )}

      {/* Left & Right Companions along the Long Table flanks */}
      {leftChar && (
        <>
          <group position={[-1.18, 0, -0.28]} rotation={[0, Math.PI / 2 - 0.14, 0]}>
            <AssetModelLoader url="./models/tavern_chair.glb" targetHeightMeters={1.02} castShadow receiveShadow />
          </group>
          <ModularPawn3D
            name={leftChar.name}
            roleLabel={leftChar.roleTitle[language]}
            appearance={leftChar.appearance}
            position={[-1.14, 0, -0.28]}
            rotationY={Math.PI / 2 - 0.14}
            talkPhase={2.2}
            isSelected={activeCharacterId === leftChar.id}
            onSelect={() => setActiveCharacterId(leftChar.id)}
          />
        </>
      )}

      {rightChar && (
        <>
          <group position={[1.18, 0, -0.28]} rotation={[0, -Math.PI / 2 + 0.14, 0]}>
            <AssetModelLoader url="./models/tavern_chair.glb" targetHeightMeters={1.02} castShadow receiveShadow />
          </group>
          <ModularPawn3D
            name={rightChar.name}
            roleLabel={rightChar.roleTitle[language]}
            appearance={rightChar.appearance}
            position={[1.14, 0, -0.28]}
            rotationY={-Math.PI / 2 + 0.14}
            talkPhase={4.1}
            isSelected={activeCharacterId === rightChar.id}
            onSelect={() => setActiveCharacterId(rightChar.id)}
          />
        </>
      )}

      {/* Live Map Placed Onto the Long Table */}
      <LiveTableOneMap />

      {/* First-Person 3D Held Enchanted Card Hand */}
      <FirstPersonHeldCards3D />

      {/* Brass Candlestick & Ale Tankard flush on the Long Table surface */}
      <group position={[0.48, 0.91, 0.56]}>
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
      <group position={[-0.48, 0.91, 0.62]} rotation={[0, 0.65, 0]}>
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
