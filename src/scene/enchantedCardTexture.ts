import * as THREE from 'three';
import { PlayableCardItem } from '../engine/types';

export interface EnchantedCardVisualInput {
  id: string;
  rarity: PlayableCardItem['rarity'];
  type: PlayableCardItem['type'];
  title: string;
  levelLabel: string;
  artUrl: string;
  traits: string[];
  quantity: number;
  isBound?: boolean;
  isUnsealed?: boolean;
  accentColor?: string;
}

const RARITY_STYLES: Record<
  PlayableCardItem['rarity'],
  { border: string; inner: string; badgeBg: string; badgeText: string; glow: string }
> = {
  COMMON: {
    border: '#b8a07a',
    inner: '#6e5c44',
    badgeBg: 'rgba(184, 160, 122, 0.22)',
    badgeText: '#f5e6cc',
    glow: '#d6b98c',
  },
  RARE: {
    border: '#60a5fa',
    inner: '#2563eb',
    badgeBg: 'rgba(59, 130, 246, 0.24)',
    badgeText: '#dbeafe',
    glow: '#3b82f6',
  },
  LEGENDARY: {
    border: '#f6c46e',
    inner: '#b45309',
    badgeBg: 'rgba(245, 158, 11, 0.24)',
    badgeText: '#fef3c7',
    glow: '#f59e0b',
  },
  MYTHIC: {
    border: '#67e8f9',
    inner: '#0e7490',
    badgeBg: 'rgba(56, 189, 248, 0.24)',
    badgeText: '#cffafe',
    glow: '#38bdf8',
  },
  GRADE_1: {
    border: '#c084fc',
    inner: '#7e22ce',
    badgeBg: 'rgba(168, 85, 247, 0.28)',
    badgeText: '#f3e8ff',
    glow: '#a855f7',
  },
};

const cardTextureCache = new Map<string, THREE.CanvasTexture>();
let cachedBackTexture: THREE.CanvasTexture | null = null;

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1)}…` : last;
  }
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawEnchantedCardFace(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  card: EnchantedCardVisualInput,
  artImg: HTMLImageElement | null
) {
  const style = RARITY_STYLES[card.rarity] ?? RARITY_STYLES.LEGENDARY;
  const activeBorder = card.isBound
    ? '#67e8f9'
    : card.isUnsealed
    ? '#d8b4fe'
    : style.border;

  ctx.clearRect(0, 0, W, H);

  // Rich obsidian-mahogany card parchment background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#221713');
  bgGrad.addColorStop(0.55, '#17100d');
  bgGrad.addColorStop(1, '#100a08');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle top arcane bloom behind art
  const bloomHex = card.accentColor ?? style.glow;
  const radial = ctx.createRadialGradient(W * 0.5, H * 0.28, 12, W * 0.5, H * 0.28, W * 0.58);
  radial.addColorStop(0, `${bloomHex}44`);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, W, H);

  // Outer metallic gilded frame
  ctx.strokeStyle = activeBorder;
  ctx.lineWidth = 14;
  drawRoundedRectPath(ctx, 10, 10, W - 20, H - 20, 26);
  ctx.stroke();

  // Inner filigree border
  ctx.strokeStyle = 'rgba(255, 236, 198, 0.28)';
  ctx.lineWidth = 2.5;
  drawRoundedRectPath(ctx, 24, 24, W - 48, H - 48, 18);
  ctx.stroke();

  // Corner diamond rivets
  const corners = [
    [34, 34],
    [W - 34, 34],
    [34, H - 34],
    [W - 34, H - 34],
  ];
  ctx.fillStyle = activeBorder;
  for (const [cx, cy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }

  // Top Header Bar (Rarity pill + Level label)
  const topY = 44;
  ctx.font = '700 18px Inter, system-ui, sans-serif';
  const rarityText = card.quantity > 1 ? `${card.rarity} · ×${card.quantity}` : card.rarity;
  const pillW = Math.min(220, ctx.measureText(rarityText).width + 26);

  ctx.fillStyle = style.badgeBg;
  drawRoundedRectPath(ctx, 38, topY - 4, pillW, 30, 15);
  ctx.fill();
  ctx.strokeStyle = `${activeBorder}88`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = style.badgeText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(rarityText, 51, topY + 11);

  ctx.fillStyle = '#d6c1a3';
  ctx.font = '600 15px Inter, system-ui, sans-serif';
  ctx.textAlign = 'right';
  const lvlStr = card.levelLabel.length > 26 ? `${card.levelLabel.slice(0, 25)}…` : card.levelLabel;
  ctx.fillText(lvlStr, W - 40, topY + 11);

  // Artwork Frame
  const artX = 36;
  const artY = 88;
  const artW = W - 72;
  const artH = 296;

  ctx.save();
  drawRoundedRectPath(ctx, artX, artY, artW, artH, 16);
  ctx.clip();

  if (artImg && artImg.complete && artImg.naturalWidth > 0) {
    // Cover-crop artwork cleanly into the card portrait window
    const imgRatio = artImg.naturalWidth / artImg.naturalHeight;
    const boxRatio = artW / artH;
    let sx = 0;
    let sy = 0;
    let sw = artImg.naturalWidth;
    let sh = artImg.naturalHeight;

    if (imgRatio > boxRatio) {
      sw = artImg.naturalHeight * boxRatio;
      sx = (artImg.naturalWidth - sw) / 2;
    } else {
      sh = artImg.naturalWidth / boxRatio;
      sy = (artImg.naturalHeight - sh) / 2;
    }
    ctx.drawImage(artImg, sx, sy, sw, sh, artX, artY, artW, artH);
  } else {
    // Immediate painted fallback while local image decodes
    const artFallback = ctx.createLinearGradient(artX, artY, artX + artW, artY + artH);
    artFallback.addColorStop(0, '#2a1d17');
    artFallback.addColorStop(0.5, style.inner);
    artFallback.addColorStop(1, '#140d0a');
    ctx.fillStyle = artFallback;
    ctx.fillRect(artX, artY, artW, artH);

    ctx.fillStyle = 'rgba(255, 240, 210, 0.85)';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sym =
      card.type === 'WEAPON'
        ? '⚔'
        : card.type === 'SEALED_ARTIFACT'
        ? '◈'
        : card.type === 'PAPER'
        ? '📜'
        : '✦';
    ctx.fillText(sym, artX + artW / 2, artY + artH / 2);
  }

  // Vignette over bottom of art frame
  const vig = ctx.createLinearGradient(0, artY + artH * 0.55, 0, artY + artH);
  vig.addColorStop(0, 'rgba(14, 9, 7, 0)');
  vig.addColorStop(1, 'rgba(14, 9, 7, 0.84)');
  ctx.fillStyle = vig;
  ctx.fillRect(artX, artY, artW, artH);

  // Attuned / Soulbound / Unsealed status banner inside art frame
  if (card.isBound || card.isUnsealed) {
    const isPureSkill =
      card.type === 'ACTIVE_ABILITY' ||
      card.type === 'PASSIVE_TRAIT' ||
      card.type === 'REACTION_SKILL';
    const bannerY = artY + artH - 40;
    ctx.fillStyle = card.isBound ? 'rgba(14, 116, 144, 0.88)' : 'rgba(126, 34, 206, 0.9)';
    ctx.fillRect(artX, bannerY, artW, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      card.isBound
        ? isPureSkill
          ? '✦ ATTUNED · ACTIVE SKILL'
          : '✦ SOULBOUND · EQUIPPED'
        : '◈ UNSEALED · BACKLASH ACTIVE',
      W / 2,
      bannerY + 20
    );
  }
  ctx.restore();

  // Art frame golden rim
  ctx.strokeStyle = activeBorder;
  ctx.lineWidth = 3;
  drawRoundedRectPath(ctx, artX, artY, artW, artH, 16);
  ctx.stroke();

  // Card Title (Cinzel / Serif)
  ctx.fillStyle = '#fff5e4';
  ctx.font = '700 28px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const titleLines = wrapCanvasText(ctx, card.title, W - 82, 2);
  let cursorY = 402;
  for (const line of titleLines) {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += 32;
  }

  // Enchanted Rune Divider
  cursorY += 4;
  ctx.fillStyle = activeBorder;
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText('✦ ───── ◈ ───── ✦', W / 2, cursorY);
  cursorY += 26;

  // Lower Enchanted Parchment Scroll Window
  const scrollX = 36;
  const scrollW = W - 72;
  const scrollH = H - cursorY - 40;
  ctx.fillStyle = 'rgba(8, 5, 4, 0.62)';
  drawRoundedRectPath(ctx, scrollX, cursorY, scrollW, scrollH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246, 196, 110, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Render card traits crisply inside the parchment window
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '500 17px Inter, system-ui, sans-serif';
  let textY = cursorY + 14;
  const maxTextY = cursorY + scrollH - 22;

  for (const trait of card.traits.slice(0, 4)) {
    const wrapped = wrapCanvasText(ctx, trait, scrollW - 28, 2);
    ctx.fillStyle = '#f5e7d2';
    for (const wl of wrapped) {
      if (textY > maxTextY) break;
      ctx.fillText(wl, scrollX + 14, textY);
      textY += 22;
    }
    textY += 6;
    if (textY > maxTextY) break;
  }
}

/**
 * Creates or returns a cached high-resolution CanvasTexture rendering our actual Enchanted Card
 * (with real art, gilded rarity borders, title, traits, and bound/unsealed aura) for 3D meshes.
 */
export function getEnchantedCardTexture(
  card: EnchantedCardVisualInput,
  anisotropy = 4
): THREE.CanvasTexture {
  const key = [
    card.id,
    card.artUrl,
    card.title,
    card.levelLabel,
    card.rarity,
    card.quantity,
    card.isBound ? '1' : '0',
    card.isUnsealed ? '1' : '0',
    card.accentColor ?? '',
    card.traits.join('|'),
  ].join('::');

  const existing = cardTextureCache.get(key);
  if (existing) return existing;

  const W = 512;
  const H = 740;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Initial synchronous draw (frame + title + traits + fallback emblem)
  drawEnchantedCardFace(ctx, W, H, card, null);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;

  // Load real card artwork image asynchronously and repaint canvas once ready
  if (card.artUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawEnchantedCardFace(ctx, W, H, card, img);
      texture.needsUpdate = true;
    };
    img.src = card.artUrl;
  }

  cardTextureCache.set(key, texture);
  return texture;
}

/**
 * Ornate Misty Realms tarot/grimoire card back texture for the reverse side of 3D cards.
 */
export function getEnchantedCardBackTexture(anisotropy = 4): THREE.CanvasTexture {
  if (cachedBackTexture) return cachedBackTexture;

  const W = 512;
  const H = 740;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(W / 2, H / 2, 24, W / 2, H / 2, H * 0.62);
  grad.addColorStop(0, '#2a1c15');
  grad.addColorStop(0.55, '#17100c');
  grad.addColorStop(1, '#0c0806');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Double gold borders
  ctx.strokeStyle = '#d99b38';
  ctx.lineWidth = 12;
  drawRoundedRectPath(ctx, 14, 14, W - 28, H - 28, 26);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(246, 196, 110, 0.45)';
  ctx.lineWidth = 2.5;
  drawRoundedRectPath(ctx, 32, 32, W - 64, H - 64, 18);
  ctx.stroke();

  // Center astral compass mandala
  ctx.save();
  ctx.translate(W / 2, H / 2);
  for (const r of [145, 115, 74]) {
    ctx.strokeStyle = 'rgba(246, 196, 110, 0.5)';
    ctx.lineWidth = r === 145 ? 3 : 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(246, 196, 110, 0.65)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 140, Math.sin(a) * 140);
    ctx.stroke();
  }

  ctx.fillStyle = '#f6c46e';
  ctx.font = '700 44px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', 0, 2);
  ctx.restore();

  ctx.fillStyle = 'rgba(246, 196, 110, 0.72)';
  ctx.font = '700 20px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MISTY REALMS', W / 2, 76);
  ctx.fillText('LIVING WORLDS', W / 2, H - 72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  cachedBackTexture = tex;
  return tex;
}

let cachedHaloTexture: THREE.CanvasTexture | null = null;

/**
 * Soft feathered rounded-rectangle alpha glow texture so held cards have an organic
 * magical rim aura instead of a hard rectangular plane border.
 */
export function getSoftCardHaloTexture(): THREE.CanvasTexture {
  if (cachedHaloTexture) return cachedHaloTexture;

  const W = 256;
  const H = 368;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = 'rgba(255, 255, 255, 0.95)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  drawRoundedRectPath(ctx, 30, 30, W - 60, H - 60, 22);
  ctx.fill();
  ctx.restore();

  // Knock out inner core slightly so the glow radiates cleanly from the card rim
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  drawRoundedRectPath(ctx, 44, 44, W - 88, H - 88, 16);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedHaloTexture = tex;
  return tex;
}

