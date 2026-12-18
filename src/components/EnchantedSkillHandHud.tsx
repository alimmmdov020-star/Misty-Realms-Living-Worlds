import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronLeft,
  ChevronRight,
  Dices,
  Gem,
  Hourglass,
  Pin,
  PinOff,
  Plus,
  RefreshCcw,
  Search,
  Shield,
  Sparkles,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  ELEMENT_STYLES,
  KIND_LABELS,
  RARITY_STYLES,
  formatCustomTrait,
  isOnCooldown,
  parseTrait,
  type CardLanguage,
  type EnchantedSkillCardData,
  type SkillTriggerType,
} from '../scene/cards/cardTypes';
import type { SkillFilter, SkillHandController } from './useSkillHandController';

export type TraitAuthor = 'dm' | 'player';

export interface EnchantedSkillHandHudProps {
  controller: SkillHandController;
  /** Who is adding custom traits (shows the DM / Player quick tag). */
  role?: TraitAuthor;
  /** Called with the already tag-prefixed trait string (see `formatCustomTrait`). */
  onAddTrait?: (cardId: string, trait: string, author: TraitAuthor) => void;
  /** Fired immediately when the player presses the cast CTA (the dice roll fires on impact via the 3D fan). */
  onCastSkill?: (card: EnchantedSkillCardData) => void;
}

type CssVars = CSSProperties & { [key: `--${string}`]: string | number };

const pair = (lang: CardLanguage, az: string, en: string): { main: string; sub: string } =>
  lang === 'az' ? { main: az, sub: en } : { main: en, sub: az };

const FILTERS: { id: SkillFilter; az: string; en: string }[] = [
  { id: 'all', az: 'Hamısı', en: 'All' },
  { id: 'active', az: 'Aktiv', en: 'Active' },
  { id: 'passive', az: 'Passiv', en: 'Passive' },
  { id: 'reaction', az: 'Reaksiya', en: 'Reaction' },
];

const KIND_ICON: Record<SkillTriggerType, typeof Zap> = {
  active: Zap,
  passive: Shield,
  reaction: RefreshCcw,
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function EnchantedSkillHandHud({
  controller,
  role = 'player',
  onAddTrait,
  onCastSkill,
}: EnchantedSkillHandHudProps) {
  const c = controller;
  const lang = c.language;
  const ctlRef = useRef(c);
  ctlRef.current = c;
  const castCbRef = useRef(onCastSkill);
  castCbRef.current = onCastSkill;

  const [author, setAuthor] = useState<TraitAuthor>(role);
  const [traitText, setTraitText] = useState('');
  const stripRef = useRef<HTMLDivElement>(null);

  const inspected = c.inspectedId !== null ? (c.visibleCards.find((x) => x.id === c.inspectedId) ?? null) : null;

  const castCard = (card: EnchantedSkillCardData): void => {
    if (ctlRef.current.requestCast(card)) castCbRef.current?.(card);
  };
  const castRef = useRef(castCard);
  castRef.current = castCard;

  /* ---------------- keyboard + wheel ---------------- */
  useEffect(() => {
    let lastWheel = 0;
    const onKey = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      const ctl = ctlRef.current;
      const onButton = e.target instanceof HTMLButtonElement;
      switch (e.key) {
        case 'q':
        case 'Q':
        case 'ArrowLeft':
          e.preventDefault();
          ctl.step(-1);
          break;
        case 'e':
        case 'E':
        case 'ArrowRight':
          e.preventDefault();
          ctl.step(1);
          break;
        case ' ':
        case 'Enter': {
          if (onButton) return; // let focused buttons keep native activation
          e.preventDefault();
          const insp = ctl.inspectedId;
          if (insp !== null) {
            const card = ctl.visibleCards.find((x) => x.id === insp);
            if (card) castRef.current(card);
          } else {
            ctl.activate();
          }
          break;
        }
        case 'h':
        case 'H':
          e.preventDefault();
          ctl.toggleLowered();
          break;
        case 'Escape':
          ctl.closeInspect();
          break;
        default:
          break;
      }
    };
    const onWheel = (e: WheelEvent): void => {
      if (!(e.target instanceof HTMLCanvasElement)) return;
      const now = performance.now();
      if (now - lastWheel < 90 || Math.abs(e.deltaY) < 4) return;
      lastWheel = now;
      ctlRef.current.step(e.deltaY > 0 ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  // keep the active chip scrolled into view
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip || c.activeId === null) return;
    const el = strip.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(c.activeId)}"]`);
    if (el) {
      const left = el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2;
      strip.scrollTo({ left, behavior: 'smooth' });
    }
  }, [c.activeId]);

  const counts: Record<SkillFilter, number> = {
    all: c.cards.length,
    active: c.cards.filter((x) => x.skillKind === 'active').length,
    passive: c.cards.filter((x) => x.skillKind === 'passive').length,
    reaction: c.cards.filter((x) => x.skillKind === 'reaction').length,
  };

  const activeIndex = c.visibleCards.findIndex((x) => x.id === c.activeId);
  const title = pair(lang, 'Bacarıq Kartları', 'Skill Hand');

  const submitTrait = (e: FormEvent): void => {
    e.preventDefault();
    if (!inspected || !onAddTrait) return;
    const text = traitText.trim().slice(0, 24);
    if (!text) return;
    const formatted = formatCustomTrait(text, author);
    if (inspected.traits.includes(formatted)) return;
    onAddTrait(inspected.id, formatted, author);
    setTraitText('');
  };

  return (
    <div className="eshh-root" role="region" aria-label={title.main}>
      <style>{HUD_CSS}</style>

      {inspected && (
        <InspectorDrawer
          card={inspected}
          lang={lang}
          pinned={c.pinned}
          casting={c.casting}
          author={author}
          setAuthor={setAuthor}
          traitText={traitText}
          setTraitText={setTraitText}
          canAddTrait={onAddTrait !== undefined}
          onSubmitTrait={submitTrait}
          onPin={() => c.setPinned(!c.pinned)}
          onClose={c.closeInspect}
          onCast={() => castCard(inspected)}
          castable={c.canCast(inspected)}
        />
      )}

      <section className="eshh-rail">
        <header className="eshh-rail-head">
          <div className="eshh-rail-title">
            <Sparkles size={14} />
            <span>{title.main}</span>
            <small>{title.sub}</small>
          </div>
          <span className="eshh-count" aria-label="card count">
            {activeIndex >= 0 ? activeIndex + 1 : 0}/{c.visibleCards.length}
          </span>
          <button
            type="button"
            className="eshh-icon-btn"
            onClick={c.toggleLowered}
            title={c.lowered ? 'Əli qaldır / Raise hand (H)' : 'Əli endir / Lower hand (H)'}
            aria-label={c.lowered ? 'Raise hand' : 'Lower hand'}
            aria-pressed={c.lowered}
          >
            {c.lowered ? <ArrowUpFromLine size={14} /> : <ArrowDownToLine size={14} />}
          </button>
          <div className="eshh-lang" role="group" aria-label="Language">
            {(['az', 'en'] as const).map((l) => (
              <button
                key={l}
                type="button"
                className={l === lang ? 'is-on' : ''}
                onClick={() => c.setLanguage(l)}
                aria-pressed={l === lang}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </header>

        <div className="eshh-pills" role="tablist" aria-label="Category">
          {FILTERS.map((f) => {
            const p = pair(lang, f.az, f.en);
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={c.filter === f.id}
                className={`eshh-pill${c.filter === f.id ? ' is-on' : ''}`}
                onClick={() => c.setFilter(f.id)}
              >
                <b>{p.main}</b>
                <i>
                  {p.sub} · {counts[f.id]}
                </i>
              </button>
            );
          })}
        </div>

        <div className="eshh-search-row">
          <button type="button" className="eshh-icon-btn" onClick={() => c.step(-1)} aria-label="Previous card (Q)" title="Q / ←">
            <ChevronLeft size={15} />
          </button>
          <label className="eshh-search">
            <Search size={13} />
            <input
              value={c.query}
              onChange={(e) => c.setQuery(e.target.value)}
              placeholder={lang === 'az' ? 'Axtar… / Search…' : 'Search… / Axtar…'}
              aria-label="Search skills"
              spellCheck={false}
            />
            {c.query && (
              <button type="button" className="eshh-clear" onClick={() => c.setQuery('')} aria-label="Clear search">
                <X size={12} />
              </button>
            )}
          </label>
          <button type="button" className="eshh-icon-btn" onClick={() => c.step(1)} aria-label="Next card (E)" title="E / →">
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="eshh-strip" ref={stripRef}>
          {c.visibleCards.length === 0 && (
            <span className="eshh-empty">{lang === 'az' ? 'Kart tapılmadı' : 'No skills found'}</span>
          )}
          {c.visibleCards.map((card) => {
            const rs = RARITY_STYLES[card.rarity];
            const Icon = KIND_ICON[card.skillKind];
            const cd = isOnCooldown(card);
            const style: CssVars = { '--r': rs.glow };
            return (
              <button
                key={card.id}
                type="button"
                data-card-id={card.id}
                style={style}
                className={`eshh-chip${card.id === c.activeId ? ' is-active' : ''}${card.id === c.inspectedId ? ' is-open' : ''}${cd ? ' is-cd' : ''}`}
                onClick={() => (card.id === c.activeId ? c.inspect(card.id) : c.setActive(card.id))}
                onDoubleClick={() => c.inspect(card.id)}
                title={`${card.title.az} / ${card.title.en}`}
              >
                <Icon size={11} />
                <span>{card.title[lang]}</span>
                {cd && <em>{card.currentCooldown}</em>}
              </button>
            );
          })}
        </div>

        <footer className="eshh-hint">
          <kbd>Q</kbd>
          <kbd>E</kbd>
          <span>/</span>
          <kbd>←</kbd>
          <kbd>→</kbd>
          <span>{lang === 'az' ? 'çevir' : 'fan'}</span>
          <kbd>Space</kbd>
          <span>{lang === 'az' ? 'qaldır/at' : 'raise/cast'}</span>
          <kbd>H</kbd>
          <span>{lang === 'az' ? 'əl' : 'hand'}</span>
        </footer>
      </section>
    </div>
  );
}

/* ====================================================================== */
/* Inspector drawer                                                         */
/* ====================================================================== */

interface InspectorDrawerProps {
  card: EnchantedSkillCardData;
  lang: CardLanguage;
  pinned: boolean;
  casting: boolean;
  castable: boolean;
  author: TraitAuthor;
  setAuthor: (a: TraitAuthor) => void;
  traitText: string;
  setTraitText: (t: string) => void;
  canAddTrait: boolean;
  onSubmitTrait: (e: FormEvent) => void;
  onPin: () => void;
  onClose: () => void;
  onCast: () => void;
}

function InspectorDrawer({
  card,
  lang,
  pinned,
  casting,
  castable,
  author,
  setAuthor,
  traitText,
  setTraitText,
  canAddTrait,
  onSubmitTrait,
  onPin,
  onClose,
  onCast,
}: InspectorDrawerProps) {
  const rs = RARITY_STYLES[card.rarity];
  const es = ELEMENT_STYLES[card.element];
  const other: CardLanguage = lang === 'az' ? 'en' : 'az';
  const KindIcon = KIND_ICON[card.skillKind];
  const remaining = card.currentCooldown ?? 0;
  const style: CssVars = { '--r': rs.glow, '--r2': rs.primary, '--e': es.color };

  const cta = pair(lang, 'Kartı İstifadə Et', 'Cast Skill');
  let reason = '';
  if (card.skillKind === 'passive') {
    reason = lang === 'az' ? 'Passiv bacarıq həmişə aktivdir' : 'Passive skills are always active';
  } else if (remaining > 0) {
    reason = lang === 'az' ? `Soyuma: ${remaining} növbə qalıb` : `Cooling down: ${remaining} turn(s) left`;
  } else if (casting) {
    reason = lang === 'az' ? 'Kart atılır…' : 'Casting…';
  }

  const pinLabel = pair(lang, 'Bağla', 'Pin');
  const addLabel = pair(lang, '+ Xüsusiyyət', 'Add Trait');

  return (
    <aside className="eshh-drawer" style={style} aria-label="Skill inspector">
      <div className="eshh-drawer-head">
        <div className="eshh-gem" aria-hidden>
          <Gem size={16} />
        </div>
        <div className="eshh-drawer-titles">
          <h3>{card.title[lang]}</h3>
          <p>
            {card.title[other]} · {card.levelLabel[lang]}
          </p>
        </div>
        <button
          type="button"
          className={`eshh-icon-btn eshh-pin${pinned ? ' is-on' : ''}`}
          onClick={onPin}
          aria-pressed={pinned}
          title={`${pinLabel.main} / ${pinLabel.sub}`}
        >
          {pinned ? <Pin size={14} /> : <PinOff size={14} />}
        </button>
        <button type="button" className="eshh-icon-btn" onClick={onClose} aria-label="Close (Esc)" title="Esc">
          <X size={14} />
        </button>
      </div>

      <div className="eshh-tags">
        <span className="eshh-tag eshh-tag-rarity">{rs.label[lang]}</span>
        <span className="eshh-tag">
          <KindIcon size={11} /> {KIND_LABELS[card.skillKind][lang]}
        </span>
        <span className="eshh-tag eshh-tag-el">{es.label[lang]}</span>
        {card.bound && <span className="eshh-tag">{lang === 'az' ? 'Bağlı' : 'Bound'}</span>}
      </div>

      <div className="eshh-scroll">
        <p className="eshh-desc">{card.description[lang]}</p>
        <p className="eshh-desc eshh-desc-alt" lang={other}>
          {card.description[other]}
        </p>

        <div className="eshh-stats">
          <div className="eshh-stat">
            <Dices size={14} />
            <div>
              <small>{lang === 'az' ? 'Zər' : 'Roll'}</small>
              <b className="eshh-mono">{card.diceFormula ?? '—'}</b>
            </div>
          </div>
          <div className="eshh-stat">
            <Wand2 size={14} />
            <div>
              <small>{lang === 'az' ? 'Dəyər' : 'Cost'}</small>
              <b>{card.costLabel ?? '—'}</b>
            </div>
          </div>
          <div className={`eshh-stat${remaining > 0 ? ' is-cd' : ''}`}>
            <Hourglass size={14} />
            <div>
              <small>{lang === 'az' ? 'Soyuma' : 'Cooldown'}</small>
              <b>
                {card.cooldownTurns ? (remaining > 0 ? `${remaining}/${card.cooldownTurns}` : `${card.cooldownTurns}`) : '—'}
                {card.cooldownTurns ? <em> {lang === 'az' ? 'növbə' : 'turns'}</em> : null}
              </b>
            </div>
          </div>
        </div>

        <div className="eshh-traits-title">
          <span>{lang === 'az' ? 'Xüsusiyyətlər' : 'Traits'}</span>
          <small>{card.traits.length}</small>
        </div>
        <div className="eshh-traits">
          {card.traits.length === 0 && <span className="eshh-empty">—</span>}
          {card.traits.map((raw) => {
            const t = parseTrait(raw);
            return (
              <span key={raw} className={`eshh-trait is-${t.source}`}>
                {t.source !== 'base' && <u>{t.source === 'dm' ? 'DM' : lang === 'az' ? 'OYN' : 'PL'}</u>}
                {t.label}
              </span>
            );
          })}
        </div>

        {canAddTrait && (
          <form className="eshh-add" onSubmit={onSubmitTrait}>
            <div className="eshh-seg" role="group" aria-label="Trait author">
              <button type="button" className={author === 'dm' ? 'is-on' : ''} onClick={() => setAuthor('dm')}>
                DM
              </button>
              <button type="button" className={author === 'player' ? 'is-on' : ''} onClick={() => setAuthor('player')}>
                {lang === 'az' ? 'Oyunçu' : 'Player'}
              </button>
            </div>
            <input
              value={traitText}
              maxLength={24}
              onChange={(e) => setTraitText(e.target.value)}
              placeholder={lang === 'az' ? 'Yeni xüsusiyyət…' : 'New trait…'}
              aria-label="New trait"
            />
            <button type="submit" className="eshh-add-btn" disabled={!traitText.trim()}>
              <Plus size={12} />
              <span>
                {addLabel.main.replace('+ ', '')}
                <small> / {addLabel.sub.replace('+ ', '')}</small>
              </span>
            </button>
          </form>
        )}
      </div>

      <button type="button" className="eshh-cta" onClick={onCast} disabled={!castable} aria-disabled={!castable}>
        <Sparkles size={16} />
        <span>
          <b>{cta.main}</b>
          <small>{reason || cta.sub}</small>
        </span>
        <kbd>Space</kbd>
      </button>
    </aside>
  );
}

/* ====================================================================== */
/* Scoped styles (no Tailwind)                                              */
/* ====================================================================== */

const HUD_CSS = /* css */ `
.eshh-root {
  --gold: #e2ba62;
  --ink: #efe6d2;
  --ink-dim: rgba(239,230,210,0.62);
  --glass: rgba(14,10,22,0.78);
  --line: rgba(226,186,98,0.26);
  position: fixed;
  left: 14px;
  bottom: 74px;
  z-index: 28;
  width: min(334px, calc(100vw - 28px));
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
  font-family: 'Palatino Linotype', 'Book Antiqua', Georgia, serif;
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
}
.eshh-root *, .eshh-root *::before, .eshh-root *::after { box-sizing: border-box; }
.eshh-root button, .eshh-root input { font-family: inherit; }
.eshh-rail, .eshh-drawer {
  pointer-events: auto;
  background: linear-gradient(180deg, rgba(26,19,38,0.82), var(--glass));
  border: 1px solid var(--line);
  border-radius: 14px;
  backdrop-filter: blur(14px) saturate(1.2);
  -webkit-backdrop-filter: blur(14px) saturate(1.2);
  box-shadow: 0 10px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,236,190,0.08);
}
.eshh-rail { padding: 8px 10px 7px; display: flex; flex-direction: column; gap: 7px; }
.eshh-rail-head { display: flex; align-items: center; gap: 6px; }
.eshh-rail-title { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 6px; color: var(--gold); }
.eshh-rail-title svg { align-self: center; flex: none; }
.eshh-rail-title span { font-size: 13px; font-weight: 700; letter-spacing: 0.04em; white-space: nowrap; }
.eshh-rail-title small { font-size: 10px; color: var(--ink-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.eshh-count { font-size: 11px; font-variant-numeric: tabular-nums; color: var(--ink-dim); padding: 0 4px; }
.eshh-icon-btn {
  flex: none; width: 26px; height: 26px; display: grid; place-items: center; cursor: pointer;
  color: var(--ink); background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
  border-radius: 8px; transition: background .15s, border-color .15s, color .15s, transform .1s;
}
.eshh-icon-btn:hover { background: rgba(226,186,98,0.16); border-color: var(--line); color: #fff; }
.eshh-icon-btn:active { transform: scale(0.94); }
.eshh-icon-btn:focus-visible, .eshh-pill:focus-visible, .eshh-chip:focus-visible, .eshh-cta:focus-visible,
.eshh-lang button:focus-visible, .eshh-seg button:focus-visible, .eshh-add-btn:focus-visible {
  outline: 2px solid var(--gold); outline-offset: 1px;
}
.eshh-lang { display: flex; border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; overflow: hidden; }
.eshh-lang button { border: 0; background: transparent; color: var(--ink-dim); font-size: 10px; font-weight: 700; letter-spacing: .08em; padding: 0 7px; height: 26px; cursor: pointer; }
.eshh-lang button.is-on { background: rgba(226,186,98,0.22); color: var(--gold); }

.eshh-pills { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
.eshh-pill {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
  padding: 4px 2px; min-width: 0; cursor: pointer; color: var(--ink);
  background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 9px;
  transition: background .15s, border-color .15s, transform .1s;
}
.eshh-pill b { font-size: 11px; font-weight: 700; line-height: 1.1; }
.eshh-pill i { font-size: 8.5px; font-style: normal; color: var(--ink-dim); line-height: 1.1; white-space: nowrap; }
.eshh-pill:hover { background: rgba(226,186,98,0.1); }
.eshh-pill.is-on { background: linear-gradient(180deg, rgba(226,186,98,0.28), rgba(226,186,98,0.1)); border-color: rgba(226,186,98,0.65); color: #fff2cf; }
.eshh-pill:active { transform: scale(0.97); }

.eshh-search-row { display: flex; align-items: center; gap: 5px; }
.eshh-search {
  flex: 1; min-width: 0; height: 26px; display: flex; align-items: center; gap: 6px; padding: 0 8px; color: var(--ink-dim);
  background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px;
}
.eshh-search:focus-within { border-color: rgba(226,186,98,0.6); }
.eshh-search input { flex: 1; min-width: 0; background: transparent; border: 0; outline: 0; color: var(--ink); font-size: 12px; }
.eshh-search input::placeholder { color: rgba(239,230,210,0.4); }
.eshh-clear { display: grid; place-items: center; border: 0; background: transparent; color: var(--ink-dim); cursor: pointer; padding: 0; }

.eshh-strip {
  display: flex; gap: 5px; overflow-x: auto; overflow-y: hidden; padding: 1px 1px 4px; scrollbar-width: thin;
  scrollbar-color: rgba(226,186,98,0.4) transparent; scroll-snap-type: x proximity;
}
.eshh-strip::-webkit-scrollbar { height: 4px; }
.eshh-strip::-webkit-scrollbar-thumb { background: rgba(226,186,98,0.4); border-radius: 4px; }
.eshh-chip {
  flex: none; display: inline-flex; align-items: center; gap: 5px; max-width: 150px; height: 24px; padding: 0 9px 0 7px;
  cursor: pointer; color: var(--ink); font-size: 11px; scroll-snap-align: center;
  background: rgba(255,255,255,0.04); border: 1px solid color-mix(in srgb, var(--r) 45%, transparent);
  border-left: 3px solid var(--r); border-radius: 7px; transition: background .15s, transform .1s, box-shadow .15s;
}
.eshh-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.eshh-chip svg { flex: none; color: var(--r); }
.eshh-chip em { font-style: normal; font-size: 9px; color: #bfeaff; background: rgba(70,150,210,0.35); border-radius: 6px; padding: 0 4px; }
.eshh-chip:hover { background: color-mix(in srgb, var(--r) 18%, transparent); }
.eshh-chip.is-active { background: color-mix(in srgb, var(--r) 26%, rgba(0,0,0,0.2)); box-shadow: 0 0 10px color-mix(in srgb, var(--r) 45%, transparent); color: #fff; }
.eshh-chip.is-open { outline: 1px solid var(--r); }
.eshh-chip.is-cd { opacity: 0.72; }
.eshh-empty { font-size: 11px; color: var(--ink-dim); padding: 4px 2px; }
.eshh-hint { display: flex; align-items: center; flex-wrap: wrap; gap: 3px 4px; font-size: 9.5px; color: var(--ink-dim); }
.eshh-hint span { margin-right: 4px; }
.eshh-root kbd {
  font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 9px; line-height: 1; padding: 2px 4px; color: var(--ink);
  background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); border-bottom-width: 2px; border-radius: 4px;
}

.eshh-drawer {
  display: flex; flex-direction: column; gap: 8px; padding: 10px 11px 11px; max-height: max(180px, min(64vh, 540px, calc(100vh - 250px)));
  border-color: color-mix(in srgb, var(--r) 55%, transparent);
  box-shadow: 0 12px 36px rgba(0,0,0,0.55), 0 0 22px color-mix(in srgb, var(--r) 22%, transparent), inset 0 1px 0 rgba(255,236,190,0.08);
  animation: eshh-rise .28s cubic-bezier(.2,.9,.3,1.1);
}
@keyframes eshh-rise { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }
.eshh-drawer-head { display: flex; align-items: center; gap: 8px; }
.eshh-gem {
  flex: none; width: 30px; height: 30px; display: grid; place-items: center; color: #fff; border-radius: 9px;
  background: radial-gradient(circle at 30% 25%, var(--r), var(--r2) 70%); box-shadow: 0 0 12px color-mix(in srgb, var(--r) 60%, transparent);
}
.eshh-drawer-titles { flex: 1; min-width: 0; }
.eshh-drawer-titles h3 { margin: 0; font-size: 15px; line-height: 1.15; color: #fff3d0; letter-spacing: .02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.eshh-drawer-titles p { margin: 1px 0 0; font-size: 10.5px; color: var(--ink-dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.eshh-pin.is-on { background: rgba(226,186,98,0.25); border-color: var(--gold); color: var(--gold); }
.eshh-tags { display: flex; flex-wrap: wrap; gap: 5px; }
.eshh-tag {
  display: inline-flex; align-items: center; gap: 4px; font-size: 9.5px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase;
  padding: 2px 7px; border-radius: 999px; color: var(--ink); background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12);
}
.eshh-tag-rarity { color: var(--r); border-color: color-mix(in srgb, var(--r) 60%, transparent); background: color-mix(in srgb, var(--r) 14%, transparent); }
.eshh-tag-el { color: var(--e); border-color: color-mix(in srgb, var(--e) 55%, transparent); background: color-mix(in srgb, var(--e) 12%, transparent); }
.eshh-scroll { overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding-right: 3px; min-height: 0; scrollbar-width: thin; scrollbar-color: rgba(226,186,98,0.4) transparent; }
.eshh-desc { margin: 0; font-size: 12.5px; line-height: 1.45; color: var(--ink); font-style: italic; }
.eshh-desc-alt { font-size: 11px; color: var(--ink-dim); border-top: 1px dashed rgba(255,255,255,0.12); padding-top: 6px; }
.eshh-stats { display: grid; grid-template-columns: 1.15fr 1fr 1fr; gap: 6px; }
.eshh-stat { display: flex; align-items: center; gap: 6px; padding: 6px 7px; min-width: 0; color: var(--gold); background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.08); border-radius: 9px; }
.eshh-stat svg { flex: none; }
.eshh-stat > div { min-width: 0; display: flex; flex-direction: column; }
.eshh-stat small { font-size: 8.5px; letter-spacing: .1em; text-transform: uppercase; color: var(--ink-dim); }
.eshh-stat b { font-size: 12px; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.eshh-stat b em { font-style: normal; font-weight: 400; font-size: 10px; color: var(--ink-dim); }
.eshh-stat.is-cd { color: #8fd8ff; border-color: rgba(120,200,255,0.35); }
.eshh-mono { font-family: ui-monospace, Menlo, Consolas, monospace; letter-spacing: -.01em; }
.eshh-traits-title { display: flex; align-items: center; justify-content: space-between; font-size: 9.5px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--gold); }
.eshh-traits-title small { color: var(--ink-dim); font-size: 10px; }
.eshh-traits { display: flex; flex-wrap: wrap; gap: 5px; }
.eshh-trait { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; padding: 3px 9px; border-radius: 999px; background: rgba(255,255,255,0.06); border: 1px solid color-mix(in srgb, var(--r) 55%, transparent); }
.eshh-trait u { text-decoration: none; font-size: 8px; font-weight: 800; letter-spacing: .08em; padding: 1px 4px; border-radius: 4px; background: rgba(255,255,255,0.14); }
.eshh-trait.is-dm { border-color: #b57cff; background: rgba(120,60,200,0.2); }
.eshh-trait.is-dm u { background: #7a3fd0; color: #fff; }
.eshh-trait.is-player { border-color: #6fd6a2; background: rgba(60,160,110,0.16); }
.eshh-trait.is-player u { background: #2f9e6c; color: #fff; }
.eshh-add { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.eshh-seg { display: flex; border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; overflow: hidden; flex: none; }
.eshh-seg button { border: 0; background: transparent; color: var(--ink-dim); font-size: 10px; font-weight: 700; height: 26px; padding: 0 8px; cursor: pointer; }
.eshh-seg button.is-on { background: rgba(226,186,98,0.24); color: var(--gold); }
.eshh-add input { flex: 1; min-width: 90px; height: 26px; padding: 0 8px; font-size: 12px; color: var(--ink); background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; outline: 0; }
.eshh-add input:focus { border-color: rgba(226,186,98,0.6); }
.eshh-add-btn { display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 9px; font-size: 10.5px; font-weight: 700; cursor: pointer; color: #1b1206; background: linear-gradient(180deg, #f3d488, #d3a548); border: 0; border-radius: 8px; }
.eshh-add-btn small { font-weight: 500; opacity: .7; }
.eshh-add-btn:disabled { opacity: .4; cursor: not-allowed; }

.eshh-cta {
  display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 12px; cursor: pointer; text-align: left; color: #1a0f04;
  background: linear-gradient(180deg, #ffe39a 0%, #e5b24a 55%, #c58d2c 100%);
  border: 1px solid #fff0bd; border-radius: 12px; box-shadow: 0 4px 16px rgba(226,160,40,0.35), inset 0 1px 0 rgba(255,255,255,0.6);
  transition: transform .1s, filter .15s, box-shadow .15s;
}
.eshh-cta span { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.eshh-cta b { font-size: 14px; line-height: 1.1; }
.eshh-cta small { font-size: 10.5px; opacity: .72; line-height: 1.2; }
.eshh-cta kbd { color: #3a2506; background: rgba(255,255,255,0.4); border-color: rgba(0,0,0,0.2); }
.eshh-cta:hover:not(:disabled) { filter: brightness(1.07); box-shadow: 0 6px 22px rgba(240,180,60,0.5), inset 0 1px 0 rgba(255,255,255,0.6); }
.eshh-cta:active:not(:disabled) { transform: translateY(1px) scale(0.99); }
.eshh-cta:disabled { cursor: not-allowed; color: var(--ink-dim); background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.12); box-shadow: none; }
.eshh-cta:disabled kbd { opacity: .4; }

@media (max-width: 640px) {
  .eshh-root { bottom: auto; top: 8px; left: 8px; width: calc(100vw - 16px); flex-direction: column-reverse; }
  .eshh-hint { display: none; }
  .eshh-drawer { max-height: 52vh; }
}
@media (prefers-reduced-motion: reduce) {
  .eshh-drawer { animation: none; }
  .eshh-root * { transition: none !important; }
}
`;

export default EnchantedSkillHandHud;
