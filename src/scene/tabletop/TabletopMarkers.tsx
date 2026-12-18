import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { Locale, WorldPoi } from './tabletopBlueprint';
import type { PlayerMapState } from '../../store/useTabletopMapStore';
import { MAP_STRINGS } from './mapStrings';

type Vec3Tuple = [number, number, number];

function setCursor(value: 'pointer' | 'auto'): void {
  document.body.style.cursor = value;
}

/* -------------------------------------------------------------------------- */
/*  Miniature silhouettes                                                      */
/* -------------------------------------------------------------------------- */

interface CottageProps {
  position: Vec3Tuple;
  size: number;
  wall: string;
  roof: string;
  rotY?: number;
}

function Cottage({ position, size, wall, roof, rotY = 0 }: CottageProps) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, size * 0.5, 0]}>
        <boxGeometry args={[size * 1.3, size, size]} />
        <meshStandardMaterial color={wall} roughness={0.8} />
      </mesh>
      <mesh position={[0, size * 1.28, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.45, 1, 1.1]}>
        <coneGeometry args={[size * 0.78, size * 0.7, 4]} />
        <meshStandardMaterial color={roof} roughness={0.7} />
      </mesh>
    </group>
  );
}

function PoiSilhouette({ kind, active }: { kind: WorldPoi['kind']; active: boolean }) {
  const glowRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = glowRef.current;
    if (!m) return;
    const t = clock.elapsedTime;
    const s = 1 + Math.sin(t * 3.2) * 0.22;
    m.scale.setScalar(s);
  });

  switch (kind) {
    case 'village':
      return (
        <group>
          <Cottage position={[-0.016, 0, 0.004]} size={0.012} wall="#e2d3ae" roof="#8a3b2c" rotY={0.3} />
          <Cottage position={[0.012, 0, -0.01]} size={0.014} wall="#d1b88c" roof="#7a4a2a" rotY={-0.4} />
          <Cottage position={[0.006, 0, 0.016]} size={0.011} wall="#e6dcc0" roof="#6d3a35" rotY={0.9} />
        </group>
      );
    case 'tavern':
      return (
        <group>
          <Cottage position={[0, 0, 0]} size={0.022} wall="#e6d6b2" roof="#6b2f27" />
          <mesh position={[0.016, 0.034, 0.0]}>
            <boxGeometry args={[0.006, 0.014, 0.006]} />
            <meshStandardMaterial color="#5a5148" />
          </mesh>
          <mesh position={[-0.02, 0.022, 0.012]}>
            <boxGeometry args={[0.009, 0.007, 0.0015]} />
            <meshBasicMaterial color="#ffcf6a" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.011, 0.0125]}>
            <boxGeometry args={[0.012, 0.01, 0.002]} />
            <meshBasicMaterial color="#ffb347" toneMapped={false} />
          </mesh>
        </group>
      );
    case 'forge':
      return (
        <group>
          <mesh position={[0, 0.008, 0]}>
            <boxGeometry args={[0.026, 0.016, 0.02]} />
            <meshStandardMaterial color="#6f737a" roughness={0.9} />
          </mesh>
          <mesh position={[0.008, 0.026, -0.004]}>
            <boxGeometry args={[0.007, 0.026, 0.007]} />
            <meshStandardMaterial color="#3d3f45" />
          </mesh>
          <mesh ref={glowRef} position={[0.008, 0.042, -0.004]}>
            <sphereGeometry args={[0.005, 12, 10]} />
            <meshBasicMaterial color="#ff7a2a" toneMapped={false} />
          </mesh>
          <mesh position={[-0.006, 0.012, 0.0105]}>
            <boxGeometry args={[0.01, 0.007, 0.001]} />
            <meshBasicMaterial color="#ff6a1c" toneMapped={false} />
          </mesh>
        </group>
      );
    case 'arena':
      return (
        <group>
          <mesh position={[0, 0.002, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.004, 28]} />
            <meshStandardMaterial color="#d8bd82" roughness={1} />
          </mesh>
          <mesh position={[0, 0.011, 0]}>
            <cylinderGeometry args={[0.03, 0.032, 0.018, 28, 1, true]} />
            <meshStandardMaterial color="#b9a98a" roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 0.031, 0.015, Math.sin((i / 6) * Math.PI * 2) * 0.031]}>
              <boxGeometry args={[0.004, 0.026, 0.004]} />
              <meshStandardMaterial color="#a39577" />
            </mesh>
          ))}
        </group>
      );
    case 'bossLair':
      return (
        <group>
          <mesh position={[0, 0.032, 0]}>
            <coneGeometry args={[0.013, 0.064, 7]} />
            <meshStandardMaterial color={active ? '#2b2733' : '#4a4752'} roughness={0.6} />
          </mesh>
          <mesh position={[-0.012, 0.016, 0.006]} rotation={[0, 0, 0.35]}>
            <coneGeometry args={[0.006, 0.034, 5]} />
            <meshStandardMaterial color="#2b2733" />
          </mesh>
          <mesh position={[0.012, 0.014, -0.004]} rotation={[0, 0, -0.35]}>
            <coneGeometry args={[0.005, 0.03, 5]} />
            <meshStandardMaterial color="#2b2733" />
          </mesh>
          {active && (
            <mesh ref={glowRef} position={[0, 0.074, 0]}>
              <sphereGeometry args={[0.006, 14, 12]} />
              <meshBasicMaterial color="#ff2a3a" toneMapped={false} />
            </mesh>
          )}
        </group>
      );
  }
}

/* -------------------------------------------------------------------------- */
/*  POI marker with clickable AZ / EN tooltip                                  */
/* -------------------------------------------------------------------------- */

interface PoiMarkerProps {
  poi: WorldPoi;
  position: Vec3Tuple;
  locale: Locale;
  selected: boolean;
  onToggle: (id: string) => void;
}

export function PoiMarker({ poi, position, locale, selected, onToggle }: PoiMarkerProps) {
  const [hovered, setHovered] = useState(false);
  const strings = MAP_STRINGS[locale];
  const ringColor = poi.kind === 'bossLair' ? '#ff4455' : '#f2c14e';

  return (
    <group
      position={position}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
        setCursor('pointer');
      }}
      onPointerOut={() => {
        setHovered(false);
        setCursor('auto');
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onToggle(poi.id);
      }}
    >
      {/* gold token base */}
      <mesh position={[0, 0.0012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.03, 0.036, 32]} />
        <meshBasicMaterial color={ringColor} transparent opacity={hovered || selected ? 0.95 : 0.5} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <PoiSilhouette kind={poi.kind} active={poi.active} />
      {/* generous invisible hit-volume */}
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.08, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {(hovered || selected) && (
        <Html position={[0, 0.095, 0]} center distanceFactor={0.75} zIndexRange={[40, 0]} style={{ pointerEvents: 'none' }}>
          <div className="w-56 -translate-y-full rounded-lg border border-amber-300/60 bg-stone-950/90 px-3 py-2 text-left shadow-xl shadow-black/60 backdrop-blur">
            <div className="text-[10px] font-semibold uppercase tracking-widest text-amber-300">{strings.kinds[poi.kind]}</div>
            <div className="text-sm font-semibold leading-tight text-amber-50">{poi.name[locale]}</div>
            <div className="mt-0.5 text-[11px] leading-snug text-stone-300">{poi.description[locale]}</div>
            <div className="mt-1 border-t border-white/10 pt-1 text-[10px] italic text-stone-400">
              {poi.name[locale === 'az' ? 'en' : 'az']}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Glowing hero pin                                                           */
/* -------------------------------------------------------------------------- */

interface HeroPinProps {
  player: PlayerMapState;
  position: Vec3Tuple;
  locale: Locale;
  isSelf: boolean;
  canScry: boolean;
  onScry: (playerId: string) => void;
}

export function HeroPin({ player, position, locale, isSelf, canScry, onScry }: HeroPinProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const color = useMemo(() => new THREE.Color(player.color), [player.color]);
  const strings = MAP_STRINGS[locale];

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const pulse = (t * 0.9) % 1;
    if (ringRef.current) {
      ringRef.current.scale.setScalar(0.6 + pulse * 1.6);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - pulse) * 0.8;
    }
    const pulse2 = (t * 0.9 + 0.5) % 1;
    if (ring2Ref.current) {
      ring2Ref.current.scale.setScalar(0.6 + pulse2 * 1.6);
      (ring2Ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - pulse2) * 0.8;
    }
    if (headRef.current) headRef.current.position.y = Math.sin(t * 2.2 + player.x) * 0.003;
  });

  return (
    <group
      position={position}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
        if (canScry) setCursor('pointer');
      }}
      onPointerOut={() => {
        setHovered(false);
        setCursor('auto');
      }}
      onDoubleClick={(e: ThreeEvent<MouseEvent>) => {
        if (!canScry) return;
        e.stopPropagation();
        onScry(player.playerId);
      }}
    >
      <group ref={headRef}>
        <mesh position={[0, 0.024, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.011, 0.048, 14]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.056, 0]}>
          <sphereGeometry args={[0.0145, 20, 16]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.056, 0]} scale={1.7}>
          <sphereGeometry args={[0.0145, 16, 12]} />
          <meshBasicMaterial color={color} transparent opacity={0.18} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
        {isSelf && (
          <mesh position={[0, 0.056, 0]}>
            <torusGeometry args={[0.021, 0.0016, 8, 28]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        )}
      </group>
      {/* pulsing ground rings */}
      <mesh ref={ringRef} position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.02, 0.026, 36]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ring2Ref} position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.02, 0.026, 36]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {/* light beam */}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.0022, 0.0022, 0.18, 8, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {/* hit volume */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.09, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <Html position={[0, 0.095, 0]} center distanceFactor={0.8} zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
        <div className="flex -translate-y-1/2 flex-col items-center gap-0.5">
          <div
            className="whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold text-white shadow-lg shadow-black/50"
            style={{ borderColor: player.color, background: 'rgba(12,10,20,0.82)' }}
          >
            {player.name}
            {isSelf ? ` Â· ${strings.you}` : ''}
          </div>
          {hovered && canScry && (
            <div className="whitespace-nowrap rounded bg-violet-900/90 px-2 py-0.5 text-[10px] text-violet-100">{strings.doubleClickPin}</div>
          )}
        </div>
      </Html>
    </group>
  );
}

