import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  Dices,
  Flame,
  Mic,
  Play,
  ScrollText,
  Sliders,
  Sparkles,
  Swords,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { GameModeId, MODE_TOUR_ORDER, useLandingStore } from '../store/useLandingStore';
import { playSfx } from '../audio/soundEngine';

interface ModeVisualFeature {
  icon: 'mic' | 'dice' | 'tavern' | 'scroll' | 'swords' | 'spark' | 'compass' | 'coins' | 'users';
  labelAz: string;
  labelEn: string;
}

interface ModeShowcaseCardSpec {
  roman: string;
  tableTagAz: string;
  tableTagEn: string;
  titleAz: string;
  titleEn: string;
  taglineAz: string;
  taglineEn: string;
  imageUrl: string;
  accent: string;
  descriptionAz: string;
  descriptionEn: string;
  features: readonly ModeVisualFeature[];
  ctaAz: string;
  ctaEn: string;
}

const MODE_SHOWCASE_DATA: Record<GameModeId, ModeShowcaseCardSpec> = {
  'story-cards': {
    roman: 'I',
    tableTagAz: 'MASA 01 · TAVERNA D&D',
    tableTagEn: 'TABLE 01 · TAVERN D&D',
    titleAz: 'Səsli D&D & Taverna Hekayəsi',
    titleEn: 'Voice D&D & Tavern Storytelling',
    taglineAz: 'Dostlarla canlı səsli masaüstü macəra',
    taglineEn: 'Live voice tabletop RPG with friends inside the tavern',
    imageUrl: './concept-3d/blueprints/blueprint_tavern_interior_furnished.jpg',
    accent: '#f5b953',
    descriptionAz:
      'Bu mod birbaşa tavernanın içində oynanır! Dostlarınızla masa ətrafında əyləşib səsli şəkildə D&D macərası qurursunuz: 3D zər atılır, büyülü kartlar və ya kartsız vərəqlə qərar verilir, DM gizli mürəkkəblə xəritəyə işarə qoyur, tavernada içki sifariş edib əşyalarla qarşılıqlı əlaqə yaradırsınız.',
    descriptionEn:
      'Played directly inside the cozy oak tavern! Gather friends around the hearth for voice-driven D&D: roll 3D dice, play with enchanted cards or classic sheets, reveal DM secret ink notes, order drinks, and interact with tavern props.',
    features: [
      { icon: 'mic', labelAz: 'Səsli Çoxoyunculu D&D', labelEn: 'Voice Multiplayer D&D' },
      { icon: 'dice', labelAz: 'Fiziki 3D Zər (D6–D100)', labelEn: '3D Dice Rolls (D6–D100)' },
      { icon: 'tavern', labelAz: 'Taverna İçi Fəaliyyətlər', labelEn: 'Live Tavern Interactions' },
      { icon: 'scroll', labelAz: 'Kartlı / Kartsız & DM Mürəkkəbi', labelEn: 'Cards / Sheet & DM Ink' },
    ],
    ctaAz: '1-ci Stolda Otur & Başla',
    ctaEn: 'Sit at Table 01 & Play',
  },
  'figurine-map': {
    roman: 'II',
    tableTagAz: 'MASA 02 · FİQUR & 3D ARENA',
    tableTagEn: 'TABLE 02 · MINIATURES & VS ARENA',
    titleAz: '3D Fiqurlar & VS Arena Döyüşü',
    titleEn: '3D Miniatures & VS Arena Combat',
    taglineAz: 'Masaüstü taktika → 4 Meshy 3D Döyüş Arenası',
    taglineEn: 'Tabletop miniatures → 4 handcrafted Meshy 3D VS Arenas',
    imageUrl: './concept-3d/blueprints/blueprint_runesmith_grand.jpg',
    accent: '#fb923c',
    descriptionAz:
      'Əvvəlcə taverna masasındakı 3D fiqurlarla qarşılaşmanı və qəhrəmanınızı hazırlayırsınız. Döyüş lazım olanda bir kliklə 4 fərqli 3D Arenaya (Qladiator, Lava Taxtı, Kolizey, Kristal Məbəd) keçir, riglənmiş bosslara qarşı D20 kritik zərbələrlə vuruşub qızıl sandıq qazanırsınız.',
    descriptionEn:
      'Stage encounters on the tabletop with 3D hero figurines, then transition seamlessly into 4 Meshy 3D VS Arenas (Gladiator, Molten Throne, Colosseum, Crystal Sanctuary) to battle rigged bosses with D20 crits and treasure loot.',
    features: [
      { icon: 'swords', labelAz: '4 Meshy 3D VS Arena', labelEn: '4 Meshy 3D VS Arenas' },
      { icon: 'spark', labelAz: 'Riglənmiş 3D Bosslar (.GLB)', labelEn: 'Rigged 3D Bosses (.GLB)' },
      { icon: 'dice', labelAz: 'D20 Kritik & Bacarıq Kartları', labelEn: 'D20 Crits & Skill Cards' },
      { icon: 'coins', labelAz: 'Qələbə Sandığı & Qızıl', labelEn: 'Victory Chest & Loot' },
    ],
    ctaAz: '3D VS Arenaya Gir',
    ctaEn: 'Enter 3D VS Arena',
  },
  'living-world': {
    roman: 'III',
    tableTagAz: 'MASA 03 · SONSUZ AÇIQ DÜNYA',
    tableTagEn: 'TABLE 03 · INFINITE OPEN WORLD',
    titleAz: 'Açıq Dünya RPG & World Forge',
    titleEn: 'Open-World RPG & World Forge',
    taglineAz: 'Seed ilə yaranan kəndlər, NPC görəvləri, atlar & DM iqtisadiyyatı',
    taglineEn: 'Seed-forged villages, NPC quests, rideable horses & DM economy',
    imageUrl: './concept-3d/blueprints/lobby_tavern_exterior_front.jpg',
    accent: '#38bdf8',
    descriptionAz:
      'Tamamilə açıq dünya RPG! Seed kodu ilə sonsuz ərazi, ağaclar, çaylar, kənd evləri və hər binanın önündə avtomatik NPC-lər yaranır. NPC-lərdən görəv alıb qızıl qazanın, ata minib dünyanı gəzin — DM isə qızıl qazancını, ödülləri və yeni binaları canlı idarə edir.',
    descriptionEn:
      'A full infinite open-world RPG! Any seed deterministically generates forests, rivers, villages, and NPCs right in front of every building. Accept quests, ride horses across terrain, while the DM tunes gold rewards and builds live.',
    features: [
      { icon: 'compass', labelAz: 'Sonsuz Seed & Biomlar', labelEn: 'Infinite Seed & Biomes' },
      { icon: 'users', labelAz: 'Avtomatik Bina-Önü NPC & Görəv', labelEn: 'Auto Building-Front NPC Quests' },
      { icon: 'coins', labelAz: 'DM Qızıl & Ödül İdarəsi', labelEn: 'Live DM Gold & Reward Control' },
      { icon: 'spark', labelAz: 'At Belində Səyahət & ZIP İxrac', labelEn: 'Horse Riding & ZIP Export' },
    ],
    ctaAz: '3D Açıq Dünyanı Aç',
    ctaEn: 'Enter 3D Open World',
  },
};

function FeatureGlyph({ kind }: { kind: ModeVisualFeature['icon'] }) {
  switch (kind) {
    case 'mic':
      return <Mic size={13} />;
    case 'dice':
      return <Dices size={13} />;
    case 'tavern':
      return <Flame size={13} />;
    case 'scroll':
      return <ScrollText size={13} />;
    case 'swords':
      return <Swords size={13} />;
    case 'spark':
      return <Sparkles size={13} />;
    case 'compass':
      return <Compass size={13} />;
    case 'coins':
      return <Coins size={13} />;
    case 'users':
      return <Users size={13} />;
  }
}

function ModeGlyph({ mode }: { mode: GameModeId }) {
  if (mode === 'story-cards') return <ScrollText size={14} />;
  if (mode === 'figurine-map') return <Swords size={14} />;
  return <Wand2 size={14} />;
}

interface ModeInfoOverlayProps {
  mode: GameModeId;
  tourStep: number | null;
  onLaunch: (mode: GameModeId) => void;
  onOpenSettings: () => void;
}

/**
 * Sleek translucent floating visual showcase card (ZERO backdrop-filter for locked 60 FPS).
 * Renders BOTH for the 1-time 3-table guided tour AND when clicking a table's "Info" button.
 */
export function ModeInfoOverlay({
  mode,
  tourStep,
  onLaunch,
  onOpenSettings,
}: ModeInfoOverlayProps) {
  const language = useLandingStore((s) => s.language);
  const setActiveInfoMode = useLandingStore((s) => s.setActiveInfoMode);
  const nextTourStep = useLandingStore((s) => s.nextTourStep);
  const prevTourStep = useLandingStore((s) => s.prevTourStep);
  const finishModeTour = useLandingStore((s) => s.finishModeTour);

  const isAz = language === 'az';
  const spec = MODE_SHOWCASE_DATA[mode];
  const isTour = tourStep !== null;
  const totalSteps = MODE_TOUR_ORDER.length;
  const isLastStep = isTour && tourStep === totalSteps - 1;

  return (
    <aside
      className={`mode-info-overlay mode-${mode} ${isTour ? 'is-tour' : ''}`}
      data-testid={isTour ? 'mode-tour-card' : `mode-info-card-${mode}`}
      style={{ borderColor: `${spec.accent}66` }}
    >
      {/* Visual Hero Banner with translucent caption */}
      <div className="mode-info-hero">
        <img
          src={spec.imageUrl}
          alt={isAz ? spec.titleAz : spec.titleEn}
          className="mode-info-hero-img"
        />
        <div className="mode-info-hero-scrim" />

        <div className="mode-info-hero-top">
          <span
            className="mode-info-kicker"
            style={{ borderColor: `${spec.accent}88`, color: spec.accent }}
          >
            <ModeGlyph mode={mode} />
            <span>{isAz ? spec.tableTagAz : spec.tableTagEn}</span>
          </span>

          <button
            type="button"
            className="mode-info-close"
            onClick={() => {
              playSfx('click');
              if (isTour) {
                finishModeTour(true);
              } else {
                setActiveInfoMode(null);
              }
            }}
            aria-label={isAz ? 'Bağla' : 'Close'}
            data-testid="mode-info-close-btn"
          >
            <X size={15} />
          </button>
        </div>

        <div className="mode-info-hero-caption">
          <h3>{isAz ? spec.titleAz : spec.titleEn}</h3>
          <p>{isAz ? spec.taglineAz : spec.taglineEn}</p>
        </div>
      </div>

      {/* Concise translucent body */}
      <div className="mode-info-body">
        <p className="mode-info-desc">
          {isAz ? spec.descriptionAz : spec.descriptionEn}
        </p>

        <div className="mode-info-feature-grid">
          {spec.features.map((feat, idx) => (
            <div key={idx} className="mode-info-feature-item">
              <span className="mode-info-feature-icon" style={{ color: spec.accent }}>
                <FeatureGlyph kind={feat.icon} />
              </span>
              <span>{isAz ? feat.labelAz : feat.labelEn}</span>
            </div>
          ))}
        </div>

        {isTour ? (
          <div className="mode-tour-footer">
            <div className="mode-tour-dots" aria-label="Tour Progress">
              {MODE_TOUR_ORDER.map((id, idx) => (
                <span
                  key={id}
                  className={`mode-tour-dot ${idx === tourStep ? 'is-active' : idx < tourStep ? 'is-done' : ''}`}
                />
              ))}
              <span className="mode-tour-count">
                {tourStep + 1} / {totalSteps}
              </span>
            </div>

            <div className="mode-tour-actions">
              <button
                type="button"
                className="mode-info-ghost-btn"
                onClick={() => {
                  playSfx('click');
                  finishModeTour(true);
                }}
                data-testid="tour-skip-btn"
              >
                {isAz ? 'Keç' : 'Skip'}
              </button>

              {tourStep > 0 && (
                <button
                  type="button"
                  className="mode-info-ghost-btn"
                  onClick={() => {
                    playSfx('click');
                    prevTourStep();
                  }}
                >
                  <ChevronLeft size={14} />
                  <span>{isAz ? 'Geri' : 'Back'}</span>
                </button>
              )}

              <button
                type="button"
                className="mode-info-primary-btn"
                onClick={() => {
                  playSfx('click');
                  nextTourStep();
                }}
                data-testid="tour-next-btn"
              >
                <span>
                  {isLastStep
                    ? isAz
                      ? 'Bitir & 3 Masanı Gör'
                      : 'Finish & Pick Table'
                    : isAz
                      ? 'Növbəti Masa'
                      : 'Next Table'}
                </span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div className="mode-info-footer">
            <button
              type="button"
              className="mode-info-ghost-btn"
              onClick={() => {
                playSfx('click');
                setActiveInfoMode(null);
                onOpenSettings();
              }}
            >
              <Sliders size={13} />
              <span>{isAz ? 'Ayarlar' : 'Settings'}</span>
            </button>

            <button
              type="button"
              className="mode-info-primary-btn"
              onClick={() => {
                playSfx('click');
                setActiveInfoMode(null);
                onLaunch(mode);
              }}
            >
              <Play size={13} />
              <span>{isAz ? spec.ctaAz : spec.ctaEn}</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
