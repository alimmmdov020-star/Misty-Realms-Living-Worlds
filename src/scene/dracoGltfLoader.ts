import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let sharedDracoLoader: DRACOLoader | null = null;

/**
 * Returns a shared DRACOLoader configured to load decoders from `./draco/` in `public/draco/`.
 */
export function getSharedDracoLoader(): DRACOLoader {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath('./draco/');
  }
  return sharedDracoLoader;
}

/**
 * Creates a GLTFLoader pre-configured with the shared DRACOLoader.
 */
export function createDracoGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getSharedDracoLoader());
  return loader;
}
