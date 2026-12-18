import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  BarChart3,
  BookOpen,
  Check,
  ChevronRight,
  Coins,
  Crown,
  Dices,
  Eye,
  EyeOff,
  GitBranch,
  Globe,
  ImagePlus,
  Layers,
  Lock,
  Map as MapIcon,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trophy,
  Unlock,
  Upload,
  UserCheck,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { useLandingStore } from '../store/useLandingStore';
import { EngineDockTab, SeatCameraTilt, useGameEngineStore } from '../store/useGameEngineStore';
import { useTableSettingsStore, type StoryToneId } from '../store/useTableSettingsStore';
import { SeatedTableOneScene } from '../scene/SeatedTableOneScene';
import {
  calculateFinalDiceStat,
  calculateFinalPhysicalStat,
  checkAbilityNodeUnlock,
  collectCharacterModifiers,
} from '../engine/rulesEngine';
import { PLAYER_ROSTER_CHARACTERS } from '../engine/characterRoster';
import {
  CharacterExpression,
  HandItemStyle,
  HatStyle,
  LibraryVisibilityTier,
  ProgressionSystem,
} from '../engine/types';
import { CampaignIntroCurtain, CampaignSetupWizardModal } from './CampaignSetupWizardModal';
import { InGameEnchantedCardHand } from './InGameEnchantedCardHand';
import { TabletopImageMapBoard } from './TabletopImageMapBoard';
import { useTableMapBoardStore } from '../store/useTableMapBoardStore';

const HAT_OPTIONS: { id: HatStyle; en: string; az: string }[] = [
  { id: 'none', en: 'No Hat', az: 'Papaqsız' },
  { id: 'wizard-hat', en: 'Wizard Hat', az: 'Büyücü Papağı' },
  { id: 'knight-helm', en: 'Knight Helm', az: 'Dəbilqə' },
  { id: 'ranger-hood', en: 'Ranger Hood', az: 'Oxçu Başlığı' },
  { id: 'crown', en: 'Royal Crown', az: 'Qızıl Tac' },
  { id: 'tricorne', en: 'Tricorne', az: 'Səyyah' },
];

const HAND_OPTIONS: { id: HandItemStyle; en: string; az: string }[] = [
  { id: 'none', en: 'Empty', az: 'Boş' },
  { id: 'sword', en: 'Sword', az: 'Qılınc' },
  { id: 'moonbow', en: 'Moonbow', az: 'Runa Kamanı' },
  { id: 'wizard-staff', en: 'Crystal Staff', az: 'Kristal Əsa' },
  { id: 'sealed-lantern', en: 'Relic Lantern', az: 'Möhürlü Fənər' },
  { id: 'tankard', en: 'Ale Mug', az: 'Pivə Parçı' },
];

const EXPRESSION_OPTIONS: { id: CharacterExpression; label: string }[] = [
  { id: 'neutral', label: '🙂 Normal' },
  { id: 'happy', label: '😄 Happy' },
  { id: 'talking', label: '🗣️ Talk' },
  { id: 'lucky-star', label: '🤩 Crit ★' },
  { id: 'shocked', label: '😱 Shock' },
  { id: 'sweat', label: '😰 Sweat' },
];

const COLOR_SWATCHES = ['#1e3a8a', '#14532d', '#7c2d12', '#2e1065', '#991b1b', '#0f766e', '#374151', '#b45309'];

export function TableOneWorkspace() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setTablePlayStyle = useLandingStore((s) => s.setTablePlayStyle);
  const setCustomDieSides = useLandingStore((s) => s.setCustomDieSides);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const table1Settings = useTableSettingsStore((s) => s.table1);
  const updateTable1 = useTableSettingsStore((s) => s.updateTable1);
  const applyTableOneSettings = useGameEngineStore((s) => s.applyTableOneSettings);
  const isAz = language === 'az';

  const {
    campaign,
    setShowSetupWizard,
    activeRoleView,
    seatTilt,
    setSeatTilt,
    activeDockTab,
    toggleDockTab,
    closeDockPopover,
    activeCharacterId,
    setActiveCharacterId,
    mechanics,
    statDefs,
    physicalStatDefs,
    globalLibrary,
    customDice,
    percentChecks,
    abilityTree,
    achievements,
    characters,
    rollLog,
    consecutiveMaxRolls,
    consecutiveNatOnes,
    toasts,
    activeMap,
    customMaps,
    fogOfWarEnabled,
    toggleCampaignMechanic,
    setCampaignProgression,
    addCustomStatDef,
    allocateStatPoint,
    approvePendingStatPoints,
    resetCharacterToZeroPointBuy,
    pullLibraryCardToActiveCharacter,
    deduplicateCharacterInventory,
    castPlayableCard,
    toggleBindPlayableCard,
    sellPlayableCardToCompanion,
    toggleUnsealArtifactCard,
    addCustomDie,
    rollDie,
    runPercentCheck,
    unlockAbilityNode,
    placeMapOnTable,
    uploadCustomMapImage,
    toggleFogOfWar,
    updateCharacterAppearance,
    addCustomReactionRule,
    dismissToast,
  } = useGameEngineStore();

  const [secretRollToggle, setSecretRollToggle] = useState(false);
  const [hideTableHud, setHideTableHud] = useState(false);

  const isBoardOpen = useTableMapBoardStore((s) => s.isBoardOpen);
  const toggleBoardOpen = useTableMapBoardStore((s) => s.toggleBoardOpen);
  const setBoardOpen = useTableMapBoardStore((s) => s.setBoardOpen);
  const isMapTuckedAside = useTableMapBoardStore((s) => s.isMapTuckedAside);
  const setMapTuckedAside = useTableMapBoardStore((s) => s.setMapTuckedAside);

  // Dice Forge local inputs
  const [showDiceForgeForm, setShowDiceForgeForm] = useState(false);
  const [forgeName, setForgeName] = useState('');
  const [forgeSides, setForgeSides] = useState(20);
  const [forgeBaseColor, setForgeBaseColor] = useState('#1d1426');
  const [forgeAccentColor, setForgeAccentColor] = useState('#f59e0b');
  const [forgeStatBonus, setForgeStatBonus] = useState('LUCK');
  const [forgeFaceImg, setForgeFaceImg] = useState<string | undefined>(undefined);
  const [forgeGlbUrl, setForgeGlbUrl] = useState<string | undefined>(undefined);
  const [forgeGlbName, setForgeGlbName] = useState<string | undefined>(undefined);

  // Library Filter & Search
  const [libTierFilter, setLibTierFilter] = useState<'ALL' | LibraryVisibilityTier>('ALL');
  const [libSearch, setLibSearch] = useState('');

  // Ability Tree & Custom Stat / Reaction
  const [selectedNodeId, setSelectedNodeId] = useState<string>('node-root');
  const [treeNotice, setTreeNotice] = useState<string | null>(null);
  const [newStatCode, setNewStatCode] = useState('');
  const [newStatLabel, setNewStatLabel] = useState('');
  const [newReactionName, setNewReactionName] = useState('');
  const [newReactionStreak, setNewReactionStreak] = useState(2);

  const activeChar = characters.find((c) => c.id === activeCharacterId) ?? characters[3];
  const activeCharMods = collectCharacterModifiers(activeChar, abilityTree);
  const unlockedAchievementIds = achievements.filter((a) => a.unlockedAt).map((a) => a.id);
  const selectedNode = abilityTree.find((n) => n.id === selectedNodeId) ?? abilityTree[0];
  const pendingPointsSum = Object.values(activeChar.pendingStatAllocations).reduce((a, b) => a + b, 0);

  const treesVisible = mechanics.progression !== 'LEVEL_ONLY';
  const selectedAvatar = PLAYER_ROSTER_CHARACTERS.find((avatar) => avatar.id === table1Settings.playerAvatarId);

  useEffect(() => {
    applyTableOneSettings(table1Settings);
    setTablePlayStyle(table1Settings.playStyle);
    setCustomDieSides(table1Settings.dieSides);
  }, [applyTableOneSettings, setCustomDieSides, setTablePlayStyle, table1Settings]);

  const toggleHpSetting = () => updateTable1({ hpEnabled: !table1Settings.hpEnabled });
  const toggleCardStyle = () =>
    updateTable1({ playStyle: table1Settings.playStyle === 'cards' ? 'cardless-sheet' : 'cards' });

  const toneNames: Record<StoryToneId, { en: string; az: string }> = {
    'classic-fantasy': { en: 'Classic Fantasy', az: 'Klassik Fantaziya' },
    'dark-mystery': { en: 'Dark Mystery', az: 'Qaranlıq Sirr' },
    'tavern-comedy': { en: 'Tavern Comedy', az: 'Taverna Komediyası' },
    'epic-war': { en: 'Epic War', az: 'Epik Müharibə' },
  };

  const DOCK_TABS: { id: EngineDockTab; icon: React.ReactNode; en: string; az: string; hidden?: boolean }[] = [
    { id: 'dice', icon: <Dices size={15} />, en: 'Dice', az: 'Zər' },
    { id: 'inventory', icon: <Backpack size={15} />, en: `Inventory (${activeChar.inventoryCards.length})`, az: `İnventar (${activeChar.inventoryCards.length})` },
    { id: 'sheet', icon: <BarChart3 size={15} />, en: 'Sheet & Pts', az: 'Stat & Xal' },
    { id: 'tree', icon: <GitBranch size={15} />, en: 'Tree', az: 'Ağac', hidden: !treesVisible },
    { id: 'library', icon: <BookOpen size={15} />, en: 'Library', az: 'Kitabxana', hidden: activeRoleView === 'player' },
    { id: 'map-rules', icon: <MapIcon size={15} />, en: 'Map & DM', az: 'Xəritə & DM' },
    { id: 'avatar', icon: <UserCheck size={15} />, en: 'Pawns', az: 'Fiqur' },
    { id: 'reactions', icon: <Trophy size={15} />, en: 'Reactions', az: 'Reaksiya' },
  ];

  const handleCreateDie = (e: React.FormEvent) => {
    e.preventDefault();
    addCustomDie({
      nameEn: forgeName.trim() || (forgeGlbName ? `3D ${forgeGlbName}` : `Forged D${forgeSides}`),
      nameAz: forgeName.trim() || `Fərdi D${forgeSides}`,
      sides: forgeSides,
      baseColor: forgeBaseColor,
      accentColor: forgeAccentColor,
      numberColor: '#fff8eb',
      faceImageUrl: forgeFaceImg,
      glbUrl: forgeGlbUrl,
      statBonusCode: forgeStatBonus || undefined,
      flatModifier: 0,
    });
    setForgeName('');
    setForgeFaceImg(undefined);
    setForgeGlbUrl(undefined);
    setForgeGlbName(undefined);
    setShowDiceForgeForm(false);
  };

  const filteredLibrary = globalLibrary.filter((item) => {
    if (libTierFilter !== 'ALL' && item.visibility !== libTierFilter) return false;
    if (libSearch.trim()) {
      const q = libSearch.toLowerCase();
      return (
        item.title.en.toLowerCase().includes(q) ||
        item.title.az.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const quickRollBySides = (sides: number) => {
    const match = customDice.find((d) => d.sides === sides) ?? customDice[0];
    if (!match) return;
    setSeatTilt('table-map');
    rollDie(match.id, {
      isSecret: activeRoleView === 'dm' && secretRollToggle,
      lang: language,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;
      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setHideTableHud((v) => !v);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleBoardOpen();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        const nextTuck = !isMapTuckedAside;
        setMapTuckedAside(nextTuck);
        if (nextTuck) setSeatTilt('table-map');
      } else if (e.key === 'r' || e.key === 'R' || e.key === ' ') {
        if (isBoardOpen) return;
        e.preventDefault();
        quickRollBySides(20);
      } else if (e.key === '1') {
        setSeatTilt('companions');
      } else if (e.key === '2') {
        setSeatTilt('balanced');
      } else if (e.key === '3') {
        setSeatTilt('table-map');
      } else if (e.key === 'Escape') {
        if (isBoardOpen) {
          setBoardOpen(false);
        } else if (activeDockTab) {
          closeDockPopover();
        } else if (hideTableHud) {
          setHideTableHud(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isBoardOpen,
    isMapTuckedAside,
    activeDockTab,
    hideTableHud,
    toggleBoardOpen,
    setBoardOpen,
    setMapTuckedAside,
    setSeatTilt,
    closeDockPopover,
    customDice,
    activeRoleView,
    secretRollToggle,
    language,
  ]);

  return (
    <div className="table1-workspace-root">
      {/* FULL-SCREEN 3D SEATED TABLE 01 STAGE */}
      <div className="table1-3d-viewport">
        <SeatedTableOneScene hideTableHud={hideTableHud} />
      </div>

      {hideTableHud && (
        <button
          type="button"
          data-testid="table1-restore-hud-btn"
          onClick={() => setHideTableHud(false)}
          title={isAz ? 'HUD-u Göstər (H)' : 'Show HUD (H)'}
          style={{
            position: 'fixed',
            top: 14,
            right: 14,
            zIndex: 45,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 11px',
            borderRadius: 10,
            border: '1px solid rgba(212, 168, 75, 0.45)',
            background: 'rgba(18, 13, 10, 0.92)',
            color: '#f5d68a',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <Eye size={14} />
          <span>HUD (H)</span>
        </button>
      )}

      {/* FLOATING ACHIEVEMENT & REACTION TOASTS */}
      {toasts.length > 0 && (
        <div className="reaction-toast-stack">
          {toasts.map((toast) => (
            <div key={toast.id} className={`reaction-toast rarity-${toast.rarity}`}>
              <span className="toast-emoji">{toast.icon}</span>
              <div className="toast-copy">
                <span className="toast-kicker">
                  {isAz ? 'MISTY REALMS BİLDİRİŞİ' : 'MISTY REALMS EVENT'}
                </span>
                <strong>{toast.title}</strong>
                <span>{toast.subtitle}</span>
              </div>
              <button type="button" className="toast-close" onClick={() => dismissToast(toast.id)}>
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ULTRA-SLIM TOP SANCTUARY BAR */}
      {!hideTableHud && (
      <header className="ws-topbar">
        <div className="ws-top-left">
          <button
            type="button"
            className="ws-back-btn"
            data-testid="table1-back-lobby"
            onClick={() => setActiveView('landing')}
          >
            <ArrowLeft size={14} />
            <span>{isAz ? 'Lobbi' : 'Lobby'}</span>
          </button>

          {/* Active Campaign Pill + 4-Step Setup Wizard Trigger */}
          <button
            type="button"
            className="ws-campaign-pill"
            onClick={() => setShowSetupWizard(true)}
            title={isAz ? 'Kampaniya Setup Wizard aç' : 'Open 3D Campaign Setup Wizard'}
          >
            <Wand2 size={13} className="gold-icon" />
            <strong>{campaign.name}</strong>
            <code>{campaign.campaignCode}</code>
            <span className="wiz-trigger-tag">{isAz ? 'Yeni / Ayarla' : 'Setup Wizard'}</span>
          </button>
        </div>

        {/* Compact Character Vitals Strip */}
        <div className="ws-char-telemetry">
          <span className="ws-char-name">{activeChar.name}</span>
          <span className="ws-chip">
            👥 {table1Settings.playerCount} {isAz ? 'iştirakçı' : 'players'}
          </span>
          <span className="ws-chip">
            🎭 {isAz ? toneNames[table1Settings.tone].az : toneNames[table1Settings.tone].en}
          </span>
          {selectedAvatar && table1Settings.sessionRole === 'player' && (
            <span className="ws-chip">{isAz ? selectedAvatar.nameAz : selectedAvatar.nameEn}</span>
          )}
          <span className="ws-chip">
            {mechanics.hpEnabled
              ? `❤️ ${activeChar.hp}/${activeChar.maxHp}`
              : `🧠 ${activeChar.sanity}%${activeChar.isLosingControl ? ' ⚠️' : ''}`}
          </span>
          <span className="ws-chip">
            🪙 {activeChar.currency} <small>{mechanics.currencyName}</small>
          </span>
          {activeChar.unspentStatPoints > 0 && (
            <button
              type="button"
              className="ws-unspent-pill"
              onClick={() => toggleDockTab('sheet')}
            >
              +{activeChar.unspentStatPoints} {isAz ? 'Stat Xalı' : 'Pts'}
            </button>
          )}
          {consecutiveMaxRolls > 0 && (
            <span className="ws-chip is-hot">🔥 {consecutiveMaxRolls}/3</span>
          )}
        </div>

        <div className="ws-top-right">
          <div className="ws-role-switch">
            <button
              type="button"
              className={activeRoleView === 'dm' ? 'is-active' : ''}
              onClick={() => updateTable1({ sessionRole: 'dm' })}
            >
              <Eye size={12} />
              <span>DM</span>
            </button>
            <button
              type="button"
              className={activeRoleView === 'player' ? 'is-active' : ''}
              onClick={() => updateTable1({ sessionRole: 'player' })}
            >
              <Shield size={12} />
              <span>{isAz ? 'Oyunçu' : 'Player'}</span>
            </button>
          </div>

          <div className="lang-switch">
            <Globe size={12} className="lang-globe" />
            <button type="button" className={`lang-btn ${language === 'en' ? 'is-active' : ''}`} onClick={() => setLanguage('en')}>
              EN
            </button>
            <button type="button" className={`lang-btn ${language === 'az' ? 'is-active' : ''}`} onClick={() => setLanguage('az')}>
              AZ
            </button>
          </div>

          <button
            type="button"
            className="ws-back-btn"
            data-testid="table1-hud-toggle"
            onClick={() => setHideTableHud(true)}
            title={isAz ? 'HUD-u Gizlət (H)' : 'Hide HUD (H)'}
            aria-label={isAz ? 'HUD-u Gizlət' : 'Hide HUD'}
          >
            <EyeOff size={13} />
          </button>
        </div>
      </header>
      )}

      {/* BOTTOM-LEFT PLAYABLE ENCHANTED CARD HAND & FLOATING 3D INSPECTOR */}
      {!hideTableHud && <InGameEnchantedCardHand />}

      {/* BOTTOM-CENTER MINIMAL FLOATING ASTRA CAROUSEL DOCK */}
      {!hideTableHud && (
      <nav className="astra-floating-dock" aria-label="In-Game Controls">
        {/* Seated Camera POV Selector integrated cleanly on left of dock */}
        <div className="astra-cam-cluster">
          {(
            [
              { id: 'companions', icon: '👀', title: isAz ? 'Yoldaşlara Bax' : 'Look at Companions' },
              { id: 'balanced', icon: '🪑', title: isAz ? 'Normal Baxış' : 'Balanced Seat' },
              { id: 'table-map', icon: '🗺️', title: isAz ? 'Xəritəyə Bax' : 'Look at Map & Dice' },
            ] as { id: SeatCameraTilt; icon: string; title: string }[]
          ).map((cam) => (
            <button
              key={cam.id}
              type="button"
              className={`astra-cam-pill ${seatTilt === cam.id ? 'is-active' : ''}`}
              onClick={() => setSeatTilt(cam.id)}
              title={cam.title}
            >
              {cam.icon}
            </button>
          ))}
        </div>

        <div className="astra-dock-divider" />

        {/* Quick 2D Map + Tuck Aside + Instant 3D Dice Controls */}
        <div className="astra-tools-ribbon">
          <button
            type="button"
            className={`astra-dock-btn ${isBoardOpen ? 'is-active' : ''}`}
            data-testid="table1-open-map-board"
            onClick={toggleBoardOpen}
            title={isAz ? '2D Şəkil Xəritəni Aç / İşarələ (M)' : 'Open 2D Image Map & Pins (M)'}
          >
            <MapIcon size={15} />
            <span>{isAz ? '2D Xəritə' : '2D Map'}</span>
          </button>

          <button
            type="button"
            className={`astra-dock-btn ${isMapTuckedAside ? 'is-active' : ''}`}
            data-testid="table1-tuck-map-btn"
            onClick={() => {
              const next = !isMapTuckedAside;
              setMapTuckedAside(next);
              if (next) setSeatTilt('table-map');
            }}
            title={
              isMapTuckedAside
                ? isAz
                  ? 'Xəritəni yenidən masanın ortasına qoy (T)'
                  : 'Place map back on table center (T)'
                : isAz
                  ? 'Xəritəni qırağa çək, stola zər at (T)'
                  : 'Tuck map aside to roll dice on oak table (T)'
            }
          >
            {isMapTuckedAside ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            <span>
              {isMapTuckedAside
                ? isAz
                  ? 'Masaya Qoy'
                  : 'Show Map'
                : isAz
                  ? 'Qırağa Çək'
                  : 'Tuck Map'}
            </span>
          </button>

          <button
            type="button"
            className="astra-dock-btn"
            data-testid="table1-quick-d20"
            onClick={() => quickRollBySides(20)}
            title={isAz ? 'Stola dərhal 3D D20 at (Space / R)' : 'Quick roll 3D D20 (Space / R)'}
          >
            <Dices size={15} />
            <span>D20</span>
          </button>

          <button
            type="button"
            className="astra-dock-btn"
            data-testid="table1-quick-d6"
            onClick={() => quickRollBySides(6)}
            title={isAz ? 'Stola dərhal 3D D6 at' : 'Quick roll 3D D6'}
          >
            <Dices size={14} />
            <span>D6</span>
          </button>
        </div>

        <div className="astra-dock-divider" />

        {/* Main Tool Ribbon */}
        <div className="astra-tools-ribbon">
          {DOCK_TABS.filter((t) => !t.hidden).map((tab) => {
            const active = activeDockTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`astra-dock-btn ${active ? 'is-active' : ''}`}
                onClick={() => toggleDockTab(tab.id)}
              >
                {tab.icon}
                <span>{isAz ? tab.az : tab.en}</span>
              </button>
            );
          })}
        </div>
      </nav>
      )}

      {/* COMPACT FLOATING GLASS POPOVER DRAWER (Does NOT cover companions or table center!) */}
      {!hideTableHud && activeDockTab && (
        <aside className="astra-popover-panel">
          <div className="popover-topbar">
            <strong>
              {DOCK_TABS.find((t) => t.id === activeDockTab)?.[isAz ? 'az' : 'en']}
            </strong>
            <button type="button" className="popover-close-btn" onClick={closeDockPopover}>
              <X size={14} />
            </button>
          </div>

          <div className="popover-scroll-body">
            {/* 1. DICE & DUAL FORGE */}
            {activeDockTab === 'dice' && (
              <div className="dock-section-stack">
                <div className="popover-inline-bar">
                  {activeRoleView === 'dm' && (
                    <button
                      type="button"
                      className={`secret-toggle-pill ${secretRollToggle ? 'is-on' : ''}`}
                      onClick={() => setSecretRollToggle((v) => !v)}
                    >
                      {secretRollToggle ? <EyeOff size={11} /> : <Eye size={11} />}
                      <span>{isAz ? 'Gizli DM Zəri' : 'DM Secret Roll'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="mini-text-link"
                    onClick={() => setShowDiceForgeForm((v) => !v)}
                  >
                    {showDiceForgeForm ? (isAz ? 'Forge Bağla' : 'Hide Forge') : isAz ? '+ Yeni 3D Zər Yarat' : '+ Forge Custom Die'}
                  </button>
                </div>

                {showDiceForgeForm && (
                  <form className="compact-subcard" onSubmit={handleCreateDie}>
                    <div className="forge-inline-inputs">
                      <input
                        type="text"
                        className="dark-input compact"
                        placeholder={isAz ? 'Ad (məs: Alov D73)' : 'Name (e.g. Flame D73)'}
                        value={forgeName}
                        onChange={(e) => setForgeName(e.target.value)}
                      />
                      <input
                        type="number"
                        min={2}
                        max={1000}
                        className="dark-input narrow compact"
                        value={forgeSides}
                        onChange={(e) => setForgeSides(Number(e.target.value) || 20)}
                      />
                    </div>
                    <div className="forge-inline-inputs">
                      <label className="mini-upload-btn">
                        <ImagePlus size={12} />
                        <span>{forgeFaceImg ? '✓ Art' : isAz ? 'Üz Şəkli' : 'Face Art'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setForgeFaceImg(URL.createObjectURL(f));
                              setForgeGlbUrl(undefined);
                            }
                          }}
                        />
                      </label>
                      <label className="mini-upload-btn cyan">
                        <Upload size={12} />
                        <span>{forgeGlbName ? '✓ .GLB' : '.GLB Zər'}</span>
                        <input
                          type="file"
                          accept=".glb,.gltf"
                          hidden
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setForgeGlbUrl(URL.createObjectURL(f));
                              setForgeGlbName(f.name);
                            }
                          }}
                        />
                      </label>
                      <input
                        type="color"
                        value={forgeAccentColor}
                        onChange={(e) => setForgeAccentColor(e.target.value)}
                        className="color-picker-chip"
                      />
                      <button type="submit" className="gold-icon-btn">
                        +
                      </button>
                    </div>
                  </form>
                )}

                <div className="dice-buttons-grid">
                  {customDice.map((die) => (
                    <button
                      key={die.id}
                      type="button"
                      className="die-roll-tile"
                      onClick={() =>
                        rollDie(die.id, {
                          isSecret: activeRoleView === 'dm' && secretRollToggle,
                          lang: language,
                        })
                      }
                    >
                      <span
                        className="die-swatch"
                        style={{
                          background: die.faceImageUrl
                            ? `url(${die.faceImageUrl}) center/cover`
                            : `linear-gradient(135deg, ${die.accentColor}, ${die.baseColor})`,
                        }}
                      >
                        D{die.sides}
                      </span>
                      <div className="die-tile-meta">
                        <strong>{die.name[language]}</strong>
                        <span>{die.statBonusCode ? `+${die.statBonusCode}` : 'Pure Roll'}</span>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="streak-test-row">
                  <button
                    type="button"
                    className="streak-test-btn gold"
                    onClick={() => rollDie('die-obsidian-d20', { forcedNatural: 20, lang: language })}
                  >
                    <Sparkles size={12} />
                    <span>Nat 20 ({consecutiveMaxRolls}/3)</span>
                  </button>
                  <button
                    type="button"
                    className="streak-test-btn crimson"
                    onClick={() => rollDie('die-obsidian-d20', { forcedNatural: 1, lang: language })}
                  >
                    <span>Nat 1 ({consecutiveNatOnes}/2)</span>
                  </button>
                </div>

                <div className="pct-checks-list">
                  {percentChecks
                    .filter((chk) => activeRoleView === 'dm' || !chk.isDmOnly)
                    .map((chk) => (
                      <button
                        key={chk.id}
                        type="button"
                        className="pct-check-btn"
                        onClick={() => runPercentCheck(chk.id, { lang: language })}
                      >
                        <span>{chk.name[language]}</span>
                        <ChevronRight size={13} />
                      </button>
                    ))}
                </div>

                {rollLog.length > 0 && (
                  <div className="roll-log-list">
                    {rollLog.slice(0, 4).map((r) => {
                      const masked = r.isSecretDmRoll && activeRoleView === 'player';
                      return (
                        <div key={r.id} className={`roll-log-item ${r.isCritSuccess ? 'crit' : r.isCritFail ? 'fail' : ''}`}>
                          <div className="roll-log-top">
                            <strong>{r.dieName}</strong>
                            <span className="roll-total-pill">
                              {masked
                                ? '🔒 DM gizli zar atdı'
                                : r.isPercentCheck
                                ? `${r.naturalRoll}% (${r.percentPassed ? 'PASS' : 'FAIL'})`
                                : `${r.naturalRoll}${r.statBonus ? (r.statBonus > 0 ? `+${r.statBonus}` : r.statBonus) : ''} = ${r.total}`}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 1B. CHARACTER INVENTORY (Strictly Weapons, Sealed Artifacts & Clue Papers — Never in Skill Card Hand!) */}
            {activeDockTab === 'inventory' && (
              <div className="dock-section-stack" data-testid="inventory-panel">
                <div className="popover-inline-bar">
                  <span className="inv-hint-line">
                    {isAz
                      ? 'Silahlar, artefaktlar və sənədlər burada saxlanılır (bacarıq kartları isə əldədir).'
                      : 'Weapons, artifacts & clues stay in Inventory (pure skills live in your Card Hand).'}
                  </span>
                </div>

                {activeChar.inventoryCards.length === 0 ? (
                  <p className="empty-hint">
                    {isAz ? 'İnventar boşdur. Kitabxanadan silah və ya artefakt əlavə et.' : 'Inventory is empty. Pull weapons or relics from Library.'}
                  </p>
                ) : (
                  <div className="inventory-items-list">
                    {activeChar.inventoryCards.map((item) => {
                      const typeLabel =
                        item.type === 'WEAPON'
                          ? isAz
                            ? 'SİLAH'
                            : 'WEAPON'
                          : item.type === 'SEALED_ARTIFACT'
                          ? isAz
                            ? 'ARTEFAKT'
                            : 'ARTIFACT'
                          : isAz
                          ? 'SƏNƏD'
                          : 'CLUE';

                      return (
                        <div
                          key={item.id}
                          className={`inv-gear-card ${item.isBound ? 'is-bound' : ''} ${
                            item.isUnsealed ? 'is-unsealed' : ''
                          }`}
                        >
                          <div className="inv-gear-head">
                            <img src={item.artUrl} alt="" className="inv-gear-thumb" />
                            <div className="inv-gear-meta">
                              <div className="inv-gear-badges">
                                <span className={`inv-type-badge type-${item.type.toLowerCase()}`}>
                                  {typeLabel}
                                </span>
                                <span className="inv-rarity-label">
                                  {item.rarity}
                                  {item.quantity > 1 ? ` · ×${item.quantity}` : ''}
                                </span>
                                {item.isBound && (
                                  <span className="inv-state-chip">
                                    {isAz ? '✦ Taxılı' : '✦ Equipped'}
                                  </span>
                                )}
                                {item.isUnsealed && (
                                  <span className="inv-state-chip violet">
                                    {isAz ? '◈ Açıq' : '◈ Unsealed'}
                                  </span>
                                )}
                              </div>
                              <strong>{item.title[language]}</strong>
                              <span className="inv-gear-sub">{item.levelLabel[language]}</span>
                            </div>
                          </div>

                          <ul className="inv-gear-traits">
                            {item.traits[language].slice(0, 2).map((tr, i) => (
                              <li key={i}>{tr}</li>
                            ))}
                          </ul>

                          {item.type === 'PAPER' && item.flowingLore[language][0] && (
                            <p className="inv-clue-quote">{item.flowingLore[language][0]}</p>
                          )}

                          <div className="inv-gear-actions">
                            {item.type !== 'PAPER' && (
                              <button
                                type="button"
                                className="inv-gear-btn primary"
                                onClick={() => castPlayableCard(item.id, language)}
                              >
                                <Zap size={12} />
                                <span>{isAz ? 'İstifadə Et' : 'Use / Roll'}</span>
                              </button>
                            )}

                            {item.type === 'SEALED_ARTIFACT' ? (
                              <button
                                type="button"
                                className="inv-gear-btn artifact"
                                onClick={() => toggleUnsealArtifactCard(item.id, language)}
                              >
                                {item.isUnsealed ? <Unlock size={12} /> : <ShieldAlert size={12} />}
                                <span>
                                  {item.isUnsealed
                                    ? isAz
                                      ? 'Möhürlə'
                                      : 'Re-Seal'
                                    : isAz
                                    ? 'Möhürü Aç (-Ağıl)'
                                    : 'Unseal (-Sanity)'}
                                </span>
                              </button>
                            ) : (
                              item.type === 'WEAPON' && (
                                <button
                                  type="button"
                                  className={`inv-gear-btn secondary ${item.isBound ? 'is-active' : ''}`}
                                  onClick={() => toggleBindPlayableCard(item.id, language)}
                                >
                                  <Lock size={12} />
                                  <span>
                                    {item.isBound
                                      ? isAz
                                        ? 'Çıxar'
                                        : 'Unequip'
                                      : isAz
                                      ? 'Fiqura Tax'
                                      : 'Equip (3D)'}
                                  </span>
                                </button>
                              )
                            )}

                            <button
                              type="button"
                              className="inv-gear-btn secondary"
                              disabled={Boolean(item.isBound)}
                              onClick={() => sellPlayableCardToCompanion(item.id, language)}
                            >
                              <Coins size={12} />
                              <span>
                                {isAz ? `Sat (+${item.price})` : `Sell (+${item.price})`}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 2. 45-POINT STAT ALLOCATOR & MODULAR SHEET */}
            {activeDockTab === 'sheet' && (
              <div className="dock-section-stack">
                <div className="popover-inline-bar">
                  <span>
                    {isAz ? 'Paylanmamış Stat Xalı:' : 'Unspent Point-Buy Pool:'}{' '}
                    <strong style={{ color: '#fbbf24' }}>{activeChar.unspentStatPoints}</strong>
                  </span>
                  {activeRoleView === 'dm' && (
                    <button
                      type="button"
                      className="mini-text-link"
                      onClick={() => resetCharacterToZeroPointBuy(activeChar.id)}
                    >
                      <RefreshCw size={11} /> {isAz ? '0-dan Payla' : 'Reset to 0'}
                    </button>
                  )}
                </div>

                {pendingPointsSum > 0 && activeRoleView === 'dm' && (
                  <button
                    type="button"
                    className="action-btn-gold full-width"
                    onClick={() => approvePendingStatPoints(activeChar.id)}
                  >
                    <Check size={14} />
                    <span>
                      {isAz
                        ? `Gözləyən ${pendingPointsSum} Stat Xalını Təsdiqlə`
                        : `Approve ${pendingPointsSum} Pending Stat Points`}
                    </span>
                  </button>
                )}

                {mechanics.diceStatsEnabled ? (
                  <div className="point-buy-list">
                    {statDefs.map((st) => {
                      const finalVal = calculateFinalDiceStat(activeChar, st.code, activeCharMods);
                      const baseAndAlloc =
                        (activeChar.baseDiceStats[st.code] ?? 0) +
                        (activeChar.allocatedDiceStats[st.code] ?? 0);
                      const pending = activeChar.pendingStatAllocations[st.code] ?? 0;

                      return (
                        <div key={st.code} className="point-buy-row">
                          <div className="pb-label">
                            <strong>{st.code}</strong>
                            <span>{st.label[language]}</span>
                          </div>
                          <div className="pb-controls">
                            <button
                              type="button"
                              onClick={() => allocateStatPoint(activeChar.id, st.code, -1)}
                            >
                              <Minus size={12} />
                            </button>
                            <strong className="pb-val">
                              {finalVal}
                              {finalVal > baseAndAlloc && <em>+{finalVal - baseAndAlloc}</em>}
                              {pending > 0 && <small>(+{pending}?)</small>}
                            </strong>
                            <button
                              type="button"
                              onClick={() => allocateStatPoint(activeChar.id, st.code, 1)}
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="empty-hint">
                    {isAz
                      ? 'Zər Statları söndürülüb (Yalnız Fiziki Statlar rejimi).'
                      : 'Dice Stats disabled (Physical-Only preset active).'}
                  </p>
                )}

                {mechanics.physicalStatsEnabled && (
                  <div className="stacked-stats-grid">
                    {physicalStatDefs.map((ps) => (
                      <div key={ps.code} className="stacked-stat-chip cyan">
                        <span>{ps.label[language]}</span>
                        <strong>
                          {calculateFinalPhysicalStat(activeChar, ps.code, activeCharMods)} {ps.unit}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. VISUAL ABILITY TREE */}
            {activeDockTab === 'tree' && (
              <div className="dock-section-stack">
                <div className="popover-inline-bar">
                  <span>{activeChar.name}</span>
                  <strong style={{ color: '#67e8f9' }}>🌿 {activeChar.abilityPoints} AP</strong>
                </div>

                <div className="ability-tree-canvas compact">
                  <svg className="tree-edges-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                    {abilityTree.map((node) =>
                      [...(node.requiresAll ?? []), ...(node.requiresAny ?? [])].map((pId) => {
                        const p = abilityTree.find((n) => n.id === pId);
                        if (!p) return null;
                        const both =
                          activeChar.unlockedNodeIds.includes(node.id) &&
                          activeChar.unlockedNodeIds.includes(p.id);
                        return (
                          <line
                            key={`${p.id}-${node.id}`}
                            x1={p.x}
                            y1={p.y}
                            x2={node.x}
                            y2={node.y}
                            stroke={both ? '#fbbf24' : 'rgba(255,255,255,0.18)'}
                            strokeWidth={both ? '1.3' : '0.8'}
                          />
                        );
                      })
                    )}
                  </svg>

                  {abilityTree.map((node) => {
                    const unlocked = activeChar.unlockedNodeIds.includes(node.id);
                    const check = checkAbilityNodeUnlock(node, activeChar, abilityTree, unlockedAchievementIds);
                    const secret = node.isSecretUntilUnlocked && !unlocked && !check.canUnlock;

                    return (
                      <button
                        key={node.id}
                        type="button"
                        style={{ left: `${node.x}%`, top: `${node.y}%` }}
                        className={`tree-node-btn ${unlocked ? 'is-unlocked' : check.canUnlock ? 'is-available' : 'is-locked'} ${
                          selectedNode.id === node.id ? 'is-focused' : ''
                        }`}
                        onClick={() => {
                          setSelectedNodeId(node.id);
                          setTreeNotice(null);
                        }}
                      >
                        <span className="tree-node-icon">{secret ? '?' : node.icon}</span>
                        <span className="tree-node-label">
                          {secret ? (isAz ? 'Gizli' : 'Secret') : node.title[language]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="node-inspector-box">
                  <div className="node-insp-head">
                    <strong>
                      {selectedNode.icon} {selectedNode.title[language]}
                    </strong>
                    <span>{selectedNode.costPoints} AP</span>
                  </div>
                  <p>{selectedNode.description[language]}</p>
                  {treeNotice && <div className="tree-notice-line">{treeNotice}</div>}
                  <button
                    type="button"
                    className="action-btn-gold full-width"
                    disabled={activeChar.unlockedNodeIds.includes(selectedNode.id)}
                    onClick={() => {
                      const res = unlockAbilityNode(selectedNode.id, language);
                      setTreeNotice(res.ok ? (isAz ? '✦ Açıldı!' : '✦ Unlocked!') : res.reason ?? 'Locked');
                    }}
                  >
                    {activeChar.unlockedNodeIds.includes(selectedNode.id) ? (
                      <span>✓ {isAz ? 'Açılıb' : 'Unlocked'}</span>
                    ) : (
                      <>
                        <Lock size={13} />
                        <span>{isAz ? 'Qovşağı Aç' : 'Unlock Node'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* 4. GLOBAL <-> CAMPAIGN LIBRARY & DEDUPLICATION */}
            {activeDockTab === 'library' && (
              <div className="dock-section-stack">
                <div className="lib-filter-pills">
                  {(['ALL', 'GLOBAL', 'PERSONAL', 'DRAFT'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      className={`opt-chip ${libTierFilter === tier ? 'is-active' : ''}`}
                      onClick={() => setLibTierFilter(tier)}
                    >
                      {tier === 'ALL'
                        ? isAz
                          ? 'Hamısı'
                          : 'All'
                        : tier === 'DRAFT'
                        ? isAz
                          ? 'Qaralama'
                          : 'Draft'
                        : tier === 'PERSONAL'
                        ? isAz
                          ? 'Şəxsi'
                          : 'Personal'
                        : isAz
                        ? 'Qlobal'
                        : 'Global'}
                    </button>
                  ))}
                </div>

                <div className="search-box-wrap">
                  <Search size={13} />
                  <input
                    type="text"
                    placeholder={isAz ? 'Qlobal kitabxanada axtar...' : 'Search Global & Personal Codex...'}
                    value={libSearch}
                    onChange={(e) => setLibSearch(e.target.value)}
                  />
                </div>

                <div className="library-items-list">
                  {filteredLibrary.map((item) => (
                    <div key={item.id} className="lib-item-row">
                      <img src={item.artUrl} alt="" />
                      <div className="lib-item-meta">
                        <span className="lib-tier-tag">
                          {item.visibility} · {item.type}
                          {item.quantity > 1 ? ` · ×${item.quantity}` : ''}
                        </span>
                        <strong>{item.title[language]}</strong>
                      </div>
                      <button
                        type="button"
                        className="gold-icon-btn"
                        style={{ height: 30, padding: '0 10px' }}
                        onClick={() => pullLibraryCardToActiveCharacter(item.id, language)}
                        title={isAz ? 'Kampaniyaya Çək' : 'Pull into Campaign'}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="pct-check-btn"
                  onClick={() => deduplicateCharacterInventory(activeChar.id)}
                >
                  <span>
                    <Layers size={13} />{' '}
                    {isAz
                      ? 'İnventardakı Təkrar Kartları Birləşdir (Dedup)'
                      : 'Clean & Deduplicate Character Inventory'}
                  </span>
                </button>
              </div>
            )}

            {/* 5. MAP ON TABLE 01 & MODULAR DM RULES */}
            {activeDockTab === 'map-rules' && (
              <div className="dock-section-stack">
                <div className="forge-inline-inputs">
                  <button
                    type="button"
                    className="action-btn-gold full-width"
                    onClick={() => {
                      setBoardOpen(true);
                      closeDockPopover();
                    }}
                  >
                    <MapIcon size={13} />
                    <span>{isAz ? '2D Xəritə & İşarələmə Lövhəsini Aç' : 'Open 2D Map & Pin Board'}</span>
                  </button>
                </div>

                <div className="map-presets-list">
                  {customMaps.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`map-preset-btn ${activeMap.id === m.id ? 'is-active' : ''}`}
                      onClick={() => {
                        placeMapOnTable(m, language);
                        setMapTuckedAside(false);
                        setSeatTilt('table-map');
                      }}
                    >
                      <MapIcon size={13} />
                      <span>{m.name[language]}</span>
                    </button>
                  ))}
                </div>

                <div className="forge-inline-inputs">
                  <label className="mini-upload-btn">
                    <ImagePlus size={12} />
                    <span>{isAz ? 'Şəkil Xəritə Yüklə' : 'Upload Map'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            const url = typeof reader.result === 'string' ? reader.result : URL.createObjectURL(f);
                            uploadCustomMapImage(f.name.replace(/\.[^.]+$/, ''), url, language);
                            setMapTuckedAside(false);
                            setBoardOpen(true);
                            setSeatTilt('table-map');
                          };
                          reader.readAsDataURL(f);
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className={`mini-upload-btn ${fogOfWarEnabled ? 'cyan' : ''}`}
                    onClick={toggleFogOfWar}
                  >
                    {fogOfWarEnabled ? <EyeOff size={12} /> : <Eye size={12} />}
                    <span>Fog: {fogOfWarEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                </div>

                <div className="mech-quick-grid">
                  <button
                    type="button"
                    className={`mech-pill-toggle ${mechanics.hpEnabled ? 'is-on' : 'is-off'}`}
                    onClick={toggleHpSetting}
                  >
                    HP: {mechanics.hpEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    className={`mech-pill-toggle ${mechanics.cardsEnabled ? 'is-on' : 'is-off'}`}
                    onClick={toggleCardStyle}
                  >
                    {isAz ? 'Kartlar' : 'Cards'}: {mechanics.cardsEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    className={`mech-pill-toggle ${mechanics.physicalStatsEnabled ? 'is-on' : 'is-off'}`}
                    onClick={() => toggleCampaignMechanic('physicalStatsEnabled')}
                  >
                    {isAz ? 'Fiziki' : 'Phys'}: {mechanics.physicalStatsEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <select
                  className="dark-input compact"
                  value={mechanics.progression}
                  onChange={(e) => setCampaignProgression(e.target.value as ProgressionSystem)}
                >
                  <option value="LEVEL_AND_ABILITY_TREE">Level + Ability Tree</option>
                  <option value="NO_LEVEL_SEQUENCE">Veil Pathway / Sequence (9 → 0)</option>
                  <option value="ABILITY_TREE_ONLY">Ability Tree Only</option>
                  <option value="LEVEL_ONLY">Level Only (No Tree)</option>
                </select>

                <form
                  className="forge-inline-inputs"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newStatCode.trim()) return;
                    addCustomStatDef(newStatCode, newStatLabel || newStatCode, newStatLabel || newStatCode);
                    setNewStatCode('');
                    setNewStatLabel('');
                  }}
                >
                  <input
                    type="text"
                    className="dark-input narrow compact"
                    placeholder="CODE"
                    value={newStatCode}
                    onChange={(e) => setNewStatCode(e.target.value)}
                  />
                  <input
                    type="text"
                    className="dark-input compact"
                    placeholder={isAz ? 'Yeni stat adı...' : 'New custom stat...'}
                    value={newStatLabel}
                    onChange={(e) => setNewStatLabel(e.target.value)}
                  />
                  <button type="submit" className="gold-icon-btn">
                    <Sliders size={13} />
                  </button>
                </form>
              </div>
            )}

            {/* 6. MODULAR PAWN CUSTOMIZER */}
            {activeDockTab === 'avatar' && (
              <div className="dock-section-stack">
                <div className="char-picker-row">
                  {characters.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`char-pick-btn ${c.id === activeChar.id ? 'is-active' : ''}`}
                      onClick={() => {
                        setActiveCharacterId(c.id);
                        setSeatTilt('companions');
                      }}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>

                <div className="customizer-subhead">{isAz ? 'Papaq' : 'Hat'}</div>
                <div className="option-chip-grid">
                  {HAT_OPTIONS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className={`opt-chip ${activeChar.appearance.hat === h.id ? 'is-active' : ''}`}
                      onClick={() => updateCharacterAppearance(activeChar.id, { hat: h.id })}
                    >
                      {isAz ? h.az : h.en}
                    </button>
                  ))}
                </div>

                <div className="customizer-subhead">{isAz ? 'Əl Silahı / Əşya' : 'Hand Gear'}</div>
                <div className="option-chip-grid">
                  {HAND_OPTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`opt-chip ${activeChar.appearance.handItem === item.id ? 'is-active' : ''}`}
                      onClick={() => updateCharacterAppearance(activeChar.id, { handItem: item.id })}
                    >
                      {isAz ? item.az : item.en}
                    </button>
                  ))}
                </div>

                <div className="customizer-subhead">{isAz ? 'Üz İfadəsi' : 'Expression'}</div>
                <div className="option-chip-grid">
                  {EXPRESSION_OPTIONS.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      className={`opt-chip ${activeChar.appearance.expression === ex.id ? 'is-active' : ''}`}
                      onClick={() => updateCharacterAppearance(activeChar.id, { expression: ex.id })}
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>

                <div className="swatch-row" style={{ marginTop: 6 }}>
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`swatch-btn ${activeChar.appearance.bodyColor === hex ? 'is-active' : ''}`}
                      style={{ backgroundColor: hex }}
                      onClick={() => updateCharacterAppearance(activeChar.id, { bodyColor: hex })}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* 7. REACTIONS & ACHIEVEMENTS */}
            {activeDockTab === 'reactions' && (
              <div className="dock-section-stack">
                <div className="ach-list">
                  {achievements.map((ach) => (
                    <div key={ach.id} className={`ach-row ${ach.unlockedAt ? 'is-unlocked' : ''}`}>
                      <span className="ach-icon">{ach.badgeIcon}</span>
                      <div className="ach-meta">
                        <strong>{ach.title[language]}</strong>
                        <span>{ach.description[language]}</span>
                      </div>
                      <span>{ach.unlockedAt ? '✓' : '🔒'}</span>
                    </div>
                  ))}
                </div>

                {activeRoleView === 'dm' && (
                  <form
                    className="forge-inline-inputs"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newReactionName.trim()) return;
                      addCustomReactionRule({
                        titleEn: newReactionName.trim(),
                        titleAz: newReactionName.trim(),
                        streakTarget: newReactionStreak,
                        rewardCrowns: 50,
                      });
                      setNewReactionName('');
                    }}
                  >
                    <input
                      type="text"
                      className="dark-input compact"
                      placeholder={isAz ? 'Yeni seriya reaksiyası...' : 'New streak reaction...'}
                      value={newReactionName}
                      onChange={(e) => setNewReactionName(e.target.value)}
                    />
                    <input
                      type="number"
                      min={1}
                      max={5}
                      className="dark-input narrow compact"
                      value={newReactionStreak}
                      onChange={(e) => setNewReactionStreak(Number(e.target.value) || 2)}
                    />
                    <button type="submit" className="gold-icon-btn">
                      <Crown size={13} />
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* 2D DM IMAGE MAP & ANNOTATION BOARD + CAMPAIGN WIZARD */}
      <TabletopImageMapBoard />
      <CampaignSetupWizardModal />
      <CampaignIntroCurtain />
    </div>
  );
}
