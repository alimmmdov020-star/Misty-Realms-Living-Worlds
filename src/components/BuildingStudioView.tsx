import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Box,
  Bug,
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FolderPlus,
  Globe,
  Hammer,
  Hand,
  Home,
  Layers,
  Magnet,
  Paintbrush,
  Palette,
  Redo2,
  RotateCw,
  Sparkles,
  SquareDashedBottom,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  applyThemePresetToBlocks,
  AssetLicenseSource,
  buildAdventurersEmporiumPrefab,
  buildBlacksmithForgePrefab,
  buildGrandLobbyTavernPrefab,
  buildRunesmithAtelierPrefab,
  buildSeamless3DHousePrefab,
  buildStoneKeepPrefab,
  buildTavernCottagePrefab,
  cycleInsertState,
  cycleWallDamageState,
  FaceTargetSlot,
  getFloorBaseY,
  getModularBlockDef,
  makeDefaultFaceTexturesForBlock,
  MODULAR_BLOCK_CATALOG,
  MODULAR_GRID_SIZE,
  ModularBlockInstance,
  ModularBlockType,
  paintBlockFace,
  parseBuildingBlueprintJson,
  PlacedGlbPropBlueprint,
} from '../engine/modularBuilding';
import {
  BUILDING_THEME_PRESETS,
  getAllModularTextures,
  registerCustomModularTexture,
} from '../scene/modularTextures';
import { resolveModularBlockThumbnail } from '../data/assetThumbnails';
import {
  buildSmartRoomRect,
  BuildBrushMode,
  generateAutoRoof,
  reconcileAutoCorners,
  removeOverlappingBlocks,
  SmartPlacementTarget,
  smartPlaceBlock,
  smartRemoveBlock,
} from '../engine/smartBuilder';
import { ModularBuildingRenderer } from '../scene/ModularBuildingRenderer';
import { SmartBuildFloorPlane } from '../scene/SmartBuildFloorPlane';
import { AssetModelLoader } from '../scene/AssetModelLoader';
import { exportBuildingGroupToGlb } from '../scene/glbBuildingExporter';
import { detectSoftwareWebGL } from '../scene/glPerf';
import { useLandingStore } from '../store/useLandingStore';

type StudioTool = 'build' | 'glb' | 'paint' | 'interact' | 'erase';
type SourceFilter = 'all' | 'own_private' | 'blender_custom' | 'external';
type SpiderAnimClip = 'Walk' | 'Idle' | 'Attack_Lunge';

interface ReadyGlbCatalogItem {
  id: string;
  url: string;
  targetHeightMeters: number;
  source: AssetLicenseSource;
  animations?: readonly string[];
  label: { en: string; az: string };
}

type PlacedGlbProp = PlacedGlbPropBlueprint;

const READY_GLB_PROPS: readonly ReadyGlbCatalogItem[] = [
  { id: 'tavern_table_round', url: './models/tavern_table_round.glb', targetHeightMeters: 0.82, source: 'own_private', label: { en: 'Round Table', az: 'Dairəvi Stol' } },
  { id: 'tavern_table_long', url: './models/tavern_table_long.glb', targetHeightMeters: 0.84, source: 'own_private', label: { en: 'Long Table', az: 'Uzun Stol' } },
  { id: 'tavern_bar_counter', url: './models/tavern_bar_counter.glb', targetHeightMeters: 1.15, source: 'own_private', label: { en: 'L-Bar Counter', az: 'L-Bar' } },
  { id: 'tavern_chair', url: './models/tavern_chair.glb', targetHeightMeters: 0.96, source: 'own_private', label: { en: 'Chair', az: 'Stul' } },
  { id: 'tavern_dm_throne', url: './models/tavern_dm_throne.glb', targetHeightMeters: 1.75, source: 'own_private', label: { en: 'DM Throne', az: 'DM Taxtı' } },
  { id: 'tavern_fireplace', url: './models/tavern_fireplace.glb', targetHeightMeters: 3.05, source: 'own_private', label: { en: 'Fireplace', az: 'Kamin' } },
  { id: 'tavern_bed', url: './models/tavern_bed.glb', targetHeightMeters: 1.05, source: 'own_private', label: { en: 'Tavern Bed', az: 'Çarpayı' } },
  { id: 'wooden_barrel', url: './models/wooden_barrel.glb', targetHeightMeters: 0.95, source: 'own_private', label: { en: 'Barrel', az: 'Çəllək' } },
  { id: 'wooden_crate', url: './models/wooden_crate.glb', targetHeightMeters: 0.85, source: 'own_private', label: { en: 'Crate', az: 'Yeşik' } },
  { id: 'wooden_chest', url: './models/wooden_chest.glb', targetHeightMeters: 0.68, source: 'own_private', label: { en: 'Treasure Chest', az: 'Sandıq' } },
  { id: 'wooden_crate_broken', url: './models/wooden_crate_broken.glb', targetHeightMeters: 0.85, source: 'own_private', label: { en: 'Broken Crate', az: 'Qırıq Yeşik' } },
  { id: 'wooden_chest_broken', url: './models/wooden_chest_broken.glb', targetHeightMeters: 0.68, source: 'own_private', label: { en: 'Broken Chest', az: 'Qırıq Sandıq' } },
  { id: 'ale_tankard', url: './models/ale_tankard.glb', targetHeightMeters: 0.24, source: 'own_private', label: { en: 'Ale Tankard', az: 'Pivə Parçı' } },
  {
    id: 'boss_cave_spider_rigged',
    url: './models/boss_cave_spider_rigged.glb',
    targetHeightMeters: 1.15,
    source: 'blender_custom',
    animations: ['Walk', 'Idle', 'Attack_Lunge'],
    label: { en: '8-Leg Spider Boss (Rig)', az: '8-Ayaq Hörümçək Boss' },
  },
  // --- Meshy Community CC0 Assets (0 Coins · Optimized & Auto-Rigged in Blender 5.0) ---
  {
    id: 'boss_shadow_spider_rigged',
    url: './models/external/boss_shadow_spider_rigged.glb',
    targetHeightMeters: 1.25,
    source: 'external_cc0',
    animations: ['Walk', 'Idle', 'Attack_Lunge'],
    label: { en: 'Shadow Spider Boss (Rig)', az: 'Kölgə Hörümçək (Rig)' },
  },
  {
    id: 'enemy_chained_skeleton_rigged',
    url: './models/external/enemy_chained_skeleton_rigged.glb',
    targetHeightMeters: 1.82,
    source: 'external_cc0',
    animations: ['Idle', 'Walk', 'Attack_Slash'],
    label: { en: 'Chained Skeleton (Rig)', az: 'Zəncirli İskelet (Rig)' },
  },
  {
    id: 'enemy_goblin_guardian_rigged',
    url: './models/external/enemy_goblin_guardian_rigged.glb',
    targetHeightMeters: 1.38,
    source: 'external_cc0',
    animations: ['Idle', 'Walk', 'Attack_Slash'],
    label: { en: 'Goblin Guardian (Rig)', az: 'Qoblin Keşikçi (Rig)' },
  },
  {
    id: 'boss_orc_warlord_rigged',
    url: './models/external/boss_orc_warlord_rigged.glb',
    targetHeightMeters: 2.18,
    source: 'external_cc0',
    animations: ['Idle', 'Walk', 'Attack_Slash'],
    label: { en: 'Orc Warlord Boss (Rig)', az: 'Ork Sərkərdə (Rig)' },
  },
  {
    id: 'prop_weapon_rack_rustic',
    url: './models/external/prop_weapon_rack_rustic.glb',
    targetHeightMeters: 1.55,
    source: 'external_cc0',
    label: { en: 'Rustic Weapon Rack', az: 'Silah Stendi' },
  },
  {
    id: 'prop_knight_armor_stand',
    url: './models/external/prop_knight_armor_stand.glb',
    targetHeightMeters: 1.92,
    source: 'external_cc0',
    label: { en: 'Knight Armor Stand', az: 'Cəngavər Zirehi' },
  },
  {
    id: 'prop_treasure_chest_gold',
    url: './models/external/prop_treasure_chest_gold.glb',
    targetHeightMeters: 0.78,
    source: 'external_cc0',
    label: { en: 'Golden Loot Chest', az: 'Qızıl Sandıq' },
  },
  {
    id: 'prop_herbal_market_stand',
    url: './models/external/prop_herbal_market_stand.glb',
    targetHeightMeters: 2.35,
    source: 'external_cc0',
    label: { en: 'Herbal Market Stand', az: 'Otçu Bazar Stendi' },
  },
  {
    id: 'prop_spellbook_leather_tome',
    url: './models/external/prop_spellbook_leather_tome.glb',
    targetHeightMeters: 0.22,
    source: 'external_cc0',
    label: { en: 'DM Leather Spellbook', az: 'DM Sehr Kitabı' },
  },
  {
    id: 'prop_wooden_supply_cart',
    url: './models/external/prop_wooden_supply_cart.glb',
    targetHeightMeters: 1.45,
    source: 'external_cc0',
    label: { en: 'Village Supply Cart', az: 'Kənd Arabası' },
  },
  {
    id: 'fig_knight_miniature',
    url: './models/external/fig_knight_miniature.glb',
    targetHeightMeters: 0.28,
    source: 'external_cc0',
    label: { en: 'Knight Miniature', az: 'Cəngavər Fiquru' },
  },
  {
    id: 'fig_wizard_miniature',
    url: './models/external/fig_wizard_miniature.glb',
    targetHeightMeters: 0.28,
    source: 'external_cc0',
    label: { en: 'Wizard Miniature', az: 'Sehrbaz Fiquru' },
  },
  {
    id: 'fig_dragon_miniature',
    url: './models/external/fig_dragon_miniature.glb',
    targetHeightMeters: 0.36,
    source: 'external_cc0',
    label: { en: 'Bronze Dragon Miniature', az: 'Əjdaha Fiquru' },
  },
  {
    id: 'prop_arcane_crystals',
    url: './models/external/prop_arcane_crystals.glb',
    targetHeightMeters: 0.24,
    source: 'external_cc0',
    label: { en: 'Arcane Crystals', az: 'Sehrli Kristallar' },
  },
  {
    id: 'prop_purple_potion_flask',
    url: './models/external/prop_purple_potion_flask.glb',
    targetHeightMeters: 0.20,
    source: 'external_cc0',
    label: { en: 'Purple Potion Flask', az: 'Bənövşəyi İksir' },
  },
  {
    id: 'prop_jeweled_chalice',
    url: './models/external/prop_jeweled_chalice.glb',
    targetHeightMeters: 0.22,
    source: 'external_cc0',
    label: { en: 'Jeweled Chalice', az: 'Zümrüd Qədəh' },
  },
  {
    id: 'prop_tabletop_hourglass',
    url: './models/external/prop_tabletop_hourglass.glb',
    targetHeightMeters: 0.25,
    source: 'external_cc0',
    label: { en: 'Turn Hourglass', az: 'Qum Saatı' },
  },
  {
    id: 'prop_ancient_scroll',
    url: './models/external/prop_ancient_scroll.glb',
    targetHeightMeters: 0.14,
    source: 'external_cc0',
    label: { en: 'Ancient Quest Scroll', az: 'Qədim Parşömen' },
  },
];

const SOURCE_BADGE_META: Record<AssetLicenseSource, { labelAz: string; labelEn: string; color: string }> = {
  own_private: { labelAz: 'Özəl', labelEn: 'Own', color: '#f59e0b' },
  blender_custom: { labelAz: 'Blender', labelEn: 'Blender', color: '#38bdf8' },
  external_cc0: { labelAz: 'Xarici CC0', labelEn: 'Ext CC0', color: '#34d399' },
  external_meshy_ccby: { labelAz: 'Topluluq CC-BY', labelEn: 'Comm CC-BY', color: '#c084fc' },
};

interface StudioCameraPreset {
  id: string;
  label: { en: string; az: string };
  position: [number, number, number];
  target: [number, number, number];
  cutaway?: { hideRoof: boolean; hideUpperFloor: boolean; hideFrontWall: boolean };
}

const STUDIO_CAMERA_PRESETS: readonly StudioCameraPreset[] = [
  {
    id: 'interior-entrance',
    label: { en: 'Interior View', az: 'İçəri Giriş' },
    position: [-1.4, 3.8, 12.4],
    target: [-1.1, 2.2, -2.6],
    cutaway: { hideRoof: false, hideUpperFloor: false, hideFrontWall: true },
  },
  {
    id: 'stairs-balcony',
    label: { en: 'Wall Stairs & 2F', az: 'Divar Pilləkəni' },
    position: [-4.4, 4.6, 7.6],
    target: [5.4, 2.5, -1.6],
    cutaway: { hideRoof: false, hideUpperFloor: false, hideFrontWall: true },
  },
  {
    id: 'exterior-grand',
    label: { en: 'Exterior Hero', az: 'Çöl Görünüş' },
    position: [13.5, 9.2, 16.5],
    target: [0.0, 3.4, 0.5],
    cutaway: { hideRoof: false, hideUpperFloor: false, hideFrontWall: false },
  },
  {
    id: 'top-down',
    label: { en: 'Floorplan Cut', az: 'Üstdən Plan' },
    position: [0.0, 17.5, 9.5],
    target: [0.0, 0.5, -0.5],
    cutaway: { hideRoof: true, hideUpperFloor: false, hideFrontWall: true },
  },
];

function StudioCameraRig({
  preset,
  nonce,
  disableRotate = false,
}: {
  preset: StudioCameraPreset;
  nonce: number;
  disableRotate?: boolean;
}) {
  const { camera, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    camera.position.set(...preset.position);
    if (controlsRef.current) {
      controlsRef.current.target.set(...preset.target);
      controlsRef.current.update();
    } else {
      camera.lookAt(...preset.target);
    }
    invalidate();
  }, [preset, nonce, camera, invalidate]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableRotate={!disableRotate}
      enableDamping
      dampingFactor={0.08}
      minDistance={2.2}
      maxDistance={42}
      maxPolarAngle={Math.PI * 0.495}
      target={preset.target}
    />
  );
}

function TavernAmbianceAccents({
  hasGrandTavern,
  hideRoof,
  fireplacePos,
}: {
  hasGrandTavern: boolean;
  hideRoof: boolean;
  fireplacePos: [number, number, number] | null;
}) {
  const flameRef = useRef<THREE.Mesh | null>(null);
  const lightRef = useRef<THREE.PointLight | null>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const flicker = 1 + Math.sin(t * 8.5) * 0.1 + Math.cos(t * 13.7) * 0.06;
    if (flameRef.current) {
      flameRef.current.scale.set(1, flicker, 1);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 10.5 * flicker;
    }
  });

  return (
    <group name="TavernLiveAmbiance">
      {fireplacePos && (
        <group position={[fireplacePos[0] + 0.08, fireplacePos[1] + 0.48, fireplacePos[2]]}>
          <mesh ref={flameRef}>
            <coneGeometry args={[0.16, 0.36, 7]} />
            <meshBasicMaterial color="#ff7a1f" transparent opacity={0.88} />
          </mesh>
          <mesh position={[0.03, -0.05, 0.08]}>
            <coneGeometry args={[0.11, 0.24, 6]} />
            <meshBasicMaterial color="#ffe074" />
          </mesh>
          <mesh position={[-0.02, -0.06, -0.09]}>
            <coneGeometry args={[0.1, 0.22, 6]} />
            <meshBasicMaterial color="#ff9d3b" />
          </mesh>
          <pointLight
            ref={lightRef}
            position={[0.55, 0.45, 0]}
            color="#ff8c38"
            intensity={10.5}
            distance={14}
            decay={2}
          />
        </group>
      )}

      {hasGrandTavern && !hideRoof && (
        <group position={[0.0, 5.55, -0.2]}>
          <mesh position={[0, 1.05, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 2.1, 8]} />
            <meshStandardMaterial color="#2a2a2d" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.05, 0.06, 10, 24]} />
            <meshStandardMaterial color="#3c2617" roughness={0.78} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.11, 0.025, 8, 24]} />
            <meshStandardMaterial color="#27292e" metalness={0.82} roughness={0.35} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const ang = (i / 8) * Math.PI * 2;
            return (
              <group key={i} position={[Math.cos(ang) * 1.05, 0.14, Math.sin(ang) * 1.05]}>
                <mesh>
                  <cylinderGeometry args={[0.035, 0.04, 0.22, 8]} />
                  <meshStandardMaterial color="#f5e7c9" roughness={0.6} />
                </mesh>
                <mesh position={[0, 0.16, 0]}>
                  <sphereGeometry args={[0.045, 8, 8]} />
                  <meshBasicMaterial color="#ffc45c" />
                </mesh>
              </group>
            );
          })}
          <pointLight position={[0, -0.35, 0]} color="#ffb75e" intensity={8.0} distance={18} decay={2} />
        </group>
      )}
    </group>
  );
}

function StudioEnv() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    room.dispose();
    pmrem.dispose();
    invalidate();
    return () => {
      scene.environment = null;
      envRT.dispose();
    };
  }, [gl, scene, invalidate]);
  return null;
}

function StudioInvalidator({ deps }: { deps: unknown[] }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, invalidate]);
  return null;
}



export function BuildingStudioView() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const isAz = language === 'az';
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  // Loads our complete modular Grand Lobby Tavern Hub by default (1-click Clear resets to empty grid!)
  const initialTavern = useMemo(() => buildGrandLobbyTavernPrefab('stylized_warm_tavern'), []);
  const [activePresetId, setActivePresetId] = useState<string>('grand-lobby-tavern-2f');
  const [themeId, setThemeId] = useState<string>(initialTavern.themeId);
  const [blocks, setBlocks] = useState<ModularBlockInstance[]>(() => initialTavern.blocks);
  const [placedGlbs, setPlacedGlbs] = useState<PlacedGlbProp[]>(() => initialTavern.placedGlbs ?? []);
  const [tool, setTool] = useState<StudioTool>('glb');
  const [activeBlockType, setActiveBlockType] = useState<ModularBlockType>('mod_wall_solid');
  const [brushMode, setBrushMode] = useState<BuildBrushMode>('smart-edge');
  const [smartEdgeSnap, setSmartEdgeSnap] = useState<boolean>(true);
  const [autoCorners, setAutoCorners] = useState<boolean>(true);
  const [isRoomDragging, setIsRoomDragging] = useState<boolean>(false);
  const [customGlbCatalog, setCustomGlbCatalog] = useState<ReadyGlbCatalogItem[]>([]);
  const [historyPast, setHistoryPast] = useState<
    Array<{ blocks: ModularBlockInstance[]; placedGlbs: PlacedGlbProp[] }>
  >([]);
  const [historyFuture, setHistoryFuture] = useState<
    Array<{ blocks: ModularBlockInstance[]; placedGlbs: PlacedGlbProp[] }>
  >([]);
  const [activeGlbId, setActiveGlbId] = useState<string>(READY_GLB_PROPS[0].id);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [spiderAnim, setSpiderAnim] = useState<SpiderAnimClip>('Walk');
  const [activeFloor, setActiveFloor] = useState<number>(0);
  const [rotationY, setRotationY] = useState<0 | 90 | 180 | 270>(0);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  const [activeTextureId, setActiveTextureId] = useState<string>('wood_oak_warm_planks');
  const [faceSlot, setFaceSlot] = useState<FaceTargetSlot>('outer');
  const [customTextureVersion, setCustomTextureVersion] = useState(0);
  const [customDataUrls, setCustomDataUrls] = useState<Record<string, string>>({});

  const [hideRoof, setHideRoof] = useState(false);
  const [hideUpperFloor, setHideUpperFloor] = useState(false);
  const [hideGroundFloor, setHideGroundFloor] = useState(false);
  const [hideFrontWall, setHideFrontWall] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<StudioCameraPreset>(STUDIO_CAMERA_PRESETS[0]);
  const [cameraNonce, setCameraNonce] = useState(0);

  const [notice, setNotice] = useState<string | null>(null);
  const [missingMeshy, setMissingMeshy] = useState<string[]>([]);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isExportingGlb, setIsExportingGlb] = useState(false);

  const exportRootRef = useRef<THREE.Group | null>(null);
  const customTexInputRef = useRef<HTMLInputElement | null>(null);
  const customGlbInputRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);

  const allTextures = useMemo(
    () => getAllModularTextures(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customTextureVersion]
  );

  const allGlbCatalog = useMemo(
    () => [...customGlbCatalog, ...READY_GLB_PROPS],
    [customGlbCatalog]
  );

  const pushHistorySnapshot = (
    snapBlocks: ModularBlockInstance[],
    snapGlbs: PlacedGlbProp[]
  ) => {
    setHistoryPast((prev) => [...prev.slice(-24), { blocks: snapBlocks, placedGlbs: snapGlbs }]);
    setHistoryFuture([]);
  };

  const handleUndo = () => {
    setHistoryPast((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setHistoryFuture((f) => [{ blocks, placedGlbs }, ...f.slice(0, 24)]);
      setBlocks(last.blocks);
      setPlacedGlbs(last.placedGlbs);
      setNotice(isAz ? '↩️ Son əməliyyat geri alındı' : '↩️ Undid last change');
      return prev.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setHistoryFuture((prev) => {
      if (prev.length === 0) return prev;
      const [next, ...rest] = prev;
      setHistoryPast((p) => [...p.slice(-24), { blocks, placedGlbs }]);
      setBlocks(next.blocks);
      setPlacedGlbs(next.placedGlbs);
      setNotice(isAz ? '↪️ Əməliyyat bərpa edildi' : '↪️ Redid change');
      return rest;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        setRotationY((prev) => (((prev + 90) % 360) as 0 | 90 | 180 | 270));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, placedGlbs]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const handleApplyTheme = (nextThemeId: string) => {
    pushHistorySnapshot(blocks, placedGlbs);
    setThemeId(nextThemeId);
    setBlocks((prev) => applyThemePresetToBlocks(prev, nextThemeId));
    const label = BUILDING_THEME_PRESETS.find((t) => t.id === nextThemeId)?.label[language];
    setNotice(isAz ? `Stil seçildi: ${label}` : `Theme selected: ${label}`);
  };

  const filteredGlbCatalog = useMemo(() => {
    return allGlbCatalog.filter((item) => {
      if (sourceFilter === 'all') return true;
      if (sourceFilter === 'external') {
        return item.source === 'external_cc0' || item.source === 'external_meshy_ccby';
      }
      return item.source === sourceFilter;
    });
  }, [allGlbCatalog, sourceFilter]);

  const hasAnimatedProps = useMemo(
    () => placedGlbs.some((p) => Boolean(p.playAnimation)),
    [placedGlbs]
  );

  const fireplacePropPos = useMemo<[number, number, number] | null>(() => {
    const fp = placedGlbs.find((p) => p.assetId === 'tavern_fireplace');
    return fp ? fp.position : null;
  }, [placedGlbs]);

  const handleLoadPreset = (
    presetKey: 'grand-tavern' | 'seamless-house' | 'blacksmith' | 'runesmith' | 'emporium' | 'cottage' | 'keep' | 'empty'
  ) => {
    if (presetKey === 'empty') {
      handleClearScene();
      setActivePresetId('empty');
      return;
    }
    const bp =
      presetKey === 'grand-tavern'
        ? buildGrandLobbyTavernPrefab(themeId)
        : presetKey === 'seamless-house'
        ? buildSeamless3DHousePrefab(themeId)
        : presetKey === 'blacksmith'
        ? buildBlacksmithForgePrefab(themeId)
        : presetKey === 'runesmith'
        ? buildRunesmithAtelierPrefab(themeId)
        : presetKey === 'emporium'
        ? buildAdventurersEmporiumPrefab(themeId)
        : presetKey === 'cottage'
        ? buildTavernCottagePrefab(themeId)
        : buildStoneKeepPrefab();
    setActivePresetId(bp.id);
    setThemeId(bp.themeId);
    setBlocks(bp.blocks);
    setPlacedGlbs(bp.placedGlbs ?? []);
    setSelectedBlockId(null);
    setMissingMeshy([]);
    if (presetKey === 'grand-tavern') {
      setHideRoof(false);
      setHideUpperFloor(false);
      setHideGroundFloor(false);
      setHideFrontWall(true);
      setCameraPreset(STUDIO_CAMERA_PRESETS[0]);
      setCameraNonce((n) => n + 1);
    } else {
      setHideRoof(false);
      setHideUpperFloor(false);
      setHideGroundFloor(false);
      setHideFrontWall(false);
      setCameraPreset(STUDIO_CAMERA_PRESETS[2]);
      setCameraNonce((n) => n + 1);
    }
    setNotice(isAz ? `Hazır bina yükləndi: ${bp.name.az}` : `Loaded preset: ${bp.name.en}`);
  };

  const handleExportWholeBuildingGlb = async () => {
    if (!exportRootRef.current || isExportingGlb) return;
    if (blocks.length === 0 && placedGlbs.length === 0) {
      setNotice(isAz ? 'İxrac etmək üçün səhnədə bina yoxdur.' : 'No building in scene to export.');
      return;
    }
    setIsExportingGlb(true);
    try {
      const slug = activePresetId || `misty_building_${Date.now()}`;
      const res = await exportBuildingGroupToGlb(exportRootRef.current, `misty_${slug}`);
      const sizeKb = (res.byteLength / 1024).toFixed(0);
      const cutawayWarn =
        hideRoof || hideFrontWall || hideUpperFloor
          ? isAz
            ? ' (Qeyd: Kəsim açıq idi — tam çöl bina üçün "Çöl Görünüş" seçib ixrac et!)'
            : ' (Note: Cutaway was active — switch to Exterior Hero for full shell export!)'
          : '';
      setNotice(
        isAz
          ? `✅ ${res.fileName} ixrac edildi (${sizeKb} KB · ${res.meshCount} mesh) — Seed dünyasına hazırdır!${cutawayWarn}`
          : `✅ Exported ${res.fileName} (${sizeKb} KB · ${res.meshCount} meshes) — ready for Seed World!${cutawayWarn}`
      );
    } catch (err) {
      setNotice(
        isAz ? `GLB ixrac xətası: ${String(err)}` : `GLB export failed: ${String(err)}`
      );
    } finally {
      setIsExportingGlb(false);
    }
  };

  const handleSelectCameraPreset = (preset: StudioCameraPreset) => {
    setCameraPreset(preset);
    setCameraNonce((n) => n + 1);
    if (preset.cutaway) {
      setHideRoof(preset.cutaway.hideRoof);
      setHideUpperFloor(preset.cutaway.hideUpperFloor);
      setHideFrontWall(preset.cutaway.hideFrontWall);
    }
  };

  const handleSpawnTestSpider = () => {
    const existing = placedGlbs.find((p) => p.assetId === 'boss_cave_spider_rigged');
    if (!existing) {
      setPlacedGlbs((prev) => [
        ...prev,
        {
          instanceId: `spider_test_${Date.now()}`,
          assetId: 'boss_cave_spider_rigged',
          url: './models/boss_cave_spider_rigged.glb',
          targetHeightMeters: 1.15,
          position: [2.2, 0, 2.6],
          rotationY: 0,
          source: 'blender_custom',
          playAnimation: spiderAnim,
        },
      ]);
    }
    setHideFrontWall(true);
    setCameraPreset({
      id: 'spider-test-cam',
      label: { en: 'Spider Rig Test', az: 'Hörümçək Testi' },
      position: [2.2, 2.3, 6.2],
      target: [2.2, 0.55, 2.6],
    });
    setCameraNonce((n) => n + 1);
    setNotice(
      isAz
        ? `Blender 5.0 8-Ayaqlı Hörümçək Boss aktivdir (${spiderAnim})!`
        : `Blender 5.0 8-Leg Spider Boss active (${spiderAnim})!`
    );
  };

  const resolveClipForAsset = (assetId: string, clipMode: SpiderAnimClip): string => {
    if (clipMode === 'Attack_Lunge') {
      return assetId.includes('spider') ? 'Attack_Lunge' : 'Attack_Slash';
    }
    return clipMode;
  };

  const handleSpawnCommunityShowcase = () => {
    const showcaseItems: PlacedGlbProp[] = [
      {
        instanceId: 'comm_shadow_spider',
        assetId: 'boss_shadow_spider_rigged',
        url: './models/external/boss_shadow_spider_rigged.glb',
        targetHeightMeters: 1.25,
        position: [2.2, 0, 2.5],
        rotationY: 180,
        source: 'external_cc0',
        playAnimation: resolveClipForAsset('boss_shadow_spider_rigged', spiderAnim),
      },
      {
        instanceId: 'comm_orc_warlord',
        assetId: 'boss_orc_warlord_rigged',
        url: './models/external/boss_orc_warlord_rigged.glb',
        targetHeightMeters: 2.18,
        position: [-2.1, 0, 2.4],
        rotationY: 180,
        source: 'external_cc0',
        playAnimation: resolveClipForAsset('boss_orc_warlord_rigged', spiderAnim),
      },
      {
        instanceId: 'comm_goblin_guardian',
        assetId: 'enemy_goblin_guardian_rigged',
        url: './models/external/enemy_goblin_guardian_rigged.glb',
        targetHeightMeters: 1.38,
        position: [-0.4, 0, 3.1],
        rotationY: 180,
        source: 'external_cc0',
        playAnimation: resolveClipForAsset('enemy_goblin_guardian_rigged', spiderAnim),
      },
      {
        instanceId: 'comm_chained_skeleton',
        assetId: 'enemy_chained_skeleton_rigged',
        url: './models/external/enemy_chained_skeleton_rigged.glb',
        targetHeightMeters: 1.82,
        position: [0.9, 0, 3.1],
        rotationY: 180,
        source: 'external_cc0',
        playAnimation: resolveClipForAsset('enemy_chained_skeleton_rigged', spiderAnim),
      },
      {
        instanceId: 'comm_weapon_rack',
        assetId: 'prop_weapon_rack_rustic',
        url: './models/external/prop_weapon_rack_rustic.glb',
        targetHeightMeters: 1.55,
        position: [-5.1, 0, -4.6],
        rotationY: 0,
        source: 'external_cc0',
      },
      {
        instanceId: 'comm_knight_armor',
        assetId: 'prop_knight_armor_stand',
        url: './models/external/prop_knight_armor_stand.glb',
        targetHeightMeters: 1.92,
        position: [3.2, 0, -5.0],
        rotationY: 0,
        source: 'external_cc0',
      },
      {
        instanceId: 'comm_gold_chest',
        assetId: 'prop_treasure_chest_gold',
        url: './models/external/prop_treasure_chest_gold.glb',
        targetHeightMeters: 0.78,
        position: [-5.1, 0, 3.8],
        rotationY: 90,
        source: 'external_cc0',
      },
      {
        instanceId: 'comm_spellbook',
        assetId: 'prop_spellbook_leather_tome',
        url: './models/external/prop_spellbook_leather_tome.glb',
        targetHeightMeters: 0.22,
        position: [0.2, 0.85, -1.05],
        rotationY: 0,
        source: 'external_cc0',
      },
    ];
    setPlacedGlbs((prev) => {
      const filtered = prev.filter((p) => !p.instanceId.startsWith('comm_'));
      return [...filtered, ...showcaseItems];
    });
    setHideFrontWall(true);
    setCameraPreset({
      id: 'community-rig-cam',
      label: { en: 'Community & Rig Showcase', az: 'Topluluq & Rig Səhnəsi' },
      position: [0.0, 3.5, 9.6],
      target: [0.0, 1.4, 0.2],
    });
    setCameraNonce((n) => n + 1);
    setNotice(
      isAz
        ? `⚔️ 4 Rigged Düşmən (Shadow Spider, Ork, Qoblin, İskelet) + 4 Topluluq Əşyası canlı səhnədədir!`
        : `⚔️ 4 Rigged Creatures (Shadow Spider, Orc, Goblin, Skeleton) + 4 Community Props spawned live!`
    );
  };

  const handleChangeSpiderAnim = (nextAnim: SpiderAnimClip) => {
    setSpiderAnim(nextAnim);
    setPlacedGlbs((prev) =>
      prev.map((p) =>
        p.playAnimation
          ? { ...p, playAnimation: resolveClipForAsset(p.assetId, nextAnim) }
          : p
      )
    );
  };

  const handlePlaceGlbAt = (gx: number, gz: number) => {
    const spec = allGlbCatalog.find((g) => g.id === activeGlbId) ?? allGlbCatalog[0];
    if (!spec) return;
    pushHistorySnapshot(blocks, placedGlbs);
    const nextProp: PlacedGlbProp = {
      instanceId: `glb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      assetId: spec.id,
      url: spec.url,
      targetHeightMeters: spec.targetHeightMeters,
      position: [gx * MODULAR_GRID_SIZE, getFloorBaseY(activeFloor), gz * MODULAR_GRID_SIZE],
      rotationY,
      source: spec.source,
      playAnimation: spec.animations ? resolveClipForAsset(spec.id, spiderAnim) : undefined,
    };
    setPlacedGlbs((prev) => [...prev, nextProp]);
  };

  const handleSmartPlace = (target: SmartPlacementTarget) => {
    const res = smartPlaceBlock(blocks, target, activeBlockType, themeId, autoCorners);
    if (res.action === 'blocked-duplicate') {
      setNotice(
        isAz
          ? 'Bu kənarda artıq eyni blok var (üst-üstə düşmə bloklandı).'
          : 'Identical block already occupies this slot (overlap blocked).'
      );
      return;
    }
    pushHistorySnapshot(blocks, placedGlbs);
    setBlocks(res.blocks);
    if (res.placedBlock) setSelectedBlockId(res.placedBlock.id);
    if (res.action === 'replaced') {
      const def = getModularBlockDef(activeBlockType);
      setNotice(
        isAz
          ? `✨ Divar yeniləndi → ${def.shortLabel.az} (0 üst-üstə düşmə)`
          : `✨ Upgraded wall → ${def.shortLabel.en} (zero overlap)`
      );
    }
  };

  const handleRoomDragComplete = (startCell: [number, number], endCell: [number, number]) => {
    const res = buildSmartRoomRect(blocks, {
      startCell,
      endCell,
      floorIndex: activeFloor,
      wallType: activeBlockType,
      themeId,
      autoCorners,
    });
    if (res.addedCount === 0) {
      setNotice(isAz ? 'Seçilən sahə artıq tikilib.' : 'Selected room footprint is already filled.');
      return;
    }
    pushHistorySnapshot(blocks, placedGlbs);
    setBlocks(res.blocks);
    const tilesX = Math.abs(endCell[0] - startCell[0]) + 1;
    const tilesZ = Math.abs(endCell[1] - startCell[1]) + 1;
    setNotice(
      isAz
        ? `📐 ${tilesX * 2}m × ${tilesZ * 2}m otaq + künclər quruldu (${res.addedCount} yeni blok)`
        : `📐 Built ${tilesX * 2}m × ${tilesZ * 2}m room + auto-corners (${res.addedCount} blocks)`
    );
  };

  const handleQuickAddRoom = () => {
    handleRoomDragComplete([-1, -1], [1, 1]);
    setHideRoof(false);
    setHideFrontWall(false);
    setShowGrid(true);
  };

  const handleAutoRoof = () => {
    const res = generateAutoRoof(blocks, themeId);
    if (res.roofBlockCount === 0) {
      setNotice(
        isAz
          ? 'Avto-Dam üçün əvvəlcə ən azı 1 otaq və ya divar tik.'
          : 'Build at least one room or wall before running Auto-Roof.'
      );
      return;
    }
    pushHistorySnapshot(blocks, placedGlbs);
    setBlocks(res.blocks);
    setHideRoof(false);
    setNotice(
      isAz
        ? `🏠 Avto-Dam bağlandı (${res.roofBlockCount} tikişsiz dam parçası)`
        : `🏠 Auto-Roof capped cleanly (${res.roofBlockCount} seamless roof tiles)`
    );
  };

  const handleCleanOverlaps = () => {
    const dedup = removeOverlappingBlocks(blocks);
    const cleaned = autoCorners ? reconcileAutoCorners(dedup.blocks, themeId) : dedup.blocks;
    pushHistorySnapshot(blocks, placedGlbs);
    setBlocks(cleaned);
    setNotice(
      isAz
        ? `✨ Səhnə təmizləndi: ${dedup.removedCount} üst-üstə blok silindi, künclər tənzimləndi!`
        : `✨ Cleaned scene: removed ${dedup.removedCount} overlapping blocks & synced corners!`
    );
  };

  const handleImportExternalGlb = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.glb$|\.gltf$/i, '').replace(/[_-]+/g, ' ').slice(0, 24) || 'External Model';
    const newItem: ReadyGlbCatalogItem = {
      id: `ext_import_${Date.now()}`,
      url,
      targetHeightMeters: 2.0,
      source: 'external_cc0',
      label: { en: cleanName, az: cleanName },
    };
    setCustomGlbCatalog((prev) => [newItem, ...prev]);
    setActiveGlbId(newItem.id);
    setTool('glb');
    setSourceFilter('all');
    setNotice(
      isAz
        ? `📦 "${cleanName}" (.GLB) kitabxanaya əlavə edildi — istədiyin damaya klikləyib qoy!`
        : `📦 Added "${cleanName}" (.GLB) to library — click any tile to place!`
    );
    e.target.value = '';
  };

  const handleBlockClick = (block: ModularBlockInstance) => {
    setSelectedBlockId(block.id);

    if (tool === 'paint') {
      pushHistorySnapshot(blocks, placedGlbs);
      setBlocks((prev) =>
        prev.map((b) => (b.id === block.id ? paintBlockFace(b, faceSlot, activeTextureId) : b))
      );
      return;
    }

    if (tool === 'interact') {
      const def = getModularBlockDef(block.blockType);
      if (def.supportsInsertState) {
        pushHistorySnapshot(blocks, placedGlbs);
        const next = cycleInsertState(block);
        setBlocks((prev) => prev.map((b) => (b.id === block.id ? next : b)));
        setNotice(
          isAz
            ? `${def.shortLabel.az} vəziyyəti: ${next.insert?.state?.toUpperCase()}`
            : `${def.shortLabel.en} state: ${next.insert?.state?.toUpperCase()}`
        );
      } else if (def.supportsDamage) {
        pushHistorySnapshot(blocks, placedGlbs);
        const next = cycleWallDamageState(block);
        setBlocks((prev) => prev.map((b) => (b.id === block.id ? next : b)));
        setNotice(
          isAz
            ? `Divar vəziyyəti: ${next.damageState?.toUpperCase()}`
            : `Wall state: ${next.damageState?.toUpperCase()}`
        );
      }
      return;
    }

    if (tool === 'erase') {
      pushHistorySnapshot(blocks, placedGlbs);
      setBlocks((prev) => smartRemoveBlock(prev, block.id, themeId, autoCorners));
      setSelectedBlockId(null);
    }
  };

  const handleGlbClick = (instanceId: string, e: ThreeEvent<MouseEvent>) => {
    if (tool !== 'erase') return;
    e.stopPropagation();
    pushHistorySnapshot(blocks, placedGlbs);
    setPlacedGlbs((prev) => prev.filter((p) => p.instanceId !== instanceId));
  };

  const handlePaintAllBuildingFace = () => {
    setBlocks((prev) => prev.map((b) => paintBlockFace(b, faceSlot, activeTextureId)));
    setNotice(
      isAz
        ? `Bütün blokların "${faceSlot}" üzü boyandı!`
        : `Painted "${faceSlot}" face across all blocks!`
    );
  };

  const handleCustomTextureUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 22) || 'Custom Tex';
      const id = `custom_${Date.now()}`;
      registerCustomModularTexture(id, cleanName, dataUrl);
      setCustomDataUrls((prev) => ({ ...prev, [id]: dataUrl }));
      setCustomTextureVersion((v) => v + 1);
      setActiveTextureId(id);
      setTool('paint');
      setNotice(
        isAz
          ? `Öz teksturan yükləndi: "${cleanName}" — istənilən divara/üzə kliklə!`
          : `Custom texture loaded: "${cleanName}" — click any wall/face to paint!`
      );
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExportJson = () => {
    const payload = {
      version: 1,
      id: `misty_building_${Date.now()}`,
      name: { en: 'Misty Realms Custom Scene', az: 'Misty Realms Modulyar Səhnə' },
      themeId,
      blocks,
      placedGlbs,
      customTextures: customDataUrls,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `misty_blueprint_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(isAz ? 'MapBlueprintV1 JSON ixrac edildi!' : 'Exported MapBlueprintV1 JSON!');
  };

  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseBuildingBlueprintJson(String(reader.result ?? ''));
      if (!res.ok || !res.blueprint) {
        setNotice(res.error || 'Invalid blueprint JSON');
        return;
      }
      if (res.blueprint.customTextures) {
        for (const [texId, dataUrl] of Object.entries(res.blueprint.customTextures)) {
          registerCustomModularTexture(texId, texId, dataUrl);
        }
        setCustomTextureVersion((v) => v + 1);
      }
      setThemeId(res.blueprint.themeId);
      setBlocks(res.blueprint.blocks);
      setMissingMeshy(res.missingAssets);
      setNotice(
        isAz
          ? `Səhnə yükləndi (${res.blueprint.blocks.length} blok)`
          : `Loaded blueprint (${res.blueprint.blocks.length} blocks)`
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearScene = () => {
    if (blocks.length > 0 || placedGlbs.length > 0) {
      pushHistorySnapshot(blocks, placedGlbs);
    }
    setActivePresetId('custom-build');
    setBlocks([]);
    setPlacedGlbs([]);
    setSelectedBlockId(null);
    setMissingMeshy([]);
    setShowGrid(true);
    setTool('build');
    handleSelectCameraPreset(STUDIO_CAMERA_PRESETS[2]);
    setNotice(isAz ? 'Sahə təmizləndi — Ağıllı Kənar və ya Otaq Çək ilə başla!' : 'Workspace cleared — start with Smart Edge or Room Drag!');
  };

  const faceOptions: Array<{ id: FaceTargetSlot; label: { en: string; az: string } }> = [
    { id: 'outer', label: { en: 'Outer Wall', az: 'Çöl Üz' } },
    { id: 'inner', label: { en: 'Inner Wall', az: 'İç Üz' } },
    { id: 'top', label: { en: 'Top / Floor', az: 'Üst / Yer' } },
    { id: 'bottom', label: { en: 'Bottom / Ceil', az: 'Alt / Tavan' } },
    { id: 'trim', label: { en: 'Trim / Beams', az: 'Tir / Çərçivə' } },
    { id: 'all', label: { en: 'Whole Block', az: 'Bütün Blok' } },
  ];

  return (
    <div className="tavern-preview-root building-studio-root" data-testid="building-studio">
      <div className="tavern-preview-canvas-wrap">
        <Canvas
          frameloop={hasAnimatedProps ? 'always' : 'demand'}
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 1.75]}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
          }}
          camera={{ position: [0.3, 3.6, 11.4], fov: 50, near: 0.1, far: 120 }}
        >
          <color attach="background" args={['#1d1714']} />
          <fog attach="fog" args={['#1d1714', 32, 78]} />
          <StudioEnv />
          <StudioInvalidator
            deps={[
              blocks,
              placedGlbs,
              hideRoof,
              hideUpperFloor,
              hideGroundFloor,
              hideFrontWall,
              showGrid,
              selectedBlockId,
              activeFloor,
              tool,
              rotationY,
              spiderAnim,
              customTextureVersion,
            ]}
          />

          <hemisphereLight args={['#ffecd2', '#35261d', 0.92]} />
          <directionalLight
            position={[-12, 18, 10]}
            intensity={2.2}
            color="#ffe3b5"
            castShadow={!isSoftwareGl}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-left={-16}
            shadow-camera-right={16}
            shadow-camera-top={16}
            shadow-camera-bottom={-16}
            shadow-bias={-0.0004}
          />
          <pointLight position={[0, 4.4, -1.0]} intensity={5.4} distance={20} decay={2} color="#ffd08c" />

          <StudioCameraRig
            preset={cameraPreset}
            nonce={cameraNonce}
            disableRotate={isRoomDragging || (tool === 'build' && brushMode === 'room-drag')}
          />

          <SmartBuildFloorPlane
            activeFloor={activeFloor}
            tool={tool}
            brushMode={brushMode}
            activeBlockType={activeBlockType}
            smartEdgeSnap={smartEdgeSnap}
            showGrid={showGrid || blocks.length === 0 || tool === 'build'}
            rotationY={rotationY}
            blocks={blocks}
            onSmartPlace={handleSmartPlace}
            onPlaceGlbCell={handlePlaceGlbAt}
            onRoomDragComplete={handleRoomDragComplete}
            onDraggingChange={setIsRoomDragging}
          />

          <group ref={exportRootRef} name={`ExportableBuilding_${activePresetId}`}>
            <ModularBuildingRenderer
              blocks={blocks}
              hideRoof={hideRoof}
              hideUpperFloor={hideUpperFloor}
              hideGroundFloor={hideGroundFloor}
              hideFrontWall={hideFrontWall}
              selectedBlockId={selectedBlockId}
              onBlockClick={handleBlockClick}
            />

            {/* User-placed & Prefab .GLB models grounded automatically at Y=0 with skeletal animation support */}
            <group name="PlacedMeshyGlbProps">
              {placedGlbs
                .filter((item) => !(hideUpperFloor && item.position[1] >= 3.5))
                .map((item) => (
                  <group
                    key={item.instanceId}
                    onClick={(e) => handleGlbClick(item.instanceId, e)}
                  >
                    <AssetModelLoader
                      url={item.url}
                      position={item.position}
                      rotation={[0, (item.rotationY * Math.PI) / 180, 0]}
                      targetHeightMeters={item.targetHeightMeters}
                      recolorTint={item.recolorTint}
                      playAnimation={item.playAnimation}
                    />
                  </group>
                ))}
            </group>
          </group>

          <TavernAmbianceAccents
            hasGrandTavern={activePresetId === 'grand-lobby-tavern-2f'}
            hideRoof={hideRoof}
            fireplacePos={fireplacePropPos}
          />
        </Canvas>
      </div>

      {/* Top Navigation */}
      <header className="tavern-preview-topbar building-studio-topbar">
        <button
          type="button"
          className="tavern-back-btn"
          onClick={() => setActiveView('landing')}
        >
          <ArrowLeft size={15} />
          <span>{isAz ? 'Geri' : 'Back'}</span>
        </button>

        <div className="tavern-preview-title">
          <strong>{isAz ? 'Lobbi Taverna & Modulyar Qurucu' : 'Grand Lobby Tavern & Modular Builder'}</strong>
          <span>
            {isAz
              ? `${placedGlbs.length} .GLB · ${blocks.length} blok · ${activePresetId === 'grand-lobby-tavern-2f' ? 'Böyük Taverna' : 'Modulyar Sahə'}`
              : `${placedGlbs.length} .GLB · ${blocks.length} blocks · ${activePresetId === 'grand-lobby-tavern-2f' ? 'Grand Tavern' : 'Modular Grid'}`}
          </span>
        </div>

        <div className="building-studio-top-actions">
          <button
            type="button"
            className="tavern-dock-btn"
            onClick={handleUndo}
            disabled={historyPast.length === 0}
            title={isAz ? 'Geri Al (Ctrl+Z)' : 'Undo (Ctrl+Z)'}
          >
            <Undo2 size={13} />
            <span>{isAz ? 'Geri' : 'Undo'}</span>
          </button>

          <button
            type="button"
            className="tavern-dock-btn"
            onClick={handleRedo}
            disabled={historyFuture.length === 0}
            title={isAz ? 'İrəli Al (Ctrl+Y)' : 'Redo (Ctrl+Y)'}
          >
            <Redo2 size={13} />
          </button>

          <button
            type="button"
            className="tavern-dock-btn"
            onClick={handleClearScene}
            title={isAz ? 'Sahəni təmizlə' : 'Clear grid'}
          >
            <Trash2 size={13} />
            <span>{isAz ? 'Təmizlə' : 'Clear'}</span>
          </button>

          <button
            type="button"
            className="tavern-dock-btn"
            onClick={() => void handleExportWholeBuildingGlb()}
            disabled={isExportingGlb}
            title={isAz ? 'Bütöv binanı 1 .GLB faylı kimi ixrac et (Seed Dünya üçün)' : 'Export assembled building as single .GLB for Seed World'}
            style={{ borderColor: '#f59e0b', color: '#fde68a' }}
          >
            <Download size={13} />
            <span>{isExportingGlb ? '...' : isAz ? 'Bina .GLB' : 'Export .GLB'}</span>
          </button>

          <button
            type="button"
            className="tavern-dock-btn"
            onClick={handleExportJson}
            title="Export MapBlueprintV1 JSON"
          >
            <Download size={13} />
            <span>JSON</span>
          </button>

          <input
            ref={jsonImportRef}
            type="file"
            accept="application/json"
            hidden
            onChange={handleImportJson}
          />
          <button
            type="button"
            className="tavern-dock-btn"
            onClick={() => jsonImportRef.current?.click()}
            title="Import MapBlueprintV1 JSON"
          >
            <Upload size={13} />
            <span>{isAz ? 'Yüklə' : 'Import'}</span>
          </button>

          <button
            type="button"
            className="tavern-lang-toggle"
            onClick={() => setLanguage(isAz ? 'en' : 'az')}
          >
            <Globe size={14} />
            <span>{isAz ? 'EN' : 'AZ'}</span>
          </button>
        </div>
      </header>

      {/* Left Compact Tool Drawer (Collapsible Bottom Sheet on Mobile) */}
      <aside className={`building-studio-sidebar ${mobileDrawerOpen ? 'is-mobile-open' : ''}`}>
        <button
          type="button"
          className="studio-mobile-drawer-handle"
          onClick={() => setMobileDrawerOpen((v) => !v)}
          aria-expanded={mobileDrawerOpen}
        >
          <span className="studio-mobile-handle-left">
            <Hammer size={14} />
            <span>
              {mobileDrawerOpen
                ? isAz
                  ? 'Alət Panelini Gizlət'
                  : 'Hide Build Tools'
                : isAz
                ? 'Alətlər · .GLB / Blok / Boya'
                : 'Tools · .GLB / Blocks / Paint'}
            </span>
          </span>
          {mobileDrawerOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>

        <div className="building-studio-sidebar-body">
          {/* 1-Click Prefab & Camera Quick Switcher */}
          <div className="studio-section">
            <div className="studio-section-title">
              <Home size={13} />
              <span>{isAz ? 'Hazır Bina & Kamera' : 'Building Presets & Views'}</span>
            </div>
            <div className="studio-chip-grid">
              <button
                type="button"
                className={`studio-chip ${activePresetId === 'grand-lobby-tavern-2f' ? 'is-active' : ''}`}
                onClick={() => handleLoadPreset('grand-tavern')}
              >
                <span>{isAz ? '🏰 Lobbi Taverna' : '🏰 Grand Tavern'}</span>
              </button>
              <button
                type="button"
                className={`studio-chip ${activePresetId === 'seamless-3d-house-kit' ? 'is-active' : ''}`}
                onClick={() => handleLoadPreset('seamless-house')}
                style={{ borderColor: '#34d399' }}
              >
                <span>{isAz ? '🏠 3D Ev Paketi' : '🏠 3D House Kit'}</span>
              </button>
              <button
                type="button"
                className={`studio-chip ${activePresetId === 'blacksmith-forge-grand' ? 'is-active' : ''}`}
                onClick={() => handleLoadPreset('blacksmith')}
              >
                <span>{isAz ? '⚒️ Dəmirçi' : '⚒️ Blacksmith'}</span>
              </button>
              <button
                type="button"
                className={`studio-chip ${activePresetId === 'runesmith-atelier-grand' ? 'is-active' : ''}`}
                onClick={() => handleLoadPreset('runesmith')}
              >
                <span>{isAz ? '🔮 Rünçü' : '🔮 Runesmith'}</span>
              </button>
              <button
                type="button"
                className={`studio-chip ${activePresetId === 'adventurers-emporium-grand' ? 'is-active' : ''}`}
                onClick={() => handleLoadPreset('emporium')}
              >
                <span>{isAz ? '🛒 Macəraçı Dükanı' : '🛒 Emporium'}</span>
              </button>
              <button
                type="button"
                className={`studio-chip ${activePresetId === 'tavern-cottage-2f' ? 'is-active' : ''}`}
                onClick={() => handleLoadPreset('cottage')}
              >
                <span>{isAz ? '🏡 Kiçik Ev' : '🏡 Cottage'}</span>
              </button>
              <button
                type="button"
                className="studio-chip"
                onClick={handleSpawnCommunityShowcase}
                style={{ borderColor: '#38bdf8' }}
              >
                <Bug size={12} />
                <span>{isAz ? '⚔️ Topluluq & Rig' : '⚔️ Community & Rig'}</span>
              </button>
              <button
                type="button"
                className="studio-chip"
                onClick={handleSpawnTestSpider}
              >
                <Bug size={12} />
                <span>{isAz ? 'Hörümçək Test' : 'Spider Rig Test'}</span>
              </button>
            </div>
            <div className="studio-floor-row" style={{ marginTop: 6, flexWrap: 'wrap' }}>
              {STUDIO_CAMERA_PRESETS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  className={`studio-mini-pill ${cameraPreset.id === cam.id ? 'is-active' : ''}`}
                  onClick={() => handleSelectCameraPreset(cam)}
                >
                  <Camera size={10} />
                  <span>{cam.label[language]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tool Mode */}
        <div className="studio-section">
          <div className="studio-section-title">
            <Hammer size={13} />
            <span>{isAz ? 'Alət Rejimi' : 'Tool Mode'}</span>
          </div>
          <div className="studio-chip-grid">
            <button
              type="button"
              className={`studio-chip ${tool === 'glb' ? 'is-active' : ''}`}
              onClick={() => setTool('glb')}
            >
              <Box size={12} />
              <span>{isAz ? `.GLB Qoy (${allGlbCatalog.length})` : `Place .GLB (${allGlbCatalog.length})`}</span>
            </button>
            <button
              type="button"
              className={`studio-chip ${tool === 'build' ? 'is-active' : ''}`}
              onClick={() => setTool('build')}
            >
              <Hammer size={12} />
              <span>{isAz ? 'Blok Tik' : 'Build Block'}</span>
            </button>
            <button
              type="button"
              className={`studio-chip ${tool === 'paint' ? 'is-active' : ''}`}
              onClick={() => setTool('paint')}
            >
              <Paintbrush size={12} />
              <span>{isAz ? 'Tekstura Boya' : 'Paint Tex'}</span>
            </button>
            <button
              type="button"
              className={`studio-chip ${tool === 'interact' ? 'is-active' : ''}`}
              onClick={() => setTool('interact')}
            >
              <Hand size={12} />
              <span>{isAz ? 'Aç / Qır' : 'State'}</span>
            </button>
            <button
              type="button"
              className={`studio-chip ${tool === 'erase' ? 'is-danger' : ''}`}
              onClick={() => setTool('erase')}
            >
              <Eraser size={12} />
              <span>{isAz ? 'Sil' : 'Erase'}</span>
            </button>
            <button
              type="button"
              className="studio-chip"
              onClick={() => setRotationY((prev) => (((prev + 90) % 360) as 0 | 90 | 180 | 270))}
            >
              <RotateCw size={12} />
              <span>{`${isAz ? 'Fırlat' : 'Rotate'} ${rotationY}°`}</span>
            </button>
          </div>
        </div>

        {/* Floor Level Selector */}
        {(tool === 'glb' || tool === 'build') && (
          <div className="studio-section">
            <div className="studio-section-title">
              <Layers size={13} />
              <span>{isAz ? 'Mərtəbə (Snap Grid)' : 'Active Floor'}</span>
            </div>
            <div className="studio-floor-row">
              {[0, 1, 2].map((fl) => (
                <button
                  key={fl}
                  type="button"
                  className={`studio-mini-pill ${activeFloor === fl ? 'is-active' : ''}`}
                  onClick={() => setActiveFloor(fl)}
                >
                  {fl === 0 ? '1F (0m)' : fl === 1 ? '2F (4m)' : isAz ? 'Dam (7.6m)' : 'Roof'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tool-specific Panel: PLACE REAL .GLB MODELS WITH SOURCE / LICENSE TRACKING */}
        {tool === 'glb' && (
          <div className="studio-section">
            <div className="studio-section-title">
              <Box size={13} />
              <span>{isAz ? '3D Kitabxana (Mənbə İşarəli)' : '3D Library (Source Tagged)'}</span>
            </div>
            <div className="studio-floor-row" style={{ marginBottom: 6 }}>
              {(
                [
                  { id: 'all', az: 'Hamısı', en: 'All' },
                  { id: 'own_private', az: 'Özəl', en: 'Own' },
                  { id: 'blender_custom', az: 'Blender', en: 'Blender' },
                  { id: 'external', az: 'Xarici', en: 'External' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`studio-mini-pill ${sourceFilter === tab.id ? 'is-active' : ''}`}
                  onClick={() => setSourceFilter(tab.id)}
                >
                  {isAz ? tab.az : tab.en}
                </button>
              ))}
            </div>
            <div className="studio-block-list">
              {filteredGlbCatalog.map((item) => {
                const badge = SOURCE_BADGE_META[item.source];
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`studio-chip ${activeGlbId === item.id ? 'is-active' : ''}`}
                    onClick={() => setActiveGlbId(item.id)}
                    style={{ justifyContent: 'space-between', gap: 4 }}
                  >
                    <span>{item.label[language]}</span>
                    <span
                      style={{
                        fontSize: 9,
                        padding: '1px 4px',
                        borderRadius: 4,
                        border: `1px solid ${badge.color}`,
                        color: badge.color,
                        opacity: 0.9,
                      }}
                    >
                      {isAz ? badge.labelAz : badge.labelEn}
                    </span>
                  </button>
                );
              })}
              {filteredGlbCatalog.length === 0 && (
                <div style={{ fontSize: 11, opacity: 0.72, gridColumn: '1 / -1', padding: '4px 2px' }}>
                  {isAz
                    ? 'Hələ xarici CC0 / Topluluq .glb əlavə edilməyib — əlavə etdikcə burada işarələnəcək.'
                    : 'No external CC0/Community .glb added yet — external imports will be tagged here.'}
                </div>
              )}
            </div>
            <div style={{ marginTop: 8 }}>
              <input
                ref={customGlbInputRef}
                type="file"
                accept=".glb,.gltf"
                hidden
                onChange={handleImportExternalGlb}
              />
              <button
                type="button"
                className="studio-chip"
                onClick={() => customGlbInputRef.current?.click()}
                style={{ width: '100%', justifyContent: 'center', borderColor: '#34d399', color: '#a7f3d0' }}
              >
                <FolderPlus size={12} />
                <span>{isAz ? 'Xarici / CC0 / Blender .GLB Yüklə' : 'Import CC0 / Blender .GLB'}</span>
              </button>
            </div>
            {(allGlbCatalog.find((g) => g.id === activeGlbId)?.animations ||
              placedGlbs.some((p) => Boolean(p.playAnimation))) && (
              <div style={{ marginTop: 8 }}>
                <div className="studio-section-title" style={{ marginBottom: 4 }}>
                  <Bug size={12} />
                  <span>{isAz ? 'Canlı Sümük Animasiyası (Rig)' : 'Live Skeletal Animation (Rig)'}</span>
                </div>
                <div className="studio-floor-row">
                  {(['Walk', 'Idle', 'Attack_Lunge'] as const).map((clip) => (
                    <button
                      key={clip}
                      type="button"
                      className={`studio-mini-pill ${spiderAnim === clip ? 'is-active' : ''}`}
                      onClick={() => handleChangeSpiderAnim(clip)}
                    >
                      {clip === 'Attack_Lunge' ? (isAz ? 'Hücum' : 'Attack') : clip}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tool-specific Panel: SMART BUILD MODULAR BLOCKS */}
        {tool === 'build' && (
          <div className="studio-section">
            <div className="studio-section-title">
              <Magnet size={13} />
              <span>{isAz ? 'Ağıllı Ev Motoru (0 Üst-Üstə)' : 'Smart Builder (Zero-Overlap)'}</span>
            </div>

            {/* Brush Mode: Smart Edge vs Room Drag */}
            <div className="studio-chip-grid" style={{ marginBottom: 6 }}>
              <button
                type="button"
                className={`studio-chip ${brushMode === 'smart-edge' ? 'is-active' : ''}`}
                onClick={() => setBrushMode('smart-edge')}
              >
                <Magnet size={12} />
                <span>{isAz ? 'Ağıllı Kənar' : 'Smart Edge'}</span>
              </button>
              <button
                type="button"
                className={`studio-chip ${brushMode === 'room-drag' ? 'is-active' : ''}`}
                onClick={() => setBrushMode('room-drag')}
                style={brushMode === 'room-drag' ? { borderColor: '#38bdf8' } : undefined}
              >
                <SquareDashedBottom size={12} />
                <span>{isAz ? 'Otaq Çək (Drag)' : 'Room Drag'}</span>
              </button>
            </div>

            {/* Smart Assist Toggles + 1-Click Actions */}
            <div className="studio-floor-row" style={{ marginBottom: 8, flexWrap: 'wrap', gap: 4 }}>
              <button
                type="button"
                className={`studio-mini-pill ${smartEdgeSnap ? 'is-active' : ''}`}
                onClick={() => setSmartEdgeSnap((v) => !v)}
              >
                {isAz ? 'Avto-Yön' : 'Auto-Snap'}
              </button>
              <button
                type="button"
                className={`studio-mini-pill ${autoCorners ? 'is-active' : ''}`}
                onClick={() => setAutoCorners((v) => !v)}
              >
                {isAz ? 'Avto-Künc' : 'Auto-Corner'}
              </button>
              <button
                type="button"
                className="studio-mini-pill"
                onClick={handleQuickAddRoom}
                title={isAz ? '1 kliklə 6m×6m hazır otaq əlavə et' : '1-click 6m×6m starter room'}
              >
                {isAz ? '+6×6 Otaq' : '+3×3 Room'}
              </button>
              <button
                type="button"
                className="studio-mini-pill"
                onClick={handleAutoRoof}
                style={{ borderColor: '#f59e0b', color: '#fde68a' }}
              >
                {isAz ? '🏠 Avto-Dam' : '🏠 Auto-Roof'}
              </button>
              <button
                type="button"
                className="studio-mini-pill"
                onClick={handleCleanOverlaps}
                title={isAz ? 'Üst-üstə düşən blokları təmizlə və küncləri düzəlt' : 'Remove duplicate overlaps & fix corners'}
              >
                <Sparkles size={10} />
                <span>{isAz ? 'Səliqə' : 'Clean'}</span>
              </button>
            </div>

            <div className="studio-section-title" style={{ marginTop: 4 }}>
              <Hammer size={12} />
              <span>{isAz ? 'Modulyar Bloklar' : 'Modular Blocks'}</span>
            </div>
            <div className="studio-block-list">
              {MODULAR_BLOCK_CATALOG.map((blk) => {
                const thumb = resolveModularBlockThumbnail(blk.type);
                return (
                  <button
                    key={blk.type}
                    type="button"
                    className={`studio-chip studio-chip-visual ${activeBlockType === blk.type ? 'is-active' : ''}`}
                    onClick={() => setActiveBlockType(blk.type)}
                  >
                    {thumb && (
                      <img
                        src={thumb}
                        alt={blk.shortLabel[language]}
                        className="studio-block-thumb"
                        loading="lazy"
                      />
                    )}
                    <span>{blk.shortLabel[language]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tool-specific Panel: PAINT TEXTURES */}
        {tool === 'paint' && (
          <div className="studio-section">
            <div className="studio-section-title">
              <Paintbrush size={13} />
              <span>{isAz ? 'Üz & Tekstura Fırçası' : 'Face & Texture Brush'}</span>
            </div>

            <div className="studio-face-pills">
              {faceOptions.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`studio-mini-pill ${faceSlot === f.id ? 'is-active' : ''}`}
                  onClick={() => setFaceSlot(f.id)}
                >
                  {f.label[language]}
                </button>
              ))}
            </div>

            <div className="studio-texture-grid">
              {allTextures
                .filter((t) => t.id !== 'glass_leaded_amber')
                .map((tex) => (
                  <button
                    key={tex.id}
                    type="button"
                    className={`studio-tex-swatch ${activeTextureId === tex.id ? 'is-active' : ''}`}
                    onClick={() => setActiveTextureId(tex.id)}
                    title={tex.label[language]}
                  >
                    {tex.url ? (
                      <img src={tex.url} alt={tex.label[language]} />
                    ) : (
                      <span
                        className="studio-tex-color"
                        style={{ backgroundColor: tex.fallbackColor }}
                      />
                    )}
                    <span className="studio-tex-name">{tex.label[language]}</span>
                  </button>
                ))}
            </div>

            <div className="studio-paint-actions">
              <input
                ref={customTexInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={handleCustomTextureUpload}
              />
              <button
                type="button"
                className="studio-chip"
                onClick={() => customTexInputRef.current?.click()}
              >
                <Upload size={12} />
                <span>{isAz ? 'Öz Şəklin' : 'Custom Image'}</span>
              </button>
              <button
                type="button"
                className="studio-chip is-active"
                onClick={handlePaintAllBuildingFace}
              >
                <span>{isAz ? 'Hamısına Vur' : 'Apply to All'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 1-Click Theme Presets */}
        <div className="studio-section">
          <div className="studio-section-title">
            <Palette size={13} />
            <span>{isAz ? '1-Klik Tekstura Paketi' : '1-Click Texture Theme'}</span>
          </div>
          <div className="studio-chip-grid">
            {BUILDING_THEME_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`studio-chip ${themeId === preset.id ? 'is-active' : ''}`}
                onClick={() => handleApplyTheme(preset.id)}
              >
                {preset.label[language]}
              </button>
            ))}
          </div>
        </div>

        {/* Cutaway Visibility */}
        <div className="studio-section">
          <div className="studio-section-title">
            <Layers size={13} />
            <span>{isAz ? 'Mərtəbə Kəsimi' : 'Floor Cutaway'}</span>
          </div>
          <div className="studio-floor-row">
            <button
              type="button"
              className={`studio-mini-pill ${hideFrontWall ? 'is-toggled' : ''}`}
              onClick={() => setHideFrontWall((v) => !v)}
            >
              {hideFrontWall ? <EyeOff size={11} /> : <Eye size={11} />}
              <span>{isAz ? 'Ön Divar' : 'Front'}</span>
            </button>
            <button
              type="button"
              className={`studio-mini-pill ${hideRoof ? 'is-toggled' : ''}`}
              onClick={() => setHideRoof((v) => !v)}
            >
              {hideRoof ? <EyeOff size={11} /> : <Eye size={11} />}
              <span>{isAz ? 'Dam' : 'Roof'}</span>
            </button>
            <button
              type="button"
              className={`studio-mini-pill ${hideUpperFloor ? 'is-toggled' : ''}`}
              onClick={() => setHideUpperFloor((v) => !v)}
            >
              {hideUpperFloor ? <EyeOff size={11} /> : <Eye size={11} />}
              <span>2F</span>
            </button>
            <button
              type="button"
              className={`studio-mini-pill ${hideGroundFloor ? 'is-toggled' : ''}`}
              onClick={() => setHideGroundFloor((v) => !v)}
            >
              {hideGroundFloor ? <EyeOff size={11} /> : <Eye size={11} />}
              <span>1F</span>
            </button>
            <button
              type="button"
              className={`studio-mini-pill ${showGrid ? 'is-active' : ''}`}
              onClick={() => setShowGrid((v) => !v)}
            >
              <span>{isAz ? 'Şəbəkə' : 'Grid'}</span>
            </button>
          </div>
        </div>
        </div>
      </aside>

      {(notice || missingMeshy.length > 0) && (
        <div className="building-studio-toast">
          {notice && <div>{notice}</div>}
          {missingMeshy.length > 0 && (
            <div className="studio-meshy-warn">
              {isAz
                ? `Kitabxanada tapılmayan obyektlər (${missingMeshy.join(', ')}) — Meshy AI ilə 3D modelini yaratmağı tövsiyə edirik.`
                : `Missing library assets (${missingMeshy.join(', ')}) — recommend generating them with Meshy AI.`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
