import { StickyNavbar } from './components/LandingOverlay';
import { CardsAndSheetSection } from './components/CardsAndSheetSection';
import { MeshyAssetModal } from './components/MeshyAssetModal';
import { ConceptGalleryModal } from './components/ConceptGalleryModal';
import { LaunchWorldModal } from './components/LaunchWorldModal';
import { TableOneWorkspace } from './components/TableOneWorkspace';
import { TavernShellPreviewView } from './components/TavernShellPreviewView';
import { BuildingStudioView } from './components/BuildingStudioView';
import { useLandingStore } from './store/useLandingStore';

export function App() {
  const activeView = useLandingStore((s) => s.activeView);

  if (activeView === 'table1-seat') {
    return <TableOneWorkspace />;
  }

  if (activeView === 'tavern-preview') {
    return <TavernShellPreviewView />;
  }

  if (activeView === 'building-studio') {
    return <BuildingStudioView />;
  }

  return (
    <div id="top" className="page-shell page-shell-clean">
      <StickyNavbar />

      <main className="clean-hub-main">
        {/* Interactive Enchanted Cards & Modular DM Sheet (zero background WebGL for instant mobile & desktop speed) */}
        <CardsAndSheetSection />
      </main>

      <MeshyAssetModal />
      <ConceptGalleryModal />
      <LaunchWorldModal />
    </div>
  );
}
