import {
  Dices,
  Flame,
  Hammer,
  Map as MapIcon,
  Play,
  RefreshCw,
  ScrollText,
  Shield,
  Sliders,
  Sparkles,
  Swords,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { translations } from '../i18n/translations';
import { GameModeId, useLandingStore } from '../store/useLandingStore';
import {
  ArenaCombatRule,
  ArenaDifficulty,
  StoryToneId,
  TABLE_II_ARENAS,
  TABLE_II_HEROES,
  TABLE_II_OPPONENTS,
  TABLE_III_ARCHETYPES,
  TableDieSides,
  useTableSettingsStore,
  WorldLightingPreset,
  WorldSizeMeters,
} from '../store/useTableSettingsStore';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { playSfx } from '../audio/soundEngine';
import {
  DM_CHARACTER,
  PLAYER_ROSTER_CHARACTERS,
  type PlayerAvatarId,
} from '../engine/characterRoster';

const DIE_OPTIONS: readonly TableDieSides[] = [6, 10, 12, 20, 100];

const STORY_TONES: readonly { id: StoryToneId; az: string; en: string }[] = [
  { id: 'classic-fantasy', az: 'Klassik Fentezi', en: 'Classic Fantasy' },
  { id: 'dark-mystery', az: 'Qaranlıq Sirr', en: 'Dark Mystery' },
  { id: 'tavern-comedy', az: 'Taverna Macərası', en: 'Tavern Capers' },
  { id: 'epic-war', az: 'Epik Döyüş', en: 'Epic War' },
];

const WORLD_SIZES: readonly { meters: WorldSizeMeters; label: string }[] = [
  { meters: 800, label: '800m' },
  { meters: 1600, label: '1.6 km' },
  { meters: 2400, label: '2.4 km' },
  { meters: 4000, label: '4.0 km' },
];

const LIGHTING_PRESETS: readonly { id: WorldLightingPreset; az: string; en: string }[] = [
  { id: 'golden-hour', az: 'Qürub', en: 'Golden Hour' },
  { id: 'crisp-noon', az: 'Gündüz', en: 'Crisp Noon' },
  { id: 'misty-dawn', az: 'Dumanlı Səhər', en: 'Misty Dawn' },
];

function ModeIcon({ id, size = 15 }: { id: GameModeId; size?: number }) {
  if (id === 'story-cards') return <ScrollText size={size} />;
  if (id === 'figurine-map') return <Swords size={size} />;
  return <Wand2 size={size} />;
}

interface TableSettingsDrawerProps {
  selectedMode: GameModeId;
  onClose: () => void;
  onLaunchNotice: (msg: string) => void;
}

export function TableSettingsDrawer({
  selectedMode,
  onClose,
  onLaunchNotice,
}: TableSettingsDrawerProps) {
  const language = useLandingStore((s) => s.language);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const setTablePlayStyle = useLandingStore((s) => s.setTablePlayStyle);
  const setCustomDieSides = useLandingStore((s) => s.setCustomDieSides);
  const setActiveRoleView = useGameEngineStore((s) => s.setActiveRoleView);

  const table1 = useTableSettingsStore((s) => s.table1);
  const table2 = useTableSettingsStore((s) => s.table2);
  const table3 = useTableSettingsStore((s) => s.table3);
  const updateTable1 = useTableSettingsStore((s) => s.updateTable1);
  const updateTable2 = useTableSettingsStore((s) => s.updateTable2);
  const updateTable3 = useTableSettingsStore((s) => s.updateTable3);
  const randomizeWorldSeed = useTableSettingsStore((s) => s.randomizeWorldSeed);

  const isAz = language === 'az';
  const t = translations[language];
  const activeModeInfo = t.modes[selectedMode];

  const selectedHero =
    TABLE_II_HEROES.find((h) => h.id === table2.heroId) ?? TABLE_II_HEROES[0];
  const selectedOpponent =
    TABLE_II_OPPONENTS.find((o) => o.id === table2.opponentId) ?? TABLE_II_OPPONENTS[0];
  const selectedArena =
    TABLE_II_ARENAS.find((a) => a.id === table2.arenaId) ?? TABLE_II_ARENAS[0];

  const handleLaunchTable1 = () => {
    playSfx('click');
    setTablePlayStyle(table1.playStyle);
    setCustomDieSides(table1.dieSides);
    setActiveRoleView(table1.sessionRole);
    setActiveView('table1-seat');
  };

  const handleConfirmTable2Arena = () => {
    playSfx('click');
    onLaunchNotice(
      isAz
        ? `⚔️ ${selectedHero.nameAz} vs ${selectedOpponent.nameAz} · ${selectedArena.nameAz} (${selectedArena.gridLabel}) başladı!`
        : `⚔️ ${selectedHero.nameEn} vs ${selectedOpponent.nameEn} · ${selectedArena.nameEn} (${selectedArena.gridLabel}) launched!`
    );
    setActiveView('table2-arena');
  };

  return (
    <aside
      className={`table-detail-drawer table-settings-drawer mode-${selectedMode}`}
      data-testid={`table-settings-${selectedMode}`}
    >
      {/* Header */}
      <div className="drawer-header">
        <div className="drawer-badge-wrap">
          <span className="drawer-roman-badge">
            <ModeIcon id={selectedMode} size={15} />
            <span>{activeModeInfo.roman}</span>
          </span>
          <div>
            <div className="drawer-table-kicker">
              <Sliders size={10} style={{ display: 'inline', marginRight: 4, verticalAlign: -1 }} />
              {isAz ? `${activeModeInfo.tableLabel} · AYARLAR` : `${activeModeInfo.tableLabel} · SETUP`}
            </div>
            <h2 className="drawer-title">{activeModeInfo.title}</h2>
          </div>
        </div>
        <button
          type="button"
          className="drawer-close-btn"
          onClick={onClose}
          aria-label={isAz ? 'Bağla' : 'Close'}
        >
          <X size={16} />
        </button>
      </div>

      {/* ===================== TABLE I: STORY & CARDS SETTINGS ===================== */}
      {selectedMode === 'story-cards' && (
        <div className="table-settings-body">
          <div className="settings-section">
            <span className="settings-label">{isAz ? 'Oyun Üslubu' : 'Play Style'}</span>
            <div className="settings-pill-grid cols-2">
              <button
                type="button"
                className={`settings-chip ${table1.playStyle === 'cards' ? 'is-active' : ''}`}
                onClick={() => {
                  updateTable1({ playStyle: 'cards' });
                  setTablePlayStyle('cards');
                }}
              >
                ✦ {isAz ? 'Büyülü Kartlar' : 'Enchanted Cards'}
              </button>
              <button
                type="button"
                className={`settings-chip ${table1.playStyle === 'cardless-sheet' ? 'is-active' : ''}`}
                onClick={() => {
                  updateTable1({ playStyle: 'cardless-sheet' });
                  setTablePlayStyle('cardless-sheet');
                }}
              >
                📜 {isAz ? 'Kartsız Səhifə' : 'Cardless Sheet'}
              </button>
            </div>
          </div>

          <div className="settings-section">
            <span className="settings-label">{isAz ? 'Sessiya Rolu' : 'Session Role'}</span>
            <div className="settings-pill-grid cols-2">
              <button
                type="button"
                className={`settings-chip ${table1.sessionRole === 'dm' ? 'is-active' : ''}`}
                onClick={() => updateTable1({ sessionRole: 'dm' })}
              >
                👑 {isAz ? 'Master DM' : 'Master DM'}
              </button>
              <button
                type="button"
                className={`settings-chip ${table1.sessionRole === 'player' ? 'is-active' : ''}`}
                onClick={() => updateTable1({ sessionRole: 'player' })}
              >
                🎭 {isAz ? 'Oyunçu' : 'Adventurer'}
              </button>
            </div>
          </div>

          <div className="settings-section">
            <span className="settings-label">
              {table1.sessionRole === 'dm'
                ? isAz
                  ? 'DM Karakteri'
                  : 'DM Avatar'
                : isAz
                  ? 'Oyunçu Karakterini Seç'
                  : 'Choose Player Character'}
            </span>
            {table1.sessionRole === 'dm' ? (
              <div className="roster-dm-card">
                <img
                  src={DM_CHARACTER.portraitFrontUrl}
                  alt={isAz ? DM_CHARACTER.nameAz : DM_CHARACTER.nameEn}
                />
                <div>
                  <strong>{isAz ? DM_CHARACTER.nameAz : DM_CHARACTER.nameEn}</strong>
                  <span>{isAz ? DM_CHARACTER.subtitleAz : DM_CHARACTER.subtitleEn}</span>
                </div>
              </div>
            ) : (
              <div className="settings-pill-grid cols-3">
                {PLAYER_ROSTER_CHARACTERS.map((hero) => (
                  <button
                    key={hero.id}
                    type="button"
                    className={`roster-hero-card ${table1.playerAvatarId === hero.id ? 'is-active' : ''}`}
                    onClick={() => updateTable1({ playerAvatarId: hero.id as PlayerAvatarId })}
                  >
                    <img
                      src={hero.portraitFrontUrl}
                      alt={isAz ? hero.nameAz : hero.nameEn}
                      loading="lazy"
                    />
                    <strong>{isAz ? hero.nameAz : hero.nameEn}</strong>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="settings-section">
            <span className="settings-label">
              <Dices size={12} /> {isAz ? 'Əsas Zər Sistemi' : 'Primary Dice'}
            </span>
            <div className="settings-pill-grid cols-5">
              {DIE_OPTIONS.map((sides) => (
                <button
                  key={sides}
                  type="button"
                  className={`settings-chip ${table1.dieSides === sides ? 'is-active' : ''}`}
                  onClick={() => {
                    updateTable1({ dieSides: sides });
                    setCustomDieSides(sides);
                  }}
                >
                  D{sides}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row-split">
            <div className="settings-section" style={{ flex: 1 }}>
              <span className="settings-label">
                <Users size={12} /> {isAz ? 'Oyunçu Sayı' : 'Party Size'}
              </span>
              <div className="settings-stepper">
                <button
                  type="button"
                  className="settings-step-btn"
                  onClick={() => updateTable1({ playerCount: table1.playerCount - 1 })}
                  disabled={table1.playerCount <= 1}
                >
                  −
                </button>
                <strong>{table1.playerCount}</strong>
                <button
                  type="button"
                  className="settings-step-btn"
                  onClick={() => updateTable1({ playerCount: table1.playerCount + 1 })}
                  disabled={table1.playerCount >= 6}
                >
                  +
                </button>
              </div>
            </div>

            <div className="settings-section" style={{ flex: 1 }}>
              <span className="settings-label">
                <Shield size={12} /> {isAz ? 'Can (HP)' : 'Health (HP)'}
              </span>
              <button
                type="button"
                className={`settings-chip full-span ${table1.hpEnabled ? 'is-active' : ''}`}
                onClick={() => updateTable1({ hpEnabled: !table1.hpEnabled })}
              >
                {table1.hpEnabled
                  ? isAz
                    ? 'Açıq (HP + Ağıl)'
                    : 'Enabled (HP)'
                  : isAz
                    ? 'Qapalı (Sırf Hekayə)'
                    : 'Narrative Only'}
              </button>
            </div>
          </div>

          <div className="settings-section">
            <span className="settings-label">{isAz ? 'Kampaniya Tonu' : 'Campaign Tone'}</span>
            <div className="settings-pill-grid cols-2">
              {STORY_TONES.map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  className={`settings-chip ${table1.tone === tone.id ? 'is-active' : ''}`}
                  onClick={() => updateTable1({ tone: tone.id })}
                >
                  {isAz ? tone.az : tone.en}
                </button>
              ))}
            </div>
          </div>

          <div className="drawer-footer-actions">
            <button
              type="button"
              className="action-btn-gold"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={handleLaunchTable1}
            >
              <Play size={14} />
              <span>{isAz ? '1-ci Stolda Otur & Başla' : 'Sit at Table 01 & Play'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ===================== TABLE II: HYBRID 3D FIGURINE & 4 COMPACT VS ARENAS ===================== */}
      {selectedMode === 'figurine-map' && (
        <div className="table-settings-body">
          {/* Matchup Preview Strip */}
          <div className="vs-matchup-banner">
            <div className="vs-fighter-pill" style={{ borderColor: selectedHero.accent }}>
              <span className="vs-emoji">{selectedHero.emoji}</span>
              <div>
                <strong>{isAz ? selectedHero.nameAz : selectedHero.nameEn}</strong>
                <span>HP {selectedHero.hp} · ATK {selectedHero.atk}</span>
              </div>
            </div>
            <span className="vs-badge">VS</span>
            <div className="vs-fighter-pill" style={{ borderColor: selectedOpponent.accent }}>
              <span className="vs-emoji">{selectedOpponent.emoji}</span>
              <div>
                <strong>{isAz ? selectedOpponent.nameAz : selectedOpponent.nameEn}</strong>
                <span>HP {selectedOpponent.hp} · ATK {selectedOpponent.atk}</span>
              </div>
            </div>
          </div>

          {/* Hero Figurine Picker */}
          <div className="settings-section">
            <span className="settings-label">{isAz ? '1. Qəhrəman Fiquru (.GLB)' : '1. Hero Miniature (.GLB)'}</span>
            <div className="settings-pill-grid cols-3">
              {TABLE_II_HEROES.map((hero) => (
                <button
                  key={hero.id}
                  type="button"
                  className={`fighter-select-card ${table2.heroId === hero.id ? 'is-active' : ''}`}
                  onClick={() => updateTable2({ heroId: hero.id })}
                >
                  <span className="fighter-card-emoji">{hero.emoji}</span>
                  <strong>{isAz ? hero.nameAz : hero.nameEn}</strong>
                  <small>{isAz ? hero.roleAz : hero.roleEn}</small>
                </button>
              ))}
            </div>
          </div>

          {/* Rival / Boss Picker */}
          <div className="settings-section">
            <span className="settings-label">{isAz ? '2. Rəqib / Boss (Rigged .GLB)' : '2. Opponent / Boss (Rigged .GLB)'}</span>
            <div className="settings-pill-grid cols-2">
              {TABLE_II_OPPONENTS.map((opp) => (
                <button
                  key={opp.id}
                  type="button"
                  className={`fighter-select-card is-compact ${table2.opponentId === opp.id ? 'is-active' : ''}`}
                  onClick={() => updateTable2({ opponentId: opp.id })}
                >
                  <span className="fighter-card-emoji">{opp.emoji}</span>
                  <div>
                    <strong>{isAz ? opp.nameAz : opp.nameEn}</strong>
                    <small>{isAz ? opp.roleAz : opp.roleEn}</small>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 4 Compact Arenas Visual Picker */}
          <div className="settings-section">
            <span className="settings-label">{isAz ? '3. Kiçik 3D Arena Seç (4 Arena)' : '3. Compact 3D Arena (4 Arenas)'}</span>
            <div className="arena-visual-grid">
              {TABLE_II_ARENAS.map((arena) => (
                <button
                  key={arena.id}
                  type="button"
                  className={`arena-visual-card ${table2.arenaId === arena.id ? 'is-active' : ''}`}
                  onClick={() => updateTable2({ arenaId: arena.id })}
                >
                  <div className="arena-thumb-wrap">
                    <img src={arena.previewImg} alt={isAz ? arena.nameAz : arena.nameEn} loading="lazy" />
                    <span className="arena-grid-tag">{arena.gridLabel}</span>
                  </div>
                  <div className="arena-card-info">
                    <strong>{isAz ? arena.nameAz : arena.nameEn}</strong>
                    <span>{isAz ? arena.descAz : arena.descEn}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Combat Rule & Difficulty */}
          <div className="settings-section">
            <span className="settings-label">{isAz ? '4. Döyüş Qaydası & Çətinlik' : '4. Combat Mode & Difficulty'}</span>
            <div className="settings-pill-grid cols-2">
              {(
                [
                  { id: 'turn-dice-cards', az: '🎲 Növbəli Zər + Kart', en: '🎲 Turn Dice + Cards' },
                  { id: 'free-dm-skirmish', az: '⚔️ Sərbəst DM VS', en: '⚔️ Free DM Skirmish' },
                ] as { id: ArenaCombatRule; az: string; en: string }[]
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`settings-chip ${table2.combatRule === r.id ? 'is-active' : ''}`}
                  onClick={() => updateTable2({ combatRule: r.id })}
                >
                  {isAz ? r.az : r.en}
                </button>
              ))}
            </div>
            <div className="settings-pill-grid cols-3" style={{ marginTop: 6 }}>
              {(
                [
                  { id: 'story', az: 'Asan', en: 'Story' },
                  { id: 'balanced', az: 'Balanslı', en: 'Balanced' },
                  { id: 'deadly', az: 'Çətin', en: 'Deadly' },
                ] as { id: ArenaDifficulty; az: string; en: string }[]
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`settings-chip ${table2.difficulty === d.id ? 'is-active' : ''}`}
                  onClick={() => updateTable2({ difficulty: d.id })}
                >
                  {isAz ? d.az : d.en}
                </button>
              ))}
            </div>
          </div>

          <div className="drawer-footer-actions">
            <button
              type="button"
              className="action-btn-gold"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={handleConfirmTable2Arena}
            >
              <Swords size={14} />
              <span>{isAz ? '3D VS Arenaya Gir & Döyüş' : 'Enter 3D VS Arena'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ===================== TABLE III: LIVING WORLD SEED & DM SANDBOX ===================== */}
      {selectedMode === 'living-world' && (
        <div className="table-settings-body">
          {/* World Seed Input */}
          <div className="settings-section">
            <span className="settings-label">
              <Sparkles size={12} /> {isAz ? 'Dünya Seed Kodu' : 'World Seed'}
            </span>
            <div className="seed-input-row">
              <input
                type="text"
                className="settings-text-input"
                value={table3.worldSeed}
                onChange={(e) => updateTable3({ worldSeed: e.target.value })}
                placeholder="MIST-VALE-42"
                maxLength={28}
              />
              <button
                type="button"
                className="settings-step-btn"
                onClick={randomizeWorldSeed}
                title={isAz ? 'Təsadüfi Seed' : 'Random Seed'}
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {/* Biome / World Archetype Visual Picker */}
          <div className="settings-section">
            <span className="settings-label">{isAz ? 'Relyef & İqlim Tipi' : 'Terrain Archetype'}</span>
            <div className="arena-visual-grid">
              {TABLE_III_ARCHETYPES.map((arch) => (
                <button
                  key={arch.id}
                  type="button"
                  className={`arena-visual-card is-compact-arch ${table3.archetype === arch.id ? 'is-active' : ''}`}
                  onClick={() => updateTable3({ archetype: arch.id })}
                >
                  <div className="arena-thumb-wrap">
                    <img src={arch.previewImg} alt={isAz ? arch.labelAz : arch.labelEn} loading="lazy" />
                  </div>
                  <div className="arena-card-info">
                    <strong>{isAz ? arch.labelAz : arch.labelEn}</strong>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* World Size */}
          <div className="settings-section">
            <span className="settings-label">{isAz ? 'Xəritə Ölçüsü' : 'Region Scale'}</span>
            <div className="settings-pill-grid cols-4">
              {WORLD_SIZES.map((sz) => (
                <button
                  key={sz.meters}
                  type="button"
                  className={`settings-chip ${table3.worldSizeMeters === sz.meters ? 'is-active' : ''}`}
                  onClick={() => updateTable3({ worldSizeMeters: sz.meters })}
                >
                  {sz.label}
                </button>
              ))}
            </div>
          </div>

          {/* Settlements & Lighting */}
          <div className="settings-row-split">
            <div className="settings-section" style={{ flex: 1 }}>
              <span className="settings-label">{isAz ? 'Kənd Sayı' : 'Villages'}</span>
              <div className="settings-stepper">
                <button
                  type="button"
                  className="settings-step-btn"
                  onClick={() => updateTable3({ settlementCount: table3.settlementCount - 1 })}
                  disabled={table3.settlementCount <= 1}
                >
                  −
                </button>
                <strong>{table3.settlementCount}</strong>
                <button
                  type="button"
                  className="settings-step-btn"
                  onClick={() => updateTable3({ settlementCount: table3.settlementCount + 1 })}
                  disabled={table3.settlementCount >= 5}
                >
                  +
                </button>
              </div>
            </div>

            <div className="settings-section" style={{ flex: 1.5 }}>
              <span className="settings-label">
                <Flame size={12} /> {isAz ? 'Atmosfer' : 'Lighting'}
              </span>
              <div className="settings-pill-grid cols-3">
                {LIGHTING_PRESETS.map((lt) => (
                  <button
                    key={lt.id}
                    type="button"
                    className={`settings-chip ${table3.lightingPreset === lt.id ? 'is-active' : ''}`}
                    onClick={() => updateTable3({ lightingPreset: lt.id })}
                  >
                    {isAz ? lt.az : lt.en}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="drawer-footer-actions" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className="action-btn-gold"
              style={{ flex: '1 1 100%', justifyContent: 'center' }}
              onClick={() => {
                playSfx('click');
                setActiveView('world-forge');
              }}
            >
              <Play size={14} />
              <span>{isAz ? '3D Canlı Dünyanı Aç (World Forge)' : 'Enter 3D Living World (World Forge)'}</span>
            </button>
            <button
              type="button"
              className="lobby-secondary-btn"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setActiveView('world-atlas')}
            >
              <MapIcon size={14} />
              <span>{isAz ? '2D Xəritə' : '2D Atlas'}</span>
            </button>
            <button
              type="button"
              className="lobby-secondary-btn"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setActiveView('building-studio')}
            >
              <Hammer size={14} />
              <span>{isAz ? 'Ev Qurucu' : 'House Builder'}</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
