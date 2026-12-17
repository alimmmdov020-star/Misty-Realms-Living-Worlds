import { ChangeEvent, DragEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  ChevronLeft,
  ChevronRight,
  Crown,
  Film,
  Flame,
  Grid3x3,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import {
  SHOWCASE_MODELS,
  ShowcaseCategory,
  ShowcaseModelItem,
  ShowcaseSourceFilter,
  computeMeshyRatioStats,
  filterShowcaseModels,
  getFeaturedReelModels,
  getShowcaseCategoryCounts,
  isOwnMeshyModel,
  stepShowcaseIndex,
} from '../data/meshyShowcaseCatalog';
import {
  MeshyShowcaseStage,
  ShowcaseLightingPreset,
} from '../scene/MeshyShowcaseStage';
import { useLandingStore } from '../store/useLandingStore';

const CATEGORY_TABS: { id: ShowcaseCategory; az: string; en: string }[] = [
  { id: 'all', az: 'Hamısı', en: 'All' },
  { id: 'characters', az: 'Qəhrəman & Bosslar', en: 'Characters & Bosses' },
  { id: 'buildings', az: 'Binalar', en: 'Buildings' },
  { id: 'furniture', az: 'Mebel', en: 'Furniture' },
  { id: 'props', az: 'Rekvizit', en: 'Props & Relics' },
];

const LIGHTING_PRESETS: { id: ShowcaseLightingPreset; az: string; en: string }[] = [
  { id: 'tavern', az: 'Taverna', en: 'Tavern' },
  { id: 'museum', az: 'Muzey', en: 'Studio' },
  { id: 'arcane', az: 'Arkan', en: 'Arcane' },
];

const SPIN_SPEEDS = [0.5, 1, 2];
const VIDEO_TOUR_INTERVAL_MS = 5800;

interface UploadedLocalEntry {
  model: ShowcaseModelItem;
  buffer: ArrayBuffer;
}

function getCategoryFallbackBadge(category: Exclude<ShowcaseCategory, 'all'>): string {
  if (category === 'characters') return '⚔️';
  if (category === 'buildings') return '🏰';
  if (category === 'furniture') return '🪑';
  return '🏺';
}

function formatAnimLabel(clip: string, isAz: boolean): string {
  const lower = clip.toLowerCase();
  if (lower === 'idle') return isAz ? 'Duruş (Idle)' : 'Idle';
  if (lower === 'walk') return isAz ? 'Yeriş (Walk)' : 'Walk';
  if (lower.includes('lunge')) return isAz ? 'Hücum (Lunge)' : 'Attack Lunge';
  if (lower.includes('slash')) return isAz ? 'Zərbə (Slash)' : 'Attack Slash';
  return clip;
}

export function MeshyShowcaseView() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const selectMode = useLandingStore((s) => s.selectMode);
  const setShowTableDetails = useLandingStore((s) => s.setShowTableDetails);
  const isAz = language === 'az';

  const [category, setCategory] = useState<ShowcaseCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<ShowcaseSourceFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(SHOWCASE_MODELS[0].id);

  const [autoSpin, setAutoSpin] = useState(true);
  const [spinSpeed, setSpinSpeed] = useState(1);
  const [wireframe, setWireframe] = useState(false);
  const [lightingPreset, setLightingPreset] = useState<ShowcaseLightingPreset>('tavern');
  const [activeAnimation, setActiveAnimation] = useState<string | null>(null);
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [modelLoading, setModelLoading] = useState(false);

  // Auto-Tour / Broadcast Video Recording Mode (for Meshy Sponsor Track X video)
  const [videoMode, setVideoMode] = useState(false);
  const [tourPaused, setTourPaused] = useState(false);
  const [tourProgressKey, setTourProgressKey] = useState(0);

  // Local uploaded .glb preview models
  const [localUploads, setLocalUploads] = useState<UploadedLocalEntry[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);

  const allModels = useMemo(
    () => [...localUploads.map((u) => u.model), ...SHOWCASE_MODELS],
    [localUploads]
  );

  const categoryCounts = useMemo(
    () => getShowcaseCategoryCounts(allModels),
    [allModels]
  );

  const ratioStats = useMemo(
    () => computeMeshyRatioStats(SHOWCASE_MODELS),
    []
  );

  const filteredModels = useMemo(
    () => filterShowcaseModels(allModels, category, searchQuery, false, sourceFilter),
    [allModels, category, searchQuery, sourceFilter]
  );

  const videoTourList = useMemo(() => {
    if (category !== 'all' && filteredModels.length > 0) return filteredModels;
    return getFeaturedReelModels(allModels);
  }, [category, filteredModels, allModels]);

  const activeList = videoMode ? videoTourList : filteredModels;

  const activeIndex = useMemo(() => {
    const idx = activeList.findIndex((m) => m.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [activeList, selectedId]);

  const activeModel = activeList[activeIndex] ?? allModels[0];

  const activeLocalEntry = useMemo(
    () => localUploads.find((u) => u.model.id === activeModel.id) ?? null,
    [localUploads, activeModel.id]
  );

  // Keep selectedId synchronized when category/search changes
  useEffect(() => {
    if (activeList.length > 0 && !activeList.some((m) => m.id === selectedId)) {
      setSelectedId(activeList[0].id);
    }
  }, [activeList, selectedId]);

  // Default animation when switching to a rigged model
  useEffect(() => {
    if (activeModel.animClips && activeModel.animClips.length > 0) {
      const preferred = videoMode
        ? activeModel.animClips.find((c) => c.toLowerCase().includes('attack')) ??
          activeModel.animClips[0]
        : activeModel.animClips[0];
      setActiveAnimation(preferred);
    } else {
      setActiveAnimation(null);
    }
  }, [activeModel.id, activeModel.animClips, videoMode]);

  // Scroll active filmstrip card gently into view
  useEffect(() => {
    if (!videoMode && activeThumbRef.current) {
      activeThumbRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeModel.id, videoMode]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3400);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const stepModel = useCallback(
    (delta: number) => {
      if (activeList.length === 0) return;
      const nextIdx = stepShowcaseIndex(activeIndex, delta, activeList.length);
      setSelectedId(activeList[nextIdx].id);
      setTourProgressKey((k) => k + 1);
    },
    [activeIndex, activeList]
  );

  // Auto-Tour timer during Video Mode
  useEffect(() => {
    if (!videoMode || tourPaused || activeList.length <= 1) return;
    const timer = window.setInterval(() => {
      stepModel(1);
    }, VIDEO_TOUR_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [videoMode, tourPaused, activeList.length, stepModel]);

  // Keyboard shortcuts (← / → step, Space toggle spin, V video mode, Esc exit video mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape' && videoMode) {
        setVideoMode(false);
        setTourPaused(false);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepModel(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepModel(-1);
      } else if (e.key === ' ') {
        e.preventDefault();
        if (videoMode) {
          setTourPaused((p) => !p);
        } else {
          setAutoSpin((s) => !s);
        }
      } else if (e.key.toLowerCase() === 'v') {
        setVideoMode((prev) => {
          const next = !prev;
          if (next) {
            setAutoSpin(true);
            setSpinSpeed(1);
            setTourPaused(false);
            setTourProgressKey((k) => k + 1);
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepModel, videoMode]);

  const handleLoadLocalGlbFile = useCallback(
    async (file: File) => {
      if (!file.name.toLowerCase().endsWith('.glb')) {
        setToastMsg(
          isAz ? 'Zəhmət olmasa yalnız .glb faylı seçin' : 'Please select a .glb file'
        );
        return;
      }
      const buffer = await file.arrayBuffer();
      const cleanName = file.name.replace(/\.glb$/i, '').replace(/[_-]+/g, ' ');
      const id = `local-${Date.now()}`;
      const newEntry: UploadedLocalEntry = {
        buffer,
        model: {
          id,
          glbUrl: `./models/local/${file.name}`,
          category: 'characters',
          source: 'local_upload',
          targetHeightMeters: 2.0,
          cameraDistance: 4.2,
          featuredInReel: true,
          name: {
            az: cleanName,
            en: cleanName,
          },
          subtitle: {
            az: 'Kompüterdən canlı 360° önizləmə üçün yüklənmiş .GLB modeli',
            en: 'Local .GLB model loaded for live 360° turntable inspection',
          },
          pipelineTag: {
            az: 'Yerli .GLB · Yeni',
            en: 'Local .GLB · Preview',
          },
        },
      };

      setLocalUploads((prev) => [newEntry, ...prev]);
      setCategory('all');
      setSourceFilter('all');
      setSearchQuery('');
      setSelectedId(id);
      setToastMsg(
        isAz
          ? `✨ "${cleanName}" 360° səhnəyə yükləndi!`
          : `✨ Loaded "${cleanName}" onto the 360° turntable!`
      );
    },
    [isAz]
  );

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleLoadLocalGlbFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleLoadLocalGlbFile(file);
    }
  };

  const handleDiscoveredLocalClips = useCallback(
    (clips: string[]) => {
      if (!activeLocalEntry || clips.length === 0) return;
      setLocalUploads((prev) =>
        prev.map((entry) =>
          entry.model.id === activeLocalEntry.model.id
            ? {
                ...entry,
                model: {
                  ...entry.model,
                  rigged: true,
                  animClips: clips,
                },
              }
            : entry
        )
      );
      setActiveAnimation((curr) => curr ?? clips[0]);
    },
    [activeLocalEntry]
  );

  const startVideoMode = () => {
    setVideoMode(true);
    setAutoSpin(true);
    setSpinSpeed(1);
    setTourPaused(false);
    setWireframe(false);
    setTourProgressKey((k) => k + 1);
  };

  const formattedCounter = `${String(activeIndex + 1).padStart(2, '0')} / ${String(
    Math.max(activeList.length, 1)
  ).padStart(2, '0')}`;

  return (
    <div
      className={`showcase-shell ${videoMode ? 'is-video-mode' : ''} ${dragOver ? 'is-drag-over' : ''}`}
      data-testid="meshy-showcase-view"
      data-active-model={activeModel.id}
      data-video-mode={videoMode ? 'on' : 'off'}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      {/* Hidden local .glb upload input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb"
        className="showcase-hidden-input"
        onChange={handleFileInputChange}
        aria-label={isAz ? 'Yerli GLB faylı seç' : 'Choose local GLB file'}
      />

      {/* Full-Viewport 360° Three.js Turntable Stage */}
      <MeshyShowcaseStage
        model={activeModel}
        localGlbBuffer={activeLocalEntry?.buffer ?? null}
        onDiscoveredClips={handleDiscoveredLocalClips}
        autoSpin={autoSpin}
        spinSpeed={spinSpeed}
        activeAnimation={activeAnimation}
        wireframe={wireframe}
        lightingPreset={lightingPreset}
        cameraResetNonce={cameraResetNonce}
        onLoadingChange={setModelLoading}
      />

      {/* Drag-Drop Overlay Indicator */}
      {dragOver && (
        <div className="showcase-drop-curtain" aria-hidden="true">
          <div className="showcase-drop-box">
            <Upload size={28} />
            <strong>
              {isAz ? 'Yeni .GLB modelini bura burax' : 'Drop your .GLB model here'}
            </strong>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* NORMAL STUDIO MODE OVERLAY                                            */}
      {/* ===================================================================== */}
      {!videoMode && (
        <div className="showcase-hud-layer">
          {/* Top Navigation & Category Bar */}
          <header className="showcase-topbar">
            <div className="showcase-topbar-left">
              <button
                type="button"
                className="showcase-back-btn"
                onClick={() => {
                  selectMode(null);
                  setShowTableDetails(false);
                  setActiveView('landing');
                }}
              >
                <ArrowLeft size={15} />
                <span>{isAz ? 'Lobbiyə Qayıt' : 'Back to Tavern'}</span>
              </button>

              <div className="showcase-brand-badge">
                <Flame size={15} className="showcase-brand-icon" />
                <div>
                  <strong>{isAz ? '3D Vitrin · Meshy Studio' : '3D Showcase · Meshy Studio'}</strong>
                  <span className="showcase-ratio-sub">
                    Meshy: {ratioStats.meshyPercent}% ({ratioStats.meshyCount}/{ratioStats.total}) · ★{' '}
                    {ratioStats.ownMeshyCount} {isAz ? 'Öz İstehsalımız' : 'Own Originals'}
                  </span>
                </div>
              </div>
            </div>

            <nav className="showcase-category-tabs" aria-label="3D Model Categories">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`showcase-cat-tab ${category === tab.id ? 'is-active' : ''}`}
                  onClick={() => setCategory(tab.id)}
                >
                  <span>{isAz ? tab.az : tab.en}</span>
                  <span className="showcase-cat-count">{categoryCounts[tab.id]}</span>
                </button>
              ))}
            </nav>

            <div className="showcase-topbar-right">
              <button
                type="button"
                className="showcase-action-btn"
                onClick={() => fileInputRef.current?.click()}
                title={
                  isAz
                    ? 'Kompüterdən yeni .GLB karakter və ya əşya yükləyib 360° bax'
                    : 'Preview any local .GLB file on the 360° turntable'
                }
              >
                <Upload size={14} />
                <span>{isAz ? '+ .GLB Bax' : '+ Load .GLB'}</span>
              </button>

              <button
                type="button"
                className="showcase-video-cta"
                onClick={startVideoMode}
                title={
                  isAz
                    ? 'X / Twitter Meshy videosu üçün təmiz Auto-Tour rejimi (V)'
                    : 'Launch clean Auto-Tour Broadcast Mode for X/Twitter recording (V)'
                }
              >
                <Film size={14} />
                <span>{isAz ? 'Video Rejimi' : 'Video Mode'}</span>
              </button>

              <button
                type="button"
                className="showcase-lang-toggle"
                onClick={() => setLanguage(isAz ? 'en' : 'az')}
                aria-label="Switch Language"
              >
                {isAz ? 'AZ' : 'EN'}
              </button>
            </div>
          </header>

          {/* Left / Right Large Sequential Stepper Arrows */}
          <button
            type="button"
            className="showcase-side-arrow is-left"
            onClick={() => stepModel(-1)}
            aria-label={isAz ? 'Əvvəlki 3D Model' : 'Previous 3D Model'}
          >
            <ChevronLeft size={24} />
          </button>

          <button
            type="button"
            className="showcase-side-arrow is-right"
            onClick={() => stepModel(1)}
            aria-label={isAz ? 'Növbəti 3D Model' : 'Next 3D Model'}
          >
            <ChevronRight size={24} />
          </button>

          {/* Left Compact Info & Turntable Controls Card */}
          <aside className="showcase-info-panel">
            <div className="showcase-info-meta">
              <span className={`showcase-source-tag source-${activeModel.source}`}>
                <Sparkles size={11} />
                <span>{isAz ? activeModel.pipelineTag.az : activeModel.pipelineTag.en}</span>
              </span>
              <span className="showcase-counter" data-testid="showcase-counter">
                {formattedCounter}
              </span>
            </div>

            <h1 className="showcase-model-title" data-testid="showcase-model-title">
              {isAz ? activeModel.name.az : activeModel.name.en}
            </h1>
            <p className="showcase-model-subtitle">
              {isAz ? activeModel.subtitle.az : activeModel.subtitle.en}
            </p>

            {/* Special Attribution / Signature Note for Our Own Meshy Creations vs Community CC0 */}
            {isOwnMeshyModel(activeModel) ? (
              <div className="showcase-own-note" data-testid="showcase-own-signature">
                <Crown size={13} className="showcase-own-note-icon" />
                <div>
                  <strong>
                    {isAz ? 'Misty Realms Orijinal · Öz İstehsalımız' : 'Misty Realms Original · Forged By Us'}
                  </strong>
                  <span>
                    {isAz
                      ? 'Özəl konsept dizaynımızdan Meshy AI ilə hazırlanıb.'
                      : 'Custom-forged exclusively for Misty Realms via Meshy AI.'}
                  </span>
                </div>
              </div>
            ) : activeModel.source === 'meshy_community' ? (
              <div className="showcase-community-note">
                <Award size={12} />
                <span>
                  {isAz
                    ? 'Meshy AI İcma Kitabxanası · Pulsuz CC0 / CC-BY lisenziyalı model'
                    : 'Meshy AI Community Library · Free CC0 / CC-BY licensed asset'}
                </span>
              </div>
            ) : null}

            {modelLoading && (
              <div className="showcase-loading-note">
                {isAz ? '3D mesh yüklənir...' : 'Streaming 3D mesh...'}
              </div>
            )}

            {/* Rigged Animation Controls */}
            {activeModel.animClips && activeModel.animClips.length > 0 && (
              <div className="showcase-anim-block" data-testid="showcase-anim-controls">
                <div className="showcase-control-label">
                  {isAz ? 'Canlı Skelet Animasiyası' : 'Live Skeletal Animations'}
                </div>
                <div className="showcase-anim-row">
                  {activeModel.animClips.map((clip) => (
                    <button
                      key={clip}
                      type="button"
                      className={`showcase-chip-btn ${activeAnimation === clip ? 'is-active' : ''}`}
                      onClick={() => setActiveAnimation(clip)}
                    >
                      {formatAnimLabel(clip, isAz)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Turntable Spin & Inspection Controls */}
            <div className="showcase-controls-grid">
              <div className="showcase-control-row">
                <button
                  type="button"
                  className={`showcase-chip-btn ${autoSpin ? 'is-active' : ''}`}
                  onClick={() => setAutoSpin((s) => !s)}
                >
                  {autoSpin ? <Pause size={12} /> : <Play size={12} />}
                  <span>{autoSpin ? (isAz ? '360° Fırlanır' : '360° Spin') : isAz ? 'Dayandırılıb' : 'Paused'}</span>
                </button>

                <div className="showcase-speed-group" role="group" aria-label="Spin Speed">
                  {SPIN_SPEEDS.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      className={`showcase-mini-btn ${spinSpeed === spd ? 'is-active' : ''}`}
                      onClick={() => {
                        setSpinSpeed(spd);
                        setAutoSpin(true);
                      }}
                    >
                      {spd}×
                    </button>
                  ))}
                </div>
              </div>

              <div className="showcase-control-row">
                <div className="showcase-light-group" role="group" aria-label="Studio Lighting">
                  <Sun size={12} className="showcase-light-icon" />
                  {LIGHTING_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`showcase-mini-btn ${lightingPreset === preset.id ? 'is-active' : ''}`}
                      onClick={() => setLightingPreset(preset.id)}
                    >
                      {isAz ? preset.az : preset.en}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className={`showcase-mini-btn ${wireframe ? 'is-active' : ''}`}
                  onClick={() => setWireframe((w) => !w)}
                  title={isAz ? '3D Setka / Topologiya Görünüşü' : 'Toggle 3D Wireframe Mesh'}
                >
                  <Grid3x3 size={12} />
                </button>

                <button
                  type="button"
                  className="showcase-mini-btn"
                  onClick={() => setCameraResetNonce((n) => n + 1)}
                  title={isAz ? 'Kameranı Sıfırla' : 'Reset Camera'}
                  aria-label={isAz ? 'Kameranı Sıfırla' : 'Reset Camera'}
                >
                  <RotateCcw size={12} />
                </button>
              </div>
            </div>
          </aside>

          {/* Right Corner Concept -> 3D Comparison Card */}
          {activeModel.conceptThumbUrl && (
            <div className="showcase-concept-card" data-testid="showcase-concept-card">
              <div className="showcase-concept-head">
                <span>{isAz ? '2D Konsept → Meshy 3D' : '2D Concept → Meshy 3D'}</span>
              </div>
              <div className="showcase-concept-img-wrap">
                <img
                  src={activeModel.conceptThumbUrl}
                  alt={isAz ? activeModel.name.az : activeModel.name.en}
                />
              </div>
            </div>
          )}

          {/* Toast Notification */}
          {toastMsg && (
            <div className="showcase-toast" role="status">
              {toastMsg}
            </div>
          )}

          {/* Bottom Sequential Filmstrip Carousel */}
          <section className="showcase-carousel-dock" aria-label="3D Model Library Strip">
            <div className="showcase-carousel-toolbar">
              <div className="showcase-search-wrap">
                <Search size={13} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAz ? 'Model, boss və ya əşya axtar...' : 'Search models, bosses, props...'}
                  aria-label={isAz ? 'Model axtar' : 'Search 3D models'}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="showcase-clear-search"
                    onClick={() => setSearchQuery('')}
                    aria-label={isAz ? 'Axtarışı təmizlə' : 'Clear search'}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <div className="showcase-toolbar-right">
                <div className="showcase-source-filters" role="group" aria-label="Asset Source Filter">
                  <button
                    type="button"
                    className={`showcase-chip-btn is-own-filter ${sourceFilter === 'meshy_own' ? 'is-active' : ''}`}
                    onClick={() =>
                      setSourceFilter((cur) => (cur === 'meshy_own' ? 'all' : 'meshy_own'))
                    }
                    data-testid="filter-own-originals"
                  >
                    <Crown size={12} />
                    <span>
                      {isAz
                        ? `Öz Hazırladıqlarımız (${ratioStats.ownMeshyCount})`
                        : `Our Originals (${ratioStats.ownMeshyCount})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`showcase-chip-btn ${sourceFilter === 'meshy_community' ? 'is-active' : ''}`}
                    onClick={() =>
                      setSourceFilter((cur) => (cur === 'meshy_community' ? 'all' : 'meshy_community'))
                    }
                  >
                    <Award size={12} />
                    <span>
                      {isAz
                        ? `Meshy İcma (${ratioStats.communityMeshyCount})`
                        : `Community (${ratioStats.communityMeshyCount})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`showcase-chip-btn ${sourceFilter === 'meshy' ? 'is-active' : ''}`}
                    onClick={() =>
                      setSourceFilter((cur) => (cur === 'meshy' ? 'all' : 'meshy'))
                    }
                  >
                    <Sparkles size={12} />
                    <span>{isAz ? 'Bütün Meshy' : 'All Meshy'}</span>
                  </button>
                </div>

                <span className="showcase-kbd-hint">
                  {isAz ? '← → Keç · Space Fırlat · V Video' : '← → Step · Space Spin · V Video'}
                </span>
              </div>
            </div>

            {activeList.length === 0 ? (
              <div className="showcase-empty-strip">
                {isAz ? 'Axtarışa uyğun 3D model tapılmadı.' : 'No 3D models match your filter.'}
              </div>
            ) : (
              <div className="showcase-filmstrip" data-testid="showcase-filmstrip">
                {activeList.map((item) => {
                  const isActive = item.id === activeModel.id;
                  return (
                    <button
                      key={item.id}
                      ref={isActive ? activeThumbRef : null}
                      type="button"
                      className={`showcase-thumb-card ${isActive ? 'is-active' : ''} ${
                        isOwnMeshyModel(item) ? 'is-own-creation' : ''
                      }`}
                      onClick={() => setSelectedId(item.id)}
                    >
                      <div className="showcase-thumb-visual">
                        {item.conceptThumbUrl ? (
                          <img
                            src={item.conceptThumbUrl}
                            alt={isAz ? item.name.az : item.name.en}
                            loading="lazy"
                          />
                        ) : (
                          <div className={`showcase-thumb-fallback cat-${item.category}`}>
                            <span className="showcase-thumb-emoji">
                              {getCategoryFallbackBadge(item.category)}
                            </span>
                            <span className="showcase-thumb-ext">GLB</span>
                          </div>
                        )}

                        {isOwnMeshyModel(item) && (
                          <span className="showcase-own-badge">
                            ★ {isAz ? 'ÖZ' : 'OWN'}
                          </span>
                        )}
                        {item.rigged && <span className="showcase-rig-badge">RIG</span>}
                      </div>
                      <span className="showcase-thumb-name">
                        {isAz ? item.name.az : item.name.en}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* CINEMATIC AUTO-TOUR / X VIDEO RECORDING OVERLAY                       */}
      {/* ===================================================================== */}
      {videoMode && (
        <div className="showcase-video-overlay" data-testid="showcase-video-overlay">
          {/* Top-right discreet exit & pause controls */}
          <div className="showcase-video-top-controls">
            <button
              type="button"
              className="showcase-video-ghost-btn"
              onClick={() => setTourPaused((p) => !p)}
            >
              {tourPaused ? <Play size={13} /> : <Pause size={13} />}
              <span>{tourPaused ? (isAz ? 'Davam Et' : 'Resume') : isAz ? 'Fasilə' : 'Pause'}</span>
            </button>

            <button
              type="button"
              className="showcase-video-ghost-btn"
              onClick={() => stepModel(1)}
            >
              <span>{isAz ? 'Növbəti' : 'Next'}</span>
              <ChevronRight size={13} />
            </button>

            <button
              type="button"
              className="showcase-video-ghost-btn is-exit"
              onClick={() => {
                setVideoMode(false);
                setTourPaused(false);
              }}
            >
              <X size={13} />
              <span>{isAz ? 'Video Rejimindən Çıx (Esc)' : 'Exit Video Mode (Esc)'}</span>
            </button>
          </div>

          {/* Broadcast Lower-Third Banner */}
          <div className="showcase-broadcast-lowerthird">
            {activeModel.conceptThumbUrl && (
              <div className="broadcast-concept-thumb">
                <img
                  src={activeModel.conceptThumbUrl}
                  alt={isAz ? activeModel.name.az : activeModel.name.en}
                />
                <span>{isAz ? 'KONSEPT' : 'CONCEPT'}</span>
              </div>
            )}

            <div className="broadcast-meta-col">
              <div className="broadcast-eyebrow">
                <Flame size={13} />
                <span>MISTY REALMS · MADE WITH MESHY AI</span>
                {isOwnMeshyModel(activeModel) && (
                  <span className="broadcast-own-pill">
                    ★ {isAz ? 'ÖZ İSTEHSALIMIZ' : 'ORIGINAL'}
                  </span>
                )}
                <span className="broadcast-pill-count">{formattedCounter}</span>
              </div>
              <h2 className="broadcast-title">
                {isAz ? activeModel.name.az : activeModel.name.en}
              </h2>
              <p className="broadcast-sub">
                {isAz ? activeModel.pipelineTag.az : activeModel.pipelineTag.en}
                {' · '}
                {isAz ? activeModel.subtitle.az : activeModel.subtitle.en}
              </p>

              {/* Progress Bar for current Auto-Tour slide */}
              <div className="broadcast-progress-track" aria-hidden="true">
                <div
                  key={`${tourProgressKey}-${activeModel.id}-${tourPaused ? 'p' : 'r'}`}
                  className={`broadcast-progress-fill ${tourPaused ? 'is-paused' : ''}`}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
