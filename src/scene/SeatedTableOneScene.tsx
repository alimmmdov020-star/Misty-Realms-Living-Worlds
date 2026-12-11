import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';
import {
  createCardTexture,
  createSimpleMapTexture,
  createStoneWallTexture,
  createTacticalMapTexture,
  createWoodPlankTexture,
} from './proceduralTextures';
import { TavernChair } from './TableOneStoryCards';
import { ModularPawn3D } from './ModularPawn3D';
import { RollingDie3D } from './RollingDie3D';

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
      companions: { pos: [0, 1.66, 1.88], look: [0, 1.38, -0.95] },
      balanced: { pos: [0, 1.72, 1.78], look: [0, 1.06, -0.25] },
      'table-map': { pos: [0, 1.98, 1.24], look: [0, 0.91, 0.04] },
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
    unrollProgress.current = 0.08; // Re-triggers smooth unroll animation whenever map changes!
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
    <group ref={mapGroupRef} position={[0, 0.914, -0.02]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.48, 1.04]} />
        <meshStandardMaterial map={mapTexture} roughness={0.82} />
      </mesh>
      {/* Rolled wooden scroll ends */}
      <mesh position={[-0.74, 0.024, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.032, 1.08, 12]} />
        <meshStandardMaterial color="#d9b980" roughness={0.75} />
      </mesh>
      <mesh position={[0.74, 0.024, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.032, 1.08, 12]} />
        <meshStandardMaterial color="#d9b980" roughness={0.75} />
      </mesh>

      {/* Fog of War dark mist shroud over upper half of table map (stronger in Player view!) */}
      {fogOfWarEnabled && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -0.24]}>
          <planeGeometry args={[1.42, 0.52]} />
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
  const mechanics = useGameEngineStore((s) => s.mechanics);
  const active3DRoll = useGameEngineStore((s) => s.active3DRoll);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);

  const floorTex = useMemo(() => createWoodPlankTexture(6, 6), []);
  const tableWoodTex = useMemo(() => createWoodPlankTexture(2, 2), []);
  const stoneTex = useMemo(() => createStoneWallTexture(4, 2), []);
  const card1 = useMemo(() => createCardTexture('weapon'), []);
  const card2 = useMemo(() => createCardTexture('ability'), []);
  const card3 = useMemo(() => createCardTexture('artifact'), []);

  // Seats 0 (Across), 1 (Left), 2 (Right) are the 3 visible companions facing you!
  const acrossChar = characters.find((c) => c.seatIndex === 0);
  const leftChar = characters.find((c) => c.seatIndex === 1);
  const rightChar = characters.find((c) => c.seatIndex === 2);

  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 1.72, 1.78], fov: 48, near: 0.1, far: 30 }}>
      <color attach="background" args={['#110a08']} />
      <fog attach="fog" args={['#120b09', 4.5, 13]} />

      <ambientLight intensity={0.62} color="#ffdfb8" />
      <directionalLight position={[-2.5, 4.8, 3.2]} intensity={1.15} color="#ffe2ba" castShadow />
      <pointLight position={[0, 2.35, -0.3]} color="#ffaa4c" intensity={5.2} distance={8} decay={2} />

      <SeatedFirstPersonCamera />

      {/* Cozy Tavern Room Surrounding Table 01 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial map={floorTex} roughness={0.86} />
      </mesh>

      {/* Back Hearth Wall directly behind the table companions */}
      <mesh position={[0, 2.8, -3.9]} receiveShadow>
        <boxGeometry args={[14, 5.8, 0.35]} />
        <meshStandardMaterial map={stoneTex} roughness={0.92} />
      </mesh>
      {/* Glowing Fireplace Hearth in background */}
      <group position={[0, 0, -3.55]}>
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[2.5, 2.3, 0.65]} />
          <meshStandardMaterial map={stoneTex} roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.72, 0.2]}>
          <boxGeometry args={[1.4, 1.15, 0.35]} />
          <meshStandardMaterial color="#120907" />
        </mesh>
        <mesh position={[0, 0.56, 0.28]}>
          <coneGeometry args={[0.38, 0.72, 8]} />
          <meshBasicMaterial color="#ff6e1e" />
        </mesh>
        <pointLight position={[0, 0.85, 0.7]} color="#ff7f2a" intensity={7.5} distance={9} decay={2} />
      </group>

      {/* Heavy Round Oak Table 01 right in front of your seat! */}
      <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.38, 1.42, 0.095, 32]} />
        <meshStandardMaterial map={tableWoodTex} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.4, 0.028, 8, 36]} />
        <meshStandardMaterial color="#272a32" metalness={0.8} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.43, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.38, 0.84, 12]} />
        <meshStandardMaterial color="#382012" roughness={0.85} />
      </mesh>

      {/* 3 Chairs & 3 Customizable Modular Companions looking across Table 01 at YOU! */}
      {acrossChar && (
        <>
          <TavernChair position={[0, 0, -1.68]} rotationY={0} />
          <ModularPawn3D
            name={acrossChar.name}
            roleLabel={acrossChar.roleTitle[language]}
            appearance={acrossChar.appearance}
            position={[0, 0, -1.64]}
            rotationY={0}
            talkPhase={0}
            isSelected={activeCharacterId === acrossChar.id}
            onSelect={() => setActiveCharacterId(acrossChar.id)}
          />
        </>
      )}

      {leftChar && (
        <>
          <TavernChair position={[-1.66, 0, -0.18]} rotationY={Math.PI / 2 - 0.14} />
          <ModularPawn3D
            name={leftChar.name}
            roleLabel={leftChar.roleTitle[language]}
            appearance={leftChar.appearance}
            position={[-1.62, 0, -0.18]}
            rotationY={Math.PI / 2 - 0.14}
            talkPhase={2.2}
            isSelected={activeCharacterId === leftChar.id}
            onSelect={() => setActiveCharacterId(leftChar.id)}
          />
        </>
      )}

      {rightChar && (
        <>
          <TavernChair position={[1.66, 0, -0.18]} rotationY={-Math.PI / 2 + 0.14} />
          <ModularPawn3D
            name={rightChar.name}
            roleLabel={rightChar.roleTitle[language]}
            appearance={rightChar.appearance}
            position={[1.62, 0, -0.18]}
            rotationY={-Math.PI / 2 + 0.14}
            talkPhase={4.1}
            isSelected={activeCharacterId === rightChar.id}
            onSelect={() => setActiveCharacterId(rightChar.id)}
          />
        </>
      )}

      {/* Live Map Placed Onto Table 01 */}
      <LiveTableOneMap />

      {/* Player's Fanned Enchanted Cards right in front of your seat (hidden in Cardless Sheet mode!) */}
      {mechanics.cardsEnabled && (
        <group position={[-0.64, 0.95, 0.78]} rotation={[-0.78, 0.25, 0]}>
          <mesh position={[-0.18, 0, 0]} rotation={[0, 0, 0.16]} castShadow>
            <boxGeometry args={[0.19, 0.28, 0.008]} />
            <meshStandardMaterial map={card1} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.02, 0.015]} castShadow>
            <boxGeometry args={[0.19, 0.28, 0.008]} />
            <meshStandardMaterial map={card2} roughness={0.4} />
          </mesh>
          <mesh position={[0.18, 0, 0.008]} rotation={[0, 0, -0.16]} castShadow>
            <boxGeometry args={[0.19, 0.28, 0.008]} />
            <meshStandardMaterial map={card3} roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* Warm Brass Candlestick on table corner */}
      <group position={[0.92, 0.91, 0.42]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.09, 0.08, 12]} />
          <meshStandardMaterial color="#b88938" metalness={0.78} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.036, 0.2, 10]} />
          <meshStandardMaterial color="#f5e6c8" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <coneGeometry args={[0.026, 0.075, 8]} />
          <meshBasicMaterial color="#ffd166" />
        </mesh>
        <pointLight position={[0, 0.38, 0]} color="#ffaf45" intensity={3.2} distance={4.5} decay={2} />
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
      <Sparkles count={45} scale={[6, 3, 6]} position={[0, 1.8, -0.6]} size={2.2} speed={0.25} opacity={0.45} color="#ffd085" />
    </Canvas>
  );
}
