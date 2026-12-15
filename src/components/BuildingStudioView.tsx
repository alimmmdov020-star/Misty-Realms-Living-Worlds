import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Box,
  ChevronDown,
  ChevronUp,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Globe,
  Hammer,
  Hand,
  Layers,
  Paintbrush,
  Palette,
  RotateCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  applyThemePresetToBlocks,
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
} from '../engine/modularBuilding';
import {
  BUILDING_THEME_PRESETS,
  getAllModularTextures,
  registerCustomModularTexture,
} from '../scene/modularTextures';
import { ModularBuildingRenderer } from '../scene/ModularBuildingRenderer';
import { AssetModelLoader } from '../scene/AssetModelLoader';
import { detectSoftwareWebGL } from '../scene/glPerf';
import { useLandingStore } from '../store/useLandingStore';

type StudioTool = 'build' | 'glb' | 'paint' | 'interact' | 'erase';

interface ReadyGlbCatalogItem {
  id: string;
  url: string;
  targetHeightMeters: number;
  label: { en: string; az: string };
}

interface PlacedGlbProp {
  instanceId: string;
  assetId: string;
  url: string;
  targetHeightMeters: number;
  position: [number, number, number];
  rotationY: 0 | 90 | 180 | 270;
}

const READY_GLB_PROPS: readonly ReadyGlbCatalogItem[] = [
  { id: 'tavern_table_round', url: './models/tavern_table_round.glb', targetHeightMeters: 0.82, label: { en: 'Round Table', az: 'Dairəvi Stol' } },
  { id: 'tavern_table_long', url: './models/tavern_table_long.glb', targetHeightMeters: 0.84, label: { en: 'Long Table', az: 'Uzun Stol' } },
  { id: 'tavern_bar_counter', url: './models/tavern_bar_counter.glb', targetHeightMeters: 1.15, label: { en: 'L-Bar Counter', az: 'L-Bar' } },
  { id: 'tavern_chair', url: './models/tavern_chair.glb', targetHeightMeters: 0.96, label: { en: 'Chair', az: 'Stul' } },
  { id: 'tavern_dm_throne', url: './models/tavern_dm_throne.glb', targetHeightMeters: 1.75, label: { en: 'DM Throne', az: 'DM Taxtı' } },
  { id: 'tavern_fireplace', url: './models/tavern_fireplace.glb', targetHeightMeters: 3.0, label: { en: 'Fireplace', az: 'Kamin' } },
  { id: 'tavern_bed', url: './models/tavern_bed.glb', targetHeightMeters: 1.05, label: { en: 'Tavern Bed', az: 'Çarpayı' } },
  { id: 'wooden_barrel', url: './models/wooden_barrel.glb', targetHeightMeters: 0.95, label: { en: 'Barrel', az: 'Çəllək' } },
  { id: 'wooden_crate', url: './models/wooden_crate.glb', targetHeightMeters: 0.85, label: { en: 'Crate', az: 'Yeşik' } },
  { id: 'wooden_chest', url: './models/wooden_chest.glb', targetHeightMeters: 0.68, label: { en: 'Treasure Chest', az: 'Sandıq' } },
  { id: 'wooden_crate_broken', url: './models/wooden_crate_broken.glb', targetHeightMeters: 0.85, label: { en: 'Broken Crate', az: 'Qırıq Yeşik' } },
  { id: 'wooden_chest_broken', url: './models/wooden_chest_broken.glb', targetHeightMeters: 0.68, label: { en: 'Broken Chest', az: 'Qırıq Sandıq' } },
  { id: 'ale_tankard', url: './models/ale_tankard.glb', targetHeightMeters: 0.25, label: { en: 'Ale Tankard', az: 'Pivə Parçı' } },
];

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

function BuildFloorPlane({
  activeFloor,
  tool,
  hoverCell,
  rotationY,
  onHoverCell,
  onPlaceCell,
}: {
  activeFloor: number;
  tool: StudioTool;
  hoverCell: [number, number] | null;
  rotationY: 0 | 90 | 180 | 270;
  onHoverCell: (cell: [number, number] | null) => void;
  onPlaceCell: (gx: number, gz: number) => void;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const y = getFloorBaseY(activeFloor);
  const isPlacing = tool === 'build' || tool === 'glb';

  const handleMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isPlacing) return;
    e.stopPropagation();
    const gx = Math.round(e.point.x / MODULAR_GRID_SIZE);
    const gz = Math.round(e.point.z / MODULAR_GRID_SIZE);
    if (!hoverCell || hoverCell[0] !== gx || hoverCell[1] !== gz) {
      onHoverCell([gx, gz]);
      invalidate();
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isPlacing) return;
    e.stopPropagation();
    const gx = Math.round(e.point.x / MODULAR_GRID_SIZE);
    const gz = Math.round(e.point.z / MODULAR_GRID_SIZE);
    onPlaceCell(gx, gz);
  };

  return (
    <group position={[0, y, 0]}>
      <gridHelper args={[24, 12, '#d6a354', '#3b322b']} position={[0, 0.015, 0]} />

      {isPlacing && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.01, 0]}
          onPointerMove={handleMove}
          onPointerOut={() => {
            onHoverCell(null);
            invalidate();
          }}
          onClick={handleClick}
        >
          <planeGeometry args={[24, 24]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}

      {isPlacing && hoverCell && (
        <group
          position={[hoverCell[0] * MODULAR_GRID_SIZE, 0.05, hoverCell[1] * MODULAR_GRID_SIZE]}
          rotation={[0, (rotationY * Math.PI) / 180, 0]}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[MODULAR_GRID_SIZE - 0.08, MODULAR_GRID_SIZE - 0.08]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.08, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.2, 0.45, 4]} />
            <meshBasicMaterial color="#fde68a" />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function BuildingStudioView() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const isAz = language === 'az';
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  // Starts on a completely clean empty grid (no pre-built demo house!)
  const [themeId, setThemeId] = useState<string>('stylized_warm_tavern');
  const [blocks, setBlocks] = useState<ModularBlockInstance[]>([]);
  const [placedGlbs, setPlacedGlbs] = useState<PlacedGlbProp[]>([]);
  const [tool, setTool] = useState<StudioTool>('glb');
  const [activeBlockType, setActiveBlockType] = useState<ModularBlockType>('mod_wall_solid');
  const [activeGlbId, setActiveGlbId] = useState<string>(READY_GLB_PROPS[0].id);
  const [activeFloor, setActiveFloor] = useState<number>(0);
  const [rotationY, setRotationY] = useState<0 | 90 | 180 | 270>(0);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  const [activeTextureId, setActiveTextureId] = useState<string>('wood_oak_warm_planks');
  const [faceSlot, setFaceSlot] = useState<FaceTargetSlot>('outer');
  const [customTextureVersion, setCustomTextureVersion] = useState(0);
  const [customDataUrls, setCustomDataUrls] = useState<Record<string, string>>({});

  const [hideRoof, setHideRoof] = useState(false);
  const [hideUpperFloor, setHideUpperFloor] = useState(false);
  const [hideGroundFloor, setHideGroundFloor] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [missingMeshy, setMissingMeshy] = useState<string[]>([]);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const customTexInputRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);

  const allTextures = useMemo(
    () => getAllModularTextures(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customTextureVersion]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        setRotationY((prev) => (((prev + 90) % 360) as 0 | 90 | 180 | 270));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const handleApplyTheme = (nextThemeId: string) => {
    setThemeId(nextThemeId);
    setBlocks((prev) => applyThemePresetToBlocks(prev, nextThemeId));
    const label = BUILDING_THEME_PRESETS.find((t) => t.id === nextThemeId)?.label[language];
    setNotice(isAz ? `Stil seçildi: ${label}` : `Theme selected: ${label}`);
  };

  const handlePlaceAt = (gx: number, gz: number) => {
    if (tool === 'glb') {
      const spec = READY_GLB_PROPS.find((g) => g.id === activeGlbId) ?? READY_GLB_PROPS[0];
      const nextProp: PlacedGlbProp = {
        instanceId: `glb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        assetId: spec.id,
        url: spec.url,
        targetHeightMeters: spec.targetHeightMeters,
        position: [gx * MODULAR_GRID_SIZE, getFloorBaseY(activeFloor), gz * MODULAR_GRID_SIZE],
        rotationY,
      };
      setPlacedGlbs((prev) => [...prev, nextProp]);
      return;
    }

    const def = getModularBlockDef(activeBlockType);
    const newBlock: ModularBlockInstance = {
      id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      blockType: activeBlockType,
      gridPos: [gx, activeFloor, gz],
      rotationY,
      faceTextures: makeDefaultFaceTexturesForBlock(activeBlockType, themeId),
      insert: def.defaultInsertId ? { insertId: def.defaultInsertId, state: 'closed' } : undefined,
      hp: 100,
      damageState: 'intact',
    };
    setBlocks((prev) => [...prev, newBlock]);
    setSelectedBlockId(newBlock.id);
  };

  const handleBlockClick = (block: ModularBlockInstance) => {
    setSelectedBlockId(block.id);

    if (tool === 'paint') {
      setBlocks((prev) =>
        prev.map((b) => (b.id === block.id ? paintBlockFace(b, faceSlot, activeTextureId) : b))
      );
      return;
    }

    if (tool === 'interact') {
      const def = getModularBlockDef(block.blockType);
      if (def.supportsInsertState) {
        const next = cycleInsertState(block);
        setBlocks((prev) => prev.map((b) => (b.id === block.id ? next : b)));
        setNotice(
          isAz
            ? `${def.shortLabel.az} vəziyyəti: ${next.insert?.state?.toUpperCase()}`
            : `${def.shortLabel.en} state: ${next.insert?.state?.toUpperCase()}`
        );
      } else if (def.supportsDamage) {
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
      setBlocks((prev) => prev.filter((b) => b.id !== block.id));
      setSelectedBlockId(null);
    }
  };

  const handleGlbClick = (instanceId: string, e: ThreeEvent<MouseEvent>) => {
    if (tool !== 'erase') return;
    e.stopPropagation();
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
    setBlocks([]);
    setPlacedGlbs([]);
    setSelectedBlockId(null);
    setMissingMeshy([]);
    setNotice(isAz ? 'Sahə təmizləndi.' : 'Workspace cleared.');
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
          frameloop="demand"
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 1.75]}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
          }}
          camera={{ position: [8.5, 6.8, 10.5], fov: 50, near: 0.1, far: 110 }}
        >
          <color attach="background" args={['#1d1714']} />
          <fog attach="fog" args={['#1d1714', 28, 68]} />
          <StudioEnv />
          <StudioInvalidator
            deps={[
              blocks,
              placedGlbs,
              hideRoof,
              hideUpperFloor,
              hideGroundFloor,
              selectedBlockId,
              activeFloor,
              tool,
              rotationY,
              customTextureVersion,
            ]}
          />

          <hemisphereLight args={['#ffecd2', '#35261d', 0.85]} />
          <directionalLight
            position={[-12, 18, 10]}
            intensity={2.2}
            color="#ffe3b5"
            castShadow={!isSoftwareGl}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-left={-14}
            shadow-camera-right={14}
            shadow-camera-top={14}
            shadow-camera-bottom={-14}
            shadow-bias={-0.0004}
          />
          <pointLight position={[0, 4.2, 0]} intensity={5.2} distance={18} decay={2} color="#ffd08c" />

          <OrbitControls
            makeDefault
            enableDamping={!isSoftwareGl}
            dampingFactor={0.08}
            minDistance={2.5}
            maxDistance={36}
            maxPolarAngle={Math.PI * 0.49}
            target={[0, 1.2, 0]}
          />

          <BuildFloorPlane
            activeFloor={activeFloor}
            tool={tool}
            hoverCell={hoverCell}
            rotationY={rotationY}
            onHoverCell={setHoverCell}
            onPlaceCell={handlePlaceAt}
          />

          <ModularBuildingRenderer
            blocks={blocks}
            hideRoof={hideRoof}
            hideUpperFloor={hideUpperFloor}
            hideGroundFloor={hideGroundFloor}
            selectedBlockId={selectedBlockId}
            onBlockClick={handleBlockClick}
          />

          {/* User-placed Meshy .GLB models grounded automatically at Y=0 */}
          <group name="PlacedMeshyGlbProps">
            {placedGlbs.map((item) => (
              <group
                key={item.instanceId}
                onClick={(e) => handleGlbClick(item.instanceId, e)}
              >
                <AssetModelLoader
                  url={item.url}
                  position={item.position}
                  rotation={[0, (item.rotationY * Math.PI) / 180, 0]}
                  targetHeightMeters={item.targetHeightMeters}
                />
              </group>
            ))}
          </group>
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
          <strong>{isAz ? 'Modulyar Sahə & .GLB Qurucu' : 'Modular Builder & .GLB Placer'}</strong>
          <span>
            {isAz
              ? `${placedGlbs.length} .GLB · ${blocks.length} blok · Boş Sahə`
              : `${placedGlbs.length} .GLB · ${blocks.length} blocks · Clean Grid`}
          </span>
        </div>

        <div className="building-studio-top-actions">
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
              <span>{isAz ? '.GLB Qoy (13)' : 'Place .GLB (13)'}</span>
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

        {/* Tool-specific Panel: PLACE REAL MESHY .GLB MODELS */}
        {tool === 'glb' && (
          <div className="studio-section">
            <div className="studio-section-title">
              <Box size={13} />
              <span>{isAz ? 'Hazır Meshy .GLB Modellər' : 'Ready Meshy .GLB Models'}</span>
            </div>
            <div className="studio-block-list">
              {READY_GLB_PROPS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`studio-chip ${activeGlbId === item.id ? 'is-active' : ''}`}
                  onClick={() => setActiveGlbId(item.id)}
                >
                  {item.label[language]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tool-specific Panel: BUILD MODULAR BLOCKS */}
        {tool === 'build' && (
          <div className="studio-section">
            <div className="studio-section-title">
              <Hammer size={13} />
              <span>{isAz ? 'Modulyar Bloklar' : 'Modular Blocks'}</span>
            </div>
            <div className="studio-block-list">
              {MODULAR_BLOCK_CATALOG.map((blk) => (
                <button
                  key={blk.type}
                  type="button"
                  className={`studio-chip ${activeBlockType === blk.type ? 'is-active' : ''}`}
                  onClick={() => setActiveBlockType(blk.type)}
                >
                  {blk.shortLabel[language]}
                </button>
              ))}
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
