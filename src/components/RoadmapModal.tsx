import { CheckCircle2, Clock, Compass, Sparkles, X } from 'lucide-react';
import { useLandingStore } from '../store/useLandingStore';

interface RoadmapItem {
  titleAz: string;
  titleEn: string;
  descAz: string;
  descEn: string;
}

const PLAYABLE_NOW: readonly RoadmapItem[] = [
  {
    titleAz: '3D Böyük Taverna Lobbisi & 3 İnteraktiv Masa',
    titleEn: '3D Grand Tavern Hub & 3 Interactive Tables',
    descAz: '7 açılan qapı, mausla əşya yerləşdirmə redaktoru, 55+ Meshy 3D əşya və çöl/içəri keçid.',
    descEn: '7 hinged doors, live drag-and-drop furniture editor, 55+ Meshy 3D props, and exterior/interior views.',
  },
  {
    titleAz: 'Masa I — Birinci Şəxs Hekayə & Kartlar',
    titleEn: 'Table I — First-Person Story & Cards',
    descAz: 'Büyülü Kartlar və ya Kartsız Səhifə, 3D D20 zər atışı, DM gizli mürəkkəbi və canlı xəritə.',
    descEn: 'Enchanted Cards or Cardless Sheet, 3D D20 dice rolls, secret DM ink, and live unrolling table map.',
  },
  {
    titleAz: 'Masa II — Hibrid Fiqurlar & 4 Meshy 3D VS Arena',
    titleEn: 'Table II — Hybrid Miniatures & 4 Meshy 3D VS Arenas',
    descAz: '3 qəhrəman, 4 riglənmiş boss, növbəli bacarıq + D20 kritik döyüş və qızıl xəzinə sandığı.',
    descEn: '3 heroes, 4 rigged bosses, turn-based skills + D20 crit/fumble combat, and gold victory loot chest.',
  },
  {
    titleAz: 'Masa III — Sonsuz Prosedural 3D World Forge',
    titleEn: 'Table III — Infinite Procedural 3D World Forge',
    descAz: 'PolyHaven PBR relyef, çaylar, avtomatik meşələr, kəndlər, at sürüləri, DM Sandbox və ZIP ixracı.',
    descEn: 'PolyHaven PBR terrain, Fresnel rivers, auto-placed forests, hamlets, horse herds, DM Sandbox & ZIP export.',
  },
  {
    titleAz: '360° Meshy 3D Vitrin Studiyası',
    titleEn: '360° Meshy 3D Showcase Studio',
    descAz: 'Bütün Meshy modellərini dairəvi fırlatma, skelet animasiya testi və öz .GLB modelini önizləmə.',
    descEn: '360° turntable inspection for all Meshy assets, animation clip tester, and custom .GLB previewer.',
  },
];

const UPCOMING_ROADMAP: readonly RoadmapItem[] = [
  {
    titleAz: 'Xüsusi Taverna Personajları — Cücə Barmen & Musiqiçilər',
    titleEn: 'Custom Tavern Characters — Dwarf Barkeep & Musicians',
    descAz: 'Öz hazırladığımız Meshy Cücə Barmen, içki süzəndən sonra mızıltılı mahnı oxuyan cücə/qoblin musiqiçilər və unikal qəhrəmanlar.',
    descEn: 'Bespoke Meshy Dwarf Barkeep, humming/singing dwarf & goblin musicians after serving ale, and custom hero characters.',
  },
  {
    titleAz: 'Masa I — Canlı Səsli D&D, İçki/Yemək & Taverna Xaosu',
    titleEn: 'Table I — Live Voice D&D, Food/Drinks & Tavern Chaos',
    descAz: 'Dostlarla canlı səsli otaq, yemək-içki sifarişi, qədəh toqquşdurma və qırılan stul/masa ilə taverna davası.',
    descEn: 'Real-time voice party rooms, ordering food & ale, clinking tankards, and destructible tavern brawl physics.',
  },
  {
    titleAz: 'Masa III — Tam Açıq Dünya RPG: Kənd NPC-ləri, Görəvlər & At Sürmə',
    titleEn: 'Table III — Full Open-World RPG: Village NPCs, Quests & Horse Riding',
    descAz: 'Avtomatik yerləşdirilən kənd binalarının önündə canlı NPC-lər, tapşırıq (quest) sistemi, at belində səyahət və düşərgə yeməyi.',
    descEn: 'Auto-placed NPC quest givers outside every hamlet building, rideable Meshy horses, and camp cooking.',
  },
  {
    titleAz: 'Masa II — Çoxoyunçulu Kooperativ Arena & DM Summon',
    titleEn: 'Table II — Co-op Multiplayer Arena & Live DM Summons',
    descAz: 'Eyni anda 4 oyunçunun fiqur idarəsi və görünməz DM-in döyüş ortasında yeni tələ və ya canavar çağırması.',
    descEn: 'Simultaneous 4-player miniature movement and live mid-battle monster/trap summoning by the DM.',
  },
];

export function RoadmapModal() {
  const showRoadmapModal = useLandingStore((s) => s.showRoadmapModal);
  const setShowRoadmapModal = useLandingStore((s) => s.setShowRoadmapModal);
  const language = useLandingStore((s) => s.language);

  if (!showRoadmapModal) return null;

  const isAz = language === 'az';

  return (
    <div
      className="roadmap-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isAz ? 'Yol Xəritəsi və Jam Statusu' : 'Game Roadmap & Jam Status'}
      onClick={() => setShowRoadmapModal(false)}
    >
      <div
        className="roadmap-modal-card"
        onClick={(e) => e.stopPropagation()}
        data-testid="roadmap-modal"
      >
        <div className="roadmap-modal-header">
          <div className="roadmap-title-block">
            <span className="roadmap-kicker">
              <Compass size={12} />
              <span>{isAz ? 'OPENGAME JAM #1 · ŞƏFFAF STATUS' : 'OPENGAME JAM #1 · TRANSPARENT ROADMAP'}</span>
            </span>
            <h2>{isAz ? 'İndi Oynananlar & Növbəti Yeniləmələr' : 'Playable Now & Upcoming Vision'}</h2>
            <p>
              {isAz
                ? 'Hər 3 stolun tam oyun vizyonu: bu gün işləyən əsas sistemlər və Jam-dan dərhal sonra əlavə olunacaq xüsusiyyətlər.'
                : 'The full 3-table vision: playable core systems live today and the next milestones slated right after the Jam.'}
            </p>
          </div>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={() => setShowRoadmapModal(false)}
            aria-label={isAz ? 'Bağla' : 'Close'}
          >
            <X size={16} />
          </button>
        </div>

        <div className="roadmap-columns">
          <section className="roadmap-column is-live">
            <header className="roadmap-col-header">
              <CheckCircle2 size={15} />
              <strong>{isAz ? 'İndi Oynanıla Bilər' : 'Playable Now'}</strong>
              <span className="roadmap-count-badge">{PLAYABLE_NOW.length}</span>
            </header>
            <div className="roadmap-list">
              {PLAYABLE_NOW.map((item, idx) => (
                <article key={idx} className="roadmap-item-card">
                  <h4>{isAz ? item.titleAz : item.titleEn}</h4>
                  <p>{isAz ? item.descAz : item.descEn}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="roadmap-column is-upcoming">
            <header className="roadmap-col-header">
              <Clock size={15} />
              <strong>{isAz ? 'Tezliklə / Vaxt Çatmayanlar' : 'Coming Next / Post-Jam'}</strong>
              <span className="roadmap-count-badge">{UPCOMING_ROADMAP.length}</span>
            </header>
            <div className="roadmap-list">
              {UPCOMING_ROADMAP.map((item, idx) => (
                <article key={idx} className="roadmap-item-card">
                  <h4>{isAz ? item.titleAz : item.titleEn}</h4>
                  <p>{isAz ? item.descAz : item.descEn}</p>
                </article>
              ))}
            </div>
          </section>
        </div>

        <div className="roadmap-modal-footer">
          <span className="roadmap-footer-note">
            <Sparkles size={13} />
            <span>
              {isAz
                ? 'Meshy AI + Three.js + Procedural World Forge · Bütün 3 masa indi sınaqdan keçirilə bilər.'
                : 'Meshy AI + Three.js + Procedural World Forge · All 3 tables are playable right now.'}
            </span>
          </span>
          <button
            type="button"
            className="action-btn-gold"
            onClick={() => setShowRoadmapModal(false)}
          >
            <span>{isAz ? 'Tavernaya Qayıt' : 'Back to Tavern'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
