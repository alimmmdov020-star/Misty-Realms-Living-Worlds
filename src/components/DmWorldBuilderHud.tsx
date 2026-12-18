import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import {
  Castle,
  ChevronLeft,
  Copy,
  Dices,
  Download,
  Eye,
  EyeOff,
  Globe,
  Hammer,
  MousePointer2,
  PanelLeftClose,
  Redo2,
  Save,
  Skull,
  Swords,
  Trash2,
  Undo2,
  Upload,
  Users,
} from 'lucide-react';
import { useLandingStore, type AppWorkspaceView } from '../store/useLandingStore';
import { generateRandomWorldSeed } from '../store/useTableSettingsStore';
import { useDmBuilderStore } from '../world-forge/dmBuilderStore';
import {
  DM_ARCHETYPES,
  DM_CATALOG,
  HISTORY_LIMIT,
  serializeBlueprint,
  type BossLairBoss,
  type DmArchetypeId,
  type DmItemKind,
  type RotationStepDeg,
  type SnapStep,
  type VillagePresetId,
} from '../world-forge/dmWorldBuilderEngine';

/* ───────────────────────────── Props ───────────────────────────── */

export interface DmWorldBuilderHudProps {
  /** Stamp a village at the camera focus (the view owns the height function & camera). */
  onStampVillage: (preset: VillagePresetId) => void;
  onStampBossLair: (boss: BossLairBoss) => void;
  /** Regenerate terrain and auto-stamp a starter settlement when seed or biome changes. */
  onGenerateSeedWorld?: (seed: string, archetype: DmArchetypeId) => void;
  /** View id passed to `useLandingStore.setActiveView` by the back button. */
  exitView?: AppWorkspaceView;
}

type TabId = 'world' | 'structures' | 'npc' | 'save';

/* ───────────────────────────── i18n ───────────────────────────── */

interface Dict {
  title: string;
  tabs: Record<TabId, string>;
  seed: string;
  apply: string;
  randomize: string;
  archetype: string;
  archetypes: Record<(typeof DM_ARCHETYPES)[number], string>;
  seedWarn: string;
  stampVillage: string;
  stampLair: string;
  presets: Record<VillagePresetId, string>;
  orcLair: string;
  spiderLair: string;
  preview: string;
  previewOn: string;
  structures: string;
  props: string;
  npcs: string;
  bosses: string;
  encounter: string;
  level: string;
  titleTag: string;
  select: string;
  snap: string;
  rot: string;
  exportJson: string;
  copyJson: string;
  importFile: string;
  importPaste: string;
  importBtn: string;
  pastePlaceholder: string;
  undo: string;
  redo: string;
  clear: string;
  clearConfirm: string;
  history: string;
  stats: (p: number, pads: number, s: number) => string;
  selected: string;
  rotateL: string;
  rotateR: string;
  scale: string;
  remove: string;
  hint: string;
  status: Record<'valid' | 'overlap' | 'water', string>;
  copied: string;
  imported: string;
  invalid: string;
  back: string;
  collapse: string;
  expand: string;
}

const I18N: Record<'az' | 'en', Dict> = {
  az: {
    title: 'DM Dünya Emalatxanası',
    tabs: { world: 'Dünya', structures: 'Tikililər', npc: 'NPC & Boss', save: 'Yaddaş' },
    seed: 'Dünya toxumu',
    apply: 'Tətbiq et',
    randomize: 'Təsadüfi',
    archetype: 'Biom arxetipi',
    archetypes: {
      'alpine-valley': 'Alp Dərəsi',
      'coastal-peninsula': 'Sahil Yarımadası',
      'twin-river-basin': 'Qoşa Çay Hövzəsi',
      'highland-archipelago': 'Dağlıq Adalar',
    },
    seedWarn: 'Toxum/arxetip dəyişəndə yerləşdirmələr təmizlənir (Geri qaytarmaq mümkündür).',
    stampVillage: '1-Klik Kənd Yarat',
    stampLair: 'Boss Zonası Yarat',
    presets: { hamlet: 'Kiçik', village: 'Kənd', town: 'Qəsəbə' },
    orcLair: 'Ork yuvası',
    spiderLair: 'Hörümçək yuvası',
    preview: 'Oyunçu Baxışı',
    previewOn: 'Oyunçu baxışı aktivdir',
    structures: 'Tikililər',
    props: 'Əşyalar',
    npcs: 'NPC',
    bosses: 'Boss və düşmənlər',
    encounter: 'Qarşılaşma teqi',
    level: 'Səviyyə',
    titleTag: 'Başlıq',
    select: 'Seç',
    snap: 'Şəbəkə',
    rot: 'Fırlanma',
    exportJson: 'JSON ixrac et',
    copyJson: 'Kopyala',
    importFile: 'Fayldan idxal',
    importPaste: 'JSON yapışdır',
    importBtn: 'İdxal et',
    pastePlaceholder: '{"version":2,…}',
    undo: 'Geri',
    redo: 'İrəli',
    clear: 'Hamısını sil',
    clearConfirm: 'Bütün yerləşdirmələr silinsin?',
    history: 'Tarixçə',
    stats: (p, pads, s) => `${p} obyekt · ${pads} yastıq · ${s} məskən`,
    selected: 'Seçilmiş',
    rotateL: 'Sola (Q)',
    rotateR: 'Sağa (E)',
    scale: 'Ölçü',
    remove: 'Sil',
    hint: 'Q/E fırlat · Del sil · Ox düymələri · Shift+klik köçür · Esc',
    status: { valid: 'Yerləşdirmək olar', overlap: 'Başqa obyektlə toqquşur', water: 'Su altındadır' },
    copied: 'Kopyalandı',
    imported: 'Dünya yükləndi',
    invalid: 'Yanlış blueprint faylı',
    back: 'Geri',
    collapse: 'Yığ',
    expand: 'Aç',
  },
  en: {
    title: 'DM World Forge',
    tabs: { world: 'World', structures: 'Structures', npc: 'NPC & Boss', save: 'Save' },
    seed: 'World seed',
    apply: 'Apply',
    randomize: 'Randomize',
    archetype: 'Biome archetype',
    archetypes: {
      'alpine-valley': 'Alpine Valley',
      'coastal-peninsula': 'Coastal Peninsula',
      'twin-river-basin': 'Twin-River Basin',
      'highland-archipelago': 'Highland Isles',
    },
    seedWarn: 'Changing seed/archetype clears placements (undo available).',
    stampVillage: 'Stamp Village',
    stampLair: 'Stamp Boss Lair',
    presets: { hamlet: 'Hamlet', village: 'Village', town: 'Town' },
    orcLair: 'Orc lair',
    spiderLair: 'Spider lair',
    preview: 'Preview Mode',
    previewOn: 'Player preview active',
    structures: 'Structures',
    props: 'Props',
    npcs: 'NPCs',
    bosses: 'Bosses & enemies',
    encounter: 'Encounter tag',
    level: 'Level',
    titleTag: 'Title',
    select: 'Select',
    snap: 'Snap',
    rot: 'Rotate',
    exportJson: 'Export JSON',
    copyJson: 'Copy',
    importFile: 'Import file',
    importPaste: 'Paste JSON',
    importBtn: 'Import',
    pastePlaceholder: '{"version":2,…}',
    undo: 'Undo',
    redo: 'Redo',
    clear: 'Clear all',
    clearConfirm: 'Delete every placement?',
    history: 'History',
    stats: (p, pads, s) => `${p} objects · ${pads} pads · ${s} settlements`,
    selected: 'Selected',
    rotateL: 'Left (Q)',
    rotateR: 'Right (E)',
    scale: 'Scale',
    remove: 'Delete',
    hint: 'Q/E rotate · Del delete · Arrows nudge · Shift+click move · Esc',
    status: { valid: 'Ready to place', overlap: 'Overlaps another object', water: 'Underwater' },
    copied: 'Copied',
    imported: 'World loaded',
    invalid: 'Invalid blueprint file',
    back: 'Back',
    collapse: 'Collapse',
    expand: 'Expand',
  },
};

const STRUCTURE_KINDS: DmItemKind[] = ['tavern', 'inn', 'cottage', 'forge', 'market_stand', 'stone_arena', 'crystal_sanctuary'];
const PROP_KINDS: DmItemKind[] = ['supply_cart', 'carriage', 'crystals', 'chest', 'anvil', 'horse_bay', 'horse_ironclad'];
const NPC_KINDS: DmItemKind[] = ['barkeep', 'blacksmith', 'sage'];
const BOSS_KINDS: DmItemKind[] = ['orc_warlord', 'shadow_spider', 'goblin', 'skeleton'];
const PRESETS: VillagePresetId[] = ['hamlet', 'village', 'town'];

/* ───────────────────────────── Styles ───────────────────────────── */

const CSS = `
.dmh-root{position:fixed;top:14px;left:14px;z-index:40;width:324px;max-width:calc(100vw - 28px);max-height:calc(100vh - 28px);display:flex;flex-direction:column;
  font-family:'Segoe UI',system-ui,-apple-system,sans-serif;font-size:13px;color:#eadfc8;
  background:linear-gradient(160deg,rgba(24,17,32,.95),rgba(12,10,18,.96));border:1px solid rgba(224,180,87,.28);border-radius:14px;
  box-shadow:0 14px 44px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.05);}
.dmh-fab{position:fixed;top:14px;left:14px;z-index:40;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;cursor:pointer;color:#e0b457;
  background:rgba(20,14,28,.94);border:1px solid rgba(224,180,87,.35);box-shadow:0 8px 24px rgba(0,0,0,.5);}
.dmh-fab:hover{background:rgba(40,28,52,.95)}
.dmh-head{display:flex;align-items:center;gap:8px;padding:10px 10px 8px 12px;border-bottom:1px solid rgba(224,180,87,.14)}
.dmh-title{flex:1;font-family:Georgia,'Times New Roman',serif;font-size:15px;font-weight:700;letter-spacing:.02em;color:#f0cf86;display:flex;align-items:center;gap:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dmh-icon{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;border:1px solid transparent;background:transparent;color:#cdbf9f;cursor:pointer}
.dmh-icon:hover{background:rgba(255,255,255,.07);color:#fff}
.dmh-lang{font-size:11px;font-weight:700;padding:0 8px;width:auto}
.dmh-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:8px 10px 0}
.dmh-tab{display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 2px;border-radius:9px;border:1px solid transparent;background:transparent;color:#a99d86;cursor:pointer;font-size:11px;font-weight:600}
.dmh-tab:hover{background:rgba(255,255,255,.05);color:#eadfc8}
.dmh-tab.active{background:rgba(224,180,87,.13);border-color:rgba(224,180,87,.4);color:#f0cf86}
.dmh-opts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:9px 12px 2px}
.dmh-body{padding:10px 12px 12px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;min-height:0}
.dmh-body::-webkit-scrollbar{width:6px}.dmh-body::-webkit-scrollbar-thumb{background:rgba(224,180,87,.25);border-radius:6px}
.dmh-label{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9b8e75;margin-bottom:5px;display:flex;align-items:center;justify-content:space-between}
.dmh-row{display:flex;gap:6px;align-items:center}
.dmh-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.dmh-input{flex:1;min-width:0;background:rgba(0,0,0,.35);border:1px solid rgba(224,180,87,.2);border-radius:8px;color:#f3e9d2;padding:7px 9px;font-size:13px;outline:none;font-family:inherit}
.dmh-input:focus{border-color:rgba(224,180,87,.65)}
textarea.dmh-input{resize:vertical;min-height:70px;font-family:ui-monospace,Menlo,monospace;font-size:11px}
.dmh-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 10px;border-radius:9px;border:1px solid rgba(224,180,87,.22);background:rgba(255,255,255,.04);color:#eadfc8;font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s,transform .06s}
.dmh-btn:hover:not(:disabled){background:rgba(224,180,87,.14);border-color:rgba(224,180,87,.5)}
.dmh-btn:active:not(:disabled){transform:translateY(1px)}
.dmh-btn:disabled{opacity:.38;cursor:not-allowed}
.dmh-btn.active{background:rgba(125,255,212,.14);border-color:rgba(125,255,212,.6);color:#b9ffe9}
.dmh-btn.primary{background:linear-gradient(180deg,rgba(224,180,87,.32),rgba(180,130,40,.26));border-color:rgba(240,207,134,.6);color:#fff3d4}
.dmh-btn.primary:hover:not(:disabled){background:linear-gradient(180deg,rgba(240,200,100,.42),rgba(200,148,50,.34))}
.dmh-btn.danger{border-color:rgba(255,100,100,.35);color:#ffb3ae}.dmh-btn.danger:hover:not(:disabled){background:rgba(255,80,80,.16);border-color:rgba(255,100,100,.7)}
.dmh-btn.block{width:100%;padding:10px}
.dmh-btn.sm{padding:4px 9px;font-size:11.5px;border-radius:7px}
.dmh-item{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:8px 10px}
.dmh-item small{font-size:10.5px;font-weight:500;color:#9b8e75}
.dmh-item.active small{color:#7fcfb4}
.dmh-seg{display:inline-flex;gap:3px}
.dmh-chip{font-size:11px;color:#a99d86;display:flex;align-items:center;gap:6px}
.dmh-note{font-size:11px;color:#8d8169;line-height:1.4}
.dmh-card{border:1px solid rgba(125,255,212,.28);background:rgba(125,255,212,.05);border-radius:11px;padding:10px;display:flex;flex-direction:column;gap:8px}
.dmh-pill{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:40;padding:7px 14px;border-radius:999px;font-size:12.5px;font-weight:600;pointer-events:none;border:1px solid;white-space:nowrap;max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis}
.dmh-pill.valid{background:rgba(20,60,40,.8);border-color:rgba(68,255,136,.55);color:#aaffca}
.dmh-pill.bad{background:rgba(70,18,24,.82);border-color:rgba(255,68,85,.6);color:#ffb7bf}
.dmh-pill.info{background:rgba(20,14,28,.85);border-color:rgba(224,180,87,.4);color:#f0cf86}
.dmh-toast{position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:50;padding:8px 14px;border-radius:10px;background:rgba(20,14,28,.94);border:1px solid rgba(224,180,87,.5);color:#f0cf86;font-size:12.5px;font-weight:600}
@media (max-width:640px){.dmh-root{width:calc(100vw - 28px)}}
`;

/* ───────────────────────────── Small pieces ───────────────────────────── */

function Field({ label, right, children }: { label: string; right?: ReactNode; children: ReactNode }): ReactElement {
  return (
    <div>
      <div className="dmh-label">
        <span>{label}</span>
        {right}
      </div>
      {children}
    </div>
  );
}

function Segmented<T extends number | string>({
  value,
  options,
  onChange,
  format,
}: {
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  format: (v: T) => string;
}): ReactElement {
  return (
    <span className="dmh-seg">
      {options.map((o) => (
        <button key={String(o)} type="button" className={`dmh-btn sm${o === value ? ' active' : ''}`} onClick={() => onChange(o)}>
          {format(o)}
        </button>
      ))}
    </span>
  );
}

/* ───────────────────────────── Selected-item inspector ───────────────────────────── */

function Inspector({ id, t, lang }: { id: string; t: Dict; lang: 'az' | 'en' }): ReactElement | null {
  const placement = useDmBuilderStore((s) => s.builder.blueprint.placements.find((p) => p.id === id));
  const dispatch = useDmBuilderStore((s) => s.dispatch);
  const [title, setTitle] = useState(placement?.encounter?.title ?? '');
  const [level, setLevel] = useState(String(placement?.encounter?.level ?? 1));
  if (!placement) return null;
  const entry = DM_CATALOG[placement.kind];

  const commitEncounter = (): void => {
    const lv = Number(level);
    if (!placement.encounter) return;
    if (title === placement.encounter.title && lv === placement.encounter.level) return;
    dispatch({ type: 'SET_ENCOUNTER', id, encounter: { level: Number.isFinite(lv) ? lv : 1, title } });
  };

  return (
    <div className="dmh-card">
      <div className="dmh-label" style={{ margin: 0 }}>
        <span>{t.selected}</span>
        <span style={{ color: '#7dffd4', textTransform: 'none', letterSpacing: 0 }}>{entry.label[lang]}</span>
      </div>
      <div className="dmh-grid">
        <button type="button" className="dmh-btn sm" onClick={() => dispatch({ type: 'ROTATE_ITEM', id, steps: -1 })}>↺ {t.rotateL}</button>
        <button type="button" className="dmh-btn sm" onClick={() => dispatch({ type: 'ROTATE_ITEM', id, steps: 1 })}>↻ {t.rotateR}</button>
      </div>
      <div className="dmh-row">
        <span className="dmh-chip" style={{ flex: 1 }}>{t.scale}: ×{placement.scale.toFixed(2)}</span>
        <button type="button" className="dmh-btn sm" onClick={() => dispatch({ type: 'SCALE_ITEM', id, scale: placement.scale - 0.1 })}>−</button>
        <button type="button" className="dmh-btn sm" onClick={() => dispatch({ type: 'SCALE_ITEM', id, scale: placement.scale + 0.1 })}>+</button>
      </div>
      {placement.encounter && (
        <div className="dmh-row">
          <input
            className="dmh-input"
            style={{ flex: '0 0 56px' }}
            type="number"
            min={1}
            max={99}
            value={level}
            aria-label={t.level}
            onChange={(e) => setLevel(e.target.value)}
            onBlur={commitEncounter}
          />
          <input
            className="dmh-input"
            value={title}
            maxLength={48}
            aria-label={t.titleTag}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitEncounter}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
          />
        </div>
      )}
      <button type="button" className="dmh-btn danger sm" onClick={() => dispatch({ type: 'DELETE_ITEM', id })}>
        <Trash2 size={13} /> {t.remove}
      </button>
    </div>
  );
}

/* ───────────────────────────── HUD ───────────────────────────── */

export function DmWorldBuilderHud({
  onStampVillage,
  onStampBossLair,
  onGenerateSeedWorld,
  exitView = 'landing',
}: DmWorldBuilderHudProps): ReactElement {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const t = I18N[language];

  const builder = useDmBuilderStore((s) => s.builder);
  const tool = useDmBuilderStore((s) => s.tool);
  const previewMode = useDmBuilderStore((s) => s.previewMode);
  const selectedId = useDmBuilderStore((s) => s.selectedId);
  const hoverStatus = useDmBuilderStore((s) => s.hoverStatus);
  const encounterDraft = useDmBuilderStore((s) => s.encounterDraft);
  const dispatch = useDmBuilderStore((s) => s.dispatch);
  const setTool = useDmBuilderStore((s) => s.setTool);
  const setPreviewMode = useDmBuilderStore((s) => s.setPreviewMode);
  const setEncounterDraft = useDmBuilderStore((s) => s.setEncounterDraft);

  const bp = builder.blueprint;
  const currentArchetype: DmArchetypeId = (DM_ARCHETYPES as readonly string[]).includes(bp.archetype)
    ? (bp.archetype as DmArchetypeId)
    : 'alpine-valley';
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<TabId>('world');
  const [seedDraft, setSeedDraft] = useState<string | null>(null);
  const [preset, setPreset] = useState<VillagePresetId>('village');
  const [pasted, setPasted] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const flash = (msg: string): void => {
    setToast(msg);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };

  /* world */
  const seedValue = seedDraft ?? bp.seed;
  const regenerate = (nextSeed: string, nextArch: DmArchetypeId): void => {
    if (onGenerateSeedWorld) {
      onGenerateSeedWorld(nextSeed, nextArch);
    } else {
      dispatch({ type: 'SET_WORLD', seed: nextSeed, archetype: nextArch });
    }
  };
  const applySeed = (): void => {
    const next = seedValue.trim();
    setSeedDraft(null);
    if (next) regenerate(next, currentArchetype);
  };
  const randomize = (): void => {
    const next = generateRandomWorldSeed();
    setSeedDraft(null);
    regenerate(next, currentArchetype);
  };

  /* tools */
  const pickTool = (kind: DmItemKind): void => {
    if (previewMode) setPreviewMode(false);
    setTool(kind);
    const entry = DM_CATALOG[kind];
    if (entry.category === 'npc' || entry.category === 'boss') {
      setEncounterDraft({ level: entry.defaultLevel, title: entry.label[language] });
    }
  };

  /* save */
  const exportJson = (): void => {
    const blob = new Blob([serializeBlueprint(bp)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `misty-realm-${bp.seed.replace(/[^a-z0-9-_]+/gi, '_')}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const copyJson = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(serializeBlueprint(bp));
      flash(t.copied);
    } catch {
      flash(t.invalid);
    }
  };
  const importJson = (json: string): void => {
    dispatch({ type: 'IMPORT_JSON', json });
    const err = useDmBuilderStore.getState().builder.lastError;
    flash(err ? t.invalid : t.imported);
    if (!err) setPasted('');
  };
  const onFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    importJson(await file.text());
    if (fileRef.current) fileRef.current.value = '';
  };

  const renderKinds = (kinds: DmItemKind[]): ReactElement => (
    <div className="dmh-grid">
      {kinds.map((k) => {
        const e = DM_CATALOG[k];
        return (
          <button key={k} type="button" className={`dmh-btn dmh-item${tool === k ? ' active' : ''}`} onClick={() => pickTool(k)}>
            <span>{e.label[language]}</span>
            <small>{e.heightM.toFixed(1)} m</small>
          </button>
        );
      })}
    </div>
  );

  const tabIcons: Record<TabId, ReactElement> = {
    world: <Globe size={16} />,
    structures: <Castle size={16} />,
    npc: <Users size={16} />,
    save: <Save size={16} />,
  };

  const placingCategory = tool !== 'select' ? DM_CATALOG[tool].category : null;
  const showEncounter = tab === 'npc' || placingCategory === 'npc' || placingCategory === 'boss';

  if (collapsed) {
    return (
      <>
        <style>{CSS}</style>
        <button type="button" className="dmh-fab" aria-label={t.expand} title={t.expand} onClick={() => setCollapsed(false)}>
          <Hammer size={20} />
        </button>
      </>
    );
  }

  const pillClass = hoverStatus === 'valid' ? 'valid' : 'bad';

  return (
    <>
      <style>{CSS}</style>
      <aside className="dmh-root" aria-label={t.title}>
        <div className="dmh-head">
          <button
            type="button"
            className="dmh-icon"
            title={t.back}
            aria-label={t.back}
            data-testid="world-forge-back-btn"
            onClick={() => setActiveView(exitView)}
          >
            <ChevronLeft size={17} />
          </button>
          <div className="dmh-title"><Hammer size={16} />{t.title}</div>
          <button type="button" className="dmh-icon dmh-lang" onClick={() => setLanguage(language === 'az' ? 'en' : 'az')}>
            {language === 'az' ? 'AZ' : 'EN'}
          </button>
          <button type="button" className="dmh-icon" title={t.collapse} aria-label={t.collapse} onClick={() => setCollapsed(true)}>
            <PanelLeftClose size={16} />
          </button>
        </div>

        <div className="dmh-tabs" role="tablist">
          {(Object.keys(t.tabs) as TabId[]).map((id) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`dmh-tab${tab === id ? ' active' : ''}`} onClick={() => setTab(id)}>
              {tabIcons[id]}
              {t.tabs[id]}
            </button>
          ))}
        </div>

        {!previewMode && (
          <div className="dmh-opts">
            <button type="button" className={`dmh-btn sm${tool === 'select' ? ' active' : ''}`} onClick={() => setTool('select')}>
              <MousePointer2 size={12} /> {t.select}
            </button>
            <span className="dmh-chip">
              {t.snap}
              <Segmented<SnapStep> value={builder.snap} options={[0, 1, 2]} format={(v) => `${v}m`} onChange={(snap) => dispatch({ type: 'SET_SNAP', snap })} />
            </span>
            <span className="dmh-chip">
              {t.rot}
              <Segmented<RotationStepDeg> value={builder.rotationStepDeg} options={[15, 45]} format={(v) => `${v}°`} onChange={(deg) => dispatch({ type: 'SET_ROTATION_STEP', deg })} />
            </span>
          </div>
        )}

        <div className="dmh-body">
          {tab === 'world' && (
            <>
              <Field label={t.seed}>
                <div className="dmh-row">
                  <input
                    className="dmh-input"
                    value={seedValue}
                    spellCheck={false}
                    onChange={(e) => setSeedDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') applySeed();
                    }}
                  />
                  <button type="button" className="dmh-btn" title={t.randomize} aria-label={t.randomize} onClick={randomize}><Dices size={15} /></button>
                  <button type="button" className="dmh-btn primary" disabled={seedDraft === null || seedDraft.trim() === bp.seed} onClick={applySeed}>{t.apply}</button>
                </div>
              </Field>

              <Field label={t.archetype}>
                <div className="dmh-grid">
                  {DM_ARCHETYPES.map((a) => (
                    <button
                      key={a}
                      type="button"
                      className={`dmh-btn${bp.archetype === a ? ' active' : ''}`}
                      onClick={() => regenerate(bp.seed, a)}
                    >
                      {t.archetypes[a]}
                    </button>
                  ))}
                </div>
                <div className="dmh-note" style={{ marginTop: 6 }}>{t.seedWarn}</div>
              </Field>

              <Field label={t.stampVillage} right={<Segmented<VillagePresetId> value={preset} options={PRESETS} format={(v) => t.presets[v]} onChange={setPreset} />}>
                <button type="button" className="dmh-btn primary block" onClick={() => onStampVillage(preset)}>
                  <Castle size={16} /> {t.stampVillage}
                </button>
              </Field>

              <Field label={t.stampLair}>
                <div className="dmh-grid">
                  <button type="button" className="dmh-btn danger" onClick={() => onStampBossLair('orc_warlord')}><Swords size={14} /> {t.orcLair}</button>
                  <button type="button" className="dmh-btn danger" onClick={() => onStampBossLair('shadow_spider')}><Skull size={14} /> {t.spiderLair}</button>
                </div>
              </Field>

              <button type="button" className={`dmh-btn block${previewMode ? ' active' : ''}`} onClick={() => setPreviewMode(!previewMode)}>
                {previewMode ? <EyeOff size={16} /> : <Eye size={16} />} {t.preview}
              </button>
            </>
          )}

          {tab === 'structures' && (
            <>
              <Field label={t.structures}>{renderKinds(STRUCTURE_KINDS)}</Field>
              <Field label={t.props}>{renderKinds(PROP_KINDS)}</Field>
            </>
          )}

          {tab === 'npc' && (
            <>
              <Field label={t.npcs}>{renderKinds(NPC_KINDS)}</Field>
              <Field label={t.bosses}>{renderKinds(BOSS_KINDS)}</Field>
            </>
          )}

          {tab === 'save' && (
            <>
              <Field label="WorldBlueprintV2">
                <div className="dmh-grid">
                  <button type="button" className="dmh-btn primary" onClick={exportJson}><Download size={14} /> {t.exportJson}</button>
                  <button type="button" className="dmh-btn" onClick={() => void copyJson()}><Copy size={14} /> {t.copyJson}</button>
                </div>
                <div className="dmh-note" style={{ marginTop: 6 }}>{t.stats(bp.placements.length, bp.flattenPads.length, bp.settlementCenters.length)}</div>
              </Field>

              <Field label={t.importFile}>
                <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => void onFile(e.target.files?.[0])} />
                <button type="button" className="dmh-btn block" onClick={() => fileRef.current?.click()}><Upload size={14} /> {t.importFile}</button>
              </Field>

              <Field label={t.importPaste}>
                <textarea className="dmh-input" value={pasted} placeholder={t.pastePlaceholder} spellCheck={false} onChange={(e) => setPasted(e.target.value)} />
                <button type="button" className="dmh-btn block" style={{ marginTop: 6 }} disabled={!pasted.trim()} onClick={() => importJson(pasted)}>{t.importBtn}</button>
              </Field>

              <Field label={`${t.history} · ${builder.past.length}/${HISTORY_LIMIT}`}>
                <div className="dmh-grid">
                  <button type="button" className="dmh-btn" disabled={builder.past.length === 0} onClick={() => dispatch({ type: 'UNDO' })}><Undo2 size={14} /> {t.undo}</button>
                  <button type="button" className="dmh-btn" disabled={builder.future.length === 0} onClick={() => dispatch({ type: 'REDO' })}><Redo2 size={14} /> {t.redo}</button>
                </div>
                <button
                  type="button"
                  className="dmh-btn danger block"
                  style={{ marginTop: 6 }}
                  disabled={bp.placements.length === 0}
                  onClick={() => {
                    if (window.confirm(t.clearConfirm)) dispatch({ type: 'CLEAR_ALL' });
                  }}
                >
                  <Trash2 size={14} /> {t.clear}
                </button>
              </Field>
            </>
          )}

          {showEncounter && tab !== 'save' && tab !== 'world' && (
            <Field label={t.encounter}>
              <div className="dmh-row">
                <input
                  className="dmh-input"
                  style={{ flex: '0 0 56px' }}
                  type="number"
                  min={1}
                  max={99}
                  value={encounterDraft.level}
                  aria-label={t.level}
                  onChange={(e) => setEncounterDraft({ ...encounterDraft, level: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })}
                />
                <input
                  className="dmh-input"
                  value={encounterDraft.title}
                  maxLength={48}
                  aria-label={t.titleTag}
                  placeholder={t.titleTag}
                  onChange={(e) => setEncounterDraft({ ...encounterDraft, title: e.target.value })}
                />
              </div>
            </Field>
          )}

          {!previewMode && selectedId && <Inspector key={selectedId} id={selectedId} t={t} lang={language} />}

          {!previewMode && <div className="dmh-note">{t.hint}</div>}
        </div>
      </aside>

      {previewMode && <div className="dmh-pill info">{t.previewOn}</div>}
      {!previewMode && tool !== 'select' && (
        <div className={`dmh-pill ${hoverStatus ? pillClass : 'info'}`}>
          {DM_CATALOG[tool].label[language]}
          {hoverStatus ? ` · ${t.status[hoverStatus]}` : ''}
        </div>
      )}
      {toast && <div className="dmh-toast">{toast}</div>}
    </>
  );
}
