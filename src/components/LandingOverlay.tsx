import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  BookOpen,
  Camera,
  DoorOpen,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Hammer,
  Home,
  Image as ImageIcon,
  Map as MapIcon,
  MousePointerClick,
  Play,
  RotateCcw,
  ScrollText,
  Sparkles,
  Swords,
  Wand2,
  X,
} from 'lucide-react';
import { useConceptVaultStore } from '../store/useConceptVaultStore';
import { translations } from '../i18n/translations';
import {
  GameModeId,
  LobbyCameraAngle,
  useLandingStore,
} from '../store/useLandingStore';
import { TavernSceneCanvas } from '../scene/TavernSceneCanvas';

const MODE_ORDER: GameModeId[] = ['story-cards', 'figurine-map', 'living-world'];

const CAMERA_ANGLES: { id: LobbyCameraAngle; az: string; en: string }[] = [
  { id: 'overview', az: 'Ümumi', en: 'Overview' },
  { id: 'hearth', az: 'Kamin', en: 'Hearth' },
  { id: 'bar', az: 'Bar', en: 'Bar' },
  { id: 'balcony', az: 'Balkon', en: 'Balcony' },
];

function ModeIcon({ id, size = 16 }: { id: GameModeId; size?: number }) {
  if (id === 'story-cards') return <ScrollText size={size} />;
  if (id === 'figurine-map') return <Swords size={size} />;
  return <Wand2 size={size} />;
}

export function StickyNavbar() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setShowConceptImages = useLandingStore((s) => s.setShowConceptImages);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const conceptCount = useConceptVaultStore((s) => s.items.length);
  const t = translations[language];
  const isAz = language === 'az';

  return (
    <header className="sticky-navbar">
      <div className="navbar-inner">
        <a href="#top" className="brand-lockup">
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
        </a>

        <div className="topbar-controls">
          <button
            type="button"
            className="nav-pill-btn nav-pill-images"
            onClick={() => setShowConceptImages(true)}
          >
            <ImageIcon size={14} />
            <span>{t.nav.imagesBtn}</span>
            <span className="nav-pill-count">{conceptCount}</span>
          </button>

          <button
            type="button"
            className="nav-pill-btn nav-pill-builder"
            onClick={() => setActiveView('building-studio')}
          >
            <Hammer size={14} />
            <span>{isAz ? 'Ev Qurucu' : 'House Builder'}</span>
          </button>

          <button
            type="button"
            className="nav-pill-btn nav-pill-atlas"
            onClick={() => setActiveView('world-atlas')}
          >
            <MapIcon size={14} />
            <span>{isAz ? '2D Xəritə' : '2D World Atlas'}</span>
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
            className="enter-world-cta"
            onClick={() => setActiveView('table1-seat')}
          >
            <Play size={14} />
            <span>{isAz ? 'Oyuna Gir' : 'Enter Game'}</span>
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
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);
  const tablePlayStyle = useLandingStore((s) => s.tablePlayStyle);
  const setTablePlayStyle = useLandingStore((s) => s.setTablePlayStyle);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const openLaunchModal = useLandingStore((s) => s.openLaunchModal);

  const [doorTransitioning, setDoorTransitioning] = useState(false);

  const t = translations[language];
  const isAz = language === 'az';
  const isExterior = lobbyStage === 'exterior';
  const activeModeInfo = selectedMode ? t.modes[selectedMode] : null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showTableDetails) {
        setShowTableDetails(false);
      } else if (selectedMode) {
        selectMode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedMode, selectMode, showTableDetails, setShowTableDetails]);

  const triggerDoorTransition = (targetStage: 'interior' | 'exterior') => {
    if (targetStage === lobbyStage) return;
    setDoorTransitioning(true);
    window.setTimeout(() => {
      setLobbyStage(targetStage);
    }, 220);
    window.setTimeout(() => {
      setDoorTransitioning(false);
    }, 560);
  };

  const handlePrimaryModeLaunch = (modeId: GameModeId) => {
    if (modeId === 'story-cards') {
      setActiveView('table1-seat');
    } else if (modeId === 'living-world') {
      openLaunchModal('living-world');
    } else {
      openLaunchModal('figurine-map');
    }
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

      {/* Minimal Game-Entrance HUD Layer (Never Blocks the Tavern!) */}
      <div className="lobby-hud-layer">
        {/* Top Row: Ultra-clean Game Title Crest (left) + Stage/Pure-3D Toggle (right) */}
        <div className="lobby-top-bar">
          {!hideLobbyHud ? (
            <div className="lobby-game-crest">
              <div className="lobby-crest-kicker">
                <Sparkles size={11} />
                <span>
                  {isExterior
                    ? isAz
                      ? 'ÇÖL TAVERNA GİRİŞİ'
                      : 'GRAND TAVERN ENTRANCE'
                    : isAz
                      ? 'OYUN LOBBİSİ · 3 CANLI MASA'
                      : 'GAME LOBBY · 3 LIVE TABLES'}
                </span>
              </div>
              <h1 className="lobby-crest-title">
                {isAz ? 'Misty Realms' : 'Misty Realms'}
              </h1>
              <div className="lobby-crest-hint">
                <MousePointerClick size={12} />
                <span>
                  {isExterior
                    ? isAz
                      ? 'Mausla fırlat · Qapıya bas və içəri gir'
                      : 'Drag to orbit · Click the door to enter'
                    : selectedMode
                      ? isAz
                        ? 'Mausla stolu yaxından fırlat · Ətraflı bilgi üçün aşağı kliklə'
                        : 'Drag to inspect tabletop · Click Details below'
                      : isAz
                        ? 'Mausla ətrafa bax · Yaxınlaşmaq üçün istədiyin stola bas'
                        : 'Drag to look around · Click any table to zoom in'}
                </span>
              </div>
            </div>
          ) : (
            <div />
          )}

          {/* Top-Right Compact Stage & Camera Reset Controls */}
          <div className="lobby-top-actions">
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
              title={isAz ? 'HUD-u Gizlət / Göstər' : 'Toggle Clean 3D View'}
            >
              {hideLobbyHud ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
          </div>
        </div>

        {/* Right-Side Expandable Detailed Info Drawer (ONLY opens when clicking "Ətraflı Bilgi"!) */}
        {!hideLobbyHud && !isExterior && selectedMode && activeModeInfo && showTableDetails && (
          <aside className={`table-detail-drawer mode-${selectedMode}`}>
            <div className="drawer-header">
              <div className="drawer-badge-wrap">
                <span className="drawer-roman-badge">
                  <ModeIcon id={selectedMode} size={15} />
                  <span>{activeModeInfo.roman}</span>
                </span>
                <div>
                  <div className="drawer-table-kicker">{activeModeInfo.tableLabel}</div>
                  <h2 className="drawer-title">{activeModeInfo.title}</h2>
                </div>
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setShowTableDetails(false)}
                aria-label={isAz ? 'Bağla' : 'Close'}
              >
                <X size={16} />
              </button>
            </div>

            <p className="drawer-subtitle">{activeModeInfo.subtitle}</p>
            <p className="drawer-description">{activeModeInfo.description}</p>

            {selectedMode === 'story-cards' && (
              <div className="inline-table-submode">
                <button
                  type="button"
                  className={`submode-chip ${tablePlayStyle === 'cards' ? 'is-active' : ''}`}
                  onClick={() => setTablePlayStyle('cards')}
                >
                  {isAz ? '✦ Masada Büyülü Kartlar' : '✦ Enchanted Cards'}
                </button>
                <button
                  type="button"
                  className={`submode-chip ${tablePlayStyle === 'cardless-sheet' ? 'is-active' : ''}`}
                  onClick={() => setTablePlayStyle('cardless-sheet')}
                >
                  {isAz ? '📜 Kartsız Hekayə Səhifəsi' : '📜 Cardless Folio'}
                </button>
              </div>
            )}

            <div className="dm-highlight-box">
              <Sparkles size={14} className="dm-highlight-icon" />
              <span>{activeModeInfo.dmHighlight}</span>
            </div>

            <div className="live-action-indicator">
              <span className="pulse-dot" />
              <span>{activeModeInfo.liveTableAction}</span>
            </div>

            <div className="mode-tags" style={{ marginTop: 10 }}>
              {activeModeInfo.tags.map((tag) => (
                <span key={tag} className="mode-tag">
                  {tag}
                </span>
              ))}
            </div>

            <div className="drawer-footer-actions">
              <button
                type="button"
                className="action-btn-gold"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => handlePrimaryModeLaunch(selectedMode)}
              >
                <Play size={14} />
                <span>
                  {selectedMode === 'story-cards'
                    ? isAz
                      ? '1-ci Stolda Otur'
                      : 'Sit at Table 01'
                    : isAz
                      ? 'Kampaniya Başlat'
                      : 'Launch Mode'}
                </span>
              </button>
              <button
                type="button"
                className="lobby-secondary-btn"
                onClick={() =>
                  setActiveView(selectedMode === 'living-world' ? 'world-atlas' : 'building-studio')
                }
              >
                {selectedMode === 'living-world' ? <MapIcon size={14} /> : <Hammer size={14} />}
                <span>
                  {selectedMode === 'living-world'
                    ? isAz
                      ? '2D Xəritə'
                      : '2D Atlas'
                    : isAz
                      ? 'Ev Qurucu'
                      : 'Builder'}
                </span>
              </button>
            </div>
          </aside>
        )}

        {/* Bottom Dock: Compact & Sleek (Changes cleanly per state) */}
        {!hideLobbyHud && (
          <div className="lobby-bottom-dock">
            {isExterior ? (
              <div className="exterior-cta-pill">
                <button
                  type="button"
                  className="return-lobby-btn"
                  onClick={() => triggerDoorTransition('interior')}
                >
                  <DoorOpen size={16} />
                  <span>{isAz ? 'Qapıdan İçəri Lobbiyə Gir' : 'Enter Grand Tavern Lobby'}</span>
                </button>
              </div>
            ) : selectedMode && activeModeInfo ? (
              /* Compact Focused Table Bar — Never covers the tabletop! */
              <div className={`table-focus-bar mode-${selectedMode}`}>
                <button
                  type="button"
                  className="lobby-back-btn"
                  onClick={() => selectMode(null)}
                >
                  <ArrowLeft size={14} />
                  <span>{isAz ? 'Lobbiyə Qayıt' : 'Lobby'}</span>
                </button>

                <div className="table-focus-summary">
                  <span className="table-focus-badge">
                    <ModeIcon id={selectedMode} size={13} />
                    <span>{activeModeInfo.roman}</span>
                  </span>
                  <div className="table-focus-text">
                    <strong>{activeModeInfo.title}</strong>
                    <span>{activeModeInfo.subtitle}</span>
                  </div>
                </div>

                <div className="table-focus-actions">
                  <button
                    type="button"
                    className={`detail-trigger-btn ${showTableDetails ? 'is-open' : ''}`}
                    onClick={() => setShowTableDetails(!showTableDetails)}
                  >
                    <BookOpen size={14} />
                    <span>
                      {showTableDetails
                        ? isAz
                          ? 'Bilgini Gizlət'
                          : 'Hide Details'
                        : isAz
                          ? 'Ətraflı Bilgi'
                          : 'Detailed Info'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="return-lobby-btn"
                    onClick={() => handlePrimaryModeLaunch(selectedMode)}
                  >
                    <Play size={13} />
                    <span>
                      {selectedMode === 'story-cards'
                        ? isAz
                          ? 'Stolda Otur'
                          : 'Sit & Play'
                        : isAz
                          ? 'Başla'
                          : 'Play'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              /* Compact Idle Lobby Navigation Dock: Camera Angles + 3 Tables + Mechanics Link */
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
                                ? '3D Xəritə'
                                : '3D Map'
                              : isAz
                                ? 'Canlı Dünya'
                                : '3D World'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <a
                  href="#cards-sheet"
                  className="lobby-icon-btn"
                  title={isAz ? 'Aşağıda Mexanikaları Gör' : 'Explore Mechanics Below'}
                >
                  <ArrowDown size={14} />
                </a>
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
