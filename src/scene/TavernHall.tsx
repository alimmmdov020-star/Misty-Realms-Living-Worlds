import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { TimberLobbyBuilding } from './TimberLobbyBuilding';
import { AssetModelLoader } from './AssetModelLoader';
import { useLandingStore } from '../store/useLandingStore';
import {
  BARKEEP_CHARACTER,
  DM_CHARACTER,
  PLAYER_ROSTER_CHARACTERS,
} from '../engine/characterRoster';

/**
 * Clean Tavern Hall NPCs (zero idle standing wanderers):
 * - Barkeep stands behind the L-bar counter facing guests (`Talk_with_Hands_Open`).
 * - DM sits in the central DM Throne (`Chair_Sit_Idle_M`) facing the 3 seated Heroes side-by-side.
 * Pass `barkeepOnly` when rendering inside Mode 1 SeatedTableOneScene so Table One owns its own seated party.
 */
export function TavernInteriorNpcs({ barkeepOnly = false }: { barkeepOnly?: boolean } = {}) {
  return (
    <group name="TavernInteriorAnimatedNpcs">
      {/* Barkeep standing cleanly BEHIND the L-bar counter facing guests */}
      <AssetModelLoader
        url={BARKEEP_CHARACTER.targetGlbPath}
        position={[0.0, 0, -4.22]}
        rotation={[0, 0, 0]}
        targetHeightMeters={1.58}
        playAnimation="Talk_with_Hands_Open"
        castShadow
        receiveShadow
      />

      {!barkeepOnly && (
        <>
          {/* DM seated in the central Grand Table DM Throne facing the 3 seated heroes */}
          <AssetModelLoader
            url={DM_CHARACTER.targetGlbPath}
            position={[0.0, 0, 0.24]}
            rotation={[0, 0, 0]}
            targetHeightMeters={1.68}
            playAnimation="Chair_Sit_Idle_M"
            castShadow
            receiveShadow
          />

          {/* 3 Main Heroes physically seated side-by-side on their chairs facing the DM Throne */}
          <AssetModelLoader
            url={PLAYER_ROSTER_CHARACTERS[0].targetGlbPath}
            position={[-0.90, 0, 2.22]}
            rotation={[0, Math.PI, 0]}
            targetHeightMeters={PLAYER_ROSTER_CHARACTERS[0].targetHeightMeters}
            playAnimation="Idle"
            seatedPose
            seatHeight={0.46}
            castShadow
            receiveShadow
          />
          <AssetModelLoader
            url={PLAYER_ROSTER_CHARACTERS[1].targetGlbPath}
            position={[0.0, 0, 2.22]}
            rotation={[0, Math.PI, 0]}
            targetHeightMeters={PLAYER_ROSTER_CHARACTERS[1].targetHeightMeters}
            playAnimation="Idle"
            seatedPose
            seatHeight={0.46}
            castShadow
            receiveShadow
          />
          <AssetModelLoader
            url={PLAYER_ROSTER_CHARACTERS[2].targetGlbPath}
            position={[0.90, 0, 2.22]}
            rotation={[0, Math.PI, 0]}
            targetHeightMeters={PLAYER_ROSTER_CHARACTERS[2].targetHeightMeters}
            playAnimation="Idle"
            seatedPose
            seatHeight={0.46}
            castShadow
            receiveShadow
          />
        </>
      )}
    </group>
  );
}

/**
 * Clean, Authentic Interior Grand Lobby Tavern:
 * - Zero procedural rugs, zero diagonal beam cones, zero geometric cone flames.
 * - Renders `TimberLobbyBuilding` plus dynamic Day/Night warm lantern lighting,
 *   subtle floating dust motes, and animated rigged Meshy tavern characters.
 */
function createSoftContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(12, 7, 3, 0.62)');
  grad.addColorStop(0.55, 'rgba(12, 7, 3, 0.28)');
  grad.addColorStop(1, 'rgba(12, 7, 3, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const CONTACT_SHADOW_ZONES: Array<{
  id: string;
  position: [number, number, number];
  scale: [number, number, number];
  opacity: number;
}> = [
  { id: 'table-1', position: [-3.9, 0.016, 3.2], scale: [3.2, 2.2, 1], opacity: 0.72 },
  { id: 'table-2', position: [-0.15, 0.016, 2.45], scale: [3.4, 2.3, 1], opacity: 0.76 },
  { id: 'dm-throne', position: [-0.15, 0.016, 1.35], scale: [1.35, 1.35, 1], opacity: 0.68 },
  { id: 'table-3', position: [2.95, 0.016, 3.2], scale: [3.2, 2.2, 1], opacity: 0.72 },
  { id: 'bar-counter', position: [0.0, 0.016, -3.38], scale: [4.6, 2.4, 1], opacity: 0.74 },
];

export function TavernHall() {
  const timeOfDay = useLandingStore((s) => s.tavernTimeOfDay);
  const lobbyCutaway = useLandingStore((s) => s.lobbyCutaway);
  const walkMode = useLandingStore((s) => s.walkMode);
  const isNight = timeOfDay === 'night';
  const initialNight = useRef(isNight).current;
  const barLightRef = useRef<THREE.PointLight>(null);
  const sideLightRef = useRef<THREE.PointLight>(null);
  const entryLightRef = useRef<THREE.PointLight>(null);
  const hearthLightRef = useRef<THREE.PointLight>(null);
  const tmpColor = useRef(new THREE.Color()).current;

  const shadowTex = useMemo(() => createSoftContactShadowTexture(), []);
  useEffect(() => {
    return () => {
      shadowTex?.dispose();
    };
  }, [shadowTex]);

  useFrame(({ clock }, delta) => {
    const d = Math.min(delta, 0.1);
    const alpha = 1 - Math.exp(-3.8 * d);
    const t = clock.getElapsedTime();
    if (barLightRef.current) {
      barLightRef.current.intensity = THREE.MathUtils.damp(
        barLightRef.current.intensity,
        isNight ? 13.5 : 5.6,
        3.8,
        d
      );
      barLightRef.current.color.lerp(tmpColor.set(isNight ? '#ff9c38' : '#ffc278'), alpha);
    }
    if (sideLightRef.current) {
      sideLightRef.current.intensity = THREE.MathUtils.damp(
        sideLightRef.current.intensity,
        isNight ? 10.5 : 4.6,
        3.8,
        d
      );
      sideLightRef.current.color.lerp(tmpColor.set(isNight ? '#ffa84c' : '#ffd59c'), alpha);
    }
    if (entryLightRef.current) {
      entryLightRef.current.intensity = THREE.MathUtils.damp(
        entryLightRef.current.intensity,
        isNight ? 9.2 : 4.2,
        3.8,
        d
      );
      entryLightRef.current.color.lerp(tmpColor.set(isNight ? '#ffae54' : '#ffdfad'), alpha);
    }
    if (hearthLightRef.current) {
      const flicker = Math.sin(t * 7.2) * 0.45 + Math.sin(t * 13.1) * 0.25;
      const targetHearth = (isNight ? 12.2 : 6.4) + flicker;
      hearthLightRef.current.intensity = THREE.MathUtils.damp(
        hearthLightRef.current.intensity,
        targetHearth,
        6.0,
        d
      );
    }
  });

  return (
    <group name="GrandLobbyTavernInterior">
      <TimberLobbyBuilding cutawayEnabled={lobbyCutaway && !walkMode} />

      {/* Grounding Soft Contact Shadows under Tables, DM Throne, and Bar Counter */}
      {shadowTex &&
        CONTACT_SHADOW_ZONES.map((zone) => (
          <mesh
            key={zone.id}
            position={zone.position}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={zone.scale}
            renderOrder={1}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={shadowTex}
              transparent
              opacity={zone.opacity}
              depthWrite={false}
            />
          </mesh>
        ))}

      {/* Dynamic Warm Interior Fill Lights — balanced in sunlit day, rich lantern glow at night */}
      <pointLight
        ref={hearthLightRef}
        position={[-6.15, 1.15, 2.05]}
        color="#ff7d2c"
        intensity={initialNight ? 12.2 : 6.4}
        distance={13}
        decay={1.8}
      />
      <pointLight
        ref={barLightRef}
        position={[0.0, 2.5, -3.6]}
        color={initialNight ? '#ff9c38' : '#ffc278'}
        intensity={initialNight ? 13.5 : 5.6}
        distance={15}
        decay={1.7}
      />
      <pointLight
        ref={sideLightRef}
        position={[5.1, 3.3, 0.5]}
        color={initialNight ? '#ffa84c' : '#ffd59c'}
        intensity={initialNight ? 10.5 : 4.6}
        distance={14}
        decay={1.75}
      />
      <pointLight
        ref={entryLightRef}
        position={[0.0, 3.4, 6.4]}
        color={initialNight ? '#ffae54' : '#ffdfad'}
        intensity={initialNight ? 9.2 : 4.2}
        distance={14}
        decay={1.8}
      />

      {/* Subtle Warm Dust Motes / Firelight Embers */}
      <Sparkles
        position={[0.0, 2.8, 1.8]}
        scale={[11.5, 4.0, 11.5]}
        count={isNight ? 75 : 55}
        speed={isNight ? 0.22 : 0.15}
        size={isNight ? 1.8 : 1.45}
        color={isNight ? '#ffcb73' : '#ffe5ad'}
        opacity={isNight ? 0.5 : 0.36}
      />
    </group>
  );
}

/**
 * Exterior Grand Lobby Tavern Showcase:
 * Clicking the actual front double doors (`Door_Entry_L` / `Door_Entry_R`) swings both doors open on their
 * real iron hinges and transitions smoothly inside!
 * Reacts smoothly to the dynamic Day / Night switcher (porch lantern boost + starry night sky).
 */
export function TavernExteriorShowcase({ onEnterTavern }: { onEnterTavern: () => void }) {
  const timeOfDay = useLandingStore((s) => s.tavernTimeOfDay);
  const isNight = timeOfDay === 'night';
  const initialNight = useRef(isNight).current;
  const porchLightRef = useRef<THREE.PointLight>(null);
  const [grassTex, setGrassTex] = useState<THREE.Texture | null>(null);
  const [roadTex, setRoadTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();

    loader.load('./textures/terrain/grass_diffuse.jpg', (tex) => {
      if (!active) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(9, 9);
      setGrassTex(tex);
    });

    loader.load('./textures/terrain/road_diffuse.jpg', (tex) => {
      if (!active) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 3);
      setRoadTex(tex);
    });

    return () => {
      active = false;
    };
  }, []);

  useFrame((_, delta) => {
    if (!porchLightRef.current) return;
    porchLightRef.current.intensity = THREE.MathUtils.damp(
      porchLightRef.current.intensity,
      isNight ? 16.5 : 3.2,
      3.8,
      Math.min(delta, 0.1)
    );
  });

  return (
    <group name="GrandLobbyTavernExterior">
      {/* PolyHaven PBR Ground Courtyard & Gravel Entry Path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0.4]} receiveShadow>
        <circleGeometry args={[38, 64]} />
        <meshStandardMaterial
          map={grassTex}
          color={grassTex ? (isNight ? '#4d5c4e' : '#8da376') : isNight ? '#1b2620' : '#3a4f30'}
          roughness={0.94}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 15.2]} receiveShadow>
        <planeGeometry args={[4.2, 8.8]} />
        <meshStandardMaterial
          map={roadTex}
          color={roadTex ? (isNight ? '#7c7874' : '#d6c8b2') : '#5f574d'}
          roughness={0.9}
        />
      </mesh>

      <TimberLobbyBuilding onEnterFromExterior={onEnterTavern} />

      <pointLight
        ref={porchLightRef}
        position={[0, 2.5, 11.6]}
        color="#ffaa44"
        intensity={initialNight ? 16.5 : 3.2}
        distance={16}
        decay={1.65}
      />

      {/* Starry Night Fireflies & Sky Glints when Nighttime is active */}
      {isNight && (
        <Sparkles
          position={[0, 14, -6]}
          scale={[42, 16, 36]}
          count={90}
          speed={0.12}
          size={2.1}
          color="#dbeafe"
          opacity={0.72}
        />
      )}

      {/* Gentle Chimney Smoke */}
      <Sparkles
        position={[-7.32, 10.6, 2.05]}
        scale={[1.2, 2.2, 1.2]}
        count={22}
        speed={0.42}
        size={3.0}
        color={isNight ? '#cbd5e1' : '#f1f5f9'}
        opacity={0.38}
      />
    </group>
  );
}
