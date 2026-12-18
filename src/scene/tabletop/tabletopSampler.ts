/**
 * InfiniteWorldSampler
 * --------------------
 * Deterministic, seed-driven procedural sampler. It can be queried at ANY
 * (x, z) world coordinate in meters â€“ there is no bounding box â€“ which is what
 * lets the DM world extend infinitely beyond the authored region.
 *
 * All values returned are plain numbers (meters or 0..1 densities).
 */

function smooth(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export class InfiniteWorldSampler {
  readonly seed: number;

  constructor(seed: number) {
    this.seed = seed | 0;
  }

  /** Integer lattice hash -> [0, 1) */
  private hash(ix: number, iz: number, channel: number): number {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(this.seed + channel * 1013, 2147483629);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /** Smooth value noise in [0, 1]. */
  valueNoise(x: number, z: number, channel = 0): number {
    const x0 = Math.floor(x);
    const z0 = Math.floor(z);
    const fx = smooth(x - x0);
    const fz = smooth(z - z0);
    const a = this.hash(x0, z0, channel);
    const b = this.hash(x0 + 1, z0, channel);
    const c = this.hash(x0, z0 + 1, channel);
    const d = this.hash(x0 + 1, z0 + 1, channel);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }

  /** Fractal Brownian motion, normalized to [-1, 1]. */
  fbm(x: number, z: number, octaves = 5, channel = 0): number {
    let amp = 0.5;
    let freq = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += (this.valueNoise(x * freq, z * freq, channel + i) * 2 - 1) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return sum / norm;
  }

  /** Ridged multifractal in [0, 1] â€“ used to carve mountain ridges. */
  ridged(x: number, z: number, octaves = 4, channel = 50): number {
    let amp = 0.5;
    let freq = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      const n = 1 - Math.abs(this.valueNoise(x * freq, z * freq, channel + i) * 2 - 1);
      sum += n * n * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.1;
    }
    return sum / norm;
  }

  /** Base rolling-hills terrain height in meters (before DM features). */
  sampleBaseHeight(x: number, z: number): number {
    const continental = this.fbm(x * 0.0035, z * 0.0035, 4, 0);
    const detail = this.fbm(x * 0.018, z * 0.018, 3, 20);
    return 11 + continental * 11 + detail * 2.2;
  }

  /** Forest density 0..1 (clustered groves). */
  sampleForestDensity(x: number, z: number): number {
    const n = this.fbm(x * 0.011, z * 0.011, 3, 80) * 0.5 + 0.5;
    return Math.min(1, Math.max(0, (n - 0.45) * 3.2));
  }

  /** Moisture 0..1 â€“ reserved for biome tinting. */
  sampleMoisture(x: number, z: number): number {
    return this.fbm(x * 0.006, z * 0.006, 3, 120) * 0.5 + 0.5;
  }

  /** Deterministic pseudo-random [0,1) for scatter jitter. */
  random2(ix: number, iz: number, channel = 200): number {
    return this.hash(ix, iz, channel);
  }
}

const samplerCache = new Map<number, InfiniteWorldSampler>();

export function getWorldSampler(seed: number): InfiniteWorldSampler {
  let sampler = samplerCache.get(seed);
  if (!sampler) {
    sampler = new InfiniteWorldSampler(seed);
    samplerCache.set(seed, sampler);
  }
  return sampler;
}

