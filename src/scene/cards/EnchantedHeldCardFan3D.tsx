import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AURA_PLANE_HEIGHT,
  AURA_PLANE_WIDTH,
  FACE_HEIGHT,
  FACE_WIDTH,
  createAuraMaterial,
  createCardFoilMaterial,
  createCastBurstMaterial,
  createEmberMaterial,
  createRimParticleMaterial,
  createSeededPointsGeometry,
} from './cardFoilShaders';
import {
  acquireCardBackTexture,
  acquireCardFrontTexture,
  acquireCooldownBadgeTexture,
} from './enchantedCardCanvas';
import {
  CARD_HEIGHT,
  CARD_THICKNESS,
  CARD_WIDTH,
  ELEMENT_STYLES,
  RARITY_STYLES,
  isOnCooldown,
  type CardLanguage,
  type CardRarity,
  type EnchantedSkillCardData,
} from './cardTypes';

export type {
  CardRarity,
  SkillTriggerType,
  EnchantedSkillCardData,
  CardLanguage,
} from './cardTypes';

/* ====================================================================== */
/* Public props                                                             */
/* ====================================================================== */

export interface CastRequest {
  cardId: string;
  /** Increment for every cast so the same card can be cast repeatedly. */
  nonce: number;
}

export interface EnchantedHeldCardFan3DProps {
  /** Cards to display, in fan order (already filtered). */
  cards: EnchantedSkillCardData[];
  language: CardLanguage;
  /** Keyboard / wheel focus card. */
  activeId: string | null;
  /** Card raised into the Hero Inspect pose. */
  inspectedId: string | null;
  /** Hand lowered (only a sliver peeks from the bottom of the view). */
  lowered?: boolean;
  castRequest: CastRequest | null;
  /** World-space Y of the tabletop; defaults to 0.42 m below the camera. */
  tableSurfaceY?: number;
  /** How far in front of the player (metres, horizontal) the card lands on the table. */
  castDistance?: number;
  /** Click on a card in the fan. */
  onInspect: (cardId: string) => void;
  /** Fired at the moment of impact of the 3D cast animation. */
  onCastCard: (card: EnchantedSkillCardData) => void;
  /** Fired when the cast card has fully re-formed in the hand. */
  onCastComplete?: (card: EnchantedSkillCardData) => void;
}

/* ====================================================================== */
/* Tuning constants                                                         */
/* ====================================================================== */

const FAN_DEPTH = 0.55;
const FAN_RADIUS = 0.62;
const CARD_Z_STEP = 0.007;
const DEFAULT_CAST_DISTANCE = 0.95;

const T_BURST = 0.4;
const T_DISSOLVE_START = 0.42;
const T_FLIGHT = 0.45;
const T_END = 0.75; // the dramatic cast animation itself is 0.75 s
const T_RETURN = 1.3;
const RETURN_DURATION = 0.7;

const noRaycast = (): null => null;

/* ====================================================================== */
/* Small math helpers                                                       */
/* ====================================================================== */

function smoothstep(a: number, b: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

class Spring {
  x: number;
  v = 0;
  constructor(x = 0) {
    this.x = x;
  }
  step(target: number, dt: number, k: number, zeta: number): number {
    const c = 2 * zeta * Math.sqrt(k);
    this.v += (k * (target - this.x) - c * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  }
  snap(value: number): void {
    this.x = value;
    this.v = 0;
  }
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/* ====================================================================== */
/* Layout                                                                   */
/* ====================================================================== */

interface FanLayout {
  halfH: number;
  halfW: number;
  stepAngle: number;
  centerY: number;
  inspectDist: number;
  inspectX: number;
  inspectY: number;
  /** sideways shift of the fan (keeps it clear of the bottom-left HUD on wide screens) */
  fanX: number;
}

const DEFAULT_LAYOUT: FanLayout = {
  halfH: 0.256,
  halfW: 0.455,
  stepAngle: 0.09,
  centerY: -0.2,
  inspectDist: 0.36,
  inspectX: 0,
  inspectY: 0,
  fanX: 0,
};

interface FanPose {
  x: number;
  y: number;
  z: number;
  rotZ: number;
  ratio: number;
  theta: number;
}

/** Position of card `i` of `n` on the arc (camera space). `focus` opens a gap around it. */
function fanBasePose(i: number, n: number, focus: number, L: FanLayout, out: FanPose): FanPose {
  const gap = focus >= 0 && i !== focus ? Math.sign(i - focus) * 0.028 : 0;
  const theta = (i - (n - 1) / 2) * L.stepAngle + gap;
  const zOff = (i - (n - 1) / 2) * CARD_Z_STEP;
  const dist = FAN_DEPTH - zOff;
  const ratio = dist / FAN_DEPTH; // keeps the on-screen position independent of the z-stacking
  const pivotY = L.centerY - FAN_RADIUS;
  out.theta = theta;
  out.ratio = ratio;
  out.x = (Math.sin(theta) * FAN_RADIUS + L.fanX) * ratio;
  out.y = (pivotY + Math.cos(theta) * FAN_RADIUS) * ratio;
  out.z = -dist;
  out.rotZ = -theta;
  return out;
}

/* ====================================================================== */
/* Shared mutable state (not React state: updated every frame)              */
/* ====================================================================== */

interface FanCallbacks {
  onInspect: (cardId: string) => void;
  onCastCard: (card: EnchantedSkillCardData) => void;
  onCastComplete?: (card: EnchantedSkillCardData) => void;
}

interface FanShared {
  hoveredId: string | null;
  hoverU: number;
  hoverV: number;
  indexById: Map<string, number>;
  activeIndex: number;
  layout: FanLayout;
  pointer: THREE.Vector2;
  pointScale: number;
  impact: number;
  swayOffset: THREE.Vector3;
  tableY: number | undefined;
  castDistance: number;
  callbacks: FanCallbacks;
  root: THREE.Group | null;
}

/* scratch objects (module-level, frame-sequential) */
const _fwd = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camQ = new THREE.Quaternion();
const _camQInv = new THREE.Quaternion();
const _yawQ = new THREE.Quaternion();
const _flatQ = new THREE.Quaternion();
const _twistQ = new THREE.Quaternion();
const _target = new THREE.Vector3();
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisX = new THREE.Vector3(1, 0, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);

/* ====================================================================== */
/* Card geometry                                                            */
/* ====================================================================== */

function createCardBodyGeometry(): THREE.ExtrudeGeometry {
  const bevel = 0.0007;
  const depth = CARD_THICKNESS - bevel * 2;
  const w = CARD_WIDTH - bevel * 2;
  const h = CARD_HEIGHT - bevel * 2;
  const r = 0.0085;
  const x = -w / 2;
  const y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

interface FanGeometries {
  body: THREE.ExtrudeGeometry;
  face: THREE.PlaneGeometry;
  aura: THREE.PlaneGeometry;
  burst: THREE.PlaneGeometry;
  proxy: THREE.PlaneGeometry;
  badge: THREE.PlaneGeometry;
  rim: THREE.BufferGeometry;
  ember: THREE.BufferGeometry;
}

function createFanGeometries(): FanGeometries {
  return {
    body: createCardBodyGeometry(),
    face: new THREE.PlaneGeometry(FACE_WIDTH, FACE_HEIGHT),
    aura: new THREE.PlaneGeometry(AURA_PLANE_WIDTH, AURA_PLANE_HEIGHT),
    burst: new THREE.PlaneGeometry(0.72, 0.72),
    proxy: new THREE.PlaneGeometry(CARD_WIDTH, CARD_HEIGHT),
    badge: new THREE.PlaneGeometry(0.056, 0.056),
    rim: createSeededPointsGeometry(44, 11),
    ember: createSeededPointsGeometry(150, 29),
  };
}

function createBezelMaterials(rarity: CardRarity): [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial] {
  const rs = RARITY_STYLES[rarity];
  const cap = new THREE.MeshStandardMaterial({
    color: rs.metal,
    metalness: 0.7,
    roughness: 0.32,
    emissive: rs.metal,
    emissiveIntensity: 0.1,
  });
  const side = new THREE.MeshStandardMaterial({
    color: new THREE.Color(rs.metal).multiplyScalar(0.55),
    metalness: 0.8,
    roughness: 0.38,
    emissive: new THREE.Color(rs.primary),
    emissiveIntensity: 0.08,
  });
  return [cap, side];
}

/* ====================================================================== */
/* Per-card runtime                                                         */
/* ====================================================================== */

interface CastState {
  active: boolean;
  t: number;
  initialised: boolean;
  fired: boolean;
  returning: boolean;
  startPos: THREE.Vector3;
  startQuat: THREE.Quaternion;
  tgtPos: THREE.Vector3;
  tgtQuat: THREE.Quaternion;
}

interface CardRuntime {
  age: number;
  delay: number;
  ready: boolean;
  hov: number;
  insp: number;
  cd: number;
  act: number;
  dim: number;
  px: Spring;
  py: Spring;
  pz: Spring;
  rx: Spring;
  ry: Spring;
  rz: Spring;
  sc: Spring;
  cast: CastState;
  bodyTransparent: boolean;
}

function createRuntime(index: number): CardRuntime {
  return {
    age: 0,
    delay: index * 0.05,
    ready: false,
    hov: 0,
    insp: 0,
    cd: 0,
    act: 0,
    dim: 1,
    px: new Spring(),
    py: new Spring(),
    pz: new Spring(),
    rx: new Spring(),
    ry: new Spring(),
    rz: new Spring(),
    sc: new Spring(1),
    cast: {
      active: false,
      t: 0,
      initialised: false,
      fired: false,
      returning: false,
      startPos: new THREE.Vector3(),
      startQuat: new THREE.Quaternion(),
      tgtPos: new THREE.Vector3(),
      tgtQuat: new THREE.Quaternion(),
    },
    bodyTransparent: false,
  };
}

/* ====================================================================== */
/* One physical card (+ its invisible rest-slot hit proxy)                  */
/* ====================================================================== */

interface HeldCardProps {
  card: EnchantedSkillCardData;
  index: number;
  count: number;
  language: CardLanguage;
  isActive: boolean;
  isInspected: boolean;
  anyInspected: boolean;
  lowered: boolean;
  castNonce: number;
  shared: MutableRefObject<FanShared>;
  geos: FanGeometries;
  proxyMaterial: THREE.Material;
}

interface LiveProps {
  card: EnchantedSkillCardData;
  index: number;
  count: number;
  isActive: boolean;
  isInspected: boolean;
  anyInspected: boolean;
  lowered: boolean;
}

function HeldCard({
  card,
  index,
  count,
  language,
  isActive,
  isInspected,
  anyInspected,
  lowered,
  castNonce,
  shared,
  geos,
  proxyMaterial,
}: HeldCardProps) {
  const gl = useThree((s) => s.gl);
  const groupRef = useRef<THREE.Group>(null);
  const proxyRef = useRef<THREE.Mesh>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const badgeRef = useRef<THREE.Mesh>(null);
  const rimRef = useRef<THREE.Points>(null);
  const emberRef = useRef<THREE.Points>(null);
  const burstRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Mesh>(null);

  const liveRef = useRef<LiveProps>({ card, index, count, isActive, isInspected, anyInspected, lowered });
  liveRef.current = { card, index, count, isActive, isInspected, anyInspected, lowered };

  const rt = useMemo(() => createRuntime(index), []); // eslint-disable-line react-hooks/exhaustive-deps
  const poseScratch = useMemo<FanPose>(() => ({ x: 0, y: 0, z: 0, rotZ: 0, ratio: 1, theta: 0 }), []);
  const restScratch = useMemo<FanPose>(() => ({ x: 0, y: 0, z: 0, rotZ: 0, ratio: 1, theta: 0 }), []);

  const rarity = card.rarity;
  const element = card.element;
  const burstTint = ELEMENT_STYLES[element].burst;

  const frontMat = useMemo(() => createCardFoilMaterial(rarity, element, false), [rarity, element]);
  const backMat = useMemo(() => createCardFoilMaterial(rarity, element, true), [rarity, element]);
  const bezel = useMemo(() => createBezelMaterials(rarity), [rarity]);
  const auraMat = useMemo(() => createAuraMaterial(rarity), [rarity]);
  const rimMat = useMemo(() => createRimParticleMaterial(rarity), [rarity]);
  const emberMat = useMemo(() => createEmberMaterial(burstTint), [burstTint]);
  const burstMat = useMemo(() => createCastBurstMaterial(burstTint), [burstTint]);
  const badgeMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        opacity: 0,
      }),
    [],
  );
  const bezelArray = useMemo<THREE.Material[]>(() => [bezel[0], bezel[1]], [bezel]);

  // dispose GPU resources owned by this card
  useEffect(() => () => frontMat.dispose(), [frontMat]);
  useEffect(() => () => backMat.dispose(), [backMat]);
  useEffect(
    () => () => {
      bezel[0].dispose();
      bezel[1].dispose();
    },
    [bezel],
  );
  useEffect(() => () => auraMat.dispose(), [auraMat]);
  useEffect(() => () => rimMat.dispose(), [rimMat]);
  useEffect(() => () => emberMat.dispose(), [emberMat]);
  useEffect(() => () => burstMat.dispose(), [burstMat]);
  useEffect(() => () => badgeMat.dispose(), [badgeMat]);

  // front face texture (re-rendered when content / language changes)
  useEffect(() => {
    const handle = acquireCardFrontTexture(card, language);
    frontMat.uniforms.uMap.value = handle.texture;
    return () => handle.release();
  }, [card, language, frontMat]);

  useEffect(() => {
    const handle = acquireCardBackTexture();
    backMat.uniforms.uMap.value = handle.texture;
    return () => handle.release();
  }, [backMat]);

  // cooldown badge texture
  const cooldownNow = Math.max(0, card.currentCooldown ?? 0);
  const cooldownTotal = Math.max(card.cooldownTurns ?? 0, cooldownNow);
  useEffect(() => {
    if (cooldownNow <= 0) return;
    const handle = acquireCooldownBadgeTexture(cooldownNow, cooldownTotal);
    badgeMat.map = handle.texture;
    badgeMat.needsUpdate = true;
    return () => handle.release();
  }, [cooldownNow, cooldownTotal, badgeMat]);

  // start cast
  useEffect(() => {
    if (castNonce > 0 && !rt.cast.active) {
      const c = rt.cast;
      c.active = true;
      c.t = 0;
      c.initialised = false;
      c.fired = false;
      c.returning = false;
    }
  }, [castNonce, rt]);

  useEffect(
    () => () => {
      const id = card.id;
      if (shared.current.hoveredId === id) {
        shared.current.hoveredId = null;
        gl.domElement.style.cursor = '';
      }
    },
    [card.id, shared, gl],
  );

  useFrame((state, delta) => {
    const g = groupRef.current;
    const proxy = proxyRef.current;
    if (!g || !proxy) return;
    const dt = Math.min(delta, 1 / 30);
    const live = liveRef.current;
    const sh = shared.current;
    const L = sh.layout;
    const t = state.clock.elapsedTime;
    const cs = rt.cast;
    rt.age += dt;

    const c = live.card;
    const n = live.count;
    const i = live.index;
    const casting = cs.active;
    const hovered = sh.hoveredId === c.id && !live.anyInspected && !casting;
    const onCd = isOnCooldown(c);

    rt.hov = THREE.MathUtils.damp(rt.hov, hovered ? 1 : 0, 9, dt);
    rt.insp = THREE.MathUtils.damp(rt.insp, live.isInspected ? 1 : 0, 7, dt);
    rt.cd = THREE.MathUtils.damp(rt.cd, onCd ? 1 : 0, 5, dt);
    rt.act = THREE.MathUtils.damp(rt.act, live.isActive ? 1 : 0, 8, dt);
    const dimTarget = live.anyInspected && !live.isInspected ? 0.5 : hovered || live.isActive ? 1 : 0.86;
    rt.dim = THREE.MathUtils.damp(rt.dim, dimTarget, 6, dt);

    /* ---- rest-slot proxy pose (stable hit-testing, independent of hover pop) ---- */
    const rest = fanBasePose(i, n, -1, L, restScratch);
    proxy.position.set(rest.x, rest.y, rest.z);
    proxy.rotation.set(-0.2, 0, rest.rotZ, 'ZXY');
    proxy.scale.setScalar(rest.ratio);

    /* ---- target pose ---- */
    const focusIdx =
      sh.hoveredId !== null && !live.anyInspected ? (sh.indexById.get(sh.hoveredId) ?? -1) : sh.activeIndex;
    const pose = fanBasePose(i, n, focusIdx, L, poseScratch);

    let tx: number;
    let ty: number;
    let tz: number;
    let rx: number;
    let ry: number;
    let rz: number;
    let sc: number;
    if (live.isInspected) {
      tx = L.inspectX + Math.sin(t * 0.9) * 0.002;
      ty = L.inspectY + Math.sin(t * 1.3) * 0.003;
      tz = -L.inspectDist;
      rx = -sh.pointer.y * 0.38 + Math.sin(t * 0.8) * 0.02;
      ry = sh.pointer.x * 0.5;
      rz = 0;
      sc = 1;
    } else {
      const lift = rt.hov * 0.034 + rt.act * 0.014;
      tx = pose.x + Math.sin(pose.theta) * lift * pose.ratio;
      ty = pose.y + Math.cos(pose.theta) * lift * pose.ratio;
      tz = pose.z + rt.hov * 0.05 + rt.act * 0.008;
      const tiltY = (sh.hoverU - 0.5) * 0.45;
      const tiltX = -(sh.hoverV - 0.5) * 0.35;
      rx = -0.2 * (1 - rt.hov * 0.6) + tiltX * rt.hov;
      ry = tiltY * rt.hov;
      rz = pose.rotZ * (1 - 0.45 * rt.hov);
      sc = (1 + rt.hov * 0.07 + rt.act * 0.025) * pose.ratio;
    }

    /* ---- first frame: deal in from below ---- */
    if (!rt.ready) {
      rt.ready = true;
      rt.px.snap(tx);
      rt.py.snap(ty - 0.14);
      rt.pz.snap(tz);
      rt.rx.snap(rx);
      rt.ry.snap(ry);
      rt.rz.snap(rz);
      rt.sc.snap(sc * 0.9);
    }

    let dissolve = 0;
    let emberProgress = 0;
    let burstProgress = 0;

    if (cs.active) {
      /* =================== CAST ANIMATION =================== */
      if (!cs.initialised) {
        cs.initialised = true;
        cs.startPos.copy(g.position);
        cs.startQuat.copy(g.quaternion);
      }
      cs.t += dt;
      const T = cs.t;

      if (T < T_RETURN) {
        // landing spot on the oak table, in camera space
        const cam = state.camera;
        cam.getWorldPosition(_camPos);
        cam.getWorldQuaternion(_camQ);
        _camQInv.copy(_camQ).invert();
        cam.getWorldDirection(_fwd);
        _fwd.y = 0;
        if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, -1);
        _fwd.normalize();
        const tableY = (sh.tableY ?? _camPos.y - 0.42) + CARD_THICKNESS * 0.7;
        _target.copy(_camPos).addScaledVector(_fwd, sh.castDistance);
        _target.y = tableY;
        cs.tgtPos.copy(_target).sub(_camPos).applyQuaternion(_camQInv).sub(sh.swayOffset);
        const yaw = Math.atan2(-_fwd.x, -_fwd.z);
        _yawQ.setFromAxisAngle(_axisY, yaw);
        _flatQ.setFromAxisAngle(_axisX, -Math.PI / 2);
        _twistQ.setFromAxisAngle(_axisZ, (hashId(c.id) - 0.5) * 0.3);
        cs.tgtQuat.copy(_camQInv).multiply(_yawQ).multiply(_flatQ).multiply(_twistQ);

        const u = Math.min(T / T_FLIGHT, 1);
        const e = 1 - Math.pow(1 - u, 3);
        g.position.lerpVectors(cs.startPos, cs.tgtPos, e);
        g.position.y += Math.sin(u * Math.PI) * 0.07;
        g.quaternion.slerpQuaternions(cs.startQuat, cs.tgtQuat, smoothstep(0, 1, u));
        g.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.16);

        if (!cs.fired && T >= T_BURST) {
          cs.fired = true;
          sh.impact = 1;
          sh.callbacks.onCastCard(c);
        }
        dissolve = smoothstep(T_DISSOLVE_START, T_END, T);
        emberProgress = THREE.MathUtils.clamp((T - T_DISSOLVE_START) / 0.9, 0, 1);
        burstProgress = THREE.MathUtils.clamp((T - T_BURST) / 0.75, 0, 1);
      } else {
        if (!cs.returning) {
          cs.returning = true;
          rt.px.snap(tx);
          rt.py.snap(ty);
          rt.pz.snap(tz);
          rt.rx.snap(rx);
          rt.ry.snap(ry);
          rt.rz.snap(rz);
          rt.sc.snap(sc);
        }
        const rT = (T - T_RETURN) / RETURN_DURATION;
        dissolve = 1 - smoothstep(0, 1, rT);
        if (rT >= 1) {
          cs.active = false;
          dissolve = 0;
          sh.callbacks.onCastComplete?.(c);
        }
        applySprings(g, rt, tx, ty, tz, rx, ry, rz, sc, dt, live.isInspected);
      }
    } else {
      applySprings(g, rt, tx, ty, tz, rx, ry, rz, sc, dt, live.isInspected);
      if (rt.age < rt.delay + 0.75) {
        dissolve = 1 - smoothstep(0, 1, (rt.age - rt.delay) / 0.7);
      }
    }

    /* ---- uniforms ---- */
    const rs = RARITY_STYLES[c.rarity];
    for (const m of [frontMat, backMat]) {
      const u = m.uniforms;
      u.uTime.value = t;
      u.uHover.value = rt.hov;
      u.uInspect.value = rt.insp;
      u.uCooldown.value = rt.cd;
      u.uDissolve.value = dissolve;
      u.uDim.value = rt.dim;
      u.uRune.value = 0.25 + rt.act * 0.6 + rt.insp * 0.7 + (cs.active ? 0.8 : 0);
    }

    // body (bezel) fade
    const bodyOpacity = 1 - smoothstep(0.05, 0.6, dissolve);
    const wantTransparent = dissolve > 0.001;
    if (wantTransparent !== rt.bodyTransparent) {
      rt.bodyTransparent = wantTransparent;
      bezel[0].transparent = wantTransparent;
      bezel[1].transparent = wantTransparent;
      bezel[0].needsUpdate = true;
      bezel[1].needsUpdate = true;
    }
    bezel[0].opacity = bodyOpacity;
    bezel[1].opacity = bodyOpacity;
    if (bodyRef.current) bodyRef.current.visible = bodyOpacity > 0.01;
    g.visible = dissolve < 0.999 || emberProgress > 0 || burstProgress > 0;

    // aura
    const auraIntensity =
      (rs.aura * 0.8 + rt.hov * 0.5 + rt.insp * 0.55 + rt.act * 0.25 + (cs.active ? 0.5 : 0)) *
      (1 - dissolve) *
      (1 - 0.65 * rt.cd);
    auraMat.uniforms.uIntensity.value = auraIntensity;
    auraMat.uniforms.uTime.value = t;
    if (auraRef.current) auraRef.current.visible = auraIntensity > 0.01;

    // rim particles: Active / Legendary / Mythic
    const rimBase = c.rarity === 'legendary' || c.rarity === 'mythic' ? 0.7 : 0;
    const rimActive = c.skillKind === 'active' ? (rt.act * 0.8 + rt.hov * 0.5 + rt.insp * 0.5) : 0;
    const rimIntensity = Math.min(1.3, rimBase + rimActive) * (1 - dissolve) * (1 - rt.cd * 0.8);
    rimMat.uniforms.uIntensity.value = rimIntensity;
    rimMat.uniforms.uTime.value = t;
    rimMat.uniforms.uScale.value = sh.pointScale;
    if (rimRef.current) rimRef.current.visible = rimIntensity > 0.02;

    // embers + rune burst
    emberMat.uniforms.uProgress.value = emberProgress;
    emberMat.uniforms.uScale.value = sh.pointScale;
    if (emberRef.current) emberRef.current.visible = emberProgress > 0 && emberProgress < 1;
    burstMat.uniforms.uProgress.value = burstProgress;
    burstMat.uniforms.uTime.value = t;
    if (burstRef.current) burstRef.current.visible = burstProgress > 0 && burstProgress < 1;

    // cooldown badge (remaining turns ring)
    if (badgeRef.current) {
      badgeMat.opacity = rt.cd * (1 - dissolve);
      badgeRef.current.visible = badgeMat.opacity > 0.02 && badgeMat.map !== null;
    }
  });

  const onOver = (e: ThreeEvent<PointerEvent>): void => {
    if (rt.cast.active) return;
    e.stopPropagation();
    const sh = shared.current;
    sh.hoveredId = card.id;
    if (e.uv) {
      sh.hoverU = e.uv.x;
      sh.hoverV = e.uv.y;
    }
    gl.domElement.style.cursor = 'pointer';
  };
  const onMove = (e: ThreeEvent<PointerEvent>): void => {
    if (rt.cast.active) return;
    e.stopPropagation();
    const sh = shared.current;
    if (sh.hoveredId !== card.id) {
      sh.hoveredId = card.id;
      gl.domElement.style.cursor = 'pointer';
    }
    if (e.uv) {
      sh.hoverU = THREE.MathUtils.lerp(sh.hoverU, e.uv.x, 0.35);
      sh.hoverV = THREE.MathUtils.lerp(sh.hoverV, e.uv.y, 0.35);
    }
  };
  const onOut = (): void => {
    const sh = shared.current;
    if (sh.hoveredId === card.id) {
      sh.hoveredId = null;
      sh.hoverU = 0.5;
      sh.hoverV = 0.5;
      gl.domElement.style.cursor = '';
    }
  };
  const onClick = (e: ThreeEvent<MouseEvent>): void => {
    if (rt.cast.active) return;
    e.stopPropagation();
    shared.current.callbacks.onInspect(card.id);
  };

  return (
    <>
      {/* invisible, rest-pose hit proxy */}
      <mesh
        ref={proxyRef}
        geometry={geos.proxy}
        material={proxyMaterial}
        onPointerOver={onOver}
        onPointerMove={onMove}
        onPointerOut={onOut}
        onClick={onClick}
      />

      <group ref={groupRef}>
        <mesh ref={auraRef} geometry={geos.aura} material={auraMat} position={[0, 0, -0.0034]} raycast={noRaycast} />
        <mesh ref={bodyRef} geometry={geos.body} material={bezelArray} raycast={noRaycast} />
        <mesh geometry={geos.face} material={frontMat} position={[0, 0, CARD_THICKNESS / 2 + 0.0002]} raycast={noRaycast} />
        <mesh
          geometry={geos.face}
          material={backMat}
          position={[0, 0, -(CARD_THICKNESS / 2 + 0.0002)]}
          rotation={[0, Math.PI, 0]}
          raycast={noRaycast}
        />
        <mesh
          ref={badgeRef}
          geometry={geos.badge}
          material={badgeMat}
          position={[0, 0.012, CARD_THICKNESS / 2 + 0.0008]}
          raycast={noRaycast}
          visible={false}
        />
        <points
          ref={rimRef}
          geometry={geos.rim}
          material={rimMat}
          frustumCulled={false}
          raycast={noRaycast}
          visible={false}
        />
        <points
          ref={emberRef}
          geometry={geos.ember}
          material={emberMat}
          frustumCulled={false}
          raycast={noRaycast}
          visible={false}
        />
        <mesh
          ref={burstRef}
          geometry={geos.burst}
          material={burstMat}
          position={[0, 0, 0.006]}
          raycast={noRaycast}
          visible={false}
        />
      </group>
    </>
  );
}

function applySprings(
  g: THREE.Group,
  rt: CardRuntime,
  tx: number,
  ty: number,
  tz: number,
  rx: number,
  ry: number,
  rz: number,
  sc: number,
  dt: number,
  inspected: boolean,
): void {
  const k = inspected ? 130 : 190;
  const zeta = inspected ? 0.62 : 0.74;
  g.position.set(
    rt.px.step(tx, dt, k, zeta),
    rt.py.step(ty, dt, k, zeta),
    rt.pz.step(tz, dt, k, zeta),
  );
  g.rotation.set(rt.rx.step(rx, dt, k * 0.8, 0.8), rt.ry.step(ry, dt, k * 0.8, 0.8), rt.rz.step(rz, dt, k, zeta), 'ZXY');
  g.scale.setScalar(rt.sc.step(sc, dt, k, zeta));
}

/* ====================================================================== */
/* The fan                                                                  */
/* ====================================================================== */

export function EnchantedHeldCardFan3D({
  cards,
  language,
  activeId,
  inspectedId,
  lowered = false,
  castRequest,
  tableSurfaceY,
  castDistance,
  onInspect,
  onCastCard,
  onCastComplete,
}: EnchantedHeldCardFan3DProps) {
  const gl = useThree((s) => s.gl);
  const rootRef = useRef<THREE.Group>(null);
  const swayRef = useRef<THREE.Group>(null);

  const geos = useMemo(() => createFanGeometries(), []);
  useEffect(
    () => () => {
      geos.body.dispose();
      geos.face.dispose();
      geos.aura.dispose();
      geos.burst.dispose();
      geos.proxy.dispose();
      geos.badge.dispose();
      geos.rim.dispose();
      geos.ember.dispose();
    },
    [geos],
  );

  const proxyMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }),
    [],
  );
  useEffect(() => () => proxyMaterial.dispose(), [proxyMaterial]);

  const shared = useRef<FanShared>({
    hoveredId: null,
    hoverU: 0.5,
    hoverV: 0.5,
    indexById: new Map<string, number>(),
    activeIndex: -1,
    layout: { ...DEFAULT_LAYOUT },
    pointer: new THREE.Vector2(),
    pointScale: 800,
    impact: 0,
    swayOffset: new THREE.Vector3(),
    tableY: tableSurfaceY,
    castDistance: castDistance ?? DEFAULT_CAST_DISTANCE,
    callbacks: { onInspect, onCastCard, onCastComplete },
    root: null,
  });

  // keep shared state in sync with props
  const indexById = useMemo(() => {
    const map = new Map<string, number>();
    cards.forEach((c, i) => map.set(c.id, i));
    return map;
  }, [cards]);
  shared.current.indexById = indexById;
  shared.current.activeIndex = activeId !== null ? (indexById.get(activeId) ?? -1) : -1;
  shared.current.tableY = tableSurfaceY;
  shared.current.castDistance = castDistance ?? DEFAULT_CAST_DISTANCE;
  shared.current.callbacks = { onInspect, onCastCard, onCastComplete };

  const anyInspected = inspectedId !== null && indexById.has(inspectedId);
  const countRef = useRef(cards.length);
  countRef.current = cards.length;
  const loweredRef = useRef(lowered);
  loweredRef.current = lowered;
  const anyInspectedRef = useRef(anyInspected);
  anyInspectedRef.current = anyInspected;

  // reset the cursor when the fan unmounts
  useEffect(() => {
    const el = gl.domElement;
    return () => {
      el.style.cursor = '';
    };
  }, [gl]);

  useFrame((state, delta) => {
    const root = rootRef.current;
    const sway = swayRef.current;
    if (!root || !sway) return;
    const dt = Math.min(delta, 1 / 30);
    const sh = shared.current;
    const cam = state.camera;
    const t = state.clock.elapsedTime;

    // Anchor to the (first-person) camera. Runs before render, so there is no visible lag
    // as long as the camera controller updates earlier in the same frame.
    cam.getWorldPosition(root.position);
    cam.getWorldQuaternion(root.quaternion);

    const persp = cam as THREE.PerspectiveCamera;
    const fov = persp.isPerspectiveCamera ? persp.fov : 50;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
    const L = sh.layout;
    L.halfH = FAN_DEPTH * tanHalf;
    L.halfW = L.halfH * aspect;
    const n = Math.max(1, countRef.current);
    const spacing = THREE.MathUtils.clamp((L.halfW * 1.5) / n, 0.016, 0.058);
    L.stepAngle = spacing / FAN_RADIUS;
    L.centerY = -L.halfH * (loweredRef.current || anyInspectedRef.current ? 1.2 : 0.8);
    L.inspectDist = THREE.MathUtils.clamp(CARD_HEIGHT / (0.62 * 2 * tanHalf), 0.3, 0.55);
    L.inspectX = aspect > 1.4 ? L.inspectDist * tanHalf * aspect * 0.14 : 0;
    L.inspectY = 0.004;
    L.fanX = aspect > 1.4 ? L.halfW * 0.15 : 0;
    sh.pointScale = (state.size.height * gl.getPixelRatio()) / (2 * tanHalf);

    // smoothed pointer for parallax + inspect tilt
    sh.pointer.x = THREE.MathUtils.damp(sh.pointer.x, state.pointer.x, 6, dt);
    sh.pointer.y = THREE.MathUtils.damp(sh.pointer.y, state.pointer.y, 6, dt);

    // organic breathing + parallax sway + cast impact kick
    sh.impact = THREE.MathUtils.damp(sh.impact, 0, 5, dt);
    const breathe = Math.sin(t * 1.15) * 0.0025;
    const kick = Math.sin(t * 38) * 0.004 * sh.impact;
    sway.position.set(sh.pointer.x * 0.012, sh.pointer.y * 0.006 + breathe + kick, 0);
    sway.rotation.set(Math.sin(t * 0.9) * 0.006 + sh.pointer.y * 0.012, 0, -sh.pointer.x * 0.02);
    sh.swayOffset.copy(sway.position);
  });

  return (
    <group ref={rootRef}>
      <pointLight position={[0.12, 0.22, 0.3]} intensity={0.9} distance={2.5} decay={2} color="#ffe2b0" />
      <group ref={swayRef}>
        {cards.map((card, i) => (
          <HeldCard
            key={card.id}
            card={card}
            index={i}
            count={cards.length}
            language={language}
            isActive={card.id === activeId}
            isInspected={card.id === inspectedId}
            anyInspected={anyInspected}
            lowered={lowered}
            castNonce={castRequest && castRequest.cardId === card.id ? castRequest.nonce : 0}
            shared={shared}
            geos={geos}
            proxyMaterial={proxyMaterial}
          />
        ))}
      </group>
    </group>
  );
}

export default EnchantedHeldCardFan3D;
