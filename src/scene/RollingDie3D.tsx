import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { createDracoGltfLoader } from './dracoGltfLoader';
import { CustomDieDefinition } from '../engine/types';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useTableMapBoardStore } from '../store/useTableMapBoardStore';
import { InteractiveRollingDie3D } from './dice/InteractiveDiceStage';

interface RollingDieProps {
  nonce: number;
  die: CustomDieDefinition;
  resultNumber: number;
  isSecret: boolean;
  isCrit: boolean;
  isFail: boolean;
  viewerRole: 'dm' | 'player';
}

/**
 * AAA 3-Die Interactive Fantasy 3D Dice Engine for Table 01:
 * - D6 -> Ornate Obsidian-Gold D6 with exact 1..6 landing quaternions
 * - D20 -> Jeweled Arcane D20 with exact 1..20 landing quaternions + Crit/Fail FX
 * - Any other custom die (d4, d8, d12, d100, d2..d1000) -> Gothic Purple Lightning Hologram Polyhedron
 *   that materializes ANY rolled number or secret "???" seal as a live 3D hologram!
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
  const activeMap = useGameEngineStore((s) => s.activeMap);
  const isMapTuckedAside = useTableMapBoardStore((s) => s.isMapTuckedAside);
  const [loadedGlb, setLoadedGlb] = useState<THREE.Group | null>(null);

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

  const dieKind: 'd6' | 'd20' | 'custom-holo' =
    die.sides === 6 && die.shape === 'd6'
      ? 'd6'
      : die.sides === 20 && die.shape === 'd20'
        ? 'd20'
        : 'custom-holo';

  // When the 2D map is tucked aside or removed, roll right in the wide-open center of the oak table!
  const isDm = viewerRole === 'dm';
  const openCenterTable = isMapTuckedAside || activeMap.kind === 'none';
  const startPosition: [number, number, number] = openCenterTable
    ? isDm
      ? [-0.52, 1.38, -0.54]
      : [0.52, 1.38, 0.56]
    : isDm
      ? [-1.18, 1.38, -0.58]
      : [1.18, 1.38, 0.58];
  const landPosition: [number, number, number] = openCenterTable
    ? isDm
      ? [0.06, 0.91, -0.04]
      : [0.06, 0.91, 0.06]
    : isDm
      ? [-0.84, 0.91, -0.18]
      : [0.84, 0.91, 0.18];

  if (die.renderMode === 'custom-glb' && loadedGlb) {
    return (
      <group position={[landPosition[0], landPosition[1] + 0.1, landPosition[2]]}>
        <primitive object={loadedGlb} />
      </group>
    );
  }

  return (
    <InteractiveRollingDie3D
      nonce={nonce}
      dieKind={dieKind}
      sides={die.sides}
      resultNumber={resultNumber}
      isSecret={isSecret}
      isCrit={isCrit}
      isFail={isFail}
      viewerRole={viewerRole}
      startPosition={startPosition}
      landPosition={landPosition}
      fastMode={dicePresentation === 'FAST_TRAYLESS'}
    />
  );
}
