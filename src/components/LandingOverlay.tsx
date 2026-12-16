import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ChevronDown,
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Hammer,
  Home,
  Image as ImageIcon,
  Map as MapIcon,
  Play,
  ScrollText,
  Sparkles,
  Swords,
  Wand2,
} from 'lucide-react';
import { useConceptVaultStore } from '../store/useConceptVaultStore';
import { translations } from '../i18n/translations';
import { GameModeId, useLandingStore } from '../store/useLandingStore';
import { TavernSceneCanvas } from '../scene/TavernSceneCanvas';

const MODE_ORDER: GameModeId[] = ['story-cards', 'figurine-map', 'living-world'];

function ModeIcon({ id }: { id: GameModeId }) {
  if (id === 'story-cards') return <ScrollText size={18} />;
  if (id === 'figurine-map') return <Swords size={18} />;
  return <Wand2 size={18} />;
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
            <Flame size={19} />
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
            <span>{isAz ? '1-ci Stolda Otur' : 'Sit at Table 01'}</span>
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
  const hideLobbyHud = useLandingStore((s) => s.hideLobbyHud);
  const setHideLobbyHud = useLandingStore((s) => s.setHideLobbyHud);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const selectMode = useLandingStore((s) => s.selectMode);
  const toggleMode = useLandingStore((s) => s.toggleMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);
  const tablePlayStyle = useLandingStore((s) => s.tablePlayStyle);
  const setTablePlayStyle = useLandingStore((s) => s.setTablePlayStyle);
  const setActiveView = useLandingStore((s) => s.setActiveView);

  const [doorTransitioning, setDoorTransitioning] = useState(false);

  const t = translations[language];
  const isAz = language === 'az';
  const isExterior = lobbyStage === 'exterior';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedMode) {
        selectMode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedMode, selectMode]);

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

  return (
    <section id="modes" className="hero-stage-section">
      {/* Live 3D Grand Lobby Tavern Background Stage */}
      <TavernSceneCanvas onEnterInterior={() => triggerDoorTransition('interior')} />

      {/* Warm Golden Doorway Threshold Fade */}
      <div
        className={`doorway-transition-curtain ${doorTransitioning ? 'is-active' : ''}`}
        aria-hidden="true"
      />

      {/* Foreground Hero Layout */}
      <div className="hero-overlay-container">
        {!hideLobbyHud ? (
          <aside className="left-panel">
            <div className="hero-intro-card">
              <div className="eyebrow">
                <Compass size={13} />
                <span>{t.heroEyebrow}</span>
              </div>
              <h1>{t.heroHeading}</h1>
              <p>{t.heroIntro}</p>
            </div>

            {isExterior ? (
              <div className="mode-card is-expanded" style={{ padding: '16px 18px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <span className="mode-table-label">
                    {isAz ? 'ÇÖL TAVERNA VİTRİNİ' : 'EXTERIOR HERO TAVERN'}
                  </span>
                  <strong style={{ fontSize: '16px', color: '#fff6e5' }}>
                    {isAz
                      ? 'Dumanlı Diyarların Böyük Taverna Girişi'
                      : 'The Grand Timber Hearth Inn'}
                  </strong>
                  <p className="mode-description" style={{ margin: 0 }}>
                    {isAz
                      ? 'Qapının üzərinə və ya aşağıdakı düyməyə klikləyərək isti kamin alovu, işıqlı şüşə rəfi və 3 interaktiv oyun masası olan daxili lobbiyə keçin.'
                      : 'Click the glowing front timber porch door or the button below to step inside the warm candlelit tavern lobby and explore all 3 interactive tabletop modes.'}
                  </p>
                  <button
                    type="button"
                    className="action-btn-gold"
                    onClick={() => triggerDoorTransition('interior')}
                  >
                    <DoorOpen size={16} />
                    <span>{isAz ? 'Qapıdan İçəri Lobbiyə Gir' : 'Enter Grand Tavern Lobby'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="accordion-stack">
                {MODE_ORDER.map((modeId) => {
                  const mode = t.modes[modeId];
                  const isExpanded = selectedMode === modeId;

                  return (
                    <div
                      key={modeId}
                      className={`mode-card mode-${modeId} ${isExpanded ? 'is-expanded' : ''}`}
                      onMouseEnter={() => setHoveredMode(modeId)}
                      onMouseLeave={() => setHoveredMode(null)}
                    >
                      <button
                        type="button"
                        className="mode-card-header"
                        onClick={() => toggleMode(modeId)}
                        aria-expanded={isExpanded}
                      >
                        <div className="mode-index-badge">
                          <span className="mode-roman">{mode.code}</span>
                          <ModeIcon id={modeId} />
                        </div>

                        <div className="mode-header-text">
                          <span className="mode-table-label">{mode.tableLabel}</span>
                          <span className="mode-title">{mode.title}</span>
                          <span className="mode-subtitle">{mode.subtitle}</span>
                        </div>

                        <ChevronDown
                          size={18}
                          className={`mode-chevron ${isExpanded ? 'is-rotated' : ''}`}
                        />
                      </button>

                      <div className="mode-accordion-grid">
                        <div className="mode-accordion-inner">
                          <p className="mode-description">{mode.description}</p>

                          {modeId === 'story-cards' && (
                            <div className="inline-table-submode">
                              <button
                                type="button"
                                className={`submode-chip ${tablePlayStyle === 'cards' ? 'is-active' : ''}`}
                                onClick={() => setTablePlayStyle('cards')}
                              >
                                {isAz ? '✦ Masada Büyülü Kartlar' : '✦ Show Cards on Table'}
                              </button>
                              <button
                                type="button"
                                className={`submode-chip ${tablePlayStyle === 'cardless-sheet' ? 'is-active' : ''}`}
                                onClick={() => setTablePlayStyle('cardless-sheet')}
                              >
                                {isAz ? '📜 Kartsız Hekayə Səhifəsi' : '📜 Cardless Story Folios'}
                              </button>
                            </div>
                          )}

                          <div className="dm-highlight-box">
                            <Sparkles size={14} className="dm-highlight-icon" />
                            <span>{mode.dmHighlight}</span>
                          </div>

                          <div className="camera-meta-line">{mode.cameraMeta}</div>

                          <div className="mode-tags">
                            {mode.tags.map((tag) => (
                              <span key={tag} className="mode-tag">
                                {tag}
                              </span>
                            ))}
                          </div>

                          <div className="live-action-indicator">
                            <span className="pulse-dot" />
                            <span>{mode.liveTableAction}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="hero-cta-row">
              <button
                type="button"
                className="action-btn-gold"
                onClick={() => setActiveView('table1-seat')}
              >
                <Play size={15} />
                <span>{isAz ? '1-ci Stolda Otur & Engine Test Et' : 'Sit at Table 01 & Test Engine'}</span>
              </button>
              <a href="#cards-sheet" className="hero-scroll-btn">
                <ArrowDown size={15} />
                <span>{isAz ? 'Özəllikləri Gör' : 'Explore Mechanics'}</span>
              </a>
            </div>
          </aside>
        ) : (
          <div />
        )}

        {/* Bottom-Right Tavern Stage & Cinematic Table Camera HUD */}
        <div className="hero-camera-hud">
          {!isExterior && selectedMode !== null && (
            <button
              type="button"
              className="return-lobby-btn"
              onClick={() => selectMode(null)}
            >
              <ArrowLeft size={14} />
              <span>{isAz ? 'Lobbiyə Qayıt' : 'Return to Lobby'}</span>
            </button>
          )}

          {isExterior && (
            <button
              type="button"
              className="return-lobby-btn"
              onClick={() => triggerDoorTransition('interior')}
            >
              <DoorOpen size={14} />
              <span>{isAz ? 'Qapıdan İçəri Gir' : 'Enter Tavern Door'}</span>
            </button>
          )}

          <div className="lobby-stage-switcher">
            <button
              type="button"
              className={`table-dot ${!isExterior ? 'is-active' : ''}`}
              onClick={() => triggerDoorTransition('interior')}
            >
              <Flame size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
              {isAz ? 'İçəri Lobbi' : 'Interior Lobby'}
            </button>
            <button
              type="button"
              className={`table-dot ${isExterior ? 'is-active' : ''}`}
              onClick={() => triggerDoorTransition('exterior')}
            >
              <Home size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
              {isAz ? 'Çöl Taverna' : 'Exterior Hero'}
            </button>
            <button
              type="button"
              className={`table-dot ${hideLobbyHud ? 'is-active' : ''}`}
              onClick={() => setHideLobbyHud(!hideLobbyHud)}
              title={isAz ? 'Paneli Gizlət / Göstər' : 'Toggle Pure 3D View'}
            >
              {hideLobbyHud ? <Eye size={13} /> : <EyeOff size={13} />}
            </button>
          </div>

          {!isExterior && (
            <>
              <div className="camera-status-pill">
                <span className="status-label">{t.activeTablePrefix}</span>
                <strong className="status-value">
                  {selectedMode ? t.modes[selectedMode].tableLabel : t.overviewActiveLabel}
                </strong>
              </div>

              <div className="quick-table-dots">
                <button
                  type="button"
                  className={`table-dot ${selectedMode === null ? 'is-active' : ''}`}
                  onClick={() => selectMode(null)}
                >
                  {t.overviewBtn}
                </button>
                {MODE_ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`table-dot ${selectedMode === id ? 'is-active' : ''}`}
                    onClick={() => toggleMode(id)}
                  >
                    {t.modes[id].code}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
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
