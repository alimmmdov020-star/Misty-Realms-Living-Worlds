import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLandingStore } from '../store/useLandingStore';
import { createArcanePortalTexture, createWoodPlankTexture } from './proceduralTextures';
import { TavernChair } from './TableOneStoryCards';

function ArcaneWizard({ isActive }: { isActive: boolean }) {
  const wizardRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const staffArmRef = useRef<THREE.Group>(null);
  const castArmRef = useRef<THREE.Group>(null);
  const crystalRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    if (wizardRef.current) {
      // Subtle breathing + turning slightly more toward the portal when active
      wizardRef.current.position.y = Math.sin(t * 1.8) * 0.015;
      const targetRotY = isActive ? -1.08 + Math.sin(t * 1.4) * 0.08 : -0.82;
      wizardRef.current.rotation.y = THREE.MathUtils.damp(wizardRef.current.rotation.y, targetRotY, 4.5, delta);
    }

    if (headRef.current) {
      const nod = isActive ? Math.sin(t * 2.5) * 0.1 + 0.08 : Math.sin(t * 1.1) * 0.03;
      const look = isActive ? Math.cos(t * 1.7) * 0.14 : 0;
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, nod, 5, delta);
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, look, 5, delta);
    }

    // Staff arm lifts and channels magic when Table 3 is active
    if (staffArmRef.current) {
      const lift = isActive ? -0.38 + Math.sin(t * 3.1) * 0.16 : -0.08;
      staffArmRef.current.rotation.x = THREE.MathUtils.damp(staffArmRef.current.rotation.x, lift, 6, delta);
    }

    // Left casting hand gestures over the portal
    if (castArmRef.current) {
      const waveX = isActive ? -0.78 + Math.cos(t * 3.4) * 0.18 : -0.25;
      const waveZ = isActive ? 0.25 + Math.sin(t * 2.8) * 0.15 : 0.15;
      castArmRef.current.rotation.x = THREE.MathUtils.damp(castArmRef.current.rotation.x, waveX, 6, delta);
      castArmRef.current.rotation.z = THREE.MathUtils.damp(castArmRef.current.rotation.z, waveZ, 6, delta);
    }

    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * (isActive ? 3.2 : 1.0);
      crystalRef.current.position.y = 1.84 + Math.sin(t * 3.5) * 0.035;
    }
  });

  return (
    <group ref={wizardRef} position={[1.26, 0, -0.45]} rotation={[0, -0.82, 0]}>
      {/* Robe lower skirt */}
      <mesh position={[0, 0.56, 0]} castShadow>
        <coneGeometry args={[0.42, 1.12, 14]} />
        <meshStandardMaterial color="#1d244b" roughness={0.72} />
      </mesh>
      {/* Gold robe trim ring */}
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.4, 0.018, 8, 24]} />
        <meshStandardMaterial color="#eab308" metalness={0.75} roughness={0.3} />
      </mesh>
      {/* Upper torso cloak & shoulders */}
      <mesh position={[0, 1.12, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.31, 0.52, 12]} />
        <meshStandardMaterial color="#252f63" roughness={0.68} />
      </mesh>
      {/* Golden arcane sash & belt */}
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.295, 0.305, 0.09, 14]} />
        <meshStandardMaterial color="#b45309" roughness={0.6} />
      </mesh>
      {/* Spellbook hanging on hip */}
      <mesh position={[-0.29, 0.84, 0.08]} rotation={[0.2, 0.2, 0.25]} castShadow>
        <boxGeometry args={[0.09, 0.22, 0.17]} />
        <meshStandardMaterial color="#581c1c" roughness={0.7} />
      </mesh>

      {/* Head, Silver Beard & Pointed Wizard Hat */}
      <group ref={headRef} position={[0, 1.48, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.175, 16, 16]} />
          <meshStandardMaterial color="#ecc49e" roughness={0.7} />
        </mesh>
        {/* Glowing arcane eyes */}
        <mesh position={[-0.058, 0.02, 0.155]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial color="#7ef4ff" />
        </mesh>
        <mesh position={[0.058, 0.02, 0.155]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial color="#7ef4ff" />
        </mesh>
        {/* Flowing silver beard */}
        <mesh position={[0, -0.17, 0.12]} rotation={[0.28, 0, 0]} castShadow>
          <coneGeometry args={[0.13, 0.36, 10]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
        </mesh>
        {/* Wide-brimmed crooked Wizard Hat */}
        <mesh position={[0, 0.13, 0]} rotation={[0.08, 0, -0.05]} castShadow>
          <cylinderGeometry args={[0.37, 0.39, 0.03, 18]} />
          <meshStandardMaterial color="#171d3d" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.37, -0.02]} rotation={[-0.14, 0, -0.1]} castShadow>
          <coneGeometry args={[0.21, 0.52, 14]} />
          <meshStandardMaterial color="#1d254f" roughness={0.7} />
        </mesh>
        {/* Hat gold band */}
        <mesh position={[0, 0.165, 0]} rotation={[Math.PI / 2 + 0.08, 0, 0]}>
          <torusGeometry args={[0.2, 0.022, 8, 20]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.28} />
        </mesh>
      </group>

      {/* Left Arm (Casting Gesture toward Table 3) */}
      <group ref={castArmRef} position={[-0.27, 1.28, 0.04]}>
        <mesh position={[-0.08, -0.18, 0.14]} rotation={[0.7, 0, 0.25]} castShadow>
          <coneGeometry args={[0.11, 0.42, 10]} />
          <meshStandardMaterial color="#252f63" roughness={0.7} />
        </mesh>
        <mesh position={[-0.12, -0.32, 0.28]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial color="#ecc49e" roughness={0.7} />
        </mesh>
      </group>

      {/* Right Arm + Gnarled Crystal Wizard Staff */}
      <group ref={staffArmRef} position={[0.28, 1.26, 0.06]}>
        <mesh position={[0.07, -0.16, 0.12]} rotation={[0.55, 0, -0.2]} castShadow>
          <coneGeometry args={[0.11, 0.4, 10]} />
          <meshStandardMaterial color="#252f63" roughness={0.7} />
        </mesh>
        {/* Staff shaft */}
        <group position={[0.13, -0.3, 0.22]}>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.024, 2.1, 10]} />
            <meshStandardMaterial color="#4a2c16" roughness={0.82} />
          </mesh>
          {/* Crown cradle */}
          <mesh position={[0, 1.72, 0]}>
            <torusGeometry args={[0.095, 0.018, 8, 16, Math.PI * 1.3]} />
            <meshStandardMaterial color="#d97706" metalness={0.75} roughness={0.3} />
          </mesh>
          {/* Floating Glowing Arcane Crystal */}
          <mesh ref={crystalRef} position={[0, 1.84, 0]}>
            <octahedronGeometry args={[0.082, 0]} />
            <meshBasicMaterial color={isActive ? '#7ef4ff' : '#38bdf8'} />
          </mesh>
          <pointLight
            position={[0, 1.84, 0]}
            color="#38bdf8"
            intensity={isActive ? 4.5 : 1.8}
            distance={4.5}
            decay={2}
          />
        </group>
      </group>
    </group>
  );
}

export function TableThreeWizardWorld() {
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const toggleMode = useLandingStore((s) => s.toggleMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);

  const isActive = selectedMode === 'living-world';
  const isHovered = hoveredMode === 'living-world';

  const woodTex = useMemo(() => createWoodPlankTexture(2, 2), []);
  const portalTex = useMemo(() => createArcanePortalTexture(), []);

  const dioramaRef = useRef<THREE.Group>(null);
  const outerHaloRef = useRef<THREE.Mesh>(null);
  const innerHaloRef = useRef<THREE.Mesh>(null);
  const ricochetArrowRef = useRef<THREE.Mesh>(null);
  const archerAmbushRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    // 1) Living 3D Night-Road Diorama & Arcane Rings levitate and spin above Table 3 when selected
    if (dioramaRef.current) {
      const targetY = isActive ? 1.07 + Math.sin(t * 2.2) * 0.035 : 0.935;
      const targetScale = isActive ? 1.12 : 0.92;
      dioramaRef.current.position.y = THREE.MathUtils.damp(dioramaRef.current.position.y, targetY, 5, delta);
      const s = THREE.MathUtils.damp(dioramaRef.current.scale.x, targetScale, 5, delta);
      dioramaRef.current.scale.setScalar(s);
    }

    if (outerHaloRef.current) {
      outerHaloRef.current.rotation.z += delta * (isActive ? 1.4 : 0.35);
    }
    if (innerHaloRef.current) {
      innerHaloRef.current.rotation.z -= delta * (isActive ? 2.1 : 0.5);
      innerHaloRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 1.8) * (isActive ? 0.24 : 0.05);
    }

    // 2) Lucky Ricochet Arrow Event inside the 3D World diorama!
    // Arrow shoots from roadside archer -> hits lucky shield by campfire -> bounces BACK to archer!
    if (ricochetArrowRef.current) {
      ricochetArrowRef.current.visible = isActive;
      if (isActive) {
        const phase = (t * 0.85) % 1;
        const archerPos = new THREE.Vector3(-0.42, 0.22, -0.28);
        const campPos = new THREE.Vector3(0.08, 0.18, 0.14);

        if (phase < 0.5) {
          const p = phase * 2;
          ricochetArrowRef.current.position.lerpVectors(archerPos, campPos, p);
          ricochetArrowRef.current.position.y += Math.sin(p * Math.PI) * 0.11;
        } else {
          const p = (phase - 0.5) * 2;
          ricochetArrowRef.current.position.lerpVectors(campPos, archerPos, p);
          ricochetArrowRef.current.position.y += Math.sin(p * Math.PI) * 0.18;
        }
      }
    }

    // Roadside summoned archer wobbles when his own arrow ricochets back!
    if (archerAmbushRef.current) {
      const phase = (t * 0.85) % 1;
      const hitWobble = isActive && phase > 0.88 ? Math.sin(t * 40) * 0.35 : 0;
      archerAmbushRef.current.rotation.z = THREE.MathUtils.damp(
        archerAmbushRef.current.rotation.z,
        hitWobble,
        12,
        delta
      );
    }

    if (auraRef.current) {
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = isActive ? 0.38 : isHovered ? 0.2 : 0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 6, delta);
    }
  });

  return (
    <group
      position={[4.6, 0, 0.9]}
      onClick={(e) => {
        e.stopPropagation();
        toggleMode('living-world');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredMode('living-world');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHoveredMode(null);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Floor selection halo */}
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0.3, 0.02, -0.1]}>
        <ringGeometry args={[1.55, 1.78, 40]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0} />
      </mesh>

      {/* Octagonal Arcane Pedestal Table */}
      <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.18, 1.22, 0.1, 8]} />
        <meshStandardMaterial map={woodTex} roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.43, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.46, 0.82, 8]} />
        <meshStandardMaterial color="#271d2b" roughness={0.8} />
      </mesh>

      {/* Glowing Arcane Portal Disc inlaid on Table 3 */}
      <mesh ref={outerHaloRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.916, 0]}>
        <circleGeometry args={[0.98, 36]} />
        <meshBasicMaterial map={portalTex} />
      </mesh>

      {/* 2 Tavern Chairs at Table 3 */}
      <TavernChair position={[-1.48, 0, 0.1]} rotationY={Math.PI / 2} />
      <TavernChair position={[-0.18, 0, -1.48]} rotationY={0.12} />

      {/* Levitating 3D Living World Diorama (Moonlit Night Road + Camp + Summoned Ambush) */}
      <group ref={dioramaRef} position={[0, 0.935, 0]}>
        {/* Orbiting golden & cyan portal halo */}
        <mesh ref={innerHaloRef} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
          <torusGeometry args={[0.78, 0.014, 8, 40]} />
          <meshBasicMaterial color="#7ef4ff" />
        </mesh>

        {/* Moonlit forest road strip */}
        <mesh rotation={[-Math.PI / 2, 0, 0.25]} position={[0, 0.02, 0]}>
          <planeGeometry args={[1.15, 0.34]} />
          <meshStandardMaterial color="#4b5563" roughness={0.9} />
        </mesh>

        {/* Campfire in the middle of the night road + resting adventurers */}
        <group position={[0.1, 0.03, 0.14]}>
          <mesh position={[0, 0.04, 0]}>
            <coneGeometry args={[0.045, 0.1, 7]} />
            <meshBasicMaterial color="#fb923c" />
          </mesh>
          <pointLight position={[0, 0.12, 0]} color="#fb923c" intensity={1.8} distance={1.8} decay={2} />
          {/* Sleeping party miniatures */}
          <mesh position={[0.13, 0.03, 0.04]} rotation={[0, 0.4, Math.PI / 2]}>
            <capsuleGeometry args={[0.032, 0.09, 6, 8]} />
            <meshStandardMaterial color="#3b82f6" roughness={0.7} />
          </mesh>
          <mesh position={[0.04, 0.03, -0.13]} rotation={[0, -0.5, Math.PI / 2]}>
            <capsuleGeometry args={[0.032, 0.09, 6, 8]} />
            <meshStandardMaterial color="#10b981" roughness={0.7} />
          </mesh>
        </group>

        {/* Summoned Roadside Archer & Assassin silhouettes + dark forest pines */}
        <group ref={archerAmbushRef} position={[-0.42, 0.03, -0.28]}>
          <mesh position={[0, 0.09, 0]}>
            <coneGeometry args={[0.055, 0.18, 8]} />
            <meshStandardMaterial color="#312e81" emissive="#4338ca" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.038, 8, 8]} />
            <meshStandardMaterial color="#1e1b4b" />
          </mesh>
        </group>
        <group position={[-0.18, 0.03, -0.4]}>
          <mesh position={[0, 0.085, 0]}>
            <coneGeometry args={[0.05, 0.17, 8]} />
            <meshStandardMaterial color="#4c1d95" emissive="#6d28d9" emissiveIntensity={0.4} />
          </mesh>
        </group>

        {/* Night pines */}
        {[
          [-0.54, 0.02, -0.1],
          [-0.32, 0.02, -0.48],
          [0.44, 0.02, -0.26],
          [0.48, 0.02, 0.28],
        ].map(([tx, ty, tz], idx) => (
          <mesh key={idx} position={[tx, ty + 0.12, tz]}>
            <coneGeometry args={[0.075, 0.24, 7]} />
            <meshStandardMaterial color="#132a2e" roughness={0.88} />
          </mesh>
        ))}

        {/* Animated Lucky Ricochet Arrow */}
        <mesh ref={ricochetArrowRef} position={[0, 0.2, 0]} visible={false}>
          <sphereGeometry args={[0.026, 8, 8]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      </group>

      {/* THE WIZARD standing beside Table 3 ("3-cüdə qırağda 1 büyücü var") */}
      <ArcaneWizard isActive={isActive} />
    </group>
  );
}
