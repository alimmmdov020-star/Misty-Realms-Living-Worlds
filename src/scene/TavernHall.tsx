import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { AssetModelLoader } from './AssetModelLoader';

/**
 * Diagonal volumetric-feel sunlit dust beam streaming inward through the left diamond-leaded windows.
 */
function SunlitWindowBeam({
  origin,
  target,
  radiusTop = 0.65,
  radiusBottom = 1.45,
  opacity = 0.065,
}: {
  origin: [number, number, number];
  target: [number, number, number];
  radiusTop?: number;
  radiusBottom?: number;
  opacity?: number;
}) {
  const { midpoint, quaternion, length } = useMemo(() => {
    const p1 = new THREE.Vector3(...origin);
    const p2 = new THREE.Vector3(...target);
    const dir = p2.clone().sub(p1);
    const len = dir.length();
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, -1, 0),
      dir.clone().normalize()
    );
    return { midpoint: mid, quaternion: quat, length: len };
  }, [origin, target]);

  return (
    <mesh position={midpoint} quaternion={quaternion} renderOrder={2}>
      <cylinderGeometry args={[radiusTop, radiusBottom, length, 18, 1, true]} />
      <meshBasicMaterial
        color="#ffe3a8"
        transparent
        opacity={opacity}
        side={THREE.DoubleSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

/**
 * Woven crimson & gold medieval tavern carpet lying flush at Y = 0.004 on the honey-oak floorboards.
 */
function WovenTavernRug({
  position,
  width,
  depth,
  rotationY = 0,
}: {
  position: [number, number, number];
  width: number;
  depth: number;
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#5c1d1b" roughness={0.94} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0055, 0]} receiveShadow>
        <planeGeometry args={[width - 0.16, depth - 0.16]} />
        <meshStandardMaterial color="#b48238" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.007, 0]} receiveShadow>
        <planeGeometry args={[width - 0.30, depth - 0.30]} />
        <meshStandardMaterial color="#6e2320" roughness={0.93} />
      </mesh>
    </group>
  );
}

/**
 * Interior Grand Lobby Tavern:
 * - Loads the unified dressed architectural shell (`tavern_lobby_interior_shell.glb`) at exact (0, 0, 0).
 * - Suspends the swaying wrought-iron & carved oak wagon-wheel chandelier (`tavern_iron_chandelier.glb`).
 * - Animates blazing hearth fire + sparks, window sunbeams + floating dust motes, and warm lantern lighting.
 */
export function TavernHall() {
  const chandelierRef = useRef<THREE.Group>(null);
  const chandelierLightRef = useRef<THREE.PointLight>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const flameOuterRef = useRef<THREE.Mesh>(null);
  const flameMidRef = useRef<THREE.Mesh>(null);
  const flameCoreRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Gentle overhead chandelier sway & warm candle flicker
    if (chandelierRef.current) {
      chandelierRef.current.rotation.z = Math.sin(t * 0.55) * 0.018;
      chandelierRef.current.rotation.x = Math.cos(t * 0.42) * 0.013;
    }
    if (chandelierLightRef.current) {
      const candlePulse = 1 + Math.sin(t * 7.2) * 0.04 + Math.cos(t * 13.5) * 0.025;
      chandelierLightRef.current.intensity = 11.5 * candlePulse;
    }

    // Blazing Stone Hearth Fire Flicker (Left Wall Fireplace X = -6.95, Z = -0.40)
    const flicker = 1 + Math.sin(t * 10.5) * 0.14 + Math.cos(t * 16.8) * 0.08;
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 13.5 * flicker;
    }
    if (flameOuterRef.current) {
      flameOuterRef.current.scale.set(
        1 + Math.sin(t * 8.2) * 0.10,
        0.95 + Math.sin(t * 11.4) * 0.16,
        1 + Math.cos(t * 7.6) * 0.10
      );
    }
    if (flameMidRef.current) {
      flameMidRef.current.scale.set(
        1 + Math.cos(t * 9.8) * 0.12,
        0.92 + Math.cos(t * 13.2) * 0.18,
        1
      );
    }
    if (flameCoreRef.current) {
      flameCoreRef.current.scale.set(1, 0.90 + Math.sin(t * 15.0) * 0.18, 1);
    }
  });

  return (
    <group name="GrandLobbyTavernInterior">
      {/* 1. Unified Dressed Architectural Shell (16m x 14m, floor top flush at Y = 0.000) */}
      <AssetModelLoader
        url="./models/tavern_lobby_interior_shell.glb"
        pivotMode="origin"
        castShadow
        receiveShadow
      />

      {/* 2. Woven Crimson & Gold Tavern Carpets grounding the central hall */}
      <WovenTavernRug position={[0.15, 0, -0.35]} width={3.65} depth={2.85} />
      <WovenTavernRug position={[-0.75, 0, -4.45]} width={3.10} depth={1.20} />

      {/* 3. Swaying Wrought-Iron & Oak Wagon-Wheel Chandelier hanging from central truss */}
      <group ref={chandelierRef} position={[0.0, 4.55, -0.45]}>
        <AssetModelLoader
          url="./models/tavern_iron_chandelier.glb"
          targetHeightMeters={2.25}
          castShadow={false}
          receiveShadow={false}
        />
        <pointLight
          ref={chandelierLightRef}
          position={[0, 0.32, 0]}
          color="#ffb75e"
          intensity={11.5}
          distance={16}
          decay={1.65}
        />
      </group>

      {/* 4. Blazing Stone Hearth Fire, Glowing Logs & Rising Sparks inside `tavern_fireplace.glb` */}
      <group position={[-7.20, 0.22, -0.40]}>
        {/* Charred glowing hearth logs */}
        <mesh position={[0, 0.06, -0.14]} rotation={[0.25, 0.2, Math.PI / 2]}>
          <cylinderGeometry args={[0.075, 0.08, 0.62, 8]} />
          <meshStandardMaterial color="#2a160d" emissive="#ff4500" emissiveIntensity={0.65} roughness={0.9} />
        </mesh>
        <mesh position={[0.04, 0.08, 0.12]} rotation={[-0.22, -0.15, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.075, 0.58, 8]} />
          <meshStandardMaterial color="#2a160d" emissive="#ff5500" emissiveIntensity={0.75} roughness={0.9} />
        </mesh>

        {/* Multi-layered animated 3D flames */}
        <mesh ref={flameOuterRef} position={[0.04, 0.34, 0]}>
          <coneGeometry args={[0.29, 0.68, 9]} />
          <meshBasicMaterial color="#ff5a14" transparent opacity={0.86} />
        </mesh>
        <mesh ref={flameMidRef} position={[0.05, 0.30, -0.11]} rotation={[0.12, 0, 0]}>
          <coneGeometry args={[0.20, 0.52, 8]} />
          <meshBasicMaterial color="#ff9824" transparent opacity={0.9} />
        </mesh>
        <mesh ref={flameCoreRef} position={[0.07, 0.24, 0.06]}>
          <coneGeometry args={[0.14, 0.38, 8]} />
          <meshBasicMaterial color="#ffe47a" />
        </mesh>

        {/* Rising Hearth Embers & Sparks */}
        <Sparkles
          position={[0.12, 0.62, 0]}
          scale={[0.55, 1.15, 0.75]}
          count={26}
          speed={0.85}
          size={2.6}
          color="#ff9d3b"
          opacity={0.9}
        />

        <pointLight
          ref={fireLightRef}
          position={[0.58, 0.68, 0]}
          color="#ff7e2e"
          intensity={13.5}
          distance={13}
          decay={1.75}
        />
      </group>

      {/* 5. Warm Back-Bar & Right-Stairwell Lantern Fill Lights (balanced for 60 FPS) */}
      <pointLight position={[-0.75, 2.35, -4.85]} color="#ffae52" intensity={6.5} distance={10} decay={1.8} />
      <pointLight position={[5.6, 3.1, 1.2]} color="#ffc275" intensity={5.2} distance={10} decay={1.8} />

      {/* 6. Sunlit Diagonal Window Shafts & Floating Golden Dust Motes */}
      <SunlitWindowBeam origin={[-7.65, 6.0, -4.2]} target={[-2.4, 0.6, -2.6]} radiusTop={0.68} radiusBottom={1.65} opacity={0.055} />
      <SunlitWindowBeam origin={[-7.65, 6.0, 3.7]} target={[-2.5, 0.6, 2.5]} radiusTop={0.68} radiusBottom={1.65} opacity={0.055} />
      <SunlitWindowBeam origin={[-7.65, 2.05, -4.2]} target={[-4.2, 0.1, -3.5]} radiusTop={0.55} radiusBottom={1.15} opacity={0.045} />
      <SunlitWindowBeam origin={[-7.65, 2.05, 3.7]} target={[-4.2, 0.1, 3.2]} radiusTop={0.55} radiusBottom={1.15} opacity={0.045} />

      {/* Floating Dust Particles in Window Sunbeams & Upper Rafters */}
      <Sparkles
        position={[-4.4, 2.65, -0.2]}
        scale={[5.6, 3.8, 9.5]}
        count={68}
        speed={0.22}
        size={1.75}
        color="#ffe7b3"
        opacity={0.55}
      />
      <Sparkles
        position={[0.8, 2.4, -1.2]}
        scale={[8.5, 3.4, 8.5]}
        count={48}
        speed={0.18}
        size={1.45}
        color="#ffd48a"
        opacity={0.42}
      />
    </group>
  );
}

/**
 * Exterior Grand Lobby Tavern Hero Showcase:
 * Displays our Multi-View Meshy + Blender refined `tavern_lobby_exterior_hero.glb` on a stylized
 * cobblestone courtyard plinth. Clicking the glowing porch doorway transitions smoothly inside!
 */
export function TavernExteriorShowcase({ onEnterTavern }: { onEnterTavern: () => void }) {
  const [doorHovered, setDoorHovered] = useState(false);
  const porchLightRef = useRef<THREE.PointLight>(null);
  const doorHaloRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (porchLightRef.current) {
      const pulse = 1 + Math.sin(t * 5.2) * 0.08;
      porchLightRef.current.intensity = (doorHovered ? 11.5 : 7.5) * pulse;
    }
    if (doorHaloRef.current) {
      const mat = doorHaloRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = doorHovered ? 0.55 : 0.24 + Math.sin(t * 2.5) * 0.08;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 6, delta);
    }
  });

  return (
    <group name="GrandLobbyTavernExterior">
      {/* Sculpted Stylized Courtyard Meadow & Stone Plinth Island */}
      <mesh position={[0, -0.18, 0.4]} receiveShadow>
        <cylinderGeometry args={[12.8, 13.6, 0.36, 48]} />
        <meshStandardMaterial color="#2b3a26" roughness={0.92} />
      </mesh>
      <mesh position={[0, -0.34, 0.4]}>
        <cylinderGeometry args={[13.6, 12.2, 0.32, 48]} />
        <meshStandardMaterial color="#3c2f25" roughness={0.94} />
      </mesh>
      {/* Cobblestone Entrance Path leading to the Front Timber Porch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.15, 0.006, 6.6]} receiveShadow>
        <planeGeometry args={[3.4, 6.2]} />
        <meshStandardMaterial color="#59534c" roughness={0.88} />
      </mesh>

      {/* Hero Multi-View Exterior Tavern Building (`tavern_lobby_exterior_hero.glb`) */}
      <AssetModelLoader
        url="./models/tavern_lobby_exterior_hero.glb"
        position={[0, 0, 0]}
        targetHeightMeters={11.2}
        castShadow
        receiveShadow
      />

      {/* Interactive Front Porch Entrance Threshold (Click to enter Interior Lobby!) */}
      <group
        position={[-0.15, 0, 4.35]}
        onClick={(e) => {
          e.stopPropagation();
          onEnterTavern();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setDoorHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setDoorHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 1.45, 0]} visible={false}>
          <boxGeometry args={[2.8, 3.0, 2.4]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
        <mesh ref={doorHaloRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0.65]}>
          <ringGeometry args={[1.05, 1.38, 36]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.25} depthWrite={false} />
        </mesh>
        <pointLight
          ref={porchLightRef}
          position={[0, 2.25, 0.55]}
          color="#ffaa44"
          intensity={7.5}
          distance={9}
          decay={1.8}
        />
      </group>

      {/* Warm Window & Chimney Atmosphere */}
      <Sparkles
        position={[2.7, 11.4, -1.8]}
        scale={[1.4, 2.4, 1.4]}
        count={24}
        speed={0.45}
        size={3.2}
        color="#e2e8f0"
        opacity={0.4}
      />
      <Sparkles
        position={[0, 2.8, 3.5]}
        scale={[16, 5.5, 14]}
        count={55}
        speed={0.25}
        size={2.2}
        color="#ffd584"
        opacity={0.55}
      />
    </group>
  );
}
