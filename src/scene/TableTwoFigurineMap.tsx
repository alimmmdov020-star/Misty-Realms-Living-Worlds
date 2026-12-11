import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLandingStore } from '../store/useLandingStore';
import { createTacticalMapTexture, createWoodPlankTexture } from './proceduralTextures';

function HeroFigurine({
  color,
  accent,
  weapon,
}: {
  color: string;
  accent: string;
  weapon: 'sword' | 'bow' | 'orb';
}) {
  return (
    <group>
      {/* Carved tabletop miniature base */}
      <mesh position={[0, 0.018, 0]} castShadow>
        <cylinderGeometry args={[0.095, 0.11, 0.036, 16]} />
        <meshStandardMaterial color="#3b3632" metalness={0.35} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.037, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.095, 0.009, 6, 18]} />
        <meshStandardMaterial color="#d9a441" metalness={0.8} roughness={0.28} />
      </mesh>
      {/* Stylized small body */}
      <mesh position={[0, 0.13, 0]} castShadow>
        <coneGeometry args={[0.075, 0.19, 10]} />
        <meshStandardMaterial color={color} roughness={0.65} />
      </mesh>
      {/* Expressive oversized chibi head (matching PDF visual direction) */}
      <mesh position={[0, 0.26, 0]} castShadow>
        <sphereGeometry args={[0.068, 14, 14]} />
        <meshStandardMaterial color="#f2c9a0" roughness={0.7} />
      </mesh>
      {/* Hood / helm crest */}
      <mesh position={[0, 0.305, -0.01]} castShadow>
        <coneGeometry args={[0.072, 0.09, 10]} />
        <meshStandardMaterial color={accent} roughness={0.55} />
      </mesh>
      {/* Weapon / focus */}
      {weapon === 'sword' && (
        <group position={[0.085, 0.17, 0.04]} rotation={[0.35, 0, -0.35]}>
          <mesh castShadow>
            <boxGeometry args={[0.018, 0.19, 0.03]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      )}
      {weapon === 'bow' && (
        <mesh position={[0.08, 0.16, 0.05]} rotation={[0, 0.5, 0]}>
          <torusGeometry args={[0.07, 0.01, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#925427" roughness={0.75} />
        </mesh>
      )}
      {weapon === 'orb' && (
        <mesh position={[0.085, 0.19, 0.05]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshBasicMaterial color="#67e8f9" />
        </mesh>
      )}
    </group>
  );
}

function BossFigurine() {
  return (
    <group>
      <mesh position={[0, 0.022, 0]} castShadow>
        <cylinderGeometry args={[0.145, 0.165, 0.044, 18]} />
        <meshStandardMaterial color="#23192d" metalness={0.45} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.19, 0]} castShadow>
        <dodecahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial color="#2f1c42" roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.35, 0.02]} castShadow>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshStandardMaterial color="#1d1128" roughness={0.5} />
      </mesh>
      {/* Horns */}
      <mesh position={[-0.07, 0.43, 0.01]} rotation={[0.2, 0, 0.45]}>
        <coneGeometry args={[0.026, 0.12, 8]} />
        <meshStandardMaterial color="#c084fc" emissive="#7e22ce" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0.07, 0.43, 0.01]} rotation={[0.2, 0, -0.45]}>
        <coneGeometry args={[0.026, 0.12, 8]} />
        <meshStandardMaterial color="#c084fc" emissive="#7e22ce" emissiveIntensity={0.45} />
      </mesh>
      {/* Glowing eyes */}
      <mesh position={[-0.032, 0.36, 0.082]}>
        <sphereGeometry args={[0.014, 8, 8]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
      <mesh position={[0.032, 0.36, 0.082]}>
        <sphereGeometry args={[0.014, 8, 8]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
    </group>
  );
}

function MiniTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.016, 0.022, 0.08, 6]} />
        <meshStandardMaterial color="#4e301b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.13, 0]} castShadow>
        <coneGeometry args={[0.075, 0.16, 7]} />
        <meshStandardMaterial color="#1e4d2b" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.21, 0]} castShadow>
        <coneGeometry args={[0.055, 0.13, 7]} />
        <meshStandardMaterial color="#286437" roughness={0.82} />
      </mesh>
    </group>
  );
}

export function TableTwoFigurineMap() {
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const toggleMode = useLandingStore((s) => s.toggleMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);

  const isActive = selectedMode === 'figurine-map';
  const isHovered = hoveredMode === 'figurine-map';

  const woodTex = useMemo(() => createWoodPlankTexture(3, 2), []);
  const tacticalTex = useMemo(() => createTacticalMapTexture(), []);

  const knightRef = useRef<THREE.Group>(null);
  const archerRef = useRef<THREE.Group>(null);
  const mageRef = useRef<THREE.Group>(null);
  const bossRef = useRef<THREE.Group>(null);
  const slashRingRef = useRef<THREE.Mesh>(null);
  const projectileRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const cycle = (t * 1.35) % (Math.PI * 2);

    // 1) Knight figurine hops forward across the bridge & attacks when Table 2 is selected
    if (knightRef.current) {
      const lunge = isActive ? Math.max(0, Math.sin(cycle)) * 0.24 : 0;
      const hop = isActive ? Math.abs(Math.sin(cycle * 2)) * 0.06 : 0;
      knightRef.current.position.x = THREE.MathUtils.damp(knightRef.current.position.x, -0.22 + lunge, 7, delta);
      knightRef.current.position.y = THREE.MathUtils.damp(knightRef.current.position.y, 0.96 + hop, 9, delta);
      knightRef.current.rotation.z = THREE.MathUtils.damp(
        knightRef.current.rotation.z,
        isActive ? -Math.sin(cycle) * 0.16 : 0,
        7,
        delta
      );
    }

    // 2) Archer & Mage figurines shift & cast
    if (archerRef.current) {
      const strafe = isActive ? Math.cos(t * 2.1) * 0.09 : 0;
      archerRef.current.position.z = THREE.MathUtils.damp(archerRef.current.position.z, 0.24 + strafe, 6, delta);
      archerRef.current.rotation.y = THREE.MathUtils.damp(
        archerRef.current.rotation.y,
        isActive ? 1.35 + Math.sin(t * 2.1) * 0.2 : 1.25,
        6,
        delta
      );
    }
    if (mageRef.current) {
      const floatY = isActive ? 0.96 + Math.sin(t * 3.4) * 0.035 : 0.96;
      mageRef.current.position.y = THREE.MathUtils.damp(mageRef.current.position.y, floatY, 6, delta);
    }

    // 3) Boss figurine recoils & turns when struck
    if (bossRef.current) {
      const recoil = isActive ? Math.max(0, Math.sin(cycle - 0.35)) * 0.09 : 0;
      bossRef.current.position.x = THREE.MathUtils.damp(bossRef.current.position.x, 0.36 + recoil, 8, delta);
      bossRef.current.rotation.z = THREE.MathUtils.damp(
        bossRef.current.rotation.z,
        isActive ? -recoil * 1.8 : 0,
        8,
        delta
      );
    }

    // Glowing arcane arrow / skill bolt flying between figurines
    if (projectileRef.current) {
      const prog = (t * 1.1) % 1;
      projectileRef.current.visible = isActive;
      if (isActive) {
        projectileRef.current.position.x = THREE.MathUtils.lerp(-0.42, 0.34, prog);
        projectileRef.current.position.y = 1.12 + Math.sin(prog * Math.PI) * 0.16;
        projectileRef.current.position.z = THREE.MathUtils.lerp(0.24, -0.04, prog);
      }
    }

    if (slashRingRef.current) {
      const mat = slashRingRef.current.material as THREE.MeshBasicMaterial;
      const pulse = isActive ? 0.35 + Math.abs(Math.sin(cycle)) * 0.45 : 0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, pulse, 6, delta);
      const s = 0.85 + Math.abs(Math.sin(cycle)) * 0.35;
      slashRingRef.current.scale.set(s, s, 1);
    }

    if (auraRef.current) {
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = isActive ? 0.35 : isHovered ? 0.18 : 0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 6, delta);
    }
  });

  return (
    <group
      position={[1.4, 0, -1.6]}
      onClick={(e) => {
        e.stopPropagation();
        toggleMode('figurine-map');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredMode('figurine-map');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHoveredMode(null);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Floor selection glow */}
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[1.42, 1.62, 40]} />
        <meshBasicMaterial color="#67e8f9" transparent opacity={0} />
      </mesh>

      {/* Rectangular Carved War Table */}
      <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.35, 0.1, 1.55]} />
        <meshStandardMaterial map={woodTex} roughness={0.76} />
      </mesh>
      {[
        [-1.02, 0.42, -0.64],
        [1.02, 0.42, -0.64],
        [-1.02, 0.42, 0.64],
        [1.02, 0.42, 0.64],
      ].map(([lx, ly, lz], idx) => (
        <mesh key={idx} position={[lx, ly, lz]} castShadow>
          <boxGeometry args={[0.14, 0.84, 0.14]} />
          <meshStandardMaterial color="#341e11" roughness={0.86} />
        </mesh>
      ))}

      {/* 4 Tavern Stools around Table 2 */}
      {[
        [-0.55, 0, 1.08],
        [0.55, 0, 1.08],
        [-0.55, 0, -1.08],
        [0.55, 0, -1.08],
      ].map(([sx, sy, sz], idx) => (
        <group key={idx} position={[sx, sy, sz]}>
          <mesh position={[0, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.21, 0.06, 14]} />
            <meshStandardMaterial color="#4f2f1b" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.12, 0.46, 10]} />
            <meshStandardMaterial color="#331d10" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Raised 3D Relief Tactical Map Frame on the Table */}
      <group position={[0, 0.935, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.82, 0.05, 1.2]} />
          <meshStandardMaterial color="#5c3d22" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.027, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1.72, 1.1]} />
          <meshStandardMaterial map={tacticalTex} roughness={0.75} />
        </mesh>

        {/* Miniature 3D Terrain Features: Stone Bridge, Hills, Ruins & Trees */}
        {/* Arch bridge across the river */}
        <mesh position={[0.02, 0.055, 0.02]} castShadow>
          <boxGeometry args={[0.32, 0.05, 0.22]} />
          <meshStandardMaterial color="#857f74" roughness={0.85} />
        </mesh>
        {/* Sculpted grassy hills */}
        <mesh position={[-0.58, 0.05, -0.32]} scale={[1.3, 0.55, 1]} castShadow>
          <dodecahedronGeometry args={[0.16, 1]} />
          <meshStandardMaterial color="#375730" roughness={0.9} />
        </mesh>
        <mesh position={[0.56, 0.06, -0.34]} scale={[1.4, 0.65, 1.1]} castShadow>
          <dodecahedronGeometry args={[0.18, 1]} />
          <meshStandardMaterial color="#2f3f2d" roughness={0.9} />
        </mesh>
        {/* Ruined stone pillars near boss */}
        <mesh position={[0.58, 0.12, 0.26]} castShadow>
          <cylinderGeometry args={[0.04, 0.045, 0.19, 8]} />
          <meshStandardMaterial color="#78716c" roughness={0.88} />
        </mesh>
        <MiniTree position={[-0.68, 0.03, 0.34]} scale={1.05} />
        <MiniTree position={[-0.52, 0.06, -0.34]} scale={0.9} />
        <MiniTree position={[0.65, 0.07, -0.32]} scale={1.1} />
      </group>

      {/* 3D Figurines on top of the tactical map */}
      <group ref={knightRef} position={[-0.22, 0.96, 0.02]} rotation={[0, Math.PI / 2, 0]}>
        <HeroFigurine color="#2563eb" accent="#f59e0b" weapon="sword" />
      </group>
      <group ref={archerRef} position={[-0.44, 0.96, 0.24]} rotation={[0, 1.25, 0]}>
        <HeroFigurine color="#15803d" accent="#22c55e" weapon="bow" />
      </group>
      <group ref={mageRef} position={[-0.48, 0.96, -0.22]} rotation={[0, 1.75, 0]}>
        <HeroFigurine color="#991b1b" accent="#fb7185" weapon="orb" />
      </group>
      <group ref={bossRef} position={[0.36, 0.96, -0.04]} rotation={[0, -Math.PI / 2, 0]}>
        <BossFigurine />
      </group>

      {/* Animated Golden Skill Bolt & Tactical Clash Ring */}
      <mesh ref={projectileRef} position={[0, 1.12, 0.1]} visible={false}>
        <sphereGeometry args={[0.032, 10, 10]} />
        <meshBasicMaterial color="#fde047" />
      </mesh>
      <mesh ref={slashRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0.36, 0.972, -0.04]}>
        <ringGeometry args={[0.16, 0.22, 24]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0} />
      </mesh>

      {/* Warm tactical overhead spot glow */}
      <pointLight
        position={[0, 1.65, 0.1]}
        color={isActive ? '#7dd3fc' : '#ffba66'}
        intensity={isActive ? 4.2 : 1.9}
        distance={4.5}
        decay={2}
      />
    </group>
  );
}
