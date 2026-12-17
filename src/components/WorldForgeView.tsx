import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  ArrowLeft,
  Compass,
  Download,
  Eye,
  EyeOff,
  Flame,
  Hammer,
  Home,
  Layers,
  Map as MapIcon,
  Palette,
  RefreshCw,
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
  const groundProps = useMemo(() => {
    const at = (x: number, z: number, yOff = 0): [number, number, number] => [
      x,
      sampler.sampleHeight(x, z) + yOff,
      z,
    ];
    return {
      // Raise Oak_Floor (+0.16m) cleanly over the flat spawn meadow while stone subfloor (-0.22m) embeds snugly into earth
      tavern: at(0, 0, 0.16),
      // Village Buildings flanking the crossroads outside the Tavern
      forge: at(-27.5, 16.5, -0.15),
      merchantCottage: at(26.5, 14.5, -0.15),
      villageInn: at(27.5, -18.5, -0.15),
      // Shop & Courtyard Meshy Props
      anvil: at(-21.2, 14.2, -0.02),
      forgeCauldron: at(-22.8, 12.6, -0.02),
      cart: at(11.8, 14.2, -0.04),
      market: at(19.6, 15.4, -0.04),
      barrel1: at(5.4, 11.8, -0.02),
      barrel2: at(6.4, 11.4, -0.02),
      barrel3: at(-5.8, 11.8, -0.02),
      crate1: at(9.8, 15.2, -0.02),
      crate2: at(-8.8, 12.6, -0.02),
      chest: at(-9.4, 9.4, -0.02),
      waystone: at(15.6, 4.8, -0.04),
      // Village Stables & Caravan (New Meshy Horses + Own Spectral Carriage!)
      horse1: at(-11.2, 5.2, -0.02),
      horse2: at(-13.4, 3.8, -0.02),
      carriage: at(14.8, 18.8, -0.04),
    };
  }, [sampler]);

  return (
    <group name="SpawnChunk00_Full33MBTavernAndVillage">
      {/* FULL 33.84 MB Original Master Tavern with 7 Interactive Hinged Doors & Real Furnished Interior */}
      <group position={groundProps.tavern}>
        <TimberLobbyBuilding worldMode />
        <EditableTavernPropsLayer readOnly />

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
 * Core R3F World Scene:
 * - PolyHaven 1K CC0 PBR Infinite Terrain
 * - Animated Fresnel & Shoreline-Foam Water
 * - Atmospheric Sky Dome
 * - Minecraft-style InfiniteChunkManager streaming around camera target
 * - Smooth WASD + Shift + Orbit exploration
 */
function InfiniteWorldScene({
  seed,
  archetype,
  lighting,
  stylePreset,
  renderRadius,
  teleportNonce,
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
  brush: DmBrushId | null;
  dmProps: readonly DmPlacedProp[];
  onPlaceProp: (hit: THREE.Vector3) => void;
  onSamplerReady: (sampler: InfiniteWorldSampler) => void;
  onTelemetry: (t: LiveTelemetry) => void;
}) {
  const { gl, scene, camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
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

  // Keyboard listener for WASD + Arrow + Shift sprint exploration
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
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

    // 1. WASD / Arrow smooth free exploration
    if (controls && keys.size > 0) {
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
    const fx = controls ? controls.target.x : camera.position.x;
    const fz = controls ? controls.target.z : camera.position.z;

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
  const [showControls, setShowControls] = useState(true);
  const [hideHud, setHideHud] = useState(false);
  const [teleportNonce, setTeleportNonce] = useState(0);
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
    window.setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 2600);
  }, []);

  const handleSamplerReady = useCallback((s: InfiniteWorldSampler) => {
    samplerRef.current = s;
  }, []);

  const handlePlaceProp = useCallback(
    (hit: THREE.Vector3) => {
      if (!brush) return;
      const seaLevel = samplerRef.current?.spec.seaLevel ?? 0;
      if (hit.y < seaLevel + 0.6) {
        flashNotice(isAz ? 'Suyun altında yerləşdirmək olmaz' : 'Cannot place underwater');
        return;
      }
      dmSerialRef.current += 1;
      const prop = createDmPlacedProp(brush, stylePreset, hit, dmSerialRef.current, Math.random() * Math.PI * 2);
      setDmProps((prev) => [...prev, prop]);
      playSfx('click');
    },
    [brush, stylePreset, flashNotice, isAz]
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
      });
      flashNotice(isAz ? `${res.filename} yükləndi!` : `Downloaded ${res.filename}`);
    } catch {
      flashNotice(isAz ? 'ZIP ixracı alınmadı' : 'ZIP export failed');
    } finally {
      setExporting(false);
    }
  }, [activeSeed, archetype, stylePreset, lighting, telemetry.discovered, dmProps, flashNotice, isAz]);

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
            <span>{isAz ? 'Tavernaya Qayıt' : 'Back to Tavern'}</span>
          </button>

          <div className="showcase-brand-badge">
            <Flame size={15} className="showcase-brand-icon" />
            <div>
              <strong>{isAz ? '3D Canlı Dünya · World Forge' : '3D Living World · World Forge'}</strong>
              <span className="showcase-ratio-sub">
                Seed: {activeSeed} · {isAz ? 'Sonsuz Çank Axını + PolyHaven PBR' : 'Infinite Chunks + PolyHaven PBR'}
              </span>
            </div>
          </div>
        </div>

        <div className="wf-topbar-right">
          <button
            type="button"
            className="wf-pill-btn"
            onClick={() => setTeleportNonce((n) => n + 1)}
            title={isAz ? 'Başlanğıc Tavernasına qayıt (0, 0)' : 'Teleport to Spawn Tavern (0, 0)'}
          >
            <Home size={14} />
            <span>{isAz ? 'Taverna (0,0)' : 'Spawn (0,0)'}</span>
          </button>

          <button
            type="button"
            className="wf-pill-btn"
            onClick={() => setActiveView('world-atlas')}
          >
            <MapIcon size={14} />
            <span>{isAz ? '2D Atlas' : '2D Atlas'}</span>
          </button>

          <button
            type="button"
            className={`wf-pill-btn ${showControls ? 'is-active' : ''}`}
            onClick={() => setShowControls((v) => !v)}
          >
            <Sliders size={14} />
            <span>{isAz ? 'Dünya Ayarları' : 'World Controls'}</span>
          </button>

          <button
            type="button"
            className="wf-pill-btn"
            onClick={() => void handleExportZip()}
            disabled={exporting}
            title={isAz ? 'Dünyanı ZIP (JSON + Minimap + README) kimi yüklə' : 'Export World as ZIP'}
          >
            <Download size={14} />
            <span>{exporting ? (isAz ? 'Hazırlanır…' : 'Exporting…') : isAz ? 'ZIP İxrac Et' : 'Export ZIP'}</span>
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
