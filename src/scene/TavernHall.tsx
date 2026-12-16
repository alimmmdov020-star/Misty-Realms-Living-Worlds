import { Sparkles } from '@react-three/drei';
import { TimberLobbyBuilding } from './TimberLobbyBuilding';

/**
 * Clean, Authentic Interior Grand Lobby Tavern:
 * - Zero procedural rugs, zero diagonal beam cones, zero geometric cone flames.
 * - Renders `TimberLobbyBuilding` (100% original `timber_lobby_master.glb` with 7 interactive hinged doors)
 *   plus balanced warm tavern lighting and subtle floating dust motes.
 */
export function TavernHall() {
  return (
    <group name="GrandLobbyTavernInterior">
      <TimberLobbyBuilding />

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
  return (
    <group name="GrandLobbyTavernExterior">
      {/* Clean Meadow Courtyard Plinth */}
      <mesh position={[0, -0.22, 0.4]} receiveShadow>
        <cylinderGeometry args={[18.5, 19.6, 0.40, 56]} />
        <meshStandardMaterial color="#2d3e27" roughness={0.92} />
      </mesh>
      <mesh position={[0, -0.40, 0.4]}>
        <cylinderGeometry args={[19.6, 17.8, 0.36, 56]} />
        <meshStandardMaterial color="#3c2f25" roughness={0.94} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 15.3]} receiveShadow>
        <planeGeometry args={[3.8, 5.6]} />
        <meshStandardMaterial color="#615a52" roughness={0.88} />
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
