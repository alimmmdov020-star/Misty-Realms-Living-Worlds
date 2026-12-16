import { useMemo } from 'react';
import { ThreeEvent, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getBlockWorldPosition,
  getFloorHeight,
  getModularBlockDef,
  MODULAR_GRID_SIZE,
  MODULAR_WALL_THICKNESS,
  ModularBlockInstance,
} from '../engine/modularBuilding';
import { getModularMaterial } from './modularTextures';
import { AssetModelLoader } from './AssetModelLoader';

/**
 * Multi-face box where +Z (inner) and -Z (outer) and edges carry independent materials!
 * BoxGeometry material group order in Three.js:
 * [0: +X right, 1: -X left, 2: +Y top, 3: -Y bottom, 4: +Z front/inner, 5: -Z back/outer]
 */
function MultiFaceWallBox({
  position,
  size,
  innerTex,
  outerTex,
  trimTex,
  innerTint,
  outerTint,
  tileMeters = 2.0,
}: {
  position: [number, number, number];
  size: [number, number, number];
  innerTex: string;
  outerTex: string;
  trimTex: string;
  innerTint?: string;
  outerTint?: string;
  tileMeters?: number;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const [w, h, d] = size;

  const materials = useMemo(() => {
    const rx = Math.max(0.25, w / tileMeters);
    const ry = Math.max(0.25, h / tileMeters);
    const innerMat = getModularMaterial(innerTex, {
      repeatX: rx,
      repeatY: ry,
      tint: innerTint,
      onTextureReady: invalidate,
    });
    const outerMat = getModularMaterial(outerTex, {
      repeatX: rx,
      repeatY: ry,
      tint: outerTint,
      onTextureReady: invalidate,
    });
    const edgeMat = getModularMaterial(trimTex, {
      repeatX: Math.max(0.2, d / tileMeters),
      repeatY: ry,
      onTextureReady: invalidate,
    });
    return [edgeMat, edgeMat, edgeMat, edgeMat, innerMat, outerMat];
  }, [w, h, d, innerTex, outerTex, trimTex, innerTint, outerTint, tileMeters, invalidate]);

  return (
    <mesh position={position} material={materials} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
    </mesh>
  );
}

/**
 * Multi-face horizontal slab where +Y (top floor) and -Y (bottom ceiling) have completely separate textures!
 * Enables true `mod_floor_ceiling_dual`: oak planks on top, dark wooden ceiling beams underneath.
 */
function MultiFaceSlabBox({
  position,
  size,
  topTex,
  bottomTex,
  trimTex,
}: {
  position: [number, number, number];
  size: [number, number, number];
  topTex: string;
  bottomTex: string;
  trimTex: string;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const [w, h, d] = size;

  const materials = useMemo(() => {
    const topMat = getModularMaterial(topTex, {
      repeatX: w / 2.0,
      repeatY: d / 2.0,
      onTextureReady: invalidate,
    });
    const bottomMat = getModularMaterial(bottomTex, {
      repeatX: w / 2.0,
      repeatY: d / 2.0,
      onTextureReady: invalidate,
    });
    const sideMat = getModularMaterial(trimTex, {
      repeatX: w / 2.0,
      repeatY: Math.max(0.2, h / 1.5),
      onTextureReady: invalidate,
    });
    return [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];
  }, [w, h, d, topTex, bottomTex, trimTex, invalidate]);

  return (
    <mesh position={position} material={materials} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
    </mesh>
  );
}

function ModularBlockNode({
  block,
  isSelected,
  onSelect,
}: {
  block: ModularBlockInstance;
  isSelected: boolean;
  onSelect?: (block: ModularBlockInstance, e: ThreeEvent<MouseEvent>) => void;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const def = getModularBlockDef(block.blockType);
  const worldPos = getBlockWorldPosition(block);
  const rotYRad = (block.rotationY * Math.PI) / 180;
  const H = getFloorHeight(block.gridPos[1]);
  const W = MODULAR_GRID_SIZE;
  const T = MODULAR_WALL_THICKNESS;

  const innerTex = block.faceTextures.inner ?? 'plaster_cream_warm';
  const outerTex = block.faceTextures.outer ?? 'stone_cobble_medieval';
  const topTex = block.faceTextures.top ?? 'wood_oak_warm_planks';
  const bottomTex = block.faceTextures.bottom ?? 'wood_ceiling_beams';
  const trimTex = block.faceTextures.trim ?? 'wood_ceiling_beams';
  const innerTint = block.faceTints?.inner;
  const outerTint = block.faceTints?.outer;

  const trimMat = useMemo(
    () => getModularMaterial(trimTex, { repeatX: 1, repeatY: 1, onTextureReady: invalidate }),
    [trimTex, invalidate]
  );
  const oakMat = useMemo(
    () => getModularMaterial('wood_oak_warm_planks', { repeatX: 1, repeatY: 1, onTextureReady: invalidate }),
    [invalidate]
  );
  const ironMat = useMemo(() => getModularMaterial('iron_forged_dark'), []);
  const glassMat = useMemo(() => getModularMaterial('glass_leaded_amber'), []);
  const stoneMat = useMemo(
    () => getModularMaterial('stone_ashlar_castle', { repeatX: 1, repeatY: 1, onTextureReady: invalidate }),
    [invalidate]
  );
  const cobbleMat = useMemo(
    () => getModularMaterial('stone_cobble_medieval', { repeatX: 1, repeatY: 0.55, onTextureReady: invalidate }),
    [invalidate]
  );
  const plasterMat = useMemo(
    () => getModularMaterial(innerTex, { repeatX: 3.5, repeatY: 1.5, tint: innerTint, onTextureReady: invalidate }),
    [innerTex, innerTint, invalidate]
  );
  const gableSpanTiles = block.spanTilesOverride ?? 7;
  const gableHalfSpan = (gableSpanTiles * W) / 2;
  const gablePeakY = gableHalfSpan * 0.45;
  const gableGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-gableHalfSpan, 0);
    shape.lineTo(gableHalfSpan, 0);
    shape.lineTo(0, gablePeakY);
    shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, { depth: MODULAR_WALL_THICKNESS, bevelEnabled: false });
    geom.translate(0, 0, -MODULAR_WALL_THICKNESS / 2);
    return geom;
  }, [gableHalfSpan, gablePeakY]);
  const lanternGlowMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffe3a3',
        emissive: new THREE.Color('#ff9d2e'),
        emissiveIntensity: 2.2,
        roughness: 0.2,
      }),
    []
  );
  const forgeEmberMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ff9033',
        emissive: new THREE.Color('#ff4d00'),
        emissiveIntensity: 2.6,
        roughness: 0.35,
      }),
    []
  );
  const runeCyanMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#7dd3fc',
        emissive: new THREE.Color('#0ea5e9'),
        emissiveIntensity: 2.8,
        roughness: 0.18,
      }),
    []
  );
  const redFabricMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#9f2a2a',
        roughness: 0.88,
        metalness: 0.02,
      }),
    []
  );
  const steelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#9aa4b2',
        metalness: 0.78,
        roughness: 0.32,
      }),
    []
  );
  const waterMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        roughness: 0.14,
        metalness: 0.15,
        transparent: true,
        opacity: 0.82,
      }),
    []
  );

  // Wall blocks sit along the back edge (-W/2 + T/2) of their 2x2m grid cell so adjacent corners meet cleanly!
  const wallZ = -W / 2 + T / 2;
  const insertState = block.insert?.state ?? 'closed';

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onSelect) return;
    e.stopPropagation();
    onSelect(block, e);
  };

  return (
    <group
      position={worldPos}
      rotation={[0, rotYRad, 0]}
      onClick={handleClick}
    >
      {/* Selection highlight ring */}
      {isSelected && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.72, 0.94, 4]} />
          <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* 1. SOLID WALL (Renders real 4K Meshy 3D hybrid/plaster wall in default theme; supports Paint & Rubble!) */}
      {block.blockType === 'mod_wall_solid' && (
        <group position={[0, 0, wallZ]}>
          {block.damageState === 'rubble' ? (
            <>
              <MultiFaceWallBox
                position={[0, 0.42, 0]}
                size={[W, 0.84, T + 0.14]}
                innerTex={innerTex}
                outerTex={outerTex}
                trimTex={trimTex}
                innerTint={innerTint}
                outerTint={outerTint}
              />
              <mesh position={[-0.48, 0.94, 0.05]} rotation={[0.15, 0.4, 0.2]} material={stoneMat} castShadow>
                <dodecahedronGeometry args={[0.26, 0]} />
              </mesh>
              <mesh position={[0.42, 0.9, -0.06]} rotation={[0.2, -0.3, -0.15]} material={stoneMat} castShadow>
                <dodecahedronGeometry args={[0.22, 0]} />
              </mesh>
            </>
          ) : !block.damageState || block.damageState === 'intact' ? (
            outerTex === 'stone_cobble_medieval' &&
            innerTex === 'plaster_cream_warm' &&
            !innerTint &&
            !outerTint ? (
              <AssetModelLoader
                url={
                  block.gridPos[1] <= 0
                    ? './models/modular/wall_hybrid_stone_wood.glb'
                    : './models/modular/wall_solid_plaster_timber.glb'
                }
                fitBoxMeters={[W + 0.04, H + 0.02, T + 0.06]}
                fallback={
                  <MultiFaceWallBox
                    position={[0, H / 2, 0]}
                    size={[W, H, T]}
                    innerTex={innerTex}
                    outerTex={outerTex}
                    trimTex={trimTex}
                  />
                }
              />
            ) : (
              <MultiFaceWallBox
                position={[0, H / 2, 0]}
                size={[W, H, T]}
                innerTex={innerTex}
                outerTex={outerTex}
                trimTex={trimTex}
                innerTint={innerTint}
                outerTint={outerTint}
              />
            )
          ) : (
            <>
              <MultiFaceWallBox
                position={[0, H / 2, 0]}
                size={[W, H, T]}
                innerTex={innerTex}
                outerTex={outerTex}
                trimTex={trimTex}
                innerTint={innerTint}
                outerTint={outerTint}
              />
              <mesh position={[0.12, H * 0.56, T / 2 + 0.015]} rotation={[0, 0, 0.34]} material={ironMat}>
                <boxGeometry args={[0.07, 1.45, 0.02]} />
              </mesh>
              <mesh position={[-0.18, H * 0.4, T / 2 + 0.015]} rotation={[0, 0, -0.42]} material={ironMat}>
                <boxGeometry args={[0.06, 0.95, 0.02]} />
              </mesh>
            </>
          )}
        </group>
      )}

      {/* 1B. NEW 3D SCULPTED SEAMLESS WALL PANELS (Exact 2.02m x H x 0.34m grid-fit!) */}
      {(block.blockType === 'mod_wall_stone_3d' ||
        block.blockType === 'mod_wall_wood_3d' ||
        block.blockType === 'mod_wall_hybrid_3d' ||
        block.blockType === 'mod_wall_plaster_3d') && (
        <group position={[0, 0, wallZ]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/wall_hybrid_stone_wood.glb'}
            fitBoxMeters={[W + 0.04, H + 0.02, T + 0.06]}
            fallback={
              <MultiFaceWallBox
                position={[0, H / 2, 0]}
                size={[W, H, T]}
                innerTex={innerTex}
                outerTex={outerTex}
                trimTex={trimTex}
              />
            }
          />
        </group>
      )}

      {/* 1C. 3D HOLLOW WINDOW WALL + HINGED REAL MESHY LEADED GLASS INSERT */}
      {block.blockType === 'mod_wall_window_3d' && (
        <group position={[0, 0, wallZ]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/wall_window_opening.glb'}
            fitBoxMeters={[W + 0.04, H + 0.02, T + 0.06]}
            fallback={
              <group>
                <MultiFaceWallBox position={[0, 0.55, 0]} size={[W, 1.1, T]} innerTex={innerTex} outerTex={outerTex} trimTex={trimTex} />
                <MultiFaceWallBox position={[0, 2.65 + (H - 2.65) / 2, 0]} size={[W, H - 2.65, T]} innerTex={innerTex} outerTex={outerTex} trimTex={trimTex} />
                <MultiFaceWallBox position={[-0.8, 1.875, 0]} size={[0.4, 1.55, T]} innerTex={innerTex} outerTex={outerTex} trimTex={trimTex} />
                <MultiFaceWallBox position={[0.8, 1.875, 0]} size={[0.4, 1.55, T]} innerTex={innerTex} outerTex={outerTex} trimTex={trimTex} />
              </group>
            }
          />
          {insertState !== 'broken' && (
            <group
              position={[-0.45, H * 0.42, 0]}
              rotation={[0, insertState === 'open' ? -Math.PI * 0.42 : 0, 0]}
            >
              <AssetModelLoader
                url={def.insertGlbUrl ?? './models/modular/inserts/window_leaded_glass.glb'}
                fitBoxMeters={[0.92, H * 0.34, 0.09]}
                pivotMode="hinge-left"
                fallback={
                  <mesh position={[0.45, H * 0.16, 0]} material={glassMat}>
                    <boxGeometry args={[0.92, H * 0.34, 0.05]} />
                  </mesh>
                }
              />
            </group>
          )}
        </group>
      )}

      {/* 1D. 3D HOLLOW DOORWAY WALL + HINGED REAL MESHY OAK DOOR INSERT */}
      {block.blockType === 'mod_wall_door_3d' && (
        <group position={[0, 0, wallZ]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/wall_door_opening.glb'}
            fitBoxMeters={[W + 0.04, H + 0.02, T + 0.06]}
            fallback={
              <group>
                <MultiFaceWallBox position={[-0.81, H / 2, 0]} size={[0.38, H, T]} innerTex={innerTex} outerTex={outerTex} trimTex={trimTex} />
                <MultiFaceWallBox position={[0.81, H / 2, 0]} size={[0.38, H, T]} innerTex={innerTex} outerTex={outerTex} trimTex={trimTex} />
                <MultiFaceWallBox position={[0, 2.55 + (H - 2.55) / 2, 0]} size={[1.24, H - 2.55, T]} innerTex={innerTex} outerTex={outerTex} trimTex={trimTex} />
              </group>
            }
          />
          <group
            position={[-0.46, 0, 0]}
            rotation={[0, insertState === 'open' ? Math.PI * 0.45 : 0, 0]}
          >
            <AssetModelLoader
              url={def.insertGlbUrl ?? './models/modular/inserts/door_rect_wooden.glb'}
              fitBoxMeters={[0.94, H * 0.57, 0.11]}
              pivotMode="hinge-left"
              fallback={
                <mesh position={[0.46, H * 0.285, 0]} material={oakMat} castShadow>
                  <boxGeometry args={[0.94, H * 0.57, 0.09]} />
                </mesh>
              }
            />
          </group>
        </group>
      )}

      {/* 1E. 90-DEGREE SCULPTED CORNER JOINER PILLARS (Stone, Wood & Hybrid!) */}
      {(block.blockType === 'mod_corner_stone' ||
        block.blockType === 'mod_corner_wood' ||
        block.blockType === 'mod_corner_hybrid') && (
        <group position={[-W / 2 + 0.15, 0, -W / 2 + 0.15]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/corner_joiner_hybrid.glb'}
            fitBoxMeters={[0.48, H + 0.04, 0.48]}
            fallback={
              <group>
                {/* Lower stone boot for stone/hybrid corners */}
                {block.blockType !== 'mod_corner_wood' && (
                  <mesh position={[0, 0.58, 0]} material={cobbleMat} castShadow receiveShadow>
                    <boxGeometry args={[0.44, 1.16, 0.44]} />
                  </mesh>
                )}
                {/* Main vertical oak or ashlar shaft */}
                <mesh
                  position={[0, block.blockType === 'mod_corner_wood' ? H / 2 : 1.16 + (H - 1.16) / 2, 0]}
                  material={block.blockType === 'mod_corner_stone' ? stoneMat : trimMat}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry
                    args={[
                      0.38,
                      block.blockType === 'mod_corner_wood' ? H + 0.02 : H - 1.14,
                      0.38,
                    ]}
                  />
                </mesh>
                {/* Forged-iron collar bands */}
                <mesh position={[0, 1.18, 0]} material={ironMat}>
                  <boxGeometry args={[0.46, 0.12, 0.46]} />
                </mesh>
                <mesh position={[0, H - 0.14, 0]} material={ironMat}>
                  <boxGeometry args={[0.44, 0.14, 0.44]} />
                </mesh>
              </group>
            }
          />
        </group>
      )}

      {/* 1F. 3D SCULPTED FLOOR & DUAL CEILING SLABS (Exact 2.02m x 2.02m flush tile!) */}
      {(block.blockType === 'mod_floor_wood_3d' ||
        block.blockType === 'mod_floor_stone_3d' ||
        block.blockType === 'mod_ceiling_dual_3d') && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/floor_wood_planks_2x2.glb'}
          fitBoxMeters={[
            W + 0.04,
            block.blockType === 'mod_ceiling_dual_3d' ? 0.34 : 0.22,
            W + 0.04,
          ]}
          pivotMode="top-center"
          fallback={
            <MultiFaceSlabBox
              position={[0, block.blockType === 'mod_ceiling_dual_3d' ? -0.15 : -0.1, 0]}
              size={[W, block.blockType === 'mod_ceiling_dual_3d' ? 0.3 : 0.2, W]}
              topTex={block.blockType === 'mod_floor_stone_3d' ? 'stone_cobble_medieval' : topTex}
              bottomTex={bottomTex}
              trimTex={trimTex}
            />
          }
        />
      )}

      {/* 2. SINGLE DOORWAY & ARCHED DOORWAY (Layer 1 hollow wall + Layer 2 snap-on frame & hinged door!) */}
      {(block.blockType === 'mod_wall_door_single' || block.blockType === 'mod_wall_door_arched') && (
        <group position={[0, 0, wallZ]}>
          {/* Left pier, right pier, header above 1.24m x 2.55m doorway */}
          <MultiFaceWallBox
            position={[-0.81, H / 2, 0]}
            size={[0.38, H, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />
          <MultiFaceWallBox
            position={[0.81, H / 2, 0]}
            size={[0.38, H, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />
          <MultiFaceWallBox
            position={[0, 2.55 + (H - 2.55) / 2, 0]}
            size={[1.24, H - 2.55, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />

          {/* Layer 2 Snap-On Frame (.glb if present, crisp wood/iron frame fallback) */}
          <AssetModelLoader
            url={def.frameGlbUrl ?? './models/modular/frame_door_arched.glb'}
            targetHeightMeters={2.62}
            fallback={
              <group>
                <mesh position={[-0.64, 1.3, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.12, 2.6, T + 0.08]} />
                </mesh>
                <mesh position={[0.64, 1.3, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.12, 2.6, T + 0.08]} />
                </mesh>
                <mesh position={[0, 2.58, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[1.44, 0.14, T + 0.1]} />
                </mesh>
                {block.blockType === 'mod_wall_door_arched' && (
                  <>
                    <mesh position={[-0.45, 2.38, 0]} rotation={[0, 0, -0.58]} material={trimMat}>
                      <boxGeometry args={[0.36, 0.12, T + 0.08]} />
                    </mesh>
                    <mesh position={[0.45, 2.38, 0]} rotation={[0, 0, 0.58]} material={trimMat}>
                      <boxGeometry args={[0.36, 0.12, T + 0.08]} />
                    </mesh>
                  </>
                )}
              </group>
            }
          />

          {/* Layer 2 Hinged Door Leaf (left-hinged at X = -0.58 so rotation.y opens cleanly!) */}
          <group
            position={[-0.58, 0, 0]}
            rotation={[0, insertState === 'open' ? Math.PI * 0.46 : 0, 0]}
          >
            <AssetModelLoader
              url={def.insertGlbUrl ?? './models/modular/inserts/door_arched_heavy.glb'}
              targetHeightMeters={2.5}
              pivotMode="hinge-left"
              fallback={
                <group position={[0.58, 1.25, 0]}>
                  <mesh material={oakMat} castShadow receiveShadow>
                    <boxGeometry args={[1.14, 2.48, 0.09]} />
                  </mesh>
                  <mesh position={[0, 0.65, 0]} material={ironMat}>
                    <boxGeometry args={[1.08, 0.1, 0.11]} />
                  </mesh>
                  <mesh position={[0, -0.65, 0]} material={ironMat}>
                    <boxGeometry args={[1.08, 0.1, 0.11]} />
                  </mesh>
                  <mesh position={[0.42, 0, 0.07]} material={ironMat}>
                    <torusGeometry args={[0.07, 0.018, 8, 16]} />
                  </mesh>
                  {insertState === 'locked' && (
                    <mesh position={[0.42, -0.18, 0.08]}>
                      <boxGeometry args={[0.12, 0.14, 0.05]} />
                      <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.35} />
                    </mesh>
                  )}
                </group>
              }
            />
          </group>
        </group>
      )}

      {/* 3. DOUBLE DOORWAY ENTRANCE (4.0m wide = 2 tiles, 2.4m x 2.9m opening, L+R hinged doors) */}
      {block.blockType === 'mod_wall_door_double' && (
        <group position={[0, 0, wallZ]}>
          <MultiFaceWallBox
            position={[-1.6, H / 2, 0]}
            size={[0.8, H, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />
          <MultiFaceWallBox
            position={[1.6, H / 2, 0]}
            size={[0.8, H, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />
          <MultiFaceWallBox
            position={[0, 2.9 + (H - 2.9) / 2, 0]}
            size={[2.4, H - 2.9, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />
          {/* Heavy timber surround */}
          <mesh position={[-1.24, 1.45, 0]} material={trimMat} castShadow>
            <boxGeometry args={[0.16, 2.92, T + 0.1]} />
          </mesh>
          <mesh position={[1.24, 1.45, 0]} material={trimMat} castShadow>
            <boxGeometry args={[0.16, 2.92, T + 0.1]} />
          </mesh>
          <mesh position={[0, 2.96, 0]} material={trimMat} castShadow>
            <boxGeometry args={[2.68, 0.18, T + 0.12]} />
          </mesh>
          {/* Left leaf */}
          <group
            position={[-1.16, 0, 0]}
            rotation={[0, insertState === 'open' ? Math.PI * 0.48 : 0, 0]}
          >
            <AssetModelLoader
              url={def.insertGlbUrl ?? './models/modular/inserts/door_rect_wooden.glb'}
              targetHeightMeters={2.82}
              pivotMode="hinge-left"
              scale={[0.72, 1, 1]}
              fallback={
                <group>
                  <mesh position={[0.57, 1.42, 0]} material={oakMat} castShadow>
                    <boxGeometry args={[1.12, 2.82, 0.1]} />
                  </mesh>
                  <mesh position={[0.57, 2.1, 0]} material={ironMat}>
                    <boxGeometry args={[1.05, 0.11, 0.12]} />
                  </mesh>
                  <mesh position={[0.57, 0.72, 0]} material={ironMat}>
                    <boxGeometry args={[1.05, 0.11, 0.12]} />
                  </mesh>
                </group>
              }
            />
          </group>
          {/* Right leaf */}
          <group
            position={[1.16, 0, 0]}
            rotation={[0, insertState === 'open' ? -Math.PI * 0.48 : 0, 0]}
          >
            <AssetModelLoader
              url={def.insertGlbUrl ?? './models/modular/inserts/door_rect_wooden.glb'}
              targetHeightMeters={2.82}
              pivotMode="hinge-left"
              scale={[-0.72, 1, 1]}
              fallback={
                <group>
                  <mesh position={[-0.57, 1.42, 0]} material={oakMat} castShadow>
                    <boxGeometry args={[1.12, 2.82, 0.1]} />
                  </mesh>
                  <mesh position={[-0.57, 2.1, 0]} material={ironMat}>
                    <boxGeometry args={[1.05, 0.11, 0.12]} />
                  </mesh>
                  <mesh position={[-0.57, 0.72, 0]} material={ironMat}>
                    <boxGeometry args={[1.05, 0.11, 0.12]} />
                  </mesh>
                </group>
              }
            />
          </group>
        </group>
      )}

      {/* 4. WINDOW WALL (Hollow 1.2m x 1.55m cutout at Y=1.1m — Closed / Open / Broken vaultable!) */}
      {block.blockType === 'mod_wall_window' && (
        <group position={[0, 0, wallZ]}>
          {/* Bottom apron, top header, left & right cheeks */}
          <MultiFaceWallBox
            position={[0, 0.55, 0]}
            size={[W, 1.1, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />
          <MultiFaceWallBox
            position={[0, 2.65 + (H - 2.65) / 2, 0]}
            size={[W, H - 2.65, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />
          <MultiFaceWallBox
            position={[-0.8, 1.875, 0]}
            size={[0.4, 1.55, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />
          <MultiFaceWallBox
            position={[0.8, 1.875, 0]}
            size={[0.4, 1.55, T]}
            innerTex={innerTex}
            outerTex={outerTex}
            trimTex={trimTex}
            innerTint={innerTint}
            outerTint={outerTint}
          />

          {/* Layer 2 Snap-On Window Frame + Sill (.glb when ready, clean timber fallback) */}
          <AssetModelLoader
            url={def.frameGlbUrl ?? './models/modular/frame_window_standalone.glb'}
            targetHeightMeters={1.72}
            position={[0, 1.04, 0]}
            fallback={
              <group>
                <mesh position={[0, 0.04, 0]} material={oakMat} castShadow>
                  <boxGeometry args={[1.42, 0.12, T + 0.18]} />
                </mesh>
                <mesh position={[0, 1.62, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[1.42, 0.14, T + 0.1]} />
                </mesh>
                <mesh position={[-0.63, 0.84, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.12, 1.54, T + 0.08]} />
                </mesh>
                <mesh position={[0.63, 0.84, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.12, 1.54, T + 0.08]} />
                </mesh>
              </group>
            }
          />

          {/* Window Casement Leaves: Closed / Open / Broken (vaultable center!) */}
          {insertState === 'broken' ? (
            <group position={[0, 1.88, 0]}>
              <mesh position={[-0.44, 0.56, 0]} rotation={[0, 0, -0.35]} material={glassMat}>
                <boxGeometry args={[0.24, 0.24, 0.03]} />
              </mesh>
              <mesh position={[0.44, -0.52, 0]} rotation={[0, 0, 0.42]} material={glassMat}>
                <boxGeometry args={[0.26, 0.22, 0.03]} />
              </mesh>
              <mesh position={[-0.46, -0.45, 0]} rotation={[0, 0, 0.22]} material={oakMat}>
                <boxGeometry args={[0.16, 0.28, 0.05]} />
              </mesh>
            </group>
          ) : (
            <group
              position={[-0.56, 1.13, 0]}
              rotation={[0, insertState === 'open' ? -Math.PI * 0.45 : 0, 0]}
            >
              <AssetModelLoader
                url={def.insertGlbUrl ?? './models/modular/inserts/window_leaded_glass.glb'}
                targetHeightMeters={1.48}
                pivotMode="hinge-left"
                fallback={
                  <group>
                    <mesh position={[0.56, 0.74, 0]} material={glassMat}>
                      <boxGeometry args={[1.06, 1.4, 0.04]} />
                    </mesh>
                  </group>
                }
              />
            </group>
          )}
        </group>
      )}

      {/* 5. OPEN STONE ARCHWAY */}
      {block.blockType === 'mod_wall_archway' && (
        <group position={[0, 0, wallZ]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/wall_archway_2x4.glb'}
            targetHeightMeters={H}
            fallback={
              <group>
                <MultiFaceWallBox
                  position={[-0.78, H / 2, 0]}
                  size={[0.44, H, T]}
                  innerTex={innerTex}
                  outerTex={outerTex}
                  trimTex={trimTex}
                  innerTint={innerTint}
                  outerTint={outerTint}
                />
                <MultiFaceWallBox
                  position={[0.78, H / 2, 0]}
                  size={[0.44, H, T]}
                  innerTex={innerTex}
                  outerTex={outerTex}
                  trimTex={trimTex}
                  innerTint={innerTint}
                  outerTint={outerTint}
                />
                <MultiFaceWallBox
                  position={[0, 2.75 + (H - 2.75) / 2, 0]}
                  size={[1.12, H - 2.75, T]}
                  innerTex={innerTex}
                  outerTex={outerTex}
                  trimTex={trimTex}
                  innerTint={innerTint}
                  outerTint={outerTint}
                />
                {/* Arch keystone voussoirs */}
                <mesh position={[-0.44, 2.48, 0]} rotation={[0, 0, -0.62]} material={stoneMat} castShadow>
                  <boxGeometry args={[0.42, 0.24, T + 0.08]} />
                </mesh>
                <mesh position={[0.44, 2.48, 0]} rotation={[0, 0, 0.62]} material={stoneMat} castShadow>
                  <boxGeometry args={[0.42, 0.24, T + 0.08]} />
                </mesh>
                <mesh position={[0, 2.72, 0]} material={stoneMat} castShadow>
                  <boxGeometry args={[0.36, 0.28, T + 0.1]} />
                </mesh>
              </group>
            }
          />
        </group>
      )}

      {/* 6. FLOOR TILE (Y = 0 flush top surface) */}
      {block.blockType === 'mod_floor_tile' && (
        <MultiFaceSlabBox
          position={[0, -0.1, 0]}
          size={[W, 0.2, W]}
          topTex={topTex}
          bottomTex={bottomTex}
          trimTex={trimTex}
        />
      )}

      {/* 7. CEILING TILE */}
      {block.blockType === 'mod_ceiling_tile' && (
        <MultiFaceSlabBox
          position={[0, H - 0.125, 0]}
          size={[W, 0.25, W]}
          topTex={bottomTex}
          bottomTex={bottomTex}
          trimTex={trimTex}
        />
      )}

      {/* 8. DUAL FLOOR + CEILING SLAB (Top = oak floor, Bottom = ceiling beams!) */}
      {block.blockType === 'mod_floor_ceiling_dual' && (
        <group>
          <MultiFaceSlabBox
            position={[0, -0.15, 0]}
            size={[W, 0.3, W]}
            topTex={topTex}
            bottomTex={bottomTex}
            trimTex={trimTex}
          />
          {/* Subtle exposed underside crossbeam */}
          <mesh position={[0, -0.34, 0]} material={trimMat} castShadow>
            <boxGeometry args={[W, 0.12, 0.2]} />
          </mesh>
        </group>
      )}

      {/* 9. COMPACT STAIR FLIGHT (2m run with closed risers, handrail & iron-collared newels) */}
      {block.blockType === 'mod_stair_flight' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/stair_flight_2x4x4.glb'}
          targetHeightMeters={H}
          fallback={
            <group>
              {Array.from({ length: 10 }).map((_, idx) => {
                const stepRise = H / 10;
                const rise = (idx + 1) * stepRise;
                const depth = 2.0 / 10;
                const z = 1.0 - (idx + 0.5) * depth;
                return (
                  <group key={idx}>
                    <mesh position={[0, rise - 0.055, z]} material={oakMat} castShadow receiveShadow>
                      <boxGeometry args={[1.66, 0.11, depth + 0.03]} />
                    </mesh>
                    <mesh position={[0, rise - stepRise / 2, z + depth * 0.45]} material={trimMat} castShadow>
                      <boxGeometry args={[1.62, stepRise, 0.04]} />
                    </mesh>
                  </group>
                );
              })}
              {/* Side stringers */}
              <mesh position={[-0.86, H / 2 - 0.06, 0]} rotation={[Math.atan2(H, 2.0), 0, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.14, 0.28, Math.hypot(H, 2.0)]} />
              </mesh>
              <mesh position={[0.86, H / 2 - 0.06, 0]} rotation={[Math.atan2(H, 2.0), 0, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.14, 0.28, Math.hypot(H, 2.0)]} />
              </mesh>
              {/* Hall-side handrail + newels */}
              <mesh position={[-0.86, H / 2 + 0.92, 0]} rotation={[Math.atan2(H, 2.0), 0, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.14, 0.12, Math.hypot(H, 2.0)]} />
              </mesh>
              <mesh position={[-0.86, 0.58, 0.96]} material={trimMat} castShadow>
                <boxGeometry args={[0.24, 1.16, 0.24]} />
              </mesh>
              <mesh position={[-0.86, 0.15, 0.96]} material={ironMat}>
                <boxGeometry args={[0.28, 0.28, 0.28]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 9B. GRAND WALL-HUGGING STRAIGHT STAIRCASE (2m wide x 6m run x 4m rise — exact Tavern architectural flight!) */}
      {block.blockType === 'mod_stair_wall_grand' && (() => {
        const stepCount = 16;
        const run = 6.0;
        const treadDepth = run / stepCount;
        const stepRise = H / stepCount;
        const slopeAngle = Math.atan2(H, run);
        const slopeLen = Math.hypot(H, run);
        // Hugs tightly against right wall inner face (x = +0.66) & aligns hall handrail with 2F railing (x = -0.85)
        const hallX = -0.85;
        const wallX = 0.66;
        const centerX = (hallX + wallX) / 2;
        const stairWidth = wallX - hallX;

        return (
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/stair_flight_2x4x4.glb'}
            targetHeightMeters={H + 0.55}
            position={[centerX, 0, 0]}
            scale={[0.62, 1.0, 1.32]}
            fallback={
              <group name="GrandWallStaircase">
                {/* 16 Solid Oak Treads, Dark Nosing Lips & Closed Vertical Risers */}
                {Array.from({ length: stepCount }).map((_, idx) => {
                  const topY = (idx + 1) * stepRise;
                  const z = run / 2 - (idx + 0.5) * treadDepth;
                  return (
                    <group key={idx}>
                      <mesh
                        position={[centerX, topY - 0.055, z]}
                        material={oakMat}
                        castShadow
                        receiveShadow
                      >
                        <boxGeometry args={[stairWidth, 0.11, treadDepth + 0.035]} />
                      </mesh>
                      <mesh
                        position={[centerX, topY - 0.095, z + treadDepth * 0.48]}
                        material={trimMat}
                      >
                        <boxGeometry args={[stairWidth + 0.01, 0.04, 0.05]} />
                      </mesh>
                      <mesh
                        position={[centerX, topY - stepRise / 2, z + treadDepth * 0.47]}
                        material={trimMat}
                        castShadow
                        receiveShadow
                      >
                        <boxGeometry args={[stairWidth - 0.04, stepRise, 0.045]} />
                      </mesh>
                    </group>
                  );
                })}

                {/* Heavy Sloped Oak Stringers (Wall-Side Flush + Hall-Side Exposed) */}
                <mesh
                  position={[hallX, H / 2 - 0.1, 0]}
                  rotation={[slopeAngle, 0, 0]}
                  material={trimMat}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[0.18, 0.36, slopeLen + 0.12]} />
                </mesh>
                <mesh
                  position={[wallX, H / 2 - 0.1, 0]}
                  rotation={[slopeAngle, 0, 0]}
                  material={trimMat}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[0.16, 0.36, slopeLen + 0.12]} />
                </mesh>

                {/* Structural Under-Stair Timber Support Posts & Crossbeams */}
                <mesh position={[hallX, 1.85, -2.75]} material={trimMat} castShadow>
                  <boxGeometry args={[0.24, 3.7, 0.24]} />
                </mesh>
                <mesh position={[hallX, 0.16, -2.75]} material={ironMat}>
                  <boxGeometry args={[0.3, 0.3, 0.3]} />
                </mesh>
                <mesh position={[hallX, 1.0, -0.5]} material={trimMat} castShadow>
                  <boxGeometry args={[0.2, 2.0, 0.2]} />
                </mesh>
                <mesh position={[centerX, 3.68, -2.82]} material={trimMat} castShadow>
                  <boxGeometry args={[stairWidth + 0.18, 0.26, 0.24]} />
                </mesh>

                {/* Smooth Hall-Side Sloped Handrail + Lower Rail (Connects Seamlessly to 2F Balcony!) */}
                <mesh
                  position={[hallX, H / 2 + 0.94, 0]}
                  rotation={[slopeAngle, 0, 0]}
                  material={trimMat}
                  castShadow
                >
                  <boxGeometry args={[0.18, 0.15, slopeLen + 0.08]} />
                </mesh>
                <mesh
                  position={[hallX, H / 2 + 0.22, 0]}
                  rotation={[slopeAngle, 0, 0]}
                  material={trimMat}
                  castShadow
                >
                  <boxGeometry args={[0.14, 0.11, slopeLen]} />
                </mesh>

                {/* 16 Carved Oak Balusters Rising Along the Hall Stringer */}
                {Array.from({ length: stepCount }).map((_, idx) => {
                  const t = (idx + 0.5) / stepCount;
                  const z = run / 2 - t * run;
                  const y = t * H;
                  return (
                    <mesh
                      key={`bal_${idx}`}
                      position={[hallX, y + 0.52, z]}
                      material={oakMat}
                      castShadow
                    >
                      <boxGeometry args={[0.085, 0.84, 0.085]} />
                    </mesh>
                  );
                })}

                {/* Heavy Carved Bottom Newel Post with Riveted Forged-Iron Collar */}
                <mesh position={[hallX, 0.64, run / 2 + 0.04]} material={trimMat} castShadow>
                  <boxGeometry args={[0.3, 1.28, 0.3]} />
                </mesh>
                <mesh position={[hallX, 1.32, run / 2 + 0.04]} material={oakMat} castShadow>
                  <boxGeometry args={[0.34, 0.1, 0.34]} />
                </mesh>
                <mesh position={[hallX, 0.18, run / 2 + 0.04]} material={ironMat}>
                  <boxGeometry args={[0.36, 0.34, 0.36]} />
                </mesh>

                {/* Top Newel Post Meeting the 2F Balcony Railing Cleanly */}
                <mesh position={[hallX, H + 0.52, -run / 2]} material={trimMat} castShadow>
                  <boxGeometry args={[0.24, 1.08, 0.24]} />
                </mesh>
                <mesh position={[hallX, H + 0.02, -run / 2]} material={ironMat}>
                  <boxGeometry args={[0.28, 0.24, 0.28]} />
                </mesh>
              </group>
            }
          />
        );
      })()}

      {/* 10. BALCONY RAILING */}
      {block.blockType === 'mod_railing_balcony' && (
        <group position={[0, 0, wallZ]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/railing_balcony_2x1.glb'}
            targetWidthMeters={W}
            fallback={
              <group>
                <mesh position={[0, 0.96, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[W, 0.12, 0.14]} />
                </mesh>
                <mesh position={[0, 0.14, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[W, 0.1, 0.12]} />
                </mesh>
                <mesh position={[-0.92, 0.54, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.18, 1.08, 0.18]} />
                </mesh>
                <mesh position={[0.92, 0.54, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.18, 1.08, 0.18]} />
                </mesh>
                {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => (
                  <mesh key={x} position={[x, 0.54, 0]} material={oakMat} castShadow>
                    <boxGeometry args={[0.08, 0.74, 0.08]} />
                  </mesh>
                ))}
              </group>
            }
          />
        </group>
      )}

      {/* 11. SEAMLESS RIB-FREE SLOPED ROOF PANEL (Zero side bars — 8 tiles fuse smoothly edge-to-edge!) */}
      {block.blockType === 'mod_roof_slope' && (() => {
        const pitch = Math.atan(0.45);
        const slopeDepth = (W + 0.08) / Math.cos(pitch);
        return (
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/roof_slope_seamless_2x3.glb'}
            fitBoxMeters={[W + 0.06, 1.08, W + 0.24]}
            position={[0, -0.06, 0]}
            fallback={
              <group position={[0, 0.45, 0]} rotation={[pitch, 0, 0]}>
                <MultiFaceSlabBox
                  position={[0, 0, 0]}
                  size={[W + 0.06, 0.18, slopeDepth]}
                  topTex={outerTex}
                  bottomTex={innerTex}
                  trimTex={trimTex}
                />
                <mesh position={[-0.94, 0.04, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.14, 0.22, slopeDepth + 0.04]} />
                </mesh>
                <mesh position={[0.94, 0.04, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.14, 0.22, slopeDepth + 0.04]} />
                </mesh>
              </group>
            }
          />
        );
      })()}

      {/* 11B. SEAMLESS ROOF RIDGE PEAK CAP (Already aligned along Z ridge natively!) */}
      {block.blockType === 'mod_roof_ridge_peak' && (() => {
        const pitch = Math.atan(0.45);
        const halfSlope = 1.06 / Math.cos(pitch);
        return (
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/roof_ridge_seamless_2m.glb'}
            fitBoxMeters={[W + 0.36, 0.72, W + 0.08]}
            position={[0, -0.06, 0]}
            fallback={
              <group>
                {/* Left & Right peak slopes meeting cleanly at X = 0, Y = 0.45 */}
                <group position={[-0.5, 0.225, 0]} rotation={[0, 0, pitch]}>
                  <MultiFaceSlabBox
                    position={[0, 0, 0]}
                    size={[halfSlope, 0.18, W + 0.06]}
                    topTex={outerTex}
                    bottomTex={innerTex}
                    trimTex={trimTex}
                  />
                </group>
                <group position={[0.5, 0.225, 0]} rotation={[0, 0, -pitch]}>
                  <MultiFaceSlabBox
                    position={[0, 0, 0]}
                    size={[halfSlope, 0.18, W + 0.06]}
                    topTex={outerTex}
                    bottomTex={innerTex}
                    trimTex={trimTex}
                  />
                </group>
                {/* Chunky oak ridge cap beam + forged-iron strap */}
                <mesh position={[0, 0.5, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.34, 0.28, W + 0.08]} />
                </mesh>
                <mesh position={[0, 0.52, 0]} material={ironMat}>
                  <boxGeometry args={[0.4, 0.3, 0.22]} />
                </mesh>
              </group>
            }
          />
        );
      })()}

      {/* 11C. EXPOSED A-FRAME TIMBER ROOF TRUSS (Full 14m span with forged iron gusset plates!) */}
      {block.blockType === 'mod_roof_truss_aframe' && (() => {
        const halfSpan = 7.0;
        const peakY = 3.15;
        const pitch = Math.atan2(peakY, halfSpan);
        const rafterLen = Math.hypot(halfSpan, peakY);
        return (
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/roof_truss_aframe.glb'}
            targetWidthMeters={14.0}
            fallback={
              <group name="RoofTrussAFrame">
                {/* Heavy horizontal tie beam */}
                <mesh position={[0, 0.18, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[14.0, 0.34, 0.32]} />
                </mesh>
                {/* Left & right sloped rafters */}
                <mesh position={[-halfSpan / 2, peakY / 2 + 0.08, 0]} rotation={[0, 0, pitch]} material={trimMat} castShadow>
                  <boxGeometry args={[rafterLen, 0.3, 0.28]} />
                </mesh>
                <mesh position={[halfSpan / 2, peakY / 2 + 0.08, 0]} rotation={[0, 0, -pitch]} material={trimMat} castShadow>
                  <boxGeometry args={[rafterLen, 0.3, 0.28]} />
                </mesh>
                {/* Central king post + diagonal queen struts */}
                <mesh position={[0, peakY / 2 + 0.14, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.28, peakY - 0.1, 0.26]} />
                </mesh>
                <mesh position={[-1.4, 1.15, 0]} rotation={[0, 0, -0.68]} material={trimMat} castShadow>
                  <boxGeometry args={[0.2, 2.25, 0.22]} />
                </mesh>
                <mesh position={[1.4, 1.15, 0]} rotation={[0, 0, 0.68]} material={trimMat} castShadow>
                  <boxGeometry args={[0.2, 2.25, 0.22]} />
                </mesh>
                {/* Forged-iron riveted gusset plates (signature WoW/Hearthstone joinery!) */}
                <mesh position={[0, 0.18, 0]} material={ironMat}>
                  <boxGeometry args={[1.15, 0.4, 0.38]} />
                </mesh>
                <mesh position={[0, peakY - 0.04, 0]} material={ironMat}>
                  <boxGeometry args={[0.62, 0.56, 0.36]} />
                </mesh>
                <mesh position={[-3.3, 0.18, 0]} material={ironMat}>
                  <boxGeometry args={[0.42, 0.4, 0.38]} />
                </mesh>
                <mesh position={[3.3, 0.18, 0]} material={ironMat}>
                  <boxGeometry args={[0.42, 0.4, 0.38]} />
                </mesh>
              </group>
            }
          />
        );
      })()}

      {/* 11D. TRIANGULAR GABLE END WALL (Real 3D Meshy plaster+oak gable triangle sealing front & back attic!) */}
      {block.blockType === 'mod_roof_gable_end' && (() => {
        const halfSpan = gableHalfSpan;
        const peakY = gablePeakY;
        const pitch = Math.atan2(peakY, halfSpan);
        const rafterLen = Math.hypot(halfSpan, peakY);
        const strutX = halfSpan * 0.35;
        const strutH = peakY * 0.6;
        return (
          <group position={[0, 0, wallZ]}>
            <AssetModelLoader
              url={def.meshyGlbUrl ?? './models/modular/roof_gable_wall_triangle.glb'}
              fitBoxMeters={[halfSpan * 2 + 0.1, peakY + 0.25, T + 0.08]}
              fallback={
                <group>
                  <mesh geometry={gableGeometry} material={plasterMat} castShadow receiveShadow />
                  <mesh position={[-halfSpan / 2, peakY / 2 + 0.05, 0]} rotation={[0, 0, pitch]} material={trimMat} castShadow>
                    <boxGeometry args={[rafterLen + 0.12, 0.26, T + 0.14]} />
                  </mesh>
                  <mesh position={[halfSpan / 2, peakY / 2 + 0.05, 0]} rotation={[0, 0, -pitch]} material={trimMat} castShadow>
                    <boxGeometry args={[rafterLen + 0.12, 0.26, T + 0.14]} />
                  </mesh>
                  <mesh position={[0, 0.12, 0]} material={trimMat} castShadow>
                    <boxGeometry args={[halfSpan * 2, 0.24, T + 0.12]} />
                  </mesh>
                  <mesh position={[0, peakY / 2, 0]} material={trimMat} castShadow>
                    <boxGeometry args={[0.24, peakY, T + 0.1]} />
                  </mesh>
                  {halfSpan >= 4.0 && (
                    <>
                      <mesh position={[-strutX, strutH / 2, 0]} material={trimMat} castShadow>
                        <boxGeometry args={[0.2, strutH, T + 0.08]} />
                      </mesh>
                      <mesh position={[strutX, strutH / 2, 0]} material={trimMat} castShadow>
                        <boxGeometry args={[0.2, strutH, T + 0.08]} />
                      </mesh>
                    </>
                  )}
                  <mesh position={[0, peakY - 0.02, 0]} material={ironMat}>
                    <boxGeometry args={[0.48, 0.42, T + 0.18]} />
                  </mesh>
                </group>
              }
            />
          </group>
        );
      })()}
      {/* 11E. ROOF EAVE OVERHANG, GABLE BARGEBOARD & 90° VALLEY JUNCTION (Real 4K Meshy Modules!) */}
      {block.blockType === 'mod_roof_eave_overhang' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/roof_eave_overhang_2m.glb'}
          targetWidthMeters={W + 0.1}
          fallback={
            <mesh position={[0, 0.25, 0]} material={trimMat} castShadow>
              <boxGeometry args={[W, 0.24, 1.0]} />
            </mesh>
          }
        />
      )}
      {block.blockType === 'mod_roof_gable_bargeboard' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/roof_gable_bargeboard_2m.glb'}
          targetWidthMeters={W + 0.4}
          fallback={
            <mesh position={[0, 0.5, 0]} material={trimMat} castShadow>
              <boxGeometry args={[W, 0.3, 0.35]} />
            </mesh>
          }
        />
      )}
      {block.blockType === 'mod_roof_valley_junction' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/roof_valley_junction.glb'}
          targetWidthMeters={W + 0.12}
          fallback={
            <mesh position={[0, 0.5, 0]} material={trimMat} castShadow>
              <boxGeometry args={[W, 0.3, W]} />
            </mesh>
          }
        />
      )}

      {/* 12. CORNER TIMBER PILLAR (Layer 2 Trim hiding wall seams!) */}
      {block.blockType === 'mod_pillar_corner' && (
        <group position={[-W / 2 + 0.16, 0, -W / 2 + 0.16]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/pillar_timber_corner_04x4.glb'}
            targetHeightMeters={H}
            fallback={
              <group>
                <mesh position={[0, H / 2, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.34, H, 0.34]} />
                </mesh>
                <mesh position={[0, 0.22, 0]} material={ironMat}>
                  <boxGeometry args={[0.4, 0.24, 0.4]} />
                </mesh>
                <mesh position={[0, H - 0.32, 0]} material={ironMat}>
                  <boxGeometry args={[0.4, 0.22, 0.4]} />
                </mesh>
              </group>
            }
          />
        </group>
      )}

      {/* 13. SNAP-ON TIMBER WALL/CEILING BEAM TRIM */}
      {block.blockType === 'mod_trim_beam' && (
        <group position={[0, H - 0.35, wallZ + 0.18]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/trim_timber_beam.glb'}
            targetWidthMeters={W}
            fallback={
              <group>
                <mesh position={[0, 0.14, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[W, 0.24, 0.24]} />
                </mesh>
                <mesh position={[-0.65, -0.25, 0]} rotation={[0, 0, 0.78]} material={trimMat} castShadow>
                  <boxGeometry args={[0.16, 0.8, 0.18]} />
                </mesh>
                <mesh position={[0.65, -0.25, 0]} rotation={[0, 0, -0.78]} material={trimMat} castShadow>
                  <boxGeometry args={[0.16, 0.8, 0.18]} />
                </mesh>
              </group>
            }
          />
        </group>
      )}

      {/* 14. CELLAR FLOOR TRAPDOOR HATCH (hinged open/closed!) */}
      {block.blockType === 'mod_floor_trapdoor' && (
        <group>
          <MultiFaceSlabBox
            position={[0, -0.12, 0]}
            size={[W, 0.2, W]}
            topTex={topTex}
            bottomTex={bottomTex}
            trimTex={trimTex}
          />
          <group
            position={[0, 0.02, -0.58]}
            rotation={[insertState === 'open' ? -Math.PI * 0.46 : 0, 0, 0]}
          >
            <AssetModelLoader
              url={def.meshyGlbUrl ?? './models/modular/inserts/floor_trapdoor_hatch.glb'}
              targetWidthMeters={1.2}
              position={[0, 0, 0.58]}
              fallback={
                <group position={[0, 0.03, 0.58]}>
                  <mesh material={oakMat} castShadow receiveShadow>
                    <boxGeometry args={[1.18, 0.08, 1.18]} />
                  </mesh>
                  <mesh position={[0, 0.05, 0.42]} material={ironMat}>
                    <torusGeometry args={[0.08, 0.02, 8, 16]} />
                  </mesh>
                  <mesh position={[-0.35, 0.045, -0.42]} material={ironMat}>
                    <boxGeometry args={[0.12, 0.03, 0.34]} />
                  </mesh>
                  <mesh position={[0.35, 0.045, -0.42]} material={ironMat}>
                    <boxGeometry args={[0.12, 0.03, 0.34]} />
                  </mesh>
                </group>
              }
            />
          </group>
        </group>
      )}

      {/* 15. MODULAR BRIDGE SEGMENT */}
      {block.blockType === 'mod_bridge_segment' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/bridge_segment_2x2.glb'}
          targetWidthMeters={W}
          fallback={
            <group>
              <MultiFaceSlabBox
                position={[0, -0.1, 0]}
                size={[W, 0.24, W]}
                topTex="wood_oak_warm_planks"
                bottomTex="wood_ceiling_beams"
                trimTex="stone_cobble_medieval"
              />
              <mesh position={[-0.9, 0.16, 0]} material={stoneMat} castShadow>
                <boxGeometry args={[0.24, 0.3, W]} />
              </mesh>
              <mesh position={[0.9, 0.16, 0]} material={stoneMat} castShadow>
                <boxGeometry args={[0.24, 0.3, W]} />
              </mesh>
              <mesh position={[-0.9, 0.85, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.12, 0.12, W]} />
              </mesh>
              <mesh position={[0.9, 0.85, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.12, 0.12, W]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 16. CASTLE STONE BATTLEMENT PARAPET */}
      {block.blockType === 'mod_castle_battlement' && (
        <group position={[0, 0, wallZ]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/castle_battlement_2x15.glb'}
            targetWidthMeters={W}
            fallback={
              <group>
                <mesh position={[0, 0.45, 0]} material={stoneMat} castShadow receiveShadow>
                  <boxGeometry args={[W, 0.9, 0.46]} />
                </mesh>
                {[-0.68, 0, 0.68].map((x) => (
                  <mesh key={x} position={[x, 1.15, 0]} material={stoneMat} castShadow receiveShadow>
                    <boxGeometry args={[0.46, 0.52, 0.48]} />
                  </mesh>
                ))}
              </group>
            }
          />
        </group>
      )}

      {/* 17. LOWER STONE WAINSCOT BASE (Interior + Exterior medieval cobblestone skirt + oak dado rail!) */}
      {block.blockType === 'mod_stone_wainscot' && (
        <group position={[0, 0, wallZ]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/stone_wainscot_base_2m.glb'}
            targetWidthMeters={W}
            fallback={
              <group>
                {/* Interior cobblestone wainscot + oak cap rail */}
                <mesh position={[0, 0.52, T / 2 + 0.035]} material={cobbleMat} castShadow receiveShadow>
                  <boxGeometry args={[W - 0.01, 1.04, 0.07]} />
                </mesh>
                <mesh position={[0, 1.06, T / 2 + 0.05]} material={trimMat} castShadow>
                  <boxGeometry args={[W, 0.11, 0.12]} />
                </mesh>
                {/* Exterior cobblestone foundation plinth */}
                <mesh position={[0, 0.44, -T / 2 - 0.04]} material={cobbleMat} castShadow receiveShadow>
                  <boxGeometry args={[W + 0.02, 0.88, 0.09]} />
                </mesh>
                <mesh position={[0, 0.9, -T / 2 - 0.05]} material={trimMat} castShadow>
                  <boxGeometry args={[W + 0.04, 0.1, 0.11]} />
                </mesh>
              </group>
            }
          />
        </group>
      )}

      {/* 18. CURVED OAK CORBEL BRACE (Stepped medieval knee-brace supporting 2F balcony & ceiling beams) */}
      {block.blockType === 'mod_corbel_brace' && (
        <group position={[0, H - 0.85, wallZ + T / 2 + 0.28]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/corbel_brace_curved.glb'}
            targetHeightMeters={0.95}
            rotation={[0, -Math.PI / 2, 0]}
            fallback={
              <group>
                <mesh position={[0, 0.25, 0.08]} material={trimMat} castShadow>
                  <boxGeometry args={[0.26, 0.92, 0.16]} />
                </mesh>
                <mesh position={[0, 0.68, 0.46]} material={trimMat} castShadow>
                  <boxGeometry args={[0.26, 0.2, 0.88]} />
                </mesh>
                <mesh position={[0, 0.28, 0.36]} rotation={[0.78, 0, 0]} material={oakMat} castShadow>
                  <boxGeometry args={[0.2, 0.88, 0.18]} />
                </mesh>
                <mesh position={[0, 0.68, 0.12]} material={ironMat}>
                  <boxGeometry args={[0.3, 0.26, 0.24]} />
                </mesh>
              </group>
            }
          />
        </group>
      )}

      {/* 18B. FORGED IRON TIMBER JOINER PLATE */}
      {block.blockType === 'mod_iron_joiner_plate' && (
        <group position={[0, H - 0.35, wallZ + T / 2 + 0.06]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/iron_joiner_plate.glb'}
            targetHeightMeters={0.38}
            fallback={
              <mesh material={ironMat} castShadow>
                <boxGeometry args={[0.38, 0.38, 0.12]} />
              </mesh>
            }
          />
        </group>
      )}

      {/* 19. HEAVY COBBLESTONE CHIMNEY STACK */}
      {block.blockType === 'mod_chimney_stone' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/stone_chimney_heavy.glb'}
          targetHeightMeters={4.6}
          fallback={
            <group position={[0, 0, -0.3]}>
              <mesh position={[0, 1.8, 0]} material={cobbleMat} castShadow receiveShadow>
                <boxGeometry args={[1.4, 3.6, 1.15]} />
              </mesh>
              <mesh position={[0, 3.7, 0]} material={stoneMat} castShadow>
                <boxGeometry args={[1.62, 0.28, 1.36]} />
              </mesh>
              <mesh position={[0, 4.1, 0]} material={cobbleMat} castShadow>
                <boxGeometry args={[1.1, 0.56, 0.92]} />
              </mesh>
              <mesh position={[0, 4.46, 0]} material={stoneMat} castShadow>
                <boxGeometry args={[1.45, 0.18, 1.25]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 20. GRAND TAVERN ENTRANCE PORCH ARCH & HANGING TANKARD SIGN */}
      {block.blockType === 'mod_porch_entrance_arch' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/tavern_entrance_arch_sign.glb'}
          targetHeightMeters={3.5}
          fallback={
            <group>
              {/* Cobblestone front porch landing */}
              <mesh position={[0, -0.06, 0.1]} material={cobbleMat} castShadow receiveShadow>
                <boxGeometry args={[3.2, 0.24, 2.2]} />
              </mesh>
              {/* Left & Right heavy oak porch pillars + stone plinths */}
              {[-1.35, 1.35].map((px) => (
                <group key={px} position={[px, 0, -0.75]}>
                  <mesh position={[0, 0.3, 0]} material={cobbleMat} castShadow>
                    <boxGeometry args={[0.48, 0.6, 0.48]} />
                  </mesh>
                  <mesh position={[0, 1.55, 0]} material={trimMat} castShadow>
                    <boxGeometry args={[0.3, 2.5, 0.3]} />
                  </mesh>
                  <mesh position={[0, 2.48, 0.82]} material={trimMat} castShadow>
                    <boxGeometry args={[0.24, 0.24, 1.9]} />
                  </mesh>
                </group>
              ))}
              {/* Curved oak entrance arch header + forged iron keystone plate */}
              <mesh position={[0, 2.68, -0.75]} material={trimMat} castShadow>
                <boxGeometry args={[3.0, 0.26, 0.3]} />
              </mesh>
              <mesh position={[-0.9, 2.42, -0.75]} rotation={[0, 0, 0.55]} material={oakMat} castShadow>
                <boxGeometry args={[0.92, 0.2, 0.24]} />
              </mesh>
              <mesh position={[0.9, 2.42, -0.75]} rotation={[0, 0, -0.55]} material={oakMat} castShadow>
                <boxGeometry args={[0.92, 0.2, 0.24]} />
              </mesh>
              <mesh position={[0, 2.7, -0.75]} material={ironMat}>
                <boxGeometry args={[0.42, 0.34, 0.36]} />
              </mesh>
              {/* Pitched shingle porch roof */}
              <group position={[-0.82, 3.16, 0.05]} rotation={[0, 0, 0.45]}>
                <MultiFaceSlabBox
                  position={[0, 0, 0]}
                  size={[1.95, 0.16, 2.3]}
                  topTex="roof_slate_blue_dark"
                  bottomTex="wood_ceiling_beams"
                  trimTex="wood_ceiling_beams"
                />
              </group>
              <group position={[0.82, 3.16, 0.05]} rotation={[0, 0, -0.45]}>
                <MultiFaceSlabBox
                  position={[0, 0, 0]}
                  size={[1.95, 0.16, 2.3]}
                  topTex="roof_slate_blue_dark"
                  bottomTex="wood_ceiling_beams"
                  trimTex="wood_ceiling_beams"
                />
              </group>
              {/* Hanging Forged-Iron Tavern Sign Arm & Carved Wooden Signboard */}
              <mesh position={[-1.92, 2.45, -0.75]} material={ironMat} castShadow>
                <boxGeometry args={[1.05, 0.07, 0.07]} />
              </mesh>
              <mesh position={[-2.12, 2.02, -0.75]} material={oakMat} castShadow>
                <boxGeometry args={[0.68, 0.72, 0.09]} />
              </mesh>
              <mesh position={[-2.12, 2.02, -0.75]} material={ironMat}>
                <boxGeometry args={[0.74, 0.08, 0.12]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 21. FORGED IRON WALL LANTERN SCONCE (Unlit Meshy 4K mesh + live warm glowing candle core!) */}
      {block.blockType === 'mod_wall_sconce_lantern' && (
        <group position={[0, 2.3, wallZ + T / 2 + 0.22]}>
          <AssetModelLoader
            url={def.meshyGlbUrl ?? './models/modular/wall_sconce_lantern_unlit.glb'}
            targetHeightMeters={0.62}
            fallback={
              <group>
                <mesh position={[0, 0.1, 0.03]} material={ironMat} castShadow>
                  <boxGeometry args={[0.14, 0.34, 0.06]} />
                </mesh>
                <mesh position={[0, 0.22, 0.18]} material={ironMat} castShadow>
                  <boxGeometry args={[0.07, 0.07, 0.34]} />
                </mesh>
                <mesh position={[0, 0.05, 0.32]} material={ironMat} castShadow>
                  <coneGeometry args={[0.16, 0.14, 6]} />
                </mesh>
                <mesh position={[0, -0.1, 0.32]} material={lanternGlowMat}>
                  <cylinderGeometry args={[0.1, 0.08, 0.22, 6]} />
                </mesh>
                <mesh position={[0, -0.23, 0.32]} material={ironMat}>
                  <cylinderGeometry args={[0.11, 0.06, 0.06, 6]} />
                </mesh>
              </group>
            }
          />
          <mesh position={[0, 0.18, 0.16]} material={lanternGlowMat}>
            <sphereGeometry args={[0.045, 8, 8]} />
          </mesh>
        </group>
      )}

      {/* 22. ROOF DORMER ATTIC WINDOW (Shared across Tavern, Blacksmith, Runesmith & Emporium!) */}
      {block.blockType === 'mod_roof_dormer' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/roof_dormer_window.glb'}
          targetHeightMeters={1.9}
          fallback={
            <group position={[0, 0.65, 0]}>
              <mesh position={[0, 0, 0]} material={plasterMat} castShadow receiveShadow>
                <boxGeometry args={[1.45, 1.35, 1.55]} />
              </mesh>
              <mesh position={[0, 0.02, -0.78]} material={glassMat}>
                <boxGeometry args={[0.85, 0.85, 0.08]} />
              </mesh>
              <mesh position={[0, 0.02, -0.82]} material={trimMat}>
                <boxGeometry args={[0.96, 0.09, 0.08]} />
              </mesh>
              <mesh position={[0, 0.02, -0.82]} material={trimMat}>
                <boxGeometry args={[0.09, 0.96, 0.08]} />
              </mesh>
              <mesh position={[-0.48, 0.86, 0]} rotation={[0, 0, 0.56]} material={trimMat} castShadow>
                <boxGeometry args={[1.15, 0.14, 1.85]} />
              </mesh>
              <mesh position={[0.48, 0.86, 0]} rotation={[0, 0, -0.56]} material={trimMat} castShadow>
                <boxGeometry args={[1.15, 0.14, 1.85]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 23. ATTIC CRANE HOIST & HANGING SIGN (Shared across all 4 buildings!) */}
      {block.blockType === 'mod_attic_crane_hoist' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/upper_balcony_hoist.glb'}
          targetHeightMeters={2.8}
          fallback={
            <group position={[0, 1.2, 0.4]}>
              <mesh position={[0, 0.6, 0.55]} material={trimMat} castShadow>
                <boxGeometry args={[0.24, 2.2, 0.24]} />
              </mesh>
              <mesh position={[0, 1.55, -0.35]} material={trimMat} castShadow>
                <boxGeometry args={[0.22, 0.22, 2.0]} />
              </mesh>
              <mesh position={[0, 1.05, 0.1]} rotation={[0.78, 0, 0]} material={oakMat} castShadow>
                <boxGeometry args={[0.16, 1.25, 0.16]} />
              </mesh>
              <mesh position={[0, 1.32, -1.05]} rotation={[0, Math.PI / 2, 0]} material={ironMat}>
                <torusGeometry args={[0.18, 0.045, 8, 16]} />
              </mesh>
              <mesh position={[0, 0.45, -1.05]} material={oakMat}>
                <cylinderGeometry args={[0.025, 0.025, 1.65, 6]} />
              </mesh>
              <mesh position={[0, -0.35, -1.05]} material={ironMat}>
                <torusGeometry args={[0.14, 0.035, 6, 12, Math.PI * 1.4]} />
              </mesh>
              {/* Hanging building emblem signboard */}
              <mesh position={[0.68, 0.65, 0.25]} material={ironMat}>
                <boxGeometry args={[1.15, 0.07, 0.07]} />
              </mesh>
              <mesh position={[0.92, 0.2, 0.25]} material={oakMat} castShadow>
                <boxGeometry args={[0.66, 0.72, 0.08]} />
              </mesh>
              <mesh position={[0.92, 0.2, 0.25]} material={ironMat}>
                <boxGeometry args={[0.72, 0.08, 0.1]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 24. BLACKSMITH STONE FORGE SMELTER FURNACE & BELLOWS */}
      {block.blockType === 'mod_forge_furnace' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/custom/blacksmith_forge_furnace.glb'}
          targetHeightMeters={2.9}
          fallback={
            <group>
              <mesh position={[0, 0.65, 0]} material={cobbleMat} castShadow receiveShadow>
                <boxGeometry args={[1.85, 1.3, 1.45]} />
              </mesh>
              <mesh position={[0, 1.65, -0.15]} material={stoneMat} castShadow>
                <cylinderGeometry args={[0.58, 0.85, 1.2, 8]} />
              </mesh>
              <mesh position={[0, 2.55, -0.15]} material={cobbleMat} castShadow>
                <boxGeometry args={[0.92, 1.1, 0.92]} />
              </mesh>
              <mesh position={[0, 0.92, 0.42]} material={forgeEmberMat}>
                <boxGeometry args={[0.95, 0.46, 0.65]} />
              </mesh>
              <pointLight position={[0, 1.15, 0.9]} color="#ff6a1a" intensity={6.5} distance={9} decay={2} />
              {/* Wooden leather bellows */}
              <mesh position={[-1.18, 0.72, 0.15]} rotation={[0, 0, -0.25]} material={oakMat} castShadow>
                <coneGeometry args={[0.42, 0.95, 4]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 25. BLACKSMITH ANVIL ON OAK STUMP & WATER QUENCH TROUGH */}
      {block.blockType === 'mod_blacksmith_anvil_station' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/custom/blacksmith_anvil_trough.glb'}
          targetHeightMeters={1.05}
          fallback={
            <group>
              {/* Oak stump + forged iron anvil */}
              <mesh position={[-0.38, 0.34, 0]} material={trimMat} castShadow receiveShadow>
                <cylinderGeometry args={[0.34, 0.38, 0.68, 10]} />
              </mesh>
              <mesh position={[-0.38, 0.76, 0]} material={ironMat} castShadow>
                <boxGeometry args={[0.32, 0.24, 0.26]} />
              </mesh>
              <mesh position={[-0.38, 0.94, 0]} material={steelMat} castShadow>
                <boxGeometry args={[0.68, 0.18, 0.28]} />
              </mesh>
              <mesh position={[-0.82, 0.94, 0]} rotation={[0, 0, Math.PI / 2]} material={steelMat} castShadow>
                <coneGeometry args={[0.11, 0.32, 8]} />
              </mesh>
              {/* Wooden water quench trough */}
              <mesh position={[0.52, 0.32, 0.08]} material={oakMat} castShadow receiveShadow>
                <boxGeometry args={[0.95, 0.62, 0.56]} />
              </mesh>
              <mesh position={[0.52, 0.58, 0.08]} material={waterMat}>
                <boxGeometry args={[0.82, 0.12, 0.44]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 26. SMITHY TOOL RACK & STACKED IRON INGOTS */}
      {block.blockType === 'mod_tool_rack_ingots' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/custom/blacksmith_tool_rack_ingots.glb'}
          targetHeightMeters={1.35}
          fallback={
            <group>
              {/* Oak A-frame tool rack */}
              <mesh position={[-0.52, 0.62, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.12, 1.24, 0.14]} />
              </mesh>
              <mesh position={[0.24, 0.62, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.12, 1.24, 0.14]} />
              </mesh>
              <mesh position={[-0.14, 1.05, 0]} material={oakMat} castShadow>
                <boxGeometry args={[0.92, 0.12, 0.12]} />
              </mesh>
              {[-0.35, -0.14, 0.07].map((tx) => (
                <mesh key={tx} position={[tx, 0.68, 0.06]} material={steelMat} castShadow>
                  <boxGeometry args={[0.07, 0.72, 0.05]} />
                </mesh>
              ))}
              {/* Stacked silver-steel iron ingots */}
              {[0, 0.18, 0.36].map((ix, i) => (
                <mesh key={i} position={[0.68, 0.09, -0.18 + ix]} material={steelMat} castShadow>
                  <boxGeometry args={[0.42, 0.15, 0.14]} />
                </mesh>
              ))}
              <mesh position={[0.68, 0.24, 0]} material={steelMat} castShadow>
                <boxGeometry args={[0.42, 0.15, 0.14]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 27. GLOWING CYAN RUNIC STONE FORGE & ALTAR */}
      {block.blockType === 'mod_runic_forge_altar' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/custom/runesmith_forge_altar.glb'}
          targetHeightMeters={2.9}
          fallback={
            <group>
              <mesh position={[0, 0.68, 0]} material={stoneMat} castShadow receiveShadow>
                <boxGeometry args={[1.85, 1.35, 1.45]} />
              </mesh>
              <mesh position={[0, 1.75, -0.12]} material={stoneMat} castShadow>
                <cylinderGeometry args={[0.62, 0.88, 1.2, 8]} />
              </mesh>
              <mesh position={[0, 0.98, 0.46]} material={forgeEmberMat}>
                <boxGeometry args={[0.92, 0.45, 0.56]} />
              </mesh>
              {/* Glowing cyan runic arch stones */}
              {[-0.5, -0.25, 0, 0.25, 0.5].map((rx, idx) => (
                <mesh
                  key={idx}
                  position={[rx, 1.48 - Math.abs(rx) * 0.45, 0.74]}
                  material={runeCyanMat}
                >
                  <boxGeometry args={[0.14, 0.22, 0.06]} />
                </mesh>
              ))}
              <pointLight position={[0, 1.45, 1.05]} color="#38bdf8" intensity={7.0} distance={10} decay={2} />
            </group>
          }
        />
      )}

      {/* 28. RUNESTONE CARVING PEDESTAL */}
      {block.blockType === 'mod_runestone_pedestal' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/custom/runestone_carving_pedestal.glb'}
          targetHeightMeters={1.1}
          fallback={
            <group>
              <mesh position={[0, 0.42, 0]} material={stoneMat} castShadow receiveShadow>
                <boxGeometry args={[0.92, 0.84, 0.92]} />
              </mesh>
              <mesh position={[0, 0.92, 0]} material={stoneMat} castShadow>
                <boxGeometry args={[1.08, 0.2, 1.08]} />
              </mesh>
              <mesh position={[0, 0.52, 0.47]} material={runeCyanMat}>
                <octahedronGeometry args={[0.18, 0]} />
              </mesh>
              <mesh position={[0, 1.04, 0]} material={runeCyanMat}>
                <boxGeometry args={[0.58, 0.04, 0.58]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 29. RUNE-CARVING WORKBENCH & GLOWING BLUE CRYSTAL CLUSTER */}
      {block.blockType === 'mod_rune_workbench' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/custom/rune_carving_bench.glb'}
          targetHeightMeters={1.25}
          fallback={
            <group>
              <mesh position={[0, 0.84, 0]} material={oakMat} castShadow receiveShadow>
                <boxGeometry args={[1.65, 0.14, 0.85]} />
              </mesh>
              {[-0.7, 0.7].map((lx) => (
                <mesh key={lx} position={[lx, 0.42, 0]} material={trimMat} castShadow>
                  <boxGeometry args={[0.14, 0.84, 0.72]} />
                </mesh>
              ))}
              {/* Glowing blue arcane crystal cluster */}
              <mesh position={[0.42, 1.18, 0]} rotation={[0.15, 0.3, -0.18]} material={runeCyanMat}>
                <coneGeometry args={[0.15, 0.55, 5]} />
              </mesh>
              <mesh position={[0.58, 1.08, 0.12]} rotation={[-0.2, 0.1, 0.25]} material={runeCyanMat}>
                <coneGeometry args={[0.11, 0.38, 5]} />
              </mesh>
              <mesh position={[0.26, 1.06, -0.08]} rotation={[0.2, -0.2, -0.3]} material={runeCyanMat}>
                <coneGeometry args={[0.1, 0.34, 5]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 30. ADVENTURER'S EMPORIUM RED FABRIC MARKET STALL PORCH AWNING */}
      {block.blockType === 'mod_market_porch_awning' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/custom/emporium_shop_porch_awning.glb'}
          targetHeightMeters={3.1}
          fallback={
            <group>
              {[-0.92, 0.92].map((px) => (
                <mesh key={px} position={[px, 1.35, -0.82]} material={trimMat} castShadow>
                  <boxGeometry args={[0.2, 2.7, 0.2]} />
                </mesh>
              ))}
              <mesh position={[0, 2.55, -0.82]} material={trimMat} castShadow>
                <boxGeometry args={[W, 0.18, 0.2]} />
              </mesh>
              {/* Sloped crimson market fabric awning */}
              <mesh position={[0, 2.78, 0.05]} rotation={[-0.36, 0, 0]} material={redFabricMat} castShadow>
                <boxGeometry args={[W + 0.06, 0.1, 2.15]} />
              </mesh>
              <mesh position={[0, 2.38, -0.96]} material={redFabricMat} castShadow>
                <boxGeometry args={[W + 0.06, 0.28, 0.06]} />
              </mesh>
            </group>
          }
        />
      )}

      {/* 31. PLATE ARMOR STAND & OAK WEAPON RACKS */}
      {block.blockType === 'mod_armor_weapon_rack' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/custom/emporium_armor_weapon_racks.glb'}
          targetHeightMeters={1.85}
          fallback={
            <group>
              {/* Plate armor mannequin */}
              <mesh position={[-0.55, 0.55, 0]} material={trimMat} castShadow>
                <cylinderGeometry args={[0.08, 0.28, 1.1, 8]} />
              </mesh>
              <mesh position={[-0.55, 1.25, 0]} material={steelMat} castShadow>
                <boxGeometry args={[0.52, 0.62, 0.32]} />
              </mesh>
              <mesh position={[-0.55, 1.72, 0]} material={steelMat} castShadow>
                <sphereGeometry args={[0.19, 10, 10]} />
              </mesh>
              {/* Wooden sword & halberd weapon rack */}
              <mesh position={[0.45, 0.55, 0]} material={oakMat} castShadow>
                <boxGeometry args={[0.96, 1.1, 0.22]} />
              </mesh>
              {[0.18, 0.45, 0.72].map((wx) => (
                <mesh key={wx} position={[wx, 1.02, 0.12]} material={steelMat} castShadow>
                  <boxGeometry args={[0.07, 1.38, 0.04]} />
                </mesh>
              ))}
            </group>
          }
        />
      )}

      {/* 32. MAGIC CURIO & POTION DISPLAY COUNTER */}
      {block.blockType === 'mod_emporium_curio_counter' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/custom/emporium_magic_curio_displays.glb'}
          targetHeightMeters={1.35}
          fallback={
            <group>
              <mesh position={[0, 0.48, -0.45]} material={oakMat} castShadow receiveShadow>
                <boxGeometry args={[1.75, 0.96, 0.78]} />
              </mesh>
              <mesh position={[0, 0.98, -0.45]} material={trimMat} castShadow>
                <boxGeometry args={[1.84, 0.1, 0.88]} />
              </mesh>
              {/* Glowing cyan, ruby & amber potion bottles */}
              <mesh position={[-0.55, 1.18, -0.45]} material={runeCyanMat}>
                <cylinderGeometry args={[0.08, 0.11, 0.3, 8]} />
              </mesh>
              <mesh position={[-0.22, 1.16, -0.42]} material={redFabricMat}>
                <sphereGeometry args={[0.13, 10, 10]} />
              </mesh>
              <mesh position={[0.15, 1.18, -0.46]} material={lanternGlowMat}>
                <cylinderGeometry args={[0.07, 0.1, 0.28, 8]} />
              </mesh>
              <mesh position={[0.52, 1.2, -0.44]} material={runeCyanMat}>
                <octahedronGeometry args={[0.17, 0]} />
              </mesh>
            </group>
          }
        />
      )}
    </group>
  );
}

export interface ModularBuildingRendererProps {
  blocks: readonly ModularBlockInstance[];
  hideRoof?: boolean;
  hideUpperFloor?: boolean;
  hideGroundFloor?: boolean;
  hideFrontWall?: boolean;
  selectedBlockId?: string | null;
  onBlockClick?: (block: ModularBlockInstance, e: ThreeEvent<MouseEvent>) => void;
}

export function ModularBuildingRenderer({
  blocks,
  hideRoof = false,
  hideUpperFloor = false,
  hideGroundFloor = false,
  hideFrontWall = false,
  selectedBlockId = null,
  onBlockClick,
}: ModularBuildingRendererProps) {
  const maxBuildingGz = useMemo(() => {
    let maxZ = -Infinity;
    for (const b of blocks) {
      if (!b.blockType.startsWith('mod_wall_')) continue;
      if (b.gridPos[2] > maxZ) maxZ = b.gridPos[2];
    }
    return maxZ;
  }, [blocks]);

  const visibleBlocks = useMemo(
    () =>
      blocks.filter((b) => {
        const fl = b.gridPos[1];
        if (
          hideRoof &&
          (fl >= 2 ||
            b.blockType === 'mod_roof_slope' ||
            b.blockType === 'mod_roof_ridge_peak' ||
            b.blockType === 'mod_roof_eave_overhang' ||
            b.blockType === 'mod_roof_gable_bargeboard' ||
            b.blockType === 'mod_roof_valley_junction' ||
            b.blockType === 'mod_roof_truss_aframe' ||
            b.blockType === 'mod_roof_gable_end' ||
            b.blockType === 'mod_roof_dormer' ||
            b.blockType === 'mod_chimney_stone')
        ) {
          return false;
        }
        if (hideUpperFloor && fl === 1) return false;
        if (hideGroundFloor && fl <= 0) return false;
        if (hideFrontWall) {
          if (b.blockType === 'mod_porch_entrance_arch') return false;
          if (
            b.gridPos[2] === maxBuildingGz &&
            b.blockType.startsWith('mod_corner_') &&
            (b.rotationY === 90 || b.rotationY === 180)
          ) {
            return false;
          }
          if (
            b.gridPos[2] === maxBuildingGz &&
            b.rotationY === 180 &&
            (b.blockType.startsWith('mod_wall_') ||
              b.blockType === 'mod_stone_wainscot' ||
              b.blockType === 'mod_wall_sconce_lantern' ||
              b.blockType === 'mod_roof_gable_end')
          ) {
            return false;
          }
        }
        return true;
      }),
    [blocks, hideRoof, hideUpperFloor, hideGroundFloor, hideFrontWall, maxBuildingGz]
  );

  return (
    <group name="ModularBuildingRoot">
      {visibleBlocks.map((block) => (
        <ModularBlockNode
          key={block.id}
          block={block}
          isSelected={block.id === selectedBlockId}
          onSelect={onBlockClick}
        />
      ))}
    </group>
  );
}
