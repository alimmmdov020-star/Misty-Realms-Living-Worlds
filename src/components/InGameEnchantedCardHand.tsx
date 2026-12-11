import React, { useEffect, useRef, useState } from 'react';
import {
  BookMarked,
  Coins,
  Eye,
  ImagePlus,
  Lock,
  Plus,
  ShieldAlert,
  Unlock,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useLandingStore } from '../store/useLandingStore';

/**
 * In-Game Playable Enchanted Card Fan & Floating 3D-Tilted Card Inspector!
 * - Sits compactly at bottom-left of Table 01 without blocking the 3D companions or map.
 * - Clicking any card opens the floating Enchanted Card with downward-flowing rune text
 *   and real gameplay actions (Cast Skill onto Table 01, Soulbind to 3D Pawn hand + stack stats,
 *   Sell to Companion, Unseal Grade-1 Artifact with Sanity Backlash, Add Custom Traits, Save to Library).
 */
export function InGameEnchantedCardHand() {
  const language = useLandingStore((s) => s.language);
  const isAz = language === 'az';

  const mechanics = useGameEngineStore((s) => s.mechanics);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const characters = useGameEngineStore((s) => s.characters);
  const activeCharacterId = useGameEngineStore((s) => s.activeCharacterId);
  const inspectedCardId = useGameEngineStore((s) => s.inspectedCardId);
  const setInspectedCardId = useGameEngineStore((s) => s.setInspectedCardId);
  const castPlayableCard = useGameEngineStore((s) => s.castPlayableCard);
  const toggleBindPlayableCard = useGameEngineStore((s) => s.toggleBindPlayableCard);
  const sellPlayableCardToCompanion = useGameEngineStore((s) => s.sellPlayableCardToCompanion);
  const toggleUnsealArtifactCard = useGameEngineStore((s) => s.toggleUnsealArtifactCard);
  const addTraitToPlayableCard = useGameEngineStore((s) => s.addTraitToPlayableCard);
  const updatePlayableCardArt = useGameEngineStore((s) => s.updatePlayableCardArt);
  const saveCardToLibraryWithDedup = useGameEngineStore((s) => s.saveCardToLibraryWithDedup);

  const [autoFlow, setAutoFlow] = useState(true);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [newTrait, setNewTrait] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeChar = characters.find((c) => c.id === activeCharacterId) ?? characters[3];
  const cards = activeChar.inventoryCards;
  const inspectedCard = cards.find((c) => c.id === inspectedCardId) ?? null;

  // Enchanted downward-flowing lore animation inside the inspected card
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

  if (!mechanics.cardsEnabled) return null;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -ny * 10, ry: nx * 12 });
  };

  return (
    <>
      {/* Sleek Bottom-Left Tactile Hand Fan (Inscryption / Slay the Spire peek!) */}
      <div className="ingame-card-fan" aria-label="Tabletop Card Hand">
        {cards.map((card, idx) => {
          const mid = (cards.length - 1) / 2;
          const rot = (idx - mid) * 5.5;
          const lift = inspectedCard?.id === card.id ? -24 : Math.abs(idx - mid) * 3;

          return (
            <button
              key={card.id}
              type="button"
              className={`fan-mini-card ${inspectedCard?.id === card.id ? 'is-open' : ''} ${
                card.isBound ? 'is-bound' : ''
              }`}
              style={{
                transform: `rotate(${rot}deg) translateY(${lift}px)`,
              }}
              onClick={() => setInspectedCardId(inspectedCard?.id === card.id ? null : card.id)}
            >
              <img src={card.artUrl} alt="" />
              <div className="fan-mini-shade" />
              {card.quantity > 1 && <span className="fan-qty-badge">×{card.quantity}</span>}
              {card.isBound && <span className="fan-bound-dot">✦</span>}
              <span className="fan-mini-title">{card.title[language]}</span>
            </button>
          );
        })}
      </div>

      {/* Floating 3D-Tilted Enchanted Card Inspector */}
      {inspectedCard && (
        <div className="floating-card-inspector-wrap">
          <div
            className={`enchanted-card compact-ingame ${inspectedCard.isBound ? 'is-soulbound' : ''} ${
              inspectedCard.isUnsealed ? 'is-unsealed' : ''
            }`}
            style={{
              transform: `perspective(980px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          >
            <div className="ecard-topbar">
              <span className="ecard-rarity">
                {inspectedCard.rarity}
                {inspectedCard.quantity > 1 ? ` · ×${inspectedCard.quantity}` : ''}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="ecard-level">{inspectedCard.levelLabel[language]}</span>
                <button
                  type="button"
                  className="card-close-mini"
                  onClick={() => setInspectedCardId(null)}
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            <div className="ecard-art-frame compact">
              <img src={inspectedCard.artUrl} alt="" className="ecard-art-img" />
              <div className="ecard-art-vignette" />
              <label className="ecard-swap-art-chip" title="Replace card art">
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
                  {isAz ? '✦ Bağlıdır (3D Əldə)' : '✦ Bound (Equipped 3D)'}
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

            {/* Enchanted Downward-Flowing Lore & Traits Window */}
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
              {/* Player Sanitization: DM Secret Ink stripped automatically when viewing as Player! */}
              {activeRoleView === 'dm' && inspectedCard.secretDmNote && (
                <div className="ecard-secret-dm">
                  <Eye size={12} />
                  <span>{inspectedCard.secretDmNote[language]}</span>
                </div>
              )}
            </div>

            {/* Quick Add Custom Trait Directly on the Card (DM view) */}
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
                  placeholder={isAz ? '+ Özəllik əlavə et...' : '+ Add ability/trait...'}
                  value={newTrait}
                  onChange={(e) => setNewTrait(e.target.value)}
                />
                <button type="submit">
                  <Plus size={13} />
                </button>
              </form>
            )}

            {/* Functional Gameplay Action Buttons */}
            <div className="ecard-actions-grid">
              {inspectedCard.type !== 'PAPER' && (
                <button
                  type="button"
                  className="ecard-action-btn primary"
                  onClick={() => castPlayableCard(inspectedCard.id, language)}
                >
                  <Zap size={13} />
                  <span>{isAz ? 'Bacarığı İşlət (Zər)' : 'Cast / Roll Skill'}</span>
                </button>
              )}

              {inspectedCard.type === 'SEALED_ARTIFACT' ? (
                <button
                  type="button"
                  className="ecard-action-btn artifact"
                  onClick={() => toggleUnsealArtifactCard(inspectedCard.id, language)}
                >
                  {inspectedCard.isUnsealed ? <Unlock size={13} /> : <ShieldAlert size={13} />}
                  <span>
                    {inspectedCard.isUnsealed
                      ? isAz
                        ? 'Yenidən Möhürlə'
                        : 'Re-Seal Relic'
                      : isAz
                      ? 'Möhürü Qır (-Ağıl)'
                      : 'Unseal (-Sanity)'}
                  </span>
                </button>
              ) : (
                inspectedCard.type !== 'PAPER' && (
                  <button
                    type="button"
                    className={`ecard-action-btn secondary ${inspectedCard.isBound ? 'is-active' : ''}`}
                    onClick={() => toggleBindPlayableCard(inspectedCard.id, language)}
                  >
                    <Lock size={13} />
                    <span>
                      {inspectedCard.isBound
                        ? isAz
                          ? 'Bağı Aç'
                          : 'Unbind'
                        : isAz
                        ? 'Özünə Bağla'
                        : 'Bind (+Gear)'}
                    </span>
                  </button>
                )
              )}

              <button
                type="button"
                className="ecard-action-btn secondary"
                disabled={Boolean(inspectedCard.isBound)}
                onClick={() => sellPlayableCardToCompanion(inspectedCard.id, language)}
              >
                <Coins size={13} />
                <span>
                  {isAz
                    ? `Sat (+${inspectedCard.price})`
                    : `Sell (+${inspectedCard.price})`}
                </span>
              </button>

              {activeRoleView === 'dm' && (
                <button
                  type="button"
                  className="ecard-action-btn secondary"
                  onClick={() => saveCardToLibraryWithDedup(inspectedCard, 'PERSONAL', language)}
                  title={isAz ? 'Şəxsi Kitabxanaya Saxla (Dublikatsız)' : 'Save to Personal Library (Deduplicated)'}
                >
                  <BookMarked size={13} />
                  <span>{isAz ? 'Kitabxana' : 'To Library'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
