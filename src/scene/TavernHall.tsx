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
 * Animated Tavern Hall NPCs (Barkeep behind the L-Bar + lively KayKit patrons around the hall).
 * Grounded flush on Y = 0 via `AssetModelLoader` bottom-center normalization.
 * Once custom Meshy rigged `.glb`s arrive, swapping `BARKEEP_CHARACTER.fallbackGlbPath` to `targetGlbPath`
 * updates the barkeep across the whole app automatically.
 */
export function TavernInteriorNpcs() {
  return (
    <group name="TavernInteriorAnimatedNpcs">
      {/* Barkeep standing behind the front L-bar counter facing guests */}
      <AssetModelLoader
        url={BARKEEP_CHARACTER.targetGlbPath}
        position={[0.12, 0, -3.72]}
        rotation={[0, 0, 0]}
        targetHeightMeters={1.58}
        playAnimation="Talk with Hands Open"
        castShadow
        receiveShadow
      />
      {/* Dwarf Warrior warming by the stone fireplace */}
      <AssetModelLoader
        url={PLAYER_ROSTER_CHARACTERS[0].targetGlbPath}
        position={[-5.32, 0, 1.85]}
        rotation={[0, -Math.PI * 0.35, 0]}
        targetHeightMeters={PLAYER_ROSTER_CHARACTERS[0].targetHeightMeters}
        playAnimation="Idle"
        castShadow
        receiveShadow
      />
      {/* Skillet Adventurer near the bar stools */}
      <AssetModelLoader
        url={PLAYER_ROSTER_CHARACTERS[1].targetGlbPath}
        position={[2.32, 0, -1.85]}
        rotation={[0, -Math.PI * 0.68, 0]}
        targetHeightMeters={PLAYER_ROSTER_CHARACTERS[1].targetHeightMeters}
        playAnimation="Idle"
        castShadow
        receiveShadow
      />
      {/* Jolly Elf Archer by the oak tables */}
      <AssetModelLoader
        url={PLAYER_ROSTER_CHARACTERS[2].targetGlbPath}
        position={[3.45, 0, 1.65]}
        rotation={[0, -Math.PI * 0.78, 0]}
        targetHeightMeters={PLAYER_ROSTER_CHARACTERS[2].targetHeightMeters}
        playAnimation="Idle"
        castShadow
        receiveShadow
      />
      {/* Dice Master Wizard inspecting the alchemist corner bench */}
      <AssetModelLoader
        url={DM_CHARACTER.targetGlbPath}
        position={[-5.05, 0, -1.68]}
        rotation={[0, -Math.PI * 0.48, 0]}
        targetHeightMeters={DM_CHARACTER.targetHeightMeters}
        playAnimation="Idle"
        castShadow
        receiveShadow
      />
      {/* Starcloak Wizard studying near the hearth */}
      <AssetModelLoader
        url="./models/external/hero_starcloak_wizard_rigged.glb"
        position={[-2.95, 0, 2.25]}
        rotation={[0, Math.PI * 0.25, 0]}
        targetHeightMeters={1.76}
        playAnimation="Idle"
        castShadow
        receiveShadow
      />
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
