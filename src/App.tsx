import { Suspense, lazy, useEffect } from 'react';
import { HeroTavernSection, StickyNavbar } from './components/LandingOverlay';
import { ConceptGalleryModal } from './components/ConceptGalleryModal';
import { RoadmapModal } from './components/RoadmapModal';
import { useLandingStore } from './store/useLandingStore';
import { initAudio, setAmbience } from './audio/soundEngine';

const TableOneWorkspace = lazy(() =>
  import('./components/TableOneWorkspace').then((m) => ({ default: m.TableOneWorkspace })),
);
const TableTwoArenaView = lazy(() =>
  import('./components/TableTwoArenaView').then((m) => ({ default: m.TableTwoArenaView })),
);
const BuildingStudioView = lazy(() =>
  import('./components/BuildingStudioView').then((m) => ({ default: m.BuildingStudioView })),
);
const WorldAtlasView = lazy(() =>
  import('./components/WorldAtlasView').then((m) => ({ default: m.WorldAtlasView })),
);
const WorldForgeView = lazy(() =>
  import('./components/WorldForgeView').then((m) => ({ default: m.WorldForgeView })),
);
const MeshyShowcaseView = lazy(() =>
  import('./components/MeshyShowcaseView').then((m) => ({ default: m.MeshyShowcaseView })),
);

function ViewLoadingFallback() {
  const language = useLandingStore((s) => s.language);
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        background: '#110c09',
        color: '#f0d494',
        fontWeight: 600,
        letterSpacing: '0.04em',
      }}
    >
      {language === 'az' ? 'Misty Realms · Yüklənir...' : 'Misty Realms · Loading...'}
    </div>
  );
}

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
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <TableOneWorkspace />
      </Suspense>
    );
  }

  if (activeView === 'table2-arena') {
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <TableTwoArenaView />
      </Suspense>
    );
  }

  if (activeView === 'building-studio') {
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <BuildingStudioView />
      </Suspense>
    );
  }

  if (activeView === 'world-atlas') {
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <WorldAtlasView />
      </Suspense>
    );
  }

  if (activeView === 'world-forge') {
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <WorldForgeView />
      </Suspense>
    );
  }

  if (activeView === 'meshy-showcase') {
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <MeshyShowcaseView />
      </Suspense>
    );
  }

  return (
    <div id="top" className="page-shell page-shell-clean page-shell-locked">
      <StickyNavbar />

      <main className="clean-hub-main">
        {/* Live 100vh 3D Grand Lobby Tavern Showcase (Exterior Hero + Dressed Interior Shell + 3 Interactive Tables) */}
        <HeroTavernSection />
      </main>

      <ConceptGalleryModal />
      <RoadmapModal />
    </div>
  );
}
