/**
 * World export → a single downloadable .zip:
 *   world-blueprint.json   seed, archetype, lighting, stylePreset, discovered chunks, POIs, DM props
 *   minimap.png            live Minimap canvas capture (only if provided)
 *   README.txt             human-readable campaign summary, English + Azərbaycan dili
 */
import JSZip from 'jszip';
import type { HybridWorldStylePreset } from '../data/cc0KitCatalog';
import { planChunkDecorations, type PoiKind } from './chunkPopulator';
import type { DmPlacedProp } from './dmSandbox';
import type { InfiniteWorldSampler } from './worldSampler';

export type LightingSnapshot = Readonly<Record<string, number | string | boolean>>;

export interface WorldExportInput {
  seed: string;
  archetype: string;
  stylePreset: HybridWorldStylePreset;
  lighting: LightingSnapshot;
  /** "cx,cz" strings (e.g. InfiniteChunkManager.discovered) or {cx, cz} objects. */
  discoveredChunks: Iterable<string | { cx: number; cz: number }>;
  dmProps: readonly DmPlacedProp[];
  /** PNG data URL, or the live minimap canvas itself. */
  minimap?: string | HTMLCanvasElement | null;
  /** If given, Points of Interest in discovered chunks are listed in the blueprint + README. */
  sampler?: InfiniteWorldSampler;
  campaignName?: string;
  /** Optional DM live gold multiplier & per-NPC quest overrides. */
  dmEconomy?: {
    goldMultiplier: number;
    globalBonusGold: number;
    overrideCount: number;
    overrides: Record<string, { customTitle?: string; customGold?: number; customItemId?: string }>;
  };
  npcCount?: number;
}

export interface BlueprintPoi {
  chunk: { cx: number; cz: number };
  kind: PoiKind;
  name: string;
  variant: 'standard' | 'caravan';
  center: { x: number; y: number; z: number };
  radius: number;
  propCount: number;
}

export interface WorldBlueprint {
  format: 'misty-realms.world-blueprint';
  version: 1;
  exportedAt: string;
  campaignName: string;
  seed: string;
  archetype: string;
  stylePreset: HybridWorldStylePreset;
  lighting: LightingSnapshot;
  chunkSize: 128;
  discoveredChunks: Array<{ cx: number; cz: number }>;
  pointsOfInterest: BlueprintPoi[];
  dmProps: DmPlacedProp[];
  dmEconomy?: WorldExportInput['dmEconomy'];
  npcCount?: number;
}

export interface WorldExportResult {
  blob: Blob;
  filename: string;
  blueprint: WorldBlueprint;
  hasMinimap: boolean;
}

export interface ExportOptions {
  /** Trigger the browser download (default true). */
  download?: boolean;
}

const STYLE_LABEL: Readonly<Record<HybridWorldStylePreset, { en: string; az: string }>> = {
  'stylized-pbr': { en: 'Stylized PBR (Meshy)', az: 'Stilize PBR (Meshy)' },
  'stylized-lowpoly': { en: 'Low-Poly (KayKit)', az: 'Low-Poly (KayKit)' },
  'hybrid-blend': { en: 'Hybrid blend', az: 'Hibrid qarışıq' },
};

const KIND_LABEL: Readonly<Record<PoiKind, { en: string; az: string }>> = {
  HAMLET: { en: 'Hamlet', az: 'Kənd' },
  WATCHTOWER: { en: 'Watchtower', az: 'Gözətçi qülləsi' },
  CAMP: { en: 'Camp', az: 'Düşərgə' },
  HORSE_HERD: { en: 'Wild horse herd', az: 'Vəhşi at sürüsü' },
  ARCANE_SHRINE: { en: 'Arcane shrine', az: 'Sehrli ziyarətgah' },
};

const yieldToBrowser = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function normaliseChunks(input: WorldExportInput['discoveredChunks']): Array<{ cx: number; cz: number }> {
  const seen = new Set<string>();
  const out: Array<{ cx: number; cz: number }> = [];
  for (const item of input) {
    let cx: number;
    let cz: number;
    if (typeof item === 'string') {
      const [a, b] = item.split(',');
      cx = Number(a);
      cz = Number(b);
    } else {
      cx = item.cx;
      cz = item.cz;
    }
    if (!Number.isFinite(cx) || !Number.isFinite(cz)) continue;
    const key = `${cx},${cz}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ cx, cz });
  }
  return out.sort((p, q) => p.cz - q.cz || p.cx - q.cx);
}

export async function buildWorldBlueprint(input: WorldExportInput): Promise<WorldBlueprint> {
  const discoveredChunks = normaliseChunks(input.discoveredChunks);
  const pointsOfInterest: BlueprintPoi[] = [];

  if (input.sampler) {
    let n = 0;
    for (const { cx, cz } of discoveredChunks) {
      const plan = planChunkDecorations(input.sampler, cx, cz, input.stylePreset);
      if (plan.poi) {
        pointsOfInterest.push({
          chunk: { cx, cz },
          kind: plan.poi.kind,
          name: plan.poi.name,
          variant: plan.poi.variant,
          center: plan.poi.center,
          radius: plan.poi.radius,
          propCount: plan.poi.props.length,
        });
      }
      if (++n % 8 === 0) await yieldToBrowser(); // keep the UI responsive on big worlds
    }
  }

  return {
    format: 'misty-realms.world-blueprint',
    version: 1,
    exportedAt: new Date().toISOString(),
    campaignName: input.campaignName ?? `Misty Realms — ${input.seed}`,
    seed: input.seed,
    archetype: input.archetype,
    stylePreset: input.stylePreset,
    lighting: input.lighting,
    chunkSize: 128,
    discoveredChunks,
    pointsOfInterest,
    dmProps: [...input.dmProps],
    dmEconomy: input.dmEconomy,
    npcCount: input.npcCount,
  };
}

export function buildReadme(bp: WorldBlueprint, hasMinimap: boolean): string {
  const style = STYLE_LABEL[bp.stylePreset];
  const lighting = Object.entries(bp.lighting).map(([k, v]) => `${k}=${String(v)}`).join(', ') || '—';
  const poiEn = bp.pointsOfInterest.map(
    (p) => `  - ${p.name} (${KIND_LABEL[p.kind].en}${p.variant === 'caravan' ? ', caravan' : ''}) chunk ${p.chunk.cx},${p.chunk.cz} @ x=${Math.round(p.center.x)} z=${Math.round(p.center.z)}`,
  );
  const poiAz = bp.pointsOfInterest.map(
    (p) => `  - ${p.name} (${KIND_LABEL[p.kind].az}${p.variant === 'caravan' ? ', karvan' : ''}) çank ${p.chunk.cx},${p.chunk.cz} @ x=${Math.round(p.center.x)} z=${Math.round(p.center.z)}`,
  );
  const dmEn = bp.dmProps.map((d) => `  - ${d.brush} at x=${d.x.toFixed(1)} y=${d.y.toFixed(1)} z=${d.z.toFixed(1)}`);
  const dmAz = bp.dmProps.map((d) => `  - ${d.brush}: x=${d.x.toFixed(1)} y=${d.y.toFixed(1)} z=${d.z.toFixed(1)}`);
  const none = ['  (none)'];

  return [
    '==================================================================',
    ' MISTY REALMS: LIVING WORLDS — CAMPAIGN WORLD EXPORT',
    '==================================================================',
    '',
    '[ ENGLISH ]',
    `Campaign:           ${bp.campaignName}`,
    `Exported:           ${bp.exportedAt}`,
    `Seed:               ${bp.seed}`,
    `Archetype:          ${bp.archetype}`,
    `Style preset:       ${style.en}`,
    `Lighting:           ${lighting}`,
    `Discovered chunks:  ${bp.discoveredChunks.length} (each ${bp.chunkSize} m × ${bp.chunkSize} m)`,
    `Points of interest: ${bp.pointsOfInterest.length}`,
    ...(bp.pointsOfInterest.length ? poiEn : none),
    `DM placed props:    ${bp.dmProps.length}`,
    ...(bp.dmProps.length ? dmEn : none),
    '',
    'Files:',
    '  world-blueprint.json  full machine-readable world description',
    hasMinimap ? '  minimap.png           map of the explored area' : '  (minimap.png was not captured)',
    '',
    'To restore: open Misty Realms, enter the same seed and archetype, pick the same style',
    'preset. The world is generated procedurally, so it is identical every time.',
    '',
    '------------------------------------------------------------------',
    '',
    '[ AZƏRBAYCAN ]',
    `Kampaniya:             ${bp.campaignName}`,
    `İxrac tarixi:          ${bp.exportedAt}`,
    `Toxum (seed):          ${bp.seed}`,
    `Arxetip:               ${bp.archetype}`,
    `Üslub:                 ${style.az}`,
    `İşıqlandırma:          ${lighting}`,
    `Kəşf edilmiş çanklar:  ${bp.discoveredChunks.length} (hər biri ${bp.chunkSize} m × ${bp.chunkSize} m)`,
    `Maraqlı məkanlar:      ${bp.pointsOfInterest.length}`,
    ...(bp.pointsOfInterest.length ? poiAz : ['  (yoxdur)']),
    `DM-in qoyduğu obyektlər: ${bp.dmProps.length}`,
    ...(bp.dmProps.length ? dmAz : ['  (yoxdur)']),
    '',
    'Fayllar:',
    '  world-blueprint.json  dünyanın tam maşın-oxunaqlı təsviri',
    hasMinimap ? '  minimap.png           kəşf edilmiş ərazinin xəritəsi' : '  (minimap.png çəkilməyib)',
    '',
    'Bərpa etmək üçün: Misty Realms-i açın, eyni toxumu (seed) və arxetipi daxil edin,',
    'eyni üslub presetini seçin. Dünya prosedur qaydada yaranır, ona görə hər dəfə eynidir.',
    '',
  ].join('\n');
}

function minimapToBase64(minimap: WorldExportInput['minimap']): string | null {
  if (!minimap) return null;
  const dataUrl = typeof minimap === 'string' ? minimap : minimap.toDataURL('image/png');
  const match = /^data:image\/png;base64,(.+)$/.exec(dataUrl);
  return match?.[1] ?? null;
}

function safeFilePart(s: string): string {
  const cleaned = s.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned.slice(0, 40) || 'world';
}

/** Builds the zip and (by default) triggers the browser download. */
export async function exportWorldToZip(input: WorldExportInput, options: ExportOptions = {}): Promise<WorldExportResult> {
  const blueprint = await buildWorldBlueprint(input);
  const minimapBase64 = minimapToBase64(input.minimap);

  const zip = new JSZip();
  zip.file('world-blueprint.json', JSON.stringify(blueprint, null, 2));
  if (minimapBase64) zip.file('minimap.png', minimapBase64, { base64: true });
  zip.file('README.txt', buildReadme(blueprint, minimapBase64 !== null));

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  const filename = `misty-realms-${safeFilePart(input.seed)}-${safeFilePart(input.archetype)}.zip`;

  if (options.download ?? true) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
  return { blob, filename, blueprint, hasMinimap: minimapBase64 !== null };
}
