import { RngStream } from './rng';

/**
 * Fast, continuous, infinite-domain 2D gradient noise (Perlin-style with quintic fade).
 * Evaluates smoothly across arbitrary negative and positive world coordinates (wx, wz).
 */
export class Noise2 {
  private readonly perm = new Uint8Array(512);
  private readonly gx = new Float32Array(256);
  private readonly gy = new Float32Array(256);

  constructor(rng: RngStream) {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];

    for (let i = 0; i < 256; i++) {
      const a = rng.next() * Math.PI * 2;
      this.gx[i] = Math.cos(a);
      this.gy[i] = Math.sin(a);
    }
  }

  /** Returns smooth continuous noise in roughly [-1, 1]. */
  noise(x: number, y: number): number {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;

    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
    const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);

    const X = xi & 255;
    const Y = yi & 255;

    const aa = this.perm[this.perm[X] + Y];
    const ab = this.perm[this.perm[X] + Y + 1];
    const ba = this.perm[this.perm[X + 1] + Y];
    const bb = this.perm[this.perm[X + 1] + Y + 1];

    const d00 = this.gx[aa] * xf + this.gy[aa] * yf;
    const d10 = this.gx[ba] * (xf - 1) + this.gy[ba] * yf;
    const d01 = this.gx[ab] * xf + this.gy[ab] * (yf - 1);
    const d11 = this.gx[bb] * (xf - 1) + this.gy[bb] * (yf - 1);

    const nx0 = d00 + u * (d10 - d00);
    const nx1 = d01 + u * (d11 - d01);
    return (nx0 + v * (nx1 - nx0)) * 1.41421356;
  }
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function sstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function fbm(
  n: Noise2,
  x: number,
  y: number,
  octaves = 5,
  lacunarity = 2.04,
  gain = 0.5
): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += n.noise(x * freq, y * freq) * amp;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / norm;
}

export function ridged(
  n: Noise2,
  x: number,
  y: number,
  octaves = 4,
  lacunarity = 2.1,
  gain = 0.52
): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let weight = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    let signal = 1 - Math.abs(n.noise(x * freq, y * freq));
    signal *= signal * weight;
    weight = clamp(signal * 1.8, 0.1, 1);
    sum += signal * amp;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return clamp(sum / norm, 0, 1);
}
