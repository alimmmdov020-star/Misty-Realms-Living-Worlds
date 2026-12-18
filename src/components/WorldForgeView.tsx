import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  ArrowLeft,
  Coins,
  Compass,
  Crown,
  Download,
  Eye,
  EyeOff,
  Flame,
  Hammer,
  Home,
  Layers,
  Map as MapIcon,
  Navigation,
  Palette,
  RefreshCw,
  ScrollText,
  Sliders,
  Sparkles as SparklesIcon,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playSfx, useSoundSettings } from '../audio/soundEngine';
import type { HybridWorldStylePreset } from '../data/cc0KitCatalog';
import {
  DM_BRUSHES,
  buildDmPropObject,
  createDmPlacedProp,
  raycastHeightfield,
  type DmBrushId,
  type DmPlacedProp,
} from '../world-forge/dmSandbox';
import { exportWorldToZip } from '../world-forge/worldExporter';
import { planChunkDecorations } from '../world-forge/chunkPopulator';
import {
  acceptNpcQuest,
  applyDmGoldAdjustment,
  completeNpcQuest,
  computeEffectiveQuest,
  createDmBuildingNpc,
  DEFAULT_DM_ECONOMY,
  DmEconomyState,
  generatePoiBuildingNpcs,
  generateStarterVillageNpcs,
  INITIAL_PLAYER_PROGRESS,
  isPointNearTarget,
  markQuestObjectiveReached,
  NpcBuildingRole,
  PlayerQuestProgressState,
  WorldNpcSpec,
} from '../world-forge/worldNpcQuestEngine';
import { DmEconomyPanel, NpcQuestDialogModal } from './WorldNpcAndEconomyHud';
import { useLandingStore } from '../store/useLandingStore';
import {
  generateRandomWorldSeed,
  useTableSettingsStore,
  WorldArchetypeId,
} from '../store/useTableSettingsStore';
import { AssetModelLoader } from '../scene/AssetModelLoader';
import { TimberLobbyBuilding } from '../scene/TimberLobbyBuilding';
import { EditableTavernPropsLayer } from '../scene/EditableTavernPropsLayer';
import { detectSoftwareWebGL } from '../scene/glPerf';
import {
  FORGE_ARCHETYPES,
  ForgeArchetypeId,
  InfiniteWorldSampler,
} from '../world-forge/worldSampler';
import {
  CHUNK_SIZE,
  ChunkStreamStats,
  DiscoveredChunkInfo,
  InfiniteChunkManager,
} from '../world-forge/InfiniteChunkManager';
import {
  createPolyHavenTerrainMaterial,
  createWorldSkyMaterial,
  createWorldWaterMaterial,
  FORGE_LIGHTING_THEMES,
  ForgeLightingId,
} from '../world-forge/terrainShaders';

const ARCHETYPE_LIST: ForgeArchetypeId[] = [
  'alpine-valley',
  'coastal-peninsula',
  'twin-river-basin',
  'highland-archipelago',
  'fortress-plateau',
];

const LIGHTING_LIST: ForgeLightingId[] = [
  'golden-hour',
  'crisp-noon',
  'misty-dawn',
  'moonlit-night',
];

const HYBRID_STYLE_OPTIONS: readonly { id: HybridWorldStylePreset; labelAz: string; labelEn: string }[] = [
  { id: 'hybrid-blend', labelAz: 'Hibrid', labelEn: 'Hybrid' },
  { id: 'stylized-pbr', labelAz: 'Stilize PBR', labelEn: 'Stylized PBR' },
  { id: 'stylized-lowpoly', labelAz: 'Low-Poly', labelEn: 'Low-Poly' },
];

interface LiveTelemetry {
  x: number;
  y: number;
  z: number;
  stats: ChunkStreamStats;
  discovered: DiscoveredChunkInfo[];
}

/**
 * Chunk (0, 0) Starter Village Core:
 * - Centerpiece: Our FULL 33.84 MB original `timber_lobby_master.glb` (walkable interior, 7 clickable hinged doors,
 *   real furnished interior with DM Throne, tables, and Meshy Alchemist backbar!).
 * - Surrounding Village Square: 3 newly integrated Meshy CC0 stylized buildings (Old Blacksmith Forge,
 *   Merchant/Jeweler Cottage, Hearthstone Village House) + Blacksmith Anvil, Cauldron, Supply Cart & Market Stand!
 */
function SpawnChunkTavernHub({
  sampler,
  isNight,
}: {
  sampler: InfiniteWorldSampler;
  isNight: boolean;
}) {
  const [isExteriorFallback, setIsExteriorFallback] = useState(true);

  const groundProps = useMemo(() => {
    const at = (x: number, z: number, yOff = 0): [number, number, number] => [
      x,
      sampler.sampleHeight(x, z) + yOff,
      z,
    ];
    return {
      // Main Tavern grounded cleanly on the flattened spawn plateau (0, 0)
      tavern: at(0, 0, 0.04),
      // Village Buildings flanking the crossroads outside the Tavern
      forge: at(-27.5, 16.5, -0.25),
      merchantCottage: at(26.5, 14.5, -0.22),
      villageInn: at(27.5, -18.5, -0.22),
      // Shop & Courtyard Meshy Props (slight settle prevents hillside floating)
      anvil: at(-23.8, 14.8, -0.10),
      forgeCauldron: at(-25.0, 13.4, -0.10),
      cart: at(12.2, 14.4, -0.06),
      market: at(19.6, 15.4, -0.08),
      barrel1: at(6.4, 12.2, -0.06),
      barrel2: at(7.4, 11.8, -0.06),
      barrel3: at(-6.6, 12.2, -0.06),
      crate1: at(10.2, 15.2, -0.06),
      crate2: at(-9.4, 13.0, -0.06),
      chest: at(-10.2, 10.6, -0.06),
      waystone: at(15.6, 4.8, -0.06),
      // Village Stables & Caravan (Positioned clearly in the open village corral — zero wall clipping!)
      horse1: at(-16.8, 11.4, -0.04),
      horse2: at(-19.5, 9.6, -0.04),
      carriage: at(14.8, 18.8, -0.06),
    };
  }, [sampler]);

  return (
    <group name="SpawnChunk00_Full33MBTavernAndVillage">
      {/* Main Tavern (hero Meshy exterior in web preview; full enterable master tavern + interior when bundled) */}
      <group position={groundProps.tavern}>
        <TimberLobbyBuilding worldMode onFallbackStateChange={setIsExteriorFallback} />
        {!isExteriorFallback && <EditableTavernPropsLayer readOnly />}

        {/* Warm Interior Hall Glow (visible through windows & opened double doors!) */}
        <pointLight
          position={[0.0, 3.0, -2.5]}
          color="#ffb357"
          intensity={isNight ? 24 : 10}
          distance={18}
          decay={1.7}
        />
        <pointLight
          position={[0.0, 3.2, 6.2]}
          color="#ffc882"
          intensity={isNight ? 22 : 9}
          distance={18}
          decay={1.7}
        />
        {/* Warm Porch Entrance Lantern Light */}
        <pointLight
          position={[0, 3.3, 12.2]}
          color="#ffad4d"
          intensity={isNight ? 34 : 13}
          distance={26}
          decay={1.6}
        />
        {/* Chimney Hearth Smoke */}
        <Sparkles
          position={[-7.32, 10.7, 2.05]}
          scale={[1.8, 4.5, 1.8]}
          count={24}
          speed={0.45}
          size={3.4}
          color="#e2e8f0"
          opacity={0.42}
        />
      </group>

      {/* Stylized Meshy CC0 Village Shops Surrounding the Crossroads */}
      <AssetModelLoader
        url="./models/external/bldg_old_forge.glb"
        position={groundProps.forge}
        rotation={[0, 0.72, 0]}
        targetHeightMeters={7.4}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/external/prop_blacksmith_anvil.glb"
        position={groundProps.anvil}
        rotation={[0, 0.5, 0]}
        targetHeightMeters={0.95}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/external/prop_iron_cauldron.glb"
        position={groundProps.forgeCauldron}
        rotation={[0, 0.3, 0]}
        targetHeightMeters={0.72}
        castShadow
        receiveShadow
      />

      <AssetModelLoader
        url="./models/external/bldg_merchant_cottage.glb"
        position={groundProps.merchantCottage}
        rotation={[0, -0.78, 0]}
        targetHeightMeters={7.8}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/external/prop_herbal_market_stand.glb"
        position={groundProps.market}
        rotation={[0, -0.62, 0]}
        targetHeightMeters={2.45}
        castShadow
        receiveShadow
      />

      <AssetModelLoader
        url="./models/external/bldg_hearthstone_inn.glb"
        position={groundProps.villageInn}
        rotation={[0, -2.15, 0]}
        targetHeightMeters={9.4}
        castShadow
        receiveShadow
      />

      {/* Authentic Meshy Courtyard Props */}
      <AssetModelLoader
        url="./models/external/prop_wooden_supply_cart.glb"
        position={groundProps.cart}
        rotation={[0, -0.62, 0]}
        targetHeightMeters={2.05}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/wooden_barrel.glb"
        position={groundProps.barrel1}
        rotation={[0, 0.3, 0]}
        targetHeightMeters={0.96}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/wooden_barrel.glb"
        position={groundProps.barrel2}
        rotation={[0, -0.4, 0]}
        targetHeightMeters={0.96}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/wooden_barrel.glb"
        position={groundProps.barrel3}
        rotation={[0, 0.7, 0]}
        targetHeightMeters={0.96}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/wooden_crate.glb"
        position={groundProps.crate1}
        rotation={[0, 0.25, 0]}
        targetHeightMeters={0.85}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/wooden_crate.glb"
        position={groundProps.crate2}
        rotation={[0, -0.35, 0]}
        targetHeightMeters={0.85}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/wooden_chest.glb"
        position={groundProps.chest}
        rotation={[0, 0.85, 0]}
        targetHeightMeters={0.72}
        castShadow
        receiveShadow
      />

      {/* Road Waystone Arcane Crystal Cluster */}
      <group position={groundProps.waystone}>
        <AssetModelLoader
          url="./models/external/prop_arcane_crystals.glb"
          targetHeightMeters={1.65}
          castShadow
          receiveShadow
        />
        <Sparkles
          position={[0, 1.4, 0]}
          scale={[1.4, 1.8, 1.4]}
          count={16}
          speed={0.45}
          size={2.6}
          color="#7dd3fc"
          opacity={0.82}
        />
      </group>

      {/* Village Stables & Caravan (Meshy CC0 Horses + Own Spectral Carriage) */}
      <AssetModelLoader
        url="./models/external/horse_ironclad_steed_rigged.glb"
        position={groundProps.horse1}
        rotation={[0, 0.85, 0]}
        targetHeightMeters={2.1}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/external/horse_appaloosa_rigged.glb"
        position={groundProps.horse2}
        rotation={[0, 0.42, 0]}
        targetHeightMeters={2.05}
        castShadow
        receiveShadow
      />
      <AssetModelLoader
        url="./models/external/carriage_spectral_pumpkin_rigged.glb"
        position={groundProps.carriage}
        rotation={[0, -2.35, 0]}
        targetHeightMeters={3.1}
        castShadow
        receiveShadow
      />
    </group>
  );
}

/**
 * 3D Rigged Building-Front NPCs & Active Quest Waypoint Pillars:
 * Renders Starter Village + streamed POI + DM-placed NPCs with clickable golden quest markers.
 */
function WorldNpcAndQuestLayer({
  npcs,
  progress,
  onSelectNpc,
}: {
  npcs: readonly WorldNpcSpec[];
  progress: PlayerQuestProgressState;
  onSelectNpc: (npc: WorldNpcSpec) => void;
}) {
  const beaconGroupRef = useRef<THREE.Group | null>(null);

  useFrame((state) => {
    if (!beaconGroupRef.current) return;
    const t = state.clock.getElapsedTime();
    beaconGroupRef.current.children.forEach((child, idx) => {
      child.rotation.y = t * 1.4 + idx * 0.7;
    });
  });

  const activeQuestNpcs = useMemo(
    () => npcs.filter((n) => progress.activeQuestNpcIds.includes(n.id)),
    [npcs, progress.activeQuestNpcIds]
  );

  return (
    <group name="WorldSeedNpcs">
      {npcs.map((npc) => {
        const isDone = progress.completedQuestNpcIds.includes(npc.id);
        const isReady = progress.readyToTurnInNpcIds.includes(npc.id);
        const isActive = progress.activeQuestNpcIds.includes(npc.id);
        const beaconColor = isDone
          ? '#64748b'
          : isReady
            ? '#34d399'
            : isActive
              ? '#38bdf8'
              : '#fbbf24';

        return (
          <group
            key={npc.id}
            position={[npc.x, npc.y, npc.z]}
            rotation={[0, npc.rotY, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectNpc(npc);
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <AssetModelLoader
              url={npc.avatarUrl}
              targetHeightMeters={npc.heightMeters}
              playAnimation="Idle"
              castShadow
              receiveShadow
            />
            {/* Subtle glowing ground halo + overhead quest crystal */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
              <ringGeometry args={[0.72, 0.92, 24]} />
              <meshBasicMaterial color={beaconColor} transparent opacity={isDone ? 0.25 : 0.72} side={THREE.DoubleSide} />
            </mesh>
            {!isDone && (
              <mesh position={[0, npc.heightMeters + 0.65, 0]}>
                <octahedronGeometry args={[0.24, 0]} />
                <meshStandardMaterial
                  color={beaconColor}
                  emissive={beaconColor}
                  emissiveIntensity={1.4}
                  roughness={0.25}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Golden vertical target beacons for currently active quests */}
      <group ref={beaconGroupRef}>
        {activeQuestNpcs.map((npc) => (
          <group key={`target-${npc.id}`} position={[npc.quest.targetX, npc.quest.targetY, npc.quest.targetZ]}>
            <mesh position={[0, 12, 0]}>
              <cylinderGeometry args={[0.18, 0.55, 24, 12, 1, true]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={0.24} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
              <ringGeometry args={[2.2, 2.75, 28]} />
              <meshBasicMaterial color="#fde047" transparent opacity={0.78} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Core R3F World Scene:
 * - PolyHaven 1K CC0 PBR Infinite Terrain
 * - Animated Fresnel & Shoreline-Foam Water
 * - Atmospheric Sky Dome
 * - Minecraft-style InfiniteChunkManager streaming around camera target
 * - Smooth WASD + Shift + Orbit exploration AND Horse Riding locomotion
 */
function InfiniteWorldScene({
  seed,
  archetype,
  lighting,
  stylePreset,
  renderRadius,
  teleportNonce,
  focusTarget,
  isRidingHorse,
  npcs,
  progress,
  onSelectNpc,
  brush,
  dmProps,
  onPlaceProp,
  onSamplerReady,
  onTelemetry,
}: {
  seed: string;
  archetype: ForgeArchetypeId;
  lighting: ForgeLightingId;
  stylePreset: HybridWorldStylePreset;
  renderRadius: number;
  teleportNonce: number;
  focusTarget: { x: number; z: number; nonce: number } | null;
  isRidingHorse: boolean;
  npcs: readonly WorldNpcSpec[];
  progress: PlayerQuestProgressState;
  onSelectNpc: (npc: WorldNpcSpec) => void;
  brush: DmBrushId | null;
  dmProps: readonly DmPlacedProp[];
  onPlaceProp: (hit: THREE.Vector3) => void;
  onSamplerReady: (sampler: InfiniteWorldSampler) => void;
  onTelemetry: (t: LiveTelemetry) => void;
}) {
  const { gl, scene, camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const horseRigRef = useRef<THREE.Group | null>(null);
  const horsePosRef = useRef(new THREE.Vector3(-11.2, 8.5, 5.2));
  const horseYawRef = useRef(0.45);
  const lastHoofAtRef = useRef(0);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const skyMeshRef = useRef<THREE.Mesh | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const lastTelemetryAtRef = useRef(0);
  const stylePresetRef = useRef<HybridWorldStylePreset>(stylePreset);
  stylePresetRef.current = stylePreset;
  const dmRoot = useMemo(() => {
    const g = new THREE.Group();
    g.name = 'DmSandboxPlacedProps';
    return g;
  }, []);
  const dmObjectsRef = useRef(new Map<string, THREE.Object3D | null>());

  const theme = FORGE_LIGHTING_THEMES[lighting];
  const sampler = useMemo(() => new InfiniteWorldSampler(seed, archetype), [seed, archetype]);

  useEffect(() => {
    onSamplerReady(sampler);
  }, [sampler, onSamplerReady]);

  const pbrBundle = useMemo(
    () => createPolyHavenTerrainMaterial(gl, sampler.spec.seaLevel),
    [gl, sampler.spec.seaLevel]
  );

  const waterMat = useMemo(() => createWorldWaterMaterial(theme), [theme]);
  const skyMat = useMemo(() => createWorldSkyMaterial(theme), [theme]);

  const chunkManager = useMemo(() => {
    const mgr = new InfiniteChunkManager(sampler, pbrBundle.material, waterMat, stylePresetRef.current);
    mgr.prewarmAround(0, 0, Math.min(renderRadius, 2));
    return mgr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampler, pbrBundle.material, waterMat]);

  // Hot-swap Hibrid / Stilize PBR / Low-Poly across active chunks without rebuilding terrain
  useEffect(() => {
    chunkManager.setStylePreset(stylePreset);
  }, [chunkManager, stylePreset]);

  // Mount persistent DM Sandbox prop container
  useEffect(() => {
    scene.add(dmRoot);
    return () => {
      scene.remove(dmRoot);
    };
  }, [scene, dmRoot]);

  // Sync DM placed props into the live 3D world
  useEffect(() => {
    const known = dmObjectsRef.current;
    const wanted = new Set(dmProps.map((p) => p.id));
    for (const [id, obj] of known) {
      if (wanted.has(id)) continue;
      if (obj) dmRoot.remove(obj);
      known.delete(id);
    }
    for (const prop of dmProps) {
      if (known.has(prop.id)) continue;
      known.set(prop.id, null);
      buildDmPropObject(prop)
        .then((obj) => {
          if (!known.has(prop.id)) return;
          known.set(prop.id, obj);
          dmRoot.add(obj);
        })
        .catch(() => {
          known.delete(prop.id);
        });
    }
  }, [dmProps, dmRoot]);

  // Shift + Left-Click places selected DM Sandbox prop directly on terrain heightfield
  useEffect(() => {
    if (!brush) return;
    const el = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const onDown = (e: PointerEvent) => {
      if (!e.shiftKey || e.button !== 0) return;
      const r = el.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycastHeightfield(sampler, raycaster.ray.origin, raycaster.ray.direction);
      if (hit) onPlaceProp(hit);
    };
    el.addEventListener('pointerdown', onDown);
    return () => el.removeEventListener('pointerdown', onDown);
  }, [brush, gl, camera, sampler, onPlaceProp]);

  // Clean GPU disposal on unmount / world rebuild
  useEffect(() => {
    return () => {
      chunkManager.dispose();
    };
  }, [chunkManager]);

  useEffect(() => {
    return () => {
      pbrBundle.dispose();
    };
  }, [pbrBundle]);

  useEffect(() => {
    return () => {
      waterMat.dispose();
    };
  }, [waterMat]);

  useEffect(() => {
    return () => {
      skyMat.dispose();
    };
  }, [skyMat]);

  // Sync exponential fog & renderer tone exposure to active atmosphere theme
  useEffect(() => {
    scene.fog = new THREE.FogExp2(new THREE.Color(theme.fogColor), theme.fogDensity);
    scene.background = new THREE.Color(theme.fogColor);
    gl.toneMappingExposure = theme.exposure;
  }, [scene, gl, theme]);

  // Reset camera to scenic village-framing Spawn Tavern overview when seed/archetype changes or Teleport is pressed
  useEffect(() => {
    const sy = sampler.spawnHeight;
    camera.position.set(24, sy + 13.5, 42);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, sy + 5.2, 2);
      controlsRef.current.update();
    } else {
      camera.lookAt(0, sy + 5.2, 2);
    }
    horsePosRef.current.set(-11.2, sampler.sampleHeight(-11.2, 5.2), 5.2);
    const stats = chunkManager.prewarmAround(0, 0, Math.min(renderRadius, 2));
    onTelemetry({
      x: 0,
      y: sy,
      z: 0,
      stats,
      discovered: Array.from(chunkManager.discoveredChunks.values()),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampler, teleportNonce]);

  // Smooth jump camera/horse to a selected NPC or Quest Target waypoint
  useEffect(() => {
    if (!focusTarget) return;
    const ty = sampler.sampleHeight(focusTarget.x, focusTarget.z);
    if (isRidingHorse) {
      horsePosRef.current.set(focusTarget.x, ty, focusTarget.z);
    }
    camera.position.set(focusTarget.x + 12, ty + 9.5, focusTarget.z + 15);
    if (controlsRef.current) {
      controlsRef.current.target.set(focusTarget.x, ty + 2.2, focusTarget.z);
      controlsRef.current.update();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTarget]);

  // Snap horse right to explorer focus when mounting!
  useEffect(() => {
    if (!isRidingHorse || !controlsRef.current) return;
    const hx = controlsRef.current.target.x;
    const hz = controlsRef.current.target.z;
    const hy = sampler.sampleHeight(hx, hz);
    horsePosRef.current.set(hx, hy, hz);
    camera.position.set(
      hx - Math.sin(horseYawRef.current) * 11,
      hy + 6.5,
      hz - Math.cos(horseYawRef.current) * 11
    );
    controlsRef.current.target.set(hx, hy + 2.1, hz);
    controlsRef.current.update();
  }, [isRidingHorse, sampler, camera]);

  // Keyboard listener for WASD + Arrow + Shift sprint exploration
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      keysRef.current.add(e.key.toLowerCase());
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => keysRef.current.clear();

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const rightVec = useMemo(() => new THREE.Vector3(), []);
  const moveVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const sunDirVec = useMemo(() => new THREE.Vector3(...theme.sunDir).normalize(), [theme.sunDir]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    waterMat.uniforms.uTime.value = t;
    skyMat.uniforms.uTime.value = t;

    const controls = controlsRef.current;
    const keys = keysRef.current;

    // 1. WASD / Arrow smooth exploration OR Ground-Following Horse Riding!
    if (isRidingHorse && controls) {
      let fwd = 0;
      let str = 0;
      if (keys.has('w') || keys.has('arrowup')) fwd += 1;
      if (keys.has('s') || keys.has('arrowdown')) fwd -= 1;
      if (keys.has('d') || keys.has('arrowright')) str += 1;
      if (keys.has('a') || keys.has('arrowleft')) str -= 1;

      let moving = false;
      if (fwd !== 0 || str !== 0) {
        moving = true;
        camera.getWorldDirection(forwardVec);
        forwardVec.y = 0;
        if (forwardVec.lengthSq() > 0.0001) forwardVec.normalize();
        rightVec.crossVectors(forwardVec, upVec).normalize();

        moveVec.set(0, 0, 0);
        if (fwd !== 0) moveVec.addScaledVector(forwardVec, fwd);
        if (str !== 0) moveVec.addScaledVector(rightVec, str);
        if (moveVec.lengthSq() > 0.0001) {
          moveVec.normalize();
          const gallop = keys.has('shift') ? 1.85 : 1.0;
          const rideSpeed = 34 * gallop * delta;
          const nextX = horsePosRef.current.x + moveVec.x * rideSpeed;
          const nextZ = horsePosRef.current.z + moveVec.z * rideSpeed;
          const nextY = sampler.sampleHeight(nextX, nextZ);

          // Prevent galloping deep underwater
          if (nextY >= sampler.spec.seaLevel - 0.15) {
            const dx = nextX - horsePosRef.current.x;
            const dz = nextZ - horsePosRef.current.z;
            horsePosRef.current.set(nextX, nextY, nextZ);
            camera.position.x += dx;
            camera.position.z += dz;
            const targetYaw = Math.atan2(moveVec.x, moveVec.z);
            let diff = targetYaw - horseYawRef.current;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            horseYawRef.current += diff * Math.min(1, delta * 9);
          }

          if (performance.now() - lastHoofAtRef.current > (keys.has('shift') ? 260 : 410)) {
            lastHoofAtRef.current = performance.now();
            playSfx('click');
          }
        }
      }

      const hy = sampler.sampleHeight(horsePosRef.current.x, horsePosRef.current.z);
      horsePosRef.current.y = hy;
      if (horseRigRef.current) {
        const gallopBob = moving ? Math.abs(Math.sin(t * (keys.has('shift') ? 14 : 9.5))) * 0.24 : 0;
        horseRigRef.current.position.set(horsePosRef.current.x, hy + gallopBob, horsePosRef.current.z);
        horseRigRef.current.rotation.y = horseYawRef.current;
        horseRigRef.current.rotation.x = moving ? Math.sin(t * 10) * 0.06 : 0;
      }

      controls.target.x = THREE.MathUtils.lerp(controls.target.x, horsePosRef.current.x, 0.22);
      controls.target.y = THREE.MathUtils.lerp(controls.target.y, hy + 2.1, 0.22);
      controls.target.z = THREE.MathUtils.lerp(controls.target.z, horsePosRef.current.z, 0.22);
    } else if (controls && keys.size > 0) {
      let fwd = 0;
      let str = 0;
      let vert = 0;
      if (keys.has('w') || keys.has('arrowup')) fwd += 1;
      if (keys.has('s') || keys.has('arrowdown')) fwd -= 1;
      if (keys.has('d') || keys.has('arrowright')) str += 1;
      if (keys.has('a') || keys.has('arrowleft')) str -= 1;
      if (keys.has('e')) vert += 1;
      if (keys.has('q')) vert -= 1;

      if (fwd !== 0 || str !== 0 || vert !== 0) {
        camera.getWorldDirection(forwardVec);
        forwardVec.y = 0;
        if (forwardVec.lengthSq() > 0.0001) forwardVec.normalize();
        rightVec.crossVectors(forwardVec, upVec).normalize();

        const sprint = keys.has('shift') ? 2.8 : 1.0;
        const speed = 56 * sprint * delta;

        moveVec.set(0, 0, 0);
        if (fwd !== 0) moveVec.addScaledVector(forwardVec, fwd * speed);
        if (str !== 0) moveVec.addScaledVector(rightVec, str * speed);
        if (vert !== 0) moveVec.y += vert * speed * 0.65;

        camera.position.add(moveVec);
        controls.target.add(moveVec);
      }
    }

    // Keep camera safely above ground surface everywhere in the infinite world
    const groundUnderCam = sampler.sampleHeight(camera.position.x, camera.position.z);
    const minCamY = Math.max(sampler.spec.seaLevel + 2.5, groundUnderCam + 3.2);
    if (camera.position.y < minCamY) {
      camera.position.y = minCamY;
    }

    if (controls) {
      const groundUnderTarget = sampler.sampleHeight(controls.target.x, controls.target.z);
      const minTargetY = Math.max(sampler.spec.seaLevel - 1.0, groundUnderTarget + 0.5);
      if (controls.target.y < minTargetY) {
        controls.target.y = THREE.MathUtils.lerp(controls.target.y, minTargetY + 1.5, 0.2);
      }
      controls.update();
    }

    // Focus point for chunk streaming & dynamic sun shadows
    const fx = isRidingHorse ? horsePosRef.current.x : controls ? controls.target.x : camera.position.x;
    const fz = isRidingHorse ? horsePosRef.current.z : controls ? controls.target.z : camera.position.z;

    // 2. Keep sky dome centered on camera for infinite horizon
    if (skyMeshRef.current) {
      skyMeshRef.current.position.copy(camera.position);
    }

    // 3. Move directional sun light & shadow frustum with explorer
    if (sunLightRef.current) {
      sunLightRef.current.position.set(
        fx + sunDirVec.x * 240,
        sampler.sampleHeight(fx, fz) + sunDirVec.y * 240 + 40,
        fz + sunDirVec.z * 240
      );
      sunLightRef.current.target.position.set(fx, sampler.sampleHeight(fx, fz), fz);
      sunLightRef.current.target.updateMatrixWorld();
    }

    // 4. Stream Minecraft-style chunks around explorer (max 2 chunks per frame for 60 FPS!)
    const prevDiscovered = chunkManager.discoveredChunks.size;
    const stats = chunkManager.update(fx, fz, renderRadius, 2);

    const nowMs = performance.now();
    if (
      chunkManager.discoveredChunks.size !== prevDiscovered ||
      nowMs - lastTelemetryAtRef.current > 180
    ) {
      lastTelemetryAtRef.current = nowMs;
      onTelemetry({
        x: fx,
        y: sampler.sampleHeight(fx, fz),
        z: fz,
        stats,
        discovered: Array.from(chunkManager.discoveredChunks.values()),
      });
    }
  });

  return (
    <>
      <hemisphereLight args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]} />
      <directionalLight
        ref={sunLightRef}
        color={theme.sunColor}
        intensity={theme.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={720}
        shadow-camera-left={-180}
        shadow-camera-right={180}
        shadow-camera-top={180}
        shadow-camera-bottom={-180}
        shadow-bias={-0.0004}
        shadow-normalBias={0.65}
      />

      {/* Infinite Atmospheric Sky Dome */}
      <mesh ref={skyMeshRef} frustumCulled={false} renderOrder={-10} material={skyMat}>
        <sphereGeometry args={[2400, 32, 16]} />
      </mesh>

      {/* Streamed Infinite Terrain & Water Chunks */}
      <primitive object={chunkManager.rootGroup} />

      {/* Chunk (0, 0) Full 33.84 MB Interactive Master Tavern & Meshy Village Square */}
      <SpawnChunkTavernHub sampler={sampler} isNight={lighting === 'moonlit-night'} />

      {/* Deterministic Seed Building-Front NPCs & Active Quest Waypoint Pillars */}
      <WorldNpcAndQuestLayer npcs={npcs} progress={progress} onSelectNpc={onSelectNpc} />

      {/* Rideable Meshy Ironclad Horse + Knight Rider when Mounted */}
      {isRidingHorse && (
        <group ref={horseRigRef} name="MountedHorseRig">
          <AssetModelLoader
            url="./models/external/horse_ironclad_steed_rigged.glb"
            targetHeightMeters={2.35}
            castShadow
            receiveShadow
          />
          <group position={[0, 1.32, 0.06]}>
            <AssetModelLoader
              url="./models/kits/kaykit-adventurers/Knight.glb"
              targetHeightMeters={1.65}
              playAnimation="Idle"
              castShadow
            />
          </group>
        </group>
      )}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.65}
        zoomSpeed={0.95}
        panSpeed={0.85}
        minDistance={8}
        maxDistance={320}
        maxPolarAngle={Math.PI * 0.485}
      />
    </>
  );
}

/**
 * Live Expanding Chunk Minimap Radar:
 * Draws every chunk discovered so far around the player's current chunk (cx, cz),
 * marking Spawn Tavern (0,0) in gold and roads/water clearly.
 */
function LiveChunkMinimap({
  telemetry,
  canvasRef,
}: {
  telemetry: LiveTelemetry;
  canvasRef: React.MutableRefObject<HTMLCanvasElement | null>;
}) {

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    ctx.fillStyle = '#110d0a';
    ctx.fillRect(0, 0, size, size);

    const cellPx = 12;
    const half = size * 0.5;
    const pcx = telemetry.stats.currentCx;
    const pcz = telemetry.stats.currentCz;

    // Subtle map grid
    ctx.strokeStyle = 'rgba(243, 186, 99, 0.08)';
    ctx.lineWidth = 1;
    for (let g = 0; g <= size; g += cellPx) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }

    // Paint all discovered chunks relative to explorer
    for (const c of telemetry.discovered) {
      const px = half + (c.cx - pcx) * cellPx - cellPx * 0.5;
      const py = half + (c.cz - pcz) * cellPx - cellPx * 0.5;
      if (px < -cellPx || px > size + cellPx || py < -cellPx || py > size + cellPx) continue;

      ctx.fillStyle = c.colorHex;
      ctx.fillRect(px + 0.5, py + 0.5, cellPx - 1, cellPx - 1);

      if (c.hasRoad) {
        ctx.fillStyle = 'rgba(214, 182, 126, 0.72)';
        ctx.fillRect(px + cellPx * 0.35, py + cellPx * 0.35, cellPx * 0.3, cellPx * 0.3);
      }

      if (c.cx === 0 && c.cz === 0) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(px + 1, py + 1, cellPx - 2, cellPx - 2);
      }
    }

    // Explorer position beacon at center
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(half, half, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }, [telemetry]);

  return (
    <canvas
      ref={canvasRef}
      width={156}
      height={156}
      className="wf-minimap-canvas"
      aria-label="Live Chunk Minimap"
    />
  );
}

export function WorldForgeView() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const selectMode = useLandingStore((s) => s.selectMode);

  const table3 = useTableSettingsStore((s) => s.table3);
  const updateTable3 = useTableSettingsStore((s) => s.updateTable3);

  const isAz = language === 'az';
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const [seedInput, setSeedInput] = useState(table3.worldSeed);
  const [activeSeed, setActiveSeed] = useState(table3.worldSeed);
  const [archetype, setArchetype] = useState<ForgeArchetypeId>(table3.archetype);
  const [lighting, setLighting] = useState<ForgeLightingId>(table3.lightingPreset);
  const [stylePreset, setStylePreset] = useState<HybridWorldStylePreset>('hybrid-blend');
  const [brush, setBrush] = useState<DmBrushId | null>('house');
  const [dmProps, setDmProps] = useState<DmPlacedProp[]>([]);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [renderRadius, setRenderRadius] = useState<number>(isSoftwareGl ? 3 : 4);
  const [showControls, setShowControls] = useState(false);
  const [showDmEconomy, setShowDmEconomy] = useState(false);
  const [hideHud, setHideHud] = useState(false);
  const [teleportNonce, setTeleportNonce] = useState(0);
  const [focusTarget, setFocusTarget] = useState<{ x: number; z: number; nonce: number } | null>(null);
  const [isRidingHorse, setIsRidingHorse] = useState(false);
  const [autoSpawnNpcOnDmBuild, setAutoSpawnNpcOnDmBuild] = useState(true);
  const [dmEconomy, setDmEconomy] = useState<DmEconomyState>(DEFAULT_DM_ECONOMY);
  const [questProgress, setQuestProgress] = useState<PlayerQuestProgressState>(INITIAL_PLAYER_PROGRESS);
  const [dmNpcs, setDmNpcs] = useState<WorldNpcSpec[]>([]);
  const [selectedNpcId, setSelectedNpcId] = useState<string | null>(null);
  const [samplerNonce, setSamplerNonce] = useState(0);
  const { muted, toggleMute } = useSoundSettings();

  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const samplerRef = useRef<InfiniteWorldSampler | null>(null);
  const dmSerialRef = useRef(0);

  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    x: 0,
    y: 8.5,
    z: 0,
    stats: { currentCx: 0, currentCz: 0, activeCount: 0, discoveredCount: 0, queuedCount: 0 },
    discovered: [],
  });

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  const handleSamplerReady = useCallback((s: InfiniteWorldSampler) => {
    samplerRef.current = s;
    setSamplerNonce((n) => n + 1);
  }, []);

  // Deterministic Starter Village NPCs + Streamed POI Building-Front NPCs
  const seedNpcs = useMemo(() => {
    const s = samplerRef.current;
    const heightFn = (x: number, z: number) => (s ? s.sampleHeight(x, z) : 8.5);
    const list: WorldNpcSpec[] = generateStarterVillageNpcs(activeSeed, heightFn);

    if (s && telemetry.discovered.length > 0) {
      let poiNpcBudget = 8;
      for (const chunk of telemetry.discovered) {
        if (poiNpcBudget <= 0) break;
        if (chunk.cx === 0 && chunk.cz === 0) continue;
        const plan = planChunkDecorations(s, chunk.cx, chunk.cz, stylePreset);
        if (!plan.poi) continue;
        const buildingRoles = new Set<NpcBuildingRole>(['inn', 'forge', 'market', 'tower', 'keep', 'home']);
        const buildingAnchors = plan.poi.props
          .filter((p) => buildingRoles.has(p.role as NpcBuildingRole))
          .map((p, idx) => ({
            id: `${plan.poi!.kind.toLowerCase()}-${idx}`,
            role: p.role as NpcBuildingRole,
            x: p.x,
            z: p.z,
            rotY: p.rotY,
          }));
        if (buildingAnchors.length > 0) {
          const spawned = generatePoiBuildingNpcs(
            activeSeed,
            chunk.cx,
            chunk.cz,
            plan.poi.name,
            buildingAnchors,
            heightFn,
            Math.min(2, poiNpcBudget)
          );
          list.push(...spawned);
          poiNpcBudget -= spawned.length;
        }
      }
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSeed, stylePreset, samplerNonce, telemetry.discovered.length]);

  const allNpcs = useMemo(() => [...seedNpcs, ...dmNpcs], [seedNpcs, dmNpcs]);

  const selectedNpc = useMemo(
    () => (selectedNpcId ? allNpcs.find((n) => n.id === selectedNpcId) ?? null : null),
    [allNpcs, selectedNpcId]
  );

  // Nearest NPC within 16m for quick [F] interaction prompt
  const nearestNpc = useMemo(() => {
    let best: { npc: WorldNpcSpec; dist: number } | null = null;
    for (const npc of allNpcs) {
      const d = Math.hypot(telemetry.x - npc.x, telemetry.z - npc.z);
      if (d <= 16 && (!best || d < best.dist)) {
        best = { npc, dist: d };
      }
    }
    return best;
  }, [allNpcs, telemetry.x, telemetry.z]);

  // First active quest for compact HUD compass tracker
  const trackedActiveNpc = useMemo(() => {
    const id = questProgress.activeQuestNpcIds[0];
    return id ? allNpcs.find((n) => n.id === id) ?? null : null;
  }, [allNpcs, questProgress.activeQuestNpcIds]);

  // Check if player arrived at any active quest's target landmark (throttled via telemetry updates)
  useEffect(() => {
    if (questProgress.activeQuestNpcIds.length === 0) return;
    for (const npcId of questProgress.activeQuestNpcIds) {
      if (questProgress.readyToTurnInNpcIds.includes(npcId)) continue;
      const npc = allNpcs.find((n) => n.id === npcId);
      if (!npc) continue;
      if (
        isPointNearTarget(
          telemetry.x,
          telemetry.z,
          npc.quest.targetX,
          npc.quest.targetZ,
          npc.quest.arrivalRadius
        )
      ) {
        setQuestProgress((prev) => markQuestObjectiveReached(prev, npcId));
        playSfx('click');
        flashNotice(
          isAz
            ? `✨ Hədəfə çatdın! ${npc.name} yanına qayıt və ödülü al!`
            : `✨ Target reached! Return to ${npc.name} to claim your reward!`
        );
      }
    }
  }, [telemetry.x, telemetry.z, allNpcs, questProgress.activeQuestNpcIds, questProgress.readyToTurnInNpcIds, isAz, flashNotice]);

  // Global keyboard shortcuts: [H] Mount/Dismount Horse, [F] Talk to nearby NPC
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.toLowerCase();
      if (key === 'h') {
        setIsRidingHorse((prev) => {
          const next = !prev;
          playSfx('click');
          flashNotice(
            next
              ? isAz
                ? '🐎 Ata mindin! WASD ilə çap · Shift sürətli çap · H düş'
                : '🐎 Mounted horse! WASD ride · Shift gallop · H dismount'
              : isAz
                ? 'Atdan düşdün'
                : 'Dismounted horse'
          );
          return next;
        });
      } else if (key === 'f' && nearestNpc) {
        playSfx('click');
        setSelectedNpcId(nearestNpc.npc.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nearestNpc, isAz, flashNotice]);

  const handlePlaceProp = useCallback(
    (hit: THREE.Vector3) => {
      if (!brush) return;
      const seaLevel = samplerRef.current?.spec.seaLevel ?? 0;
      if (hit.y < seaLevel + 0.6) {
        flashNotice(isAz ? 'Suyun altında yerləşdirmək olmaz' : 'Cannot place underwater');
        return;
      }
      dmSerialRef.current += 1;
      const rotY = Math.random() * Math.PI * 2;
      const prop = createDmPlacedProp(brush, stylePreset, hit, dmSerialRef.current, rotY);
      setDmProps((prev) => [...prev, prop]);
      playSfx('click');

      if (autoSpawnNpcOnDmBuild && (brush === 'house' || brush === 'forge' || brush === 'campfire')) {
        const role: NpcBuildingRole =
          brush === 'house' ? 'home' : brush === 'forge' ? 'forge' : 'camp';
        const s = samplerRef.current;
        const dmNpc = createDmBuildingNpc(
          activeSeed,
          prop.id,
          role,
          hit.x,
          hit.z,
          rotY,
          (x, z) => (s ? s.sampleHeight(x, z) : hit.y)
        );
        setDmNpcs((prev) => [...prev, dmNpc]);
        flashNotice(
          isAz
            ? `🧑‍🌾 ${dmNpc.name} binanın önündə avtomatik yaradıldı!`
            : `🧑‍🌾 ${dmNpc.name} auto-spawned in front of your building!`
        );
      }
    },
    [brush, stylePreset, flashNotice, isAz, autoSpawnNpcOnDmBuild, activeSeed]
  );

  const handleAcceptQuest = useCallback(
    (npcId: string) => {
      setQuestProgress((prev) => acceptNpcQuest(prev, npcId));
      flashNotice(isAz ? '📜 Görəv qəbul edildi! Qızıl sütuna doğru get!' : '📜 Quest accepted! Follow the golden beacon!');
    },
    [isAz, flashNotice]
  );

  const handleCompleteQuest = useCallback(
    (npc: WorldNpcSpec) => {
      setQuestProgress((prev) => {
        const { nextState, awardedGold, awardedItem } = completeNpcQuest(prev, npc, dmEconomy);
        if (awardedGold > 0) {
          flashNotice(
            isAz
              ? `🪙 +${awardedGold} Qızıl & ${awardedItem?.emoji ?? ''} ${awardedItem?.nameAz ?? ''} qazandın!`
              : `🪙 Earned +${awardedGold} Gold & ${awardedItem?.emoji ?? ''} ${awardedItem?.nameEn ?? ''}!`
          );
        }
        return nextState;
      });
    },
    [dmEconomy, isAz, flashNotice]
  );

  const handleExportZip = useCallback(async () => {
    setExporting(true);
    playSfx('click');
    try {
      const theme = FORGE_LIGHTING_THEMES[lighting];
      const res = await exportWorldToZip({
        seed: activeSeed,
        archetype,
        stylePreset,
        lighting: { preset: lighting, fogDensity: theme.fogDensity, sunIntensity: theme.sunIntensity },
        discoveredChunks: telemetry.discovered.map((c) => ({ cx: c.cx, cz: c.cz })),
        dmProps,
        minimap: minimapCanvasRef.current,
        sampler: samplerRef.current ?? undefined,
        dmEconomy: {
          goldMultiplier: dmEconomy.goldMultiplier,
          globalBonusGold: dmEconomy.globalBonusGold,
          overrideCount: Object.keys(dmEconomy.overrides).length,
          overrides: dmEconomy.overrides,
        },
        npcCount: allNpcs.length,
      });
      flashNotice(isAz ? `${res.filename} yükləndi!` : `Downloaded ${res.filename}`);
    } catch {
      flashNotice(isAz ? 'ZIP ixracı alınmadı' : 'ZIP export failed');
    } finally {
      setExporting(false);
    }
  }, [activeSeed, archetype, stylePreset, lighting, telemetry.discovered, dmProps, dmEconomy, allNpcs.length, flashNotice, isAz]);

  const handleApplySeed = useCallback(() => {
    const cleaned = seedInput.trim().toUpperCase() || 'MIST-VALE-42';
    setSeedInput(cleaned);
    setActiveSeed(cleaned);
    updateTable3({ worldSeed: cleaned });
  }, [seedInput, updateTable3]);

  const handleRandomSeed = useCallback(() => {
    const next = generateRandomWorldSeed();
    setSeedInput(next);
    setActiveSeed(next);
    updateTable3({ worldSeed: next });
  }, [updateTable3]);

  const handleSelectArchetype = (next: ForgeArchetypeId) => {
    setArchetype(next);
    if (next !== 'fortress-plateau') {
      updateTable3({ archetype: next as WorldArchetypeId });
    }
  };

  const handleSelectLighting = (next: ForgeLightingId) => {
    setLighting(next);
    if (next !== 'moonlit-night') {
      updateTable3({ lightingPreset: next });
    }
  };

  const handleBackToLobby = () => {
    selectMode(null);
    setActiveView('landing');
  };

  const handleToggleHorse = () => {
    playSfx('click');
    setIsRidingHorse((prev) => {
      const next = !prev;
      flashNotice(
        next
          ? isAz
            ? '🐎 Ata mindin! WASD ilə sür · Shift sürətli çap'
            : '🐎 Mounted steed! WASD ride · Shift gallop'
          : isAz
            ? 'Atdan düşdün'
            : 'Dismounted steed'
      );
      return next;
    });
  };

  return (
    <div className="wf-shell" data-testid="world-forge-view">
      {/* Full-Viewport 3D Infinite World Canvas */}
      <div className="wf-canvas-host">
        <Canvas
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 1.5]}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
          }}
          camera={{ position: [24, 22, 42], fov: 48, near: 0.4, far: 3600 }}
        >
          <InfiniteWorldScene
            seed={activeSeed}
            archetype={archetype}
            lighting={lighting}
            stylePreset={stylePreset}
            renderRadius={renderRadius}
            teleportNonce={teleportNonce}
            focusTarget={focusTarget}
            isRidingHorse={isRidingHorse}
            npcs={allNpcs}
            progress={questProgress}
            onSelectNpc={(npc) => {
              playSfx('click');
              setSelectedNpcId(npc.id);
            }}
            brush={brush}
            dmProps={dmProps}
            onPlaceProp={handlePlaceProp}
            onSamplerReady={handleSamplerReady}
            onTelemetry={setTelemetry}
          />
        </Canvas>
      </div>

      {/* Top Compact Bar */}
      <header className="wf-topbar">
        <div className="wf-topbar-left">
          <button type="button" className="showcase-back-btn" onClick={handleBackToLobby}>
            <ArrowLeft size={15} />
            <span>{isAz ? 'Taverna' : 'Tavern'}</span>
          </button>

          <div className="showcase-brand-badge">
            <Flame size={15} className="showcase-brand-icon" />
            <div>
              <strong>{isAz ? '3D Açıq Dünya · World Forge' : '3D Open World · World Forge'}</strong>
              <span className="showcase-ratio-sub">
                Seed: {activeSeed} · {allNpcs.length} NPC
              </span>
            </div>
          </div>

          {/* Player Gold & Inventory Compact Pill */}
          <div className="wf-gold-hud-pill" data-testid="wf-player-gold-pill">
            <Coins size={14} className="wf-gold-icon" />
            <strong>{questProgress.gold}</strong>
            <span>{isAz ? 'Qızıl' : 'Gold'}</span>
            {questProgress.inventory.length > 0 && (
              <span className="wf-inv-count">🎒 {questProgress.inventory.length}</span>
            )}
          </div>
        </div>

        <div className="wf-topbar-right">
          <button
            type="button"
            className={`wf-pill-btn ${isRidingHorse ? 'is-active' : ''}`}
            onClick={handleToggleHorse}
            data-testid="wf-horse-ride-btn"
            title={isAz ? 'Ata min / atdan düş (H)' : 'Mount / dismount horse (H)'}
          >
            <span>🐎</span>
            <span>
              {isRidingHorse
                ? isAz
                  ? 'Atdan Düş [H]'
                  : 'Dismount [H]'
                : isAz
                  ? 'Ata Min [H]'
                  : 'Ride Horse [H]'}
            </span>
          </button>

          <button
            type="button"
            className={`wf-pill-btn ${showDmEconomy ? 'is-active' : ''}`}
            onClick={() => setShowDmEconomy((v) => !v)}
            data-testid="wf-dm-economy-btn"
          >
            <Crown size={14} />
            <span>{isAz ? 'DM Qızıl & NPC' : 'DM Gold & NPC'}</span>
          </button>

          <button
            type="button"
            className="wf-pill-btn"
            onClick={() => setTeleportNonce((n) => n + 1)}
            title={isAz ? 'Başlanğıc Tavernasına qayıt (0, 0)' : 'Teleport to Spawn Tavern (0, 0)'}
          >
            <Home size={14} />
            <span>{isAz ? 'Kənd (0,0)' : 'Village'}</span>
          </button>

          <button
            type="button"
            className={`wf-pill-btn ${showControls ? 'is-active' : ''}`}
            onClick={() => setShowControls((v) => !v)}
          >
            <Sliders size={14} />
            <span>{isAz ? 'Dünya' : 'World'}</span>
          </button>

          <button
            type="button"
            className="wf-pill-btn"
            onClick={() => void handleExportZip()}
            disabled={exporting}
            title={isAz ? 'Dünyanı ZIP (JSON + Minimap + README) kimi yüklə' : 'Export World as ZIP'}
          >
            <Download size={14} />
            <span>{exporting ? '…' : 'ZIP'}</span>
          </button>

          <button
            type="button"
            className="wf-icon-btn"
            onClick={() => setActiveView('world-atlas')}
            title={isAz ? '2D Atlas' : '2D Atlas'}
          >
            <MapIcon size={14} />
          </button>

          <button
            type="button"
            className="wf-icon-btn"
            onClick={toggleMute}
            title={muted ? (isAz ? 'Səsi aç' : 'Unmute audio') : isAz ? 'Səsi bağla' : 'Mute audio'}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>

          <button
            type="button"
            className="wf-icon-btn"
            onClick={() => setHideHud((v) => !v)}
            title={isAz ? 'HUD-u Gizlət / Göstər' : 'Toggle Clean 3D View'}
          >
            {hideHud ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>

          <button
            type="button"
            className="showcase-lang-toggle"
            onClick={() => setLanguage(isAz ? 'en' : 'az')}
          >
            {isAz ? 'AZ' : 'EN'}
          </button>
        </div>
      </header>

      {/* Active Quest Compact Tracker Pill (Top-Left when a quest is accepted) */}
      {!hideHud && trackedActiveNpc && (
        <div className="wf-active-quest-tracker" data-testid="wf-active-quest-tracker">
          {(() => {
            const eff = computeEffectiveQuest(trackedActiveNpc.quest, dmEconomy);
            const dist = Math.round(
              Math.hypot(telemetry.x - trackedActiveNpc.quest.targetX, telemetry.z - trackedActiveNpc.quest.targetZ)
            );
            const isReady = questProgress.readyToTurnInNpcIds.includes(trackedActiveNpc.id);
            return (
              <>
                <div className="wf-tracker-head">
                  <ScrollText size={13} />
                  <strong>{isAz ? eff.titleAz : eff.titleEn}</strong>
                </div>
                <div className="wf-tracker-sub">
                  <span>
                    {isReady
                      ? isAz
                        ? `✓ ${trackedActiveNpc.name} yanına qayıt!`
                        : `✓ Return to ${trackedActiveNpc.name}!`
                      : `${isAz ? trackedActiveNpc.quest.targetLabelAz : trackedActiveNpc.quest.targetLabelEn} · ${dist}m`}
                  </span>
                  <span className="wf-tracker-gold">🪙 {eff.goldReward}</span>
                </div>
                <div className="wf-tracker-btns">
                  <button
                    type="button"
                    className="wf-mini-btn"
                    onClick={() =>
                      setFocusTarget({
                        x: isReady ? trackedActiveNpc.x : trackedActiveNpc.quest.targetX,
                        z: isReady ? trackedActiveNpc.z : trackedActiveNpc.quest.targetZ,
                        nonce: Date.now(),
                      })
                    }
                  >
                    <Navigation size={11} />
                    <span>{isAz ? 'Yönəl' : 'Go'}</span>
                  </button>
                  <button
                    type="button"
                    className="wf-mini-btn is-gold"
                    onClick={() => setSelectedNpcId(trackedActiveNpc.id)}
                  >
                    {isReady ? (isAz ? 'Ödülü Al' : 'Claim') : isAz ? 'Detal' : 'Open'}
                  </button>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Nearby NPC Floating Prompt [F] */}
      {!hideHud && nearestNpc && !selectedNpc && (
        <button
          type="button"
          className="wf-near-npc-prompt"
          onClick={() => {
            playSfx('click');
            setSelectedNpcId(nearestNpc.npc.id);
          }}
          data-testid="wf-near-npc-prompt"
        >
          <span className="wf-key-cap">F</span>
          <span>
            {isAz
              ? `${nearestNpc.npc.name} (${nearestNpc.npc.roleAz}) ilə danış`
              : `Talk to ${nearestNpc.npc.name} (${nearestNpc.npc.roleEn})`}
          </span>
        </button>
      )}

      {/* NPC Quest & DM Override Dialog */}
      {!hideHud && selectedNpc && (
        <NpcQuestDialogModal
          npc={selectedNpc}
          isAz={isAz}
          progress={questProgress}
          economy={dmEconomy}
          playerX={telemetry.x}
          playerZ={telemetry.z}
          onClose={() => setSelectedNpcId(null)}
          onAccept={handleAcceptQuest}
          onComplete={handleCompleteQuest}
          onTravelToTarget={(x, z) => setFocusTarget({ x, z, nonce: Date.now() })}
          onUpdateOverride={(npcId, patch) =>
            setDmEconomy((prev) => ({
              ...prev,
              overrides: {
                ...prev.overrides,
                [npcId]: { ...prev.overrides[npcId], ...patch },
              },
            }))
          }
        />
      )}

      {/* Right-Side Live DM Economy, Gold Multiplier & Seed NPC Directory */}
      {!hideHud && showDmEconomy && (
        <DmEconomyPanel
          isAz={isAz}
          economy={dmEconomy}
          progress={questProgress}
          npcs={allNpcs}
          autoSpawnNpcOnDmBuild={autoSpawnNpcOnDmBuild}
          onToggleAutoSpawnNpc={() => setAutoSpawnNpcOnDmBuild((v) => !v)}
          onChangeEconomy={(patch) => setDmEconomy((prev) => ({ ...prev, ...patch }))}
          onAdjustGold={(delta) => {
            setQuestProgress((prev) => applyDmGoldAdjustment(prev, delta));
            flashNotice(
              delta >= 0
                ? isAz
                  ? `👑 DM +${delta} Qızıl verdi!`
                  : `👑 DM granted +${delta} Gold!`
                : isAz
                  ? `👑 DM ${delta} Qızıl çıxdı`
                  : `👑 DM deducted ${delta} Gold`
            );
          }}
          onFocusNpc={(npc) => {
            setFocusTarget({ x: npc.x, z: npc.z, nonce: Date.now() });
            playSfx('click');
          }}
          onOpenNpcDialog={(npc) => {
            setSelectedNpcId(npc.id);
            playSfx('click');
          }}
          onClose={() => setShowDmEconomy(false)}
        />
      )}

      {/* Left World Generator & Chunk Control Panel */}
      {!hideHud && showControls && (
        <aside className="wf-control-panel" data-testid="world-forge-controls">
          <div className="wf-section">
            <span className="wf-label">
              <SparklesIcon size={12} /> {isAz ? 'Deterministik Seed' : 'Deterministic Seed'}
            </span>
            <div className="wf-seed-row">
              <input
                type="text"
                className="settings-text-input"
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplySeed();
                }}
                maxLength={28}
              />
              <button
                type="button"
                className="settings-step-btn"
                onClick={handleApplySeed}
                title={isAz ? 'Seed tətbiq et' : 'Apply Seed'}
              >
                ✓
              </button>
              <button
                type="button"
                className="settings-step-btn"
                onClick={handleRandomSeed}
                title={isAz ? 'Təsadüfi Seed' : 'Random Seed'}
              >
                <RefreshCw size={13} />
              </button>
            </div>
          </div>

          <div className="wf-section">
            <span className="wf-label">
              <Compass size={12} /> {isAz ? 'Relyef Arxetipi' : 'Terrain Archetype'}
            </span>
            <div className="wf-chip-grid">
              {ARCHETYPE_LIST.map((id) => {
                const spec = FORGE_ARCHETYPES[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`settings-chip ${archetype === id ? 'is-active' : ''}`}
                    onClick={() => handleSelectArchetype(id)}
                  >
                    {isAz ? spec.labelAz : spec.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="wf-section">
            <span className="wf-label">
              <Sun size={12} /> {isAz ? 'Atmosfer & İşıq' : 'Atmosphere & Light'}
            </span>
            <div className="wf-chip-grid">
              {LIGHTING_LIST.map((id) => {
                const th = FORGE_LIGHTING_THEMES[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`settings-chip ${lighting === id ? 'is-active' : ''}`}
                    onClick={() => handleSelectLighting(id)}
                  >
                    {isAz ? th.labelAz : th.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="wf-section">
            <span className="wf-label">
              <Palette size={12} /> {isAz ? 'Dünya Üslubu (Hibrid Keçid)' : 'Hybrid World Style'}
            </span>
            <div className="wf-chip-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {HYBRID_STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`settings-chip ${stylePreset === opt.id ? 'is-active' : ''}`}
                  onClick={() => {
                    playSfx('click');
                    setStylePreset(opt.id);
                  }}
                >
                  {isAz ? opt.labelAz : opt.labelEn}
                </button>
              ))}
            </div>
          </div>

          <div className="wf-section">
            <span className="wf-label">
              <Hammer size={12} />{' '}
              {isAz ? `DM Fırça (Shift + Klik · ${dmProps.length})` : `DM Brush (Shift + Click · ${dmProps.length})`}
            </span>
            <div className="wf-chip-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {DM_BRUSHES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`settings-chip ${brush === b.id ? 'is-active' : ''}`}
                  onClick={() => setBrush(brush === b.id ? null : b.id)}
                  title={isAz ? b.labelAz : b.labelEn}
                >
                  {b.emoji} {isAz ? b.labelAz : b.labelEn}
                </button>
              ))}
            </div>
            {dmProps.length > 0 && (
              <button
                type="button"
                className="settings-chip"
                style={{ marginTop: 6, width: '100%' }}
                onClick={() => setDmProps([])}
              >
                <Trash2 size={12} style={{ display: 'inline', marginRight: 5 }} />
                {isAz ? 'DM obyektlərini təmizlə' : 'Clear DM props'}
              </button>
            )}
          </div>

          <div className="wf-section">
            <span className="wf-label">
              <Layers size={12} />{' '}
              {isAz
                ? `Çank Görünüş Məsafəsi: ${renderRadius} (~${renderRadius * 2 * CHUNK_SIZE}m)`
                : `Chunk Render Distance: ${renderRadius} (~${renderRadius * 2 * CHUNK_SIZE}m)`}
            </span>
            <input
              type="range"
              min={2}
              max={6}
              step={1}
              value={renderRadius}
              onChange={(e) => setRenderRadius(Number(e.target.value))}
              className="wf-range"
            />
          </div>

          <div className="wf-controls-hint">
            <strong>{isAz ? 'Hərəkət (Minecraft tərzi):' : 'Exploration Controls:'}</strong>
            <span>
              {isAz
                ? 'WASD / Oxlar hərəkət · Shift sürətli uçuş · Q/E hündürlük · Siçan fırlatma & zoom · Taverna qapılarına kliklə açıb içinə bax!'
                : 'WASD / Arrows move · Shift fast fly · Q/E altitude · Drag orbit & scroll zoom · Click Tavern doors to swing open & inspect inside!'}
            </span>
          </div>
        </aside>
      )}

      {/* Bottom-Right Live Expanding Chunk Minimap & Coordinates */}
      {!hideHud && (
        <div className="wf-minimap-card" data-testid="world-forge-minimap">
          <div className="wf-minimap-head">
            <span>
              {isAz ? 'Çank' : 'Chunk'} ({telemetry.stats.currentCx}, {telemetry.stats.currentCz})
            </span>
            <span className="wf-chunk-badge">
              {isAz ? 'Açılan:' : 'Discovered:'} {telemetry.stats.discoveredCount}
            </span>
          </div>
          <LiveChunkMinimap telemetry={telemetry} canvasRef={minimapCanvasRef} />
          <div className="wf-minimap-foot">
            <span>
              X:{Math.round(telemetry.x)}m · Z:{Math.round(telemetry.z)}m · Y:{Math.round(telemetry.y)}m
            </span>
            <span>
              {isAz ? 'Aktiv:' : 'Loaded:'} {telemetry.stats.activeCount}
            </span>
          </div>
        </div>
      )}

      {notice && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 60,
            padding: '8px 16px',
            borderRadius: 10,
            background: 'rgba(18, 13, 10, 0.94)',
            border: '1px solid rgba(245, 196, 81, 0.55)',
            color: '#fde68a',
            fontSize: 13,
            fontWeight: 700,
            pointerEvents: 'none',
          }}
        >
          {notice}
        </div>
      )}
    </div>
  );
}
