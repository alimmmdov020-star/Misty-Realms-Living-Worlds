import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { AssetModelLoader } from './AssetModelLoader';
import { TavernPlacedItem, useTavernLayoutStore } from '../store/useTavernLayoutStore';
import { useLandingStore } from '../store/useLandingStore';

function FireplaceLightAndEmbers() {
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    if (!lightRef.current) return;
    const t = clock.getElapsedTime();
    const flicker = 1 + Math.sin(t * 10.5) * 0.13 + Math.cos(t * 16.8) * 0.07;
    lightRef.current.intensity = 13.5 * flicker;
  });

  return (
    <group position={[0, 0.45, 0.35]}>
      <Sparkles
        position={[0, 0.25, 0]}
        scale={[0.55, 0.85, 0.55]}
        count={20}
        speed={0.75}
        size={2.3}
        color="#ff9d3b"
        opacity={0.85}
      />
      <pointLight
        ref={lightRef}
        position={[0, 0.35, 0.35]}
        color="#ff7e2e"
        intensity={13.5}
        distance={14}
        decay={1.7}
      />
    </group>
  );
}

function ChandelierCandleLight() {
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    if (!lightRef.current) return;
    const t = clock.getElapsedTime();
    const pulse = 1 + Math.sin(t * 7.2) * 0.04 + Math.cos(t * 13.5) * 0.025;
    lightRef.current.intensity = 14.0 * pulse;
  });

  return (
    <pointLight
      ref={lightRef}
      position={[0, 0.35, 0]}
      color="#ffb75e"
      intensity={14.0}
      distance={20}
      decay={1.6}
    />
  );
}

function DraggablePropItem({
  item,
  onBeginDrag,
  readOnly = false,
}: {
  item: TavernPlacedItem;
  onBeginDrag: (item: TavernPlacedItem, e: ThreeEvent<PointerEvent>) => void;
  readOnly?: boolean;
}) {
  const storeEditMode = useTavernLayoutStore((s) => s.editMode);
  const editMode = readOnly ? false : storeEditMode;
  const selectedItemId = useTavernLayoutStore((s) => s.selectedItemId);
  const hoveredItemId = useTavernLayoutStore((s) => s.hoveredItemId);
  const setHoveredItem = useTavernLayoutStore((s) => s.setHoveredItem);

  const selectedMode = useLandingStore((s) => s.selectedMode);
  const hoveredMode = useLandingStore((s) => s.hoveredMode);
  const selectMode = useLandingStore((s) => s.selectMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);

  const effectiveTableMode = item.tableMode ?? item.parentTableMode;

  const isEditSelected = editMode && selectedItemId === item.id;
  const isEditHovered = editMode && hoveredItemId === item.id;
  const isPlayHovered = !editMode && Boolean(item.tableMode) && hoveredMode === item.tableMode;
  const isPlaySelected = !editMode && Boolean(item.tableMode) && selectedMode === item.tableMode;

  const isFireplace = item.url.includes('tavern_fireplace.glb');
  const isChandelier = item.url.includes('tavern_iron_chandelier.glb');
  const isCandlestick = item.url.includes('tavern_candlestick.glb');
  const isWallLantern = item.url.includes('tavern_wall_lantern.glb');
  const isArcaneCrystal = item.url.includes('prop_arcane_crystals.glb');

  const ringRadius = item.tableMode ? 1.15 : Math.max(0.35, Math.min(1.25, item.targetHeightMeters * 0.42));

  return (
    <group
      position={item.position}
      rotation={[0, item.rotationY, 0]}
      onPointerDown={(e) => {
        if (!editMode) return;
        if (e.button !== 0) return;
        e.stopPropagation();
        onBeginDrag(item, e);
      }}
      onClick={(e) => {
        if (readOnly) return;
        if (editMode) {
          e.stopPropagation();
          return;
        }
        if (e.delta > 6) return;
        if (effectiveTableMode) {
          e.stopPropagation();
          selectMode(effectiveTableMode);
        }
      }}
      onPointerOver={(e) => {
        if (readOnly) return;
        if (editMode) {
          e.stopPropagation();
          setHoveredItem(item.id);
          document.body.style.cursor = 'grab';
        } else if (effectiveTableMode) {
          e.stopPropagation();
          setHoveredMode(effectiveTableMode);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        if (editMode) {
          setHoveredItem(null);
          document.body.style.cursor = 'auto';
        } else if (effectiveTableMode) {
          setHoveredMode(null);
          document.body.style.cursor = 'auto';
        }
      }}
    >
      <AssetModelLoader
        url={item.url}
        targetHeightMeters={item.targetHeightMeters}
        playAnimation={item.playAnimation ?? false}
        castShadow={!isChandelier && !isWallLantern}
        receiveShadow={!isChandelier && !isWallLantern}
      />

      {isFireplace && <FireplaceLightAndEmbers />}
      {isChandelier && <ChandelierCandleLight />}

      {/* Lightweight particle glow accents on real Meshy light & arcane props (0 extra WebGL point lights!) */}
      {isCandlestick && (
        <Sparkles
          position={[0, item.targetHeightMeters * 1.04, 0]}
          scale={[0.14, 0.16, 0.14]}
          count={5}
          speed={0.55}
          size={1.45}
          color="#ffca6a"
          opacity={0.85}
        />
      )}

      {isWallLantern && (
        <Sparkles
          position={[0, item.targetHeightMeters * 0.56, 0.12]}
          scale={[0.2, 0.24, 0.2]}
          count={5}
          speed={0.35}
          size={1.9}
          color="#ffd074"
          opacity={0.82}
        />
      )}

      {isArcaneCrystal && (
        <Sparkles
          position={[0, item.targetHeightMeters * 0.95, 0]}
          scale={[0.36, 0.42, 0.36]}
          count={10}
          speed={0.45}
          size={1.75}
          color="#7dd3fc"
          opacity={0.82}
        />
      )}

      {/* Crisp Golden Selection / Hover Ring (Zero invasive geometry — only shown on active interaction) */}
      {(isEditSelected || isEditHovered || isPlayHovered || isPlaySelected) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <ringGeometry args={[ringRadius * 0.88, ringRadius, 36]} />
          <meshBasicMaterial
            color={
              isEditSelected
                ? '#fbbf24'
                : item.tableMode === 'living-world'
                  ? '#38bdf8'
                  : item.tableMode === 'figurine-map'
                    ? '#fb923c'
                    : isPlaySelected || isPlayHovered
                      ? '#fcd34d'
                      : '#fde68a'
            }
            transparent
            opacity={isEditSelected ? 0.88 : 0.48}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

export function EditableTavernPropsLayer({
  readOnly = false,
  physicsMode = false,
}: {
  readOnly?: boolean;
  physicsMode?: boolean;
}) {
  const items = useTavernLayoutStore((s) => s.items);
  const storeEditMode = useTavernLayoutStore((s) => s.editMode);
  const editMode = readOnly ? false : storeEditMode;
  const focusSingleTable = useTavernLayoutStore((s) => s.focusSingleTable);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const selectedItemId = useTavernLayoutStore((s) => s.selectedItemId);
  const selectItem = useTavernLayoutStore((s) => s.selectItem);
  const setIsDraggingItem = useTavernLayoutStore((s) => s.setIsDraggingItem);
  const moveItem = useTavernLayoutStore((s) => s.moveItem);
  const rotateItem = useTavernLayoutStore((s) => s.rotateItem);
  const deleteItem = useTavernLayoutStore((s) => s.deleteItem);

  const { camera, gl } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const dragStateRef = useRef<{
    id: string;
    plane: THREE.Plane;
    offsetX: number;
    offsetZ: number;
    fixedY: number;
  } | null>(null);

  const handleBeginDrag = (item: TavernPlacedItem, e: ThreeEvent<PointerEvent>) => {
    selectItem(item.id);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -item.position[1]);
    const hit = new THREE.Vector3();
    if (e.ray.intersectPlane(plane, hit)) {
      dragStateRef.current = {
        id: item.id,
        plane,
        offsetX: item.position[0] - hit.x,
        offsetZ: item.position[2] - hit.z,
        fixedY: item.position[1],
      };
      setIsDraggingItem(true);
      document.body.style.cursor = 'grabbing';
    }
  };

  useEffect(() => {
    if (!editMode) {
      dragStateRef.current = null;
      setIsDraggingItem(false);
      return;
    }

    const dom = gl.domElement;
    const ndc = new THREE.Vector2();
    const hit = new THREE.Vector3();

    const onPointerMove = (ev: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st) return;
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(st.plane, hit)) {
        // Clamp comfortably within full building footprint (including guest rooms Z down to -9.6!)
        const nx = THREE.MathUtils.clamp(Number((hit.x + st.offsetX).toFixed(2)), -7.05, 7.05);
        const nz = THREE.MathUtils.clamp(Number((hit.z + st.offsetZ).toFixed(2)), -9.65, 9.45);
        moveItem(st.id, [nx, st.fixedY, nz]);
      }
    };

    const onPointerUp = () => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
        setIsDraggingItem(false);
        document.body.style.cursor = 'auto';
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [editMode, camera, gl, moveItem, raycaster, setIsDraggingItem]);

  // Keyboard shortcuts in Edit Mode: Q/E rotate, Delete/Backspace remove, Escape deselect
  useEffect(() => {
    if (!editMode) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (!selectedItemId) return;
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (ev.key === 'q' || ev.key === 'Q') {
        ev.preventDefault();
        rotateItem(selectedItemId, -Math.PI / 12);
      } else if (ev.key === 'e' || ev.key === 'E' || ev.key === 'r' || ev.key === 'R') {
        ev.preventDefault();
        rotateItem(selectedItemId, Math.PI / 12);
      } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
        ev.preventDefault();
        deleteItem(selectedItemId);
      } else if (ev.key === 'Escape') {
        selectItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editMode, selectedItemId, rotateItem, deleteItem, selectItem]);

  const lobbyCutaway = useLandingStore((s) => s.lobbyCutaway);
  const walkMode = useLandingStore((s) => s.walkMode);
  const hideUpperFloorProps = !readOnly && !editMode && lobbyCutaway && !walkMode;

  // Keep all 3 tables visible by default; hide upper-floor/ceiling props when 2F cutaway is active
  const visibleItems = useMemo(() => {
    return items.filter((it) => {
      if (physicsMode && (it.tableGroup || it.parentTableMode)) {
        return false;
      }
      if (hideUpperFloorProps && it.position[1] >= 3.2) {
        return false;
      }
      if (!readOnly && !editMode && focusSingleTable && selectedMode) {
        const grp = it.tableMode ?? it.parentTableMode ?? it.tableGroup;
        if (grp && grp !== selectedMode) return false;
      }
      return true;
    });
  }, [items, readOnly, editMode, focusSingleTable, selectedMode, hideUpperFloorProps, physicsMode]);

  return (
    <group name="EditableTavernFurnitureLayer">
      {visibleItems.map((item) => (
        <DraggablePropItem key={item.id} item={item} onBeginDrag={handleBeginDrag} readOnly={readOnly} />
      ))}
    </group>
  );
}
