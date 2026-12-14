import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLandingStore } from '../store/useLandingStore';
import { createSimpleMapTexture, createWoodPlankTexture } from './proceduralTextures';
import { DEFAULT_SKILL_CARDS } from '../engine/starterSkills';
import { getEnchantedCardBackTexture, getEnchantedCardTexture } from './enchantedCardTexture';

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
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.07, 0.5]} />
        <meshStandardMaterial color="#4e2e1b" roughness={0.8} />
      </mesh>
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

/**
 * Stylized seated adventurer gathered around the tavern table,
 * looking at companions and reacting during banter.
 */
export function SeatedAdventurer({
  position,
  rotationY = 0,
  tunicColor,
  cloakColor,
  hatKind,
  talkPhase = 0,
  isActive = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  tunicColor: string;
  cloakColor: string;
  hatKind: 'hood' | 'plume' | 'circlet';
  talkPhase?: number;
  isActive?: boolean;
}) {
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime() + talkPhase;
    // Characters look back and forth at each other across the table ("bir-birinə baxır mırt səhnə")
    if (headRef.current) {
      const lookYaw = Math.sin(t * 0.95) * (isActive ? 0.34 : 0.2);
      const talkNod = Math.sin(t * 3.8) * (isActive ? 0.08 : 0.03);
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, lookYaw, 5, delta);
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, talkNod + 0.08, 5, delta);
    }
    if (torsoRef.current) {
      const lean = isActive ? 0.12 + Math.sin(t * 1.6) * 0.04 : 0.04;
      torsoRef.current.rotation.x = THREE.MathUtils.damp(torsoRef.current.rotation.x, lean, 4, delta);
    }
    if (rightArmRef.current) {
      const gesture = isActive ? -0.75 + Math.sin(t * 3.1) * 0.22 : -0.55;
      rightArmRef.current.rotation.x = THREE.MathUtils.damp(rightArmRef.current.rotation.x, gesture, 5, delta);
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Seated thighs & lower legs on chair */}
      <mesh position={[-0.1, 0.54, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.075, 0.22, 6, 8]} />
        <meshStandardMaterial color="#2a1f1a" roughness={0.85} />
      </mesh>
      <mesh position={[0.1, 0.54, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.075, 0.22, 6, 8]} />
        <meshStandardMaterial color="#2a1f1a" roughness={0.85} />
      </mesh>

      {/* Torso & shoulders leaning toward table */}
      <group ref={torsoRef} position={[0, 0.62, -0.02]}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.21, 0.48, 12]} />
          <meshStandardMaterial color={tunicColor} roughness={0.72} />
        </mesh>
        {/* Shoulder mantle */}
        <mesh position={[0, 0.42, -0.02]} castShadow>
          <cylinderGeometry args={[0.22, 0.24, 0.12, 12]} />
          <meshStandardMaterial color={cloakColor} roughness={0.68} />
        </mesh>

        {/* Left & Right gesturing arms resting toward table */}
        <mesh position={[-0.22, 0.3, 0.14]} rotation={[-0.6, 0, 0.22]} castShadow>
          <capsuleGeometry args={[0.055, 0.24, 6, 8]} />
          <meshStandardMaterial color={tunicColor} roughness={0.75} />
        </mesh>
        <mesh ref={rightArmRef} position={[0.22, 0.3, 0.16]} rotation={[-0.65, 0, -0.22]} castShadow>
          <capsuleGeometry args={[0.055, 0.25, 6, 8]} />
          <meshStandardMaterial color={tunicColor} roughness={0.75} />
        </mesh>

        {/* Expressive stylized head */}
        <group ref={headRef} position={[0, 0.63, 0.02]}>
          <mesh castShadow>
            <sphereGeometry args={[0.155, 16, 16]} />
            <meshStandardMaterial color="#eec49a" roughness={0.68} />
          </mesh>
          {/* Eyes */}
          <mesh position={[-0.052, 0.02, 0.138]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshBasicMaterial color="#1f1712" />
          </mesh>
          <mesh position={[0.052, 0.02, 0.138]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshBasicMaterial color="#1f1712" />
          </mesh>

          {hatKind === 'hood' && (
            <mesh position={[0, 0.07, -0.02]} rotation={[-0.18, 0, 0]} castShadow>
              <coneGeometry args={[0.175, 0.24, 12]} />
              <meshStandardMaterial color={cloakColor} roughness={0.72} />
            </mesh>
          )}
          {hatKind === 'plume' && (
            <group>
              <mesh position={[0, 0.06, -0.01]} castShadow>
                <sphereGeometry args={[0.162, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                <meshStandardMaterial color="#64748b" metalness={0.72} roughness={0.32} />
              </mesh>
              <mesh position={[0, 0.22, -0.04]} rotation={[-0.35, 0, 0]}>
                <coneGeometry args={[0.045, 0.18, 8]} />
                <meshStandardMaterial color="#f59e0b" roughness={0.6} />
              </mesh>
            </group>
          )}
          {hatKind === 'circlet' && (
            <group>
              <mesh position={[0, 0.05, -0.02]} castShadow>
                <sphereGeometry args={[0.162, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                <meshStandardMaterial color="#3b2316" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.156, 0.014, 6, 20]} />
                <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

export function TableOneStoryCards() {
  const language = useLandingStore((s) => s.language);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const cardsEnabled = useLandingStore((s) => s.mechanics.cardsEnabled);
  const toggleMode = useLandingStore((s) => s.toggleMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);

  const isActive = selectedMode === 'story-cards';
  const isHovered = hoveredMode === 'story-cards';

  const woodTex = useMemo(() => createWoodPlankTexture(2, 2), []);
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

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    // Cards playfully rise, deal out, tilt & hover above the table when selected!
    if (cardsGroupRef.current) {
      const showCards = cardsEnabled;
      const targetScale = showCards ? 1 : 0.01;
      const s = THREE.MathUtils.damp(cardsGroupRef.current.scale.x, targetScale, 7, delta);
      cardsGroupRef.current.scale.setScalar(s);

      const targetY = isActive ? 1.24 + Math.sin(t * 2.8) * 0.05 : 0.918;
      const targetPitch = isActive ? -0.52 : -Math.PI / 2;
      cardsGroupRef.current.position.y = THREE.MathUtils.damp(cardsGroupRef.current.position.y, targetY, 5.5, delta);
      cardsGroupRef.current.rotation.x = THREE.MathUtils.damp(cardsGroupRef.current.rotation.x, targetPitch, 5.5, delta);
      cardsGroupRef.current.rotation.y = THREE.MathUtils.damp(
        cardsGroupRef.current.rotation.y,
        isActive ? Math.sin(t * 1.4) * 0.14 : 0,
        5,
        delta
      );
    }

    if (card1Ref.current && card2Ref.current && card3Ref.current) {
      const spread = isActive ? 0.27 + Math.sin(t * 2.4) * 0.025 : 0.11;
      const fanRot = isActive ? 0.26 : 0.08;
      card1Ref.current.position.x = THREE.MathUtils.damp(card1Ref.current.position.x, -spread, 6, delta);
      card1Ref.current.position.y = THREE.MathUtils.damp(
        card1Ref.current.position.y,
        isActive ? Math.sin(t * 3.1) * 0.03 : 0,
        6,
        delta
      );
      card1Ref.current.rotation.z = THREE.MathUtils.damp(card1Ref.current.rotation.z, fanRot, 6, delta);

      card2Ref.current.position.y = THREE.MathUtils.damp(
        card2Ref.current.position.y,
        isActive ? 0.055 + Math.cos(t * 3.4) * 0.028 : 0.004,
        6,
        delta
      );
      card2Ref.current.rotation.y = THREE.MathUtils.damp(
        card2Ref.current.rotation.y,
        isActive ? Math.sin(t * 2.2) * 0.22 : 0,
        6,
        delta
      );

      card3Ref.current.position.x = THREE.MathUtils.damp(card3Ref.current.position.x, spread, 6, delta);
      card3Ref.current.position.y = THREE.MathUtils.damp(
        card3Ref.current.position.y,
        isActive ? Math.cos(t * 2.9) * 0.03 : 0.002,
        6,
        delta
      );
      card3Ref.current.rotation.z = THREE.MathUtils.damp(card3Ref.current.rotation.z, -fanRot, 6, delta);
    }

    // D20 & custom die roll across the simple parchment map when selected
    if (d20Ref.current) {
      const targetX = isActive ? -0.14 + Math.sin(t * 2.0) * 0.24 : -0.24;
      const targetZ = isActive ? -0.03 + Math.cos(t * 1.6) * 0.15 : -0.08;
      const bounceY = isActive ? 0.96 + Math.abs(Math.sin(t * 4.1)) * 0.075 : 0.955;
      d20Ref.current.position.x = THREE.MathUtils.damp(d20Ref.current.position.x, targetX, 5, delta);
      d20Ref.current.position.z = THREE.MathUtils.damp(d20Ref.current.position.z, targetZ, 5, delta);
      d20Ref.current.position.y = THREE.MathUtils.damp(d20Ref.current.position.y, bounceY, 8, delta);
      if (isActive) {
        d20Ref.current.rotation.x += delta * 2.8;
        d20Ref.current.rotation.z += delta * 2.2;
      }
    }

    if (customDieRef.current && isActive) {
      customDieRef.current.rotation.y += delta * 2.1;
      customDieRef.current.rotation.x = Math.sin(t * 2.6) * 0.45;
    }

    if (compassNeedleRef.current) {
      const targetAngle = isActive ? t * 1.9 : 0.6;
      compassNeedleRef.current.rotation.y = THREE.MathUtils.damp(
        compassNeedleRef.current.rotation.y,
        targetAngle,
        4,
        delta
      );
    }

    if (auraRef.current) {
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      const targetOpacity = isActive ? 0.38 : isHovered ? 0.2 : 0.0;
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
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[1.38, 1.58, 40]} />
        <meshBasicMaterial color="#f6b95e" transparent opacity={0} />
      </mesh>

      {/* Round heavy oak tabletop */}
      <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.22, 1.25, 0.09, 28]} />
        <meshStandardMaterial map={woodTex} roughness={0.74} />
      </mesh>
      <mesh position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.24, 0.025, 8, 32]} />
        <meshStandardMaterial color="#2a2d35" metalness={0.78} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.43, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.32, 0.82, 12]} />
        <meshStandardMaterial color="#382012" roughness={0.85} />
      </mesh>

      {/* 4 Chairs + 3 Seated Adventurers gathered around Table 1 talking face-to-face */}
      <TavernChair position={[0, 0, -1.52]} rotationY={0} />
      <SeatedAdventurer
        position={[0, 0, -1.48]}
        rotationY={0}
        tunicColor="#7c2d12"
        cloakColor="#b45309"
        hatKind="circlet"
        talkPhase={0}
        isActive={isActive}
      />

      <TavernChair position={[-1.52, 0, -0.05]} rotationY={Math.PI / 2} />
      <SeatedAdventurer
        position={[-1.48, 0, -0.05]}
        rotationY={Math.PI / 2}
        tunicColor="#1e3a8a"
        cloakColor="#3b82f6"
        hatKind="plume"
        talkPhase={2.1}
        isActive={isActive}
      />

      <TavernChair position={[1.5, 0, -0.08]} rotationY={-Math.PI / 2} />
      <SeatedAdventurer
        position={[1.46, 0, -0.08]}
        rotationY={-Math.PI / 2}
        tunicColor="#14532d"
        cloakColor="#15803d"
        hatKind="hood"
        talkPhase={4.2}
        isActive={isActive}
      />

      {/* Open front chair inviting the player/judge */}
      <TavernChair
        position={[0.18, 0, 1.56]}
        rotationY={Math.PI + 0.14}
        slideOffset={isActive ? -0.15 : 0}
      />

      {/* Simple / Interactive Parchment Map in the center */}
      <group position={[-0.04, 0.91, -0.05]}>
        <mesh rotation={[-Math.PI / 2, 0, 0.04]} receiveShadow>
          <planeGeometry args={[1.24, 0.9]} />
          <meshStandardMaterial map={mapTex} roughness={0.85} />
        </mesh>
        <mesh position={[-0.62, 0.022, 0]} rotation={[Math.PI / 2, 0, 0.04]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.92, 12]} />
          <meshStandardMaterial color="#d8b980" roughness={0.78} />
        </mesh>
        <mesh position={[0.62, 0.022, 0]} rotation={[Math.PI / 2, 0, 0.04]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.92, 12]} />
          <meshStandardMaterial color="#d8b980" roughness={0.78} />
        </mesh>
      </group>

      {/* Character Sheet Folios in front of each seated player (visible especially in Cardless Sheet mode!) */}
      {[
        [0, 0.914, -0.82, 0],
        [-0.86, 0.914, -0.04, Math.PI / 2],
        [0.86, 0.914, -0.06, -Math.PI / 2],
      ].map(([fx, fy, fz, frot], idx) => (
        <mesh key={idx} position={[fx, fy, fz]} rotation={[-Math.PI / 2, 0, frot]} receiveShadow>
          <planeGeometry args={[0.34, 0.24]} />
          <meshStandardMaterial
            color="#e7cfa1"
            emissive={!cardsEnabled ? '#f59e0b' : '#000000'}
            emissiveIntensity={!cardsEnabled ? 0.35 : 0}
            roughness={0.85}
          />
        </mesh>
      ))}

      {/* Brass Compass */}
      <group position={[-0.48, 0.925, 0.28]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.085, 0.09, 0.028, 16]} />
          <meshStandardMaterial color="#c9973f" metalness={0.8} roughness={0.28} />
        </mesh>
        <mesh ref={compassNeedleRef} position={[0, 0.021, 0]}>
          <boxGeometry args={[0.11, 0.008, 0.016]} />
          <meshStandardMaterial color="#b91c1c" emissive="#ef4444" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* 3 Real Enchanted Tabletop Cards that rise & fan when selected */}
      <group ref={cardsGroupRef} position={[0.26, 0.918, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        {[
          { ref: card1Ref, pos: [-0.11, 0, 0] as [number, number, number], tex: cardLeftTex, edge: '#fb923c' },
          { ref: card2Ref, pos: [0, 0.004, 0.01] as [number, number, number], tex: cardCenterTex, edge: '#67e8f9' },
          { ref: card3Ref, pos: [0.11, 0.002, 0.005] as [number, number, number], tex: cardRightTex, edge: '#f0abfc' },
        ].map((c, idx) => (
          <mesh key={idx} ref={c.ref} position={c.pos} castShadow>
            <boxGeometry args={[0.22, 0.33, 0.008]} />
            <meshStandardMaterial attach="material-0" color={c.edge} metalness={0.7} roughness={0.32} />
            <meshStandardMaterial attach="material-1" color={c.edge} metalness={0.7} roughness={0.32} />
            <meshStandardMaterial attach="material-2" color={c.edge} metalness={0.7} roughness={0.32} />
            <meshStandardMaterial attach="material-3" color={c.edge} metalness={0.7} roughness={0.32} />
            <meshStandardMaterial
              attach="material-4"
              map={c.tex}
              emissive="#fff4e0"
              emissiveMap={c.tex}
              emissiveIntensity={0.22}
              roughness={0.38}
            />
            <meshStandardMaterial attach="material-5" map={cardBackTex} roughness={0.48} />
          </mesh>
        ))}
      </group>

      {/* D20 & Custom Die */}
      <mesh ref={d20Ref} position={[-0.24, 0.955, -0.08]} castShadow>
        <icosahedronGeometry args={[0.062, 0]} />
        <meshStandardMaterial
          color="#b91c1c"
          emissive={isActive ? '#f59e0b' : '#450a0a'}
          emissiveIntensity={isActive ? 0.58 : 0.15}
          metalness={0.35}
          roughness={0.3}
        />
      </mesh>
      <mesh ref={customDieRef} position={[0.14, 0.95, 0.12]} castShadow>
        <dodecahedronGeometry args={[0.052, 0]} />
        <meshStandardMaterial color="#d97706" metalness={0.45} roughness={0.28} />
      </mesh>

      {/* Brass Candlestick + Ale Tankard */}
      <group position={[0.64, 0.91, -0.44]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.085, 0.08, 12]} />
          <meshStandardMaterial color="#b88938" metalness={0.75} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.034, 0.18, 10]} />
          <meshStandardMaterial color="#f5e6c8" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <coneGeometry args={[0.024, 0.072, 8]} />
          <meshBasicMaterial color="#ffcc5c" />
        </mesh>
        <pointLight
          position={[0, 0.35, 0]}
          color="#ffae42"
          intensity={isActive ? 3.5 : 1.7}
          distance={4.2}
          decay={2}
        />
      </group>
    </group>
  );
}
