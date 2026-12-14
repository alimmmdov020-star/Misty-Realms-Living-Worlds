import {
  ArrowDown,
  Boxes,
  ChevronDown,
  Compass,
  Flame,
  Globe,
  Hammer,
  Home,
  Image as ImageIcon,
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
  const setShowAssetGuide = useLandingStore((s) => s.setShowAssetGuide);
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
            className="nav-pill-btn"
            onClick={() => setShowAssetGuide(true)}
          >
            <Boxes size={14} />
            <span>{t.nav.assetsBtn}</span>
          </button>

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
            className="nav-pill-btn nav-pill-tavern"
            onClick={() => setActiveView('tavern-preview')}
          >
            <Home size={14} />
            <span>{t.nav.tavernShellBtn}</span>
          </button>

          <button
            type="button"
            className="nav-pill-btn nav-pill-builder"
            onClick={() => setActiveView('building-studio')}
          >
            <Hammer size={14} />
            <span>{isAz ? 'Ev Qurucu' : 'House Builder'}</span>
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
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const selectMode = useLandingStore((s) => s.selectMode);
  const toggleMode = useLandingStore((s) => s.toggleMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);
  const tablePlayStyle = useLandingStore((s) => s.tablePlayStyle);
  const setTablePlayStyle = useLandingStore((s) => s.setTablePlayStyle);
  const setActiveView = useLandingStore((s) => s.setActiveView);

  const t = translations[language];
  const isAz = language === 'az';

  return (
    <section id="modes" className="hero-stage-section">
      {/* Live 3D Tavern Background Stage */}
      <TavernSceneCanvas />

      {/* Foreground Hero Layout */}
      <div className="hero-overlay-container">
        <aside className="left-panel">
          <div className="hero-intro-card">
            <div className="eyebrow">
              <Compass size={13} />
              <span>{t.heroEyebrow}</span>
            </div>
            <h1>{t.heroHeading}</h1>
            <p>{t.heroIntro}</p>
          </div>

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

                  {/* Accordion Push Body */}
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

        {/* Bottom-Right Tavern Camera Selector HUD */}
        <div className="hero-camera-hud">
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
