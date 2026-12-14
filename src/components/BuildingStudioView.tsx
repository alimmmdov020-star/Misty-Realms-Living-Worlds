import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Box,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Globe,
  Hammer,
  Hand,
  Home,
  Layers,
  Paintbrush,
  Palette,
  RotateCw,
  Upload,
} from 'lucide-react';
import {
  applyThemePresetToBlocks,
  buildModularKitShowcasePrefab,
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
} from '../engine/modularBuilding';
import {
  BUILDING_THEME_PRESETS,
  getAllModularTextures,
  registerCustomModularTexture,
} from '../scene/modularTextures';
import { ModularBuildingRenderer } from '../scene/ModularBuildingRenderer';
import { detectSoftwareWebGL } from '../scene/glPerf';
import { useLandingStore } from '../store/useLandingStore';

type StudioTool = 'build' | 'paint' | 'interact' | 'erase';
type PrefabId = 'tavern-cottage-2f' | 'modular-kit-showcase' | 'stone-keep-tower' | 'empty';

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

  const handleMove = (e: ThreeEvent<PointerEvent>) => {
    if (tool !== 'build') return;
    e.stopPropagation();
    const gx = Math.round(e.point.x / MODULAR_GRID_SIZE);
    const gz = Math.round(e.point.z / MODULAR_GRID_SIZE);
    if (!hoverCell || hoverCell[0] !== gx || hoverCell[1] !== gz) {
      onHoverCell([gx, gz]);
      invalidate();
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (tool !== 'build') return;
    e.stopPropagation();
    const gx = Math.round(e.point.x / MODULAR_GRID_SIZE);
    const gz = Math.round(e.point.z / MODULAR_GRID_SIZE);
    onPlaceCell(gx, gz);
  };

  return (
    <group position={[0, y, 0]}>
      {/* Visible architectural snap grid */}
      <gridHelper args={[24, 12, '#d6a354', '#3b322b']} position={[0, 0.015, 0]} />

      {/* Invisible click/hover catcher for Build tool */}
      {tool === 'build' && (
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

      {/* Translucent placement cursor */}
      {tool === 'build' && hoverCell && (
        <group
          position={[hoverCell[0] * MODULAR_GRID_SIZE, 0.05, hoverCell[1] * MODULAR_GRID_SIZE]}
          rotation={[0, (rotationY * Math.PI) / 180, 0]}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[MODULAR_GRID_SIZE - 0.08, MODULAR_GRID_SIZE - 0.08]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
          {/* Direction arrow pointing toward inner (+Z) face */}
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

  const [prefabId, setPrefabId] = useState<PrefabId>('tavern-cottage-2f');
  const [themeId, setThemeId] = useState<string>('stylized_warm_tavern');
  const [blocks, setBlocks] = useState<ModularBlockInstance[]>(
    () => buildTavernCottagePrefab('stylized_warm_tavern').blocks
  );
  const [tool, setTool] = useState<StudioTool>('paint');
  const [activeBlockType, setActiveBlockType] = useState<ModularBlockType>('mod_wall_solid');
  const [activeFloor, setActiveFloor] = useState<number>(0);
  const [rotationY, setRotationY] = useState<0 | 90 | 180 | 270>(0);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  const [activeTextureId, setActiveTextureId] = useState<string>('brick_warm_tavern');
  const [faceSlot, setFaceSlot] = useState<FaceTargetSlot>('outer');
  const [customTextureVersion, setCustomTextureVersion] = useState(0);
  const [customDataUrls, setCustomDataUrls] = useState<Record<string, string>>({});

  const [hideRoof, setHideRoof] = useState(false);
  const [hideUpperFloor, setHideUpperFloor] = useState(false);
  const [hideGroundFloor, setHideGroundFloor] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [missingMeshy, setMissingMeshy] = useState<string[]>([]);

  const customTexInputRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);

  const allTextures = useMemo(
    () => getAllModularTextures(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customTextureVersion]
  );

  // R key rotates placement block 90 degrees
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

  const handleLoadPrefab = (nextPrefab: PrefabId) => {
    setPrefabId(nextPrefab);
    setSelectedBlockId(null);
    setMissingMeshy([]);
    if (nextPrefab === 'tavern-cottage-2f') {
      const p = buildTavernCottagePrefab(themeId);
      setBlocks(p.blocks);
    } else if (nextPrefab === 'modular-kit-showcase') {
      const p = buildModularKitShowcasePrefab(themeId);
      setBlocks(p.blocks);
    } else if (nextPrefab === 'stone-keep-tower') {
      const p = buildStoneKeepPrefab();
      setThemeId(p.themeId);
      setBlocks(p.blocks);
    } else {
      setBlocks([]);
    }
  };

  const handleApplyTheme = (nextThemeId: string) => {
    setThemeId(nextThemeId);
    setBlocks((prev) => applyThemePresetToBlocks(prev, nextThemeId));
    const label = BUILDING_THEME_PRESETS.find((t) => t.id === nextThemeId)?.label[language];
    setNotice(isAz ? `Stil tətbiq edildi: ${label}` : `Applied theme: ${label}`);
  };

  const handlePlaceAt = (gx: number, gz: number) => {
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
      name: { en: 'Misty Realms Custom Building', az: 'Misty Realms Modulyar Bina' },
      themeId,
      blocks,
      customTextures: customDataUrls,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `misty_building_${prefabId}.json`;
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
          ? `Bina yükləndi (${res.blueprint.blocks.length} blok)`
          : `Loaded blueprint (${res.blueprint.blocks.length} blocks)`
      );
    };
    reader.readAsText(file);
    e.target.value = '';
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
      {/* Single Active WebGL Canvas (frameloop="demand" for 60 FPS desktop efficiency) */}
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
          camera={{ position: [9.5, 8.2, 11.5], fov: 50, near: 0.1, far: 110 }}
        >
          <color attach="background" args={['#1d1714']} />
          <fog attach="fog" args={['#1d1714', 28, 68]} />
          <StudioEnv />
          <StudioInvalidator
            deps={[
              blocks,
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

          <hemisphereLight args={['#ffecd2', '#35261d', 0.82]} />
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
          <pointLight position={[0, 3.2, 0]} intensity={4.8} distance={16} decay={2} color="#ffd08c" />

          <OrbitControls
            makeDefault
            enableDamping={!isSoftwareGl}
            dampingFactor={0.08}
            minDistance={3}
            maxDistance={36}
            maxPolarAngle={Math.PI * 0.49}
            target={[0, 2.2, 0]}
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
        </Canvas>
      </div>

      {/* Top Navigation & Prefab Switcher (no backdrop-filter over WebGL!) */}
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
          <strong>{isAz ? '2-Qatlı Modulyar Bina Studiyası' : '2-Layer Modular Building Studio'}</strong>
          <span>
            {isAz
              ? `${blocks.length} blok · 512×512 Teksturalar + Meshy .GLB Slotları`
              : `${blocks.length} blocks · 512×512 Seamless Textures + Meshy .GLB Slots`}
          </span>
        </div>

        <div className="building-studio-top-actions">
          <button
            type="button"
            className="tavern-dock-btn"
            onClick={() => setActiveView('tavern-preview')}
          >
            <Home size={13} />
            <span>{isAz ? '3D Taverna' : '3D Tavern'}</span>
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

      {/* Left Compact Control Drawer */}
      <aside className="building-studio-sidebar">
        {/* Prefabs */}
        <div className="studio-section">
          <div className="studio-section-title">
            <Box size={13} />
            <span>{isAz ? 'Hazır Bina Şablonları' : 'Starter Prefabs'}</span>
          </div>
          <div className="studio-chip-grid">
            {(
              [
                ['tavern-cottage-2f', isAz ? '2F Taverna Evi' : '2F Tavern House'],
                ['modular-kit-showcase', isAz ? 'Blok Vitrini' : 'Kit Showcase'],
                ['stone-keep-tower', isAz ? 'Daş Qala & Körpü' : 'Stone Keep'],
                ['empty', isAz ? 'Boş Sahə' : 'Empty Plot'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`studio-chip ${prefabId === id ? 'is-active' : ''}`}
                onClick={() => handleLoadPrefab(id)}
              >
                {label}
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
          <div className="studio-tool-row">
            <button
              type="button"
              className={`studio-chip ${tool === 'paint' ? 'is-active' : ''}`}
              onClick={() => setTool('paint')}
            >
              <Paintbrush size={12} />
              <span>{isAz ? 'Boya' : 'Paint'}</span>
            </button>
            <button
              type="button"
              className={`studio-chip ${tool === 'build' ? 'is-active' : ''}`}
              onClick={() => setTool('build')}
            >
              <Hammer size={12} />
              <span>{isAz ? 'Tik' : 'Build'}</span>
            </button>
            <button
              type="button"
              className={`studio-chip ${tool === 'interact' ? 'is-active' : ''}`}
              onClick={() => setTool('interact')}
            >
              <Hand size={12} />
              <span>{isAz ? 'Aç/Qır' : 'State'}</span>
            </button>
            <button
              type="button"
              className={`studio-chip ${tool === 'erase' ? 'is-danger' : ''}`}
              onClick={() => setTool('erase')}
            >
              <Eraser size={12} />
              <span>{isAz ? 'Sil' : 'Erase'}</span>
            </button>
          </div>
        </div>

        {/* 1-Click Theme Presets */}
        <div className="studio-section">
          <div className="studio-section-title">
            <Palette size={13} />
            <span>{isAz ? '1-Klik Bina Stili' : '1-Click Building Theme'}</span>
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

        {/* Tool-specific Panel: PAINT */}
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
                <span>{isAz ? 'Bütün Binaya Vur' : 'Apply to All'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Tool-specific Panel: BUILD */}
        {tool === 'build' && (
          <div className="studio-section">
            <div className="studio-section-title">
              <Box size={13} />
              <span>{isAz ? 'Blok & Mərtəbə Seç' : 'Select Block & Floor'}</span>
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
              <button
                type="button"
                className="studio-mini-pill"
                onClick={() => setRotationY((prev) => (((prev + 90) % 360) as 0 | 90 | 180 | 270))}
              >
                <RotateCw size={11} />
                <span>{rotationY}°</span>
              </button>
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

        {/* Cutaway Visibility */}
        <div className="studio-section">
          <div className="studio-section-title">
            <Layers size={13} />
            <span>{isAz ? 'Mərtəbə Kəsimi (Cutaway)' : 'Floor Cutaway'}</span>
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
      </aside>

      {/* Bottom Notice & Missing-Asset Meshy Recommendation Toast */}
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
