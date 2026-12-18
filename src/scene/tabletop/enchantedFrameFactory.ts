import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ------------------------------------------------------------------ */
/*  Dimensions (world units)                                          */
/* ------------------------------------------------------------------ */
const OW = 4.2; // outer half width  (x)
const OD = 3.2; // outer half depth  (z)
const IW = 3.2; // rim inner half width (top edge of bevel)
const ID = 2.2; // rim inner half depth
const FW = 2.9; // well floor half width
const FD = 1.9; // well floor half depth
const H = 0.4; // frame height
const FLOOR_Y = 0.12; // recessed well floor height

export const WELL_SIZE = { width: FW * 2, depth: FD * 2, depthBelowRim: H - FLOOR_Y };

/* ------------------------------------------------------------------ */
/*  Tiny seeded RNG                                                   */
/* ------------------------------------------------------------------ */
function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

/* ------------------------------------------------------------------ */
/*  Procedural hand-painted textures                                  */
/* ------------------------------------------------------------------ */
function woodCanvas(seed: number, base = '#4b2d18') {
  const W = 1024,
    Hh = 512;
  const { c, g } = canvas(W, Hh);
  const r = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, W, Hh);

  // broad painted tonal bands
  for (let i = 0; i < 26; i++) {
    const y = r() * Hh;
    const h = 20 + r() * 70;
    const grd = g.createLinearGradient(0, y - h, 0, y + h);
    const light = r() > 0.5;
    const col = light ? '140,86,44' : '16,8,4';
    grd.addColorStop(0, `rgba(${col},0)`);
    grd.addColorStop(0.5, `rgba(${col},${0.12 + r() * 0.16})`);
    grd.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grd;
    g.fillRect(0, y - h, W, h * 2);
  }

  // grain streaks
  for (let i = 0; i < 420; i++) {
    const y = r() * Hh;
    const amp = 2 + r() * 10;
    const freq = 0.004 + r() * 0.012;
    const ph = r() * 6.28;
    const dark = r() > 0.35;
    g.strokeStyle = dark
      ? `rgba(18,9,4,${0.12 + r() * 0.3})`
      : `rgba(150,96,52,${0.06 + r() * 0.18})`;
    g.lineWidth = 0.6 + r() * 2.6;
    g.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.7 + ph * 2) * amp * 0.3;
      if (x === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.stroke();
  }

  // knots
  for (let k = 0; k < 3; k++) {
    const kx = r() * W,
      ky = 60 + r() * (Hh - 120);
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = `rgba(14,6,2,${0.35 - i * 0.03})`;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(kx, ky, 12 + i * 9, 5 + i * 3.2, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // painterly blotches
  for (let i = 0; i < 140; i++) {
    const x = r() * W,
      y = r() * Hh,
      rad = 10 + r() * 40;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() > 0.5;
    grd.addColorStop(0, dark ? 'rgba(10,5,2,0.10)' : 'rgba(170,110,60,0.07)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  return c;
}

function brassCanvas() {
  const { c, g } = canvas(256, 256);
  const r = rng(99);
  g.fillStyle = '#b9923f';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    const x = r() * 256,
      y = r() * 256,
      rad = 4 + r() * 26;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    const t = r();
    const col = t < 0.4 ? '60,40,12' : t < 0.7 ? '255,224,140' : '70,90,60'; // tarnish / shine / verdigris
    grd.addColorStop(0, `rgba(${col},${0.1 + r() * 0.2})`);
    grd.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = `rgba(40,25,5,${r() * 0.25})`;
    g.lineWidth = 0.6;
    const x = r() * 256,
      y = r() * 256;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 6);
    g.stroke();
  }
  return c;
}

/* (tex helper is created per-instance inside createEnchantedMapFrame for clean disposal) */

/* ---- glowing rune strip ---- */
function runeCanvas(length: number, seed: number) {
  const PPU = 150;
  const w = Math.round(length * PPU),
    h = 80;
  const { c, g } = canvas(w, h);
  const r = rng(seed);
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);

  const draw = (width: number, color: string, blur: number) => {
    g.save();
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.shadowColor = '#16c8ff';
    g.shadowBlur = blur;
    g.lineWidth = width;
    // guide lines
    g.beginPath();
    g.moveTo(0, 14);
    g.lineTo(w, 14);
    g.moveTo(0, h - 14);
    g.lineTo(w, h - 14);
    g.globalAlpha = 0.55;
    g.stroke();
    g.globalAlpha = 1;
    const rr = rng(seed);
    const step = 46;
    for (let x = 60; x < w - 60; x += step) {
      const cx = x + (rr() - 0.5) * 6;
      const top = 24,
        bot = h - 24;
      g.beginPath();
      g.moveTo(cx, top);
      g.lineTo(cx, bot);
      const n = 1 + Math.floor(rr() * 3);
      for (let i = 0; i < n; i++) {
        const y0 = top + rr() * (bot - top) * 0.6;
        const dir = rr() > 0.5 ? 1 : -1;
        const len = 8 + rr() * 10;
        g.moveTo(cx, y0);
        g.lineTo(cx + dir * len, y0 + (rr() > 0.5 ? 1 : -1) * (6 + rr() * 10));
      }
      if (rr() > 0.7) {
        g.moveTo(cx - 9, (top + bot) / 2);
        g.lineTo(cx + 9, (top + bot) / 2);
      }
      g.stroke();
    }
    g.restore();
  };
  void r;
  draw(7, 'rgba(60,200,255,0.9)', 22);
  draw(3, '#c9fbff', 6);
  return c;
}

/* ---- engraved rim overlay incl. compass rose ---- */
function rimCanvas() {
  const S = 200;
  const W = OW * 2 * S,
    Hh = OD * 2 * S;
  const { c, g } = canvas(W, Hh);
  const X = (x: number) => (x + OW) * S;
  const Y = (z: number) => (z + OD) * S;

  const engraveRect = (hw: number, hd: number, lw: number) => {
    g.lineWidth = lw;
    g.strokeStyle = 'rgba(180,120,66,0.35)';
    g.strokeRect(X(-hw) + 2, Y(-hd) + 2, hw * 2 * S, hd * 2 * S);
    g.strokeStyle = 'rgba(14,6,2,0.85)';
    g.strokeRect(X(-hw), Y(-hd), hw * 2 * S, hd * 2 * S);
  };
  engraveRect(4.06, 3.06, 4);
  engraveRect(3.34, 2.34, 3);

  // carved diamonds between the lines
  const diamond = (x: number, z: number, s: number) => {
    g.beginPath();
    g.moveTo(X(x), Y(z) - s);
    g.lineTo(X(x) + s, Y(z));
    g.lineTo(X(x), Y(z) + s);
    g.lineTo(X(x) - s, Y(z));
    g.closePath();
    g.fillStyle = 'rgba(180,120,66,0.3)';
    g.save();
    g.translate(2, 2);
    g.fill();
    g.restore();
    g.fillStyle = 'rgba(14,6,2,0.8)';
    g.fill();
  };
  for (let x = -2.7; x <= 2.71; x += 0.3) {
    if (Math.abs(x) < 0.7) {
      diamond(x, -2.7, 7); // back (front side hosts compass)
      continue;
    }
    diamond(x, 2.7, 7);
    diamond(x, -2.7, 7);
  }
  for (let z = -1.65; z <= 1.66; z += 0.3) {
    diamond(3.7, z, 7);
    diamond(-3.7, z, 7);
  }

  /* compass rose on the front rim, centred at (0, 2.7) */
  const cx = X(0),
    cy = Y(2.7);
  const R = 0.4 * S;
  g.save();
  g.translate(cx, cy);
  // shadow ring (engraved groove)
  const ring = (rad: number, lw: number) => {
    g.beginPath();
    g.arc(0, 0, rad, 0, Math.PI * 2);
    g.lineWidth = lw;
    g.strokeStyle = 'rgba(14,6,2,0.9)';
    g.stroke();
    g.beginPath();
    g.arc(2, 2, rad, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(190,130,70,0.35)';
    g.lineWidth = 1.5;
    g.stroke();
  };
  ring(R * 0.78, 3);
  ring(R * 0.62, 2);
  // tick marks
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const r0 = R * 0.62,
      r1 = R * (i % 4 === 0 ? 0.78 : 0.7);
    g.beginPath();
    g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    g.strokeStyle = 'rgba(14,6,2,0.8)';
    g.lineWidth = 1.5;
    g.stroke();
  }
  // 8-point star with split light/dark facets (brass inlay)
  const pts = 8;
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2 - Math.PI / 2;
    const long = i % 2 === 0;
    const tip = R * (long ? 1.0 : 0.62);
    const valleyL = a - Math.PI / pts,
      valleyR = a + Math.PI / pts;
    const vr = R * 0.2;
    const tx = Math.cos(a) * tip,
      ty = Math.sin(a) * tip;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(valleyL) * vr, Math.sin(valleyL) * vr);
    g.lineTo(tx, ty);
    g.closePath();
    g.fillStyle = '#e0bb62';
    g.fill();
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(valleyR) * vr, Math.sin(valleyR) * vr);
    g.lineTo(tx, ty);
    g.closePath();
    g.fillStyle = '#8f6a26';
    g.fill();
    g.strokeStyle = 'rgba(30,14,4,0.95)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(valleyL) * vr, Math.sin(valleyL) * vr);
    g.lineTo(tx, ty);
    g.lineTo(Math.cos(valleyR) * vr, Math.sin(valleyR) * vr);
    g.closePath();
    g.stroke();
  }
  // north fleur diamond
  g.beginPath();
  g.moveTo(0, -R * 1.18);
  g.lineTo(R * 0.09, -R * 1.07);
  g.lineTo(0, -R * 0.96 - 2);
  g.lineTo(-R * 0.09, -R * 1.07);
  g.closePath();
  g.fillStyle = '#e8c870';
  g.fill();
  g.strokeStyle = 'rgba(30,14,4,0.95)';
  g.lineWidth = 1.5;
  g.stroke();
  // hub
  g.beginPath();
  g.arc(0, 0, R * 0.09, 0, Math.PI * 2);
  g.fillStyle = '#f0d58a';
  g.fill();
  g.stroke();
  g.restore();
  return c;
}

/* ------------------------------------------------------------------ */
/*  Geometry helpers                                                  */
/* ------------------------------------------------------------------ */
function rectShape(hw: number, hd: number, hole?: [number, number]) {
  const s = new THREE.Shape();
  s.moveTo(-hw, -hd);
  s.lineTo(hw, -hd);
  s.lineTo(hw, hd);
  s.lineTo(-hw, hd);
  s.closePath();
  if (hole) {
    const p = new THREE.Path();
    p.moveTo(-hole[0], -hole[1]);
    p.lineTo(-hole[0], hole[1]);
    p.lineTo(hole[0], hole[1]);
    p.lineTo(hole[0], -hole[1]);
    p.closePath();
    s.holes.push(p);
  }
  return s;
}

function quad(p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3) {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([...p0.toArray(), ...p1.toArray(), ...p2.toArray(), ...p3.toArray()], 3),
  );
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  g.computeVertexNormals();
  return g;
}


export interface EnchantedMapFrameHandle {
  group: THREE.Group;
  runeMats: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

export function createEnchantedMapFrame(): EnchantedMapFrameHandle {
  const textures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const tex = (cv: HTMLCanvasElement, opts?: { srgb?: boolean; repeat?: [number, number]; mirror?: boolean }) => {
    const t = new THREE.CanvasTexture(cv);
    if (opts?.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = opts?.mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
    if (opts?.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
    t.anisotropy = 4;
    textures.push(t);
    return t;
  };
  const oakCanvas = woodCanvas(11);
  const oakMap = tex(oakCanvas, { repeat: [0.24, 0.24], mirror: true });
  const oakBump = tex(oakCanvas, { srgb: false, repeat: [0.24, 0.24], mirror: true });
  const oakMat = new THREE.MeshStandardMaterial({
    map: oakMap,
    bumpMap: oakBump,
    bumpScale: 1.6,
    roughness: 0.62,
    metalness: 0.0,
  });

  const floorCanvas = woodCanvas(23, '#3a2112');
  const floorMat = new THREE.MeshStandardMaterial({
    map: tex(floorCanvas, { repeat: [0.55, 0.8], mirror: true }),
    bumpMap: tex(floorCanvas, { srgb: false, repeat: [0.55, 0.8], mirror: true }),
    bumpScale: 0.8,
    color: 0xc4ae9c,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  const brassCv = brassCanvas();
  const brassMap = tex(brassCv, { repeat: [1, 1], mirror: true });
  const brassMat = new THREE.MeshStandardMaterial({
    map: brassMap,
    bumpMap: tex(brassCv, { srgb: false, mirror: true }),
    bumpScale: 0.6,
    color: 0xffffff,
    metalness: 0.88,
    roughness: 0.38,
    envMapIntensity: 1.5,
  });

  const root = new THREE.Group();

  /* ---- oak body (rim) ---- */
  const bodyGeo = new THREE.ExtrudeGeometry(rectShape(OW, OD, [IW, ID]), {
    depth: H - 0.08,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 1,
  });
  bodyGeo.translate(0, 0, 0.04);
  bodyGeo.rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, oakMat);
  body.castShadow = body.receiveShadow = true;
  root.add(body);

  /* ---- well floor (flat, empty) ---- */
  const floorGeo = new THREE.PlaneGeometry((FW + 0.1) * 2, (FD + 0.1) * 2);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = FLOOR_Y;
  floor.receiveShadow = true;
  root.add(floor);

  // inner underside so the well is a closed tray
  const under = new THREE.Mesh(new THREE.PlaneGeometry(OW * 2, OD * 2).rotateX(Math.PI / 2), oakMat);
  under.position.y = 0.001;
  root.add(under);

  /* ---- sloped inner bevel with arcane runes ---- */
  const tA = 0.395;
  const iw = IW - 0.01,
    id = ID - 0.01;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const sides = [
    { // front (+z)
      p: [v(-iw, tA, id), v(iw, tA, id), v(FW, FLOOR_Y, FD), v(-FW, FLOOR_Y, FD)],
      len: iw * 2,
      seed: 5,
    },
    { // right (+x)
      p: [v(iw, tA, id), v(iw, tA, -id), v(FW, FLOOR_Y, -FD), v(FW, FLOOR_Y, FD)],
      len: id * 2,
      seed: 17,
    },
    { // back (-z)
      p: [v(iw, tA, -id), v(-iw, tA, -id), v(-FW, FLOOR_Y, -FD), v(FW, FLOOR_Y, -FD)],
      len: iw * 2,
      seed: 31,
    },
    { // left (-x)
      p: [v(-iw, tA, -id), v(-iw, tA, id), v(-FW, FLOOR_Y, FD), v(-FW, FLOOR_Y, -FD)],
      len: id * 2,
      seed: 43,
    },
  ];
  const runeMats: THREE.MeshStandardMaterial[] = [];
  const bevelCanvas = woodCanvas(61, '#3d2414');
  sides.forEach((s) => {
    const geo = quad(s.p[0], s.p[1], s.p[2], s.p[3]);
    const map = tex(bevelCanvas, { repeat: [s.len / 4.5, 0.12], mirror: true });
    const emissiveMap = tex(runeCanvas(s.len, s.seed), { repeat: [1, 1] });
    emissiveMap.wrapS = emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.MeshStandardMaterial({
      map,
      color: 0xd0b8a0,
      roughness: 0.7,
      emissive: new THREE.Color(0x22d6ff),
      emissiveMap,
      emissiveIntensity: 2.2,
      side: THREE.DoubleSide,
    });
    runeMats.push(m);
    const mesh = new THREE.Mesh(geo, m);
    mesh.receiveShadow = true;
    root.add(mesh);
  });

  /* ---- engraved rim overlay + compass rose ---- */
  const ringGeo = new THREE.ShapeGeometry(rectShape(OW, OD, [IW, ID]), 1);
  {
    const pos = ringGeo.getAttribute('position');
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = (pos.getX(i) + OW) / (OW * 2);
      uv[i * 2 + 1] = (pos.getY(i) + OD) / (OD * 2);
    }
    ringGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  ringGeo.rotateX(-Math.PI / 2);
  const rimTex = tex(rimCanvas());
  rimTex.wrapS = rimTex.wrapT = THREE.ClampToEdgeWrapping;
  const rim = new THREE.Mesh(
    ringGeo,
    new THREE.MeshStandardMaterial({
      map: rimTex,
      transparent: true,
      roughness: 0.5,
      metalness: 0.35,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  rim.position.y = H + 0.001;
  rim.receiveShadow = true;
  root.add(rim);

  /* ---- brass corner clasps ---- */
  const cx = OW + 0.07,
    cz = OD + 0.07;
  const t = 0.46,
    L = 1.45;
  const cs = new THREE.Shape();
  const sx = cx,
    sy = -cz; // shape y == -world z
  cs.moveTo(sx, sy);
  cs.lineTo(sx - L, sy);
  cs.lineTo(sx - L - 0.2, sy + t / 2);
  cs.lineTo(sx - L, sy + t);
  cs.lineTo(sx - t, sy + t);
  cs.lineTo(sx - t, sy + L);
  cs.lineTo(sx - t / 2, sy + L + 0.2);
  cs.lineTo(sx, sy + L);
  cs.closePath();
  const plateGeo = new THREE.ExtrudeGeometry(cs, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 1,
  });
  plateGeo.rotateX(-Math.PI / 2);

  const wrapX = new RoundedBoxGeometry(0.07, H + 0.04, 1.05, 3, 0.02);
  const wrapZ = new RoundedBoxGeometry(1.15, H + 0.04, 0.07, 3, 0.02);
  const bossGeo = new THREE.SphereGeometry(0.15, 24, 14);
  const bossRing = new THREE.TorusGeometry(0.175, 0.025, 8, 28);
  const rivetGeo = new THREE.SphereGeometry(0.036, 10, 8);

  const clasp = new THREE.Group();
  const plate = new THREE.Mesh(plateGeo, brassMat);
  plate.position.y = H + 0.02 - 0.001;
  clasp.add(plate);
  const wx = new THREE.Mesh(wrapX, brassMat);
  wx.position.set(cx + 0.005, (H + 0.04) / 2 - 0.01, cz - 0.55);
  const wz = new THREE.Mesh(wrapZ, brassMat);
  wz.position.set(cx - 0.6, (H + 0.04) / 2 - 0.01, cz + 0.005);
  clasp.add(wx, wz);
  const boss = new THREE.Mesh(bossGeo, brassMat);
  boss.scale.y = 0.55;
  boss.position.set(cx - 0.235, H + 0.075, cz - 0.235);
  const bring = new THREE.Mesh(bossRing, brassMat);
  bring.rotation.x = Math.PI / 2;
  bring.scale.z = 1.2;
  bring.position.set(cx - 0.235, H + 0.085, cz - 0.235);
  clasp.add(boss, bring);
  [0.75, 1.1].forEach((d) => {
    const r1 = new THREE.Mesh(rivetGeo, brassMat);
    r1.position.set(cx - d, H + 0.085, cz - t / 2);
    const r2 = new THREE.Mesh(rivetGeo, brassMat);
    r2.position.set(cx - t / 2, H + 0.085, cz - d);
    clasp.add(r1, r2);
  });
  // rivets on the vertical wraps
  [0.18, 0.34].forEach((yy) => {
    const a = new THREE.Mesh(rivetGeo, brassMat);
    a.position.set(cx + 0.045, yy, cz - 0.55);
    const b = new THREE.Mesh(rivetGeo, brassMat);
    b.position.set(cx - 0.6, yy, cz + 0.045);
    clasp.add(a, b);
  });
  clasp.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
  });

  [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ].forEach(([mx, mz]) => {
    const c = clasp.clone();
    c.scale.set(mx, 1, mz);
    root.add(c);
  });
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      geometries.push(obj.geometry);
      const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
      ms.forEach((m) => { if (!materials.includes(m)) materials.push(m); });
    }
  });
  return {
    group: root,
    runeMats,
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
