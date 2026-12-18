import * as THREE from 'three';
import {
  ELEMENT_STYLES,
  KIND_LABELS,
  RARITY_STYLES,
  parseTrait,
  type CardElement,
  type CardLanguage,
  type EnchantedSkillCardData,
  type RarityStyle,
  type SkillTriggerType,
} from './cardTypes';

/* ====================================================================== */
/* Public API                                                               */
/* ====================================================================== */

export interface CardTextureHandle {
  readonly texture: THREE.CanvasTexture;
  /** Idempotent. Textures are disposed shortly after the last handle is released. */
  release: () => void;
}

/** Logical design space (1000 × 1438 ≈ 0.146 : 0.21). */
const LW = 1000;
const LH = 1438;
const DISPOSE_DELAY_MS = 2500;

const SERIF = "'Cinzel', 'Trajan Pro', 'Palatino Linotype', 'Book Antiqua', Georgia, serif";
const BODY = "'Palatino Linotype', 'Book Antiqua', Georgia, 'Times New Roman', serif";
const MONO = "'JetBrains Mono', 'SF Mono', Menlo, Consolas, 'Courier New', monospace";

interface CacheEntry {
  texture: THREE.CanvasTexture;
  refs: number;
  timer: ReturnType<typeof setTimeout> | null;
  disposed: boolean;
}

const cache = new Map<string, CacheEntry>();

function pixelWidth(): number {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return dpr >= 2 ? 1280 : 1024;
}

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function configureTexture(texture: THREE.CanvasTexture): void {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
}

function acquire(key: string, create: () => CacheEntry): CardTextureHandle {
  let entry = cache.get(key);
  if (!entry || entry.disposed) {
    entry = create();
    cache.set(key, entry);
  }
  const live = entry;
  if (live.timer !== null) {
    clearTimeout(live.timer);
    live.timer = null;
  }
  live.refs += 1;
  let released = false;
  return {
    texture: live.texture,
    release: () => {
      if (released) return;
      released = true;
      live.refs -= 1;
      if (live.refs <= 0 && live.timer === null) {
        live.timer = setTimeout(() => {
          if (live.refs > 0) return;
          live.disposed = true;
          live.texture.dispose();
          if (cache.get(key) === live) cache.delete(key);
        }, DISPOSE_DELAY_MS);
      }
    },
  };
}

/** Force-dispose every cached texture (scene teardown / hot reload). */
export function disposeAllCardTextures(): void {
  cache.forEach((entry) => {
    if (entry.timer !== null) clearTimeout(entry.timer);
    entry.disposed = true;
    entry.texture.dispose();
  });
  cache.clear();
}

export function acquireCardFrontTexture(
  card: EnchantedSkillCardData,
  lang: CardLanguage,
): CardTextureHandle {
  const W = pixelWidth();
  const key = `front|${W}|${lang}|${JSON.stringify([
    card.id,
    card.rarity,
    card.skillKind,
    card.element,
    card.title,
    card.levelLabel,
    card.description,
    card.diceFormula,
    card.costLabel,
    card.cooldownTurns,
    card.traits,
    card.artUrl,
    card.bound,
  ])}`;
  return acquire(key, () => {
    const canvas = createCanvas(W, Math.round((W * LH) / LW));
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    configureTexture(texture);
    const entry: CacheEntry = { texture, refs: 0, timer: null, disposed: false };
    if (ctx) {
      paintFront(ctx, card, lang, null);
      texture.needsUpdate = true;
      if (card.artUrl) {
        loadImage(card.artUrl)
          .then((img) => {
            if (entry.disposed) return;
            paintFront(ctx, card, lang, img);
            texture.needsUpdate = true;
          })
          .catch(() => {
            /* keep the arcane emblem fallback */
          });
      }
    }
    return entry;
  });
}

export function acquireCardBackTexture(): CardTextureHandle {
  const W = pixelWidth();
  return acquire(`back|${W}`, () => {
    const canvas = createCanvas(W, Math.round((W * LH) / LW));
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    configureTexture(texture);
    if (ctx) paintBack(ctx);
    texture.needsUpdate = true;
    return { texture, refs: 0, timer: null, disposed: false };
  });
}

export function acquireCooldownBadgeTexture(remaining: number, total: number): CardTextureHandle {
  const rem = Math.max(0, Math.round(remaining));
  const tot = Math.max(rem, Math.round(total), 1);
  return acquire(`cd|${rem}|${tot}`, () => {
    const canvas = createCanvas(256, 256);
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    configureTexture(texture);
    if (ctx) paintCooldownBadge(ctx, rem, tot);
    texture.needsUpdate = true;
    return { texture, refs: 0, timer: null, disposed: false };
  });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load card art: ${url}`));
    img.src = url;
  });
}

/* ====================================================================== */
/* Drawing helpers                                                          */
/* ====================================================================== */

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(hex: string, alpha: number): string {
  const c = new THREE.Color(hex);
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${alpha})`;
}

function mix(hexA: string, hexB: string, t: number): string {
  const a = new THREE.Color(hexA);
  const b = new THREE.Color(hexB);
  a.lerp(b, t);
  return `#${a.getHexString()}`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function metalGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rs: RarityStyle,
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, rs.secondary);
  g.addColorStop(0.22, rs.metal);
  g.addColorStop(0.45, mix(rs.primary, '#000000', 0.45));
  g.addColorStop(0.62, rs.secondary);
  g.addColorStop(0.82, rs.primary);
  g.addColorStop(1, mix(rs.metal, '#000000', 0.35));
  return g;
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  startPx: number,
  minPx: number,
  style: string,
  family: string,
): number {
  let size = startPx;
  ctx.font = `${style} ${size}px ${family}`;
  while (size > minPx && ctx.measureText(text).width > maxW) {
    size -= 2;
    ctx.font = `${style} ${size}px ${family}`;
  }
  return size;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const lines: string[] = [];
  let line = '';
  let truncated = false;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width <= maxW || !line) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines) {
        truncated = true;
        line = '';
        break;
      }
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  else if (line) truncated = true;
  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last.replace(/[\s.,;:]+$/, '')}…`;
  }
  return lines;
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, px: number): void {
  ctx.letterSpacing = `${px}px`;
}

/* ---------------------------------------------------------------------- */
/* Element sigils                                                           */
/* ---------------------------------------------------------------------- */

function drawSigil(
  ctx: CanvasRenderingContext2D,
  element: CardElement,
  cx: number,
  cy: number,
  r: number,
  color: string,
  light: string,
): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = r * 0.45;
  const fillGrad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  fillGrad.addColorStop(0, light);
  fillGrad.addColorStop(1, color);
  ctx.fillStyle = fillGrad;
  ctx.strokeStyle = light;

  switch (element) {
    case 'fire': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.bezierCurveTo(cx + r * 0.35, cy - r * 0.55, cx + r * 0.9, cy - r * 0.1, cx + r * 0.6, cy + r * 0.5);
      ctx.bezierCurveTo(cx + r * 0.45, cy + r * 0.98, cx - r * 0.45, cy + r * 0.98, cx - r * 0.6, cy + r * 0.5);
      ctx.bezierCurveTo(cx - r * 0.9, cy - r * 0.05, cx - r * 0.25, cy - r * 0.35, cx, cy - r);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,248,220,0.85)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.2);
      ctx.bezierCurveTo(cx + r * 0.3, cy + r * 0.1, cx + r * 0.36, cy + r * 0.5, cx, cy + r * 0.7);
      ctx.bezierCurveTo(cx - r * 0.36, cy + r * 0.5, cx - r * 0.3, cy + r * 0.1, cx, cy - r * 0.2);
      ctx.fill();
      break;
    }
    case 'frost': {
      ctx.lineWidth = r * 0.08;
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((k * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        for (const f of [0.5, 0.78]) {
          ctx.moveTo(0, -r * f);
          ctx.lineTo(r * 0.24, -r * (f + 0.17));
          ctx.moveTo(0, -r * f);
          ctx.lineTo(-r * 0.24, -r * (f + 0.17));
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'shadow': {
      const phi = 0.94;
      ctx.beginPath();
      ctx.arc(cx - r * 0.12, cy, r, phi, Math.PI * 2 - phi, false);
      ctx.arc(cx - r * 0.12 + r * 0.45, cy, r * 0.82, -1.4, 1.4, true);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = light;
      for (const [dx, dy, s] of [
        [0.55, -0.45, 0.06],
        [0.78, 0.1, 0.045],
        [0.45, 0.5, 0.05],
      ] as const) {
        ctx.beginPath();
        ctx.arc(cx + r * dx, cy + r * dy, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'nature': {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.1, cy + r);
      ctx.bezierCurveTo(cx - r * 1.1, cy + r * 0.2, cx - r * 0.4, cy - r * 0.9, cx + r * 0.7, cy - r * 0.95);
      ctx.bezierCurveTo(cx + r * 1.0, cy - r * 0.1, cx + r * 0.5, cy + r * 0.8, cx - r * 0.1, cy + r);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(8,40,16,0.65)';
      ctx.lineWidth = r * 0.06;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.1, cy + r);
      ctx.quadraticCurveTo(cx + r * 0.1, cy, cx + r * 0.7, cy - r * 0.95);
      for (const f of [0.25, 0.5, 0.75]) {
        const px = cx - r * 0.1 + (r * 0.8) * f * 0.9;
        const py = cy + r - r * 1.95 * f;
        ctx.moveTo(px, py);
        ctx.lineTo(px + r * 0.28, py + r * 0.12);
        ctx.moveTo(px, py);
        ctx.lineTo(px - r * 0.28, py - r * 0.05);
      }
      ctx.stroke();
      break;
    }
    case 'steel': {
      for (const ang of [-0.62, 0.62]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.11, -r * 0.82);
        ctx.lineTo(r * 0.11, r * 0.3);
        ctx.lineTo(-r * 0.11, r * 0.3);
        ctx.lineTo(-r * 0.11, -r * 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-r * 0.36, r * 0.3, r * 0.72, r * 0.09);
        ctx.fillRect(-r * 0.05, r * 0.39, r * 0.1, r * 0.34);
        ctx.beginPath();
        ctx.arc(0, r * 0.78, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'holy': {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI * 2) / 16;
        const long = k % 2 === 0;
        const r0 = r * 0.5;
        const r1 = long ? r : r * 0.74;
        const half = 0.07;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - half) * r0, cy + Math.sin(a - half) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a + half) * r0, cy + Math.sin(a + half) * r0);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'arcane':
    default: {
      for (const rot of [0, Math.PI / 4]) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = rot + (k * Math.PI) / 2 - Math.PI / 4;
          const px = cx + Math.cos(a) * r * 1.05;
          const py = cy + Math.sin(a) * r * 1.05;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.globalAlpha = 0.9;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(12,4,30,0.88)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.58, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(12,4,30,0.9)';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/** A tiny pseudo-rune glyph (decorative). */
function drawRune(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rng: () => number,
): void {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x, y + size);
  const n = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const yy = y - size + rng() * size * 1.6;
    const dir = rng() > 0.5 ? 1 : -1;
    ctx.moveTo(x, yy);
    ctx.lineTo(x + dir * size * (0.4 + rng() * 0.5), yy + (rng() - 0.3) * size * 0.9);
  }
  ctx.stroke();
}

/* ---------------------------------------------------------------------- */
/* Front painting                                                           */
/* ---------------------------------------------------------------------- */

const ART = { x: 84, y: 176, w: 832, h: 600 };

function paintFront(
  ctx: CanvasRenderingContext2D,
  card: EnchantedSkillCardData,
  lang: CardLanguage,
  art: HTMLImageElement | null,
): void {
  const S = ctx.canvas.width / LW;
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.clearRect(0, 0, LW, LH);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  setLetterSpacing(ctx, 0);

  const rs = RARITY_STYLES[card.rarity];
  const es = ELEMENT_STYLES[card.element];
  const rng = mulberry32(hashString(card.id));
  const up = (s: string): string => s.toLocaleUpperCase(lang === 'az' ? 'az' : 'en');

  paintCardBackground(ctx, rs, es.deep, rng);
  paintArtWindow(ctx, card, rs, art, rng);
  paintTitleRibbon(ctx, card.title[lang], rs, card.rarity);
  paintFormulaPill(ctx, card, lang, up);
  paintDescription(ctx, card.description[lang], rs);
  paintTraits(ctx, card.traits, rs, up);
  paintLevelBadge(ctx, card, lang, rs, up);
  paintCostCrystal(ctx, card.costLabel, es.color, es.deep, es.light, rs, up);
  paintKindGem(ctx, card.skillKind, card.cooldownTurns, lang, rs, up);
  paintFrame(ctx, rs, card.rarity, rng);
}

function paintCardBackground(
  ctx: CanvasRenderingContext2D,
  rs: RarityStyle,
  elementDeep: string,
  rng: () => number,
): void {
  const g = ctx.createLinearGradient(0, 0, 0, LH);
  g.addColorStop(0, mix(rs.dark, elementDeep, 0.35));
  g.addColorStop(0.55, rs.dark);
  g.addColorStop(1, '#07050a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LW, LH);

  // parchment-like mottling
  for (let i = 0; i < 70; i++) {
    const x = rng() * LW;
    const y = rng() * LH;
    const r = 40 + rng() * 160;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rgba(rs.primary, 0.05 + rng() * 0.035));
    rg.addColorStop(1, rgba(rs.primary, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // fine grain
  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(rng() * LW, rng() * LH, 1.6, 1.6);
  }
  // inner vignette
  const v = ctx.createRadialGradient(LW / 2, LH / 2, LH * 0.25, LW / 2, LH / 2, LH * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, LW, LH);
}

function paintArtWindow(
  ctx: CanvasRenderingContext2D,
  card: EnchantedSkillCardData,
  rs: RarityStyle,
  art: HTMLImageElement | null,
  rng: () => number,
): void {
  const { x, y, w, h } = ART;
  const es = ELEMENT_STYLES[card.element];

  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, x, y, w, h, 20);
  ctx.clip();

  if (art && art.naturalWidth > 0) {
    const scale = Math.max(w / art.naturalWidth, h / art.naturalHeight);
    const dw = art.naturalWidth * scale;
    const dh = art.naturalHeight * scale;
    ctx.drawImage(art, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  } else {
    paintArcaneEmblem(ctx, card, rs, rng);
  }

  // depth: inner shadow + glass reflection
  const inner = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.3, x + w / 2, y + h / 2, h * 0.85);
  inner.addColorStop(0, 'rgba(0,0,0,0)');
  inner.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = inner;
  ctx.fillRect(x, y, w, h);
  const bottom = ctx.createLinearGradient(0, y + h - 140, 0, y + h);
  bottom.addColorStop(0, 'rgba(0,0,0,0)');
  bottom.addColorStop(1, rgba(es.deep, 0.75));
  ctx.fillStyle = bottom;
  ctx.fillRect(x, y + h - 140, w, 140);
  const gloss = ctx.createLinearGradient(x, y, x + w, y + h);
  gloss.addColorStop(0, 'rgba(255,255,255,0.12)');
  gloss.addColorStop(0.4, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // ornate frame
  ctx.save();
  ctx.lineWidth = 14;
  ctx.strokeStyle = metalGradient(ctx, x, y, x + w, y + h, rs);
  ctx.beginPath();
  roundRectPath(ctx, x - 5, y - 5, w + 10, h + 10, 24);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath();
  roundRectPath(ctx, x - 13, y - 13, w + 26, h + 26, 30);
  ctx.stroke();
  ctx.beginPath();
  roundRectPath(ctx, x + 3, y + 3, w - 6, h - 6, 17);
  ctx.stroke();
  // corner studs
  for (const [sx, sy] of [
    [x - 5, y - 5],
    [x + w + 5, y - 5],
    [x - 5, y + h + 5],
    [x + w + 5, y + h + 5],
  ] as const) {
    ctx.fillStyle = metalGradient(ctx, sx - 12, sy - 12, sx + 12, sy + 12, rs);
    ctx.beginPath();
    ctx.arc(sx, sy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rs.glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintArcaneEmblem(
  ctx: CanvasRenderingContext2D,
  card: EnchantedSkillCardData,
  rs: RarityStyle,
  rng: () => number,
): void {
  const { x, y, w, h } = ART;
  const es = ELEMENT_STYLES[card.element];
  const cx = x + w / 2;
  const cy = y + h / 2 - 6;

  const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, w * 0.62);
  bg.addColorStop(0, mix(es.color, es.deep, 0.45));
  bg.addColorStop(0.55, es.deep);
  bg.addColorStop(1, '#05030a');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // star field / motes
  for (let i = 0; i < 160; i++) {
    const sx = x + rng() * w;
    const sy = y + rng() * h;
    ctx.fillStyle = rgba(es.light, 0.12 + rng() * 0.5);
    ctx.beginPath();
    ctx.arc(sx, sy, 0.8 + rng() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // concentric rune rings
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = rgba(es.light, 0.5);
  for (const [rad, lw, dash] of [
    [268, 3, 0],
    [232, 2, 6],
    [172, 2.5, 0],
  ] as const) {
    ctx.lineWidth = lw;
    ctx.setLineDash(dash ? [dash, dash * 1.6] : []);
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // tick marks
  ctx.lineWidth = 2;
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    const long = k % 6 === 0;
    const r0 = 268;
    const r1 = long ? 286 : 277;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }

  // rune glyph ring
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(es.light, 0.75);
  const glyphs = 24;
  for (let k = 0; k < glyphs; k++) {
    const a = (k / glyphs) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.translate(0, -202);
    drawRune(ctx, 0, 0, 13, rng);
    ctx.restore();
  }

  // interlaced stars
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = rgba(rs.secondary, 0.55);
  const pts = card.rarity === 'mythic' || card.rarity === 'legendary' ? 12 : 8;
  for (const rot of [0, Math.PI / pts]) {
    ctx.beginPath();
    for (let k = 0; k <= pts; k++) {
      const a = rot + (k / pts) * Math.PI * 2;
      const px = Math.cos(a) * 172;
      const py = Math.sin(a) * 172;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // radiating rays for the highest rarities
  if (card.rarity === 'legendary' || card.rarity === 'mythic') {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * 340, Math.sin(a) * 340);
      grad.addColorStop(0, rgba(rs.glow, 0.28));
      grad.addColorStop(1, rgba(rs.glow, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.05) * 340, Math.sin(a - 0.05) * 340);
      ctx.lineTo(Math.cos(a + 0.05) * 340, Math.sin(a + 0.05) * 340);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // central glow + sigil
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 150);
  halo.addColorStop(0, rgba(es.color, 0.55));
  halo.addColorStop(1, rgba(es.color, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 160, cy - 160, 320, 320);
  drawSigil(ctx, card.element, cx, cy, 118, es.color, es.light);
}

function paintTitleRibbon(
  ctx: CanvasRenderingContext2D,
  title: string,
  rs: RarityStyle,
  rarity: EnchantedSkillCardData['rarity'],
): void {
  const cy = 806;
  const bodyH = 92;
  const bx = 112;
  const bw = LW - 224;
  const top = cy - bodyH / 2;

  // folded tails
  for (const side of [-1, 1] as const) {
    const edge = side < 0 ? 56 : LW - 56;
    const inner = side < 0 ? bx + 10 : bx + bw - 10;
    ctx.beginPath();
    ctx.moveTo(edge, top + 16);
    ctx.lineTo(inner, top + 16);
    ctx.lineTo(inner, top + bodyH + 16);
    ctx.lineTo(edge, top + bodyH + 16);
    ctx.lineTo(edge + (side < 0 ? 34 : -34), cy + 16);
    ctx.closePath();
    const tg = ctx.createLinearGradient(0, top, 0, top + bodyH + 16);
    tg.addColorStop(0, mix(rs.primary, '#000000', 0.55));
    tg.addColorStop(1, mix(rs.primary, '#000000', 0.8));
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.strokeStyle = rgba(rs.metal, 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // main body
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  roundRectPath(ctx, bx, top, bw, bodyH, 12);
  const bg = ctx.createLinearGradient(0, top, 0, top + bodyH);
  bg.addColorStop(0, mix(rs.primary, '#ffffff', 0.08));
  bg.addColorStop(0.5, mix(rs.primary, '#000000', 0.35));
  bg.addColorStop(1, mix(rs.primary, '#000000', 0.65));
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = metalGradient(ctx, bx, top, bx + bw, top + bodyH, rs);
  ctx.beginPath();
  roundRectPath(ctx, bx, top, bw, bodyH, 12);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  roundRectPath(ctx, bx + 9, top + 9, bw - 18, bodyH - 18, 7);
  ctx.stroke();

  // embossed title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const size = fitFont(ctx, title, bw - 90, 54, 28, '700', SERIF);
  void size;
  setLetterSpacing(ctx, 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillText(title, LW / 2 + 2.5, cy + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillText(title, LW / 2 - 1.2, cy - 1.5);
  const tg = ctx.createLinearGradient(0, cy - 26, 0, cy + 26);
  const hi = rarity === 'common' || rarity === 'uncommon' ? '#f6f1e2' : '#fff4cf';
  tg.addColorStop(0, hi);
  tg.addColorStop(1, mix(rs.secondary, '#ffffff', 0.2));
  ctx.fillStyle = tg;
  ctx.fillText(title, LW / 2, cy + 1);
  setLetterSpacing(ctx, 0);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function paintFormulaPill(
  ctx: CanvasRenderingContext2D,
  card: EnchantedSkillCardData,
  lang: CardLanguage,
  up: (s: string) => string,
): void {
  const rs = RARITY_STYLES[card.rarity];
  const es = ELEMENT_STYLES[card.element];
  const px = 120;
  const pw = LW - 240;
  const py = 884;
  const ph = 86;

  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, px, py, pw, ph, ph / 2);
  const g = ctx.createLinearGradient(0, py, 0, py + ph);
  g.addColorStop(0, 'rgba(10,8,18,0.92)');
  g.addColorStop(1, 'rgba(24,18,38,0.92)');
  ctx.fillStyle = g;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = metalGradient(ctx, px, py, px + pw, py + ph, rs);
  ctx.beginPath();
  roundRectPath(ctx, px, py, pw, ph, ph / 2);
  ctx.stroke();

  // d20 icon
  const ix = px + 58;
  const iy = py + ph / 2;
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const rx = ix + Math.cos(a) * 30;
    const ry = iy + Math.sin(a) * 30;
    if (k === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  const ig = ctx.createLinearGradient(ix, iy - 30, ix, iy + 30);
  ig.addColorStop(0, es.light);
  ig.addColorStop(1, es.color);
  ctx.fillStyle = ig;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 - Math.PI / 2;
    const rx = ix + Math.cos(a) * 17;
    const ry = iy + Math.sin(a) * 17;
    if (k === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const elementLabel = es.label[lang];
  const kindFallback =
    card.skillKind === 'passive'
      ? lang === 'az'
        ? 'Daimi təsir'
        : 'Permanent effect'
      : lang === 'az'
        ? 'Xüsusi təsir'
        : 'Special effect';
  const main = card.diceFormula ? card.diceFormula.replace(/\s+/g, ' ').trim() : kindFallback;
  const sep = '  ·  ';
  const maxW = pw - 170;
  const fam = card.diceFormula ? MONO : BODY;
  const style = card.diceFormula ? '700' : 'italic 600';
  let size = 44;
  ctx.font = `${style} ${size}px ${fam}`;
  const elemSize = (s: number): number => Math.round(s * 0.84);
  const measure = (s: number): number => {
    ctx.font = `${style} ${s}px ${fam}`;
    const a = ctx.measureText(main + sep).width;
    ctx.font = `700 ${elemSize(s)}px ${SERIF}`;
    return a + ctx.measureText(up(elementLabel)).width;
  };
  while (size > 24 && measure(size) > maxW) size -= 2;
  ctx.font = `${style} ${size}px ${fam}`;
  const wMain = ctx.measureText(main + sep).width;
  ctx.font = `700 ${elemSize(size)}px ${SERIF}`;
  const wElem = ctx.measureText(up(elementLabel)).width;
  const total = wMain + wElem;
  const startX = px + 110 + (maxW - total) / 2 + 30;
  ctx.textAlign = 'left';
  ctx.font = `${style} ${size}px ${fam}`;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillText(main + sep, startX + 2, py + ph / 2 + 3);
  ctx.fillStyle = '#fbf4dd';
  ctx.fillText(main + sep, startX, py + ph / 2 + 1);
  ctx.font = `700 ${elemSize(size)}px ${SERIF}`;
  ctx.fillStyle = es.color;
  ctx.shadowColor = es.color;
  ctx.shadowBlur = 10;
  ctx.fillText(up(elementLabel), startX + wMain, py + ph / 2 + 1);
  ctx.shadowBlur = 0;
  ctx.textBaseline = 'alphabetic';
}

function paintDescription(ctx: CanvasRenderingContext2D, text: string, rs: RarityStyle): void {
  const x = 84;
  const y = 1000;
  const w = LW - 168;
  const h = 214;
  ctx.beginPath();
  roundRectPath(ctx, x, y, w, h, 18);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(255,244,214,0.09)');
  g.addColorStop(1, 'rgba(255,244,214,0.03)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = rgba(rs.metal, 0.5);
  ctx.stroke();

  ctx.fillStyle = '#efe4c8';
  ctx.textAlign = 'left';
  ctx.font = `italic 600 35px ${BODY}`;
  const lines = wrapText(ctx, text, w - 56, 4);
  const lh = 46;
  const startY = y + (h - lines.length * lh) / 2 + 34;
  lines.forEach((line, i) => {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(line, x + 28 + 1.5, startY + i * lh + 2);
    ctx.fillStyle = '#efe4c8';
    ctx.fillText(line, x + 28, startY + i * lh);
  });
}

function paintTraits(
  ctx: CanvasRenderingContext2D,
  traits: string[],
  rs: RarityStyle,
  up: (s: string) => string,
): void {
  if (traits.length === 0) return;
  const cy = 1262;
  const chipH = 50;
  const gap = 12;
  const maxW = LW - 150;
  ctx.font = `700 25px ${SERIF}`;
  setLetterSpacing(ctx, 1);
  const parsed = traits.map(parseTrait);
  const chips: { text: string; w: number; dm: boolean }[] = [];
  let total = 0;
  for (let i = 0; i < parsed.length; i++) {
    const label = up(parsed[i].label);
    const w = Math.min(ctx.measureText(label).width + 56, 300);
    const remaining = parsed.length - i - 1;
    const reserve = remaining > 0 ? 90 : 0;
    if (total + w + (chips.length ? gap : 0) + reserve > maxW && chips.length > 0) {
      const more = `+${parsed.length - i}`;
      const mw = ctx.measureText(more).width + 40;
      chips.push({ text: more, w: mw, dm: false });
      total += mw + gap;
      break;
    }
    chips.push({ text: label, w, dm: parsed[i].source === 'dm' });
    total += w + (chips.length > 1 ? gap : 0);
  }
  let x = (LW - (chips.reduce((a, c) => a + c.w, 0) + gap * (chips.length - 1))) / 2;
  const top = cy - chipH / 2;
  for (const chip of chips) {
    ctx.beginPath();
    roundRectPath(ctx, x, top, chip.w, chipH, chipH / 2);
    ctx.fillStyle = chip.dm ? 'rgba(60,20,100,0.85)' : 'rgba(12,10,20,0.85)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = chip.dm ? '#b57cff' : rgba(rs.metal, 0.9);
    ctx.stroke();
    ctx.fillStyle = chip.dm ? '#b57cff' : rs.glow;
    ctx.beginPath();
    ctx.moveTo(x + 22, cy - 6);
    ctx.lineTo(x + 28, cy);
    ctx.lineTo(x + 22, cy + 6);
    ctx.lineTo(x + 16, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f1ead6';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 34, top, chip.w - 40, chipH);
    ctx.clip();
    ctx.fillText(chip.text, x + 38, cy + 1.5);
    ctx.restore();
    x += chip.w + gap;
  }
  setLetterSpacing(ctx, 0);
  ctx.textBaseline = 'alphabetic';
}

function paintLevelBadge(
  ctx: CanvasRenderingContext2D,
  card: EnchantedSkillCardData,
  lang: CardLanguage,
  rs: RarityStyle,
  up: (s: string) => string,
): void {
  const cy = 1362;
  const text = up(card.levelLabel[lang]);
  ctx.font = `700 29px ${SERIF}`;
  setLetterSpacing(ctx, 2);
  const size = fitFont(ctx, text, 440, 29, 18, '700', SERIF);
  void size;
  const tw = ctx.measureText(text).width;
  const w = Math.max(250, tw + 120);
  const x = (LW - w) / 2;
  const h = 62;
  const top = cy - h / 2;

  ctx.beginPath();
  roundRectPath(ctx, x, top, w, h, h / 2);
  const g = ctx.createLinearGradient(0, top, 0, top + h);
  g.addColorStop(0, mix(rs.primary, '#000000', 0.25));
  g.addColorStop(1, mix(rs.primary, '#000000', 0.7));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = metalGradient(ctx, x, top, x + w, top + h, rs);
  ctx.stroke();

  // side diamonds
  for (const dx of [x - 34, x + w + 34]) {
    ctx.fillStyle = metalGradient(ctx, dx - 14, cy - 14, dx + 14, cy + 14, rs);
    ctx.beginPath();
    ctx.moveTo(dx, cy - 16);
    ctx.lineTo(dx + 14, cy);
    ctx.lineTo(dx, cy + 16);
    ctx.lineTo(dx - 14, cy);
    ctx.closePath();
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillText(text, LW / 2 + 2, cy + 3);
  ctx.fillStyle = '#fff1c6';
  ctx.fillText(text, LW / 2, cy + 1);
  setLetterSpacing(ctx, 0);

  if (card.bound) {
    // padlock (soulbound)
    const lx = 104;
    ctx.fillStyle = metalGradient(ctx, lx - 22, cy - 18, lx + 22, cy + 24, rs);
    ctx.beginPath();
    roundRectPath(ctx, lx - 20, cy - 4, 40, 32, 6);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = rs.metal;
    ctx.beginPath();
    ctx.arc(lx, cy - 6, 12, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.beginPath();
    ctx.arc(lx, cy + 10, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function paintCostCrystal(
  ctx: CanvasRenderingContext2D,
  costLabel: string | undefined,
  color: string,
  deep: string,
  light: string,
  rs: RarityStyle,
  up: (s: string) => string,
): void {
  const cx = 112;
  const cy = 118;
  const r = 70;
  const match = costLabel ? /^\s*(\d+)\s*(.*)$/.exec(costLabel) : null;
  const big = match ? match[1] : costLabel ? costLabel.slice(0, 4) : '—';
  const unit = match ? match[2] : '';

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 26;
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(cx - 18, cy - 24, 4, cx, cy, r);
  g.addColorStop(0, light);
  g.addColorStop(0.35, color);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  // facets
  ctx.save();
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - r * 0.2);
  ctx.lineTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.2, cy - r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = metalGradient(ctx, cx - r, cy - r, cx + r, cy + r, rs);
  ctx.stroke();
  ctx.lineJoin = 'miter';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const size = fitFont(ctx, big, 86, big.length > 2 ? 40 : 74, 24, '800', SERIF);
  void size;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillText(big, cx + 2.5, cy + 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(big, cx, cy + 2);

  if (unit) {
    const label = up(unit).slice(0, 9);
    ctx.font = `700 22px ${SERIF}`;
    setLetterSpacing(ctx, 2);
    const lw = ctx.measureText(label).width + 28;
    ctx.beginPath();
    roundRectPath(ctx, cx - lw / 2, cy + r - 8, lw, 34, 17);
    ctx.fillStyle = 'rgba(8,6,16,0.92)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = rgba(rs.metal, 0.95);
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.fillText(label, cx, cy + r + 10);
    setLetterSpacing(ctx, 0);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

const KIND_COLORS: Record<SkillTriggerType, { a: string; b: string; c: string }> = {
  active: { a: '#ffd9a0', b: '#e0562a', c: '#4a1208' },
  passive: { a: '#c8ffe2', b: '#2fae82', c: '#08332a' },
  reaction: { a: '#e8d4ff', b: '#8a56e0', c: '#24104a' },
};

function paintKindGem(
  ctx: CanvasRenderingContext2D,
  kind: SkillTriggerType,
  cooldown: number | undefined,
  lang: CardLanguage,
  rs: RarityStyle,
  up: (s: string) => string,
): void {
  const cx = LW - 112;
  const cy = 118;
  const r = 66;
  const kc = KIND_COLORS[kind];

  ctx.save();
  ctx.shadowColor = kc.b;
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(cx - 16, cy - 22, 4, cx, cy, r);
  g.addColorStop(0, kc.a);
  g.addColorStop(0.45, kc.b);
  g.addColorStop(1, kc.c);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 9;
  ctx.strokeStyle = metalGradient(ctx, cx - r, cy - r, cx + r, cy + r, rs);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 14, 0, Math.PI * 2);
  ctx.stroke();

  // icon
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = '#fffaf0';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (kind === 'active') {
    ctx.beginPath();
    ctx.moveTo(10, -38);
    ctx.lineTo(-20, 4);
    ctx.lineTo(-2, 4);
    ctx.lineTo(-10, 38);
    ctx.lineTo(22, -8);
    ctx.lineTo(3, -8);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'passive') {
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.lineTo(30, -26);
    ctx.lineTo(28, 6);
    ctx.quadraticCurveTo(24, 28, 0, 40);
    ctx.quadraticCurveTo(-24, 28, -28, 6);
    ctx.lineTo(-30, -26);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = kc.b;
    ctx.beginPath();
    ctx.arc(0, -2, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, 0, 25, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 25, Math.PI * 0.05, Math.PI * 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, -30);
    ctx.lineTo(30, -16);
    ctx.lineTo(10, -14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, 30);
    ctx.lineTo(-30, 16);
    ctx.lineTo(-10, 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // label plate
  const label = up(KIND_LABELS[kind][lang]);
  ctx.font = `700 22px ${SERIF}`;
  setLetterSpacing(ctx, 2);
  const lw = ctx.measureText(label).width + 30;
  ctx.beginPath();
  roundRectPath(ctx, cx - lw / 2, cy + r - 6, lw, 34, 17);
  ctx.fillStyle = 'rgba(8,6,16,0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = rgba(rs.metal, 0.95);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = kc.a;
  ctx.fillText(label, cx, cy + r + 12);
  setLetterSpacing(ctx, 0);

  // cooldown badge (hourglass + turns)
  if (cooldown !== undefined && cooldown > 0) {
    const bx = cx - r + 6;
    const by = cy - r + 8;
    ctx.beginPath();
    ctx.arc(bx, by, 28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,18,34,0.95)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#7fd4ff';
    ctx.stroke();
    ctx.fillStyle = '#e6f8ff';
    ctx.font = `800 34px ${SERIF}`;
    ctx.fillText(String(cooldown), bx, by + 2);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function paintFrame(
  ctx: CanvasRenderingContext2D,
  rs: RarityStyle,
  rarity: EnchantedSkillCardData['rarity'],
  rng: () => number,
): void {
  const inset = 34;
  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, 0, 0, LW, LH, 54);
  roundRectPath(ctx, inset, inset, LW - inset * 2, LH - inset * 2, 22);
  ctx.clip('evenodd');
  ctx.fillStyle = metalGradient(ctx, 0, 0, LW, LH, rs);
  ctx.fillRect(0, 0, LW, LH);
  // brushed metal streaks
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)';
    const horizontal = rng() > 0.5;
    if (horizontal) ctx.fillRect(rng() * LW, rng() < 0.5 ? rng() * inset : LH - rng() * inset, 60 + rng() * 140, 1.4);
    else ctx.fillRect(rng() < 0.5 ? rng() * inset : LW - rng() * inset, rng() * LH, 1.4, 60 + rng() * 140);
  }
  ctx.restore();

  // engraved centre groove + bevel highlights
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  roundRectPath(ctx, 17, 17, LW - 34, LH - 34, 38);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  roundRectPath(ctx, 3, 3, LW - 6, LH - 6, 51);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  roundRectPath(ctx, inset, inset, LW - inset * 2, LH - inset * 2, 22);
  ctx.stroke();
  // inner fine gilt line
  ctx.strokeStyle = rgba(rs.secondary, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  roundRectPath(ctx, inset + 12, inset + 12, LW - (inset + 12) * 2, LH - (inset + 12) * 2, 14);
  ctx.stroke();

  // engraved rune ticks in the groove
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  const tickEvery = rarity === 'common' ? 56 : 32;
  for (let x = 90; x < LW - 80; x += tickEvery) {
    ctx.fillRect(x, 14.5, 7, 6);
    ctx.fillRect(x, LH - 20.5, 7, 6);
  }
  for (let y = 90; y < LH - 80; y += tickEvery) {
    ctx.fillRect(14.5, y, 6, 7);
    ctx.fillRect(LW - 20.5, y, 6, 7);
  }

  // corner jewels
  for (const [cx, cy] of [
    [34, 34],
    [LW - 34, 34],
    [34, LH - 34],
    [LW - 34, LH - 34],
  ] as const) {
    ctx.fillStyle = metalGradient(ctx, cx - 16, cy - 16, cx + 16, cy + 16, rs);
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const jg = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 9);
    jg.addColorStop(0, '#ffffff');
    jg.addColorStop(0.4, rs.glow);
    jg.addColorStop(1, rs.primary);
    ctx.fillStyle = jg;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ====================================================================== */
/* Back painting: dark leather + golden compass rose                         */
/* ====================================================================== */

function paintBack(ctx: CanvasRenderingContext2D): void {
  const S = ctx.canvas.width / LW;
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.clearRect(0, 0, LW, LH);
  const rng = mulberry32(0x5eed);
  const gold = ctx.createLinearGradient(0, 0, LW, LH);
  gold.addColorStop(0, '#f6e2a0');
  gold.addColorStop(0.25, '#c8a24a');
  gold.addColorStop(0.5, '#7a5a1e');
  gold.addColorStop(0.75, '#e6c870');
  gold.addColorStop(1, '#9b7428');

  // leather
  const base = ctx.createRadialGradient(LW / 2, LH / 2, 80, LW / 2, LH / 2, LH * 0.75);
  base.addColorStop(0, '#3a2318');
  base.addColorStop(0.6, '#24150e');
  base.addColorStop(1, '#0f0805');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, LW, LH);
  for (let i = 0; i < 14000; i++) {
    const dark = rng() > 0.45;
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,220,170,0.05)';
    ctx.beginPath();
    ctx.arc(rng() * LW, rng() * LH, 0.7 + rng() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,220,170,0.05)';
    ctx.beginPath();
    const x0 = rng() * LW;
    const y0 = rng() * LH;
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(
      x0 + (rng() - 0.5) * 240,
      y0 + (rng() - 0.5) * 240,
      x0 + (rng() - 0.5) * 240,
      y0 + (rng() - 0.5) * 240,
      x0 + (rng() - 0.5) * 300,
      y0 + (rng() - 0.5) * 300,
    );
    ctx.stroke();
  }

  // edge band + stitching
  ctx.lineWidth = 12;
  ctx.strokeStyle = gold;
  ctx.beginPath();
  roundRectPath(ctx, 22, 22, LW - 44, LH - 44, 40);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  roundRectPath(ctx, 32, 32, LW - 64, LH - 64, 32);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.setLineDash([16, 11]);
  ctx.strokeStyle = 'rgba(214,176,86,0.8)';
  ctx.beginPath();
  roundRectPath(ctx, 62, 62, LW - 124, LH - 124, 22);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = gold;
  ctx.beginPath();
  roundRectPath(ctx, 90, 90, LW - 180, LH - 180, 14);
  ctx.stroke();

  // corner filigree
  for (const [sx, sy] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ] as const) {
    ctx.save();
    ctx.translate(sx > 0 ? 90 : LW - 90, sy > 0 ? 90 : LH - 90);
    ctx.scale(sx, sy);
    ctx.strokeStyle = gold;
    ctx.fillStyle = gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.bezierCurveTo(120, 20, 40, 120, 110, 120);
    ctx.bezierCurveTo(150, 120, 150, 70, 118, 66);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.bezierCurveTo(20, 120, 120, 40, 120, 110);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(116, 68, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(70, 70, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // compass rose
  const cx = LW / 2;
  const cy = LH / 2;
  ctx.save();
  ctx.translate(cx, cy);
  const halo = ctx.createRadialGradient(0, 0, 40, 0, 0, 380);
  halo.addColorStop(0, 'rgba(255,200,100,0.16)');
  halo.addColorStop(1, 'rgba(255,200,100,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-380, -380, 760, 760);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 5;
  for (const r of [334, 304]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 262, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([3, 12]);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 282, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 2.2;
  for (let k = 0; k < 96; k++) {
    const a = (k / 96) * Math.PI * 2;
    const long = k % 6 === 0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 304, Math.sin(a) * 304);
    ctx.lineTo(Math.cos(a) * (long ? 326 : 316), Math.sin(a) * (long ? 326 : 316));
    ctx.stroke();
  }

  // star points
  const drawPoint = (angle: number, length: number, width: number): void => {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width, -width * 1.3);
    ctx.lineTo(0, -length);
    ctx.closePath();
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-width, -width * 1.3);
    ctx.lineTo(0, -length);
    ctx.closePath();
    ctx.fillStyle = '#6e4f18';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.stroke();
    ctx.restore();
  };
  for (let k = 0; k < 8; k++) drawPoint(((k + 0.5) / 8) * Math.PI * 2, 128, 24);
  for (let k = 0; k < 4; k++) drawPoint(((k + 0.5) / 4) * Math.PI * 2 + 0, 210, 36);
  for (let k = 0; k < 4; k++) drawPoint((k / 4) * Math.PI * 2, 296, 44);

  // centre
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fillStyle = '#1b0f09';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = gold;
  ctx.stroke();
  const gem = ctx.createRadialGradient(-8, -10, 2, 0, 0, 34);
  gem.addColorStop(0, '#fff6d8');
  gem.addColorStop(0.4, '#e9b650');
  gem.addColorStop(1, '#7c4d12');
  ctx.fillStyle = gem;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.stroke();
  ctx.restore();

  // arc lettering
  const arcText = (text: string, radius: number, centerAngle: number, flip: boolean): void => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.font = `700 34px ${SERIF}`;
    ctx.fillStyle = gold;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const spacing = 0.095;
    const total = (text.length - 1) * spacing;
    for (let i = 0; i < text.length; i++) {
      const a = centerAngle + (flip ? -1 : 1) * (i * spacing - total / 2);
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, flip ? radius : -radius);
      if (flip) ctx.rotate(Math.PI);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };
  arcText('MISTY REALMS', 392, 0, false);
  arcText('LIVING WORLDS', 392, 0, true);
}

/* ====================================================================== */
/* Cooldown badge                                                           */
/* ====================================================================== */

function paintCooldownBadge(ctx: CanvasRenderingContext2D, remaining: number, total: number): void {
  const s = 256;
  ctx.clearRect(0, 0, s, s);
  const c = s / 2;
  const disc = ctx.createRadialGradient(c, c, 10, c, c, 118);
  disc.addColorStop(0, 'rgba(18,34,58,0.92)');
  disc.addColorStop(1, 'rgba(6,12,26,0.92)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(c, c, 112, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(127,212,255,0.22)';
  ctx.beginPath();
  ctx.arc(c, c, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#a8e6ff';
  ctx.shadowColor = '#5cc8ff';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  const frac = Math.min(1, remaining / total);
  ctx.arc(c, c, 96, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eaf9ff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 108px ${SERIF}`;
  ctx.fillText(String(remaining), c, c + 6);
}
