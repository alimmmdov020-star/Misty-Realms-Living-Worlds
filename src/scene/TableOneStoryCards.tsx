import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLandingStore } from '../store/useLandingStore';
import { createSimpleMapTexture } from './proceduralTextures';
import { DEFAULT_SKILL_CARDS } from '../engine/starterSkills';
import { getEnchantedCardBackTexture, getEnchantedCardTexture } from './enchantedCardTexture';
import { AssetModelLoader } from './AssetModelLoader';

export const TABLE_ONE_POS: [number, number, number] = [-3.80, 0, 1.85];

/** Lightweight procedural chair kept for SeatedTableOneScene (Table 1 seated POV workspace). */
export function TavernChair({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.07, 0.5]} />
        <meshStandardMaterial color="#4e2e1b" roughness={0.8} />
      </mesh>
      {(
        [
          [-0.21, 0.24, -0.2],
          [0.21, 0.24, -0.2],
          [-0.21, 0.24, 0.2],
          [0.21, 0.24, 0.2],
        ] as [number, number, number][]
      ).map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} castShadow>
          <cylinderGeometry args={[0.032, 0.026, 0.48, 8]} />
          <meshStandardMaterial color="#361f11" roughness={0.85} />
        </mesh>
      ))}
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
    </group>
  );
}

function SlidingMeshyChair({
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
      <AssetModelLoader url="./models/tavern_chair.glb" targetHeightMeters={0.96} />
    </group>
  );
}

export function TableOneStoryCards() {
  const language = useLandingStore((s) => s.language);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const cardsEnabled = useLandingStore((s) => s.mechanics.cardsEnabled);
  const selectMode = useLandingStore((s) => s.selectMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);

  const isActive = selectedMode === 'story-cards';
  const isHovered = hoveredMode === 'story-cards';

  const mapTex = useMemo(() => createSimpleMapTexture(), []);
  const cardBackTex = useMemo(() => getEnchantedCardBackTexture(4), []);
  const showcaseCardTextures = useMemo(
    () =>
      [DEFAULT_SKILL_CARDS[2], DEFAULT_SKILL_CARDS[0], DEFAULT_SKILL_CARDS[19]].map((card) =>
        getEnchantedCardTexture(
          {
            id: `showcase-${card.id}`,
            rarity: card.rarity,
            type: card.type,
            title: card.title[language],
            levelLabel: card.levelLabel[language],
            artUrl: card.artUrl,
            traits: card.traits[language],
            quantity: card.quantity,
            accentColor: card.skillAccentColor,
          },
          4
        )
      ),
    [language]
  );
  const [cardLeftTex, cardCenterTex, cardRightTex] = showcaseCardTextures;

  const cardsGroupRef = useRef<THREE.Group>(null);
  const card1Ref = useRef<THREE.Mesh>(null);
  const card2Ref = useRef<THREE.Mesh>(null);
  const card3Ref = useRef<THREE.Mesh>(null);
  const d20Ref = useRef<THREE.Mesh>(null);
  const customDieRef = useRef<THREE.Mesh>(null);
  const compassNeedleRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const rimGlowRef = useRef<THREE.Mesh>(null);
  const tableLightRef = useRef<THREE.PointLight>(null);

  const TABLETOP_Y = 0.835;

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    if (cardsGroupRef.current) {
      const targetScale = cardsEnabled ? 1 : 0.01;
      const s = THREE.MathUtils.damp(cardsGroupRef.current.scale.x, targetScale, 7, delta);
      cardsGroupRef.current.scale.setScalar(s);

      const targetY = isActive
        ? TABLETOP_Y + 0.30 + Math.sin(t * 2.6) * 0.04
        : isHovered
          ? TABLETOP_Y + 0.14 + Math.sin(t * 2.4) * 0.02
          : TABLETOP_Y + 0.012;
      const targetPitch = isActive ? -0.58 : isHovered ? -0.95 : -Math.PI / 2;
      cardsGroupRef.current.position.y = THREE.MathUtils.damp(cardsGroupRef.current.position.y, targetY, 5.5, delta);
      cardsGroupRef.current.rotation.x = THREE.MathUtils.damp(cardsGroupRef.current.rotation.x, targetPitch, 5.5, delta);
      cardsGroupRef.current.rotation.y = THREE.MathUtils.damp(
        cardsGroupRef.current.rotation.y,
        isActive ? Math.sin(t * 1.4) * 0.12 : 0,
        5,
        delta
      );
    }

    if (card1Ref.current && card2Ref.current && card3Ref.current) {
      const spread = isActive ? 0.24 + Math.sin(t * 2.4) * 0.02 : isHovered ? 0.17 : 0.10;
      const fanRot = isActive ? 0.24 : isHovered ? 0.15 : 0.07;
      card1Ref.current.position.x = THREE.MathUtils.damp(card1Ref.current.position.x, -spread, 6, delta);
      card1Ref.current.rotation.z = THREE.MathUtils.damp(card1Ref.current.rotation.z, fanRot, 6, delta);

      card2Ref.current.position.y = THREE.MathUtils.damp(
        card2Ref.current.position.y,
        isActive ? 0.045 + Math.cos(t * 3.2) * 0.02 : 0.004,
        6,
        delta
      );

      card3Ref.current.position.x = THREE.MathUtils.damp(card3Ref.current.position.x, spread, 6, delta);
      card3Ref.current.rotation.z = THREE.MathUtils.damp(card3Ref.current.rotation.z, -fanRot, 6, delta);
    }

    if (d20Ref.current) {
      const targetX = isActive ? -0.10 + Math.sin(t * 1.9) * 0.18 : -0.18;
      const targetZ = isActive ? -0.02 + Math.cos(t * 1.5) * 0.12 : -0.06;
      const bounceY = isActive
        ? TABLETOP_Y + 0.055 + Math.abs(Math.sin(t * 3.8)) * 0.055
        : TABLETOP_Y + 0.052;
      d20Ref.current.position.x = THREE.MathUtils.damp(d20Ref.current.position.x, targetX, 5, delta);
      d20Ref.current.position.z = THREE.MathUtils.damp(d20Ref.current.position.z, targetZ, 5, delta);
      d20Ref.current.position.y = THREE.MathUtils.damp(d20Ref.current.position.y, bounceY, 8, delta);
      if (isActive || isHovered) {
        d20Ref.current.rotation.x += delta * (isActive ? 2.6 : 0.9);
        d20Ref.current.rotation.z += delta * (isActive ? 2.0 : 0.7);
      }
    }

    if (customDieRef.current && (isActive || isHovered)) {
      customDieRef.current.rotation.y += delta * 1.9;
      customDieRef.current.rotation.x = Math.sin(t * 2.4) * 0.4;
    }

    if (compassNeedleRef.current) {
      const targetAngle = isActive ? t * 1.8 : isHovered ? Math.sin(t * 2.2) * 0.8 : 0.6;
      compassNeedleRef.current.rotation.y = THREE.MathUtils.damp(
        compassNeedleRef.current.rotation.y,
        targetAngle,
        4,
        delta
      );
    }

    if (auraRef.current) {
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      const targetOpacity = isActive ? 0.48 : isHovered ? 0.30 : 0.0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 7, delta);
    }

    if (rimGlowRef.current) {
      const mat = rimGlowRef.current.material as THREE.MeshBasicMaterial;
      const targetOpacity = isActive ? 0.42 : isHovered ? 0.26 : 0.0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 7, delta);
    }

    if (tableLightRef.current) {
      const flicker = 1 + Math.sin(t * 11.3) * 0.07 + Math.cos(t * 17.1) * 0.04;
      const baseInt = isActive ? 5.2 : isHovered ? 3.6 : 1.85;
      tableLightRef.current.intensity = THREE.MathUtils.damp(
        tableLightRef.current.intensity,
        baseInt * flicker,
        7,
        delta
      );
    }
  });

  return (
    <group
      position={TABLE_ONE_POS}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        selectMode('story-cards');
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
      {/* Subtle Golden Floor & Tabletop Hover / Selection Aura */}
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <ringGeometry args={[1.18, 1.46, 44]} />
        <meshBasicMaterial color="#f6b95e" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={rimGlowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, TABLETOP_Y + 0.003, 0]}>
        <ringGeometry args={[0.72, 0.86, 40]} />
        <meshBasicMaterial color="#ffd584" transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Real Meshy Round Oak Tavern Table + 4 Carved Oak Chairs (Zero NPCs!) */}
      <AssetModelLoader url="./models/tavern_table_round.glb" targetHeightMeters={0.835} />
      <SlidingMeshyChair position={[0, 0, -1.16]} rotationY={0} />
      <SlidingMeshyChair position={[-1.16, 0, 0]} rotationY={Math.PI / 2} />
      <SlidingMeshyChair position={[1.16, 0, 0]} rotationY={-Math.PI / 2} />
      <SlidingMeshyChair
        position={[0.14, 0, 1.18]}
        rotationY={Math.PI + 0.12}
        slideOffset={isActive ? 0.22 : isHovered ? 0.08 : 0}
      />

      {/* Unrolled Story Parchment Map in Table Center */}
      <group position={[-0.03, TABLETOP_Y + 0.008, -0.06]}>
        <mesh rotation={[-Math.PI / 2, 0, 0.04]} receiveShadow>
          <planeGeometry args={[0.92, 0.66]} />
          <meshStandardMaterial map={mapTex} roughness={0.84} />
        </mesh>
        <mesh position={[-0.46, 0.018, 0]} rotation={[Math.PI / 2, 0, 0.04]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.68, 12]} />
          <meshStandardMaterial color="#d8b980" roughness={0.76} />
        </mesh>
        <mesh position={[0.46, 0.018, 0]} rotation={[Math.PI / 2, 0, 0.04]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.68, 12]} />
          <meshStandardMaterial color="#d8b980" roughness={0.76} />
        </mesh>
      </group>

      {/* Character Sheet Folios at Each Seat */}
      {(
        [
          [0, TABLETOP_Y + 0.01, -0.58, 0],
          [-0.60, TABLETOP_Y + 0.01, -0.02, Math.PI / 2],
          [0.60, TABLETOP_Y + 0.01, -0.04, -Math.PI / 2],
        ] as [number, number, number, number][]
      ).map(([fx, fy, fz, frot], idx) => (
        <mesh key={idx} position={[fx, fy, fz]} rotation={[-Math.PI / 2, 0, frot]} receiveShadow>
          <planeGeometry args={[0.26, 0.19]} />
          <meshStandardMaterial
            color="#e7cfa1"
            emissive={!cardsEnabled ? '#f59e0b' : '#000000'}
            emissiveIntensity={!cardsEnabled ? 0.35 : 0}
            roughness={0.85}
          />
        </mesh>
      ))}

      {/* Brass Compass */}
      <group position={[-0.36, TABLETOP_Y + 0.018, 0.22]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.068, 0.074, 0.024, 16]} />
          <meshStandardMaterial color="#c9973f" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh ref={compassNeedleRef} position={[0, 0.018, 0]}>
          <boxGeometry args={[0.09, 0.007, 0.014]} />
          <meshStandardMaterial color="#b91c1c" emissive="#ef4444" emissiveIntensity={0.45} />
        </mesh>
      </group>

      {/* 3 Enchanted Tabletop Skill Cards (levitate & fan on hover/click) */}
      <group ref={cardsGroupRef} position={[0.16, TABLETOP_Y + 0.014, 0.36]} rotation={[-Math.PI / 2, 0, 0]}>
        {[
          { ref: card1Ref, pos: [-0.10, 0, 0] as [number, number, number], tex: cardLeftTex, edge: '#fb923c' },
          { ref: card2Ref, pos: [0, 0.004, 0.01] as [number, number, number], tex: cardCenterTex, edge: '#67e8f9' },
          { ref: card3Ref, pos: [0.10, 0.002, 0.005] as [number, number, number], tex: cardRightTex, edge: '#f0abfc' },
        ].map((c, idx) => (
          <mesh key={idx} ref={c.ref} position={c.pos} castShadow>
            <boxGeometry args={[0.19, 0.285, 0.007]} />
            <meshStandardMaterial attach="material-0" color={c.edge} metalness={0.7} roughness={0.32} />
            <meshStandardMaterial attach="material-1" color={c.edge} metalness={0.7} roughness={0.32} />
            <meshStandardMaterial attach="material-2" color={c.edge} metalness={0.7} roughness={0.32} />
            <meshStandardMaterial attach="material-3" color={c.edge} metalness={0.7} roughness={0.32} />
            <meshStandardMaterial
              attach="material-4"
              map={c.tex}
              emissive="#fff4e0"
              emissiveMap={c.tex}
              emissiveIntensity={isActive || isHovered ? 0.36 : 0.20}
              roughness={0.38}
            />
            <meshStandardMaterial attach="material-5" map={cardBackTex} roughness={0.48} />
          </mesh>
        ))}
      </group>

      {/* D20 & Custom D12 Dice */}
      <mesh ref={d20Ref} position={[-0.18, TABLETOP_Y + 0.052, -0.06]} castShadow>
        <icosahedronGeometry args={[0.052, 0]} />
        <meshStandardMaterial
          color="#b91c1c"
          emissive={isActive || isHovered ? '#f59e0b' : '#450a0a'}
          emissiveIntensity={isActive ? 0.65 : isHovered ? 0.35 : 0.15}
          metalness={0.35}
          roughness={0.3}
        />
      </mesh>
      <mesh ref={customDieRef} position={[0.10, TABLETOP_Y + 0.044, 0.08]} castShadow>
        <dodecahedronGeometry args={[0.044, 0]} />
        <meshStandardMaterial color="#d97706" metalness={0.45} roughness={0.28} />
      </mesh>

      {/* Real Meshy Ale Tankard, Jeweled Chalice, Ancient Scroll & Brass Candlestick on Table 1 */}
      <AssetModelLoader
        url="./models/ale_tankard.glb"
        position={[-0.46, TABLETOP_Y, -0.34]}
        rotation={[0, 0.65, 0]}
        targetHeightMeters={0.21}
      />
      <AssetModelLoader
        url="./models/tavern_candlestick.glb"
        position={[0.46, TABLETOP_Y, -0.34]}
        rotation={[0, -0.4, 0]}
        targetHeightMeters={0.26}
      />
      <AssetModelLoader
        url="./models/external/prop_jeweled_chalice.glb"
        position={[0.48, TABLETOP_Y, 0.18]}
        rotation={[0, -0.8, 0]}
        targetHeightMeters={0.20}
      />
      <AssetModelLoader
        url="./models/external/prop_ancient_scroll.glb"
        position={[-0.44, TABLETOP_Y, 0.34]}
        rotation={[0, 0.48, 0]}
        targetHeightMeters={0.11}
      />

      <pointLight
        ref={tableLightRef}
        position={[0.32, TABLETOP_Y + 0.42, -0.18]}
        color="#ffb347"
        intensity={1.85}
        distance={4.4}
        decay={2}
      />
    </group>
  );
}
