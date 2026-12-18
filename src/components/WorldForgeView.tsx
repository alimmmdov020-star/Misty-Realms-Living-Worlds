import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactElement } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { DmWorldBuilderHud } from './DmWorldBuilderHud';
import { useTableSettingsStore } from '../store/useTableSettingsStore';
import { useDmBuilderStore } from '../world-forge/dmBuilderStore';
import { DmPlacementLayer } from '../world-forge/dmPlacementPreview';
import { FlattenAwareTerrain } from '../world-forge/FlattenAwareTerrain';
import {
  DM_ARCHETYPES,
  findBuildableSpot,
  generateBossLairStamp,
  generateVillageStamp,
  marchHeightfield,
  sampleFlattenedHeight,
  type BossLairBoss,
  type DmArchetypeId,
  type HeightFn,
  type VillagePresetId,
} from '../world-forge/dmWorldBuilderEngine';
import { InfiniteWorldSampler } from '../world-forge/worldSampler';
import { useLandingStore } from '../store/useLandingStore';
import { syncDmBlueprintToTabletopMap } from '../scene/tabletop/dmToTabletopBridge';

type FocusProbe = MutableRefObject<(() => { x: number; z: number }) | null>;

function toDmArchetype(raw: string): DmArchetypeId {
  if ((DM_ARCHETYPES as readonly string[]).includes(raw)) return raw as DmArchetypeId;
  if (raw === 'highland-archipelago') return 'misty-highlands';
  if (raw === 'fortress-plateau') return 'ashen-wastes';
  if (raw === 'alpine-valley') return 'frost-peaks';
  return 'emerald-valley';
}

/** Exposes "where is the centre of the screen on the ground" to the HUD callbacks. */
function CameraFocusProbe({ probeRef, heightFn }: { probeRef: FocusProbe; heightFn: HeightFn }): null {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const dir = new THREE.Vector3();
    probeRef.current = () => {
      camera.getWorldDirection(dir);
      const hit = marchHeightfield(camera.position, dir, heightFn, 900);
      return hit ? { x: hit.x, z: hit.z } : { x: camera.position.x + dir.x * 40, z: camera.position.z + dir.z * 40 };
    };
    return () => {
      probeRef.current = null;
    };
  }, [camera, heightFn, probeRef]);
  return null;
}

/** Directional sun whose shadow frustum follows what the DM is looking at. */
function ShadowSun({ heightFn }: { heightFn: HeightFn }): ReactElement {
  const light = useRef<THREE.DirectionalLight>(null);
  const camera = useThree((s) => s.camera);
  const target = useMemo(() => new THREE.Object3D(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const l = light.current;
    if (!l) return;
    camera.getWorldDirection(dir);
    const hit = marchHeightfield(camera.position, dir, heightFn, 600);
    const fx = hit ? hit.x : camera.position.x;
    const fz = hit ? hit.z : camera.position.z;
    target.position.set(fx, hit ? hit.y : 0, fz);
    l.position.set(fx + 70, (hit ? hit.y : 0) + 100, fz + 45);
    target.updateMatrixWorld();
  });
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        color="#fff1d6"
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-camera-near={10}
        shadow-camera-far={300}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />
    </>
  );
}

export function WorldForgeView(): ReactElement | null {
  const [ready, setReady] = useState(false);
  const blueprint = useDmBuilderStore((s) => s.builder.blueprint);
  const language = useLandingStore((s) => s.language);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const probeRef: FocusProbe = useRef(null);

  // Boot: seed the builder from table settings if empty, and auto-stamp a starter hamlet at spawn.
  useEffect(() => {
    const st = useDmBuilderStore.getState();
    if (st.builder.blueprint.placements.length === 0) {
      const table3 = useTableSettingsStore.getState().table3;
      const seed = table3.worldSeed || 'MIST-VALE-42';
      const arch = toDmArchetype(table3.archetype);
      st.resetBuilder(seed, arch);
      const sampler = new InfiniteWorldSampler(seed, arch);
      const base: HeightFn = (x, z) => sampler.sampleHeight(x, z);
      const spot = findBuildableSpot(base, sampler.getWaterLevel(), 0, 0, 28, []);
      useDmBuilderStore.getState().dispatch({
        type: 'STAMP_VILLAGE',
        stamp: generateVillageStamp(seed, spot.x, spot.z, base, 'village'),
      });
    }
    setReady(true);
  }, []);

  // Automatically sync every DM World Builder change to the Mode 1 Tabletop Living Map!
  useEffect(() => {
    if (!ready) return;
    useTableSettingsStore.getState().updateTable3({ worldSeed: blueprint.seed });
    syncDmBlueprintToTabletopMap(blueprint);
  }, [ready, blueprint]);

  const sampler = useMemo(
    () => new InfiniteWorldSampler(blueprint.seed, blueprint.archetype),
    [blueprint.seed, blueprint.archetype],
  );
  const baseHeightFn = useCallback<HeightFn>((x, z) => sampler.sampleHeight(x, z), [sampler]);
  const waterLevel = sampler.getWaterLevel();
  const flatHeight = useMemo<HeightFn>(
    () => (x, z) => sampleFlattenedHeight(baseHeightFn, x, z, blueprint.flattenPads),
    [baseHeightFn, blueprint.flattenPads],
  );

  const stampAtFocus = useCallback(
    (clearRadius: number, build: (x: number, z: number, flat: HeightFn, seed: string) => void): void => {
      const st = useDmBuilderStore.getState();
      const bp = st.builder.blueprint;
      const flat: HeightFn = (x, z) => sampleFlattenedHeight(baseHeightFn, x, z, bp.flattenPads);
      const focus = probeRef.current?.() ?? { x: 0, z: 0 };
      const spot = findBuildableSpot(flat, waterLevel, focus.x, focus.z, clearRadius, bp.placements);
      build(spot.x, spot.z, flat, bp.seed);
    },
    [baseHeightFn, waterLevel],
  );

  const onStampVillage = useCallback(
    (preset: VillagePresetId): void => {
      stampAtFocus(30, (x, z, flat, seed) => {
        useDmBuilderStore
          .getState()
          .dispatch({ type: 'STAMP_VILLAGE', stamp: generateVillageStamp(seed, x, z, flat, preset) });
      });
    },
    [stampAtFocus],
  );

  const onStampBossLair = useCallback(
    (boss: BossLairBoss): void => {
      stampAtFocus(22, (x, z, flat, seed) => {
        useDmBuilderStore
          .getState()
          .dispatch({ type: 'STAMP_BOSS_LAIR', stamp: generateBossLairStamp(seed, x, z, flat, boss, language) });
      });
    },
    [stampAtFocus, language],
  );

  if (!ready) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#9fb7c9' }}>
      <Canvas shadows dpr={[1, 2]} camera={{ position: [46, 38, 62], fov: 50, near: 0.5, far: 3000 }}>
        <color attach="background" args={['#9fb7c9']} />
        <fog attach="fog" args={['#9fb7c9', 160, 760]} />
        <hemisphereLight args={['#cfe4ff', '#5a4a38', 0.9]} />
        <ShadowSun heightFn={baseHeightFn} />
        <CameraFocusProbe probeRef={probeRef} heightFn={flatHeight} />

        <FlattenAwareTerrain sampler={sampler} pads={blueprint.flattenPads} archetype={blueprint.archetype} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, waterLevel, 0]}>
          <planeGeometry args={[4000, 4000]} />
          <meshStandardMaterial color="#3f7fa6" transparent opacity={0.72} roughness={0.15} metalness={0.1} />
        </mesh>

        <DmPlacementLayer baseHeightFn={baseHeightFn} waterLevel={waterLevel} />

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.12}
          maxPolarAngle={Math.PI * 0.485}
          minDistance={6}
          maxDistance={420}
          target={[0, 4, 0]}
        />
      </Canvas>
      <DmWorldBuilderHud onStampVillage={onStampVillage} onStampBossLair={onStampBossLair} exitView="landing" />
      <button
        type="button"
        onClick={() => {
          syncDmBlueprintToTabletopMap(blueprint);
          setActiveView('table1-seat');
        }}
        style={{
          position: 'fixed',
          top: 14,
          right: 14,
          zIndex: 45,
          padding: '9px 14px',
          borderRadius: 10,
          border: '1px solid rgba(212, 168, 75, 0.5)',
          background: 'rgba(20, 16, 12, 0.88)',
          color: '#f5d68a',
          fontWeight: 600,
          fontSize: 13,
          cursor: 'pointer',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
        }}
      >
        {language === 'az' ? '🗺️ Masaüstü Xəritədə Aç (Mod 1)' : '🗺️ Open on Table Map (Mode 1)'}
      </button>
    </div>
  );
}

export default WorldForgeView;
