import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { AssetModelLoader } from './AssetModelLoader';

/**
 * Diagonal sunlit dust beam streaming inward through the left diamond-leaded windows of Timber-Lobby.glb.
 */
function SunlitWindowBeam({
  origin,
  target,
  radiusTop = 0.65,
  radiusBottom = 1.45,
  opacity = 0.05,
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
 * Woven crimson & gold medieval tavern carpet lying flush at Y = 0.004 on the Oak_Floor.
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
 * Interior Grand Lobby Tavern powered by 100% untouched `timber_lobby_master.glb`:
 * - Exact architectural bounds: X = [-7.50, +7.50], main hall Z = [-5.16, +9.71], Oak_Floor top Y = 0.000.
 * - Stone Chimney slot at X = -7.25..-6.42, Z = +1.14..+2.96 (center Z = +2.05).
 * - Right Staircase at X = +4.85..+7.20, Z = -2.96..+3.12 leading to 2F Gallery (Z = -5.16..-2.63).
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

    if (chandelierRef.current) {
      chandelierRef.current.rotation.z = Math.sin(t * 0.55) * 0.016;
      chandelierRef.current.rotation.x = Math.cos(t * 0.42) * 0.012;
    }
    if (chandelierLightRef.current) {
      const candlePulse = 1 + Math.sin(t * 7.2) * 0.04 + Math.cos(t * 13.5) * 0.025;
      chandelierLightRef.current.intensity = 13.5 * candlePulse;
    }

    const flicker = 1 + Math.sin(t * 10.5) * 0.14 + Math.cos(t * 16.8) * 0.08;
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 14.0 * flicker;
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
      {/* 1. 100% Untouched Original Master Tavern Building (`timber_lobby_master.glb`, floor top Y = 0.000) */}
      <AssetModelLoader
        url="./models/timber_lobby_master.glb"
        pivotMode="origin"
        castShadow
        receiveShadow
      />

      {/* 2. Single Clean Center Carpet framing the Tactical Battle Table */}
      <WovenTavernRug position={[-0.10, 0, 0.95]} width={3.65} depth={2.85} />

      {/* 3. Swaying Wrought-Iron & Oak Wagon-Wheel Chandelier suspended under central Trusses (Y=5.16+) */}
      <group ref={chandelierRef} position={[0.0, 5.15, 1.35]}>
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
          intensity={13.5}
          distance={19}
          decay={1.6}
        />
      </group>

      {/* 4. Blazing Stone Hearth Fire, Glowing Logs & Sparks aligned with Chimney slot (X=-6.72, Z=+2.05) */}
      <group position={[-6.72, 0.22, 2.05]}>
        <mesh position={[0, 0.06, -0.14]} rotation={[0.25, 0.2, Math.PI / 2]}>
          <cylinderGeometry args={[0.075, 0.08, 0.62, 8]} />
          <meshStandardMaterial color="#2a160d" emissive="#ff4500" emissiveIntensity={0.65} roughness={0.9} />
        </mesh>
        <mesh position={[0.04, 0.08, 0.12]} rotation={[-0.22, -0.15, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.075, 0.58, 8]} />
          <meshStandardMaterial color="#2a160d" emissive="#ff5500" emissiveIntensity={0.75} roughness={0.9} />
        </mesh>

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
          position={[0.62, 0.72, 0]}
          color="#ff7e2e"
          intensity={14.0}
          distance={14}
          decay={1.7}
        />
      </group>

      {/* 5. Balanced Warm Fill Lights for Under-Gallery Bar, Stairs & Front Hall */}
      <pointLight position={[0.0, 2.35, -3.85]} color="#ffae52" intensity={8.0} distance={12} decay={1.75} />
      <pointLight position={[5.2, 3.2, 0.4]} color="#ffc275" intensity={6.5} distance={12} decay={1.75} />
      <pointLight position={[0.0, 3.4, 6.2]} color="#ffd296" intensity={5.5} distance={13} decay={1.8} />

      {/* 6. Soft Sunlit Window Shafts & Floating Golden Dust Motes */}
      <SunlitWindowBeam origin={[-7.35, 5.2, -1.2]} target={[-2.4, 0.5, -0.6]} radiusTop={0.62} radiusBottom={1.5} opacity={0.045} />
      <SunlitWindowBeam origin={[-7.35, 5.2, 5.4]} target={[-2.5, 0.5, 4.6]} radiusTop={0.62} radiusBottom={1.5} opacity={0.045} />

      <Sparkles
        position={[0.0, 2.7, 1.8]}
        scale={[11.5, 4.2, 11.5]}
        count={85}
        speed={0.2}
        size={1.65}
        color="#ffe5ad"
        opacity={0.48}
      />
    </group>
  );
}

/**
 * Exterior Grand Lobby Tavern Showcase — Renders the EXACT same unified `timber_lobby_master.glb`
 * exterior (Porch at Z = +9.71..+12.75, shingled Roof, Dormers, Chimney, Leaded Windows) on a green courtyard!
 */
export function TavernExteriorShowcase({ onEnterTavern }: { onEnterTavern: () => void }) {
  const [doorHovered, setDoorHovered] = useState(false);
  const porchLightRef = useRef<THREE.PointLight>(null);
  const doorHaloRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (porchLightRef.current) {
      const pulse = 1 + Math.sin(t * 5.2) * 0.08;
      porchLightRef.current.intensity = (doorHovered ? 13.0 : 8.5) * pulse;
    }
    if (doorHaloRef.current) {
      const mat = doorHaloRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = doorHovered ? 0.58 : 0.25 + Math.sin(t * 2.5) * 0.08;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 6, delta);
    }
  });

  return (
    <group name="GrandLobbyTavernExterior">
      {/* Sculpted Meadow Courtyard Island sized generously for the 17.3m x 24.0m Master Tavern */}
      <mesh position={[0, -0.22, 0.4]} receiveShadow>
        <cylinderGeometry args={[18.5, 19.6, 0.40, 56]} />
        <meshStandardMaterial color="#2d3e27" roughness={0.92} />
      </mesh>
      <mesh position={[0, -0.40, 0.4]}>
        <cylinderGeometry args={[19.6, 17.8, 0.36, 56]} />
        <meshStandardMaterial color="#3c2f25" roughness={0.94} />
      </mesh>
      {/* Stone Entrance Path leading straight to the Front Porch (Z = +12.75 .. +18.2) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 15.3]} receiveShadow>
        <planeGeometry args={[3.8, 5.6]} />
        <meshStandardMaterial color="#615a52" roughness={0.88} />
      </mesh>

      {/* Unified Master Tavern Building (`timber_lobby_master.glb`) */}
      <AssetModelLoader
        url="./models/timber_lobby_master.glb"
        pivotMode="origin"
        castShadow
        receiveShadow
      />

      {/* Interactive Front Porch Double-Door Threshold (Door_Entry_L / Door_Entry_R at Z = +10.04, Porch at Z = +12.75) */}
      <group
        position={[0, 0, 11.2]}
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
        <mesh position={[0, 1.7, 0]} visible={false}>
          <boxGeometry args={[3.8, 3.6, 3.4]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
        <mesh ref={doorHaloRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 1.75]}>
          <ringGeometry args={[1.05, 1.42, 36]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.25} depthWrite={false} />
        </mesh>
        <pointLight
          ref={porchLightRef}
          position={[0, 2.45, 0.6]}
          color="#ffaa44"
          intensity={8.5}
          distance={11}
          decay={1.75}
        />
      </group>

      {/* Gentle Chimney Smoke above actual Chimney (X = -7.32, Y = 10.3, Z = +2.05) */}
      <Sparkles
        position={[-7.32, 10.6, 2.05]}
        scale={[1.2, 2.2, 1.2]}
        count={24}
        speed={0.45}
        size={3.2}
        color="#e2e8f0"
        opacity={0.4}
      />
    </group>
  );
}
