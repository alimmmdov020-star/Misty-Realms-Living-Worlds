import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createWoodPlankTexture(repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const plankH = 512 / planks;

  for (let i = 0; i < planks; i++) {
    const y = i * plankH;
    const shade = (i % 3) * 7 - 7;
    ctx.fillStyle = `rgb(${64 + shade}, ${39 + Math.floor(shade * 0.7)}, ${24 + Math.floor(shade * 0.5)})`;
    ctx.fillRect(0, y + 2, 512, plankH - 4);

    // Wood grain streaks
    for (let g = 0; g < 18; g++) {
      const gy = y + 4 + ((g * 17 + i * 11) % (plankH - 8));
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(25, 13, 7, 0.28)' : 'rgba(110, 72, 44, 0.18)';
      ctx.lineWidth = 1 + (g % 2);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + ((g % 3) - 1) * 4, 340, gy - ((g % 3) - 1) * 4, 512, gy);
      ctx.stroke();
    }

    // Plank seam & vertical joint
    ctx.fillStyle = '#1c0f08';
    ctx.fillRect(0, y, 512, 3);
    const jointX = ((i * 193 + 80) % 420) + 40;
    ctx.fillRect(jointX, y, 3, plankH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStoneWallTexture(repeatX = 3, repeatY = 2): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#231f20';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = 512 / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const v = ((r * 13 + c * 29) & 15) - 7;
      ctx.fillStyle = `rgb(${56 + v}, ${50 + v}, ${48 + v})`;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 4, colW - 8, rowH - 8, 8);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 215, 170, 0.07)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSimpleMapTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 384);
  const grad = ctx.createRadialGradient(256, 192, 40, 256, 192, 310);
  grad.addColorStop(0, '#ead4a6');
  grad.addColorStop(0.75, '#d3b37a');
  grad.addColorStop(1, '#9d7a46');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  // Decorative map border
  ctx.strokeStyle = '#5a3d20';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 480, 352);
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 464, 336);

  // Faint grid lines
  ctx.strokeStyle = 'rgba(90, 61, 32, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 64; x < 480; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, 360);
    ctx.stroke();
  }
  for (let y = 64; y < 360; y += 48) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(488, y);
    ctx.stroke();
  }

  // Hand-drawn river
  ctx.strokeStyle = '#6c8b95';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(70, 340);
  ctx.bezierCurveTo(160, 260, 210, 210, 290, 175);
  ctx.bezierCurveTo(360, 145, 410, 95, 455, 40);
  ctx.stroke();

  // Mountain peaks
  ctx.strokeStyle = '#4e3319';
  ctx.lineWidth = 2.5;
  const peaks = [
    [110, 115],
    [140, 95],
    [170, 120],
    [355, 265],
    [385, 245],
    [412, 270],
  ];
  for (const [px, py] of peaks) {
    ctx.beginPath();
    ctx.moveTo(px - 22, py + 22);
    ctx.lineTo(px, py - 14);
    ctx.lineTo(px + 22, py + 22);
    ctx.stroke();
  }

  // Dotted adventure quest trail
  ctx.strokeStyle = '#8b261d';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(95, 275);
  ctx.quadraticCurveTo(215, 250, 265, 180);
  ctx.quadraticCurveTo(320, 115, 405, 130);
  ctx.stroke();
  ctx.setLineDash([]);

  // Destination X mark
  ctx.strokeStyle = '#9e1f14';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(395, 120);
  ctx.lineTo(415, 140);
  ctx.moveTo(415, 120);
  ctx.lineTo(395, 140);
  ctx.stroke();

  // Compass Rose
  ctx.save();
  ctx.translate(92, 295);
  ctx.strokeStyle = '#4e3319';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7b2d1f';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 28);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTacticalMapTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 384);
  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, '#2a3d28');
  grad.addColorStop(0.5, '#354b2e');
  grad.addColorStop(1, '#233222');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  // Winding glowing stream
  ctx.strokeStyle = '#3885a8';
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(240, 0);
  ctx.bezierCurveTo(210, 120, 300, 240, 260, 384);
  ctx.stroke();

  ctx.strokeStyle = '#6ec6e6';
  ctx.lineWidth = 10;
  ctx.stroke();

  // Dirt stone path across bridge
  ctx.strokeStyle = '#7d6748';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(30, 200);
  ctx.quadraticCurveTo(256, 175, 482, 195);
  ctx.stroke();

  // Tactical glowing grid overlay
  ctx.strokeStyle = 'rgba(245, 204, 120, 0.28)';
  ctx.lineWidth = 1.5;
  const step = 48;
  for (let x = step; x < 512; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }
  for (let y = step; y < 384; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Frame
  ctx.strokeStyle = '#c89b4b';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 372);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createArcanePortalTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createRadialGradient(256, 256, 15, 256, 256, 250);
  grad.addColorStop(0, '#7ef4ff');
  grad.addColorStop(0.28, '#2b6cb0');
  grad.addColorStop(0.62, '#221b47');
  grad.addColorStop(1, '#120e1f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.save();
  ctx.translate(256, 256);
  const radii = [70, 125, 178, 222];
  for (const r of radii) {
    ctx.strokeStyle = r % 2 === 0 ? 'rgba(126, 244, 255, 0.72)' : 'rgba(246, 199, 104, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Arcane star geometry
  ctx.strokeStyle = 'rgba(246, 212, 130, 0.6)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const a1 = (i / 12) * Math.PI * 2;
    const a2 = ((i + 5) / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a1) * 176, Math.sin(a1) * 176);
    ctx.lineTo(Math.cos(a2) * 176, Math.sin(a2) * 176);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCardTexture(kind: 'weapon' | 'ability' | 'artifact'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 384);
  const palettes = {
    weapon: { bg: '#26171a', accent: '#f0b35a', glow: '#e0533c', symbol: '⚔' },
    ability: { bg: '#142030', accent: '#6fd6ff', glow: '#3b82f6', symbol: '✦' },
    artifact: { bg: '#221533', accent: '#e7b8ff', glow: '#9333ea', symbol: '◈' },
  };
  const p = palettes[kind];

  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, 256, 384);

  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 360);
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 208, 336);

  const orb = ctx.createRadialGradient(128, 150, 10, 128, 150, 90);
  orb.addColorStop(0, p.accent);
  orb.addColorStop(0.5, p.glow);
  orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(128, 150, 90, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff8eb';
  ctx.font = 'bold 74px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(p.symbol, 128, 150);

  // Decorative text bars at bottom
  ctx.fillStyle = 'rgba(255, 244, 224, 0.85)';
  ctx.fillRect(46, 268, 164, 14);
  ctx.fillStyle = 'rgba(255, 244, 224, 0.45)';
  ctx.fillRect(62, 296, 132, 9);
  ctx.fillRect(74, 314, 108, 9);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
