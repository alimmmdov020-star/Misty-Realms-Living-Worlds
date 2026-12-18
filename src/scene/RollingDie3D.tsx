import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { createDracoGltfLoader } from './dracoGltfLoader';
import { CustomDieDefinition } from '../engine/types';
import { buildProceduralDieTexture } from '../engine/diceEngine';
import { useGameEngineStore } from '../store/useGameEngineStore';

interface RollingDieProps {
  nonce: number;
  die: CustomDieDefinition;
  resultNumber: number;
  isSecret: boolean;
  isCrit: boolean;
  isFail: boolean;
  viewerRole: 'dm' | 'player';
}

function ProceduralPolyhedron({ shape }: { shape: CustomDieDefinition['shape'] }) {
  if (shape === 'd4') return <tetrahedronGeometry args={[0.11, 0]} />;
  if (shape === 'd6') return <boxGeometry args={[0.145, 0.145, 0.145]} />;
  if (shape === 'd8') return <octahedronGeometry args={[0.105, 0]} />;
  if (shape === 'd12') return <dodecahedronGeometry args={[0.098, 0]} />;
  return <icosahedronGeometry args={[0.098, 0]} />;
}

/**
 * Dual-Mode 3D Rolling Die on Table 01:
 * - Procedural code-built 3D polyhedron with custom uploaded face image + crisp rolled number
 * - OR custom uploaded Meshy Pro .GLB 3D die!
 */
export function RollingDie3D({
  nonce,
  die,
  resultNumber,
  isSecret,
  isCrit,
  isFail,
  viewerRole,
}: RollingDieProps) {
  const dicePresentation = useGameEngineStore((s) => s.campaign.dicePresentation);
  const dieGroupRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const startTimeRef = useRef<number>(-1);
  const [settled, setSettled] = useState(false);
  const [loadedFaceImg, setLoadedFaceImg] = useState<HTMLImageElement | null>(null);
  const [loadedGlb, setLoadedGlb] = useState<THREE.Group | null>(null);

  // Load optional custom face image for procedural skin dice
  useEffect(() => {
    if (!die.faceImageUrl) {
      setLoadedFaceImg(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setLoadedFaceImg(img);
    img.onerror = () => setLoadedFaceImg(null);
    img.src = die.faceImageUrl;
  }, [die.faceImageUrl]);

  // Load optional custom Meshy Pro .GLB die
  useEffect(() => {
    if (die.renderMode !== 'custom-glb' || !die.glbUrl) {
      setLoadedGlb(null);
      return;
    }
    const loader = createDracoGltfLoader();
    loader.load(die.glbUrl, (gltf) => {
      const root = gltf.scene.clone(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const s = 0.19 / maxDim;
      root.scale.setScalar(s);
      root.position.set(-center.x * s, -center.y * s, -center.z * s);
      setLoadedGlb(root);
    });
  }, [die.renderMode, die.glbUrl]);

  const hideNumberForPlayer = isSecret && viewerRole === 'player';

  const faceTexture = useMemo(
    () => buildProceduralDieTexture(die, hideNumberForPlayer ? '?' : resultNumber, loadedFaceImg),
    [die, hideNumberForPlayer, resultNumber, loadedFaceImg]
  );

  // Reset roll toss physics whenever a new roll happens
  useEffect(() => {
    startTimeRef.current = -1;
    setSettled(false);
  }, [nonce]);

  useFrame(({ clock }) => {
    const now = clock.getElapsedTime();
    if (startTimeRef.current < 0) startTimeRef.current = now;
    const elapsed = now - startTimeRef.current;
    const isFast = dicePresentation === 'FAST_TRAYLESS';
    const dur = isFast ? 0.45 : 1.05;
    const p = Math.min(1, elapsed / dur);

    if (dieGroupRef.current) {
      if (isFast) {
        // FAST_TRAYLESS: Instant airborne 3D polyhedron spin suspended above the center!
        dieGroupRef.current.position.set(0.02, 1.32 + Math.sin(now * 3.2) * 0.03, 0.22);
      } else {
        // CINEMATIC_TRAY: Multi-bounce toss onto the clear oak rolling zone beside the map!
        const easeOut = 1 - Math.pow(1 - p, 3);
        const x = THREE.MathUtils.lerp(1.18, 0.84, easeOut);
        const z = THREE.MathUtils.lerp(0.62, 0.24, easeOut);
        const bounce = p < 1 ? Math.abs(Math.sin(p * Math.PI * 3.1)) * Math.pow(1 - p, 1.55) * 0.46 : 0;
        dieGroupRef.current.position.set(x, 0.99 + bounce, z);
      }

      if (p < 1) {
        dieGroupRef.current.rotation.x = (1 - p) * 14.5;
        dieGroupRef.current.rotation.y = (1 - p) * 11.2;
        dieGroupRef.current.rotation.z = (1 - p) * 8.4;
      } else {
        dieGroupRef.current.rotation.set(0.18, Math.sin(now * 1.1) * 0.18, 0);
        if (!settled) setSettled(true);
      }
    }

    if (haloRef.current) {
      const mat = haloRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = p >= 0.85 ? 0.55 + Math.sin(now * 4) * 0.18 : 0;
    }
  });

  const haloColor = hideNumberForPlayer
    ? '#a855f7'
    : isCrit
    ? '#fde047'
    : isFail
    ? '#ef4444'
    : '#67e8f9';

  return (
    <group>
      {/* Glowing landing ring on Table 01 clear dice zone */}
      <mesh ref={haloRef} rotation={[-Math.PI / 2, 0, 0]} position={[0.84, 0.922, 0.24]}>
        <ringGeometry args={[0.13, 0.21, 28]} />
        <meshBasicMaterial color={haloColor} transparent opacity={0} />
      </mesh>

      <group ref={dieGroupRef} position={[0.84, 0.99, 0.24]}>
        {die.renderMode === 'custom-glb' && loadedGlb ? (
          <primitive object={loadedGlb} />
        ) : (
          <mesh castShadow>
            <ProceduralPolyhedron shape={die.shape} />
            <meshStandardMaterial
              map={faceTexture}
              roughness={0.32}
              metalness={0.38}
              emissive={isCrit ? '#f59e0b' : isFail ? '#991b1b' : '#000000'}
              emissiveIntensity={isCrit ? 0.35 : isFail ? 0.25 : 0}
            />
          </mesh>
        )}

        {/* Crisp Floating Roll Result Pill right above the landed 3D Die */}
        {settled && (
          <Html position={[0, 0.26, 0]} center zIndexRange={[14, 0]}>
            <div
              className={`die-3d-result-pill ${
                hideNumberForPlayer ? 'is-secret' : isCrit ? 'is-crit' : isFail ? 'is-fail' : ''
              }`}
            >
              <span>{hideNumberForPlayer ? 'DM SECRET' : `D${die.sides}`}</span>
              <strong>{hideNumberForPlayer ? '???' : resultNumber}</strong>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
