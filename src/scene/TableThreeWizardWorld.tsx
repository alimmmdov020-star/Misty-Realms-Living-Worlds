import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLandingStore } from '../store/useLandingStore';
import { createArcanePortalTexture, createSimpleMapTexture, createWoodPlankTexture } from './proceduralTextures';
import { SeatedAdventurer, TavernChair } from './TableOneStoryCards';

/**
 * Grand Arcane Wizard standing on a raised rune dais right at the edge of Table 3,
 * towering above the seated players and animating the Map-to-3D World transition!
 */
function TransitionWizard({ isActive }: { isActive: boolean }) {
  const wizardRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const staffArmRef = useRef<THREE.Group>(null);
  const castArmRef = useRef<THREE.Group>(null);
  const crystalRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    if (wizardRef.current) {
      // Wizard looms over the table & leans forward dramatically during the Map -> 3D transition
      const floatLift = isActive ? 0.3 + Math.sin(t * 2.1) * 0.05 : 0.22 + Math.sin(t * 1.4) * 0.015;
      const forwardLean = isActive ? 0.14 : 0.04;
      wizardRef.current.position.y = THREE.MathUtils.damp(wizardRef.current.position.y, floatLift, 4.5, delta);
      wizardRef.current.rotation.x = THREE.MathUtils.damp(wizardRef.current.rotation.x, forwardLean, 4.5, delta);
    }

    if (headRef.current) {
      const lookDown = isActive ? 0.22 + Math.sin(t * 2.2) * 0.06 : 0.12;
      const sweepYaw = isActive ? Math.sin(t * 1.5) * 0.16 : 0;
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, lookDown, 5, delta);
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, sweepYaw, 5, delta);
    }

    // Sweeping both arms over the flat map to pull the 3D World upward
    if (staffArmRef.current) {
      const lift = isActive ? -0.78 + Math.sin(t * 2.8) * 0.22 : -0.18;
      staffArmRef.current.rotation.x = THREE.MathUtils.damp(staffArmRef.current.rotation.x, lift, 5.5, delta);
    }
    if (castArmRef.current) {
      const castX = isActive ? -0.95 + Math.cos(t * 3.1) * 0.22 : -0.32;
      const castZ = isActive ? 0.32 + Math.sin(t * 2.4) * 0.18 : 0.14;
      castArmRef.current.rotation.x = THREE.MathUtils.damp(castArmRef.current.rotation.x, castX, 5.5, delta);
      castArmRef.current.rotation.z = THREE.MathUtils.damp(castArmRef.current.rotation.z, castZ, 5.5, delta);
    }

    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * (isActive ? 4.0 : 1.1);
      crystalRef.current.position.y = 1.86 + Math.sin(t * 3.8) * 0.04;
    }
  });

  return (
    <group position={[0.92, 0, -0.92]}>
      {/* Raised Arcane Stone Dais at the table edge so the Wizard towers over the seated players */}
      <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.58, 0.68, 0.22, 12]} />
        <meshStandardMaterial color="#272134" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.225, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.46, 0.55, 24]} />
        <meshBasicMaterial color={isActive ? '#7ef4ff' : '#fbbf24'} transparent opacity={isActive ? 0.75 : 0.3} />
      </mesh>

      <group ref={wizardRef} position={[0, 0.22, 0]} rotation={[0, -0.76, 0]} scale={1.16}>
        {/* Robe lower skirt */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <coneGeometry args={[0.43, 1.14, 14]} />
          <meshStandardMaterial color="#1b224a" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.41, 0.018, 8, 24]} />
          <meshStandardMaterial color="#eab308" metalness={0.78} roughness={0.28} />
        </mesh>
        {/* Upper torso */}
        <mesh position={[0, 1.12, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.32, 0.54, 12]} />
          <meshStandardMaterial color="#252f63" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[0.3, 0.31, 0.09, 14]} />
          <meshStandardMaterial color="#b45309" roughness={0.6} />
        </mesh>

        {/* Head, Beard & Wizard Hat */}
        <group ref={headRef} position={[0, 1.48, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.175, 16, 16]} />
            <meshStandardMaterial color="#ecc49e" roughness={0.7} />
          </mesh>
          <mesh position={[-0.058, 0.02, 0.155]}>
            <sphereGeometry args={[0.023, 8, 8]} />
            <meshBasicMaterial color="#7ef4ff" />
          </mesh>
          <mesh position={[0.058, 0.02, 0.155]}>
            <sphereGeometry args={[0.023, 8, 8]} />
            <meshBasicMaterial color="#7ef4ff" />
          </mesh>
          <mesh position={[0, -0.17, 0.12]} rotation={[0.28, 0, 0]} castShadow>
            <coneGeometry args={[0.13, 0.36, 10]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.13, 0]} rotation={[0.08, 0, -0.05]} castShadow>
            <cylinderGeometry args={[0.38, 0.4, 0.03, 18]} />
            <meshStandardMaterial color="#171d3d" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.38, -0.02]} rotation={[-0.14, 0, -0.1]} castShadow>
            <coneGeometry args={[0.21, 0.54, 14]} />
            <meshStandardMaterial color="#1d254f" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.165, 0]} rotation={[Math.PI / 2 + 0.08, 0, 0]}>
            <torusGeometry args={[0.2, 0.022, 8, 20]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.28} />
          </mesh>
        </group>

        {/* Left Casting Arm pulling the 3D World out of the map */}
        <group ref={castArmRef} position={[-0.27, 1.28, 0.04]}>
          <mesh position={[-0.08, -0.18, 0.16]} rotation={[0.75, 0, 0.25]} castShadow>
            <coneGeometry args={[0.11, 0.42, 10]} />
            <meshStandardMaterial color="#252f63" roughness={0.7} />
          </mesh>
          <mesh position={[-0.12, -0.32, 0.3]}>
            <sphereGeometry args={[0.058, 10, 10]} />
            <meshBasicMaterial color={isActive ? '#7ef4ff' : '#ecc49e'} />
          </mesh>
        </group>

        {/* Right Staff Arm */}
        <group ref={staffArmRef} position={[0.28, 1.26, 0.06]}>
          <mesh position={[0.07, -0.16, 0.12]} rotation={[0.55, 0, -0.2]} castShadow>
            <coneGeometry args={[0.11, 0.4, 10]} />
            <meshStandardMaterial color="#252f63" roughness={0.7} />
          </mesh>
          <group position={[0.13, -0.3, 0.22]}>
            <mesh position={[0, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.024, 2.1, 10]} />
              <meshStandardMaterial color="#4a2c16" roughness={0.82} />
            </mesh>
            <mesh position={[0, 1.72, 0]}>
              <torusGeometry args={[0.098, 0.018, 8, 16, Math.PI * 1.3]} />
              <meshStandardMaterial color="#d97706" metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh ref={crystalRef} position={[0, 1.86, 0]}>
              <octahedronGeometry args={[0.088, 0]} />
              <meshBasicMaterial color={isActive ? '#7ef4ff' : '#38bdf8'} />
            </mesh>
            <pointLight
              position={[0, 1.86, 0]}
              color="#38bdf8"
              intensity={isActive ? 5.2 : 2.0}
              distance={5}
              decay={2}
            />
          </group>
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
  const flatMapTex = useMemo(() => createSimpleMapTexture(), []);

  const dioramaRef = useRef<THREE.Group>(null);
  const vortexBeamRef = useRef<THREE.Mesh>(null);
  const outerHaloRef = useRef<THREE.Mesh>(null);
  const innerHaloRef = useRef<THREE.Mesh>(null);
  const ricochetArrowRef = useRef<THREE.Mesh>(null);
  const archerAmbushRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    // Map -> 3D World Transition Animation!
    // Idle: flat map on table (3D world collapsed near 0). Active: Wizard lifts the 3D world out of the map!
    if (dioramaRef.current) {
      const targetY = isActive ? 1.18 + Math.sin(t * 2.2) * 0.04 : 0.915;
      const targetScaleY = isActive ? 1.16 : 0.08;
      const targetScaleXZ = isActive ? 1.14 : 0.65;
      dioramaRef.current.position.y = THREE.MathUtils.damp(dioramaRef.current.position.y, targetY, 4.8, delta);
      dioramaRef.current.scale.x = THREE.MathUtils.damp(dioramaRef.current.scale.x, targetScaleXZ, 4.8, delta);
      dioramaRef.current.scale.z = THREE.MathUtils.damp(dioramaRef.current.scale.z, targetScaleXZ, 4.8, delta);
      dioramaRef.current.scale.y = THREE.MathUtils.damp(dioramaRef.current.scale.y, targetScaleY, 4.8, delta);
    }

    // Glowing vertical transition beam connecting the flat map to the rising 3D world
    if (vortexBeamRef.current) {
      const mat = vortexBeamRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = isActive ? 0.24 + Math.sin(t * 3.5) * 0.06 : 0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 5, delta);
      vortexBeamRef.current.rotation.y += delta * 1.2;
    }

    if (outerHaloRef.current) {
      outerHaloRef.current.rotation.z += delta * (isActive ? 1.5 : 0.3);
    }
    if (innerHaloRef.current) {
      innerHaloRef.current.rotation.z -= delta * (isActive ? 2.2 : 0.45);
      innerHaloRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 1.8) * (isActive ? 0.26 : 0.05);
    }

    // Lucky Ricochet Arrow inside the manifested 3D night-road world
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
      const targetOp = isActive ? 0.4 : isHovered ? 0.2 : 0;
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
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0.25, 0.02, -0.18]}>
        <ringGeometry args={[1.65, 1.9, 40]} />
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

      {/* Flat Map on Table 3 + Arcane Portal Sigil underneath */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.914, 0]}>
        <planeGeometry args={[1.12, 0.84]} />
        <meshStandardMaterial map={flatMapTex} roughness={0.8} />
      </mesh>
      <mesh ref={outerHaloRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.917, 0]}>
        <circleGeometry args={[0.98, 36]} />
        <meshBasicMaterial map={portalTex} transparent opacity={isActive ? 0.92 : 0.42} />
      </mesh>

      {/* Vertical Map-to-3D Transition Vortex Cylinder */}
      <mesh ref={vortexBeamRef} position={[0, 1.12, 0]}>
        <cylinderGeometry args={[0.78, 0.88, 0.42, 24, 1, true]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Seated Players around Table 3 looking up in awe as the Wizard raises the 3D World! */}
      <TavernChair position={[-1.46, 0, 0.08]} rotationY={Math.PI / 2} />
      <SeatedAdventurer
        position={[-1.42, 0, 0.08]}
        rotationY={Math.PI / 2}
        tunicColor="#312e81"
        cloakColor="#6366f1"
        hatKind="hood"
        talkPhase={1.2}
        isActive={isActive}
      />

      <TavernChair position={[-0.22, 0, 1.48]} rotationY={Math.PI - 0.15} />
      <SeatedAdventurer
        position={[-0.22, 0, 1.44]}
        rotationY={Math.PI - 0.15}
        tunicColor="#7f1d1d"
        cloakColor="#dc2626"
        hatKind="circlet"
        talkPhase={3.4}
        isActive={isActive}
      />

      {/* Rising 3D Living World Diorama emerging out of the flat map */}
      <group ref={dioramaRef} position={[0, 0.915, 0]}>
        <mesh ref={innerHaloRef} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
          <torusGeometry args={[0.78, 0.014, 8, 40]} />
          <meshBasicMaterial color="#7ef4ff" />
        </mesh>

        <mesh rotation={[-Math.PI / 2, 0, 0.25]} position={[0, 0.02, 0]}>
          <planeGeometry args={[1.15, 0.34]} />
          <meshStandardMaterial color="#4b5563" roughness={0.9} />
        </mesh>

        {/* Campfire & resting heroes */}
        <group position={[0.1, 0.03, 0.14]}>
          <mesh position={[0, 0.04, 0]}>
            <coneGeometry args={[0.045, 0.1, 7]} />
            <meshBasicMaterial color="#fb923c" />
          </mesh>
          <pointLight position={[0, 0.12, 0]} color="#fb923c" intensity={1.8} distance={1.8} decay={2} />
          <mesh position={[0.13, 0.03, 0.04]} rotation={[0, 0.4, Math.PI / 2]}>
            <capsuleGeometry args={[0.032, 0.09, 6, 8]} />
            <meshStandardMaterial color="#3b82f6" roughness={0.7} />
          </mesh>
          <mesh position={[0.04, 0.03, -0.13]} rotation={[0, -0.5, Math.PI / 2]}>
            <capsuleGeometry args={[0.032, 0.09, 6, 8]} />
            <meshStandardMaterial color="#10b981" roughness={0.7} />
          </mesh>
        </group>

        {/* Invisible DM summoned roadside Archer & Assassin */}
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

        <mesh ref={ricochetArrowRef} position={[0, 0.2, 0]} visible={false}>
          <sphereGeometry args={[0.026, 8, 8]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      </group>

      {/* THE GRAND TRANSITION WIZARD standing right at the edge towering over the players & map */}
      <TransitionWizard isActive={isActive} />
    </group>
  );
}
