import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { sampleFlattenedHeight, type WorldBlueprintV2 } from './tabletopBlueprint';
import { getWorldSampler } from './tabletopSampler';
import {
  fogRevealWeight,
  tabletopScale,
  tabletopToWorldCoords,
  useTabletopMapStore,
  worldToTabletopCoords,
  type FocusBounds,
  type RevealedZone,
  type TableSize,
} from '../../store/useTabletopMapStore';
import { MAP_DEPTH, MAP_ORIGIN, MAP_WIDTH, MAX_RELIEF } from './tabletopConstants';
import { buildTabletopTerrain, getReliefProfile } from './tabletopTerrain';
import { CLOUD_FRAGMENT, CLOUD_VERTEX, TERRAIN_FRAGMENT, TERRAIN_VERTEX } from './tabletopShaders';
import { TabletopMapFrame } from './TabletopMapFrame';
import { HeroPin, PoiMarker } from './TabletopMarkers';

export interface TabletopLivingMap3DProps {
  position?: [number, number, number];
  width?: number;
  depth?: number;
  isDmView?: boolean;
  currentPlayerId: string;
  onEnterScry?: (playerId: string) => void;
}

const DM_FOG_OPACITY = 0.42;
const MASK_WIDTH_PX = 512;

/* -------------------------------------------------------------------------- */
/*  Fog mask painting (CPU canvas -> GPU texture)                              */
/* -------------------------------------------------------------------------- */

function paintFogMask(
  canvas: HTMLCanvasElement,
  zones: readonly RevealedZone[],
  bounds: FocusBounds,
  tableSize: TableSize,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighten';
  const pxPerMeterX = W / (2 * bounds.halfWidth);
  const pxPerMeterZ = H / (2 * bounds.halfDepth);
  for (const zone of zones) {
    const t = worldToTabletopCoords(zone.x, zone.z, bounds, tableSize);
    const cx = (t.x / tableSize.width + 0.5) * W;
    const cy = (t.z / tableSize.depth + 0.5) * H;
    const r = zone.radius * pxPerMeterX;
    if (r < 0.5) continue;
    const grad = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, pxPerMeterZ / pxPerMeterX);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/* -------------------------------------------------------------------------- */
/*  Public component                                                           */
/* -------------------------------------------------------------------------- */

export function TabletopLivingMap3D(props: TabletopLivingMap3DProps) {
  const blueprint = useTabletopMapStore((s) => s.activeBlueprint);
  if (!blueprint) return null;
  return <LivingMapBody {...props} blueprint={blueprint} />;
}

interface LivingMapBodyProps extends TabletopLivingMap3DProps {
  blueprint: WorldBlueprintV2;
}

function LivingMapBody({
  blueprint,
  position = [MAP_ORIGIN[0], MAP_ORIGIN[1], MAP_ORIGIN[2]],
  width = MAP_WIDTH,
  depth = MAP_DEPTH,
  isDmView = false,
  currentPlayerId,
  onEnterScry,
}: LivingMapBodyProps) {
  const bounds = useTabletopMapStore((s) => s.focusBounds);
  const storeTable = useTabletopMapStore((s) => s.tableSize);
  const playerStates = useTabletopMapStore((s) => s.playerStates);
  const locale = useTabletopMapStore((s) => s.locale);
  const mapTool = useTabletopMapStore((s) => s.mapTool);
  const dmRevealMode = useTabletopMapStore((s) => s.dmRevealMode);
  const fogVersion = useTabletopMapStore((s) => s.fogVersion);

  const tableSize = useMemo<TableSize>(() => ({ width, depth }), [width, depth]);
  const groupRef = useRef<THREE.Group>(null);
  const brushRef = useRef<THREE.Mesh>(null);
  const painting = useRef(false);
  const lastPaint = useRef<{ x: number; z: number } | null>(null);
  const [selectedPoi, setSelectedPoi] = useState<string | null>(null);

  // Keep the store's projection in sync with the physical map footprint.
  useEffect(() => {
    if (storeTable.width !== width || storeTable.depth !== depth) {
      useTabletopMapStore.getState().fitBoundsToBlueprint({ width, depth });
    }
  }, [storeTable.width, storeTable.depth, width, depth]);

  const profile = useMemo(() => getReliefProfile(blueprint, bounds, tableSize), [blueprint, bounds, tableSize]);
  const terrain = useMemo(
    () => buildTabletopTerrain(blueprint, bounds, tableSize, profile),
    [blueprint, bounds, tableSize, profile],
  );
  useEffect(
    () => () => {
      terrain.geometry.dispose();
      terrain.skirt.dispose();
    },
    [terrain],
  );

  /* ---- which fog does this viewer see? ---- */
  const viewZones = useMemo<RevealedZone[]>(() => {
    if (!isDmView) return playerStates[currentPlayerId]?.revealedZones ?? [];
    if (dmRevealMode.target === 'party') return Object.values(playerStates).flatMap((p) => p.revealedZones);
    return playerStates[dmRevealMode.target]?.revealedZones ?? [];
    // fogVersion intentionally drives recomputation together with playerStates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDmView, currentPlayerId, playerStates, dmRevealMode.target, fogVersion]);

  const mask = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = MASK_WIDTH_PX;
    canvas.height = Math.max(8, Math.round((MASK_WIDTH_PX * depth) / width));
    paintFogMask(canvas, viewZones, bounds, tableSize);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
    // The canvas is created once per footprint; repainting happens in the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, depth]);

  useEffect(() => {
    paintFogMask(mask.image as HTMLCanvasElement, viewZones, bounds, tableSize);
    mask.needsUpdate = true;
  }, [mask, viewZones, bounds, tableSize]);
  useEffect(() => () => mask.dispose(), [mask]);

  /* ---- materials ---- */
  const terrainMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: TERRAIN_VERTEX,
        fragmentShader: TERRAIN_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: new THREE.Vector2(width, depth) },
          uMask: { value: mask },
          uFogOpacity: { value: 1 },
          uContours: { value: 18 },
        },
      }),
    [width, depth, mask],
  );
  const cloudMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: CLOUD_VERTEX,
        fragmentShader: CLOUD_FRAGMENT,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: new THREE.Vector2(width, depth) },
          uMask: { value: mask },
          uFogOpacity: { value: 1 },
        },
      }),
    [width, depth, mask],
  );
  const skirtMat = useMemo(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }),
    [],
  );
  useEffect(
    () => () => {
      terrainMat.dispose();
      cloudMat.dispose();
      skirtMat.dispose();
    },
    [terrainMat, cloudMat, skirtMat],
  );
  useEffect(() => {
    const opacity = isDmView ? DM_FOG_OPACITY : 1;
    terrainMat.uniforms.uFogOpacity.value = opacity;
    cloudMat.uniforms.uFogOpacity.value = isDmView ? 0.34 : 0.96;
  }, [isDmView, terrainMat, cloudMat]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    terrainMat.uniforms.uTime.value = t;
    cloudMat.uniforms.uTime.value = t;
  });

  /* ---- marker + pin placement ---- */
  const sampler = useMemo(() => getWorldSampler(blueprint.seed), [blueprint.seed]);
  const reliefAt = useCallback(
    (wx: number, wz: number): number =>
      profile.toRelief(Math.max(sampleFlattenedHeight(wx, wz, blueprint, sampler), blueprint.waterLevel)),
    [profile, blueprint, sampler],
  );

  const markers = useMemo(
    () =>
      blueprint.pois
        .filter((p) => p.active)
        .map((poi) => {
          const t = worldToTabletopCoords(poi.x, poi.z, bounds, tableSize);
          return { poi, position: [t.x, reliefAt(poi.x, poi.z), t.z] as [number, number, number] };
        }),
    [blueprint.pois, bounds, tableSize, reliefAt],
  );

  const pins = useMemo(
    () =>
      Object.values(playerStates).map((player) => {
        const t = worldToTabletopCoords(player.x, player.z, bounds, tableSize);
        return { player, position: [t.x, reliefAt(player.x, player.z) + 0.003, t.z] as [number, number, number] };
      }),
    [playerStates, bounds, tableSize, reliefAt],
  );

  const handleScry = useCallback(
    (id: string) => {
      if (onEnterScry) onEnterScry(id);
      else useTabletopMapStore.getState().enterScryMode(id);
    },
    [onEnterScry],
  );

  /* ---- DM / player pointer tools ---- */
  const toWorld = useCallback(
    (e: ThreeEvent<PointerEvent>): { x: number; z: number } | null => {
      const group = groupRef.current;
      if (!group) return null;
      const local = group.worldToLocal(e.point.clone());
      return tabletopToWorldCoords(local.x, local.z, bounds, tableSize);
    },
    [bounds, tableSize],
  );

  const applyTool = useCallback(
    (w: { x: number; z: number }, isDrag: boolean) => {
      const store = useTabletopMapStore.getState();
      if (mapTool === 'reveal' && isDmView) {
        const last = lastPaint.current;
        const step = dmRevealMode.brushRadius * 0.35;
        if (isDrag && last && Math.hypot(w.x - last.x, w.z - last.z) < step) return;
        lastPaint.current = w;
        const zone: RevealedZone = { x: w.x, z: w.z, radius: dmRevealMode.brushRadius };
        if (dmRevealMode.target === 'party') store.revealForAll(zone);
        else store.revealForPlayer(dmRevealMode.target, zone);
      } else if (mapTool === 'move' && !isDrag) {
        const target = isDmView ? (dmRevealMode.target === 'party' ? null : dmRevealMode.target) : currentPlayerId;
        if (target) store.movePlayerToken(target, w.x, w.z, true);
      }
    },
    [mapTool, isDmView, dmRevealMode, currentPlayerId],
  );

  useEffect(() => {
    const stop = (): void => {
      painting.current = false;
      lastPaint.current = null;
    };
    window.addEventListener('pointerup', stop);
    return () => window.removeEventListener('pointerup', stop);
  }, []);

  const brushScale = dmRevealMode.brushRadius * tabletopScale(bounds, tableSize);

  return (
    <group ref={groupRef} position={position}>
      <TabletopMapFrame width={width} depth={depth} />

      {/* relief terrain */}
      <mesh
        geometry={terrain.geometry}
        material={terrainMat}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          if (mapTool === 'inspect') return;
          e.stopPropagation();
          const w = toWorld(e);
          if (!w) return;
          painting.current = true;
          applyTool(w, false);
        }}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          const brush = brushRef.current;
          if (brush) {
            const showBrush = isDmView && mapTool === 'reveal';
            brush.visible = showBrush;
            if (showBrush && groupRef.current) {
              const local = groupRef.current.worldToLocal(e.point.clone());
              brush.position.set(local.x, MAX_RELIEF + 0.012, local.z);
            }
          }
          if (!painting.current || mapTool !== 'reveal') return;
          const w = toWorld(e);
          if (w) applyTool(w, true);
        }}
        onPointerOut={() => {
          if (brushRef.current) brushRef.current.visible = false;
        }}
        onClick={() => setSelectedPoi(null)}
      />
      {/* swirling mist hugging the relief */}
      <mesh geometry={terrain.geometry} material={cloudMat} renderOrder={5} raycast={() => null} />
      {/* diorama cut-edge */}
      <mesh geometry={terrain.skirt} material={skirtMat} raycast={() => null} />

      {/* DM brush preview */}
      <mesh ref={brushRef} visible={false} rotation={[-Math.PI / 2, 0, 0]} scale={brushScale} raycast={() => null} renderOrder={9}>
        <ringGeometry args={[0.94, 1, 48]} />
        <meshBasicMaterial color="#ffe08a" transparent opacity={0.85} depthTest={false} toneMapped={false} />
      </mesh>

      {/* POIs â€“ only where the viewer has explored (DM sees all) */}
      {markers.map(({ poi, position: p }) =>
        isDmView || fogRevealWeight(viewZones, poi.x, poi.z) > 0.45 ? (
          <PoiMarker
            key={poi.id}
            poi={poi}
            position={p}
            locale={locale}
            selected={selectedPoi === poi.id}
            onToggle={(id) => setSelectedPoi((cur) => (cur === id ? null : id))}
          />
        ) : null,
      )}

      {/* live party pins */}
      {pins.map(({ player, position: p }) => (
        <HeroPin
          key={player.playerId}
          player={player}
          position={p}
          locale={locale}
          isSelf={player.playerId === currentPlayerId}
          canScry={isDmView || player.playerId === currentPlayerId}
          onScry={handleScry}
        />
      ))}
    </group>
  );
}

