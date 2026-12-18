/**
 * diceTextures.ts — all procedural CanvasTextures (zero external assets).
 * Every function returns freshly created textures; callers own them and must dispose() them.
 */
import * as THREE from 'three';
import { D20_FACES, ICOSA_VERTICES, mulberry32 } from './diceMath';

const SERIF = '"Cinzel","Trajan Pro","Palatino Linotype","Book Antiqua",Georgia,"Times New Roman",serif';
const WITH_EMOJI = `${SERIF},"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif`;

export type PaintMode = 'color' | 'bump';

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  return { canvas, ctx };
}

function finish(canvas: HTMLCanvasElement, srgb: boolean, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function goldGradient(ctx: CanvasRenderingContext2D, y0: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, '#fff3bd');
  g.addColorStop(0.35, '#f0c040');
  g.addColorStop(0.7, '#b9801c');
  g.addColorStop(1, '#6e4510');
  return g;
}

/** Engraved golden numeral. In bump mode it is carved (dark) into the surface. */
function drawNumeral(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, size: number, mode: PaintMode): void {
  ctx.save();
  ctx.font = `700 ${size}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (mode === 'bump') {
    ctx.strokeStyle = '#303030';
    ctx.lineWidth = size * 0.05;
    ctx.strokeText(text, cx, cy);
    ctx.fillStyle = '#000';
    ctx.fillText(text, cx, cy);
    ctx.restore();
    return;
  }
  // carved shadow ring
  ctx.strokeStyle = 'rgba(10,5,0,0.92)';
  ctx.lineWidth = size * 0.07;
  ctx.strokeText(text, cx, cy);
  // golden body
  ctx.fillStyle = goldGradient(ctx, cy - size * 0.5, cy + size * 0.5);
  ctx.fillText(text, cx, cy);
  // bright bevel
  ctx.strokeStyle = 'rgba(255,244,190,0.75)';
  ctx.lineWidth = Math.max(1.5, size * 0.012);
  ctx.strokeText(text, cx, cy);
  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number, points: number, rot = -Math.PI / 2): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/* -------------------------------------------------------------------------- */
/* D6 face plates                                                              */
/* -------------------------------------------------------------------------- */

const D6_TEX = 512;

function paintD6Plate(ctx: CanvasRenderingContext2D, value: number, mode: PaintMode): void {
  const S = D6_TEX;
  const rand = mulberry32(1000 + value);

  if (mode === 'bump') {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);
    // raised gold border
    ctx.strokeStyle = '#e0e0e0';
    roundedRectPath(ctx, 16, 16, S - 32, S - 32, 44);
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#b0b0b0';
    roundedRectPath(ctx, 34, 34, S - 68, S - 68, 30);
    ctx.lineWidth = 3;
    ctx.stroke();
    // recessed panel
    ctx.fillStyle = '#505050';
    roundedRectPath(ctx, 48, 48, S - 96, S - 96, 22);
    ctx.fill();
    // corner diamonds
    ctx.fillStyle = '#f0f0f0';
    for (const [x, y] of [[64, 64], [S - 64, 64], [64, S - 64], [S - 64, S - 64]]) {
      ctx.beginPath();
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x + 14, y);
      ctx.lineTo(x, y + 14);
      ctx.lineTo(x - 14, y);
      ctx.closePath();
      ctx.fill();
    }
    drawNumeral(ctx, String(value), S / 2, S / 2 + 12, 330, 'bump');
    return;
  }

  // dark obsidian / walnut base
  const bg = ctx.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, S * 0.75);
  bg.addColorStop(0, '#2b2019');
  bg.addColorStop(1, '#0c0807');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);
  // walnut grain
  for (let i = 0; i < 70; i++) {
    const y = rand() * S;
    ctx.strokeStyle = `rgba(${90 + rand() * 40},${50 + rand() * 25},${20},${0.04 + rand() * 0.07})`;
    ctx.lineWidth = 0.6 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= S; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 4 + (rand() - 0.5) * 2);
    ctx.stroke();
  }

  // aged gold border (double line)
  const gold = ctx.createLinearGradient(0, 0, S, S);
  gold.addColorStop(0, '#f2cd6a');
  gold.addColorStop(0.5, '#a8741c');
  gold.addColorStop(1, '#e0b54c');
  ctx.strokeStyle = gold;
  roundedRectPath(ctx, 16, 16, S - 32, S - 32, 44);
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,150,50,0.65)';
  roundedRectPath(ctx, 34, 34, S - 68, S - 68, 30);
  ctx.lineWidth = 3;
  ctx.stroke();

  // recessed smooth panel with inner shadow
  const panel = ctx.createLinearGradient(0, 48, 0, S - 48);
  panel.addColorStop(0, '#0d0907');
  panel.addColorStop(1, '#1f1610');
  ctx.fillStyle = panel;
  roundedRectPath(ctx, 48, 48, S - 96, S - 96, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 7;
  ctx.save();
  ctx.beginPath();
  ctx.rect(48, 48, S - 96, S - 96);
  ctx.clip();
  roundedRectPath(ctx, 50, 52, S - 100, S - 100, 22);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,220,140,0.22)';
  ctx.lineWidth = 2;
  roundedRectPath(ctx, 48, 48, S - 96, S - 96, 22);
  ctx.stroke();

  // filigree corner diamonds + curls
  ctx.fillStyle = '#d9a73c';
  ctx.strokeStyle = '#d9a73c';
  ctx.lineWidth = 3;
  for (const [x, y, sx, sy] of [[64, 64, 1, 1], [S - 64, 64, -1, 1], [64, S - 64, 1, -1], [S - 64, S - 64, -1, -1]] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x + 14, y);
    ctx.lineTo(x, y + 14);
    ctx.lineTo(x - 14, y);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + sx * 30, y + sy * 30, 14, 0, Math.PI * 1.5);
    ctx.stroke();
  }

  // numeral glow + numeral
  const glow = ctx.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, 230);
  glow.addColorStop(0, 'rgba(240,180,60,0.20)');
  glow.addColorStop(1, 'rgba(240,180,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, S, S);
  drawNumeral(ctx, String(value), S / 2, S / 2 + 12, 330, 'color');
  if (value === 6) {
    ctx.fillStyle = goldGradient(ctx, 400, 420);
    ctx.fillRect(S / 2 - 60, 408, 120, 12);
  }
}

export interface D6Textures {
  maps: THREE.CanvasTexture[];
  bumps: THREE.CanvasTexture[];
}

/** Index 0..5 -> numerals 1..6. */
export function createD6FaceTextures(): D6Textures {
  const maps: THREE.CanvasTexture[] = [];
  const bumps: THREE.CanvasTexture[] = [];
  for (let v = 1; v <= 6; v++) {
    const c = makeCanvas(D6_TEX, D6_TEX);
    paintD6Plate(c.ctx, v, 'color');
    maps.push(finish(c.canvas, true));
    const b = makeCanvas(D6_TEX, D6_TEX);
    paintD6Plate(b.ctx, v, 'bump');
    bumps.push(finish(b.canvas, false));
  }
  return { maps, bumps };
}

/* -------------------------------------------------------------------------- */
/* D20 atlas                                                                   */
/* -------------------------------------------------------------------------- */

export const D20_ATLAS_CELL = 384;
export const D20_ATLAS_COLS = 5;
export const D20_ATLAS_ROWS = 4;
/** Circumradius (px) of the equilateral face triangle inside a cell. */
export const D20_CELL_TRI_RADIUS = 206;
/** Centroid of the face triangle inside its cell (px, y down). */
export const D20_CELL_CENTROID = { x: D20_ATLAS_CELL / 2, y: (D20_ATLAS_CELL - 1.5 * D20_CELL_TRI_RADIUS) / 2 + D20_CELL_TRI_RADIUS };

function triPoints(scale: number): Array<[number, number]> {
  const R = D20_CELL_TRI_RADIUS * scale;
  const { x, y } = D20_CELL_CENTROID;
  return [
    [x, y - R],
    [x + R * Math.sin(Math.PI / 3) * 1, y + R * 0.5],
    [x - R * Math.sin(Math.PI / 3) * 1, y + R * 0.5],
  ];
}

function polyPath(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>): void {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy - h * 0.1);
  ctx.lineTo(cx - w * 0.25, cy + h * 0.15);
  ctx.lineTo(cx, cy - h / 2);
  ctx.lineTo(cx + w * 0.25, cy + h * 0.15);
  ctx.lineTo(cx + w / 2, cy - h * 0.1);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = goldGradient(ctx, cy - h / 2, cy + h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,15,0,0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fff1b0';
  for (const [x, y] of [[cx - w / 2, cy - h * 0.1], [cx, cy - h / 2], [cx + w / 2, cy - h * 0.1]]) {
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintD20Cell(ctx: CanvasRenderingContext2D, num: number, ox: number, oy: number, mode: PaintMode): void {
  const C = D20_ATLAS_CELL;
  const { x: cx, y: cy } = D20_CELL_CENTROID;
  const rand = mulberry32(777 + num * 31);
  const outer = triPoints(1);
  const inner = triPoints(0.86);
  const inner2 = triPoints(0.78);

  ctx.save();
  ctx.translate(ox, oy);
  ctx.beginPath();
  ctx.rect(0, 0, C, C);
  ctx.clip();

  const isNat1 = num === 1;
  const isNat20 = num === 20;
  const amethyst = num % 2 === 0;

  if (mode === 'bump') {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, C, C);
    // crystalline facets (slight relief)
    for (let i = 0; i < 3; i++) {
      const a = outer[i];
      const b = outer[(i + 1) % 3];
      polyPath(ctx, [[cx, cy], a, b]);
      ctx.fillStyle = `rgb(${120 + i * 10},${120 + i * 10},${120 + i * 10})`;
      ctx.fill();
    }
    ctx.strokeStyle = '#d0d0d0';
    ctx.lineWidth = 4;
    polyPath(ctx, inner);
    ctx.stroke();
    ctx.strokeStyle = '#a0a0a0';
    ctx.lineWidth = 2;
    polyPath(ctx, inner2);
    ctx.stroke();
  } else {
    // jewel body
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 250);
    if (isNat1) {
      g.addColorStop(0, '#5b0a22');
      g.addColorStop(0.6, '#2a0620');
      g.addColorStop(1, '#10031a');
    } else if (amethyst) {
      g.addColorStop(0, '#7b34c9');
      g.addColorStop(0.55, '#3d1480');
      g.addColorStop(1, '#170640');
    } else {
      g.addColorStop(0, '#2f6fe0');
      g.addColorStop(0.55, '#123a9e');
      g.addColorStop(1, '#071650');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, C, C);

    // crystal sub-facets
    for (let i = 0; i < 3; i++) {
      const a = outer[i];
      const b = outer[(i + 1) % 3];
      polyPath(ctx, [[cx, cy], a, b]);
      ctx.fillStyle = i === 0 ? 'rgba(255,255,255,0.10)' : i === 1 ? 'rgba(0,0,0,0.20)' : 'rgba(180,160,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(210,200,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(a[0], a[1]);
      ctx.stroke();
    }
    // inner sparkle specks
    for (let i = 0; i < 26; i++) {
      const px = cx + (rand() - 0.5) * 260;
      const py = cy + (rand() - 0.5) * 220;
      ctx.fillStyle = `rgba(255,255,255,${0.05 + rand() * 0.18})`;
      ctx.beginPath();
      ctx.arc(px, py, 0.8 + rand() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // gold inlay frames
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 9;
    polyPath(ctx, inner);
    ctx.stroke();
    ctx.strokeStyle = goldGradient(ctx, 40, 340);
    ctx.lineWidth = 5;
    polyPath(ctx, inner);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,200,90,0.55)';
    ctx.lineWidth = 1.6;
    polyPath(ctx, inner2);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a0';
    for (const [x, y] of inner) {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- special motifs behind the numeral ----
  if (isNat20) {
    if (mode === 'color') {
      const gl = ctx.createRadialGradient(cx, cy + 10, 5, cx, cy + 10, 120);
      gl.addColorStop(0, 'rgba(255,210,80,0.45)');
      gl.addColorStop(1, 'rgba(255,210,80,0)');
      ctx.fillStyle = gl;
      ctx.fillRect(0, 0, C, C);
      ctx.fillStyle = 'rgba(255,214,100,0.30)';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - 0.07) * 20, cy + 10 + Math.sin(a - 0.07) * 20);
        ctx.lineTo(cx + Math.cos(a) * 118, cy + 10 + Math.sin(a) * 118);
        ctx.lineTo(cx + Math.cos(a + 0.07) * 20, cy + 10 + Math.sin(a + 0.07) * 20);
        ctx.closePath();
        ctx.fill();
      }
    }
    drawStar(ctx, cx, cy + 12, 112, 70, 8);
    ctx.lineWidth = mode === 'bump' ? 4 : 3;
    ctx.strokeStyle = mode === 'bump' ? '#e0e0e0' : '#f6d36a';
    ctx.stroke();
    if (mode === 'color') {
      drawCrown(ctx, cx, cy - 92, 70, 36);
      for (const sx of [-1, 1]) {
        drawStar(ctx, cx + sx * 104, cy + 82, 15, 6, 4);
        ctx.fillStyle = '#ffe08a';
        ctx.fill();
      }
    } else {
      drawCrown(ctx, cx, cy - 92, 70, 36);
    }
  }

  if (isNat1) {
    const sy = cy + 10;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (mode === 'color') {
      ctx.shadowColor = 'rgba(255,30,60,0.95)';
      ctx.shadowBlur = 16;
      ctx.strokeStyle = '#ff2a45';
    } else {
      ctx.strokeStyle = '#101010';
    }
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, sy, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, sy, 78, 0, Math.PI * 2);
    ctx.stroke();
    // inverted triangle sigil
    const tri: Array<[number, number]> = [
      [cx - 82, sy - 46],
      [cx + 82, sy - 46],
      [cx, sy + 94],
    ];
    polyPath(ctx, tri);
    ctx.stroke();
    // cracks
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = mode === 'color' ? '#ffd0d0' : '#000';
    ctx.shadowBlur = mode === 'color' ? 8 : 0;
    const crack: Array<[number, number]> = [
      [cx - 60, sy - 120], [cx - 36, sy - 64], [cx - 52, sy - 30], [cx - 10, sy + 6],
      [cx - 22, sy + 44], [cx + 24, sy + 70], [cx + 14, sy + 102], [cx + 52, sy + 130],
    ];
    ctx.beginPath();
    ctx.moveTo(crack[0][0], crack[0][1]);
    for (let i = 1; i < crack.length; i++) ctx.lineTo(crack[i][0], crack[i][1]);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (const [bx, by, ex, ey] of [[cx - 10, sy + 6, cx + 36, sy - 14], [cx - 52, sy - 30, cx - 92, sy - 10], [cx + 24, sy + 70, cx + 62, sy + 58]]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- numeral ----
  const text = String(num);
  const size = text.length > 1 ? 124 : 158;
  const ny = cy + 16;
  drawNumeral(ctx, text, cx, ny, size, mode);
  if (num === 6 || num === 9) {
    ctx.fillStyle = mode === 'bump' ? '#000' : goldGradient(ctx, ny + size * 0.45, ny + size * 0.55);
    ctx.fillRect(cx - 34, ny + size * 0.47, 68, 8);
  }

  ctx.restore();
}

export interface D20Atlas {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
}

export function createD20Atlas(): D20Atlas {
  const W = D20_ATLAS_CELL * D20_ATLAS_COLS;
  const H = D20_ATLAS_CELL * D20_ATLAS_ROWS;
  const color = makeCanvas(W, H);
  const bump = makeCanvas(W, H);
  for (const face of D20_FACES) {
    const col = face.index % D20_ATLAS_COLS;
    const row = Math.floor(face.index / D20_ATLAS_COLS);
    paintD20Cell(color.ctx, face.number, col * D20_ATLAS_CELL, row * D20_ATLAS_CELL, 'color');
    paintD20Cell(bump.ctx, face.number, col * D20_ATLAS_CELL, row * D20_ATLAS_CELL, 'bump');
  }
  return { map: finish(color.canvas, true), bump: finish(bump.canvas, false) };
}

/**
 * Builds the non-indexed D20 geometry for a given circumradius with per-face atlas UVs
 * that exactly match `paintD20Cell`. Triangle apex (vertex 0 of each face) points to numeral-up.
 */
export function buildD20Geometry(radius: number): THREE.BufferGeometry {
  const positions = new Float32Array(20 * 9);
  const normals = new Float32Array(20 * 9);
  const uvs = new Float32Array(20 * 6);
  const W = D20_ATLAS_CELL * D20_ATLAS_COLS;
  const H = D20_ATLAS_CELL * D20_ATLAS_ROWS;
  const tmp = new THREE.Vector3();

  for (const face of D20_FACES) {
    const col = face.index % D20_ATLAS_COLS;
    const row = Math.floor(face.index / D20_ATLAS_COLS);
    const ox = col * D20_ATLAS_CELL;
    const oy = row * D20_ATLAS_CELL;
    const rf = ICOSA_VERTICES[face.vertexIndices[0]].distanceTo(face.centroid);
    const k = D20_CELL_TRI_RADIUS / rf; // px per unit-sphere unit

    face.vertexIndices.forEach((vi, j) => {
      const v = ICOSA_VERTICES[vi];
      const o = face.index * 9 + j * 3;
      positions[o] = v.x * radius;
      positions[o + 1] = v.y * radius;
      positions[o + 2] = v.z * radius;
      normals[o] = face.normal.x;
      normals[o + 1] = face.normal.y;
      normals[o + 2] = face.normal.z;
      tmp.copy(v).sub(face.centroid);
      const lx = tmp.dot(face.right);
      const ly = tmp.dot(face.up);
      const px = ox + D20_CELL_CENTROID.x + lx * k;
      const py = oy + D20_CELL_CENTROID.y - ly * k;
      uvs[face.index * 6 + j * 2] = px / W;
      uvs[face.index * 6 + j * 2 + 1] = 1 - py / H;
    });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeBoundingSphere();
  return geo;
}

/* -------------------------------------------------------------------------- */
/* Hologram label + glyph atlas                                                */
/* -------------------------------------------------------------------------- */

export const HOLO_LABEL_W = 1024;
export const HOLO_LABEL_H = 512;

/**
 * High-res (1024×512) CanvasTexture used by the hologram shader. White glyphs on a transparent
 * background (+ halo) so the shader can tint, scan and additively blend them.
 */
export function createHologramLabelTexture(label: string, secret: boolean): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(HOLO_LABEL_W, HOLO_LABEL_H);
  ctx.clearRect(0, 0, HOLO_LABEL_W, HOLO_LABEL_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = HOLO_LABEL_W / 2;
  const cy = HOLO_LABEL_H / 2;

  const drawFrameBars = (): void => {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const y of [52, HOLO_LABEL_H - 52]) {
      ctx.fillRect(cx - 230, y - 2, 190, 4);
      ctx.fillRect(cx + 40, y - 2, 190, 4);
      ctx.beginPath();
      ctx.moveTo(cx, y - 14);
      ctx.lineTo(cx + 14, y);
      ctx.lineTo(cx, y + 14);
      ctx.lineTo(cx - 14, y);
      ctx.closePath();
      ctx.fill();
    }
  };

  if (secret) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = 'rgba(255,255,255,1)';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 226, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 204, 0, Math.PI * 2);
    ctx.stroke();
    // rune ticks
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const l = i % 4 === 0 ? 22 : 10;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 226, Math.sin(a) * 226);
      ctx.lineTo(Math.cos(a) * (226 + l), Math.sin(a) * (226 + l));
      ctx.stroke();
    }
    ctx.globalAlpha = 0.45;
    drawStar(ctx, 0, 0, 204, 80, 5);
    ctx.stroke();
    ctx.restore();
    ctx.font = `700 230px ${SERIF}`;
    ctx.shadowColor = 'rgba(255,255,255,1)';
    ctx.shadowBlur = 40;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('???', cx, cy + 14);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('???', cx, cy + 14);
  } else {
    const text = label.trim().length > 0 ? label.trim() : '·';
    const maxW = HOLO_LABEL_W * 0.86;
    let size = 380;
    ctx.font = `700 ${size}px ${WITH_EMOJI}`;
    const w = ctx.measureText(text).width;
    if (w > maxW) {
      size = Math.max(60, Math.floor(size * (maxW / w)));
      ctx.font = `700 ${size}px ${WITH_EMOJI}`;
    }
    const ty = cy + size * 0.04;
    ctx.shadowColor = 'rgba(255,255,255,1)';
    ctx.shadowBlur = 38;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(text, cx, ty);
    ctx.fillText(text, cx, ty);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, cx, ty);
    drawFrameBars();
  }
  return finish(canvas, false);
}

export const GLYPH_ATLAS_GRID = 4;

/** 4×4 atlas of procedurally generated arcane rune glyphs (white on transparent). */
export function createGlyphAtlasTexture(): THREE.CanvasTexture {
  const cell = 256;
  const { canvas, ctx } = makeCanvas(cell * GLYPH_ATLAS_GRID, cell * GLYPH_ATLAS_GRID);
  const rand = mulberry32(0xa11ce);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 11;
  ctx.shadowColor = 'rgba(255,255,255,1)';
  ctx.shadowBlur = 14;
  for (let i = 0; i < GLYPH_ATLAS_GRID * GLYPH_ATLAS_GRID; i++) {
    const cx = (i % GLYPH_ATLAS_GRID) * cell + cell / 2;
    const cy = Math.floor(i / GLYPH_ATLAS_GRID) * cell + cell / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 78);
    ctx.lineTo(cx, cy + 78);
    ctx.stroke();
    const strokes = 2 + Math.floor(rand() * 3);
    for (let s = 0; s < strokes; s++) {
      const side = rand() < 0.5 ? -1 : 1;
      const y1 = cy + (rand() * 2 - 1) * 66;
      const y2 = y1 + (rand() - 0.35) * 80;
      ctx.beginPath();
      ctx.moveTo(cx, y1);
      ctx.lineTo(cx + side * (28 + rand() * 42), y2);
      ctx.stroke();
    }
    if (rand() < 0.4) {
      ctx.beginPath();
      ctx.arc(cx, cy, 98, rand() * 6, rand() * 6 + 2 + rand() * 3);
      ctx.stroke();
    }
    if (rand() < 0.45) {
      ctx.beginPath();
      ctx.arc(cx + (rand() - 0.5) * 120, cy + (rand() - 0.5) * 120, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finish(canvas, false);
}

/* -------------------------------------------------------------------------- */
/* Oak tavern table                                                            */
/* -------------------------------------------------------------------------- */

export interface WoodTextures {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
}

export function createOakTextures(): WoodTextures {
  const W = 2048;
  const H = 1024;
  const color = makeCanvas(W, H);
  const bump = makeCanvas(W, H);
  const rand = mulberry32(90210);
  const planks = 5;
  const ph = H / planks;
  const tints = ['#6b4524', '#5e3c1f', '#744b28', '#664122', '#5a3a1e'];

  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    color.ctx.fillStyle = tints[p % tints.length];
    color.ctx.fillRect(0, y0, W, ph);
    bump.ctx.fillStyle = '#909090';
    bump.ctx.fillRect(0, y0, W, ph);

    for (let i = 0; i < 160; i++) {
      const y = y0 + rand() * ph;
      const light = rand() < 0.45;
      const a = 0.04 + rand() * 0.14;
      color.ctx.strokeStyle = light ? `rgba(190,135,75,${a})` : `rgba(28,14,5,${a * 1.4})`;
      color.ctx.lineWidth = 0.6 + rand() * 2.4;
      bump.ctx.strokeStyle = light ? `rgba(200,200,200,${a})` : `rgba(40,40,40,${a * 1.5})`;
      bump.ctx.lineWidth = color.ctx.lineWidth;
      const amp = 2 + rand() * 7;
      const freq = 0.003 + rand() * 0.006;
      const ph0 = rand() * 10;
      for (const c of [color.ctx, bump.ctx]) {
        c.beginPath();
        c.moveTo(0, y);
        for (let x = 0; x <= W; x += 40) c.lineTo(x, y + Math.sin(x * freq + ph0) * amp + Math.sin(x * freq * 3.1 + ph0) * amp * 0.3);
        c.stroke();
      }
    }
    // knots
    if (rand() < 0.8) {
      const kx = rand() * W;
      const ky = y0 + ph * (0.25 + rand() * 0.5);
      for (let r = 5; r < 34; r += 4) {
        color.ctx.strokeStyle = `rgba(30,15,5,${0.35 - r * 0.007})`;
        color.ctx.lineWidth = 2;
        color.ctx.beginPath();
        color.ctx.ellipse(kx, ky, r * 2.2, r * 0.8, 0, 0, Math.PI * 2);
        color.ctx.stroke();
        bump.ctx.strokeStyle = `rgba(30,30,30,${0.4 - r * 0.008})`;
        bump.ctx.lineWidth = 2;
        bump.ctx.beginPath();
        bump.ctx.ellipse(kx, ky, r * 2.2, r * 0.8, 0, 0, Math.PI * 2);
        bump.ctx.stroke();
      }
    }
    // seam
    color.ctx.fillStyle = 'rgba(8,4,2,0.9)';
    color.ctx.fillRect(0, y0, W, 4);
    bump.ctx.fillStyle = '#101010';
    bump.ctx.fillRect(0, y0, W, 5);
    // butt joints
    const jx = rand() * W;
    color.ctx.fillRect(jx, y0, 4, ph);
    bump.ctx.fillRect(jx, y0, 5, ph);
  }

  // varnish sheen + soft candle-lit vignette
  const sheen = color.ctx.createRadialGradient(W * 0.5, H * 0.5, 100, W * 0.5, H * 0.5, W * 0.7);
  sheen.addColorStop(0, 'rgba(255,190,110,0.10)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.25)');
  color.ctx.fillStyle = sheen;
  color.ctx.fillRect(0, 0, W, H);

  return { map: finish(color.canvas, true, true), bump: finish(bump.canvas, false, true) };
}
