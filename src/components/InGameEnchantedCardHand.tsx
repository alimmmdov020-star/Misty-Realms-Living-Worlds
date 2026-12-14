import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Hand,
  ImagePlus,
  Plus,
  Sparkles,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';
import { filterPureSkillCards, resolveHeldCardId } from '../engine/cardHandLogic';

type SkillFilterKind = 'ALL' | 'ACTIVE' | 'PASSIVE' | 'REACTION';

/**
 * In-Game 20-Skill Enchanted Card Hand Switcher & Floating 3D-Tilted Inspector.
 * - Strictly holds PURE Skills, Abilities & Passive Traits (zero weapons, characters, artifacts, or items!).
 * - Synchronized 1:1 with FirstPersonHeldCards3D so you can switch through all 20 skill cards
 *   while holding them via Prev/Next, Left/Right (or Q/E), mouse wheel, category tabs, or 1-20 quick rail.
 */
export function InGameEnchantedCardHand() {
  const language = useLandingStore((s) => s.language);
  const isAz = language === 'az';

  const mechanics = useGameEngineStore((s) => s.mechanics);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const characters = useGameEngineStore((s) => s.characters);
  const activeCharacterId = useGameEngineStore((s) => s.activeCharacterId);
  const heldCardId = useGameEngineStore((s) => s.heldCardId);
  const isCardHandRaised = useGameEngineStore((s) => s.isCardHandRaised);
  const selectHeldCard = useGameEngineStore((s) => s.selectHeldCard);
  const cycleHeldCard = useGameEngineStore((s) => s.cycleHeldCard);
  const setCardHandRaised = useGameEngineStore((s) => s.setCardHandRaised);
  const toggleCardHandRaised = useGameEngineStore((s) => s.toggleCardHandRaised);
  const castPlayableCard = useGameEngineStore((s) => s.castPlayableCard);
  const toggleBindPlayableCard = useGameEngineStore((s) => s.toggleBindPlayableCard);
  const addTraitToPlayableCard = useGameEngineStore((s) => s.addTraitToPlayableCard);
  const updatePlayableCardArt = useGameEngineStore((s) => s.updatePlayableCardArt);
  const saveCardToLibraryWithDedup = useGameEngineStore((s) => s.saveCardToLibraryWithDedup);

  const [autoFlow, setAutoFlow] = useState(true);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [newTrait, setNewTrait] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<SkillFilterKind>('ALL');
  const scrollRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const activeChar = characters.find((c) => c.id === activeCharacterId) ?? characters[3];
  const cards = useMemo(() => filterPureSkillCards(activeChar.skillCards), [activeChar.skillCards]);

  const resolvedHeldId = resolveHeldCardId(cards, heldCardId);
  const activeIndex = Math.max(
    0,
    cards.findIndex((c) => c.id === resolvedHeldId)
  );
  const heldCard = cards[activeIndex] ?? null;
  const inspectedCard = isCardHandRaised ? heldCard : null;

  const filteredRailCards = useMemo(() => {
    return cards
      .map((card, fullIndex) => ({ card, fullIndex }))
      .filter(({ card }) => {
        if (categoryFilter === 'ALL') return true;
        if (categoryFilter === 'ACTIVE') return card.type === 'ACTIVE_ABILITY';
        if (categoryFilter === 'PASSIVE') return card.type === 'PASSIVE_TRAIT';
        return card.type === 'REACTION_SKILL';
      });
  }, [cards, categoryFilter]);

  const counts = useMemo(
    () => ({
      all: cards.length,
      active: cards.filter((c) => c.type === 'ACTIVE_ABILITY').length,
      passive: cards.filter((c) => c.type === 'PASSIVE_TRAIT').length,
      reaction: cards.filter((c) => c.type === 'REACTION_SKILL').length,
    }),
    [cards]
  );

  // Auto-scroll the compact horizontal rail to keep the active skill chip centered in view
  useEffect(() => {
    if (!railRef.current || !heldCard) return;
    const activeEl = railRef.current.querySelector<HTMLElement>(`[data-skill-chip="${heldCard.id}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [heldCard?.id, categoryFilter]);

  // Keyboard shortcuts to cycle skill cards right in your hand (ArrowLeft/ArrowRight or Q/E, Escape to lower)
  useEffect(() => {
    if (!mechanics.cardsEnabled || cards.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        cycleHeldCard(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        cycleHeldCard(1);
      } else if (e.key === 'Escape' && isCardHandRaised) {
        e.preventDefault();
        setCardHandRaised(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mechanics.cardsEnabled, cards.length, cycleHeldCard, isCardHandRaised, setCardHandRaised]);

  // Reset lore scroll to top when switching cards while raised
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [inspectedCard?.id]);

  // Enchanted downward-flowing lore animation inside the inspected skill card
  useEffect(() => {
    if (!inspectedCard || !autoFlow) return;
    const el = scrollRef.current;
    if (!el) return;
    let dir = 1;
    const timer = window.setInterval(() => {
      if (!el) return;
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 4) return;
      el.scrollTop += dir * 0.65;
      if (el.scrollTop >= max - 1) dir = -1;
      if (el.scrollTop <= 0) dir = 1;
    }, 36);
    return () => window.clearInterval(timer);
  }, [inspectedCard, autoFlow]);

  if (!mechanics.cardsEnabled || cards.length === 0 || !heldCard) return null;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -ny * 10, ry: nx * 12 });
  };

  const handleHandWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) < 4 && Math.abs(e.deltaX) < 4) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    cycleHeldCard(delta > 0 ? 1 : -1);
  };

  const getCategoryBadge = (type: string) => {
    if (type === 'PASSIVE_TRAIT') return isAz ? 'PASSİV' : 'PASSIVE';
    if (type === 'REACTION_SKILL') return isAz ? 'REAKSİYA' : 'REACTION';
    return isAz ? 'AKTİV' : 'ACTIVE';
  };

  return (
    <>
      {/* Sleek Bottom-Left 20-Skill Held Card Switcher (Synced live with 3D First-Person Hand!) */}
      <div
        className="ingame-held-hand-cluster"
        aria-label={isAz ? 'Əldə Tutulan Bacarıq Kartları' : 'Held Enchanted Skill Deck'}
        data-testid="held-card-hand"
        data-held-card-id={heldCard.id}
        data-held-card-index={activeIndex}
        data-held-card-count={cards.length}
        data-hand-raised={isCardHandRaised ? 'true' : 'false'}
        onWheel={handleHandWheel}
      >
        {/* Category Filter Strip (All 20 / Active / Passive / Reaction) */}
        <div className="skill-filter-strip" role="tablist" aria-label={isAz ? 'Bacarıq növləri' : 'Skill categories'}>
          {(
            [
              { id: 'ALL', label: isAz ? `Hamısı (${counts.all})` : `All (${counts.all})` },
              { id: 'ACTIVE', label: isAz ? `Aktiv (${counts.active})` : `Active (${counts.active})` },
              { id: 'PASSIVE', label: isAz ? `Passiv (${counts.passive})` : `Passive (${counts.passive})` },
              { id: 'REACTION', label: isAz ? `Reaksiya (${counts.reaction})` : `React (${counts.reaction})` },
            ] as { id: SkillFilterKind; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={categoryFilter === f.id}
              className={`skill-filter-tab ${categoryFilter === f.id ? 'is-active' : ''}`}
              onClick={() => setCategoryFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* In-Hand Switcher Bar: Prev / Current Held Skill Card (Raise-Lower) / Next */}
        <div className="held-hand-switcher-bar">
          <button
            type="button"
            className="hand-cycle-btn"
            onClick={() => cycleHeldCard(-1)}
            aria-label={isAz ? 'Əvvəlki bacarıq kartı' : 'Previous skill card'}
            title={isAz ? 'Əvvəlki bacarıq (←)' : 'Previous skill (←)'}
          >
            <ChevronLeft size={16} />
          </button>

          <button
            type="button"
            className={`held-card-active-pill ${isCardHandRaised ? 'is-raised' : ''}`}
            onClick={toggleCardHandRaised}
            aria-expanded={isCardHandRaised}
          >
            <img src={heldCard.artUrl} alt="" className="held-pill-thumb" />
            <div className="held-pill-meta">
              <span className="held-pill-kicker">
                <Hand size={10} />
                <span>
                  {isAz ? 'BACARIQ' : 'SKILL'} · {activeIndex + 1}/{cards.length}
                </span>
                <em className="held-pill-type">{getCategoryBadge(heldCard.type)}</em>
                {heldCard.isBound && <em className="held-pill-bound">✦</em>}
              </span>
              <strong>{heldCard.title[language]}</strong>
            </div>
            <span className="held-pill-cta">
              {isCardHandRaised ? (isAz ? 'Endir' : 'Lower') : isAz ? 'Bax' : 'Read'}
            </span>
          </button>

          <button
            type="button"
            className="hand-cycle-btn"
            onClick={() => cycleHeldCard(1)}
            aria-label={isAz ? 'Növbəti bacarıq kartı' : 'Next skill card'}
            title={isAz ? 'Növbəti bacarıq (→)' : 'Next skill (→)'}
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Single-Row Scrollable Quick-Jump Rail for all 20 Skill Cards (keeps HUD slim!) */}
        <div
          ref={railRef}
          className="held-hand-rail"
          role="list"
          aria-label={isAz ? '20 bacarıq kartı seçimi' : 'Quick skill card selector'}
        >
          {filteredRailCards.map(({ card, fullIndex }) => {
            const isActive = card.id === heldCard.id;
            return (
              <button
                key={card.id}
                type="button"
                data-skill-chip={card.id}
                className={`held-pip-btn ${isActive ? 'is-active' : ''} ${card.isBound ? 'is-bound' : ''}`}
                aria-label={`${isAz ? 'Bacarığı ələ al:' : 'Hold skill:'} ${card.title[language]}`}
                aria-pressed={isActive}
                title={`${fullIndex + 1}. ${card.title[language]}`}
                onClick={() => {
                  if (isActive) {
                    toggleCardHandRaised();
                  } else {
                    selectHeldCard(card.id);
                  }
                }}
              >
                <span
                  className="held-pip-num"
                  style={
                    !isActive && card.skillAccentColor
                      ? { color: card.skillAccentColor }
                      : undefined
                  }
                >
                  {fullIndex + 1}
                </span>
                <span className="held-pip-label">{card.title[language]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Floating 3D-Tilted Enchanted Skill Card Inspector with Live Prev/Next Flipping */}
      {inspectedCard && (
        <div className="floating-card-inspector-wrap" data-testid="held-card-inspector">
          <div className="inspector-hand-nav">
            <button
              type="button"
              className="insp-flip-btn"
              onClick={() => cycleHeldCard(-1)}
              aria-label={isAz ? 'Əldə əvvəlki bacarığa keç' : 'Flip to previous skill'}
            >
              <ChevronLeft size={15} />
              <span>{isAz ? 'Əvvəlki' : 'Prev'}</span>
            </button>
            <span className="insp-hand-counter">
              {isAz ? 'Bacarıq' : 'Skill'} {activeIndex + 1} / {cards.length}
            </span>
            <button
              type="button"
              className="insp-flip-btn"
              onClick={() => cycleHeldCard(1)}
              aria-label={isAz ? 'Əldə növbəti bacarığa keç' : 'Flip to next skill'}
            >
              <span>{isAz ? 'Növbəti' : 'Next'}</span>
              <ChevronRight size={15} />
            </button>
          </div>

          <div
            className={`enchanted-card compact-ingame ${inspectedCard.isBound ? 'is-soulbound' : ''}`}
            style={{
              transform: `perspective(980px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          >
            <div className="ecard-topbar">
              <span className="ecard-rarity">
                {getCategoryBadge(inspectedCard.type)} · {inspectedCard.rarity}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="ecard-level">{inspectedCard.levelLabel[language]}</span>
                <button
                  type="button"
                  className="card-close-mini"
                  aria-label={isAz ? 'Kartı endir' : 'Lower skill card'}
                  onClick={() => setCardHandRaised(false)}
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            <div className="ecard-art-frame compact" onWheel={handleHandWheel}>
              <img src={inspectedCard.artUrl} alt="" className="ecard-art-img" />
              <div className="ecard-art-vignette" />
              {inspectedCard.cooldownLabel && (
                <span className="ecard-cooldown-chip">
                  <Clock size={10} />
                  <span>{inspectedCard.cooldownLabel[language]}</span>
                </span>
              )}
              <label className="ecard-swap-art-chip" title={isAz ? 'Bacarıq şəklini dəyiş' : 'Replace skill art'}>
                <ImagePlus size={11} />
                <span>{isAz ? 'Şəkil' : 'Art'}</span>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) updatePlayableCardArt(inspectedCard.id, URL.createObjectURL(f));
                  }}
                />
              </label>
              {inspectedCard.isBound && (
                <div className="ecard-status-banner is-bound">
                  {isAz ? '✦ Aktiv Bacarıq (Stat Bonusu Açıq)' : '✦ Attuned Skill (Stat Bonus Live)'}
                </div>
              )}
            </div>

            <div className="ecard-title-row">
              <h3 className="ecard-title" style={{ fontSize: 15 }}>
                {inspectedCard.title[language]}
              </h3>
              <button
                type="button"
                className={`autoscroll-pill ${autoFlow ? 'is-on' : ''}`}
                onClick={() => setAutoFlow((v) => !v)}
              >
                <Wand2 size={11} />
                <span>{autoFlow ? (isAz ? 'Axın' : 'Flow') : 'Manual'}</span>
              </button>
            </div>

            {/* Enchanted Downward-Flowing Skill Traits & Lore Window */}
            <div
              ref={scrollRef}
              className="ecard-enchanted-scroll compact"
              onWheel={() => setAutoFlow(false)}
            >
              <ul className="ecard-traits-list">
                {inspectedCard.traits[language].map((tr, i) => (
                  <li key={i}>{tr}</li>
                ))}
              </ul>
              <div className="ecard-rune-divider">✦ ─── ◈ ─── ✦</div>
              {inspectedCard.flowingLore[language].map((p, i) => (
                <p key={i} className="ecard-lore-p">
                  {p}
                </p>
              ))}
              {activeRoleView === 'dm' && inspectedCard.secretDmNote && (
                <div className="ecard-secret-dm">
                  <Eye size={12} />
                  <span>{inspectedCard.secretDmNote[language]}</span>
                </div>
              )}
            </div>

            {/* Quick Add Custom Trait Directly on the Skill Card (DM view) */}
            {activeRoleView === 'dm' && (
              <form
                className="ingame-card-trait-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  addTraitToPlayableCard(inspectedCard.id, newTrait);
                  setNewTrait('');
                }}
              >
                <input
                  type="text"
                  placeholder={isAz ? '+ Özəllik əlavə et...' : '+ Add skill trait...'}
                  value={newTrait}
                  onChange={(e) => setNewTrait(e.target.value)}
                />
                <button type="submit" aria-label={isAz ? 'Özəllik əlavə et' : 'Add trait'}>
                  <Plus size={13} />
                </button>
              </form>
            )}

            {/* Pure Skill Actions (Zero Weapon/Gear/Sell clutter!) */}
            <div className="ecard-actions-grid">
              <button
                type="button"
                className="ecard-action-btn primary"
                onClick={() => castPlayableCard(inspectedCard.id, language)}
              >
                <Zap size={13} />
                <span>{isAz ? 'Bacarığı İşlət (Zər)' : 'Cast Skill (Roll)'}</span>
              </button>

              <button
                type="button"
                className={`ecard-action-btn secondary ${inspectedCard.isBound ? 'is-active' : ''}`}
                onClick={() => toggleBindPlayableCard(inspectedCard.id, language)}
              >
                <Sparkles size={13} />
                <span>
                  {inspectedCard.isBound
                    ? isAz
                      ? 'Passivi Söndür'
                      : 'Deactivate'
                    : isAz
                    ? 'Aktivləşdir (+Stat)'
                    : 'Attune (+Stats)'}
                </span>
              </button>

              {activeRoleView === 'dm' && (
                <button
                  type="button"
                  className="ecard-action-btn secondary"
                  style={{ gridColumn: '1 / -1' }}
                  onClick={() => saveCardToLibraryWithDedup(inspectedCard, 'PERSONAL', language)}
                  title={isAz ? 'Şəxsi Kitabxanaya Saxla (Dublikatsız)' : 'Save to Personal Library (Deduplicated)'}
                >
                  <BookMarked size={13} />
                  <span>{isAz ? 'Kitabxanaya Saxla' : 'Save Skill to Library'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
