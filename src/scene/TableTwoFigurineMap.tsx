import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLandingStore } from '../store/useLandingStore';
import { createTacticalMapTexture } from './proceduralTextures';
import { AssetModelLoader } from './AssetModelLoader';

export const TABLE_TWO_POS: [number, number, number] = [0.15, 0, -0.35];

/**
 * Miniature carved board-game tabletop piece (~24cm scale figurine on circular brass/stone pedestal).
 * Strictly an inanimate tabletop miniature token on the diorama board (not an NPC character).
 */
function MiniatureBoardPiece({
  color,
  accent,
  emblem,
}: {
  color: string;
  accent: string;
  emblem: 'blade' | 'bow' | 'orb';
}) {
  return (
    <group scale={0.86}>
      <mesh position={[0, 0.018, 0]} castShadow>
        <cylinderGeometry args={[0.088, 0.104, 0.036, 16]} />
        <meshStandardMaterial color="#3b3632" metalness={0.4} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.037, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.088, 0.009, 6, 18]} />
        <meshStandardMaterial color="#d9a441" metalness={0.85} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.125, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.068, 0.18, 10]} />
        <meshStandardMaterial color={color} metalness={0.22} roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.235, 0]} castShadow>
        <octahedronGeometry args={[0.052, 1]} />
        <meshStandardMaterial color={accent} metalness={0.45} roughness={0.38} />
      </mesh>
      {emblem === 'blade' && (
        <mesh position={[0.075, 0.16, 0.03]} rotation={[0.3, 0, -0.3]} castShadow>
          <boxGeometry args={[0.016, 0.18, 0.028]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.2} />
        </mesh>
      )}
      {emblem === 'bow' && (
        <mesh position={[0.07, 0.15, 0.04]} rotation={[0, 0.5, 0]}>
          <torusGeometry args={[0.062, 0.009, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#b45309" roughness={0.65} />
        </mesh>
      )}
      {emblem === 'orb' && (
        <mesh position={[0.075, 0.18, 0.04]}>
          <sphereGeometry args={[0.028, 10, 10]} />
          <meshBasicMaterial color="#67e8f9" />
        </mesh>
      )}
    </group>
  );
}

function BossBoardPiece() {
  return (
    <group scale={0.9}>
      <mesh position={[0, 0.022, 0]} castShadow>
        <cylinderGeometry args={[0.135, 0.155, 0.044, 18]} />
        <meshStandardMaterial color="#23192d" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.044, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.135, 0.01, 6, 20]} />
        <meshStandardMaterial color="#c084fc" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.18, 0]} castShadow>
        <dodecahedronGeometry args={[0.125, 0]} />
        <meshStandardMaterial color="#2f1c42" roughness={0.48} metalness={0.35} />
      </mesh>
      <mesh position={[-0.06, 0.32, 0.01]} rotation={[0.2, 0, 0.45]}>
        <coneGeometry args={[0.024, 0.11, 8]} />
        <meshStandardMaterial color="#c084fc" emissive="#7e22ce" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.06, 0.32, 0.01]} rotation={[0.2, 0, -0.45]}>
        <coneGeometry args={[0.024, 0.11, 8]} />
        <meshStandardMaterial color="#c084fc" emissive="#7e22ce" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

function MiniTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.032, 0]}>
        <cylinderGeometry args={[0.013, 0.019, 0.065, 6]} />
        <meshStandardMaterial color="#4e301b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.095, 0]} castShadow>
        <coneGeometry args={[0.066, 0.11, 7]} />
        <meshStandardMaterial color="#1d4d2c" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.145, 0]} castShadow>
        <coneGeometry args={[0.052, 0.095, 7]} />
        <meshStandardMaterial color="#256137" roughness={0.83} />
      </mesh>
      <mesh position={[0, 0.19, 0]} castShadow>
        <coneGeometry args={[0.036, 0.08, 7]} />
        <meshStandardMaterial color="#2f7543" roughness={0.8} />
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

  const tacticalTex = useMemo(() => createTacticalMapTexture(), []);

  const knightRef = useRef<THREE.Group>(null);
  const archerRef = useRef<THREE.Group>(null);
  const mageRef = useRef<THREE.Group>(null);
  const bossRef = useRef<THREE.Group>(null);
  const slashRingRef = useRef<THREE.Mesh>(null);
  const projectileRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const boardGlowRef = useRef<THREE.Mesh>(null);
  const spotRef = useRef<THREE.PointLight>(null);

  const TABLETOP_Y = 0.84;
  const BOARD_TOP_Y = TABLETOP_Y + 0.055;

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const cycle = (t * 1.35) % (Math.PI * 2);

    if (knightRef.current) {
      const lunge = isActive ? Math.max(0, Math.sin(cycle)) * 0.22 : 0;
      const hop = isActive ? Math.abs(Math.sin(cycle * 2)) * 0.055 : 0;
      knightRef.current.position.x = THREE.MathUtils.damp(knightRef.current.position.x, -0.20 + lunge, 7, delta);
      knightRef.current.position.y = THREE.MathUtils.damp(knightRef.current.position.y, BOARD_TOP_Y + hop, 9, delta);
      knightRef.current.rotation.z = THREE.MathUtils.damp(
        knightRef.current.rotation.z,
        isActive ? -Math.sin(cycle) * 0.15 : 0,
        7,
        delta
      );
    }

    if (archerRef.current) {
      const strafe = isActive ? Math.cos(t * 2.1) * 0.08 : 0;
      archerRef.current.position.z = THREE.MathUtils.damp(archerRef.current.position.z, 0.20 + strafe, 6, delta);
    }

    if (mageRef.current) {
      const floatY = isActive || isHovered ? BOARD_TOP_Y + Math.sin(t * 3.2) * 0.028 : BOARD_TOP_Y;
      mageRef.current.position.y = THREE.MathUtils.damp(mageRef.current.position.y, floatY, 6, delta);
    }

    if (bossRef.current) {
      const recoil = isActive ? Math.max(0, Math.sin(cycle - 0.35)) * 0.08 : 0;
      bossRef.current.position.x = THREE.MathUtils.damp(bossRef.current.position.x, 0.34 + recoil, 8, delta);
      bossRef.current.rotation.z = THREE.MathUtils.damp(
        bossRef.current.rotation.z,
        isActive ? -recoil * 1.6 : 0,
        8,
        delta
      );
    }

    if (projectileRef.current) {
      const prog = (t * 1.1) % 1;
      projectileRef.current.visible = isActive;
      if (isActive) {
        projectileRef.current.position.x = THREE.MathUtils.lerp(-0.40, 0.32, prog);
        projectileRef.current.position.y = BOARD_TOP_Y + 0.14 + Math.sin(prog * Math.PI) * 0.14;
        projectileRef.current.position.z = THREE.MathUtils.lerp(0.20, -0.04, prog);
      }
    }

    if (slashRingRef.current) {
      const mat = slashRingRef.current.material as THREE.MeshBasicMaterial;
      const pulse = isActive ? 0.35 + Math.abs(Math.sin(cycle)) * 0.45 : isHovered ? 0.22 : 0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, pulse, 6, delta);
      const s = 0.85 + Math.abs(Math.sin(cycle)) * 0.32;
      slashRingRef.current.scale.set(s, s, 1);
    }

    if (auraRef.current) {
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = isActive ? 0.46 : isHovered ? 0.28 : 0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 7, delta);
    }

    if (boardGlowRef.current) {
      const mat = boardGlowRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = isActive ? 0.38 : isHovered ? 0.22 : 0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 7, delta);
    }

    if (spotRef.current) {
      const targetInt = isActive ? 5.6 : isHovered ? 3.8 : 2.1;
      spotRef.current.intensity = THREE.MathUtils.damp(spotRef.current.intensity, targetInt, 6, delta);
    }
  });

  return (
    <group
      position={TABLE_TWO_POS}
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
      {/* Subtle Floor & Board Rim Hover / Active Glow */}
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <ringGeometry args={[1.38, 1.66, 48]} />
        <meshBasicMaterial color="#67e8f9" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={boardGlowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, TABLETOP_Y + 0.004, 0]}>
        <planeGeometry args={[1.66, 1.04]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Real Meshy Carved Long Oak War Table + 4 Carved Oak Chairs Grounded at Y = 0 */}
      <AssetModelLoader
        url="./models/tavern_table_long.glb"
        rotation={[0, Math.PI / 2, 0]}
        targetHeightMeters={0.84}
      />
      <AssetModelLoader
        url="./models/tavern_chair.glb"
        position={[-0.58, 0, 0.96]}
        rotation={[0, Math.PI, 0]}
        targetHeightMeters={0.96}
      />
      <AssetModelLoader
        url="./models/tavern_chair.glb"
        position={[0.58, 0, 0.96]}
        rotation={[0, Math.PI, 0]}
        targetHeightMeters={0.96}
      />
      <AssetModelLoader
        url="./models/tavern_chair.glb"
        position={[-0.58, 0, -0.96]}
        rotation={[0, 0, 0]}
        targetHeightMeters={0.96}
      />
      <AssetModelLoader
        url="./models/tavern_chair.glb"
        position={[0.58, 0, -0.96]}
        rotation={[0, 0, 0]}
        targetHeightMeters={0.96}
      />

      {/* Corner Ale Tankard & Brass Candlestick on the War Table */}
      <AssetModelLoader
        url="./models/ale_tankard.glb"
        position={[-0.96, TABLETOP_Y, 0.36]}
        rotation={[0, 0.4, 0]}
        targetHeightMeters={0.21}
      />
      <AssetModelLoader
        url="./models/tavern_candlestick.glb"
        position={[0.96, TABLETOP_Y, -0.36]}
        rotation={[0, -0.5, 0]}
        targetHeightMeters={0.27}
      />

      {/* Raised 3D Relief Tactical Diorama Board */}
      <group position={[0, TABLETOP_Y + 0.025, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.56, 0.048, 0.96]} />
          <meshStandardMaterial color="#4e321b" roughness={0.74} />
        </mesh>
        <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1.46, 0.86]} />
          <meshStandardMaterial map={tacticalTex} roughness={0.75} />
        </mesh>

        {/* Sculpted Stone Arch Bridge with Side Parapets, Craggy Hills, Ruins & Pine Trees */}
        <group position={[0.02, 0.048, 0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.30, 0.034, 0.20]} />
            <meshStandardMaterial color="#857f74" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.026, -0.092]} castShadow>
            <boxGeometry args={[0.31, 0.024, 0.022]} />
            <meshStandardMaterial color="#6e685e" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.026, 0.092]} castShadow>
            <boxGeometry args={[0.31, 0.024, 0.022]} />
            <meshStandardMaterial color="#6e685e" roughness={0.88} />
          </mesh>
        </group>
        <mesh position={[-0.48, 0.048, -0.25]} scale={[1.25, 0.52, 0.95]} castShadow>
          <dodecahedronGeometry args={[0.14, 1]} />
          <meshStandardMaterial color="#375730" roughness={0.9} />
        </mesh>
        <mesh position={[0.48, 0.055, -0.26]} scale={[1.3, 0.6, 1.0]} castShadow>
          <dodecahedronGeometry args={[0.15, 1]} />
          <meshStandardMaterial color="#2f3f2d" roughness={0.9} />
        </mesh>
        <mesh position={[0.48, 0.11, 0.20]} castShadow>
          <cylinderGeometry args={[0.035, 0.04, 0.17, 8]} />
          <meshStandardMaterial color="#78716c" roughness={0.88} />
        </mesh>
        <MiniTree position={[-0.56, 0.03, 0.26]} scale={1.0} />
        <MiniTree position={[-0.44, 0.055, -0.27]} scale={0.88} />
        <MiniTree position={[0.55, 0.06, -0.25]} scale={1.02} />
      </group>

      {/* Tabletop Miniature Board Pieces */}
      <group ref={knightRef} position={[-0.20, BOARD_TOP_Y, 0.02]} rotation={[0, Math.PI / 2, 0]}>
        <MiniatureBoardPiece color="#2563eb" accent="#f59e0b" emblem="blade" />
      </group>
      <group ref={archerRef} position={[-0.40, BOARD_TOP_Y, 0.20]} rotation={[0, 1.25, 0]}>
        <MiniatureBoardPiece color="#15803d" accent="#22c55e" emblem="bow" />
      </group>
      <group ref={mageRef} position={[-0.42, BOARD_TOP_Y, -0.18]} rotation={[0, 1.75, 0]}>
        <MiniatureBoardPiece color="#991b1b" accent="#fb7185" emblem="orb" />
      </group>
      <group ref={bossRef} position={[0.34, BOARD_TOP_Y, -0.04]} rotation={[0, -Math.PI / 2, 0]}>
        <BossBoardPiece />
      </group>

      {/* Animated Golden Skill Bolt & Tactical Clash Ring */}
      <mesh ref={projectileRef} position={[0, BOARD_TOP_Y + 0.14, 0.1]} visible={false}>
        <sphereGeometry args={[0.028, 10, 10]} />
        <meshBasicMaterial color="#fde047" />
      </mesh>
      <mesh ref={slashRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0.34, BOARD_TOP_Y + 0.008, -0.04]}>
        <ringGeometry args={[0.14, 0.20, 24]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0} />
      </mesh>

      <pointLight
        ref={spotRef}
        position={[0, TABLETOP_Y + 0.72, 0.08]}
        color={isActive || isHovered ? '#7dd3fc' : '#ffba66'}
        intensity={2.1}
        distance={4.8}
        decay={2}
      />
    </group>
  );
}
