import { useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayableCardItem } from '../engine/types';
import {
  computeHeldCardTransform,
  filterPureSkillCards,
  getVisibleHandWindow,
  resolveHeldCardId,
} from '../engine/cardHandLogic';
import {
  getEnchantedCardBackTexture,
  getEnchantedCardTexture,
  getSoftCardHaloTexture,
} from './enchantedCardTexture';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';

// Pre-allocated scratch objects to guarantee zero GC inside useFrame
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _eulerOffset = new THREE.Euler();
const _quatOffset = new THREE.Quaternion();
const _targetQuat = new THREE.Quaternion();

const CARD_W = 0.146;
const CARD_H = 0.21;
const CARD_D = 0.005;

interface HeldCardMeshProps {
  card: PlayableCardItem;
  language: 'en' | 'az';
  relOffset: number;
  totalCards: number;
  isRaised: boolean;
  anisotropy: number;
  backTexture: THREE.CanvasTexture;
  onCardClick: (cardId: string, isCurrentlyActive: boolean) => void;
}

function HeldCardMesh3D({
  card,
  language,
  relOffset,
  totalCards,
  isRaised,
  anisotropy,
  backTexture,
  onCardClick,
}: HeldCardMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const frontTexture = useMemo(
    () =>
      getEnchantedCardTexture(
        {
          id: card.id,
          rarity: card.rarity,
          type: card.type,
          title: card.title[language],
          levelLabel: card.levelLabel[language],
          artUrl: card.artUrl,
          traits: card.traits[language],
          quantity: card.quantity,
          isBound: card.isBound,
          isUnsealed: card.isUnsealed,
          accentColor: card.skillAccentColor,
        },
        anisotropy
      ),
    [
      card.id,
      card.rarity,
      card.type,
      card.title,
      card.levelLabel,
      card.artUrl,
      card.traits,
      card.quantity,
      card.isBound,
      card.isUnsealed,
      card.skillAccentColor,
      language,
      anisotropy,
    ]
  );

  const isActive = relOffset === 0;

  const edgeColor = card.isBound
    ? '#67e8f9'
    : card.skillAccentColor
    ? card.skillAccentColor
    : card.rarity === 'MYTHIC'
    ? '#38bdf8'
    : '#d99b38';

  const glowColor = card.skillAccentColor ?? (card.isBound ? '#38bdf8' : '#f59e0b');

  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const layout = computeHeldCardTransform({
      relOffset,
      totalCards,
      isRaised,
      isHovered: hovered,
    });

    const activeFloat = layout.isActive ? Math.sin(t * 2.3) * 0.004 : 0;

    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, layout.x, 9, delta);
    groupRef.current.position.y = THREE.MathUtils.damp(
      groupRef.current.position.y,
      layout.y + activeFloat,
      9,
      delta
    );
    groupRef.current.position.z = THREE.MathUtils.damp(groupRef.current.position.z, layout.z, 9, delta);

    groupRef.current.rotation.x = THREE.MathUtils.damp(groupRef.current.rotation.x, layout.rotX, 9, delta);
    groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, layout.rotY, 9, delta);
    groupRef.current.rotation.z = THREE.MathUtils.damp(groupRef.current.rotation.z, layout.rotZ, 9, delta);

    const nextScale = THREE.MathUtils.damp(groupRef.current.scale.x, layout.scale, 10, delta);
    groupRef.current.scale.setScalar(nextScale);
  });

  return (
    <group ref={groupRef}>
      {/* Physical 3D Enchanted Skill Card */}
      <mesh
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          onCardClick(card.id, isActive);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <boxGeometry args={[CARD_W, CARD_H, CARD_D]} />
        {/* 0..3: Gilded metallic card edges */}
        <meshStandardMaterial attach="material-0" color={edgeColor} metalness={0.72} roughness={0.3} />
        <meshStandardMaterial attach="material-1" color={edgeColor} metalness={0.72} roughness={0.3} />
        <meshStandardMaterial attach="material-2" color={edgeColor} metalness={0.72} roughness={0.3} />
        <meshStandardMaterial attach="material-3" color={edgeColor} metalness={0.72} roughness={0.3} />
        {/* 4 (+Z): Enchanted Skill Front Art + Traits */}
        <meshStandardMaterial
          attach="material-4"
          map={frontTexture}
          emissive="#fff4e0"
          emissiveMap={frontTexture}
          emissiveIntensity={isActive ? 0.36 : hovered ? 0.28 : 0.2}
          roughness={0.36}
          metalness={0.08}
        />
        {/* 5 (-Z): Ornate Mystical Card Back */}
        <meshStandardMaterial
          attach="material-5"
          map={backTexture}
          roughness={0.48}
          metalness={0.18}
        />
      </mesh>

      {/* Soft Feathered Arcane Rim Aura */}
      {(isActive || card.isBound) && (
        <mesh position={[0, 0, -0.0038]}>
          <planeGeometry args={[CARD_W + 0.044, CARD_H + 0.048]} />
          <meshBasicMaterial
            color={glowColor}
            map={getSoftCardHaloTexture()}
            transparent
            opacity={isActive ? 0.64 : 0.34}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

/**
 * Stylized composite 3D gloved hand & sleeve cuff cradling the bottom of the fanned skill card deck.
 */
function StylizedGlovedHandGrip({ sleeveColor }: { sleeveColor: string }) {
  return (
    <group position={[0, -0.145, -0.018]} rotation={[0.24, 0, 0.04]}>
      <mesh position={[-0.02, -0.14, -0.04]} rotation={[0.55, 0.1, -0.15]}>
        <cylinderGeometry args={[0.042, 0.052, 0.18, 12]} />
        <meshStandardMaterial color={sleeveColor} roughness={0.78} />
      </mesh>

      <mesh position={[-0.008, -0.068, -0.014]} rotation={[0.55, 0.1, -0.15]}>
        <cylinderGeometry args={[0.044, 0.045, 0.024, 14]} />
        <meshStandardMaterial color="#c4913b" metalness={0.78} roughness={0.28} />
      </mesh>

      <mesh position={[0, -0.018, 0.0]} scale={[1.15, 0.78, 0.62]}>
        <sphereGeometry args={[0.048, 14, 12]} />
        <meshStandardMaterial color="#362219" roughness={0.68} />
      </mesh>

      {[-0.032, -0.01, 0.013, 0.034].map((fx, i) => (
        <mesh key={i} position={[fx, 0.022, -0.024]} rotation={[-0.3, 0, -fx * 2.2]}>
          <capsuleGeometry args={[0.011, 0.032, 6, 8]} />
          <meshStandardMaterial color="#2b1b14" roughness={0.65} />
        </mesh>
      ))}

      <mesh position={[-0.03, 0.024, 0.036]} rotation={[0.15, 0.25, -0.68]}>
        <capsuleGeometry args={[0.0125, 0.036, 6, 8]} />
        <meshStandardMaterial color="#452b1f" roughness={0.62} />
      </mesh>
    </group>
  );
}

/**
 * First-Person 3D Held Pure Skill Card Hand (20-Skill Circular 7-Card Fan)!
 * Strictly renders pure Skills, Abilities & Traits — weapons, artifacts, and items stay in Inventory.
 */
export function FirstPersonHeldCards3D() {
  const { camera, gl, pointer } = useThree();
  const language = useLandingStore((s) => s.language);
  const mechanics = useGameEngineStore((s) => s.mechanics);
  const characters = useGameEngineStore((s) => s.characters);
  const activeCharacterId = useGameEngineStore((s) => s.activeCharacterId);
  const heldCardId = useGameEngineStore((s) => s.heldCardId);
  const isCardHandRaised = useGameEngineStore((s) => s.isCardHandRaised);
  const cardSwitchNonce = useGameEngineStore((s) => s.cardSwitchNonce);
  const selectHeldCard = useGameEngineStore((s) => s.selectHeldCard);
  const toggleCardHandRaised = useGameEngineStore((s) => s.toggleCardHandRaised);

  const handRootRef = useRef<THREE.Group>(null);
  const fanPivotRef = useRef<THREE.Group>(null);
  const switchKickRef = useRef(0);
  const prevNonceRef = useRef(cardSwitchNonce);

  if (prevNonceRef.current !== cardSwitchNonce) {
    prevNonceRef.current = cardSwitchNonce;
    switchKickRef.current = 1;
  }

  const anisotropy = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy?.() ?? 4), [gl]);
  const backTexture = useMemo(() => getEnchantedCardBackTexture(anisotropy), [anisotropy]);

  const activeChar = characters.find((c) => c.id === activeCharacterId) ?? characters[3];
  const cards = useMemo(() => filterPureSkillCards(activeChar.skillCards), [activeChar.skillCards]);

  const resolvedHeldId = resolveHeldCardId(cards, heldCardId);
  const activeIndex = Math.max(
    0,
    cards.findIndex((c) => c.id === resolvedHeldId)
  );

  // Render a lush 7-card circular fan centered on the active skill out of all 20 skills!
  const visibleSlots = useMemo(
    () => getVisibleHandWindow(cards.length, activeIndex, 7),
    [cards.length, activeIndex]
  );

  useFrame(({ clock }, delta) => {
    if (!handRootRef.current) return;
    const t = clock.getElapsedTime();

    switchKickRef.current = THREE.MathUtils.damp(switchKickRef.current, 0, 10, delta);

    camera.getWorldDirection(_camForward);
    _camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);

    const offsetRight = isCardHandRaised ? 0.21 : 0.0;
    const offsetDown = isCardHandRaised ? -0.225 : -0.255;
    const offsetForward = isCardHandRaised ? 0.76 : 0.8;

    const idleBobY = Math.sin(t * 1.45) * 0.005;
    const idleSwayX = Math.cos(t * 0.9) * 0.004;
    const kickDrop = -switchKickRef.current * 0.018;

    _targetPos
      .copy(camera.position)
      .addScaledVector(_camForward, offsetForward)
      .addScaledVector(_camRight, offsetRight + idleSwayX - pointer.x * 0.018)
      .addScaledVector(_camUp, offsetDown + idleBobY + kickDrop - pointer.y * 0.012);

    handRootRef.current.position.lerp(_targetPos, 1 - Math.exp(-16 * delta));

    _eulerOffset.set(
      (isCardHandRaised ? 0.06 : 0.16) - switchKickRef.current * 0.12,
      (isCardHandRaised ? -0.12 : 0.0) + pointer.x * 0.05,
      -pointer.x * 0.03 + switchKickRef.current * 0.06
    );
    _quatOffset.setFromEuler(_eulerOffset);
    _targetQuat.copy(camera.quaternion).multiply(_quatOffset);

    handRootRef.current.quaternion.slerp(_targetQuat, 1 - Math.exp(-16 * delta));
  });

  if (!mechanics.cardsEnabled || cards.length === 0) {
    return null;
  }

  const handleCardClick = (cardId: string, isCurrentlyActive: boolean) => {
    if (isCurrentlyActive) {
      toggleCardHandRaised();
    } else {
      selectHeldCard(cardId);
    }
  };

  return (
    <group ref={handRootRef}>
      <group ref={fanPivotRef}>
        {visibleSlots.map(({ cardIndex, relOffset }) => {
          const card = cards[cardIndex];
          if (!card) return null;
          return (
            <HeldCardMesh3D
              key={card.id}
              card={card}
              language={language}
              relOffset={relOffset}
              totalCards={cards.length}
              isRaised={isCardHandRaised}
              anisotropy={anisotropy}
              backTexture={backTexture}
              onCardClick={handleCardClick}
            />
          );
        })}
        <StylizedGlovedHandGrip sleeveColor={activeChar.appearance.bodyColor} />
      </group>
    </group>
  );
}
