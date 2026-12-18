import type { WorldArchetypeId } from '../store/useTableSettingsStore';
import { clamp, fbm, Noise2, ridged, sstep } from './noise';
import { normalizeSeed, streamFor } from './rng';

export type ForgeArchetypeId =
  | WorldArchetypeId
  | 'fortress-plateau'
  | 'emerald-valley'
  | 'misty-highlands'
  | 'ashen-wastes'
  | 'frost-peaks';

export interface ForgeArchetypeSpec {
  readonly id: ForgeArchetypeId;
  readonly labelAz: string;
  readonly labelEn: string;
  readonly seaLevel: number;
  readonly maxPeak: number;
  readonly snowAltitude: number;
  readonly rockAltitude: number;
  readonly spawnElevationAboveSea: number;
}

export const FORGE_ARCHETYPES: Record<ForgeArchetypeId, ForgeArchetypeSpec> = {
  'alpine-valley': {
    id: 'alpine-valley',
    labelAz: 'Alp Dərəsi',
    labelEn: 'Alpine Valley',
    seaLevel: 0,
    maxPeak: 148,
    snowAltitude: 82,
    rockAltitude: 46,
    spawnElevationAboveSea: 8.5,
  },
  'coastal-peninsula': {
    id: 'coastal-peninsula',
    labelAz: 'Sahil Yarımadası',
    labelEn: 'Coastal Peninsula',
    seaLevel: 0,
    maxPeak: 112,
    snowAltitude: 78,
    rockAltitude: 42,
    spawnElevationAboveSea: 7.5,
  },
  'twin-river-basin': {
    id: 'twin-river-basin',
    labelAz: 'Qoşa Çay Hövzəsi',
    labelEn: 'Twin-River Basin',
    seaLevel: 0,
    maxPeak: 118,
    snowAltitude: 80,
    rockAltitude: 45,
    spawnElevationAboveSea: 8.0,
  },
  'highland-archipelago': {
    id: 'highland-archipelago',
    labelAz: 'Dağlıq Adalar',
    labelEn: 'Highland Isles',
    seaLevel: 0,
    maxPeak: 126,
    snowAltitude: 76,
    rockAltitude: 40,
    spawnElevationAboveSea: 8.5,
  },
  'fortress-plateau': {
    id: 'fortress-plateau',
    labelAz: 'Qala Yaylası & Kanyon',
    labelEn: 'Fortress Plateau',
    seaLevel: 0,
    maxPeak: 142,
    snowAltitude: 92,
    rockAltitude: 44,
    spawnElevationAboveSea: 11.0,
  },
  'emerald-valley': {
    id: 'emerald-valley',
    labelAz: 'Zümrüd Vadi',
    labelEn: 'Emerald Valley',
    seaLevel: 0,
    maxPeak: 96,
    snowAltitude: 78,
    rockAltitude: 42,
    spawnElevationAboveSea: 7.0,
  },
  'misty-highlands': {
    id: 'misty-highlands',
    labelAz: 'Dumanlı Yaylalar',
    labelEn: 'Misty Highlands',
    seaLevel: 0,
    maxPeak: 128,
    snowAltitude: 80,
    rockAltitude: 40,
    spawnElevationAboveSea: 9.0,
  },
  'ashen-wastes': {
    id: 'ashen-wastes',
    labelAz: 'Kül Çöllüyü',
    labelEn: 'Ashen Wastes',
    seaLevel: -2,
    maxPeak: 110,
    snowAltitude: 99,
    rockAltitude: 30,
    spawnElevationAboveSea: 8.0,
  },
  'frost-peaks': {
    id: 'frost-peaks',
    labelAz: 'Buzlu Zirvələr',
    labelEn: 'Frost Peaks',
    seaLevel: 0,
    maxPeak: 152,
    snowAltitude: 42,
    rockAltitude: 24,
    spawnElevationAboveSea: 10.0,
  },
};

export interface WorldSample {
  /** World elevation in meters (seaLevel = 0) */
  height: number;
  seaLevel: number;
  /** 0..1 river channel intensity */
  riverMask: number;
  /** 0..1 scenic dirt road intensity */
  roadMask: number;
  /** 0..1 moisture & vegetation density */
  moisture: number;
  /** 0..1 shoreline wetness */
  shoreWetness: number;
  /** Normalized 4-channel PBR weights: [grass, forestFloor, cliffRock, snow] */
  weights: [number, number, number, number];
}

/**
 * Pure deterministic, infinite-domain continuous terrain & biome sampler.
 * Any (wx, wz) world coordinate in meters evaluates identically across all chunks,
 * guaranteeing 0 seams and 100% reproducible Minecraft-style infinite chunk streaming.
 */
export class InfiniteWorldSampler {
  readonly seed: string;
  readonly archetype: ForgeArchetypeId;
  readonly spec: ForgeArchetypeSpec;
  readonly spawnHeight: number;

  private readonly continentNoise: Noise2;
  private readonly ridgeNoise: Noise2;
  private readonly detailNoise: Noise2;
  private readonly warpNoise: Noise2;
  private readonly riverNoise: Noise2;
  private readonly moistureNoise: Noise2;
  private readonly roadWarpNoise: Noise2;

  private readonly valleyPhaseA: number;
  private readonly valleyPhaseB: number;
  private readonly valleyDirCos: number;
  private readonly valleyDirSin: number;
  private readonly roadAngleA: number;
  private readonly roadAngleB: number;

  constructor(rawSeed: string, archetype: string = 'alpine-valley') {
    this.seed = normalizeSeed(rawSeed);
    this.archetype = (FORGE_ARCHETYPES[archetype as ForgeArchetypeId]
      ? archetype
      : 'alpine-valley') as ForgeArchetypeId;
    this.spec = FORGE_ARCHETYPES[this.archetype];
    this.spawnHeight = this.spec.seaLevel + this.spec.spawnElevationAboveSea;

    this.continentNoise = new Noise2(streamFor(this.seed, 'continent'));
    this.ridgeNoise = new Noise2(streamFor(this.seed, 'ridge'));
    this.detailNoise = new Noise2(streamFor(this.seed, 'detail'));
    this.warpNoise = new Noise2(streamFor(this.seed, 'warp'));
    this.riverNoise = new Noise2(streamFor(this.seed, 'river'));
    this.moistureNoise = new Noise2(streamFor(this.seed, 'moisture'));
    this.roadWarpNoise = new Noise2(streamFor(this.seed, 'road-warp'));

    const params = streamFor(this.seed, `arch:${this.archetype}`);
    this.valleyPhaseA = params.range(0, Math.PI * 2);
    this.valleyPhaseB = params.range(0, Math.PI * 2);
    const angle = params.range(-0.6, 0.6);
    this.valleyDirCos = Math.cos(angle);
    this.valleyDirSin = Math.sin(angle);
    this.roadAngleA = params.range(-0.35, 0.35);
    this.roadAngleB = this.roadAngleA + Math.PI * 0.5 + params.range(-0.25, 0.25);
  }

  /** Fast height-only evaluation for analytical normals & chunk collision checks. */
  getWaterLevel(): number {
    return this.spec.seaLevel;
  }

  sampleHeight(wx: number, wz: number): number {
    return this.sampleInternal(wx, wz, false).height;
  }

  /** Full sample including biome PBR weights, river mask, road mask & shoreline wetness. */
  sample(wx: number, wz: number): WorldSample {
    return this.sampleInternal(wx, wz, true);
  }

  /** Analytical smooth surface normal directly from continuous height field (0 chunk border seams!). */
  sampleNormal(wx: number, wz: number, eps = 1.6): [number, number, number] {
    const hL = this.sampleHeight(wx - eps, wz);
    const hR = this.sampleHeight(wx + eps, wz);
    const hD = this.sampleHeight(wx, wz - eps);
    const hU = this.sampleHeight(wx, wz + eps);
    const nx = hL - hR;
    const ny = 2 * eps;
    const nz = hD - hU;
    const inv = 1 / Math.hypot(nx, ny, nz);
    return [nx * inv, ny * inv, nz * inv];
  }

  private sampleInternal(wx: number, wz: number, computeWeights: boolean): WorldSample {
    const sea = this.spec.seaLevel;

    // Gentle domain warping so valleys, rivers, and ridges curve organically across km
    const warpX = fbm(this.warpNoise, wx * 0.00085 + 7.1, wz * 0.00085 - 3.4, 3) * 185;
    const warpZ = fbm(this.warpNoise, wx * 0.00085 - 5.2, wz * 0.00085 + 9.7, 3) * 185;
    const px = wx + warpX;
    const pz = wz + warpZ;

    // Continuous macro & micro terrain fields
    const macro = fbm(this.continentNoise, px * 0.00068, pz * 0.00068, 4); // -1..1
    const mid = fbm(this.detailNoise, wx * 0.0032, wz * 0.0032, 4); // -1..1
    const micro = this.detailNoise.noise(wx * 0.015, wz * 0.015); // -1..1
    const rid = ridged(this.ridgeNoise, px * 0.00115, pz * 0.00115, 4); // 0..1

    // Rotated valley coordinates for continuous infinite alpine/basin bands
    const rx = wx * this.valleyDirCos - wz * this.valleyDirSin;
    const rz = wx * this.valleyDirSin + wz * this.valleyDirCos;

    let h = 10;

    if (this.archetype === 'alpine-valley') {
      // Repeating dramatic valleys & soaring alpine ridges extending infinitely
      const valleyWave = Math.sin(rx * 0.0034 + this.valleyPhaseA + Math.sin(rz * 0.0022 + this.valleyPhaseB) * 0.9);
      const valleyMask = sstep(0.18, 0.88, Math.abs(valleyWave));
      const baseFloor = 9 + macro * 14 + mid * 4.5;
      const peaks = Math.pow(rid, 1.35) * this.spec.maxPeak * (0.45 + 0.55 * clamp(macro * 0.5 + 0.55, 0, 1));
      h = baseFloor + valleyMask * peaks + micro * 1.4;
    } else if (this.archetype === 'coastal-peninsula') {
      // Broad scenic peninsulas & coves alternating with open sea channels
      const coast = macro * 0.72 + fbm(this.continentNoise, px * 0.0014 + 12, pz * 0.0014 - 8, 3) * 0.28;
      if (coast < -0.14) {
        h = -22 * Math.pow(clamp((-0.14 - coast) / 0.85, 0, 1), 0.78) + mid * 2.2;
      } else {
        const inland = sstep(-0.14, 0.55, coast);
        const shelf = 4.5 * sstep(-0.14, 0.08, coast);
        const hills = Math.pow(inland, 1.2) * (16 + rid * this.spec.maxPeak * 0.82);
        h = shelf + hills + mid * 4.0 + micro * 1.2;
      }
    } else if (this.archetype === 'twin-river-basin') {
      // Wide fertile floodplains with meandering twin river valleys & perimeter highlands
      const basin = Math.abs(Math.sin(rx * 0.0026 + this.valleyPhaseA));
      const upland = sstep(0.32, 0.92, basin);
      const floodPlain = 6.5 + macro * 9 + mid * 3.0;
      const ridges = upland * (18 + Math.pow(rid, 1.25) * this.spec.maxPeak * 0.78);
      h = floodPlain + ridges + micro * 1.1;
    } else if (this.archetype === 'highland-archipelago') {
      // Dramatic fjord islands & ocean straits continuing endlessly
      const islandField = macro * 0.62 + fbm(this.ridgeNoise, wx * 0.0015 + 3, wz * 0.0015 - 6, 3) * 0.38;
      if (islandField < -0.02) {
        h = -26 * Math.pow(clamp((-0.02 - islandField) / 0.9, 0, 1), 0.75) + mid * 2.5;
      } else {
        const land = sstep(-0.02, 0.62, islandField);
        h = 3.5 + Math.pow(land, 1.15) * (14 + rid * this.spec.maxPeak * 0.88) + mid * 4.2 + micro * 1.2;
      }
    } else {
      // fortress-plateau: Terraced defensive mesas separated by dramatic gorges
      const mesaRaw = clamp(macro * 0.5 + 0.52 + mid * 0.14, 0, 0.999);
      const levels = 4;
      const scaled = mesaRaw * levels;
      const fl = Math.floor(scaled);
      const fr = scaled - fl;
      const terraced = (fl + sstep(0.64, 0.82, fr)) / levels;
      const gorgeField = Math.abs(this.riverNoise.noise(px * 0.0018 + 4.2, pz * 0.0018 - 2.1));
      const gorgeCut = (1 - sstep(0.02, 0.11, gorgeField)) * 34;
      h = 6 + terraced * this.spec.maxPeak * 0.78 + rid * 18 - gorgeCut + micro * 1.1;
    }

    // Continuous meandering river network carved smoothly across chunk boundaries
    // Offset slightly away from (0,0) so a picturesque river passes ~72m beside the Spawn Tavern!
    const distFromOrigin = Math.hypot(wx, wz);
    const riverField = Math.abs(
      fbm(this.riverNoise, (wx + 76) * 0.00145 + warpX * 0.0015, (wz - 42) * 0.00145 + warpZ * 0.0015, 3)
    );
    const riverChannel = 1 - sstep(0.012, 0.052, riverField);
    const riverBank = 1 - sstep(0.045, 0.125, riverField);
    // Keep rivers carved in lowlands/valleys (never slicing through the highest mountain summits)
    const riverEligibility = (1 - sstep(28, 72, h)) * sstep(34, 62, distFromOrigin);
    const riverMask = riverChannel * riverEligibility;

    if (riverBank * riverEligibility > 0.001) {
      const targetBed = sea - 4.2;
      const bankPull = riverBank * riverEligibility * 0.58;
      const bedPull = riverMask * 0.92;
      h = h * (1 - bankPull) + (sea + 2.2) * bankPull;
      h = h * (1 - bedPull) + targetBed * bedPull;
    }

    // Guaranteed scenic open Spawn Valley & flat Meadow Terrace at Chunk (0, 0) for our Meshy Hero Tavern!
    // Inner 26m is perfectly level for the courtyard; gentle meadow apron extends to 118m so mountains
    // frame the horizon dramatically instead of looming right on top of the tavern roof.
    if (distFromOrigin < 126) {
      const flatBlend = 1 - sstep(26, 74, distFromOrigin);
      const valleyOpen = 1 - sstep(58, 122, distFromOrigin);
      const maxNearHeight = this.spawnHeight + 18;
      if (h > maxNearHeight) {
        h = h * (1 - valleyOpen * 0.72) + maxNearHeight * (valleyOpen * 0.72);
      }
      h = h * (1 - flatBlend) + this.spawnHeight * flatBlend;
    }

    // Scenic winding dirt road network radiating from Spawn Tavern (0, 0) across the world
    const roadWiggle1 = fbm(this.roadWarpNoise, wx * 0.0045 + 1.3, wz * 0.0045 - 2.7, 2) * 28;
    const roadWiggle2 = fbm(this.roadWarpNoise, wx * 0.0045 - 6.4, wz * 0.0045 + 5.1, 2) * 28;
    const dRoadA = Math.abs(-wx * Math.sin(this.roadAngleA) + wz * Math.cos(this.roadAngleA) + roadWiggle1);
    const dRoadB = Math.abs(-wx * Math.sin(this.roadAngleB) + wz * Math.cos(this.roadAngleB) + roadWiggle2);
    const roadLine = Math.max(1 - sstep(2.8, 6.2, dRoadA), 1 - sstep(2.6, 5.8, dRoadB));
    const courtyardApron = 1 - sstep(11, 21, distFromOrigin);
    const aboveWater = sstep(sea + 0.6, sea + 2.4, h);
    const roadMask = clamp(Math.max(roadLine * 0.85, courtyardApron * 0.68) * aboveWater, 0, 1);

    if (!computeWeights) {
      return {
        height: h,
        seaLevel: sea,
        riverMask,
        roadMask,
        moisture: 0.5,
        shoreWetness: 0,
        weights: [1, 0, 0, 0],
      };
    }

    // Biome moisture & altitude-driven PolyHaven PBR weights [grass, forestFloor, cliffRock, snow]
    const moisture = clamp(fbm(this.moistureNoise, wx * 0.0018, wz * 0.0018, 3) * 0.5 + 0.52, 0, 1);
    const altNoise = mid * 8.5;

    const snowW = sstep(this.spec.snowAltitude - 12, this.spec.snowAltitude + 18, h + altNoise);
    const rockAltW = sstep(this.spec.rockAltitude - 10, this.spec.rockAltitude + 22, h + altNoise * 0.7) * (1 - snowW * 0.65);
    const forestW = sstep(0.46, 0.76, moisture) * (1 - snowW) * (1 - rockAltW * 0.85) * sstep(sea + 1.2, sea + 8, h);
    const grassW = Math.max(0.05, (1 - snowW) * (1 - rockAltW) * (1 - forestW * 0.75));

    const sum = grassW + forestW + rockAltW + snowW;
    const weights: [number, number, number, number] = [
      grassW / sum,
      forestW / sum,
      rockAltW / sum,
      snowW / sum,
    ];

    const shoreWetness = 1 - sstep(sea - 0.5, sea + 3.2, h);

    return {
      height: h,
      seaLevel: sea,
      riverMask,
      roadMask,
      moisture,
      shoreWetness,
      weights,
    };
  }
}
