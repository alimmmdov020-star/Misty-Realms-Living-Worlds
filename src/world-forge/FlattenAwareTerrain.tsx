import { useEffect, useMemo, type ReactElement } from 'react';
import * as THREE from 'three';
import { applyFlattenPad, padBlendWeight, padBounds, type FlattenPad } from './dmWorldBuilderEngine';
import type { InfiniteWorldSampler } from './worldSampler';

/**
 * Bounded, flatten-aware terrain used by the sandbox view.
 *
 * Production uses InfiniteChunkManager; this component demonstrates the same contract:
 *   final height = sampleFlattenedHeight(base, x, z, pads)
 * Base heights are sampled once per seed; changing pads only re-applies the (few) affected vertices.
 */
interface Palette {
  low: THREE.Color;
  mid: THREE.Color;
  high: THREE.Color;
  rock: THREE.Color;
  shore: THREE.Color;
  plaza: THREE.Color;
  highAt: number;
}

const PALETTES: Record<string, Palette> = {
  'emerald-valley': mk('#4f8a3c', '#6aa34a', '#8fb35c', '#7c776b', '#c9b98a', '#a8976f', 26),
  'misty-highlands': mk('#587a4a', '#74906a', '#9aa58a', '#85857c', '#b8ad8a', '#a89c7c', 40),
  'ashen-wastes': mk('#4a4540', '#625a52', '#7a6f64', '#3c3835', '#6b5f55', '#7d6c5a', 30),
  'frost-peaks': mk('#7d9a8c', '#c4d4d8', '#f2f6f8', '#8f98a0', '#b9c5c8', '#aab3b4', 46),
};

function mk(low: string, mid: string, high: string, rock: string, shore: string, plaza: string, highAt: number): Palette {
  return {
    low: new THREE.Color(low),
    mid: new THREE.Color(mid),
    high: new THREE.Color(high),
    rock: new THREE.Color(rock),
    shore: new THREE.Color(shore),
    plaza: new THREE.Color(plaza),
    highAt,
  };
}

export interface FlattenAwareTerrainProps {
  sampler: InfiniteWorldSampler;
  pads: readonly FlattenPad[];
  archetype: string;
  size?: number;
  segments?: number;
}

export function FlattenAwareTerrain({ sampler, pads, archetype, size = 640, segments = 220 }: FlattenAwareTerrainProps): ReactElement {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, segments, segments);
    g.rotateX(-Math.PI / 2);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  }, [size, segments]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const baseHeights = useMemo(() => {
    const pos = geometry.attributes.position;
    const out = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) out[i] = sampler.sampleHeight(pos.getX(i), pos.getZ(i));
    return out;
  }, [geometry, sampler]);

  useEffect(() => {
    const pos = geometry.attributes.position;
    const colors = geometry.attributes.color;
    const palette = PALETTES[archetype] ?? PALETTES['emerald-valley'];
    const water = sampler.getWaterLevel();
    const bounds = pads.map(padBounds);
    const plazaWeight = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      let h = baseHeights[i];
      let w = 0;
      for (let p = 0; p < pads.length; p++) {
        const b = bounds[p];
        if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
        h = applyFlattenPad(h, x, z, pads[p]);
        w = Math.max(w, padBlendWeight(pads[p], x, z));
      }
      plazaWeight[i] = w;
      pos.setY(i, h);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();

    const normals = geometry.attributes.normal;
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const h = pos.getY(i);
      const slope = 1 - normals.getY(i);
      const t = Math.min(1, Math.max(0, h / palette.highAt));
      if (t < 0.5) c.copy(palette.low).lerp(palette.mid, t * 2);
      else c.copy(palette.mid).lerp(palette.high, (t - 0.5) * 2);
      c.lerp(palette.rock, Math.min(1, Math.max(0, (slope - 0.12) * 4.5)));
      if (h < water + 1) c.lerp(palette.shore, Math.min(1, (water + 1 - h) / 1.2));
      c.lerp(palette.plaza, Math.min(0.55, plazaWeight[i] * 0.55));
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    colors.needsUpdate = true;
  }, [geometry, baseHeights, pads, archetype, sampler]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.96} metalness={0} />
    </mesh>
  );
}
