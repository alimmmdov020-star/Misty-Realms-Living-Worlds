import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLandingStore } from '../store/useLandingStore';
import { createCardTexture, createSimpleMapTexture, createWoodPlankTexture } from './proceduralTextures';

export function TavernChair({
  position,
  rotationY = 0,
  slideOffset = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
  slideOffset?: number;
}) {
  const chairRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!chairRef.current) return;
    const targetZ = position[2] + Math.cos(rotationY) * slideOffset;
    const targetX = position[0] + Math.sin(rotationY) * slideOffset;
    chairRef.current.position.x = THREE.MathUtils.damp(chairRef.current.position.x, targetX, 5, delta);
    chairRef.current.position.z = THREE.MathUtils.damp(chairRef.current.position.z, targetZ, 5, delta);
  });

  return (
    <group ref={chairRef} position={position} rotation={[0, rotationY, 0]}>
      {/* Seat */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.07, 0.5]} />
        <meshStandardMaterial color="#4e2e1b" roughness={0.8} />
      </mesh>
      {/* 4 Legs */}
      {[
        [-0.21, 0.24, -0.2],
        [0.21, 0.24, -0.2],
        [-0.21, 0.24, 0.2],
        [0.21, 0.24, 0.2],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} castShadow>
          <cylinderGeometry args={[0.032, 0.026, 0.48, 8]} />
          <meshStandardMaterial color="#361f11" roughness={0.85} />
        </mesh>
      ))}
      {/* Carved Backrest */}
      <mesh position={[-0.21, 0.82, -0.21]} castShadow>
        <cylinderGeometry args={[0.032, 0.03, 0.68, 8]} />
        <meshStandardMaterial color="#361f11" roughness={0.85} />
      </mesh>
      <mesh position={[0.21, 0.82, -0.21]} castShadow>
        <cylinderGeometry args={[0.032, 0.03, 0.68, 8]} />
        <meshStandardMaterial color="#361f11" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.98, -0.21]} castShadow>
        <boxGeometry args={[0.5, 0.14, 0.05]} />
        <meshStandardMaterial color="#58341e" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.75, -0.21]} castShadow>
        <boxGeometry args={[0.44, 0.1, 0.04]} />
        <meshStandardMaterial color="#4c2c19" roughness={0.8} />
      </mesh>
    </group>
  );
}

export function TableOneStoryCards() {
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const toggleMode = useLandingStore((s) => s.toggleMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);

  const isActive = selectedMode === 'story-cards';
  const isHovered = hoveredMode === 'story-cards';

  const woodTex = useMemo(() => createWoodPlankTexture(2, 2), []);
  const mapTex = useMemo(() => createSimpleMapTexture(), []);
  const cardWeaponTex = useMemo(() => createCardTexture('weapon'), []);
  const cardAbilityTex = useMemo(() => createCardTexture('ability'), []);
  const cardArtifactTex = useMemo(() => createCardTexture('artifact'), []);

  const cardsGroupRef = useRef<THREE.Group>(null);
  const card1Ref = useRef<THREE.Mesh>(null);
  const card2Ref = useRef<THREE.Mesh>(null);
  const card3Ref = useRef<THREE.Mesh>(null);
  const d20Ref = useRef<THREE.Mesh>(null);
  const customDieRef = useRef<THREE.Mesh>(null);
  const compassNeedleRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    // Animate 1-2+ key objects on Table 1 when selected!
    // 1) Tactile Cards rise up, fan out & hover dynamically
    if (cardsGroupRef.current) {
      const targetY = isActive ? 1.18 + Math.sin(t * 2.6) * 0.045 : 0.915;
      const targetPitch = isActive ? -0.58 : -Math.PI / 2;
      cardsGroupRef.current.position.y = THREE.MathUtils.damp(cardsGroupRef.current.position.y, targetY, 5.5, delta);
      cardsGroupRef.current.rotation.x = THREE.MathUtils.damp(cardsGroupRef.current.rotation.x, targetPitch, 5.5, delta);
    }
    if (card1Ref.current && card2Ref.current && card3Ref.current) {
      const spread = isActive ? 0.24 : 0.11;
      const fanRot = isActive ? 0.24 : 0.08;
      card1Ref.current.position.x = THREE.MathUtils.damp(card1Ref.current.position.x, -spread, 6, delta);
      card1Ref.current.rotation.z = THREE.MathUtils.damp(card1Ref.current.rotation.z, fanRot, 6, delta);

      card2Ref.current.position.y = THREE.MathUtils.damp(
        card2Ref.current.position.y,
        isActive ? 0.04 + Math.sin(t * 3.2) * 0.02 : 0.004,
        6,
        delta
      );

      card3Ref.current.position.x = THREE.MathUtils.damp(card3Ref.current.position.x, spread, 6, delta);
      card3Ref.current.rotation.z = THREE.MathUtils.damp(card3Ref.current.rotation.z, -fanRot, 6, delta);
    }

    // 2) D20 & custom die roll across the simple parchment map when selected
    if (d20Ref.current) {
      const targetX = isActive ? -0.15 + Math.sin(t * 1.9) * 0.22 : -0.24;
      const targetZ = isActive ? -0.04 + Math.cos(t * 1.5) * 0.14 : -0.08;
      const bounceY = isActive ? 0.96 + Math.abs(Math.sin(t * 3.8)) * 0.07 : 0.955;
      d20Ref.current.position.x = THREE.MathUtils.damp(d20Ref.current.position.x, targetX, 5, delta);
      d20Ref.current.position.z = THREE.MathUtils.damp(d20Ref.current.position.z, targetZ, 5, delta);
      d20Ref.current.position.y = THREE.MathUtils.damp(d20Ref.current.position.y, bounceY, 8, delta);
      if (isActive) {
        d20Ref.current.rotation.x += delta * 2.6;
        d20Ref.current.rotation.z += delta * 2.1;
      }
    }

    if (customDieRef.current && isActive) {
      customDieRef.current.rotation.y += delta * 1.8;
      customDieRef.current.rotation.x = Math.sin(t * 2.4) * 0.4;
    }

    // 3) Compass needle turns on the map
    if (compassNeedleRef.current) {
      const targetAngle = isActive ? t * 1.8 : 0.6;
      compassNeedleRef.current.rotation.y = THREE.MathUtils.damp(
        compassNeedleRef.current.rotation.y,
        targetAngle,
        4,
        delta
      );
    }

    if (auraRef.current) {
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      const targetOpacity = isActive ? 0.36 : isHovered ? 0.2 : 0.0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 6, delta);
    }
  });

  return (
    <group
      position={[-2.6, 0, 0.6]}
      onClick={(e) => {
        e.stopPropagation();
        toggleMode('story-cards');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredMode('story-cards');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHoveredMode(null);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Subtle selection floor halo */}
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[1.32, 1.52, 40]} />
        <meshBasicMaterial color="#f6b95e" transparent opacity={0} />
      </mesh>

      {/* Round heavy oak tabletop */}
      <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.22, 1.25, 0.09, 28]} />
        <meshStandardMaterial map={woodTex} roughness={0.74} />
      </mesh>
      {/* Iron rim around table */}
      <mesh position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.24, 0.025, 8, 32]} />
        <meshStandardMaterial color="#2a2d35" metalness={0.78} roughness={0.35} />
      </mesh>
      {/* Central pedestal & legs */}
      <mesh position={[0, 0.43, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.32, 0.82, 12]} />
        <meshStandardMaterial color="#382012" roughness={0.85} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.48, 0.08, Math.sin(a) * 0.48]} rotation={[0, -a, 0]} castShadow>
            <boxGeometry args={[0.7, 0.12, 0.16]} />
            <meshStandardMaterial color="#2f1a0e" roughness={0.88} />
          </mesh>
        );
      })}

      {/* 4 Chairs around Table 1 ("1-də sadə xəritə və oturacaqlar") */}
      <TavernChair position={[0, 0, -1.55]} rotationY={0} />
      <TavernChair position={[-1.55, 0, 0]} rotationY={Math.PI / 2} />
      <TavernChair position={[1.52, 0, -0.05]} rotationY={-Math.PI / 2} />
      <TavernChair
        position={[0.15, 0, 1.58]}
        rotationY={Math.PI + 0.12}
        slideOffset={isActive ? -0.14 : 0}
      />

      {/* Simple / Interactive Parchment Map spread in the center */}
      <group position={[-0.04, 0.91, -0.05]}>
        <mesh rotation={[-Math.PI / 2, 0, 0.04]} receiveShadow>
          <planeGeometry args={[1.28, 0.94]} />
          <meshStandardMaterial map={mapTex} roughness={0.85} />
        </mesh>
        {/* Rolled parchment scroll edges */}
        <mesh position={[-0.64, 0.022, 0]} rotation={[Math.PI / 2, 0, 0.04]} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.96, 12]} />
          <meshStandardMaterial color="#d8b980" roughness={0.78} />
        </mesh>
        <mesh position={[0.64, 0.022, 0]} rotation={[Math.PI / 2, 0, 0.04]} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.96, 12]} />
          <meshStandardMaterial color="#d8b980" roughness={0.78} />
        </mesh>
      </group>

      {/* Brass Compass on corner of map */}
      <group position={[-0.48, 0.925, 0.28]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.09, 0.095, 0.03, 16]} />
          <meshStandardMaterial color="#c9973f" metalness={0.8} roughness={0.28} />
        </mesh>
        <mesh ref={compassNeedleRef} position={[0, 0.022, 0]}>
          <boxGeometry args={[0.12, 0.008, 0.018]} />
          <meshStandardMaterial color="#b91c1c" emissive="#ef4444" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Secret wax-sealed DM paper scroll */}
      <group position={[-0.55, 0.93, -0.44]} rotation={[0, 0.45, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.038, 0.038, 0.36, 12]} />
          <meshStandardMaterial color="#e5cca1" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.032, 0.02]}>
          <cylinderGeometry args={[0.032, 0.034, 0.018, 12]} />
          <meshStandardMaterial color="#991b1b" roughness={0.45} />
        </mesh>
      </group>

      {/* 3 Illustrated Skill / Weapon / Artifact Cards */}
      <group ref={cardsGroupRef} position={[0.36, 0.915, 0.46]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh ref={card1Ref} position={[-0.11, 0, 0]} castShadow>
          <boxGeometry args={[0.22, 0.33, 0.008]} />
          <meshStandardMaterial map={cardWeaponTex} roughness={0.45} />
        </mesh>
        <mesh ref={card2Ref} position={[0, 0.004, 0.01]} castShadow>
          <boxGeometry args={[0.22, 0.33, 0.008]} />
          <meshStandardMaterial map={cardAbilityTex} roughness={0.45} />
        </mesh>
        <mesh ref={card3Ref} position={[0.11, 0.002, 0.005]} castShadow>
          <boxGeometry args={[0.22, 0.33, 0.008]} />
          <meshStandardMaterial map={cardArtifactTex} roughness={0.45} />
        </mesh>
      </group>

      {/* D20 & Custom Rune Die */}
      <mesh ref={d20Ref} position={[-0.24, 0.955, -0.08]} castShadow>
        <icosahedronGeometry args={[0.062, 0]} />
        <meshStandardMaterial
          color="#b91c1c"
          emissive={isActive ? '#f59e0b' : '#450a0a'}
          emissiveIntensity={isActive ? 0.55 : 0.15}
          metalness={0.35}
          roughness={0.3}
        />
      </mesh>
      <mesh ref={customDieRef} position={[0.14, 0.95, 0.12]} castShadow>
        <dodecahedronGeometry args={[0.052, 0]} />
        <meshStandardMaterial color="#d97706" metalness={0.45} roughness={0.28} />
      </mesh>

      {/* Brass Candlestick + Warm Candle Light + Ale Tankard */}
      <group position={[0.68, 0.91, -0.38]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.09, 0.08, 12]} />
          <meshStandardMaterial color="#b88938" metalness={0.75} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.036, 0.2, 10]} />
          <meshStandardMaterial color="#f5e6c8" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <coneGeometry args={[0.025, 0.075, 8]} />
          <meshBasicMaterial color="#ffcc5c" />
        </mesh>
        <pointLight
          position={[0, 0.36, 0]}
          color="#ffae42"
          intensity={isActive ? 3.4 : 1.7}
          distance={4.2}
          decay={2}
        />
      </group>

      {/* Wooden Ale Tankard */}
      <group position={[0.78, 0.91, 0.14]}>
        <mesh position={[0, 0.11, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.095, 0.22, 12]} />
          <meshStandardMaterial color="#58331c" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.03, 12]} />
          <meshStandardMaterial color="#f7eed7" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}
