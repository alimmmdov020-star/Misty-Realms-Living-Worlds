import { Play, Sparkles } from 'lucide-react';
import { StickyNavbar, HeroTavernSection, SharedSessionTelemetryStrip } from './components/LandingOverlay';
import { CardsAndSheetSection } from './components/CardsAndSheetSection';
import { MeshyForgeSection } from './components/MeshyForgeSection';
import { DmDirectorSection } from './components/DmDirectorSection';
import { MeshyAssetModal } from './components/MeshyAssetModal';
import { LaunchWorldModal } from './components/LaunchWorldModal';
import { TableOneWorkspace } from './components/TableOneWorkspace';
import { useLandingStore } from './store/useLandingStore';

export function App() {
  const activeView = useLandingStore((s) => s.activeView);
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const openLaunchModal = useLandingStore((s) => s.openLaunchModal);
  const isAz = language === 'az';

  if (activeView === 'table1-seat') {
    return <TableOneWorkspace />;
  }

  return (
    <div id="top" className="page-shell">
      <StickyNavbar />

      <main>
        {/* 01: Interactive 3D Tavern Hero with 3 Tables, Seated Party & Wizard Transition */}
        <HeroTavernSection />

        {/* Live Synced Modular Session Mechanics Bar */}
        <SharedSessionTelemetryStrip />

        {/* 02: Enchanted Flowing-Text Cards (Bind / Sell / Read) + Cardless Modular DM Sheet */}
        <CardsAndSheetSection />

        {/* 03: Meshy AI Card-to-3D Art & Live .GLB Orbit Stage */}
        <MeshyForgeSection />

        {/* 04: Invisible DM Night-Road Ambush & Lucky Ricochet Simulator */}
        <DmDirectorSection />

        {/* 05: Ready-Made World Callout Banner */}
        <section id="ready-world" className="showcase-section">
          <div className="ready-world-card">
            <div>
              <span className="section-eyebrow">
                <Sparkles size={13} />
                <span>{isAz ? '05 · MÜNSİFLƏR ÜÇÜN HAZIR DÜNYA' : '05 · READY-MADE JUDGE SHOWCASE WORLD'}</span>
              </span>
              <h2>
                {isAz
                  ? 'Pıçıldayan Bayquş Tavernası və Gecə Yolu — Dərhal Başlamağa Hazır'
                  : 'Step Into the Whispering Owl Tavern & Moonlit Night Road'}
              </h2>
              <p>
                {isAz
                  ? 'Heç bir qeydiyyat və ya uzun quraşdırma yoxdur: həm 3 stollu taverna masasını, həm büyülü kart və kartsız DM səhifəsini, həm də 3D gecə yolu pusqusunu tək sessiyada yoxla.'
                  : 'No login wall, no setup friction. Experience all three Misty Realms perspectives—seated tabletop cards/sheets, 3D figurines, and the Wizard’s 3D Living World—in one cohesive campaign.'}
              </p>
            </div>

            <button
              type="button"
              className="action-btn-gold large"
              onClick={() => setActiveView('table1-seat')}
            >
              <Play size={17} />
              <span>{isAz ? '1-ci Stolda Otur (Canlı Test)' : 'Sit at Table 01 (Live Engine)'}</span>
            </button>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <strong className="footer-brand">MISTY REALMS: LIVING WORLDS</strong>
            <p>
              {isAz
                ? 'Modulyar 3D Brauzer TTRPG · OpenGame Game Jam #1 üçün sıfırdan hazırlanıb'
                : 'Modular Browser 3D TTRPG · Built for OpenGame Game Jam #1 · Meshy AI Ready'}
            </p>
          </div>

          <div className="footer-links">
            <a href="#modes">{isAz ? '3 Rejim' : '3 Modes'}</a>
            <a href="#cards-sheet">{isAz ? 'Büyülü Kartlar' : 'Enchanted Cards'}</a>
            <a href="#meshy">Meshy AI 3D</a>
            <a href="#director">{isAz ? 'Görünməz DM' : 'DM Director'}</a>
            <button
              type="button"
              className="footer-lang-btn"
              onClick={() => setLanguage(isAz ? 'en' : 'az')}
            >
              {isAz ? 'Switch to English (EN)' : 'Azərbaycan dili (AZ)'}
            </button>
          </div>
        </div>
      </footer>

      <MeshyAssetModal />
      <LaunchWorldModal />
    </div>
  );
}
