import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactElement } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { DmWorldBuilderHud } from './DmWorldBuilderHud';
import {
  TABLE_III_ARCHETYPES,
  useTableSettingsStore,
} from '../store/useTableSettingsStore';
import { useDmBuilderStore } from '../world-forge/dmBuilderStore';
import { DmPlacementLayer } from '../world-forge/dmPlacementPreview';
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
import { streamFor } from '../world-forge/rng';
import { InfiniteWorldSampler } from '../world-forge/worldSampler';
import {
  FORGE_LIGHTING_THEMES,
  type ForgeAtmosphereTheme,
} from '../world-forge/terrainShaders';
import { InfiniteTerrainLayer, WorldSky } from '../world-forge/InfiniteTerrainLayer';
import { useLandingStore } from '../store/useLandingStore';
import { syncDmBlueprintToTabletopMap } from '../scene/tabletop/dmToTabletopBridge';
import { detectSoftwareWebGL } from '../scene/glPerf';
import { SoftwareGlFramePacer } from '../scene/SoftwareGlFramePacer';

type FocusProbe = MutableRefObject<(() => { x: number; z: number }) | null>;

function toDmArchetype(raw: string): DmArchetypeId {
  return DM_ARCHETYPES.find((archetype) => archetype === raw) ?? 'alpine-valley';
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
function ShadowSun({
  heightFn,
  soft,
  theme,
}: {
  heightFn: HeightFn;
  soft: boolean;
  theme: ForgeAtmosphereTheme;
}): ReactElement {
  const light = useRef<THREE.DirectionalLight>(null);
  const camera = useThree((s) => s.camera);
  const target = useMemo(() => new THREE.Object3D(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const sunDir = useMemo(() => new THREE.Vector3(...theme.sunDir).normalize(), [theme]);
  useFrame(() => {
    const l = light.current;
    if (!l) return;
    camera.getWorldDirection(dir);
    const hit = marchHeightfield(camera.position, dir, heightFn, 600);
    const fx = hit ? hit.x : camera.position.x;
    const fz = hit ? hit.z : camera.position.z;
    target.position.set(fx, hit ? hit.y : 0, fz);
    l.position.copy(target.position).addScaledVector(sunDir, 120);
    target.updateMatrixWorld();
  });
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        color={theme.sunColor}
        intensity={theme.sunIntensity}
        castShadow={!soft}
        shadow-mapSize={soft ? [1024, 1024] : [2048, 2048]}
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
  const [hudHidden, setHudHidden] = useState(false);
  const blueprint = useDmBuilderStore((s) => s.builder.blueprint);
  const language = useLandingStore((s) => s.language);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const worldSizeMeters = useTableSettingsStore((s) => s.table3.worldSizeMeters);
  const lightingPreset = useTableSettingsStore((s) => s.table3.lightingPreset);
  const probeRef: FocusProbe = useRef(null);
  const soft = useMemo(() => detectSoftwareWebGL(), []);
  const theme = FORGE_LIGHTING_THEMES[lightingPreset];
  const maxCameraDistance = Math.max(150, worldSizeMeters * 0.18);
  const renderRadius = Math.min(6, Math.max(2, Math.ceil(maxCameraDistance / 128)));

  const generateSeedWorld = useCallback(
    (seed: string, arch: DmArchetypeId, preset: VillagePresetId = 'village'): void => {
      const settings = useTableSettingsStore.getState().table3;
      useDmBuilderStore.getState().resetBuilder(seed, arch);
      const nextSampler = new InfiniteWorldSampler(seed, arch);
      const base: HeightFn = (x, z) => nextSampler.sampleHeight(x, z);
      const angleOffset = streamFor(seed, 'starter-settlements').next() * Math.PI * 2;

      for (let index = 0; index < settings.settlementCount; index++) {
        const blueprint = useDmBuilderStore.getState().builder.blueprint;
        const flatHeight: HeightFn = (x, z) => sampleFlattenedHeight(base, x, z, blueprint.flattenPads);
        const distance =
          index === 0
            ? 0
            : Math.min(settings.worldSizeMeters * 0.32, 180 + (index - 1) * 120);
        const angle = angleOffset + index * 2.399963229728653;
        const targetX = Math.cos(angle) * distance;
        const targetZ = Math.sin(angle) * distance;
        const spot = findBuildableSpot(
          flatHeight,
          nextSampler.getWaterLevel(),
          targetX,
          targetZ,
          28,
          blueprint.placements,
        );

        useDmBuilderStore.getState().dispatch({
          type: 'STAMP_VILLAGE',
          stamp: generateVillageStamp(`${seed}:settlement-${index + 1}`, spot.x, spot.z, flatHeight, preset),
        });
      }
    },
    [],
  );

  // Apply setup choices when entering the world, but preserve DM-placed objects on return.
  useEffect(() => {
    const settings = useTableSettingsStore.getState().table3;
    const current = useDmBuilderStore.getState().builder.blueprint;
    const hasManualPlacements = current.placements.some((placement) => !placement.groupId);
    const configuredArchetype = TABLE_III_ARCHETYPES.find((item) => item.id === settings.archetype)?.id;
    const needsSetup =
      current.placements.length === 0 ||
      current.seed !== settings.worldSeed ||
      (configuredArchetype !== undefined && current.archetype !== configuredArchetype) ||
      (!hasManualPlacements && current.settlementCenters.length !== settings.settlementCount);

    if (needsSetup) {
      generateSeedWorld(settings.worldSeed || 'MIST-VALE-42', toDmArchetype(settings.archetype));
    }
    setReady(true);
  }, [generateSeedWorld]);

  // Press H to toggle clean screenshot HUD mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'KeyH') {
        setHudHidden((v) => !v);
      } else if (e.key === 'Escape' && hudHidden) {
        setHudHidden(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hudHidden]);

  // Automatically sync every DM World Builder change to the Mode 1 Tabletop Living Map!
  useEffect(() => {
    if (!ready) return;
    const configuredArchetype = TABLE_III_ARCHETYPES.find((item) => item.id === blueprint.archetype)?.id;
    useTableSettingsStore.getState().updateTable3({
      worldSeed: blueprint.seed,
      ...(configuredArchetype ? { archetype: configuredArchetype } : {}),
    });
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
    <div style={{ position: 'fixed', inset: 0, background: theme.horizon }}>
      <Canvas
        frameloop={soft ? 'demand' : 'always'}
        shadows={!soft}
        dpr={soft ? 0.7 : [1, 1.75]}
        gl={{
          antialias: !soft,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: theme.exposure,
        }}
        camera={{ position: [34, 46, 44], fov: 50, near: 0.5, far: 3000 }}
      >
        <SoftwareGlFramePacer enabled={soft} idleGapMs={240} />
        <color attach="background" args={[theme.horizon]} />
        <fogExp2 attach="fog" args={[theme.fogColor, theme.fogDensity]} />
        <hemisphereLight args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]} />
        <ShadowSun heightFn={baseHeightFn} soft={soft} theme={theme} />
        <WorldSky theme={theme} />
        <CameraFocusProbe probeRef={probeRef} heightFn={flatHeight} />

        <InfiniteTerrainLayer
          sampler={sampler}
          flattenPads={blueprint.flattenPads}
          renderRadius={soft ? Math.min(renderRadius, 3) : renderRadius}
          soft={soft}
          theme={theme}
        />
        <DmPlacementLayer baseHeightFn={baseHeightFn} waterLevel={waterLevel} />

        <OrbitControls
          makeDefault
          enableDamping={!soft}
          dampingFactor={0.12}
          maxPolarAngle={Math.PI * 0.485}
          minDistance={6}
          maxDistance={maxCameraDistance}
          target={[0, 6, 0]}
        />
      </Canvas>

      {!hudHidden && (
        <>
          <DmWorldBuilderHud
            onStampVillage={onStampVillage}
            onStampBossLair={onStampBossLair}
            onGenerateSeedWorld={generateSeedWorld}
            exitView="landing"
          />

          <div
            data-testid="world-forge-demo-badge"
            style={{
              position: 'fixed',
              top: 14,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 44,
              padding: '7px 14px',
              borderRadius: 999,
              border: '1px solid rgba(245, 203, 110, 0.5)',
              background: 'rgba(18, 13, 24, 0.92)',
              color: '#f5d68a',
              fontSize: 11.5,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 24px rgba(0,0,0,0.42)',
            }}
          >
            {language === 'az'
              ? `SONSUZ DÜNYA · ${worldSizeMeters} M BAXIŞ SAHƏSİ`
              : `INFINITE WORLD · ${worldSizeMeters} M VIEW RANGE`}
          </div>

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
              background: 'rgba(20, 16, 12, 0.94)',
              color: '#f5d68a',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            }}
          >
            {language === 'az' ? '🗺️ Masaüstü Xəritədə Aç (Mod 1)' : '🗺️ Open on Table Map (Mode 1)'}
          </button>
        </>
      )}

      {hudHidden && (
        <button
          type="button"
          onClick={() => setHudHidden(false)}
          style={{
            position: 'fixed',
            top: 14,
            right: 14,
            zIndex: 45,
            padding: '8px 13px',
            borderRadius: 10,
            border: '1px solid rgba(212, 168, 75, 0.5)',
            background: 'rgba(20, 16, 12, 0.92)',
            color: '#f5d68a',
            fontWeight: 600,
            fontSize: 12.5,
            cursor: 'pointer',
          }}
        >
          {language === 'az' ? 'HUD Göstər (H)' : 'Show HUD (H)'}
        </button>
      )}
    </div>
  );
}

export default WorldForgeView;
