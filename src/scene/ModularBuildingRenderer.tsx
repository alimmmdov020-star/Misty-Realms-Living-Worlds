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

      {/* 1. SOLID WALL (supports Intact / Cracked / Rubble!) */}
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
              {block.damageState === 'cracked' && (
                <>
                  <mesh position={[0.12, H * 0.56, T / 2 + 0.015]} rotation={[0, 0, 0.34]} material={ironMat}>
                    <boxGeometry args={[0.07, 1.45, 0.02]} />
                  </mesh>
                  <mesh position={[-0.18, H * 0.4, T / 2 + 0.015]} rotation={[0, 0, -0.42]} material={ironMat}>
                    <boxGeometry args={[0.06, 0.95, 0.02]} />
                  </mesh>
                </>
              )}
            </>
          )}
        </group>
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
          {/* Right leaf */}
          <group
            position={[1.16, 0, 0]}
            rotation={[0, insertState === 'open' ? -Math.PI * 0.48 : 0, 0]}
          >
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
            <>
              <group
                position={[-0.56, 1.12, 0]}
                rotation={[0, insertState === 'open' ? -Math.PI * 0.45 : 0, 0]}
              >
                <mesh position={[0.27, 0.76, 0]} material={glassMat}>
                  <boxGeometry args={[0.46, 1.38, 0.03]} />
                </mesh>
                <mesh position={[0.27, 0.04, 0]} material={oakMat}>
                  <boxGeometry args={[0.54, 0.08, 0.06]} />
                </mesh>
                <mesh position={[0.27, 1.48, 0]} material={oakMat}>
                  <boxGeometry args={[0.54, 0.08, 0.06]} />
                </mesh>
                <mesh position={[0.04, 0.76, 0]} material={oakMat}>
                  <boxGeometry args={[0.08, 1.5, 0.06]} />
                </mesh>
                <mesh position={[0.5, 0.76, 0]} material={oakMat}>
                  <boxGeometry args={[0.08, 1.5, 0.06]} />
                </mesh>
              </group>
              <group
                position={[0.56, 1.12, 0]}
                rotation={[0, insertState === 'open' ? Math.PI * 0.45 : 0, 0]}
              >
                <mesh position={[-0.27, 0.76, 0]} material={glassMat}>
                  <boxGeometry args={[0.46, 1.38, 0.03]} />
                </mesh>
                <mesh position={[-0.27, 0.04, 0]} material={oakMat}>
                  <boxGeometry args={[0.54, 0.08, 0.06]} />
                </mesh>
                <mesh position={[-0.27, 1.48, 0]} material={oakMat}>
                  <boxGeometry args={[0.54, 0.08, 0.06]} />
                </mesh>
                <mesh position={[-0.04, 0.76, 0]} material={oakMat}>
                  <boxGeometry args={[0.08, 1.5, 0.06]} />
                </mesh>
                <mesh position={[-0.5, 0.76, 0]} material={oakMat}>
                  <boxGeometry args={[0.08, 1.5, 0.06]} />
                </mesh>
              </group>
            </>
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

      {/* 9. STAIR FLIGHT */}
      {block.blockType === 'mod_stair_flight' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/stair_flight_2x4x4.glb'}
          targetHeightMeters={H}
          fallback={
            <group>
              {Array.from({ length: 8 }).map((_, idx) => {
                const rise = ((idx + 1) / 8) * H;
                const z = 0.88 - idx * 0.25;
                return (
                  <mesh key={idx} position={[0, rise - 0.08, z]} material={oakMat} castShadow receiveShadow>
                    <boxGeometry args={[1.66, 0.14, 0.26]} />
                  </mesh>
                );
              })}
              {/* Side stringers */}
              <mesh position={[-0.86, H / 2, 0]} rotation={[Math.atan2(H, 2.0), 0, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.14, 0.24, Math.hypot(H, 2.0)]} />
              </mesh>
              <mesh position={[0.86, H / 2, 0]} rotation={[Math.atan2(H, 2.0), 0, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.14, 0.24, Math.hypot(H, 2.0)]} />
              </mesh>
            </group>
          }
        />
      )}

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

      {/* 11. SLOPED ROOF PANEL (Multi-face outer shingles + inner rafters!) */}
      {block.blockType === 'mod_roof_slope' && (
        <AssetModelLoader
          url={def.meshyGlbUrl ?? './models/modular/roof_slope_2x3.glb'}
          targetWidthMeters={W + 0.1}
          fallback={
            <group position={[0, 0.72, 0]} rotation={[0.58, 0, 0]}>
              <MultiFaceSlabBox
                position={[0, 0, 0]}
                size={[W + 0.06, 0.18, 2.55]}
                topTex={outerTex}
                bottomTex={innerTex}
                trimTex={trimTex}
              />
              <mesh position={[-0.94, 0.06, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.16, 0.24, 2.6]} />
              </mesh>
              <mesh position={[0.94, 0.06, 0]} material={trimMat} castShadow>
                <boxGeometry args={[0.16, 0.24, 2.6]} />
              </mesh>
            </group>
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
    </group>
  );
}

export interface ModularBuildingRendererProps {
  blocks: readonly ModularBlockInstance[];
  hideRoof?: boolean;
  hideUpperFloor?: boolean;
  hideGroundFloor?: boolean;
  selectedBlockId?: string | null;
  onBlockClick?: (block: ModularBlockInstance, e: ThreeEvent<MouseEvent>) => void;
}

export function ModularBuildingRenderer({
  blocks,
  hideRoof = false,
  hideUpperFloor = false,
  hideGroundFloor = false,
  selectedBlockId = null,
  onBlockClick,
}: ModularBuildingRendererProps) {
  const visibleBlocks = useMemo(
    () =>
      blocks.filter((b) => {
        const fl = b.gridPos[1];
        if (hideRoof && (fl >= 2 || b.blockType === 'mod_roof_slope')) return false;
        if (hideUpperFloor && fl === 1) return false;
        if (hideGroundFloor && fl <= 0) return false;
        return true;
      }),
    [blocks, hideRoof, hideUpperFloor, hideGroundFloor]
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
