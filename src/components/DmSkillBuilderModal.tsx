import { useMemo, useState, type ReactElement } from 'react';
import { Sparkles, Trash2, Wand2, X } from 'lucide-react';
import {
  validateCustomSkillDraft,
  type CustomSkillDraft,
  type SkillCard,
  type StatusKind,
} from '../engine/arenaCombatEngine';
import type { Language } from '../store/useLandingStore';

interface DmSkillBuilderModalProps {
  lang: Language;
  heroId: string;
  heroAtk: number;
  existingSkills: SkillCard[];
  onSave: (card: SkillCard) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

const EMOJI_CHOICES = ['✨', '🔥', '⚡', '🛡️', '🌿', '☠️', '💫', '❄️', '⚔️', '🌟'];

interface SkillTemplate {
  id: string;
  labelEn: string;
  labelAz: string;
  draft: Omit<CustomSkillDraft, 'heroId'>;
}

const TEMPLATES: SkillTemplate[] = [
  {
    id: 'radiant-heal',
    labelEn: 'Radiant Heal',
    labelAz: 'Nur Sağalması',
    draft: {
      kind: 'ACTIVE_ABILITY',
      emoji: '✨',
      nameEn: 'Radiant Heal',
      nameAz: 'Nur Sağalması',
      cooldown: 3,
      range: 0,
      power: 0,
      healAmount: 14,
      effectStatus: 'SHIELD',
      effectTurns: 2,
      effectValue: 6,
      shieldValue: 6,
      counterMult: 0,
    },
  },
  {
    id: 'flame-lance',
    labelEn: 'Flame Lance',
    labelAz: 'Alov Nizəsi',
    draft: {
      kind: 'ACTIVE_ABILITY',
      emoji: '🔥',
      nameEn: 'Flame Lance',
      nameAz: 'Alov Nizəsi',
      cooldown: 3,
      range: 4,
      power: 1.45,
      healAmount: 0,
      effectStatus: 'BURN',
      effectTurns: 2,
      effectValue: 3,
      shieldValue: 0,
      counterMult: 0,
    },
  },
  {
    id: 'aegis-counter',
    labelEn: 'Aegis Counter',
    labelAz: 'Egida Cavabı',
    draft: {
      kind: 'REACTION_SKILL',
      emoji: '🛡️',
      nameEn: 'Aegis Counter',
      nameAz: 'Egida Cavabı',
      cooldown: 4,
      range: 0,
      power: 0,
      healAmount: 0,
      effectStatus: 'SHIELD',
      effectTurns: 2,
      effectValue: 10,
      shieldValue: 10,
      counterMult: 0.9,
    },
  },
];

function emptyDraft(heroId: string): CustomSkillDraft {
  return {
    heroId,
    kind: 'ACTIVE_ABILITY',
    emoji: '✨',
    nameEn: '',
    nameAz: '',
    cooldown: 3,
    range: 2,
    power: 1.25,
    healAmount: 0,
    effectStatus: 'NONE',
    effectTurns: 2,
    effectValue: 3,
    shieldValue: 0,
    counterMult: 0.75,
  };
}

export function DmSkillBuilderModal({
  lang,
  heroId,
  heroAtk,
  existingSkills,
  onSave,
  onDelete,
  onClose,
}: DmSkillBuilderModalProps): ReactElement {
  const tr = (az: string, en: string) => (lang === 'az' ? az : en);
  const [draft, setDraft] = useState<CustomSkillDraft>(() => emptyDraft(heroId));
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const previewDmg = useMemo(() => {
    if (draft.kind === 'REACTION_SKILL') {
      return Math.max(1, Math.round(heroAtk * (draft.counterMult || 0.75)));
    }
    return Math.round(heroAtk * (draft.power || 0));
  }, [draft.kind, draft.power, draft.counterMult, heroAtk]);

  const applyTemplate = (tpl: SkillTemplate) => {
    setError(null);
    setSavedNotice(null);
    setDraft({
      ...tpl.draft,
      heroId,
    });
  };

  const loadForEdit = (card: SkillCard) => {
    setError(null);
    setSavedNotice(null);
    setDraft({
      id: card.id,
      heroId: card.heroId,
      kind: card.kind === 'REACTION_SKILL' ? 'REACTION_SKILL' : 'ACTIVE_ABILITY',
      emoji: card.emoji,
      nameEn: card.nameEn,
      nameAz: card.nameAz,
      cooldown: card.cooldown,
      range: card.range,
      power: card.power,
      healAmount: card.healAmount ?? 0,
      effectStatus: card.effect ? card.effect.status : 'NONE',
      effectTurns: card.effect?.turns ?? 2,
      effectValue: card.effect?.value ?? 3,
      shieldValue: card.shieldValue,
      counterMult: card.counterMult || 0.75,
    });
  };

  const handleSubmit = () => {
    const res = validateCustomSkillDraft(draft);
    if (!res.ok) {
      setError(lang === 'az' ? res.errorAz : res.errorEn);
      return;
    }
    setError(null);
    onSave(res.card);
    setSavedNotice(
      tr(`«${res.card.nameAz}» döyüş kartlarına əlavə olundu!`, `«${res.card.nameEn}» added to the battle dock!`),
    );
    setDraft(emptyDraft(heroId));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tr('DM Bacarıq Emalatxanası', 'DM Custom Skill Builder')}
      data-testid="dm-skill-builder-modal"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        display: 'grid',
        placeItems: 'center',
        padding: 16,
        background: 'rgba(8, 6, 12, 0.82)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 680,
          maxWidth: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: 16,
          background: '#15111c',
          border: '1px solid rgba(224, 180, 87, 0.42)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.72)',
          color: '#f2e8d4',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Wand2 size={18} color="#f5cb6e" />
            <h2 style={{ margin: 0, fontSize: 18, fontFamily: 'Cinzel, Georgia, serif', color: '#f5d68a' }}>
              {tr('DM Xüsusi Bacarıq Emalatxanası', 'DM Custom Skill Builder')}
            </h2>
          </div>
          <button
            type="button"
            data-testid="dm-skill-close-btn"
            aria-label={tr('Bağla', 'Close')}
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.16)',
              background: '#221c2c',
              color: '#f2e8d4',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Quick Templates */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#b5a589' }}>
            {tr('Hazır şablonlar:', 'Quick Templates:')}
          </span>
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              data-testid={`dm-skill-template-${tpl.id}`}
              onClick={() => applyTemplate(tpl)}
              style={{
                padding: '6px 11px',
                borderRadius: 9,
                border: '1px solid rgba(224, 180, 87, 0.38)',
                background: '#21192b',
                color: '#f5d68a',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {tpl.draft.emoji} {lang === 'az' ? tpl.labelAz : tpl.labelEn}
            </button>
          ))}
        </div>

        {/* Form Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <span style={{ color: '#c8b89b', fontWeight: 600 }}>{tr('Bacarıq adı', 'Skill Name')}</span>
            <input
              type="text"
              data-testid="dm-skill-name-input"
              maxLength={36}
              placeholder={tr('Məs. İldırım Zərbəsi', 'e.g. Stormbreaker')}
              value={draft.nameEn}
              onChange={(e) => setDraft((d) => ({ ...d, nameEn: e.target.value }))}
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid rgba(224, 180, 87, 0.3)',
                background: '#0d0a12',
                color: '#fff4df',
                fontSize: 13,
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <span style={{ color: '#c8b89b', fontWeight: 600 }}>{tr('Növ', 'Skill Kind')}</span>
            <select
              value={draft.kind}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  kind: e.target.value as 'ACTIVE_ABILITY' | 'REACTION_SKILL',
                  range: e.target.value === 'REACTION_SKILL' ? 0 : Math.max(0, d.range),
                  shieldValue: e.target.value === 'REACTION_SKILL' ? Math.max(6, d.shieldValue) : d.shieldValue,
                }))
              }
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid rgba(224, 180, 87, 0.3)',
                background: '#0d0a12',
                color: '#fff4df',
                fontSize: 13,
              }}
            >
              <option value="ACTIVE_ABILITY">{tr('Aktiv Bacarıq', 'Active Ability')}</option>
              <option value="REACTION_SKILL">{tr('Reaksiya / Qalxan', 'Reaction Skill')}</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <span style={{ color: '#c8b89b', fontWeight: 600 }}>{tr('Hədəf Qəhrəman', 'Assigned Hero')}</span>
            <select
              value={draft.heroId}
              onChange={(e) => setDraft((d) => ({ ...d, heroId: e.target.value }))}
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid rgba(224, 180, 87, 0.3)',
                background: '#0d0a12',
                color: '#fff4df',
                fontSize: 13,
              }}
            >
              <option value={heroId}>{tr('Cari Qəhrəman', 'Current Hero')}</option>
              <option value="all">{tr('Bütün Qəhrəmanlar', 'All Heroes')}</option>
            </select>
          </label>
        </div>

        {/* Emoji Row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12, color: '#c8b89b', fontWeight: 600, marginRight: 4 }}>{tr('İkon:', 'Icon:')}</span>
          {EMOJI_CHOICES.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setDraft((d) => ({ ...d, emoji: em }))}
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                border: draft.emoji === em ? '1px solid #f5cb6e' : '1px solid rgba(255,255,255,0.12)',
                background: draft.emoji === em ? 'rgba(224, 180, 87, 0.22)' : '#1c1724',
                fontSize: 16,
                cursor: 'pointer',
              }}
            >
              {em}
            </button>
          ))}
        </div>

        {/* Numeric Tuning */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 10 }}>
          {draft.kind === 'ACTIVE_ABILITY' && (
            <>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span style={{ color: '#c8b89b' }}>{tr('Güc (×ATK)', 'Power (×ATK)')}</span>
                <input
                  type="number"
                  min={0}
                  max={3}
                  step={0.1}
                  value={draft.power}
                  onChange={(e) => setDraft((d) => ({ ...d, power: Number(e.target.value) }))}
                  style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid rgba(224,180,87,0.28)', background: '#0d0a12', color: '#fff' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span style={{ color: '#c8b89b' }}>{tr('Sağaltma (+HP)', 'Heal (+HP)')}</span>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={draft.healAmount}
                  onChange={(e) => setDraft((d) => ({ ...d, healAmount: Number(e.target.value) }))}
                  style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid rgba(224,180,87,0.28)', background: '#0d0a12', color: '#fff' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span style={{ color: '#c8b89b' }}>{tr('Mənzil (0=özün)', 'Range (0=self)')}</span>
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={draft.range}
                  onChange={(e) => setDraft((d) => ({ ...d, range: Number(e.target.value) }))}
                  style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid rgba(224,180,87,0.28)', background: '#0d0a12', color: '#fff' }}
                />
              </label>
            </>
          )}

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <span style={{ color: '#c8b89b' }}>{tr('Qalxan', 'Shield')}</span>
            <input
              type="number"
              min={0}
              max={30}
              value={draft.shieldValue}
              onChange={(e) => setDraft((d) => ({ ...d, shieldValue: Number(e.target.value) }))}
              style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid rgba(224,180,87,0.28)', background: '#0d0a12', color: '#fff' }}
            />
          </label>

          {draft.kind === 'REACTION_SKILL' && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              <span style={{ color: '#c8b89b' }}>{tr('Əks-zərbə (×ATK)', 'Counter (×ATK)')}</span>
              <input
                type="number"
                min={0.25}
                max={2}
                step={0.05}
                value={draft.counterMult}
                onChange={(e) => setDraft((d) => ({ ...d, counterMult: Number(e.target.value) }))}
                style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid rgba(224,180,87,0.28)', background: '#0d0a12', color: '#fff' }}
              />
            </label>
          )}

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <span style={{ color: '#c8b89b' }}>{tr('Cooldown (növbə)', 'Cooldown (turns)')}</span>
            <input
              type="number"
              min={1}
              max={8}
              value={draft.cooldown}
              onChange={(e) => setDraft((d) => ({ ...d, cooldown: Number(e.target.value) }))}
              style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid rgba(224,180,87,0.28)', background: '#0d0a12', color: '#fff' }}
            />
          </label>

          {draft.kind === 'ACTIVE_ABILITY' && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              <span style={{ color: '#c8b89b' }}>{tr('Status Effekti', 'Status Effect')}</span>
              <select
                value={draft.effectStatus}
                onChange={(e) => setDraft((d) => ({ ...d, effectStatus: e.target.value as StatusKind | 'NONE' }))}
                style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid rgba(224,180,87,0.28)', background: '#0d0a12', color: '#fff' }}
              >
                <option value="NONE">{tr('Yoxdur', 'None')}</option>
                <option value="BURN">{tr('Yanma (BURN)', 'Burn')}</option>
                <option value="POISON">{tr('Zəhər (POISON)', 'Poison')}</option>
                <option value="STUN">{tr('Sərsəm (STUN)', 'Stun')}</option>
                <option value="SHIELD">{tr('Qalxan (SHIELD)', 'Shield')}</option>
              </select>
            </label>
          )}
        </div>

        {/* Live Preview */}
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 10,
            background: '#1e1828',
            border: '1px solid rgba(224, 180, 87, 0.25)',
            fontSize: 12.5,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <span>
            <strong style={{ color: '#f5d68a' }}>
              {draft.emoji} {draft.nameEn.trim() || tr('Adsız Bacarıq', 'Untitled Skill')}
            </strong>{' '}
            ·{' '}
            {draft.kind === 'REACTION_SKILL'
              ? tr(`+${draft.shieldValue} Qalxan, ~${previewDmg} əks-zərbə`, `+${draft.shieldValue} Shield, ~${previewDmg} counter dmg`)
              : [
                  draft.power > 0 ? tr(`~${previewDmg} zərər`, `~${previewDmg} dmg`) : null,
                  draft.healAmount > 0 ? `+${draft.healAmount} HP` : null,
                  draft.shieldValue > 0 ? `+${draft.shieldValue} Shield` : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || tr('Effekt seçin', 'Select an effect')}
          </span>
          <span style={{ color: '#a89a82' }}>CD {draft.cooldown}</span>
        </div>

        {error && (
          <div role="alert" style={{ padding: '8px 11px', borderRadius: 8, background: 'rgba(180, 35, 45, 0.28)', border: '1px solid rgba(255, 95, 105, 0.5)', color: '#ffc2c7', fontSize: 12.5 }}>
            {error}
          </div>
        )}
        {savedNotice && (
          <div style={{ padding: '8px 11px', borderRadius: 8, background: 'rgba(26, 115, 70, 0.28)', border: '1px solid rgba(74, 222, 128, 0.45)', color: '#bbf7d0', fontSize: 12.5 }}>
            {savedNotice}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.18)',
              background: '#211c2b',
              color: '#e5dac4',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {tr('Bağla', 'Close')}
          </button>
          <button
            type="button"
            data-testid="dm-skill-save-btn"
            onClick={handleSubmit}
            style={{
              padding: '9px 16px',
              borderRadius: 10,
              border: '1px solid rgba(245, 203, 110, 0.7)',
              background: 'linear-gradient(180deg, #c99635, #9a6c1d)',
              color: '#140f08',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Sparkles size={15} />
            {draft.id ? tr('Bacarığı Yenilə', 'Update Skill') : tr('Döyüşə Əlavə Et', 'Save to Battle')}
          </button>
        </div>

        {/* Saved Custom Skills List */}
        {existingSkills.length > 0 && (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#b5a589' }}>
              {tr(`Saxlanılmış Xüsusi Bacarıqlar (${existingSkills.length})`, `Forged Custom Skills (${existingSkills.length})`)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {existingSkills.map((sk) => (
                <div
                  key={sk.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 9,
                    background: '#1c1726',
                    border: '1px solid rgba(224, 180, 87, 0.2)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>
                      {sk.emoji} {lang === 'az' ? sk.nameAz : sk.nameEn}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#b0a28a' }}>{lang === 'az' ? sk.descAz : sk.descEn}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => loadForEdit(sk)}
                      style={{
                        padding: '5px 9px',
                        borderRadius: 7,
                        border: '1px solid rgba(224,180,87,0.35)',
                        background: '#272034',
                        color: '#f5d68a',
                        fontSize: 11.5,
                        cursor: 'pointer',
                      }}
                    >
                      {tr('Redaktə', 'Edit')}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${sk.nameEn}`}
                      onClick={() => onDelete(sk.id)}
                      style={{
                        padding: '5px 8px',
                        borderRadius: 7,
                        border: '1px solid rgba(239, 68, 68, 0.45)',
                        background: 'rgba(180, 35, 45, 0.22)',
                        color: '#fca5a5',
                        cursor: 'pointer',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
