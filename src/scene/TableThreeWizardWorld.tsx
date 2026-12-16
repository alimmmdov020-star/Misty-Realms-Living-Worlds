import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useLandingStore } from '../store/useLandingStore';
import { createArcanePortalTexture, createSimpleMapTexture } from './proceduralTextures';
import { AssetModelLoader } from './AssetModelLoader';

export const TABLE_THREE_POS: [number, number, number] = [2.95, 0, 1.90];

/**
 * Table 03 — World Building, Arcane Grimoire & Living Parchment Table (Zero NPCs!).
 * Features our real Meshy leather spellbook (`prop_spellbook_leather_tome.glb`), unrolled
 * world-builder parchment, brass candlestick, rotating arcane rune sigil, and an emerging
 * holographic 3D world landscape projection when hovered or selected.
 */
export function TableThreeWizardWorld() {
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const selectMode = useLandingStore((s) => s.selectMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);

  const isActive = selectedMode === 'living-world';
  const isHovered = hoveredMode === 'living-world';

  const portalTex = useMemo(() => createArcanePortalTexture(), []);
  const flatMapTex = useMemo(() => createSimpleMapTexture(), []);

  const grimoireGroupRef = useRef<THREE.Group>(null);
  const dioramaRef = useRef<THREE.Group>(null);
  const vortexBeamRef = useRef<THREE.Mesh>(null);
  const outerHaloRef = useRef<THREE.Mesh>(null);
  const innerHaloRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const tableLightRef = useRef<THREE.PointLight>(null);

  const TABLETOP_Y = 0.835;

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    // Arcane Leather Spellbook gently levitates & breathes above its brass lectern when hovered/selected
    if (grimoireGroupRef.current) {
      const targetLift = isActive
        ? TABLETOP_Y + 0.14 + Math.sin(t * 2.4) * 0.022
        : isHovered
          ? TABLETOP_Y + 0.06 + Math.sin(t * 2.0) * 0.012
          : TABLETOP_Y + 0.008;
      const targetTilt = isActive ? 0.24 : isHovered ? 0.12 : 0.04;
      grimoireGroupRef.current.position.y = THREE.MathUtils.damp(
        grimoireGroupRef.current.position.y,
        targetLift,
        5,
        delta
      );
      grimoireGroupRef.current.rotation.x = THREE.MathUtils.damp(
        grimoireGroupRef.current.rotation.x,
        targetTilt,
        5,
        delta
      );
    }

    // Holographic 3D World Landscape rising from the World Parchment
    if (dioramaRef.current) {
      const targetY = isActive
        ? TABLETOP_Y + 0.20 + Math.sin(t * 2.1) * 0.025
        : isHovered
          ? TABLETOP_Y + 0.07
          : TABLETOP_Y + 0.015;
      const targetScaleY = isActive ? 1.05 : isHovered ? 0.42 : 0.08;
      const targetScaleXZ = isActive ? 0.92 : isHovered ? 0.72 : 0.56;
      dioramaRef.current.position.y = THREE.MathUtils.damp(dioramaRef.current.position.y, targetY, 4.8, delta);
      dioramaRef.current.scale.x = THREE.MathUtils.damp(dioramaRef.current.scale.x, targetScaleXZ, 4.8, delta);
      dioramaRef.current.scale.z = THREE.MathUtils.damp(dioramaRef.current.scale.z, targetScaleXZ, 4.8, delta);
      dioramaRef.current.scale.y = THREE.MathUtils.damp(dioramaRef.current.scale.y, targetScaleY, 4.8, delta);
    }

    if (vortexBeamRef.current) {
      const mat = vortexBeamRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = isActive ? 0.22 + Math.sin(t * 3.2) * 0.05 : isHovered ? 0.10 : 0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 5, delta);
      vortexBeamRef.current.rotation.y += delta * 1.1;
    }

    if (outerHaloRef.current) {
      outerHaloRef.current.rotation.z += delta * (isActive ? 1.4 : isHovered ? 0.7 : 0.28);
    }
    if (innerHaloRef.current) {
      innerHaloRef.current.rotation.z -= delta * (isActive ? 2.0 : 0.45);
      innerHaloRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 1.8) * (isActive ? 0.22 : 0.05);
    }

    if (auraRef.current) {
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = isActive ? 0.48 : isHovered ? 0.30 : 0;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 7, delta);
    }

    if (tableLightRef.current) {
      const targetInt = isActive ? 5.4 : isHovered ? 3.8 : 1.95;
      tableLightRef.current.intensity = THREE.MathUtils.damp(tableLightRef.current.intensity, targetInt, 6, delta);
    }
  });

  return (
    <group
      position={TABLE_THREE_POS}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        selectMode('living-world');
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
      {/* Subtle Arcane Floor Aura */}
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <ringGeometry args={[1.18, 1.46, 44]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Real Meshy Round Oak Table + 3 Carved Oak Chairs Grounded at Y = 0 */}
      <AssetModelLoader url="./models/tavern_table_round.glb" targetHeightMeters={0.835} />
      <AssetModelLoader
        url="./models/tavern_chair.glb"
        position={[-1.16, 0, 0.05]}
        rotation={[0, Math.PI / 2, 0]}
        targetHeightMeters={0.96}
      />
      <AssetModelLoader
        url="./models/tavern_chair.glb"
        position={[1.16, 0, -0.05]}
        rotation={[0, -Math.PI / 2, 0]}
        targetHeightMeters={0.96}
      />
      <AssetModelLoader
        url="./models/tavern_chair.glb"
        position={[0.05, 0, 1.18]}
        rotation={[0, Math.PI - 0.1, 0]}
        targetHeightMeters={0.96}
      />

      {/* World-Builder Parchment Scroll & Arcane Rune Sigil on Tabletop */}
      <group position={[-0.08, TABLETOP_Y + 0.008, -0.06]}>
        <mesh rotation={[-Math.PI / 2, 0, -0.05]} receiveShadow>
          <planeGeometry args={[0.94, 0.70]} />
          <meshStandardMaterial map={flatMapTex} roughness={0.82} />
        </mesh>
        <mesh position={[-0.47, 0.018, 0]} rotation={[Math.PI / 2, 0, -0.05]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.72, 12]} />
          <meshStandardMaterial color="#d8b980" roughness={0.76} />
        </mesh>
        <mesh position={[0.47, 0.018, 0]} rotation={[Math.PI / 2, 0, -0.05]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.72, 12]} />
          <meshStandardMaterial color="#d8b980" roughness={0.76} />
        </mesh>
      </group>

      <mesh ref={outerHaloRef} rotation={[-Math.PI / 2, 0, 0]} position={[-0.08, TABLETOP_Y + 0.013, -0.06]}>
        <circleGeometry args={[0.76, 36]} />
        <meshBasicMaterial map={portalTex} transparent opacity={isActive ? 0.92 : isHovered ? 0.68 : 0.44} />
      </mesh>

      {/* Vertical Arcane World-Projection Beam */}
      <mesh ref={vortexBeamRef} position={[-0.08, TABLETOP_Y + 0.22, -0.06]}>
        <cylinderGeometry args={[0.58, 0.68, 0.38, 24, 1, true]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Real Meshy Weathered Leather Arcane Grimoire (`prop_spellbook_leather_tome.glb`) */}
      <group ref={grimoireGroupRef} position={[0.36, TABLETOP_Y + 0.008, 0.32]} rotation={[0.04, -0.55, 0]}>
        <AssetModelLoader
          url="./models/external/prop_spellbook_leather_tome.glb"
          targetHeightMeters={0.14}
        />
      </group>

      {/* Brass Candlestick, Ale Tankard, Arcane Crystal Cluster & Purple Potion Flask on Table 3 */}
      <AssetModelLoader
        url="./models/tavern_candlestick.glb"
        position={[0.44, TABLETOP_Y, -0.34]}
        rotation={[0, 0.5, 0]}
        targetHeightMeters={0.27}
      />
      <AssetModelLoader
        url="./models/ale_tankard.glb"
        position={[-0.48, TABLETOP_Y, 0.34]}
        rotation={[0, -0.45, 0]}
        targetHeightMeters={0.21}
      />
      <AssetModelLoader
        url="./models/external/prop_arcane_crystals.glb"
        position={[-0.54, TABLETOP_Y, 0.04]}
        rotation={[0, 0.65, 0]}
        targetHeightMeters={0.22}
      />
      <AssetModelLoader
        url="./models/external/prop_purple_potion_flask.glb"
        position={[0.52, TABLETOP_Y, -0.06]}
        rotation={[0, -0.35, 0]}
        targetHeightMeters={0.19}
      />

      {/* Rising 3D Living World Terrain Miniature Projection (Zero NPCs — pure world landscape!) */}
      <group ref={dioramaRef} position={[-0.08, TABLETOP_Y + 0.015, -0.06]}>
        <mesh ref={innerHaloRef} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.11, 0]}>
          <torusGeometry args={[0.62, 0.012, 8, 36]} />
          <meshBasicMaterial color="#7ef4ff" />
        </mesh>

        {/* Sculpted Multi-Tiered Mossy Terrain Island, Cobble Path, Stone Arch & Layered Pines */}
        <mesh position={[0, 0.004, 0]} receiveShadow>
          <cylinderGeometry args={[0.56, 0.60, 0.024, 24]} />
          <meshStandardMaterial color="#2c4a30" roughness={0.9} />
        </mesh>
        <mesh position={[-0.08, 0.020, -0.05]} receiveShadow>
          <cylinderGeometry args={[0.38, 0.44, 0.022, 16]} />
          <meshStandardMaterial color="#375c3b" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.024, 0.02]} rotation={[0, 0.25, 0]} receiveShadow>
          <boxGeometry args={[0.88, 0.012, 0.13]} />
          <meshStandardMaterial color="#7b6d5a" roughness={0.92} />
        </mesh>
        {/* Tiny Ruined Stone Archway Straddling the Road */}
        <group position={[-0.08, 0.03, 0.04]} rotation={[0, 0.25, 0]}>
          <mesh position={[0, 0.048, -0.085]} castShadow>
            <boxGeometry args={[0.045, 0.09, 0.04]} />
            <meshStandardMaterial color="#8c8376" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.048, 0.085]} castShadow>
            <boxGeometry args={[0.045, 0.09, 0.04]} />
            <meshStandardMaterial color="#8c8376" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.098, 0]} castShadow>
            <boxGeometry args={[0.055, 0.032, 0.22]} />
            <meshStandardMaterial color="#7a7267" roughness={0.86} />
          </mesh>
        </group>
        <mesh position={[-0.28, 0.08, -0.18]} scale={[1.2, 0.85, 1.0]} castShadow>
          <coneGeometry args={[0.16, 0.22, 7]} />
          <meshStandardMaterial color="#334155" roughness={0.86} />
        </mesh>
        <mesh position={[0.26, 0.07, -0.20]} scale={[1.1, 0.75, 1.0]} castShadow>
          <coneGeometry args={[0.14, 0.19, 7]} />
          <meshStandardMaterial color="#3f4d63" roughness={0.86} />
        </mesh>

        {/* Glowing Roadside Campfire & Stylized Pine Forest */}
        <group position={[0.08, 0.025, 0.10]}>
          <mesh position={[0, 0.036, 0]}>
            <coneGeometry args={[0.038, 0.09, 7]} />
            <meshBasicMaterial color="#fb923c" />
          </mesh>
        </group>

        {(
          [
            [-0.42, 0.02, -0.08],
            [-0.24, 0.02, -0.36],
            [0.36, 0.02, -0.18],
            [0.38, 0.02, 0.22],
            [-0.18, 0.02, 0.26],
          ] as [number, number, number][]
        ).map(([tx, ty, tz], idx) => (
          <mesh key={idx} position={[tx, ty + 0.10, tz]}>
            <coneGeometry args={[0.062, 0.20, 7]} />
            <meshStandardMaterial color="#163b36" roughness={0.86} />
          </mesh>
        ))}
      </group>

      {(isActive || isHovered) && (
        <Sparkles
          position={[0.05, TABLETOP_Y + 0.28, 0.05]}
          scale={[1.1, 0.45, 1.1]}
          count={18}
          speed={0.45}
          size={2.2}
          color="#7ef4ff"
          opacity={0.75}
        />
      )}

      <pointLight
        ref={tableLightRef}
        position={[0.12, TABLETOP_Y + 0.55, 0.08]}
        color={isActive || isHovered ? '#67e8f9' : '#ffc278'}
        intensity={1.95}
        distance={4.6}
        decay={2}
      />
    </group>
  );
}
