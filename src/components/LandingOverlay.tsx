import {
  Boxes,
  ChevronDown,
  Compass,
  Eye,
  Flame,
  Globe,
  ScrollText,
  Sparkles,
  Swords,
  Wand2,
} from 'lucide-react';
import { translations } from '../i18n/translations';
import { GameModeId, useLandingStore } from '../store/useLandingStore';

const MODE_ORDER: GameModeId[] = ['story-cards', 'figurine-map', 'living-world'];

function ModeIcon({ id }: { id: GameModeId }) {
  if (id === 'story-cards') return <ScrollText size={19} />;
  if (id === 'figurine-map') return <Swords size={19} />;
  return <Wand2 size={19} />;
}

export function LandingOverlay() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const selectedMode = useLandingStore((s) => s.selectedMode);
  const selectMode = useLandingStore((s) => s.selectMode);
  const toggleMode = useLandingStore((s) => s.toggleMode);
  const setHoveredMode = useLandingStore((s) => s.setHoveredMode);
  const setShowAssetGuide = useLandingStore((s) => s.setShowAssetGuide);

  const t = translations[language];

  return (
    <div className="overlay-shell">
      {/* Top Navigation Bar */}
      <header className="topbar">
        <div className="brand-lockup" onClick={() => selectMode(null)} role="button" tabIndex={0}>
          <div className="brand-emblem">
            <Flame size={20} />
          </div>
          <div>
            <div className="brand-title-row">
              <span className="brand-title">{t.brandTitle}</span>
              <span className="brand-divider">·</span>
              <span className="brand-subtitle">{t.brandSubtitle}</span>
            </div>
            <div className="brand-badge">{t.jamBadge}</div>
          </div>
        </div>

        <div className="topbar-controls">
          <button
            type="button"
            className={`nav-pill-btn ${selectedMode === null ? 'is-active' : ''}`}
            onClick={() => selectMode(null)}
          >
            <Eye size={15} />
            <span>{t.overviewBtn}</span>
          </button>

          <button
            type="button"
            className="nav-pill-btn"
            onClick={() => setShowAssetGuide(true)}
          >
            <Boxes size={15} />
            <span>{t.assetGuideBtn}</span>
          </button>

          {/* Bilingual EN / AZ Switcher (opens in EN by default) */}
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
        </div>
      </header>

      {/* Left Interactive Mode Accordion Panel */}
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
                    <span className="mode-roman">{mode.roman}</span>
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

                {/* Smooth Accordion Body: expands and pushes lower modes down */}
                <div className="mode-accordion-grid">
                  <div className="mode-accordion-inner">
                    <p className="mode-description">{mode.description}</p>

                    <div className="dm-highlight-box">
                      <Sparkles size={14} className="dm-highlight-icon" />
                      <span>{mode.dmHighlight}</span>
                    </div>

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
      </aside>

      {/* Bottom Camera Status Pill */}
      <footer className="bottom-bar">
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
              {t.modes[id].roman} · {t.modes[id].title}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
}
