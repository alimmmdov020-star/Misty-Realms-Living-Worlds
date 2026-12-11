import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Play,
  RefreshCw,
  Sliders,
  Sparkles,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';
import { generateUnambiguousCampaignCode } from '../engine/starterCampaign';
import {
  DicePresentationMode,
  LevelSystemKind,
  ProgressionSystem,
  StatPointPermission,
} from '../engine/types';

export function CampaignIntroCurtain() {
  const language = useLandingStore((s) => s.language);
  const campaign = useGameEngineStore((s) => s.campaign);
  const mechanics = useGameEngineStore((s) => s.mechanics);
  const showIntroCurtain = useGameEngineStore((s) => s.showIntroCurtain);
  const setShowIntroCurtain = useGameEngineStore((s) => s.setShowIntroCurtain);
  const isAz = language === 'az';

  if (!showIntroCurtain) return null;

  return (
    <div className="intro-curtain-backdrop">
      <div className="intro-curtain-card">
        {campaign.introVideoUrl ? (
          <video
            src={campaign.introVideoUrl}
            className="intro-video-player"
            autoPlay
            controls={campaign.introSkipMode !== 'NEVER'}
            onEnded={() => setShowIntroCurtain(false)}
          />
        ) : (
          <div
            className="intro-cinematic-banner"
            style={{ backgroundImage: `url(./art/night_road_ambush.jpg)` }}
          >
            <div className="intro-cinematic-shade" />
            <div className="intro-cinematic-text">
              <span className="intro-code-pill">
                ROOM CODE: {campaign.campaignCode} · DM: {campaign.dmName}
              </span>
              <h1>{campaign.name}</h1>
              <p>
                {isAz
                  ? `${campaign.startingStatPoints} Başlanğıc Stat Xalı · ${campaign.startingMoney} ${mechanics.currencyName} · ${
                      mechanics.hpEnabled ? 'Klassik HP' : 'HP-siz Ağıl (%) Rejimi'
                    }`
                  : `${campaign.startingStatPoints} Allocatable Stat Pool · ${campaign.startingMoney} ${mechanics.currencyName} · ${
                      mechanics.hpEnabled ? 'Classic HP' : 'No-HP Sanity (%) Rules'
                    }`}
              </p>
            </div>
          </div>
        )}

        <div className="intro-curtain-footer">
          <span className="intro-hint">
            {isAz
              ? '3D Taverna Masası və Kampaniya qaydaları hazırlandı.'
              : '3D Tavern Stage & Modular Ruleset initialized.'}
          </span>
          <button
            type="button"
            className="action-btn-gold"
            onClick={() => setShowIntroCurtain(false)}
          >
            <Play size={15} />
            <span>{isAz ? 'Masada Otur və Başla' : 'Take Your Seat & Begin'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function CampaignSetupWizardModal() {
  const language = useLandingStore((s) => s.language);
  const isAz = language === 'az';

  const showSetupWizard = useGameEngineStore((s) => s.showSetupWizard);
  const setShowSetupWizard = useGameEngineStore((s) => s.setShowSetupWizard);
  const currentCampaign = useGameEngineStore((s) => s.campaign);
  const currentMechanics = useGameEngineStore((s) => s.mechanics);
  const statDefs = useGameEngineStore((s) => s.statDefs);
  const addCustomStatDef = useGameEngineStore((s) => s.addCustomStatDef);
  const applyCampaignSetupWizard = useGameEngineStore((s) => s.applyCampaignSetupWizard);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState(currentCampaign.name);
  const [nameError, setNameError] = useState(false);
  const [dmName, setDmName] = useState(currentCampaign.dmName);
  const [currencyName, setCurrencyName] = useState(currentMechanics.currencyName);
  const [campaignCode, setCampaignCode] = useState(currentCampaign.campaignCode);
  const [startingStage, setStartingStage] = useState<'story-cards' | 'figurine-map' | 'living-world'>(
    currentCampaign.startingStage
  );

  // Step 2: Progression & 3D Dice Tray
  const [levelSystem, setLevelSystem] = useState<LevelSystemKind>(currentCampaign.levelSystem);
  const [progression, setProgression] = useState<ProgressionSystem>(currentMechanics.progression);
  const [dicePresentation, setDicePresentation] = useState<DicePresentationMode>(
    currentCampaign.dicePresentation
  );

  // Step 3: 45 Point-Buy Pool & World Stats
  const [startingStatPoints, setStartingStatPoints] = useState<number>(45);
  const [startingMoney, setStartingMoney] = useState<number>(100);
  const [statPointPermission, setStatPointPermission] = useState<StatPointPermission>('PLAYER_CAN_SPEND');
  const [zeroBasePointBuy, setZeroBasePointBuy] = useState<boolean>(true);
  const [diceStatsEnabled, setDiceStatsEnabled] = useState<boolean>(true);
  const [enabledStats, setEnabledStats] = useState<string[]>(statDefs.map((s) => s.code));
  const [newCustomStat, setNewCustomStat] = useState('');

  // Step 4: 3D Modules & Intro Video
  const [hpEnabled, setHpEnabled] = useState<boolean>(currentMechanics.hpEnabled);
  const [cardsEnabled, setCardsEnabled] = useState<boolean>(currentMechanics.cardsEnabled);
  const [physicalStatsEnabled, setPhysicalStatsEnabled] = useState<boolean>(currentMechanics.physicalStatsEnabled);
  const [weaponBondEnabled, setWeaponBondEnabled] = useState<boolean>(true);
  const [bondSystemName, setBondSystemName] = useState(currentMechanics.bondSystemName);
  const [introVideoUrl, setIntroVideoUrl] = useState('');
  const [introSkipMode, setIntroSkipMode] = useState<'ALWAYS' | 'AFTER_FIRST' | 'NEVER'>('ALWAYS');

  if (!showSetupWizard) return null;

  const toggleStatCode = (code: string) => {
    setEnabledStats((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const applyPhysicalOnlyPreset = () => {
    setDiceStatsEnabled(false);
    setPhysicalStatsEnabled(true);
  };

  const handleNext = () => {
    if (step === 1 && !name.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    setStep((prev) => (prev < 4 ? ((prev + 1) as 1 | 2 | 3 | 4) : prev));
  };

  const handleCreateAndStart = () => {
    if (!name.trim()) {
      setStep(1);
      setNameError(true);
      return;
    }

    applyCampaignSetupWizard({
      identity: {
        name: name.trim(),
        dmName: dmName.trim() || 'Master DM',
        campaignCode: campaignCode.trim() || generateUnambiguousCampaignCode(),
        startingStage,
        levelSystem,
        startingStatPoints,
        startingMoney,
        statPointPermission,
        dicePresentation,
        weaponBondEnabled,
        introVideoUrl: introVideoUrl.trim() || undefined,
        introSkipMode,
      },
      mechanics: {
        hpEnabled,
        diceStatsEnabled,
        physicalStatsEnabled,
        cardsEnabled,
        progression: levelSystem === 'NO_LEVEL_SEQUENCE' ? 'NO_LEVEL_SEQUENCE' : progression,
        currencyName: currencyName.trim() || 'Gold',
        bondSystemName: bondSystemName.trim() || 'Bond',
      },
      enabledStatCodes: enabledStats,
      zeroBasePointBuy,
      lang: language,
    });
  };

  return (
    <div className="modal-backdrop" onClick={() => setShowSetupWizard(false)}>
      <div className="wizard-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header + 4-Step Pill Progress */}
        <div className="wizard-header">
          <div>
            <div className="asset-modal-badge">
              <Wand2 size={13} />
              <span>{isAz ? '3D KAMPANİYA QURMA SEHRBAZI' : '3D CAMPAIGN SETUP WIZARD'}</span>
            </div>
            <h2>{isAz ? 'Yeni 3D Kampaniya Yarat və Tənzimlə' : 'Create & Configure 3D Campaign'}</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={() => setShowSetupWizard(false)}>
            <X size={17} />
          </button>
        </div>

        <div className="wizard-steps-bar">
          {[
            { n: 1, en: '1. Identity & Stage', az: '1. Kimlik & Səhnə' },
            { n: 2, en: '2. Progression & Dice', az: '2. Sistem & Zər' },
            { n: 3, en: '3. 45-Pt Stat Pool', az: '3. 45 Stat & Büdcə' },
            { n: 4, en: '4. Modules & Intro', az: '4. Modullar & İntro' },
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              className={`wiz-step-pill ${step === s.n ? 'is-active' : step > s.n ? 'is-done' : ''}`}
              onClick={() => {
                if (name.trim()) setStep(s.n as 1 | 2 | 3 | 4);
                else setNameError(true);
              }}
            >
              {isAz ? s.az : s.en}
            </button>
          ))}
        </div>

        {/* STEP 1: IDENTITY & 3D STARTING STAGE */}
        {step === 1 && (
          <div className="wizard-body">
            <div className="wiz-two-col">
              <div className="field-group">
                <label>{isAz ? 'Kampaniya Adı (Məcburi) *' : 'Campaign Name (Required) *'}</label>
                <input
                  type="text"
                  className={`dark-input ${nameError ? 'input-error' : ''}`}
                  placeholder={isAz ? 'Məs: Dumanlı Yolayrıcı' : 'e.g. Whispering Crossroads'}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (e.target.value.trim()) setNameError(false);
                  }}
                />
                {nameError && (
                  <span className="error-note">
                    {isAz ? 'Başlamaq üçün kampaniya adı yazılmalıdır.' : 'Campaign name is required to continue.'}
                  </span>
                )}
              </div>

              <div className="field-group">
                <label>{isAz ? 'Master DM Adı' : 'Master DM Name'}</label>
                <input
                  type="text"
                  className="dark-input"
                  value={dmName}
                  onChange={(e) => setDmName(e.target.value)}
                />
              </div>
            </div>

            <div className="wiz-two-col">
              <div className="field-group">
                <label>{isAz ? 'Valyuta Adı (məs: Qızıl, Duman Tacı)' : 'Currency Name (e.g. Gold, Mist Crowns)'}</label>
                <input
                  type="text"
                  className="dark-input"
                  value={currencyName}
                  onChange={(e) => setCurrencyName(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label>{isAz ? 'Kampaniya Kodu (Avtomatik 6 simvol)' : 'Campaign Room Code (Auto 6-char)'}</label>
                <div className="forge-inline-inputs" style={{ marginBottom: 0 }}>
                  <input
                    type="text"
                    maxLength={8}
                    className="dark-input"
                    value={campaignCode}
                    onChange={(e) => setCampaignCode(e.target.value.toUpperCase())}
                  />
                  <button
                    type="button"
                    className="action-btn-ghost"
                    onClick={() => setCampaignCode(generateUnambiguousCampaignCode())}
                    title="Regenerate code"
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>
            </div>

            <div className="field-group">
              <label>{isAz ? 'Başlanğıc 3D Təqdimat Rejimi' : 'Starting 3D Presentation Stage'}</label>
              <div className="wiz-radio-cards">
                {[
                  {
                    id: 'story-cards',
                    en: '01 · Seated Tavern Table (Cards or Sheet)',
                    az: '01 · Taverna Masası (Kart və ya Səhifə)',
                  },
                  {
                    id: 'figurine-map',
                    en: '02 · 3D Figurine Battle Board',
                    az: '02 · 3D Fiqurlu Masaüstü Xəritə',
                  },
                  {
                    id: 'living-world',
                    en: '03 · Wizard Portal → 3D Living World',
                    az: '03 · Büyücü Keçidi → 3D Canlı Dünya',
                  },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`wiz-radio-card ${startingStage === st.id ? 'is-selected' : ''}`}
                    onClick={() => setStartingStage(st.id as typeof startingStage)}
                  >
                    <span>{isAz ? st.az : st.en}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: ARCHITECTURE, PROGRESSION & 3D DICE TRAY */}
        {step === 2 && (
          <div className="wizard-body">
            <div className="field-group">
              <label>{isAz ? 'Səviyyə & Mexanizm Sistemi' : 'Level & Ascension System'}</label>
              <div className="wiz-stack-options">
                {[
                  {
                    id: 'XP_AND_SACRIFICE' as LevelSystemKind,
                    en: '⚔️ XP + Sacrifice (Classic RPG Leveling)',
                    az: '⚔️ XP + Qurbanlıq (Klassik Səviyyə Sistemi)',
                  },
                  {
                    id: 'MANUAL' as LevelSystemKind,
                    en: '🎭 Manual (Pure Master DM Milestone Control)',
                    az: '🎭 Əl ilə (Tam Master DM İdarəsi)',
                  },
                  {
                    id: 'NO_LEVEL_SEQUENCE' as LevelSystemKind,
                    en: '🔮 Veil Pathway / Sequence Mode (Ranks 9 → 0, Digestion % & Sanity)',
                    az: '🔮 Duman Yolu / Sekans Rejimi (9 → 0 Rütbə, Həzm % və Ağıl)',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`wiz-option-row ${levelSystem === opt.id ? 'is-selected' : ''}`}
                    onClick={() => setLevelSystem(opt.id)}
                  >
                    <span>{isAz ? opt.az : opt.en}</span>
                    {levelSystem === opt.id && <Check size={15} />}
                  </button>
                ))}
              </div>
            </div>

            {levelSystem !== 'NO_LEVEL_SEQUENCE' && (
              <div className="field-group">
                <label>{isAz ? 'Bacarıq Ağacı (Ability Tree) Qaydaları' : 'Ability Tree Integration'}</label>
                <div className="wiz-radio-cards">
                  {[
                    { id: 'LEVEL_AND_ABILITY_TREE', en: 'Level + Ability Tree', az: 'Səviyyə + Bacarıq Ağacı' },
                    { id: 'ABILITY_TREE_ONLY', en: 'Ability Tree Only', az: 'Yalnız Bacarıq Ağacı' },
                    { id: 'LEVEL_ONLY', en: 'Level Only (Hide Tree)', az: 'Yalnız Səviyyə (Ağacsız)' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`wiz-radio-card ${progression === p.id ? 'is-selected' : ''}`}
                      onClick={() => setProgression(p.id as ProgressionSystem)}
                    >
                      <span>{isAz ? p.az : p.en}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="field-group">
              <label>{isAz ? '3D Zər Atma Görünüşü' : '3D Dice Presentation Mode'}</label>
              <div className="wiz-two-col">
                <button
                  type="button"
                  className={`wiz-radio-card ${dicePresentation === 'CINEMATIC_TRAY' ? 'is-selected' : ''}`}
                  onClick={() => setDicePresentation('CINEMATIC_TRAY')}
                >
                  <strong>{isAz ? '🪵 Kinematik Taxta Masa' : '🪵 Cinematic Tavern Oak Tray'}</strong>
                  <small>{isAz ? '3D sıçrayış, halqa effekti və fokus' : 'Multi-bounce physics & shockwave halo'}</small>
                </button>
                <button
                  type="button"
                  className={`wiz-radio-card ${dicePresentation === 'FAST_TRAYLESS' ? 'is-selected' : ''}`}
                  onClick={() => setDicePresentation('FAST_TRAYLESS')}
                >
                  <strong>{isAz ? '⚡ Sürətli Havada Zər' : '⚡ Fast Trayless Spin'}</strong>
                  <small>{isAz ? 'Gecikməsiz sürətli döyüş zəri' : 'Instant airborne 3D polyhedron spin'}</small>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: 45 STARTING STAT POINTS & WORLD STAT SELECTION */}
        {step === 3 && (
          <div className="wizard-body">
            <div className="wiz-two-col">
              <div className="stepper-box">
                <span>{isAz ? 'Başlanğıc Paylanan Stat Xalı' : 'Starting Stat Point-Buy Pool'}</span>
                <div className="stepper-controls">
                  <button
                    type="button"
                    onClick={() => setStartingStatPoints((v) => Math.max(10, v - 5))}
                  >
                    -5
                  </button>
                  <strong>{startingStatPoints} pts</strong>
                  <button type="button" onClick={() => setStartingStatPoints((v) => v + 5)}>
                    +5
                  </button>
                </div>
              </div>

              <div className="stepper-box">
                <span>{isAz ? `Başlanğıc Büdcə (${currencyName})` : `Starting Purse (${currencyName})`}</span>
                <div className="stepper-controls">
                  <button type="button" onClick={() => setStartingMoney((v) => Math.max(0, v - 25))}>
                    -25
                  </button>
                  <strong>{startingMoney}</strong>
                  <button type="button" onClick={() => setStartingMoney((v) => v + 25)}>
                    +25
                  </button>
                </div>
              </div>
            </div>

            <div className="wiz-two-col">
              <button
                type="button"
                className={`wiz-option-row ${zeroBasePointBuy ? 'is-selected' : ''}`}
                onClick={() => setZeroBasePointBuy((v) => !v)}
              >
                <span>
                  {isAz
                    ? `0 Bazadan Başla (Oyunçu ${startingStatPoints} xalı özü paylasın)`
                    : `Start Base Stats at 0 (Player distributes ${startingStatPoints} pts)`}
                </span>
                {zeroBasePointBuy && <Check size={14} />}
              </button>

              <button
                type="button"
                className={`wiz-option-row ${!diceStatsEnabled ? 'is-selected' : ''}`}
                onClick={() => (diceStatsEnabled ? applyPhysicalOnlyPreset() : setDiceStatsEnabled(true))}
              >
                <span>
                  <Sliders size={13} />{' '}
                  {!diceStatsEnabled
                    ? isAz
                      ? 'Yalnız Fiziki Statlar Aktivdir (kq, m/s)'
                      : 'Physical-Only Mode Active (kg, m/s)'
                    : isAz
                    ? '1-Klik: Yalnız Fiziki Stat Sisteminə Keç'
                    : '1-Click: Switch to Physical-Only Stats'}
                </span>
              </button>
            </div>

            <div className="field-group">
              <label>{isAz ? 'Stat Xalı Xərcləmə İcazəsi' : 'Stat Point Allocation Permission'}</label>
              <div className="wiz-radio-cards">
                {[
                  { id: 'PLAYER_CAN_SPEND', en: 'Player Distributes Freely', az: 'Oyunçu Özü Paylayır' },
                  { id: 'PLAYER_APPROVE_REQUIRED', en: 'Requires DM Approval', az: 'DM Təsdiqi Tələb Olunur' },
                  { id: 'DM_ONLY', en: 'DM Only', az: 'Yalnız DM' },
                ].map((perm) => (
                  <button
                    key={perm.id}
                    type="button"
                    className={`wiz-radio-card ${statPointPermission === perm.id ? 'is-selected' : ''}`}
                    onClick={() => setStatPointPermission(perm.id as StatPointPermission)}
                  >
                    <span>{isAz ? perm.az : perm.en}</span>
                  </button>
                ))}
              </div>
            </div>

            {diceStatsEnabled && (
              <div className="field-group">
                <label>
                  {isAz
                    ? 'Dünyada Mövcud Statları Seç (İstəmədiyini söndür və ya yenisini yarat)'
                    : 'Select Active World Stats (Disable STR or add custom stats)'}
                </label>
                <div className="stat-toggle-chips">
                  {statDefs.map((st) => {
                    const active = enabledStats.includes(st.code);
                    return (
                      <button
                        key={st.code}
                        type="button"
                        className={`stat-pick-chip ${active ? 'is-on' : 'is-off'}`}
                        onClick={() => toggleStatCode(st.code)}
                      >
                        <strong>{st.code}</strong>
                        <span>{st.label[language]}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="forge-inline-inputs" style={{ marginTop: 8, marginBottom: 0 }}>
                  <input
                    type="text"
                    className="dark-input"
                    placeholder={isAz ? 'Yeni stat əlavə et (məs: HONOR, SANITY)' : 'Add new stat code (e.g. HONOR, FAITH)'}
                    value={newCustomStat}
                    onChange={(e) => setNewCustomStat(e.target.value)}
                  />
                  <button
                    type="button"
                    className="gold-icon-btn"
                    onClick={() => {
                      const code = newCustomStat.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
                      if (code) {
                        addCustomStatDef(code, code, code);
                        setEnabledStats((prev) => Array.from(new Set([...prev, code])));
                        setNewCustomStat('');
                      }
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: 3D MODULES & CAMPAIGN INTRO VIDEO */}
        {step === 4 && (
          <div className="wizard-body">
            <div className="wiz-two-col">
              <button
                type="button"
                className={`wiz-option-row ${hpEnabled ? 'is-selected' : ''}`}
                onClick={() => setHpEnabled((v) => !v)}
              >
                <span>
                  {hpEnabled
                    ? isAz
                      ? '❤️ HP Sistemi: AÇIQ'
                      : '❤️ Classic HP Vitality: ON'
                    : isAz
                    ? '🧠 HP SÖNDÜRÜLÜB (Ağıl % və Status)'
                    : '🧠 HP DISABLED (Sanity % & Status)'}
                </span>
              </button>

              <button
                type="button"
                className={`wiz-option-row ${cardsEnabled ? 'is-selected' : ''}`}
                onClick={() => setCardsEnabled((v) => !v)}
              >
                <span>
                  {cardsEnabled
                    ? isAz
                      ? '🃏 Büyülü Masa Kartları: AÇIQ'
                      : '🃏 Enchanted Tabletop Cards: ON'
                    : isAz
                    ? '📜 Kartsız Hekayə & Vərəq Rejimi'
                    : '📜 Cardless Story & Sheet Mode'}
                </span>
              </button>

              <button
                type="button"
                className={`wiz-option-row ${physicalStatsEnabled ? 'is-selected' : ''}`}
                onClick={() => setPhysicalStatsEnabled((v) => !v)}
              >
                <span>
                  {isAz ? '⚡ Fiziki Ölçü Statları (kq, m/s): ' : '⚡ Physical Unit Stats (kg, m/s): '}
                  {physicalStatsEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                className={`wiz-option-row ${weaponBondEnabled ? 'is-selected' : ''}`}
                onClick={() => setWeaponBondEnabled((v) => !v)}
              >
                <span>
                  {isAz ? '🔗 Silah Bağı (Bond) Sistemi: ' : '🔗 Weapon Bond System: '}
                  {weaponBondEnabled ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {weaponBondEnabled && (
              <div className="field-group">
                <label>{isAz ? 'Bağ Sisteminin Adı (Bond / Sequence / Mastery)' : 'Custom Bond System Name'}</label>
                <input
                  type="text"
                  className="dark-input"
                  value={bondSystemName}
                  onChange={(e) => setBondSystemName(e.target.value)}
                />
              </div>
            )}

            <div className="field-group">
              <label>
                <Film size={13} />{' '}
                {isAz
                  ? 'Kampaniya Giriş Videosu / İntro (İstəyə bağlı .mp4 və ya URL)'
                  : 'Campaign Intro Video / Cinematic Briefing (Optional .mp4 or URL)'}
              </label>
              <div className="forge-inline-inputs">
                <input
                  type="text"
                  className="dark-input"
                  placeholder={isAz ? 'Video linki və ya boş burax (Kinematik İntro Pərdəsi)' : 'Video URL or leave blank for Cinematic Intro Curtain'}
                  value={introVideoUrl}
                  onChange={(e) => setIntroVideoUrl(e.target.value)}
                />
                <label className="mini-upload-btn" style={{ flex: '0 0 auto' }}>
                  <Upload size={13} />
                  <span>{isAz ? 'Video Seç' : 'Pick Video'}</span>
                  <input
                    type="file"
                    accept="video/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setIntroVideoUrl(URL.createObjectURL(f));
                    }}
                  />
                </label>
              </div>
              <div className="wiz-radio-cards">
                {[
                  { id: 'ALWAYS', en: 'Skip Allowed Anytime', az: 'Həmişə Keçilə Bilər' },
                  { id: 'AFTER_FIRST', en: 'Skip After 1st Watch', az: '1-ci İzləmədən Sonra Keç' },
                  { id: 'NEVER', en: 'Unskippable Cinematic', az: 'Keçilməz İntro' },
                ].map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    className={`wiz-radio-card ${introSkipMode === sk.id ? 'is-selected' : ''}`}
                    onClick={() => setIntroSkipMode(sk.id as typeof introSkipMode)}
                  >
                    <span>{isAz ? sk.az : sk.en}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="wizard-footer">
          {step > 1 ? (
            <button
              type="button"
              className="nav-pill-btn"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
            >
              <ChevronLeft size={15} />
              <span>{isAz ? 'Geri' : 'Back'}</span>
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button type="button" className="action-btn-gold" onClick={handleNext}>
              <span>{isAz ? 'Növbəti Addım' : 'Next Step'}</span>
              <ChevronRight size={15} />
            </button>
          ) : (
            <button type="button" className="action-btn-gold" onClick={handleCreateAndStart}>
              <Sparkles size={15} />
              <span>{isAz ? 'Kampaniyanı Yarat və Başla' : 'Create Campaign & Start'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
