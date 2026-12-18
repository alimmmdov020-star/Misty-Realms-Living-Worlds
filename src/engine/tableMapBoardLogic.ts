export type MapPinKind = 'pin' | 'hero' | 'enemy' | 'loot' | 'trap';
export type MapBoardTool = 'pin' | 'draw' | 'ping' | 'erase';

export interface TableMapPin {
  id: string;
  /** Normalized horizontal coordinate on map image (0..1) */
  x: number;
  /** Normalized vertical coordinate on map image (0..1) */
  y: number;
  kind: MapPinKind;
  label: string;
  color: string;
}

export interface MapStrokePoint {
  x: number;
  y: number;
}

export interface TableMapStroke {
  id: string;
  color: string;
  width: number;
  points: MapStrokePoint[];
}

export interface PinKindMeta {
  kind: MapPinKind;
  icon: string;
  color: string;
  labelAz: string;
  labelEn: string;
}

export const MAP_PIN_META: Record<MapPinKind, PinKindMeta> = {
  pin: { kind: 'pin', icon: '📍', color: '#f59e0b', labelAz: 'Nöqtə', labelEn: 'Point' },
  hero: { kind: 'hero', icon: '🛡️', color: '#38bdf8', labelAz: 'Qəhrəman', labelEn: 'Hero' },
  enemy: { kind: 'enemy', icon: '⚔️', color: '#ef4444', labelAz: 'Düşmən', labelEn: 'Enemy' },
  loot: { kind: 'loot', icon: '💎', color: '#a855f7', labelAz: 'Xəzinə', labelEn: 'Loot' },
  trap: { kind: 'trap', icon: '🔥', color: '#f97316', labelAz: 'Təhlükə', labelEn: 'Hazard' },
};

export const MAP_DRAW_COLORS = ['#f59e0b', '#ef4444', '#38bdf8', '#f8fafc'] as const;

export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(0.01, Math.min(0.99, value));
}

export function createMapPin(input: {
  id: string;
  x: number;
  y: number;
  kind: MapPinKind;
  label?: string;
}): TableMapPin {
  const meta = MAP_PIN_META[input.kind];
  const trimmed = (input.label ?? '').trim().slice(0, 32);
  return {
    id: input.id,
    x: clampUnit(input.x),
    y: clampUnit(input.y),
    kind: input.kind,
    label: trimmed || meta.labelAz,
    color: meta.color,
  };
}

/**
 * Maps normalized 2D image coordinates (u, v in 0..1) onto a 3D tabletop map plane
 * of given width (X) and depth (Z) centered at (0, 0).
 */
export function normalizedMapToTableLocal(
  u: number,
  v: number,
  planeWidth: number,
  planeDepth: number
): [number, number] {
  const cx = (clampUnit(u) - 0.5) * planeWidth;
  const cz = (clampUnit(v) - 0.5) * planeDepth;
  return [cx, cz];
}

/**
 * Decimates a freehand stroke slightly so consecutive points closer than minDist are skipped.
 */
export function appendStrokePoint(
  points: MapStrokePoint[],
  next: MapStrokePoint,
  minDist = 0.006
): MapStrokePoint[] {
  const clamped = { x: clampUnit(next.x), y: clampUnit(next.y) };
  if (points.length === 0) return [clamped];
  const prev = points[points.length - 1];
  const dx = clamped.x - prev.x;
  const dy = clamped.y - prev.y;
  if (dx * dx + dy * dy < minDist * minDist) {
    return points;
  }
  return [...points, clamped];
}

/**
 * Finds the closest pin within a normalized radius (for erase tool clicks).
 */
export function findNearestPinId(
  pins: TableMapPin[],
  x: number,
  y: number,
  maxDist = 0.055
): string | null {
  let bestId: string | null = null;
  let bestDistSq = maxDist * maxDist;
  for (const pin of pins) {
    const dx = pin.x - x;
    const dy = pin.y - y;
    const dSq = dx * dx + dy * dy;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      bestId = pin.id;
    }
  }
  return bestId;
}

/**
 * Converts normalized stroke points (0..1) into an SVG polyline points string in 0..1000 viewBox space.
 */
export function strokeToSvgPoints(points: MapStrokePoint[]): string {
  return points.map((p) => `${(p.x * 1000).toFixed(1)},${(p.y * 1000).toFixed(1)}`).join(' ');
}
