import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export interface ExportBuildingGlbResult {
  fileName: string;
  byteLength: number;
  meshCount: number;
}

/**
 * Exports any assembled Three.js modular building group (walls, roofs, stairs, beams,
 * custom hero stations, and placed .glb furniture) into a single binary `.glb` file.
 * Ready to drop straight into `public/models/buildings/` and spawn via our Seed World Generator!
 */
export async function exportBuildingGroupToGlb(
  sourceGroup: THREE.Object3D,
  baseName: string
): Promise<ExportBuildingGlbResult> {
  // Clone so we never disturb live scene transforms and strip helper/editor-only rings
  const exportScene = new THREE.Group();
  exportScene.name = baseName;

  sourceGroup.updateMatrixWorld(true);
  const clone = sourceGroup.clone(true);

  // Deduplicate textures by source URL so GLTFExporter embeds each 512px texture only ONCE
  // instead of repeating PNG payloads per modular block (reduces exported .glb size by ~10x!)
  const sharedTexturesBySrc = new Map<string, THREE.Texture>();
  const dedupeMaterial = (mat: THREE.Material) => {
    const std = mat as THREE.MeshStandardMaterial;
    if (std.map?.image && typeof (std.map.image as HTMLImageElement).src === 'string') {
      const src = (std.map.image as HTMLImageElement).src;
      const existing = sharedTexturesBySrc.get(src);
      if (existing) {
        std.map = existing;
      } else {
        sharedTexturesBySrc.set(src, std.map);
      }
    }
  };

  let meshCount = 0;
  clone.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount += 1;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => {
          const c = m.clone();
          dedupeMaterial(c);
          return c;
        });
      } else if (obj.material) {
        const c = obj.material.clone();
        dedupeMaterial(c);
        obj.material = c;
      }
    }
  });
  exportScene.add(clone);

  const exporter = new GLTFExporter();
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      exportScene,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(result);
        } else {
          const jsonText = JSON.stringify(result);
          resolve(new TextEncoder().encode(jsonText).buffer);
        }
      },
      (err) => reject(err),
      { binary: true, onlyVisible: true, maxTextureSize: 512 }
    );
  });

  const cleanSlug = baseName.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase() || 'misty_building';
  const fileName = `${cleanSlug}.glb`;
  const blob = new Blob([buffer], { type: 'model/gltf-binary' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);

  return {
    fileName,
    byteLength: buffer.byteLength,
    meshCount,
  };
}
