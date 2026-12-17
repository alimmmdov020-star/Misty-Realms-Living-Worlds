import { HeroTavernSection, StickyNavbar } from './components/LandingOverlay';
import { CardsAndSheetSection } from './components/CardsAndSheetSection';
import { ConceptGalleryModal } from './components/ConceptGalleryModal';
import { TableOneWorkspace } from './components/TableOneWorkspace';
import { BuildingStudioView } from './components/BuildingStudioView';
import { WorldAtlasView } from './components/WorldAtlasView';
import { WorldForgeView } from './components/WorldForgeView';
import { MeshyShowcaseView } from './components/MeshyShowcaseView';
import { useLandingStore } from './store/useLandingStore';

export function App() {
  const activeView = useLandingStore((s) => s.activeView);

  if (activeView === 'table1-seat') {
    return <TableOneWorkspace />;
  }

  if (activeView === 'building-studio') {
    return <BuildingStudioView />;
  }

  if (activeView === 'world-atlas') {
    return <WorldAtlasView />;
  }

  if (activeView === 'world-forge') {
    return <WorldForgeView />;
  }

  if (activeView === 'meshy-showcase') {
    return <MeshyShowcaseView />;
  }

  return (
    <div id="top" className="page-shell page-shell-clean">
      <StickyNavbar />

      <main className="clean-hub-main">
        {/* Live 3D Grand Lobby Tavern Showcase (Exterior Hero + Dressed Interior Shell + 3 Interactive Tables) */}
        <HeroTavernSection />

        {/* Interactive Enchanted Cards & Modular DM Sheet */}
        <CardsAndSheetSection />
      </main>

      <ConceptGalleryModal />
    </div>
  );
}
