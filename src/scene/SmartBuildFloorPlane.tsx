import { useState } from 'react';
import { ThreeEvent, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getFloorBaseY,
  getFloorHeight,
  MODULAR_GRID_SIZE,
  MODULAR_WALL_THICKNESS,
  ModularBlockInstance,
  ModularBlockType,
} from '../engine/modularBuilding';
import {
  BuildBrushMode,
  getBlockOccupancyLayer,
  SmartPlacementTarget,
  snapPointerToSmartPlacement,
} from '../engine/smartBuilder';

export interface SmartBuildFloorPlaneProps {
  activeFloor: number;
  tool: 'build' | 'glb' | 'paint' | 'interact' | 'erase';
  brushMode: BuildBrushMode;
  activeBlockType: ModularBlockType;
  smartEdgeSnap: boolean;
  showGrid: boolean;
  rotationY: 0 | 90 | 180 | 270;
  blocks: readonly ModularBlockInstance[];
  onSmartPlace: (target: SmartPlacementTarget) => void;
  onPlaceGlbCell: (gx: number, gz: number) => void;
  onRoomDragComplete: (startCell: [number, number], endCell: [number, number]) => void;
  onDraggingChange?: (dragging: boolean) => void;
}

const STATUS_COLORS: Record<SmartPlacementTarget['status'], string> = {
  valid: '#34d399',
  replace: '#f59e0b',
  duplicate: '#ef4444',
};

export function SmartBuildFloorPlane({
  activeFloor,
  tool,
  brushMode,
  activeBlockType,
  smartEdgeSnap,
  showGrid,
  rotationY,
  blocks,
  onSmartPlace,
  onPlaceGlbCell,
  onRoomDragComplete,
  onDraggingChange,
}: SmartBuildFloorPlaneProps) {
  const invalidate = useThree((s) => s.invalidate);
  const y = getFloorBaseY(activeFloor);
  const H = getFloorHeight(activeFloor);
  const W = MODULAR_GRID_SIZE;
  const T = MODULAR_WALL_THICKNESS;
  const wallZ = -W / 2 + T / 2;

  const isPlacing = tool === 'build' || tool === 'glb';
  const isRoomDrag = tool === 'build' && brushMode === 'room-drag';

  const [hoverTarget, setHoverTarget] = useState<SmartPlacementTarget | null>(null);
  const [hoverGlbCell, setHoverGlbCell] = useState<[number, number] | null>(null);
  const [dragStart, setDragStart] = useState<[number, number] | null>(null);
  const [dragCurrent, setDragCurrent] = useState<[number, number] | null>(null);

  const snapCell = (e: ThreeEvent<PointerEvent | MouseEvent>): [number, number] => [
    Math.round(e.point.x / W) || 0,
    Math.round(e.point.z / W) || 0,
  ];

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isPlacing) return;
    e.stopPropagation();

    if (tool === 'glb') {
      const [gx, gz] = snapCell(e);
      if (!hoverGlbCell || hoverGlbCell[0] !== gx || hoverGlbCell[1] !== gz) {
        setHoverGlbCell([gx, gz]);
        invalidate();
      }
      return;
    }

    if (isRoomDrag) {
      const [gx, gz] = snapCell(e);
      if (!dragCurrent || dragCurrent[0] !== gx || dragCurrent[1] !== gz) {
        setDragCurrent([gx, gz]);
        invalidate();
      }
      return;
    }

    const nextTarget = snapPointerToSmartPlacement(
      e.point.x,
      e.point.z,
      activeFloor,
      activeBlockType,
      rotationY,
      blocks,
      smartEdgeSnap
    );

    if (
      !hoverTarget ||
      hoverTarget.slotKey !== nextTarget.slotKey ||
      hoverTarget.rotationY !== nextTarget.rotationY ||
      hoverTarget.status !== nextTarget.status
    ) {
      setHoverTarget(nextTarget);
      invalidate();
    }
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!isRoomDrag) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    const cell = snapCell(e);
    setDragStart(cell);
    setDragCurrent(cell);
    onDraggingChange?.(true);
    invalidate();
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!isRoomDrag || !dragStart) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    const endCell = snapCell(e);
    const start = dragStart;
    setDragStart(null);
    setDragCurrent(endCell);
    onDraggingChange?.(false);
    onRoomDragComplete(start, endCell);
    invalidate();
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isPlacing || isRoomDrag) return;
    e.stopPropagation();

    if (tool === 'glb') {
      const [gx, gz] = snapCell(e);
      onPlaceGlbCell(gx, gz);
      return;
    }

    const target = snapPointerToSmartPlacement(
      e.point.x,
      e.point.z,
      activeFloor,
      activeBlockType,
      rotationY,
      blocks,
      smartEdgeSnap
    );
    onSmartPlace(target);
  };

  const ghostLayer = hoverTarget ? hoverTarget.layer : getBlockOccupancyLayer(activeBlockType);
  const ghostColor = hoverTarget ? STATUS_COLORS[hoverTarget.status] : '#34d399';

  // Compute live 3D room rectangle preview dimensions
  const roomPreview =
    isRoomDrag && dragStart && dragCurrent
      ? (() => {
          const minX = Math.min(dragStart[0], dragCurrent[0]);
          const maxX = Math.max(dragStart[0], dragCurrent[0]);
          const minZ = Math.min(dragStart[1], dragCurrent[1]);
          const maxZ = Math.max(dragStart[1], dragCurrent[1]);
          const tilesX = maxX - minX + 1;
          const tilesZ = maxZ - minZ + 1;
          const centerX = ((minX + maxX) / 2) * W;
          const centerZ = ((minZ + maxZ) / 2) * W;
          return {
            width: tilesX * W,
            depth: tilesZ * W,
            centerX,
            centerZ,
          };
        })()
      : null;

  return (
    <group position={[0, y, 0]}>
      {showGrid && <gridHelper args={[28, 14, '#d6a354', '#3b322b']} position={[0, 0.015, 0]} />}

      {isPlacing && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.01, 0]}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerOut={() => {
            if (!dragStart) {
              setHoverTarget(null);
              setHoverGlbCell(null);
              setDragCurrent(null);
              invalidate();
            }
          }}
          onClick={handleClick}
        >
          <planeGeometry args={[28, 28]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}

      {/* 1. GLB Prop Placement Preview */}
      {tool === 'glb' && hoverGlbCell && (
        <group
          position={[hoverGlbCell[0] * W, 0.05, hoverGlbCell[1] * W]}
          rotation={[0, (rotationY * Math.PI) / 180, 0]}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W - 0.1, W - 0.1]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.08, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.2, 0.45, 4]} />
            <meshBasicMaterial color="#fde68a" />
          </mesh>
        </group>
      )}

      {/* 2. Smart Edge-Snap 3D Volumetric Ghost Preview */}
      {tool === 'build' && !isRoomDrag && hoverTarget && (
        <group
          position={[hoverTarget.gridPos[0] * W, 0, hoverTarget.gridPos[2] * W]}
          rotation={[0, (hoverTarget.rotationY * Math.PI) / 180, 0]}
        >
          {/* Base grid cell glow */}
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W - 0.12, W - 0.12]} />
            <meshBasicMaterial color={ghostColor} transparent opacity={0.14} side={THREE.DoubleSide} />
          </mesh>

          {ghostLayer === 'wall-edge' && (
            <group position={[0, 0, wallZ]}>
              <mesh position={[0, H / 2, 0]}>
                <boxGeometry args={[W, H, T + 0.06]} />
                <meshBasicMaterial
                  color={ghostColor}
                  transparent
                  opacity={hoverTarget.status === 'duplicate' ? 0.45 : 0.36}
                  depthWrite={false}
                />
              </mesh>
              {/* Crisp top edge indicator bar */}
              <mesh position={[0, H + 0.04, 0]}>
                <boxGeometry args={[W, 0.08, T + 0.1]} />
                <meshBasicMaterial color={ghostColor} />
              </mesh>
            </group>
          )}

          {ghostLayer === 'corner-vertex' && (
            <mesh position={[-W / 2 + 0.15, H / 2, -W / 2 + 0.15]}>
              <boxGeometry args={[0.48, H + 0.05, 0.48]} />
              <meshBasicMaterial color={ghostColor} transparent opacity={0.45} depthWrite={false} />
            </mesh>
          )}

          {(ghostLayer === 'floor-cell' || ghostLayer === 'ceiling-cell' || ghostLayer === 'roof-cell') && (
            <mesh position={[0, ghostLayer === 'ceiling-cell' ? H - 0.12 : 0.1, 0]}>
              <boxGeometry args={[W - 0.04, 0.22, W - 0.04]} />
              <meshBasicMaterial color={ghostColor} transparent opacity={0.42} depthWrite={false} />
            </mesh>
          )}

          {ghostLayer === 'accent' && (
            <group>
              <mesh position={[0, 0.9, 0]}>
                <boxGeometry args={[1.1, 1.8, 1.1]} />
                <meshBasicMaterial color={ghostColor} transparent opacity={0.32} depthWrite={false} />
              </mesh>
              <mesh position={[0, 0.08, 0.58]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.2, 0.44, 4]} />
                <meshBasicMaterial color={ghostColor} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* 3. Drag-to-Build Room Live 3D Footprint & Walls Preview */}
      {isRoomDrag && !roomPreview && dragCurrent && (
        <mesh
          position={[dragCurrent[0] * W, 0.05, dragCurrent[1] * W]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[W - 0.08, W - 0.08]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.34} side={THREE.DoubleSide} />
        </mesh>
      )}

      {roomPreview && (
        <group position={[roomPreview.centerX, 0, roomPreview.centerZ]}>
          {/* Floor fill */}
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[roomPreview.width, roomPreview.depth]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.26} side={THREE.DoubleSide} />
          </mesh>
          {/* Translucent 4 perimeter wall ribbons */}
          <mesh position={[0, H / 2, -roomPreview.depth / 2 + T / 2]}>
            <boxGeometry args={[roomPreview.width, H, T]} />
            <meshBasicMaterial color="#34d399" transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <mesh position={[0, H / 2, roomPreview.depth / 2 - T / 2]}>
            <boxGeometry args={[roomPreview.width, H, T]} />
            <meshBasicMaterial color="#34d399" transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <mesh position={[-roomPreview.width / 2 + T / 2, H / 2, 0]}>
            <boxGeometry args={[T, H, roomPreview.depth]} />
            <meshBasicMaterial color="#34d399" transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <mesh position={[roomPreview.width / 2 - T / 2, H / 2, 0]}>
            <boxGeometry args={[T, H, roomPreview.depth]} />
            <meshBasicMaterial color="#34d399" transparent opacity={0.32} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}
