/**
 * Deterministic Seed & PRNG System for Misty Realms Infinite World Forge.
 * - Case-insensitive normalized seed strings ("mist-vale-42" === "MIST-VALE-42")
 * - FNV-1a 32-bit hash + Mulberry32 PRNG
 * - Independent named streams derived from (rootSeed, subsystemKey)
 * - Zero Math.random() inside deterministic world generation.
 */

export function normalizeSeed(seed: string | number): string {
  const s = String(seed).trim().toUpperCase();
  return s.length > 0 ? s : 'MIST-VALE-42';
}

export function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class RngStream {
  private readonly nextFloat: () => number;

  constructor(seed: number) {
    this.nextFloat = mulberry32(seed);
  }

  next(): number {
    return this.nextFloat();
  }

  range(a: number, b: number): number {
    return a + (b - a) * this.nextFloat();
  }

  int(a: number, b: number): number {
    return a + Math.floor(this.nextFloat() * (b - a + 1));
  }

  chance(p: number): boolean {
    return this.nextFloat() < p;
  }

  pick<T>(arr: readonly T[]): T {
    return arr[Math.min(arr.length - 1, Math.floor(this.nextFloat() * arr.length))];
  }
}

export function streamFor(seed: string, key: string): RngStream {
  return new RngStream(fnv1a(`${normalizeSeed(seed)}::${key}`));
}

/** Stateless integer-lattice hash in [0, 1). */
export function hash2(seed: number, a: number, b: number): number {
  let h = (seed ^ Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
