import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { CharacterExpression, HandItemStyle, HatStyle, ModularPawnAppearance } from '../engine/types';

function createPawnFaceTexture(expression: CharacterExpression, skinColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle rosy stylized cheeks
  ctx.fillStyle = 'rgba(239, 118, 108, 0.25)';
  ctx.beginPath();
  ctx.ellipse(68, 150, 22, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(188, 150, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1b1410';
  ctx.fillStyle = '#1b1410';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';

  if (expression === 'lucky-star') {
    // Shining golden star eyes for Crits / 3x Nat 20!
    const drawStar = (cx: number, cy: number) => {
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 24 : 10;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawStar(86, 114);
    drawStar(170, 114);

    // Big ecstatic grin
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.arc(128, 162, 34, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#1b1410';
    ctx.stroke();
  } else if (expression === 'happy') {
    // Joyful curved laughing eyes
    ctx.beginPath();
    ctx.arc(86, 120, 18, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(170, 120, 18, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    // Smile
    ctx.beginPath();
    ctx.arc(128, 156, 26, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (expression === 'shocked') {
    // Wide startled eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(86, 112, 22, 0, Math.PI * 2);
    ctx.arc(170, 112, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(86, 112, 7, 0, Math.PI * 2);
    ctx.arc(170, 112, 7, 0, Math.PI * 2);
    ctx.fill();
    // Open O gasp mouth
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(128, 174, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'sweat') {
    // Nervous arched brows & worried eyes
    ctx.beginPath();
    ctx.arc(88, 118, 11, 0, Math.PI * 2);
    ctx.arc(168, 118, 11, 0, Math.PI * 2);
    ctx.fill();
    // Worried eyebrows
    ctx.beginPath();
    ctx.moveTo(64, 98);
    ctx.lineTo(102, 88);
    ctx.moveTo(192, 98);
    ctx.lineTo(154, 88);
    ctx.stroke();
    // Cartoon blue sweat drop
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(206, 70);
    ctx.quadraticCurveTo(222, 102, 206, 114);
    ctx.quadraticCurveTo(190, 102, 206, 70);
    ctx.fill();
    // Wavy nervous mouth
    ctx.beginPath();
    ctx.moveTo(96, 174);
    ctx.quadraticCurveTo(112, 162, 128, 174);
    ctx.quadraticCurveTo(144, 186, 160, 174);
    ctx.stroke();
  } else if (expression === 'talking') {
    // Bright lively eyes with highlight
    ctx.beginPath();
    ctx.arc(86, 114, 13, 0, Math.PI * 2);
    ctx.arc(170, 114, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(91, 109, 4.5, 0, Math.PI * 2);
    ctx.arc(175, 109, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Open speaking smile
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(128, 168, 22, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Calm charming neutral tabletop look
    ctx.beginPath();
    ctx.arc(86, 116, 12, 0, Math.PI * 2);
    ctx.arc(170, 116, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(90, 111, 4, 0, Math.PI * 2);
    ctx.arc(174, 111, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(106, 166);
    ctx.quadraticCurveTo(128, 176, 150, 164);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function PawnHatSocket({ hat, cloakColor }: { hat: HatStyle; cloakColor: string }) {
  if (hat === 'none') return null;

  if (hat === 'wizard-hat') {
    return (
      <group position={[0, 0.16, 0]}>
        <mesh rotation={[0.06, 0, -0.04]} castShadow>
          <cylinderGeometry args={[0.31, 0.33, 0.032, 18]} />
          <meshStandardMaterial color="#1d244b" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.21, -0.02]} rotation={[-0.14, 0, -0.08]} castShadow>
          <coneGeometry args={[0.18, 0.42, 14]} />
          <meshStandardMaterial color="#252f63" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.175, 0.02, 8, 20]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.82} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (hat === 'knight-helm') {
    return (
      <group position={[0, 0.06, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.24, -0.04]} rotation={[-0.35, 0, 0]} castShadow>
          <coneGeometry args={[0.055, 0.22, 8]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.55} />
        </mesh>
      </group>
    );
  }

  if (hat === 'ranger-hood') {
    return (
      <group position={[0, 0.1, -0.03]}>
        <mesh rotation={[-0.24, 0, 0]} castShadow>
          <coneGeometry args={[0.23, 0.3, 12]} />
          <meshStandardMaterial color={cloakColor} roughness={0.72} />
        </mesh>
      </group>
    );
  }

  if (hat === 'crown') {
    return (
      <group position={[0, 0.19, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.16, 0.14, 0.09, 10]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.88} roughness={0.22} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.14, 0.075, Math.sin(a) * 0.14]}>
              <coneGeometry args={[0.032, 0.09, 6]} />
              <meshStandardMaterial color="#fde047" metalness={0.9} roughness={0.2} />
            </mesh>
          );
        })}
      </group>
    );
  }

  // Tricorne adventurer hat
  return (
    <group position={[0, 0.17, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.29, 0.24, 0.06, 3]} />
        <meshStandardMaterial color="#3f2414" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.12, 12]} />
        <meshStandardMaterial color="#4e2e1b" roughness={0.75} />
      </mesh>
      <mesh position={[0.14, 0.14, 0.02]} rotation={[0.1, 0, -0.5]}>
        <coneGeometry args={[0.03, 0.16, 6]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
    </group>
  );
}

function PawnHandSocket({ item }: { item: HandItemStyle }) {
  if (item === 'none') return null;

  if (item === 'sword') {
    return (
      <group position={[0, -0.08, 0.16]} rotation={[0.6, 0, -0.25]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.03, 0.42, 0.055]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.86} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.02, 0]}>
          <boxGeometry args={[0.14, 0.03, 0.04]} />
          <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (item === 'moonbow') {
    return (
      <group position={[0.05, 0.02, 0.18]} rotation={[0, 0.4, 0.2]}>
        <mesh>
          <torusGeometry args={[0.22, 0.018, 8, 18, Math.PI * 1.15]} />
          <meshStandardMaterial color="#eab308" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0.02, 0.02, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.42, 6]} />
          <meshBasicMaterial color="#7ef4ff" />
        </mesh>
      </group>
    );
  }

  if (item === 'wizard-staff') {
    return (
      <group position={[0.04, 0.1, 0.12]} rotation={[0.22, 0, -0.1]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.02, 0.018, 0.85, 8]} />
          <meshStandardMaterial color="#58341c" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.48, 0]}>
          <octahedronGeometry args={[0.06, 0]} />
          <meshBasicMaterial color="#7ef4ff" />
        </mesh>
      </group>
    );
  }

  if (item === 'sealed-lantern') {
    return (
      <group position={[0.03, -0.05, 0.17]}>
        <mesh>
          <cylinderGeometry args={[0.065, 0.06, 0.16, 8]} />
          <meshStandardMaterial color="#a855f7" emissive="#9333ea" emissiveIntensity={0.9} />
        </mesh>
        <pointLight color="#c084fc" intensity={1.8} distance={2.2} decay={2} />
      </group>
    );
  }

  // Tavern Ale Tankard
  return (
    <group position={[0.02, -0.04, 0.15]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.058, 0.065, 0.14, 10]} />
        <meshStandardMaterial color="#653b20" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.072, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.022, 10]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.9} />
      </mesh>
    </group>
  );
}

/**
 * Modular Stylized "Roblox × Tabletop Pawn" Character with:
 * - Animated 2D Canvas expressive face (blinks/reacts to Crits, Fails, Talking)
 * - Snap-on Hat & Hand Weapon/Relic sockets
 * - Smooth seated banter animations around Table 01
 */
export function ModularPawn3D({
  name,
  roleLabel,
  appearance,
  position,
  rotationY = 0,
  talkPhase = 0,
  isSelected = false,
  onSelect,
}: {
  name: string;
  roleLabel: string;
  appearance: ModularPawnAppearance;
  position: [number, number, number];
  rotationY?: number;
  talkPhase?: number;
  isSelected?: boolean;
  onSelect?: () => void;
}) {
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  const faceTex = useMemo(
    () => createPawnFaceTexture(appearance.expression, appearance.skinColor),
    [appearance.expression, appearance.skinColor]
  );

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime() + talkPhase;
    const excited = appearance.expression === 'lucky-star' || appearance.expression === 'happy';
    const shocked = appearance.expression === 'shocked' || appearance.expression === 'sweat';

    if (headRef.current) {
      const lookYaw = Math.sin(t * 0.9) * 0.32;
      const bobPitch = shocked ? -0.1 + Math.sin(t * 14) * 0.04 : Math.sin(t * 2.8) * (excited ? 0.1 : 0.045);
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, lookYaw, 5, delta);
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, bobPitch, 6, delta);
    }

    if (torsoRef.current) {
      const bounce = excited ? Math.abs(Math.sin(t * 4.5)) * 0.045 : Math.sin(t * 1.8) * 0.012;
      torsoRef.current.position.y = THREE.MathUtils.damp(torsoRef.current.position.y, 0.62 + bounce, 7, delta);
      const lean = shocked ? -0.14 : 0.08;
      torsoRef.current.rotation.x = THREE.MathUtils.damp(torsoRef.current.rotation.x, lean, 5, delta);
    }

    if (rightArmRef.current) {
      const wave = excited ? -0.95 + Math.sin(t * 6) * 0.25 : -0.52 + Math.sin(t * 2.2) * 0.12;
      rightArmRef.current.rotation.x = THREE.MathUtils.damp(rightArmRef.current.rotation.x, wave, 6, delta);
    }
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Seated chunky toy/pawn lower torso on chair */}
      <mesh position={[-0.1, 0.52, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.08, 0.22, 6, 8]} />
        <meshStandardMaterial color="#1f1814" roughness={0.85} />
      </mesh>
      <mesh position={[0.1, 0.52, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.08, 0.22, 6, 8]} />
        <meshStandardMaterial color="#1f1814" roughness={0.85} />
      </mesh>

      {/* Main Customizable Torso & Limbs */}
      <group ref={torsoRef} position={[0, 0.62, -0.02]}>
        {/* Chunky Roblox/Pawn Torso */}
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.23, 0.48, 12]} />
          <meshStandardMaterial color={appearance.bodyColor} roughness={0.65} />
        </mesh>
        {/* Shoulder Cloak */}
        <mesh position={[0, 0.42, -0.02]} castShadow>
          <cylinderGeometry args={[0.25, 0.27, 0.13, 12]} />
          <meshStandardMaterial color={appearance.cloakColor} roughness={0.62} />
        </mesh>

        {/* Left Arm */}
        <mesh position={[-0.25, 0.3, 0.12]} rotation={[-0.55, 0, 0.22]} castShadow>
          <capsuleGeometry args={[0.065, 0.23, 6, 8]} />
          <meshStandardMaterial color={appearance.bodyColor} roughness={0.68} />
        </mesh>

        {/* Right Arm + Hand Gear Socket */}
        <group ref={rightArmRef} position={[0.25, 0.34, 0.08]}>
          <mesh position={[0, -0.1, 0.1]} rotation={[-0.5, 0, -0.18]} castShadow>
            <capsuleGeometry args={[0.065, 0.23, 6, 8]} />
            <meshStandardMaterial color={appearance.bodyColor} roughness={0.68} />
          </mesh>
          <group position={[0.02, -0.18, 0.22]}>
            <PawnHandSocket item={appearance.handItem} />
          </group>
        </group>

        {/* Expressive Oversized Stylized Head + Live 2D Face Decal + Hat Socket */}
        <group ref={headRef} position={[0, 0.69, 0.02]}>
          <mesh castShadow>
            <sphereGeometry args={[0.195, 20, 20]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.65} />
          </mesh>
          {/* Crisp Curved Front Face Patch */}
          <mesh position={[0, 0, 0.172]}>
            <planeGeometry args={[0.24, 0.24]} />
            <meshStandardMaterial map={faceTex} transparent roughness={0.6} />
          </mesh>

          <PawnHatSocket hat={appearance.hat} cloakColor={appearance.cloakColor} />
        </group>
      </group>

      {/* Clean floating tabletop nameplate */}
      <Html position={[0, 1.72, 0]} center distanceFactor={5.2} zIndexRange={[8, 0]}>
        <button
          type="button"
          onClick={() => onSelect?.()}
          className={`pawn-nameplate ${isSelected ? 'is-selected' : ''}`}
        >
          <strong>{name}</strong>
          <span>{roleLabel}</span>
        </button>
      </Html>
    </group>
  );
}
