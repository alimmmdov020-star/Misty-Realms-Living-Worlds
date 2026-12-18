import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Box,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  DoorOpen,
  Eye,
  EyeOff,
  Flame,
  Footprints,
  Globe,
  Home,
  Info,
  Layers,
  Moon,
  Move,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  ScrollText,
  Sliders,
  Sparkles,
  Sun,
  Swords,
  Trash2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { useSoundSettings } from '../audio/soundEngine';
import { translations } from '../i18n/translations';
import {
  CATALOG_FALLBACK_BADGES,
  resolveAssetThumbnail,
} from '../data/assetThumbnails';
import {
  GameModeId,
  LobbyCameraAngle,
  useLandingStore,
} from '../store/useLandingStore';
import {
  ADDABLE_TAVERN_CATALOG,
  AddableCatalogEntry,
  useTavernLayoutStore,
} from '../store/useTavernLayoutStore';
import { useTableSettingsStore } from '../store/useTableSettingsStore';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { TavernSceneCanvas } from '../scene/TavernSceneCanvas';
import { TableSettingsDrawer } from './TableSettingsDrawer';
import { ModeInfoOverlay } from './ModeInfoOverlay';

const MODE_ORDER: GameModeId[] = ['story-cards', 'figurine-map', 'living-world'];

const CAMERA_ANGLES: { id: LobbyCameraAngle; az: string; en: string }[] = [
  { id: 'overview', az: 'Ümumi', en: 'Overview' },
  { id: 'hearth', az: 'Kamin', en: 'Hearth' },
  { id: 'bar', az: 'Bar', en: 'Bar' },
  { id: 'balcony', az: 'Balkon', en: 'Balcony' },
];

type CatalogFilterTab = 'all' | 'furniture' | 'props' | 'miniatures';

function classifyCatalogEntry(entry: AddableCatalogEntry): Exclude<CatalogFilterTab, 'all'> {
  if (entry.key.startsWith('fig-') || entry.key.startsWith('boss-') || entry.key.startsWith('enemy-')) {
    return 'miniatures';
  }
  if (
    [
      'round-table',
      'long-table',
      'chair',
      'dm-throne',
      'bar-counter',
      'fireplace',
      'bed',
      'backbar-shelf',
      'bar-stool',
      'alchemist-bench',
      'herbal-stand',
    ].includes(entry.key)
  ) {
    return 'furniture';
  }
  return 'props';
}

function ModeIcon({ id, size = 16 }: { id: GameModeId; size?: number }) {
  if (id === 'story-cards') return <ScrollText size={size} />;
  if (id === 'figurine-map') return <Swords size={size} />;
  return <Wand2 size={size} />;
}

export function StickyNavbar() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const lobbyStage = useLandingStore((s) => s.lobbyStage);
  const setLobbyStage = useLandingStore((s) => s.setLobbyStage);
  const tavernTimeOfDay = useLandingStore((s) => s.tavernTimeOfDay);
  const toggleTavernTimeOfDay = useLandingStore((s) => s.toggleTavernTimeOfDay);
  const setCameraAngle = useLandingStore((s) => s.setCameraAngle);
  const selectMode = useLandingStore((s) => s.selectMode);
  const setShowTableDetails = useLandingStore((s) => s.setShowTableDetails);
  const showPlayPicker = useLandingStore((s) => s.showPlayPicker);
  const setShowPlayPicker = useLandingStore((s) => s.setShowPlayPicker);
  const hasSeenTour = useLandingStore((s) => s.hasSeenTour);
  const tourStep = useLandingStore((s) => s.tourStep);
  const startModeTour = useLandingStore((s) => s.startModeTour);
  const setShowRoadmapModal = useLandingStore((s) => s.setShowRoadmapModal);
  const setWalkMode = useLandingStore((s) => s.setWalkMode);
  const setFrontDoorsOpen = useTavernLayoutStore((s) => s.setFrontDoorsOpen);
  const setEditMode = useTavernLayoutStore((s) => s.setEditMode);
  const { muted, toggleMute } = useSoundSettings();
  const t = translations[language];
  const isAz = language === 'az';

  const handleSmartEnterGame = () => {
    setEditMode(false);
    setWalkMode(false);
    if (lobbyStage === 'exterior') {
      setFrontDoorsOpen(true);
      window.setTimeout(() => {
        setLobbyStage('interior');
        if (!hasSeenTour) {
          startModeTour();
        } else {
          setCameraAngle('overview');
          selectMode(null);
          setShowPlayPicker(true);
        }
      }, 220);
      return;
    }

    // First-time visitor: run the 1-time 3-table interactive guided tour (Masa I → II → III)!
    if (!hasSeenTour && tourStep === null) {
      startModeTour();
      return;
    }

    // Returning visitor: show all 3 tables cleanly in the 3D tavern with floating pins!
    setCameraAngle('overview');
    selectMode(null);
    setShowTableDetails(false);
    setShowPlayPicker(!showPlayPicker);
  };

  return (
    <header className="sticky-navbar">
      <div className="navbar-inner">
        <div className="brand-lockup">
          <div className="brand-emblem">
            <Flame size={18} />
          </div>
          <div>
            <div className="brand-title-row">
              <span className="brand-title">{t.brandTitle}</span>
              <span className="brand-divider">·</span>
              <span className="brand-subtitle">{t.brandSubtitle}</span>
            </div>
          </div>
        </div>

        <div className="topbar-controls">
          <button
            type="button"
            className="nav-pill-btn nav-pill-showcase"
            onClick={() => setActiveView('meshy-showcase')}
          >
            <Box size={14} />
            <span>{isAz ? '3D Vitrin' : '3D Showcase'}</span>
          </button>

          <button
            type="button"
            className="nav-pill-btn nav-pill-roadmap"
            onClick={() => setShowRoadmapModal(true)}
            data-testid="open-roadmap-btn"
          >
            <Compass size={14} />
            <span>{isAz ? 'Yol Xəritəsi' : 'Roadmap'}</span>
          </button>

          <button
            type="button"
            className="nav-pill-btn"
            onClick={toggleTavernTimeOfDay}
            title={
              tavernTimeOfDay === 'day'
                ? isAz
                  ? 'Gecə işıqlandırmasına keç'
                  : 'Switch to Nighttime lighting'
                : isAz
                  ? 'Gündüz işıqlandırmasına keç'
                  : 'Switch to Daytime lighting'
            }
            data-testid="tavern-day-night-toggle"
          >
            {tavernTimeOfDay === 'day' ? <Sun size={14} /> : <Moon size={14} />}
            <span>
              {tavernTimeOfDay === 'day'
                ? isAz
                  ? 'Gündüz'
                  : 'Day'
                : isAz
                  ? 'Gecə'
                  : 'Night'}
            </span>
          </button>

          <button
            type="button"
            className="nav-pill-btn"
            onClick={toggleMute}
            title={muted ? (isAz ? 'Səsi aç' : 'Unmute audio') : isAz ? 'Səsi bağla' : 'Mute audio'}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>

          <div className="lang-switch" role="group" aria-label="Language Switcher">
            <Globe size={14} className="lang-globe" />
            <button
              type="button"
              className={`lang-btn ${language === 'en' ? 'is-active' : ''}`}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
            <button
              type="button"
              className={`lang-btn ${language === 'az' ? 'is-active' : ''}`}
              onClick={() => setLanguage('az')}
            >
              AZ
            </button>
          </div>

          <button
            type="button"
            className={`enter-world-cta ${showPlayPicker ? 'is-active' : ''}`}
            onClick={handleSmartEnterGame}
            data-testid="play-cta-btn"
          >
            <Play size={14} />
            <span>
              {lobbyStage === 'exterior'
                ? isAz
                  ? 'İçəri Gir'
                  : 'Enter Tavern'
                : isAz
                  ? 'Oyna'
                  : 'Play'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function HeroTavernSection() {
  const language = useLandingStore((s) => s.language);
  const lobbyStage = useLandingStore((s) => s.lobbyStage);
  const setLobbyStage = useLandingStore((s) => s.setLobbyStage);
  const cameraAngle = useLandingStore((s) => s.cameraAngle);
  const setCameraAngle = useLandingStore((s) => s.setCameraAngle);
  const resetCamera = useLandingStore((s) => s.resetCamera);
  const hideLobbyHud = useLandingStore((s) => s.hideLobbyHud);
  const setHideLobbyHud = useLandingStore((s) => s.setHideLobbyHud);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const selectMode = useLandingStore((s) => s.selectMode);
  const showTableDetails = useLandingStore((s) => s.showTableDetails);
  const setShowTableDetails = useLandingStore((s) => s.setShowTableDetails);
  const showPlayPicker = useLandingStore((s) => s.showPlayPicker);
  const setShowPlayPicker = useLandingStore((s) => s.setShowPlayPicker);
  const activeInfoMode = useLandingStore((s) => s.activeInfoMode);
  const setActiveInfoMode = useLandingStore((s) => s.setActiveInfoMode);
  const tourStep = useLandingStore((s) => s.tourStep);
  const hasSeenTour = useLandingStore((s) => s.hasSeenTour);
  const startModeTour = useLandingStore((s) => s.startModeTour);
  const finishModeTour = useLandingStore((s) => s.finishModeTour);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);
  const setTablePlayStyle = useLandingStore((s) => s.setTablePlayStyle);
  const setCustomDieSides = useLandingStore((s) => s.setCustomDieSides);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const lobbyCutaway = useLandingStore((s) => s.lobbyCutaway);
  const toggleLobbyCutaway = useLandingStore((s) => s.toggleLobbyCutaway);
  const walkMode = useLandingStore((s) => s.walkMode);
  const setWalkMode = useLandingStore((s) => s.setWalkMode);

  const table1 = useTableSettingsStore((s) => s.table1);
  const setActiveRoleView = useGameEngineStore((s) => s.setActiveRoleView);

  const editMode = useTavernLayoutStore((s) => s.editMode);
  const setEditMode = useTavernLayoutStore((s) => s.setEditMode);
  const items = useTavernLayoutStore((s) => s.items);
  const selectedItemId = useTavernLayoutStore((s) => s.selectedItemId);
  const rotateItem = useTavernLayoutStore((s) => s.rotateItem);
  const setItemElevation = useTavernLayoutStore((s) => s.setItemElevation);
  const duplicateItem = useTavernLayoutStore((s) => s.duplicateItem);
  const deleteItem = useTavernLayoutStore((s) => s.deleteItem);
  const showAddCatalog = useTavernLayoutStore((s) => s.showAddCatalog);
  const setShowAddCatalog = useTavernLayoutStore((s) => s.setShowAddCatalog);
  const addItemFromCatalog = useTavernLayoutStore((s) => s.addItemFromCatalog);
  const resetDefaultLayout = useTavernLayoutStore((s) => s.resetDefaultLayout);
  const setFrontDoorsOpen = useTavernLayoutStore((s) => s.setFrontDoorsOpen);

  const [doorTransitioning, setDoorTransitioning] = useState(false);
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilterTab>('all');
  const [lobbyToast, setLobbyToast] = useState<string | null>(null);

  const t = translations[language];
  const isAz = language === 'az';
  const isExterior = lobbyStage === 'exterior';
  const stepFocusedTable = (delta: -1 | 1) => {
    if (!selectedMode) {
      selectMode(MODE_ORDER[0]);
      return;
    }
    const idx = MODE_ORDER.indexOf(selectedMode);
    const nextIdx = (idx + delta + MODE_ORDER.length) % MODE_ORDER.length;
    selectMode(MODE_ORDER[nextIdx]);
  };

  // Keyboard Left / Right arrow smooth glide between the 3 tables when focused
  useEffect(() => {
    if (lobbyStage !== 'interior' || !selectedMode || editMode || walkMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepFocusedTable(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepFocusedTable(1);
      } else if (e.key === 'Escape') {
        selectMode(null);
        setCameraAngle('overview');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lobbyStage, selectedMode, editMode, walkMode]);

  const activeModeInfo = selectedMode ? t.modes[selectedMode] : null;
  const selectedItem = selectedItemId ? items.find((it) => it.id === selectedItemId) ?? null : null;

  const filteredCatalog = ADDABLE_TAVERN_CATALOG.filter(
    (entry) => catalogFilter === 'all' || classifyCatalogEntry(entry) === catalogFilter
  );

  useEffect(() => {
    if (!lobbyToast) return;
    const timer = window.setTimeout(() => setLobbyToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [lobbyToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        setHideLobbyHud(!hideLobbyHud);
        return;
      }

      if (e.key !== 'Escape') return;
      if (walkMode) {
        setWalkMode(false);
      } else if (showAddCatalog) {
        setShowAddCatalog(false);
      } else if (editMode) {
        setEditMode(false);
      } else if (tourStep !== null) {
        finishModeTour(true);
      } else if (activeInfoMode) {
        setActiveInfoMode(null);
      } else if (showPlayPicker) {
        setShowPlayPicker(false);
      } else if (showTableDetails) {
        setShowTableDetails(false);
      } else if (selectedMode) {
        selectMode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hideLobbyHud,
    setHideLobbyHud,
    walkMode,
    setWalkMode,
    editMode,
    setEditMode,
    selectedMode,
    selectMode,
    showTableDetails,
    setShowTableDetails,
    showPlayPicker,
    setShowPlayPicker,
    showAddCatalog,
    setShowAddCatalog,
    activeInfoMode,
    setActiveInfoMode,
    tourStep,
    finishModeTour,
  ]);

  const triggerDoorTransition = (targetStage: 'interior' | 'exterior') => {
    if (targetStage === lobbyStage) return;
    if (targetStage === 'exterior') {
      setEditMode(false);
      setWalkMode(false);
    }
    setDoorTransitioning(true);
    window.setTimeout(() => {
      setLobbyStage(targetStage);
    }, 220);
    window.setTimeout(() => {
      setDoorTransitioning(false);
    }, 560);
  };

  const handleEnterThroughDoors = () => {
    setFrontDoorsOpen(true);
    window.setTimeout(() => {
      triggerDoorTransition('interior');
      if (!hasSeenTour) {
        startModeTour();
      } else {
        setShowPlayPicker(true);
      }
    }, 260);
  };

  const handlePrimaryModeLaunch = (modeId: GameModeId) => {
    setWalkMode(false);
    if (modeId === 'story-cards') {
      setTablePlayStyle(table1.playStyle);
      setCustomDieSides(table1.dieSides);
      setActiveRoleView(table1.sessionRole);
      setActiveView('table1-seat');
    } else if (modeId === 'figurine-map') {
      setActiveView('table2-arena');
    } else {
      setActiveView('world-forge');
    }
  };

  const toggleEditLayout = () => {
    const next = !editMode;
    if (next) {
      setWalkMode(false);
      selectMode(null);
      setShowTableDetails(false);
      setShowPlayPicker(false);
    }
    setEditMode(next);
  };

  const handleToggleWalkMode = () => {
    const next = !walkMode;
    if (next) {
      setEditMode(false);
      selectMode(null);
      setShowTableDetails(false);
      setShowPlayPicker(false);
      setActiveInfoMode(null);
    }
    setWalkMode(next);
  };

  return (
    <section id="modes" className="hero-stage-section">
      {/* Full-Viewport Live 3D Grand Lobby Tavern */}
      <TavernSceneCanvas onEnterInterior={() => triggerDoorTransition('interior')} />

      {/* Warm Golden Doorway Threshold Fade */}
      <div
        className={`doorway-transition-curtain ${doorTransitioning ? 'is-active' : ''}`}
        aria-hidden="true"
      />

      {/* Minimal Game-Entrance HUD Layer (100vh Pure 3D Game Screen) */}
      <div className="lobby-hud-layer">
        {/* Top Row: Compact right-side stage / furniture editor / camera reset / pure-3D toggle pills */}
        <div className="lobby-top-bar">
          <div />

          <div className="lobby-top-actions">
            {!isExterior && (
              <>
                <button
                  type="button"
                  className={`lobby-edit-toggle-btn ${walkMode ? 'is-active' : ''}`}
                  onClick={handleToggleWalkMode}
                  data-testid="lobby-walk-toggle"
                  title={
                    isAz
                      ? 'Xarakterlə WASD + Siçan ilə tavernanın içində gəz və əşyaları yoxla'
                      : 'Walk inside the tavern with WASD + Mouse to inspect props'
                  }
                >
                  <Footprints size={13} />
                  <span>
                    {walkMode
                      ? isAz
                        ? 'Gəzintidən Çıx'
                        : 'Exit Walk'
                      : isAz
                        ? 'Gəz (WASD)'
                        : 'Walk (WASD)'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`lobby-edit-toggle-btn ${lobbyCutaway && !walkMode ? 'is-active' : ''}`}
                  onClick={() => {
                    if (walkMode) setWalkMode(false);
                    toggleLobbyCutaway();
                  }}
                  data-testid="lobby-cutaway-toggle"
                  title={
                    isAz
                      ? '2-ci mərtəbəni gizlət / göstər (yuxarıdan 3 masaya baxış)'
                      : 'Hide / show 2nd floor cutaway for top-down table overview'
                  }
                >
                  <Layers size={13} />
                  <span>
                    {lobbyCutaway
                      ? isAz
                        ? '2F Gizli'
                        : '2F Cutaway'
                      : isAz
                        ? 'Tam Bina'
                        : 'Full Roof'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`lobby-edit-toggle-btn ${editMode ? 'is-active' : ''}`}
                  onClick={toggleEditLayout}
                  title={isAz ? 'Əşyaların yerini mausla tutub dəyiş' : 'Drag & arrange furniture'}
                >
                  {editMode ? <Check size={13} /> : <Move size={13} />}
                  <span>
                    {editMode
                      ? isAz
                        ? 'Düzəlişi Bitir'
                        : 'Done Editing'
                      : isAz
                        ? 'Əşyaları Düzənlə'
                        : 'Edit Furniture'}
                  </span>
                </button>
              </>
            )}

            <div className="lobby-glass-pill-group">
              <button
                type="button"
                className={`lobby-chip ${!isExterior ? 'is-active' : ''}`}
                onClick={() => triggerDoorTransition('interior')}
              >
                <Flame size={13} />
                <span>{isAz ? 'İçəri Lobbi' : 'Interior'}</span>
              </button>
              <button
                type="button"
                className={`lobby-chip ${isExterior ? 'is-active' : ''}`}
                onClick={() => triggerDoorTransition('exterior')}
              >
                <Home size={13} />
                <span>{isAz ? 'Çöl Taverna' : 'Exterior'}</span>
              </button>
            </div>

            <button
              type="button"
              className="lobby-icon-btn"
              onClick={resetCamera}
              title={isAz ? 'Kameranı İlkin Bucağa Qaytar' : 'Reset Camera Angle'}
            >
              <RotateCcw size={14} />
            </button>

            <button
              type="button"
              className={`lobby-icon-btn ${hideLobbyHud ? 'is-active' : ''}`}
              onClick={() => setHideLobbyHud(!hideLobbyHud)}
              data-testid="lobby-hud-toggle"
              title={isAz ? 'HUD-u Gizlət / Göstər (H)' : 'Toggle Clean 3D View (H)'}
            >
              {hideLobbyHud ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
          </div>
        </div>

        {/* Visual Thumbnail Add-Furniture Catalog Popover */}
        {!hideLobbyHud && editMode && showAddCatalog && (
          <div className="tavern-add-catalog-popover" data-testid="visual-prop-catalog">
            <div className="add-catalog-header">
              <div className="add-catalog-title-row">
                <strong>{isAz ? 'Vizual Əşya & Fiqur Kataloqu' : 'Visual Prop & Miniature Library'}</strong>
                <div className="catalog-filter-tabs">
                  {(
                    [
                      { id: 'all', az: 'Hamısı', en: 'All' },
                      { id: 'furniture', az: 'Mebel', en: 'Furniture' },
                      { id: 'props', az: 'Rekvizit', en: 'Props' },
                      { id: 'miniatures', az: 'Fiqurlar', en: 'Miniatures' },
                    ] as { id: CatalogFilterTab; az: string; en: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`catalog-filter-pill ${catalogFilter === tab.id ? 'is-active' : ''}`}
                      onClick={() => setCatalogFilter(tab.id)}
                    >
                      {isAz ? tab.az : tab.en}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setShowAddCatalog(false)}
                aria-label={isAz ? 'Bağla' : 'Close'}
              >
                <X size={15} />
              </button>
            </div>

            <div className="add-catalog-visual-grid">
              {filteredCatalog.map((entry) => {
                const thumbUrl = resolveAssetThumbnail(entry.key, entry.url);
                const badge = CATALOG_FALLBACK_BADGES[entry.key];
                return (
                  <button
                    key={entry.key}
                    type="button"
                    className="add-catalog-visual-card"
                    onClick={() => {
                      addItemFromCatalog(entry);
                      setLobbyToast(
                        isAz
                          ? `+ ${entry.labelAz} tavernaya əlavə edildi`
                          : `+ Added ${entry.labelEn} to tavern`
                      );
                    }}
                  >
                    <div className="catalog-card-thumb">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={isAz ? entry.labelAz : entry.labelEn}
                          loading="lazy"
                        />
                      ) : (
                        <div
                          className="catalog-card-fallback"
                          style={{
                            borderColor: badge?.accent ?? '#f59e0b',
                          }}
                        >
                          <span className="catalog-fallback-emoji">{badge?.emoji ?? '✨'}</span>
                          <span className="catalog-fallback-tag">
                            {isAz ? badge?.tagAz ?? '3D' : badge?.tagEn ?? '3D'}
                          </span>
                        </div>
                      )}
                      <span className="catalog-card-plus">
                        <Plus size={12} />
                      </span>
                    </div>
                    <span className="catalog-card-label">
                      {isAz ? entry.labelAz : entry.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Right-Side Dedicated Per-Table Settings Drawer (Opened ONLY on demand via "Ayarlar") */}
        {!hideLobbyHud && !editMode && !isExterior && selectedMode && showTableDetails && tourStep === null && (
          <TableSettingsDrawer
            selectedMode={selectedMode}
            onClose={() => setShowTableDetails(false)}
            onLaunchNotice={(msg) => setLobbyToast(msg)}
          />
        )}

        {/* Translucent Visual Mode Showcase Card (1-Time 3-Table Guided Tour OR Table "Info" Button) */}
        {!hideLobbyHud && !editMode && !isExterior && (tourStep !== null ? selectedMode : activeInfoMode) && (
          <ModeInfoOverlay
            mode={(tourStep !== null ? selectedMode : activeInfoMode) as GameModeId}
            tourStep={tourStep}
            onLaunch={handlePrimaryModeLaunch}
            onOpenSettings={() => setShowTableDetails(true)}
          />
        )}

        {/* Minimal Unobtrusive 3-Table Spotlight Pill (Lets the 3D Tavern + 3 Floating Pins shine!) */}
        {!hideLobbyHud && !editMode && !isExterior && !selectedMode && showPlayPicker && tourStep === null && (
          <div className="play-spotlight-strip" data-testid="three-table-spotlight-strip">
            <span className="play-spotlight-dot" />
            <span className="play-spotlight-text">
              {isAz
                ? 'Tavernadakı 3 masadan birinə kliklə · adını gör & Info aç'
                : 'Click any of the 3 tavern tables · view name & open Info'}
            </span>
            <button
              type="button"
              className="play-spotlight-replay-btn"
              onClick={() => startModeTour()}
              data-testid="replay-mode-tour-btn"
            >
              <Sparkles size={12} />
              <span>{isAz ? '3-Mod Turu' : 'Replay Tour'}</span>
            </button>
            <button
              type="button"
              className="play-spotlight-close"
              onClick={() => setShowPlayPicker(false)}
              aria-label={isAz ? 'Bağla' : 'Close'}
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* Transient Confirmation Toast */}
        {lobbyToast && !hideLobbyHud && (
          <div className="lobby-toast-pill" role="status">
            {lobbyToast}
          </div>
        )}

        {/* Bottom Dock */}
        {!hideLobbyHud && (
          <div className="lobby-bottom-dock">
            {isExterior ? (
              <div className="exterior-cta-pill">
                <button
                  type="button"
                  className="return-lobby-btn"
                  onClick={handleEnterThroughDoors}
                >
                  <DoorOpen size={16} />
                  <span>{isAz ? 'Qoşa Qapını Aç & İçəri Gir' : 'Open Double Doors & Enter'}</span>
                </button>
              </div>
            ) : walkMode ? (
              <div className="tavern-edit-dock" data-testid="lobby-walk-dock">
                <span className="edit-hint-text">
                  {isAz
                    ? 'WASD / Oxlar: Gəz · Shift: Qaç · Siçan sürüşdür / Q-E: Bax · Scroll: 1P/3P · H: HUD'
                    : 'WASD / Arrows: Walk · Shift: Sprint · Drag Mouse / Q-E: Look · Scroll: 1P/3P · H: HUD'}
                </span>
                <span className="dock-sep" />
                <button
                  type="button"
                  className="lobby-chip is-active"
                  onClick={() => setWalkMode(false)}
                  data-testid="lobby-walk-exit"
                >
                  <X size={12} />
                  <span>{isAz ? 'Çıx (Esc)' : 'Exit (Esc)'}</span>
                </button>
              </div>
            ) : editMode ? (
              /* Live Drag-and-Drop Furniture Editor Bar */
              <div className="tavern-edit-dock">
                {selectedItem ? (
                  <>
                    <div className="edit-selected-label">
                      <strong>{isAz ? selectedItem.labelAz : selectedItem.labelEn}</strong>
                      <span>
                        X:{selectedItem.position[0].toFixed(1)} · Y:{selectedItem.position[1].toFixed(2)} · Z:{selectedItem.position[2].toFixed(1)}
                      </span>
                    </div>

                    <div className="dock-group">
                      <button
                        type="button"
                        className="lobby-chip"
                        onClick={() => rotateItem(selectedItem.id, -Math.PI / 12)}
                        title="Q (-15°)"
                      >
                        <RotateCcw size={13} />
                        <span>-15°</span>
                      </button>
                      <button
                        type="button"
                        className="lobby-chip"
                        onClick={() => rotateItem(selectedItem.id, Math.PI / 12)}
                        title="E (+15°)"
                      >
                        <RotateCw size={13} />
                        <span>+15°</span>
                      </button>
                      <button
                        type="button"
                        className="lobby-chip"
                        onClick={() => rotateItem(selectedItem.id, Math.PI / 2)}
                      >
                        <span>90°</span>
                      </button>
                    </div>

                    <span className="dock-sep" />

                    <div className="dock-group">
                      <button
                        type="button"
                        className={`lobby-chip ${Math.abs(selectedItem.position[1] - 0) < 0.05 ? 'is-active' : ''}`}
                        onClick={() => setItemElevation(selectedItem.id, 0)}
                      >
                        1F
                      </button>
                      <button
                        type="button"
                        className={`lobby-chip ${Math.abs(selectedItem.position[1] - 0.84) < 0.08 ? 'is-active' : ''}`}
                        onClick={() => setItemElevation(selectedItem.id, 0.84)}
                      >
                        {isAz ? 'Masa' : 'Table'}
                      </button>
                      <button
                        type="button"
                        className={`lobby-chip ${Math.abs(selectedItem.position[1] - 3.6) < 0.1 ? 'is-active' : ''}`}
                        onClick={() => setItemElevation(selectedItem.id, 3.6)}
                      >
                        2F
                      </button>
                      <button
                        type="button"
                        className="lobby-icon-btn"
                        style={{ width: 28, height: 28 }}
                        onClick={() => setItemElevation(selectedItem.id, selectedItem.position[1] - 0.1)}
                        title={isAz ? 'Aşağı endir (-10sm)' : 'Lower (-10cm)'}
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        className="lobby-icon-btn"
                        style={{ width: 28, height: 28 }}
                        onClick={() => setItemElevation(selectedItem.id, selectedItem.position[1] + 0.1)}
                        title={isAz ? 'Yuxarı qaldır (+10sm)' : 'Raise (+10cm)'}
                      >
                        <ArrowUp size={12} />
                      </button>
                    </div>

                    <span className="dock-sep" />

                    <div className="dock-group">
                      <button
                        type="button"
                        className="lobby-chip"
                        onClick={() => duplicateItem(selectedItem.id)}
                      >
                        <Copy size={12} />
                        <span>{isAz ? 'Kopyala' : 'Clone'}</span>
                      </button>
                      <button
                        type="button"
                        className="lobby-chip edit-danger-chip"
                        onClick={() => deleteItem(selectedItem.id)}
                      >
                        <Trash2 size={12} />
                        <span>{isAz ? 'Sil' : 'Delete'}</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <span className="edit-hint-text">
                    {isAz
                      ? '🖱️ İstədiyin əşyanı mausla tutub yerini dəyiş · Q/E fırlat · Del sil · Qapılara kliklə aç/bağla'
                      : '🖱️ Grab & drag any item to move · Q/E rotate · Del remove · Click any door to open/close'}
                  </span>
                )}

                <span className="dock-sep" />

                <div className="dock-group">
                  <button
                    type="button"
                    className={`lobby-chip ${showAddCatalog ? 'is-active' : ''}`}
                    onClick={() => setShowAddCatalog(!showAddCatalog)}
                  >
                    <Plus size={13} />
                    <span>{isAz ? 'Əşya Əlavə Et' : 'Add Prop'}</span>
                  </button>
                  <button
                    type="button"
                    className="lobby-chip"
                    onClick={resetDefaultLayout}
                    title={isAz ? 'İlkin təmiz düzülüşə qaytar' : 'Reset to default layout'}
                  >
                    <RotateCcw size={12} />
                    <span>{isAz ? 'Sıfırla' : 'Reset'}</span>
                  </button>
                </div>
              </div>
            ) : selectedMode && activeModeInfo && tourStep === null ? (
              <>
                <button
                  type="button"
                  onClick={() => stepFocusedTable(-1)}
                  title={isAz ? 'Əvvəlki Stola Yavaş Keçid (←)' : 'Glide to Previous Table (←)'}
                  aria-label="Previous table glide"
                  style={{
                    position: 'fixed',
                    left: 18,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 32,
                    width: 46,
                    height: 46,
                    borderRadius: 999,
                    border: '1px solid rgba(212, 168, 75, 0.5)',
                    background: 'rgba(18, 13, 10, 0.92)',
                    color: '#f5d68a',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.48)',
                  }}
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  onClick={() => stepFocusedTable(1)}
                  title={isAz ? 'Növbəti Stola Yavaş Keçid (→)' : 'Glide to Next Table (→)'}
                  aria-label="Next table glide"
                  style={{
                    position: 'fixed',
                    right: 18,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 32,
                    width: 46,
                    height: 46,
                    borderRadius: 999,
                    border: '1px solid rgba(212, 168, 75, 0.5)',
                    background: 'rgba(18, 13, 10, 0.92)',
                    color: '#f5d68a',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.48)',
                  }}
                >
                  <ChevronRight size={22} />
                </button>
                <div className={`table-focus-bar mode-${selectedMode}`} data-testid={`table-focus-bar-${selectedMode}`}>
                <button
                  type="button"
                  className="lobby-back-btn"
                  onClick={() => {
                    selectMode(null);
                    setShowPlayPicker(true);
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>{isAz ? '3 Masa' : '3 Tables'}</span>
                </button>

                <div className="table-focus-summary">
                  <button
                    type="button"
                    className="detail-trigger-btn"
                    style={{ padding: '6px 9px' }}
                    onClick={() => stepFocusedTable(-1)}
                    title={isAz ? 'Əvvəlki Stola Keç (←)' : 'Glide to Previous Table (←)'}
                    aria-label="Previous table"
                  >
                    <ChevronLeft size={14} />
                  </button>

                  <span className="table-focus-badge">
                    <ModeIcon id={selectedMode} size={13} />
                    <span>{activeModeInfo.roman}</span>
                  </span>
                  <div className="table-focus-text">
                    <strong>{activeModeInfo.title}</strong>
                    <span>{activeModeInfo.tableLabel}</span>
                  </div>

                  <button
                    type="button"
                    className="detail-trigger-btn"
                    style={{ padding: '6px 9px' }}
                    onClick={() => stepFocusedTable(1)}
                    title={isAz ? 'Növbəti Stola Keç (→)' : 'Glide to Next Table (→)'}
                    aria-label="Next table"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="table-focus-actions">
                  <button
                    type="button"
                    className={`detail-trigger-btn is-info-btn ${activeInfoMode === selectedMode ? 'is-open' : ''}`}
                    onClick={() =>
                      setActiveInfoMode(activeInfoMode === selectedMode ? null : selectedMode)
                    }
                    data-testid={`table-info-btn-${selectedMode}`}
                  >
                    <Info size={14} />
                    <span>{isAz ? 'Info' : 'Info'}</span>
                  </button>

                  <button
                    type="button"
                    className={`detail-trigger-btn ${showTableDetails ? 'is-open' : ''}`}
                    onClick={() => setShowTableDetails(!showTableDetails)}
                    data-testid={`table-settings-btn-${selectedMode}`}
                  >
                    <Sliders size={14} />
                    <span>{isAz ? 'Ayarlar' : 'Setup'}</span>
                  </button>

                  <button
                    type="button"
                    className="return-lobby-btn"
                    onClick={() => handlePrimaryModeLaunch(selectedMode)}
                    data-testid={`table-launch-btn-${selectedMode}`}
                  >
                    <Play size={13} />
                    <span>
                      {selectedMode === 'story-cards'
                        ? isAz
                          ? 'Stolda Otur'
                          : 'Sit & Play'
                        : selectedMode === 'figurine-map'
                          ? isAz
                            ? 'Arenaya Gir'
                            : 'Enter Arena'
                          : isAz
                            ? 'Dünyanı Aç'
                            : 'Enter World'}
                    </span>
                  </button>
                </div>
              </div>
              </>
            ) : tourStep !== null ? null : (
              <div className="lobby-idle-dock">
                <div className="dock-group">
                  <span className="dock-label">
                    <Camera size={12} />
                    <span>{isAz ? 'Bucaq:' : 'View:'}</span>
                  </span>
                  {CAMERA_ANGLES.map((ang) => (
                    <button
                      key={ang.id}
                      type="button"
                      className={`lobby-chip ${cameraAngle === ang.id ? 'is-active' : ''}`}
                      onClick={() => setCameraAngle(ang.id)}
                    >
                      {isAz ? ang.az : ang.en}
                    </button>
                  ))}
                </div>

                <span className="dock-sep" aria-hidden="true" />

                <div className="dock-group">
                  {MODE_ORDER.map((id) => {
                    const mode = t.modes[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        className="lobby-table-btn"
                        data-testid={`dock-table-${id}`}
                        onClick={() => selectMode(id)}
                        onMouseEnter={() => setHoveredMode(id)}
                        onMouseLeave={() => setHoveredMode(null)}
                      >
                        <span className="dock-roman">{mode.roman}</span>
                        <span>
                          {id === 'story-cards'
                            ? isAz
                              ? 'Hekayə'
                              : 'Story'
                            : id === 'figurine-map'
                              ? isAz
                                ? 'Arena & VS'
                                : 'Arena VS'
                              : isAz
                                ? 'DM Dünya'
                                : 'DM World'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function SharedSessionTelemetryStrip() {
  const language = useLandingStore((s) => s.language);
  const mechanics = useLandingStore((s) => s.mechanics);
  const toggleMechanic = useLandingStore((s) => s.toggleMechanic);
  const t = translations[language].telemetry;

  return (
    <div className="telemetry-strip">
      <div className="telemetry-inner">
        <span className="telemetry-title">{t.label}</span>
        <div className="telemetry-chips">
          <button
            type="button"
            className={`telemetry-chip clickable ${mechanics.hpEnabled ? '' : 'is-cyan'}`}
            onClick={() => toggleMechanic('hpEnabled')}
          >
            <span className="t-dot" />
            <span>{mechanics.hpEnabled ? t.vitalityHp : t.vitalityNoHp}</span>
          </button>
          <button
            type="button"
            className="telemetry-chip clickable"
            onClick={() => toggleMechanic('cardsEnabled')}
          >
            <span>{mechanics.cardsEnabled ? t.playStyleCards : t.playStyleSheet}</span>
          </button>
          <span className="telemetry-chip">
            {mechanics.progression === 'sequence' ? t.progressionSeq : t.progressionLevel}
          </span>
          <span className="telemetry-chip">
            {t.customDice}: <strong>D{mechanics.customDieSides}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
