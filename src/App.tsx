import { TavernSceneCanvas } from './scene/TavernSceneCanvas';
import { LandingOverlay } from './components/LandingOverlay';
import { MeshyAssetModal } from './components/MeshyAssetModal';

export function App() {
  return (
    <main className="app-root">
      <TavernSceneCanvas />
      <LandingOverlay />
      <MeshyAssetModal />
    </main>
  );
}
