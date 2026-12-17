import { useEffect } from 'react';
import { HeroTavernSection, StickyNavbar } from './components/LandingOverlay';
import { CardsAndSheetSection } from './components/CardsAndSheetSection';
import { ConceptGalleryModal } from './components/ConceptGalleryModal';
import { TableOneWorkspace } from './components/TableOneWorkspace';
import { TableTwoArenaView } from './components/TableTwoArenaView';
import { BuildingStudioView } from './components/BuildingStudioView';
import { WorldAtlasView } from './components/WorldAtlasView';
import { WorldForgeView } from './components/WorldForgeView';
import { MeshyShowcaseView } from './components/MeshyShowcaseView';
import { useLandingStore } from './store/useLandingStore';
import { initAudio, setAmbience } from './audio/soundEngine';

export function App() {
  const activeView = useLandingStore((s) => s.activeView);

  useEffect(() => {
    initAudio();
  }, []);

  useEffect(() => {
    if (activeView === 'table2-arena') {
      setAmbience('arena');
    } else if (activeView === 'world-forge' || activeView === 'world-atlas') {
      setAmbience('world');
    } else if (activeView === 'meshy-showcase' || activeView === 'building-studio') {
      setAmbience('off');
    } else {
      setAmbience('tavern');
    }
  }, [activeView]);

  if (activeView === 'table1-seat') {
    return <TableOneWorkspace />;
  }

  if (activeView === 'table2-arena') {
    return <TableTwoArenaView />;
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
