import { Compass, Sparkles, X } from 'lucide-react';
import { translations } from '../i18n/translations';
import { GameModeId, useLandingStore } from '../store/useLandingStore';

export function LaunchWorldModal() {
  const language = useLandingStore((s) => s.language);
  const showLaunchModal = useLandingStore((s) => s.showLaunchModal);
  const closeLaunchModal = useLandingStore((s) => s.closeLaunchModal);
  const launchRole = useLandingStore((s) => s.launchRole);
  const setLaunchRole = useLandingStore((s) => s.setLaunchRole);
  const launchMode = useLandingStore((s) => s.launchMode);
  const setLaunchMode = useLandingStore((s) => s.setLaunchMode);
  const selectMode = useLandingStore((s) => s.selectMode);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const mechanics = useLandingStore((s) => s.mechanics);

  if (!showLaunchModal) return null;
  const isAz = language === 'az';
  const t = translations[language];

  const handlePreviewFocus = () => {
    selectMode(launchMode);
    closeLaunchModal();
    setActiveView('table1-seat');
  };

  return (
    <div className="modal-backdrop" onClick={closeLaunchModal}>
      <div className="launch-modal" onClick={(e) => e.stopPropagation()}>
        <div className="asset-modal-header">
          <div>
            <div className="asset-modal-badge">
              <Sparkles size={14} />
              <span>{isAz ? 'HAZIR DÜNYA BAŞLADICISI' : 'READY-MADE SHOWCASE WORLD'}</span>
            </div>
            <h2>{isAz ? 'Dumanlı Yolayrıcı və Taverna Sessiyası' : 'Enter Whispering Owl Tavern & Night Road'}</h2>
            <p>
              {isAz
                ? 'Qeydiyyat tələb olunmur — rolunu və başlanğıc rejimini seçərək birbaşa hazır dünyaya bax.'
                : 'Zero login wall — choose your perspective and starting mode with your active modular DM rules.'}
            </p>
          </div>
          <button type="button" className="icon-close-btn" onClick={closeLaunchModal}>
            <X size={18} />
          </button>
        </div>

        <div className="launch-form-grid">
          <div className="field-group">
            <label>{isAz ? 'Rol Seçimi' : 'Session Role'}</label>
            <div className="cmd-type-row">
              <button
                type="button"
                className={`cmd-chip ${launchRole === 'dm' ? 'is-active' : ''}`}
                onClick={() => setLaunchRole('dm')}
              >
                {isAz ? 'Master DM (Görünməz Direktor)' : 'Master DM (Invisible Director)'}
              </button>
              <button
                type="button"
                className={`cmd-chip ${launchRole === 'player' ? 'is-active' : ''}`}
                onClick={() => setLaunchRole('player')}
              >
                {isAz ? 'Masa Oyunçusu (Tural)' : 'Tavern Adventurer (Tural)'}
              </button>
            </div>
          </div>

          <div className="field-group">
            <label>{isAz ? 'Başlanğıc Oyun Rejimi' : 'Starting Mode'}</label>
            <div className="launch-mode-list">
              {(['story-cards', 'figurine-map', 'living-world'] as GameModeId[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`launch-mode-option ${launchMode === m ? 'is-active' : ''}`}
                  onClick={() => setLaunchMode(m)}
                >
                  <strong>
                    {t.modes[m].code} · {t.modes[m].title}
                  </strong>
                  <span>{t.modes[m].subtitle}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="launch-summary-box">
            <code>
              role={launchRole} · mode={launchMode} · hp={mechanics.hpEnabled ? 'on' : 'off_sanity'} · gear=
              {mechanics.cardsEnabled ? 'enchanted_cards' : 'cardless_sheet'} · die=D{mechanics.customDieSides}
            </code>
          </div>

          <button type="button" className="action-btn-gold full-width" onClick={handlePreviewFocus}>
            <Compass size={16} />
            <span>
              {isAz
                ? `${t.modes[launchMode].code}-ci Stola Taverna Kamerası İlə Fokuslan`
                : `Focus 3D Tavern Stage on Mode ${t.modes[launchMode].code}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
