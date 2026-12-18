import { useEffect, useState } from 'react';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { TimberLobbyBuilding } from './TimberLobbyBuilding';
import { AssetModelLoader } from './AssetModelLoader';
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
 * - Renders `TimberLobbyBuilding` (100% original `timber_lobby_master.glb` with 7 interactive hinged doors)
 *   plus balanced warm tavern lighting, subtle floating dust motes, and animated KayKit Tavern NPCs.
 */
export function TavernHall() {
  return (
    <group name="GrandLobbyTavernInterior">
      <TimberLobbyBuilding />
      <TavernInteriorNpcs />

      {/* Balanced Warm Interior Fill Lights */}
      <pointLight position={[0.0, 2.5, -3.6]} color="#ffae52" intensity={8.0} distance={13} decay={1.75} />
      <pointLight position={[5.1, 3.3, 0.5]} color="#ffc275" intensity={6.5} distance={13} decay={1.75} />
      <pointLight position={[0.0, 3.4, 6.4]} color="#ffd296" intensity={6.0} distance={14} decay={1.8} />

      {/* Subtle Warm Dust Motes */}
      <Sparkles
        position={[0.0, 2.8, 1.8]}
        scale={[11.5, 4.0, 11.5]}
        count={60}
        speed={0.16}
        size={1.5}
        color="#ffe5ad"
        opacity={0.38}
      />
    </group>
  );
}

/**
 * Exterior Grand Lobby Tavern Showcase:
 * Clicking the actual front double doors (`Door_Entry_L` / `Door_Entry_R`) swings both doors open on their
 * real iron hinges and transitions smoothly inside!
 */
export function TavernExteriorShowcase({ onEnterTavern }: { onEnterTavern: () => void }) {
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

  return (
    <group name="GrandLobbyTavernExterior">
      {/* PolyHaven PBR Ground Courtyard & Gravel Entry Path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0.4]} receiveShadow>
        <circleGeometry args={[38, 64]} />
        <meshStandardMaterial
          map={grassTex}
          color={grassTex ? '#7f8c6f' : '#2d3b27'}
          roughness={0.94}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 15.2]} receiveShadow>
        <planeGeometry args={[4.2, 8.8]} />
        <meshStandardMaterial
          map={roadTex}
          color={roadTex ? '#c8baa6' : '#5f574d'}
          roughness={0.9}
        />
      </mesh>

      <TimberLobbyBuilding onEnterFromExterior={onEnterTavern} />

      <pointLight
        position={[0, 2.5, 11.6]}
        color="#ffaa44"
        intensity={8.5}
        distance={11}
        decay={1.75}
      />

      {/* Gentle Chimney Smoke */}
      <Sparkles
        position={[-7.32, 10.6, 2.05]}
        scale={[1.2, 2.2, 1.2]}
        count={22}
        speed={0.42}
        size={3.0}
        color="#e2e8f0"
        opacity={0.38}
      />
    </group>
  );
}
