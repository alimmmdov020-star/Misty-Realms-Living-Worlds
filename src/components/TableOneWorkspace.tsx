import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Crown,
  Dices,
  Eye,
  EyeOff,
  GitBranch,
  Globe,
  ImagePlus,
  Lock,
  Map as MapIcon,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Shield,
  Sliders,
  Sparkles,
  Trophy,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useLandingStore } from '../store/useLandingStore';
import { EngineDockTab, SeatCameraTilt, useGameEngineStore } from '../store/useGameEngineStore';
import { SeatedTableOneScene } from '../scene/SeatedTableOneScene';
import {
  calculateFinalDiceStat,
  calculateFinalPhysicalStat,
  checkAbilityNodeUnlock,
  collectCharacterModifiers,
} from '../engine/rulesEngine';
import { CharacterExpression, HandItemStyle, HatStyle, ProgressionSystem } from '../engine/types';

const HAT_OPTIONS: { id: HatStyle; en: string; az: string }[] = [
  { id: 'none', en: 'No Hat', az: 'Papaqsız' },
  { id: 'wizard-hat', en: 'Wizard Hat', az: 'Büyücü Papağı' },
  { id: 'knight-helm', en: 'Knight Helm', az: 'Cəngavər Dəbilqəsi' },
  { id: 'ranger-hood', en: 'Ranger Hood', az: 'Oxçu Başlığı' },
  { id: 'crown', en: 'Royal Crown', az: 'Qızıl Tac' },
  { id: 'tricorne', en: 'Tricorne', az: 'Səyyah Papağı' },
];

const HAND_OPTIONS: { id: HandItemStyle; en: string; az: string }[] = [
  { id: 'none', en: 'Empty Hand', az: 'Boş Əl' },
  { id: 'sword', en: 'Knight Sword', az: 'Qılınc' },
  { id: 'moonbow', en: 'Runic Moonbow', az: 'Runa Kamanı' },
  { id: 'wizard-staff', en: 'Crystal Staff', az: 'Kristal Əsa' },
  { id: 'sealed-lantern', en: 'Sealed Lantern', az: 'Möhürlü Fənər' },
  { id: 'tankard', en: 'Ale Tankard', az: 'Pivə Parçı' },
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
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const isAz = language === 'az';

  const {
    activeRoleView,
    setActiveRoleView,
    seatTilt,
    setSeatTilt,
    activeDockTab,
    setActiveDockTab,
    activeCharacterId,
    setActiveCharacterId,
    mechanics,
    statDefs,
    physicalStatDefs,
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

  const [dockOpen, setDockOpen] = useState(true);
  const [secretRollToggle, setSecretRollToggle] = useState(false);

  // Dice Forge local inputs
  const [forgeName, setForgeName] = useState('');
  const [forgeSides, setForgeSides] = useState(20);
  const [forgeBaseColor, setForgeBaseColor] = useState('#1d1426');
  const [forgeAccentColor, setForgeAccentColor] = useState('#f59e0b');
  const [forgeStatBonus, setForgeStatBonus] = useState('LUCK');
  const [forgeFaceImg, setForgeFaceImg] = useState<string | undefined>(undefined);
  const [forgeGlbUrl, setForgeGlbUrl] = useState<string | undefined>(undefined);
  const [forgeGlbName, setForgeGlbName] = useState<string | undefined>(undefined);

  // Ability Tree feedback & custom stat / custom reaction inputs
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
  };

  const handleCreateCustomStat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStatCode.trim()) return;
    addCustomStatDef(newStatCode, newStatLabel || newStatCode, newStatLabel || newStatCode);
    setNewStatCode('');
    setNewStatLabel('');
  };

  const handleCreateReaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReactionName.trim()) return;
    addCustomReactionRule({
      titleEn: newReactionName.trim(),
      titleAz: newReactionName.trim(),
      streakTarget: newReactionStreak,
      rewardCrowns: 50,
    });
    setNewReactionName('');
  };

  const handleUnlockSelectedNode = () => {
    const res = unlockAbilityNode(selectedNode.id, language);
    if (!res.ok) {
      setTreeNotice(res.reason ?? 'Locked');
    } else {
      setTreeNotice(isAz ? `✦ "${selectedNode.title.az}" açıldı!` : `✦ Unlocked "${selectedNode.title.en}"!`);
    }
  };

  const DOCK_TABS: { id: EngineDockTab; icon: React.ReactNode; en: string; az: string }[] = [
    { id: 'dice', icon: <Dices size={15} />, en: 'Dice & Forge', az: 'Zər & Forge' },
    { id: 'tree', icon: <GitBranch size={15} />, en: 'Ability Tree', az: 'Bacarıq Ağacı' },
    { id: 'reactions', icon: <Trophy size={15} />, en: 'Reactions', az: 'Reaksiyalar' },
    { id: 'map-rules', icon: <MapIcon size={15} />, en: 'Map & DM', az: 'Xəritə & DM' },
    { id: 'avatar', icon: <UserCheck size={15} />, en: 'Pawns', az: 'Fiqurlar' },
  ];

  return (
    <div className="table1-workspace-root">
      {/* LIVE 3D SEATED TABLE 01 STAGE (Buckshot Roulette / Liar's Bar First-Person Seat POV!) */}
      <div className="table1-3d-viewport">
        <SeatedTableOneScene />
      </div>

      {/* FLOATING ACHIEVEMENT / REACTION TOAST BANNER (e.g., 3x Nat 20!) */}
      {toasts.length > 0 && (
        <div className="reaction-toast-stack">
          {toasts.map((toast) => (
            <div key={toast.id} className={`reaction-toast rarity-${toast.rarity}`}>
              <span className="toast-emoji">{toast.icon}</span>
              <div className="toast-copy">
                <span className="toast-kicker">
                  {isAz ? '🏆 REAKSİYA / NAİLİYYƏT AÇILDI!' : '🏆 REACTION / ACHIEVEMENT UNLOCKED!'}
                </span>
                <strong>{toast.title}</strong>
                <span>{toast.subtitle}</span>
              </div>
              <button type="button" className="toast-close" onClick={() => dismissToast(toast.id)}>
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TOP FLOATING WORKSPACE HUD */}
      <header className="ws-topbar">
        <div className="ws-top-left">
          <button type="button" className="ws-back-btn" onClick={() => setActiveView('landing')}>
            <ArrowLeft size={15} />
            <span>{isAz ? 'Tanıtım Səhifəsi' : 'Landing Showcase'}</span>
          </button>

          <div className="ws-role-switch">
            <button
              type="button"
              className={activeRoleView === 'dm' ? 'is-active' : ''}
              onClick={() => setActiveRoleView('dm')}
            >
              <Eye size={13} />
              <span>{isAz ? 'Master DM' : 'Master DM'}</span>
            </button>
            <button
              type="button"
              className={activeRoleView === 'player' ? 'is-active' : ''}
              onClick={() => setActiveRoleView('player')}
            >
              <Shield size={13} />
              <span>{isAz ? 'Oyunçu' : 'Player'}</span>
            </button>
          </div>
        </div>

        {/* Live Character Telemetry Pill */}
        <div className="ws-char-telemetry">
          <span className="ws-char-name">{activeChar.name}</span>
          <span className="ws-chip">
            {mechanics.hpEnabled
              ? `❤️ ${activeChar.hp}/${activeChar.maxHp} HP`
              : `🧠 ${activeChar.sanity}% ${isAz ? 'Ağıl' : 'Sanity'}`}
          </span>
          <span className="ws-chip">🪙 {activeChar.currency}</span>
          <span className="ws-chip">🌿 {activeChar.abilityPoints} AP</span>
          <span className={`ws-chip ${consecutiveMaxRolls > 0 ? 'is-hot' : ''}`}>
            🔥 {isAz ? 'Max Seriya' : 'Crit Streak'}: {consecutiveMaxRolls}/3
          </span>
        </div>

        <div className="ws-top-right">
          <div className="lang-switch">
            <Globe size={13} className="lang-globe" />
            <button type="button" className={`lang-btn ${language === 'en' ? 'is-active' : ''}`} onClick={() => setLanguage('en')}>
              EN
            </button>
            <button type="button" className={`lang-btn ${language === 'az' ? 'is-active' : ''}`} onClick={() => setLanguage('az')}>
              AZ
            </button>
          </div>

          <button type="button" className="ws-toggle-dock-btn" onClick={() => setDockOpen((v) => !v)}>
            {dockOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            <span>{dockOpen ? (isAz ? 'Paneli Gizlət' : 'Hide Panel') : isAz ? 'DM Panelini Aç' : 'Open DM Panel'}</span>
          </button>
        </div>
      </header>

      {/* BOTTOM-LEFT SEATED CAMERA TILT CONTROLS (Buckshot Roulette / Liar's Bar Feel!) */}
      <div className="seat-camera-bar">
        {(
          [
            { id: 'companions', en: '👀 Look Up (Companions)', az: '👀 Yuxarı Bax (Yoldaşlar)' },
            { id: 'balanced', en: '🪑 Balanced Seat POV', az: '🪑 Normal Masa Baxışı' },
            { id: 'table-map', en: '🗺️ Look Down (Map & Dice)', az: '🗺️ Aşağı Bax (Xəritə & Zər)' },
          ] as { id: SeatCameraTilt; en: string; az: string }[]
        ).map((cam) => (
          <button
            key={cam.id}
            type="button"
            className={`seat-cam-btn ${seatTilt === cam.id ? 'is-active' : ''}`}
            onClick={() => setSeatTilt(cam.id)}
          >
            {isAz ? cam.az : cam.en}
          </button>
        ))}
      </div>

      {/* RIGHT MISTY REALMS DM & PLAYER ENGINE DOCK */}
      {dockOpen && (
        <aside className="ws-right-dock">
          {/* 5 Engine Tabs */}
          <div className="ws-dock-tabs">
            {DOCK_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`ws-tab-btn ${activeDockTab === tab.id ? 'is-active' : ''}`}
                onClick={() => setActiveDockTab(tab.id)}
              >
                {tab.icon}
                <span>{isAz ? tab.az : tab.en}</span>
              </button>
            ))}
          </div>

          <div className="ws-dock-body">
            {/* ================= TAB 1: DICE & DUAL 3D DICE FORGE ================= */}
            {activeDockTab === 'dice' && (
              <div className="dock-section-stack">
                <div className="dock-card">
                  <div className="dock-card-head">
                    <strong>{isAz ? '1. 3D Zər At (Stolun Üstünə)' : '1. Roll 3D Dice Onto Table 01'}</strong>
                    {activeRoleView === 'dm' && (
                      <button
                        type="button"
                        className={`secret-toggle-pill ${secretRollToggle ? 'is-on' : ''}`}
                        onClick={() => setSecretRollToggle((v) => !v)}
                      >
                        {secretRollToggle ? <EyeOff size={12} /> : <Eye size={12} />}
                        <span>{isAz ? 'Gizli DM Zəri' : 'DM Secret Roll'}</span>
                      </button>
                    )}
                  </div>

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
                          <span>
                            {die.renderMode === 'custom-glb'
                              ? 'Meshy .GLB 3D'
                              : die.faceImageUrl
                              ? isAz
                                ? 'Şəkil Üzlü 3D'
                                : 'Image-Skinned 3D'
                              : isAz
                              ? 'Kod 3D Çoxüzlü'
                              : 'Procedural 3D'}
                            {die.statBonusCode ? ` · +${die.statBonusCode}` : ''}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Quick DM Streak & Reaction Testers! */}
                  <div className="streak-test-row">
                    <button
                      type="button"
                      className="streak-test-btn gold"
                      onClick={() =>
                        rollDie('die-obsidian-d20', { forcedNatural: 20, lang: language })
                      }
                    >
                      <Sparkles size={13} />
                      <span>
                        {isAz
                          ? `⚡ Nat 20 Test (${consecutiveMaxRolls}/3)`
                          : `⚡ Test Nat 20 (${consecutiveMaxRolls}/3)`}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="streak-test-btn crimson"
                      onClick={() =>
                        rollDie('die-obsidian-d20', { forcedNatural: 1, lang: language })
                      }
                    >
                      <span>
                        {isAz
                          ? `💀 Nat 1 Test (${consecutiveNatOnes}/2)`
                          : `💀 Test Nat 1 (${consecutiveNatOnes}/2)`}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Custom % Checks (Sanity %, Luck %, DM Secret %) */}
                <div className="dock-card">
                  <div className="dock-card-head">
                    <strong>{isAz ? '2. Fərdi Faiz (%) Yoxlamaları' : '2. Misty Realms Custom % Checks'}</strong>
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
                          <ChevronRight size={14} />
                        </button>
                      ))}
                  </div>
                </div>

                {/* DUAL 3D DICE FORGE: Image-Skinned Code 3D Die OR Custom .GLB Die! */}
                <form className="dock-card" onSubmit={handleCreateDie}>
                  <div className="dock-card-head">
                    <strong>{isAz ? '3. Zər Hazırlayıcı (Şəkil Üzlü və ya .GLB)' : '3. Dual 3D Dice Forge (Image Skin or .GLB)'}</strong>
                  </div>
                  <div className="forge-inline-inputs">
                    <input
                      type="text"
                      className="dark-input"
                      placeholder={isAz ? 'Zərin adı (məs: Alov D73)' : 'Die name (e.g. Flame D73)'}
                      value={forgeName}
                      onChange={(e) => setForgeName(e.target.value)}
                    />
                    <input
                      type="number"
                      min={2}
                      max={1000}
                      className="dark-input narrow"
                      value={forgeSides}
                      onChange={(e) => setForgeSides(Number(e.target.value) || 20)}
                      title="Sides"
                    />
                  </div>
                  <div className="forge-inline-inputs">
                    <label className="mini-upload-btn">
                      <ImagePlus size={13} />
                      <span>{forgeFaceImg ? '✓ Face Art' : isAz ? 'Üz Şəkli Yüklə' : 'Upload Face Art'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setForgeFaceImg(URL.createObjectURL(f));
                            setForgeGlbUrl(undefined);
                            setForgeGlbName(undefined);
                          }
                        }}
                      />
                    </label>
                    <label className="mini-upload-btn cyan">
                      <Upload size={13} />
                      <span>{forgeGlbName ? `✓ ${forgeGlbName.slice(0, 10)}` : isAz ? '3D .GLB Zər' : 'Upload .GLB Die'}</span>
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
                  </div>
                  <div className="forge-inline-inputs">
                    <select
                      className="dark-input"
                      value={forgeStatBonus}
                      onChange={(e) => setForgeStatBonus(e.target.value)}
                    >
                      <option value="">{isAz ? 'Stat bonusu yoxdur' : 'No Stat Bonus'}</option>
                      {statDefs.map((st) => (
                        <option key={st.code} value={st.code}>
                          +{st.code} ({st.label[language]})
                        </option>
                      ))}
                    </select>
                    <input
                      type="color"
                      value={forgeAccentColor}
                      onChange={(e) => setForgeAccentColor(e.target.value)}
                      className="color-picker-chip"
                      title="Accent Color"
                    />
                    <input
                      type="color"
                      value={forgeBaseColor}
                      onChange={(e) => setForgeBaseColor(e.target.value)}
                      className="color-picker-chip"
                      title="Base Color"
                    />
                    <button type="submit" className="gold-icon-btn">
                      <Plus size={14} />
                      <span>{isAz ? 'Yarat' : 'Forge'}</span>
                    </button>
                  </div>
                </form>

                {/* Live Roll Log */}
                <div className="dock-card">
                  <div className="dock-card-head">
                    <strong>{isAz ? 'Zər Tarixçəsi' : 'Live Roll Log'}</strong>
                  </div>
                  {rollLog.length === 0 ? (
                    <p className="empty-hint">
                      {isAz
                        ? 'Yuxarıdan bir zər at və ya ⚡ Nat 20 Test düyməsini 3 dəfə bas!'
                        : 'Roll any die above or click ⚡ Test Nat 20 three times to trigger the Fate Achievement!'}
                    </p>
                  ) : (
                    <div className="roll-log-list">
                      {rollLog.slice(0, 7).map((r) => {
                        const masked = r.isSecretDmRoll && activeRoleView === 'player';
                        return (
                          <div key={r.id} className={`roll-log-item ${r.isCritSuccess ? 'crit' : r.isCritFail ? 'fail' : ''}`}>
                            <div className="roll-log-top">
                              <strong>
                                {r.rollerName} · {r.dieName}
                              </strong>
                              <span className="roll-total-pill">
                                {masked
                                  ? '🔒 DM SECRET'
                                  : r.isPercentCheck
                                  ? `${r.naturalRoll}% (${r.percentPassed ? 'PASS' : 'FAIL'} ≤ ${r.percentThreshold}%)`
                                  : `${r.naturalRoll}${r.statBonus !== 0 ? (r.statBonus > 0 ? `+${r.statBonus}` : r.statBonus) : ''} = ${r.total}`}
                              </span>
                            </div>
                            {!masked && r.triggeredReactions.length > 0 && (
                              <div className="roll-reaction-tag">🏆 {r.triggeredReactions.join(' · ')}</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================= TAB 2: VISUAL ABILITY TREE ================= */}
            {activeDockTab === 'tree' && (
              <div className="dock-section-stack">
                <div className="dock-card">
                  <div className="dock-card-head">
                    <strong>
                      {isAz ? `Bacarıq Ağacı (${activeChar.name})` : `Ability Tree (${activeChar.name})`}
                    </strong>
                    <span className="ap-badge">🌿 {activeChar.abilityPoints} AP</span>
                  </div>

                  {/* Interactive Visual Node Graph */}
                  <div className="ability-tree-canvas">
                    <svg className="tree-edges-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                      {abilityTree.map((node) => {
                        const parents = [...(node.requiresAll ?? []), ...(node.requiresAny ?? [])];
                        return parents.map((pId) => {
                          const p = abilityTree.find((n) => n.id === pId);
                          if (!p) return null;
                          const bothUnlocked =
                            activeChar.unlockedNodeIds.includes(node.id) &&
                            activeChar.unlockedNodeIds.includes(p.id);
                          return (
                            <line
                              key={`${p.id}-${node.id}`}
                              x1={p.x}
                              y1={p.y}
                              x2={node.x}
                              y2={node.y}
                              stroke={bothUnlocked ? '#fbbf24' : 'rgba(255,255,255,0.18)'}
                              strokeWidth={bothUnlocked ? '1.3' : '0.8'}
                            />
                          );
                        });
                      })}
                    </svg>

                    {abilityTree.map((node) => {
                      const unlocked = activeChar.unlockedNodeIds.includes(node.id);
                      const check = checkAbilityNodeUnlock(node, activeChar, abilityTree, unlockedAchievementIds);
                      const isSecretLocked = node.isSecretUntilUnlocked && !unlocked && !check.canUnlock;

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
                          <span className="tree-node-icon">{isSecretLocked ? '?' : node.icon}</span>
                          <span className="tree-node-label">
                            {isSecretLocked ? (isAz ? 'Gizli' : 'Secret') : node.title[language]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Node Inspector */}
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
                      onClick={handleUnlockSelectedNode}
                    >
                      {activeChar.unlockedNodeIds.includes(selectedNode.id) ? (
                        <span>✓ {isAz ? 'Açılıb' : 'Unlocked'}</span>
                      ) : (
                        <>
                          <Lock size={14} />
                          <span>{isAz ? 'Qovşağı Aç və Statlara Tətbiq Et' : 'Unlock Node & Stack Stats'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Live Stacked Final Stats Readout */}
                <div className="dock-card">
                  <div className="dock-card-head">
                    <strong>{isAz ? 'Canlı Hesablanan Final Statlar' : 'Live Stacked Final Stats'}</strong>
                  </div>
                  <div className="stacked-stats-grid">
                    {statDefs.map((st) => {
                      const val = calculateFinalDiceStat(activeChar, st.code, activeCharMods);
                      const base = activeChar.baseDiceStats[st.code] ?? 10;
                      return (
                        <div key={st.code} className="stacked-stat-chip">
                          <span>{st.code}</span>
                          <strong>
                            {val}
                            {val > base && <em>+{val - base}</em>}
                          </strong>
                        </div>
                      );
                    })}
                    {mechanics.physicalStatsEnabled &&
                      physicalStatDefs.map((ps) => {
                        const val = calculateFinalPhysicalStat(activeChar, ps.code, activeCharMods);
                        return (
                          <div key={ps.code} className="stacked-stat-chip cyan">
                            <span>{ps.label[language]}</span>
                            <strong>
                              {val} {ps.unit}
                            </strong>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            )}

            {/* ================= TAB 3: REACTIONS & ACHIEVEMENTS ================= */}
            {activeDockTab === 'reactions' && (
              <div className="dock-section-stack">
                <div className="dock-card">
                  <div className="dock-card-head">
                    <strong>{isAz ? 'Reaksiyalar & Nailiyyətlər (Trigger Engine)' : 'Reactions & Achievements (Trigger Engine)'}</strong>
                  </div>
                  <div className="ach-list">
                    {achievements.map((ach) => (
                      <div key={ach.id} className={`ach-row ${ach.unlockedAt ? 'is-unlocked' : ''}`}>
                        <span className="ach-icon">{ach.badgeIcon}</span>
                        <div className="ach-meta">
                          <strong>{ach.title[language]}</strong>
                          <span>{ach.description[language]}</span>
                        </div>
                        <span className="ach-state">{ach.unlockedAt ? '✓' : '🔒'}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* DM Create Custom Reaction Rule */}
                <form className="dock-card" onSubmit={handleCreateReaction}>
                  <div className="dock-card-head">
                    <strong>{isAz ? 'Yeni DM Reaksiyası / Nailiyyət Yarat' : 'Create Custom DM Reaction Rule'}</strong>
                  </div>
                  <input
                    type="text"
                    className="dark-input"
                    placeholder={isAz ? 'Nailiyyət adı (məs: Qızıl Əl)' : 'Achievement name (e.g. Golden Hand)'}
                    value={newReactionName}
                    onChange={(e) => setNewReactionName(e.target.value)}
                  />
                  <div className="forge-inline-inputs" style={{ marginTop: 8 }}>
                    <label className="inline-num-label">
                      <span>{isAz ? 'Dalbadal Max Sayı:' : 'Consecutive Max Streak:'}</span>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={newReactionStreak}
                        onChange={(e) => setNewReactionStreak(Number(e.target.value) || 2)}
                        className="dark-input narrow"
                      />
                    </label>
                    <button type="submit" className="gold-icon-btn">
                      <Crown size={14} />
                      <span>{isAz ? 'Əlavə Et' : 'Add Rule'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ================= TAB 4: TABLE 01 MAP & MODULAR DM RULES ================= */}
            {activeDockTab === 'map-rules' && (
              <div className="dock-section-stack">
                <div className="dock-card">
                  <div className="dock-card-head">
                    <strong>{isAz ? '1. 1-ci Stola Canlı Xəritə Qoy' : '1. Place Live Map Onto Table 01'}</strong>
                  </div>
                  <div className="map-presets-list">
                    {customMaps.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`map-preset-btn ${activeMap.id === m.id ? 'is-active' : ''}`}
                        onClick={() => {
                          placeMapOnTable(m, language);
                          setSeatTilt('table-map');
                        }}
                      >
                        <MapIcon size={14} />
                        <span>{m.name[language]}</span>
                      </button>
                    ))}
                  </div>
                  <div className="forge-inline-inputs" style={{ marginTop: 9 }}>
                    <label className="mini-upload-btn">
                      <ImagePlus size={13} />
                      <span>{isAz ? 'Öz Xəritə Şəklini Stola Qoy' : 'Upload Custom Map to Table'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            uploadCustomMapImage(f.name.replace(/\.[^.]+$/, ''), URL.createObjectURL(f), language);
                            setSeatTilt('table-map');
                          }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className={`mini-upload-btn ${fogOfWarEnabled ? 'cyan' : ''}`}
                      onClick={toggleFogOfWar}
                    >
                      {fogOfWarEnabled ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{fogOfWarEnabled ? 'Fog: ON' : 'Fog: OFF'}</span>
                    </button>
                  </div>
                </div>

                {/* Modular Campaign Mechanics */}
                <div className="dock-card">
                  <div className="dock-card-head">
                    <strong>
                      <Sliders size={14} /> {isAz ? '2. Modulyar DM Qaydaları (HP Məcburi Deyil)' : '2. Modular DM Rules (HP Optional)'}
                    </strong>
                  </div>
                  <div className="mech-quick-grid">
                    <button
                      type="button"
                      className={`mech-pill-toggle ${mechanics.hpEnabled ? 'is-on' : 'is-off'}`}
                      onClick={() => toggleCampaignMechanic('hpEnabled')}
                    >
                      HP: {mechanics.hpEnabled ? 'ON' : 'OFF (Sanity)'}
                    </button>
                    <button
                      type="button"
                      className={`mech-pill-toggle ${mechanics.cardsEnabled ? 'is-on' : 'is-off'}`}
                      onClick={() => toggleCampaignMechanic('cardsEnabled')}
                    >
                      {isAz ? 'Kartlar' : 'Cards'}: {mechanics.cardsEnabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      className={`mech-pill-toggle ${mechanics.physicalStatsEnabled ? 'is-on' : 'is-off'}`}
                      onClick={() => toggleCampaignMechanic('physicalStatsEnabled')}
                    >
                      {isAz ? 'Fiziki (kq, m/s)' : 'Physical (kg, m/s)'}: {mechanics.physicalStatsEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="field-group" style={{ marginTop: 10, marginBottom: 8 }}>
                    <label>{isAz ? 'İnkişaf Sistemi' : 'Progression System'}</label>
                    <select
                      className="dark-input"
                      value={mechanics.progression}
                      onChange={(e) => setCampaignProgression(e.target.value as ProgressionSystem)}
                    >
                      <option value="LEVEL_AND_ABILITY_TREE">Level + Ability Tree</option>
                      <option value="NO_LEVEL_SEQUENCE">No-Level / Sequence Mode (9 → 0)</option>
                      <option value="ABILITY_TREE_ONLY">Ability Tree Only</option>
                      <option value="LEVEL_ONLY">Classic Level Only</option>
                    </select>
                  </div>

                  <form className="forge-inline-inputs" onSubmit={handleCreateCustomStat}>
                    <input
                      type="text"
                      className="dark-input narrow"
                      placeholder="CODE"
                      value={newStatCode}
                      onChange={(e) => setNewStatCode(e.target.value)}
                    />
                    <input
                      type="text"
                      className="dark-input"
                      placeholder={isAz ? 'Yeni stat adı (məs: Nüfuz)' : 'New stat label (e.g. Honor)'}
                      value={newStatLabel}
                      onChange={(e) => setNewStatLabel(e.target.value)}
                    />
                    <button type="submit" className="gold-icon-btn">
                      <Plus size={14} />
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* ================= TAB 5: MODULAR PAWN CUSTOMIZER (ROBLOX / TABLETOP STYLE) ================= */}
            {activeDockTab === 'avatar' && (
              <div className="dock-section-stack">
                <div className="dock-card">
                  <div className="dock-card-head">
                    <strong>{isAz ? 'Stol Ətrafındakı Fiquru Seç və Özəlləşdir' : 'Customize Stylized Tavern Pawns Live'}</strong>
                  </div>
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

                  <div className="customizer-subhead">{isAz ? 'Papaq / Başlıq Yuvası' : 'Hat / Head Socket'}</div>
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

                  <div className="customizer-subhead">{isAz ? 'Əl Silahı / Əşya Yuvası' : 'Hand Weapon / Prop Socket'}</div>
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

                  <div className="customizer-subhead">{isAz ? 'Canlı Üz İfadəsi' : 'Live Animated Face Expression'}</div>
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

                  <div className="customizer-subhead">{isAz ? 'Geyim & Plaş Rəngi' : 'Tunic & Cloak Color'}</div>
                  <div className="swatch-row">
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
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
