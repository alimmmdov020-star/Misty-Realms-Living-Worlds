import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { createStoneWallTexture, createWoodPlankTexture } from './proceduralTextures';

function Barrel({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.34, 1.04, 14]} />
        <meshStandardMaterial color="#58351f" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.78, 0]}>
        <torusGeometry args={[0.365, 0.022, 8, 18]} />
        <meshStandardMaterial color="#2a2d34" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.26, 0]}>
        <torusGeometry args={[0.355, 0.022, 8, 18]} />
        <meshStandardMaterial color="#2a2d34" metalness={0.75} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Chandelier({ position, phase = 0 }: { position: [number, number, number]; phase?: number }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime() + phase;
    groupRef.current.rotation.z = Math.sin(t * 0.7) * 0.025;
    groupRef.current.rotation.x = Math.cos(t * 0.55) * 0.018;
  });

  const candleAngles = [0, 1, 2, 3, 4, 5].map((i) => (i / 6) * Math.PI * 2);

  return (
    <group ref={groupRef} position={position}>
      {/* Chain */}
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 1.8, 8]} />
        <meshStandardMaterial color="#22252a" metalness={0.8} roughness={0.35} />
      </mesh>
      {/* Iron ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.85, 0.045, 10, 24]} />
        <meshStandardMaterial color="#262930" metalness={0.82} roughness={0.32} />
      </mesh>
      {/* Candles around ring */}
      {candleAngles.map((angle, idx) => {
        const cx = Math.cos(angle) * 0.85;
        const cz = Math.sin(angle) * 0.85;
        return (
          <group key={idx} position={[cx, 0.12, cz]}>
            <mesh>
              <cylinderGeometry args={[0.035, 0.04, 0.2, 8]} />
              <meshStandardMaterial color="#f3e3c3" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <sphereGeometry args={[0.038, 8, 8]} />
              <meshBasicMaterial color="#ffbe55" />
            </mesh>
          </group>
        );
      })}
      <pointLight position={[0, -0.15, 0]} color="#ffa84c" intensity={4.5} distance={9} decay={2} />
    </group>
  );
}

export function TavernHall() {
  const floorTex = useMemo(() => createWoodPlankTexture(7, 6), []);
  const stoneTex = useMemo(() => createStoneWallTexture(5, 3), []);

  const fireLightRef = useRef<THREE.PointLight>(null);
  const flameOuterRef = useRef<THREE.Mesh>(null);
  const flameInnerRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const flicker = 1 + Math.sin(t * 9.5) * 0.1 + Math.cos(t * 15.3) * 0.06;
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 9.5 * flicker;
    }
    if (flameOuterRef.current) {
      flameOuterRef.current.scale.set(1 + Math.sin(t * 7) * 0.08, flicker, 1 + Math.cos(t * 8) * 0.08);
    }
    if (flameInnerRef.current) {
      flameInnerRef.current.scale.set(1, 0.9 + Math.sin(t * 12) * 0.14, 1);
    }
  });

  return (
    <group>
      {/* Warm wooden plank floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 18]} />
        <meshStandardMaterial map={floorTex} roughness={0.84} metalness={0.05} />
      </mesh>

      {/* Woven tavern hearth rug under center area */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.2, 0.008, -0.4]} receiveShadow>
        <circleGeometry args={[3.9, 36]} />
        <meshStandardMaterial color="#4e1f1c" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.2, 0.01, -0.4]} receiveShadow>
        <ringGeometry args={[3.55, 3.82, 36]} />
        <meshStandardMaterial color="#b4833e" roughness={0.85} />
      </mesh>

      {/* Back stone wall */}
      <mesh position={[1, 3.3, -5.8]} receiveShadow>
        <boxGeometry args={[24, 6.8, 0.4]} />
        <meshStandardMaterial map={stoneTex} roughness={0.92} />
      </mesh>

      {/* Left timber & stone wall */}
      <mesh position={[-7.8, 3.3, 0.5]} receiveShadow>
        <boxGeometry args={[0.4, 6.8, 14]} />
        <meshStandardMaterial color="#2c1d14" roughness={0.9} />
      </mesh>

      {/* Right wall with moonlit misty tavern windows */}
      <mesh position={[9.6, 3.3, -2.5]} receiveShadow>
        <boxGeometry args={[0.4, 6.8, 7.2]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      <mesh position={[9.6, 3.3, 4.4]} receiveShadow>
        <boxGeometry args={[0.4, 6.8, 4.2]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      {/* Glowing misty moonlit window pane */}
      <group position={[9.45, 3.1, 1.7]}>
        <mesh>
          <boxGeometry args={[0.12, 2.8, 2.2]} />
          <meshBasicMaterial color="#4e79b8" />
        </mesh>
        {/* Window wooden mullions */}
        <mesh position={[-0.06, 0, 0]}>
          <boxGeometry args={[0.14, 2.9, 0.12]} />
          <meshStandardMaterial color="#2a190f" />
        </mesh>
        <mesh position={[-0.06, 0, 0]}>
          <boxGeometry args={[0.14, 0.12, 2.3]} />
          <meshStandardMaterial color="#2a190f" />
        </mesh>
        <pointLight position={[-1.1, 0.2, 0]} color="#68a6ff" intensity={5.2} distance={9} decay={2} />
      </group>

      {/* Heavy timber pillars & overhead rafters */}
      {[-5.2, -1.6, 4.2, 7.6].map((x, idx) => (
        <group key={idx}>
          <mesh position={[x, 3.2, -5.5]} castShadow>
            <boxGeometry args={[0.38, 6.4, 0.38]} />
            <meshStandardMaterial color="#2b190e" roughness={0.85} />
          </mesh>
          <mesh position={[x, 5.7, 0]} castShadow>
            <boxGeometry args={[0.34, 0.38, 13]} />
            <meshStandardMaterial color="#25150c" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* Grand Stone Fireplace / Hearth in the back center */}
      <group position={[1.35, 0, -5.3]}>
        {/* Hearth base & pillars */}
        <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 2.7, 0.95]} />
          <meshStandardMaterial map={stoneTex} roughness={0.92} />
        </mesh>
        {/* Dark firebox opening */}
        <mesh position={[0, 0.85, 0.28]}>
          <boxGeometry args={[1.85, 1.45, 0.55]} />
          <meshStandardMaterial color="#120b09" roughness={1} />
        </mesh>
        {/* Heavy oak mantle beam */}
        <mesh position={[0, 2.15, 0.25]} castShadow>
          <boxGeometry args={[3.55, 0.28, 1.18]} />
          <meshStandardMaterial color="#3b2112" roughness={0.8} />
        </mesh>
        {/* Chimney breast */}
        <mesh position={[0, 4.2, -0.05]}>
          <boxGeometry args={[2.3, 3.8, 0.78]} />
          <meshStandardMaterial map={stoneTex} roughness={0.93} />
        </mesh>
        {/* Burning logs */}
        <mesh position={[-0.25, 0.28, 0.35]} rotation={[0, 0.3, Math.PI / 2]}>
          <cylinderGeometry args={[0.11, 0.12, 1.1, 8]} />
          <meshStandardMaterial color="#2b160c" emissive="#6d2208" emissiveIntensity={0.7} />
        </mesh>
        <mesh position={[0.2, 0.3, 0.38]} rotation={[0, -0.35, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.11, 1.05, 8]} />
          <meshStandardMaterial color="#2b160c" emissive="#8c2f0b" emissiveIntensity={0.8} />
        </mesh>
        {/* Animated 3D Flames */}
        <mesh ref={flameOuterRef} position={[0, 0.62, 0.36]}>
          <coneGeometry args={[0.46, 0.88, 9]} />
          <meshBasicMaterial color="#ff6a1a" transparent opacity={0.88} />
        </mesh>
        <mesh ref={flameInnerRef} position={[0.04, 0.56, 0.4]}>
          <coneGeometry args={[0.26, 0.62, 8]} />
          <meshBasicMaterial color="#ffd15c" />
        </mesh>
        <pointLight
          ref={fireLightRef}
          position={[0, 0.95, 0.95]}
          color="#ff7e2e"
          intensity={9.5}
          distance={12}
          decay={1.8}
          castShadow
        />
      </group>

      {/* Tavern Barrels & Potion Shelf on Left */}
      <Barrel position={[-6.4, 0, -4.5]} rotationY={0.3} />
      <Barrel position={[-5.6, 0, -4.7]} rotationY={-0.4} />
      <Barrel position={[-6.0, 1.04, -4.6]} rotationY={0.1} />
      <Barrel position={[6.9, 0, -4.5]} rotationY={0.5} />

      {/* Back potion & grimoire shelf */}
      <group position={[-3.4, 2.2, -5.45]}>
        <mesh castShadow>
          <boxGeometry args={[2.4, 0.12, 0.42]} />
          <meshStandardMaterial color="#3c2213" roughness={0.85} />
        </mesh>
        {/* Glowing potion bottles */}
        <mesh position={[-0.7, 0.22, 0]}>
          <cylinderGeometry args={[0.08, 0.11, 0.3, 10]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[-0.38, 0.2, 0]}>
          <sphereGeometry args={[0.12, 10, 10]} />
          <meshStandardMaterial color="#fb7185" emissive="#e11d48" emissiveIntensity={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.45, 0.22, 0]}>
          <boxGeometry args={[0.55, 0.34, 0.26]} />
          <meshStandardMaterial color="#5b2c1d" roughness={0.8} />
        </mesh>
      </group>

      {/* Hanging Chandeliers */}
      <Chandelier position={[-1.4, 4.35, -0.5]} phase={0} />
      <Chandelier position={[3.9, 4.35, -0.3]} phase={2.1} />

      {/* Warm drifting tavern embers & golden dust motes */}
      <Sparkles
        count={65}
        scale={[15, 4.5, 10]}
        position={[1.2, 2.2, -0.5]}
        size={2.4}
        speed={0.28}
        opacity={0.5}
        color="#ffd28a"
      />
      {/* Subtle low floor mist */}
      <Sparkles
        count={35}
        scale={[14, 1.1, 9]}
        position={[1.5, 0.45, 0.4]}
        size={3.6}
        speed={0.15}
        opacity={0.25}
        color="#8ec5ff"
      />
    </group>
  );
}
