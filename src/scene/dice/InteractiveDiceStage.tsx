/**
 * InteractiveDiceStage.tsx
 *
 *  - <InteractiveRollingDie3D />  drop-in replacement for the platform's RollingDie3D
 *    (must live inside an R3F <Canvas>, world origin = table coordinates).
 *  - <InteractiveDiceStage />     ready-made <Canvas> with the oak tavern table, lights and
 *    procedural environment, rendering any number of dice.
 */
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import {
  TABLE_Y,
  TOSS_IMPACT_STRENGTH,
  TOSS_IMPACT_TIMES,
  clamp01,
  createTossState,
  getBodyProfile,
  getLandingQuaternion,
  hashString,
  mulberry32,
  normalizeD20,
  normalizeD6,
  sampleDiceTossState,
  smoothstep,
  type DieKind,
  type Vec3Tuple,
} from './diceMath';
import { ArcaneD20Mesh, ArcaneD6Mesh, ArcaneHoloDieMesh, createDieRuntime, type DieGlow } from './FantasyDiceMeshes';
import {
  RING_TONE_COLORS,
  createRuneRingUniforms,
  runeRingFragment,
  runeRingVertex,
  setRuneRingTone,
  type RingTone,
  type RuneRingUniforms,
} from './diceShaders';
import { CrackleBolts, ParticlePool } from './diceFx';
import { createOakTextures } from './diceTextures';

/* -------------------------------------------------------------------------- */
/* Public props (drop-in compatible with RollingDie3D)                         */
/* -------------------------------------------------------------------------- */

export interface InteractiveRollingDieProps {
  nonce: number;
  dieKind: 'd6' | 'd20' | 'custom-holo';
  sides: number;
  resultNumber: number;
  customLabel?: string;
  isSecret?: boolean;
  isCrit?: boolean;
  isFail?: boolean;
  viewerRole?: 'dm' | 'player';
  startPosition?: [number, number, number];
  landPosition?: [number, number, number];
  fastMode?: boolean;
  onSettled?: () => void;
}

export const DEFAULT_LAND_POSITION: [number, number, number] = [0.84, TABLE_Y, 0.24];

/* -------------------------------------------------------------------------- */
/* FX layer (sparks, runes, embers, smoke, crackle, shockwaves)                */
/* -------------------------------------------------------------------------- */

export type FxTone = RingTone;

export interface DiceFxHandle {
  impact(x: number, y: number, z: number, strength: number, tone: FxTone): void;
  shockwave(x: number, y: number, z: number, tone: FxTone, radius: number, delay?: number): void;
  embers(x: number, y: number, z: number, duration: number, tone: FxTone): void;
  smoke(x: number, y: number, z: number, count: number): void;
  crackle(x: number, y: number, z: number, duration: number, tone: FxTone, radius: number): void;
  /** Persistent pulsing rune seal on the table (amount 0..1, 0 hides it). */
  runeRing(x: number, y: number, z: number, amount: number, tone: FxTone, radius: number): void;
}

interface RingSlot {
  mesh: THREE.Mesh;
  uniforms: RuneRingUniforms;
  material: THREE.ShaderMaterial;
  active: boolean;
  t: number;
  duration: number;
}

interface Emitter {
  x: number;
  y: number;
  z: number;
  remaining: number;
  tone: FxTone;
  acc: number;
}

interface CrackleState {
  remaining: number;
  total: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  regen: number;
}

const PARTICLE_COLORS: Readonly<Record<FxTone, { main: readonly [number, number, number]; hot: readonly [number, number, number] }>> = {
  gold: { main: [1, 0.72, 0.2], hot: [1, 0.95, 0.7] },
  crimson: { main: [1, 0.1, 0.15], hot: [1, 0.5, 0.4] },
  arcane: { main: [0.3, 0.85, 1], hot: [0.75, 0.6, 1] },
  violet: { main: [0.7, 0.25, 1], hot: [1, 0.6, 1] },
};

function createFxRig() {
  const root = new THREE.Group();
  const sparks = new ParticlePool({ capacity: 320, blending: THREE.AdditiveBlending });
  const stars = new ParticlePool({ capacity: 220, blending: THREE.AdditiveBlending, star: true });
  const smoke = new ParticlePool({ capacity: 90, blending: THREE.NormalBlending, soft: true });
  const bolts = new CrackleBolts('#ff2040', 9, 9);
  root.add(sparks.points, stars.points, smoke.points, bolts.lines);

  const ringGeo = new THREE.PlaneGeometry(2, 2);
  ringGeo.rotateX(-Math.PI / 2);
  const makeSlot = (): RingSlot => {
    const uniforms = createRuneRingUniforms('arcane');
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: runeRingVertex,
      fragmentShader: runeRingFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(ringGeo, material);
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;
    root.add(mesh);
    return { mesh, uniforms, material, active: false, t: 0, duration: 1 };
  };
  const rings: RingSlot[] = [makeSlot(), makeSlot(), makeSlot()];
  const persistent = makeSlot();
  persistent.uniforms.uPersistent.value = 1;

  const dispose = (): void => {
    sparks.dispose();
    stars.dispose();
    smoke.dispose();
    bolts.dispose();
    ringGeo.dispose();
    for (const r of [...rings, persistent]) r.material.dispose();
  };

  return { root, sparks, stars, smoke, bolts, rings, persistent, dispose };
}

interface DiceFxLayerProps {
  tableY: number;
}

const DiceFxLayer = forwardRef<DiceFxHandle, DiceFxLayerProps>(function DiceFxLayer({ tableY }, ref) {
  const rig = useMemo(createFxRig, []);
  const emitters = useRef<Emitter[]>([]);
  const crackleState = useRef<CrackleState | null>(null);
  const ringCursor = useRef(0);
  const rand = useRef(mulberry32(0xfeed));
  const delays = useRef<number[]>([0, 0, 0]);

  useEffect(() => () => rig.dispose(), [rig]);

  useImperativeHandle(
    ref,
    (): DiceFxHandle => ({
      impact(x, y, z, strength, tone) {
        const r = rand.current;
        const pal = PARTICLE_COLORS[tone];
        const n = Math.round(8 + 24 * strength);
        for (let i = 0; i < n; i++) {
          const a = r() * Math.PI * 2;
          const sp = (0.12 + r() * 0.5) * (0.45 + strength);
          const c = r() < 0.35 ? pal.hot : pal.main;
          rig.sparks.emit({
            x, y: y + 0.002, z,
            vx: Math.cos(a) * sp, vy: (0.25 + r() * 0.7) * (0.55 + 0.6 * strength), vz: Math.sin(a) * sp,
            life: 0.35 + r() * 0.55,
            size: 0.0045 + r() * 0.006, sizeEnd: 0.001,
            r: c[0], g: c[1], b: c[2],
            alpha: 1, gravity: 4.5, drag: 0.8,
          });
        }
        if (strength > 0.4) {
          for (let i = 0; i < 4; i++) {
            const a = r() * Math.PI * 2;
            rig.stars.emit({
              x, y: y + 0.01, z,
              vx: Math.cos(a) * 0.05, vy: 0.08 + r() * 0.16, vz: Math.sin(a) * 0.05,
              life: 0.7 + r() * 0.5,
              size: 0.014 + r() * 0.012, sizeEnd: 0.004,
              r: pal.hot[0], g: pal.hot[1], b: pal.hot[2],
              alpha: 0.95, gravity: 0, drag: 1.2,
            });
          }
        }
        this.shockwave(x, y, z, tone, 0.07 + 0.09 * strength);
      },

      shockwave(x, y, z, tone, radius, delay = 0) {
        const idx = ringCursor.current % rig.rings.length;
        ringCursor.current++;
        const slot = rig.rings[idx];
        slot.mesh.position.set(x, y + 0.0015, z);
        slot.mesh.scale.setScalar(radius);
        setRuneRingTone(slot.uniforms, tone);
        slot.uniforms.uPersistent.value = 0;
        slot.uniforms.uIntensity.value = 1;
        slot.uniforms.uRunes.value = 22 + Math.floor(radius * 30);
        slot.active = true;
        slot.t = 0;
        slot.duration = 0.7 + radius * 1.6;
        delays.current[idx] = delay;
      },

      embers(x, y, z, duration, tone) {
        emitters.current.push({ x, y, z, remaining: duration, tone, acc: 0 });
      },

      smoke(x, y, z, count) {
        const r = rand.current;
        for (let i = 0; i < count; i++) {
          rig.smoke.emit({
            x: x + (r() - 0.5) * 0.05, y: y + 0.02 + r() * 0.03, z: z + (r() - 0.5) * 0.05,
            vx: (r() - 0.5) * 0.05, vy: 0.04 + r() * 0.07, vz: (r() - 0.5) * 0.05,
            life: 1.4 + r() * 0.9,
            size: 0.03, sizeEnd: 0.13 + r() * 0.06,
            r: 0.22, g: 0.03, b: 0.07,
            alpha: 0.55, gravity: -0.01, drag: 0.9,
          });
        }
      },

      crackle(x, y, z, duration, tone, radius) {
        const c = RING_TONE_COLORS[tone][0];
        rig.bolts.setColor(c);
        crackleState.current = { remaining: duration, total: duration, x, y, z, radius, regen: 0 };
      },

      runeRing(x, y, z, amount, tone, radius) {
        const p = rig.persistent;
        if (amount <= 0.002) {
          p.mesh.visible = false;
          return;
        }
        p.mesh.visible = true;
        p.mesh.position.set(x, y + 0.0015, z);
        p.mesh.scale.setScalar(radius);
        setRuneRingTone(p.uniforms, tone);
        p.uniforms.uPersistent.value = 1;
        p.uniforms.uIntensity.value = amount * (0.8 + 0.2 * Math.sin(performance.now() * 0.004));
        p.uniforms.uRunes.value = 24;
      },
    }),
    [rig],
  );

  useFrame(({ camera, gl, clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = clock.elapsedTime;
    const cam = camera as THREE.PerspectiveCamera;
    const scale = cam.isPerspectiveCamera ? gl.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) : 800;
    rig.sparks.setViewScale(scale);
    rig.stars.setViewScale(scale);
    rig.smoke.setViewScale(scale);

    // continuous emitters (rising star embers)
    const r = rand.current;
    for (let i = emitters.current.length - 1; i >= 0; i--) {
      const e = emitters.current[i];
      e.remaining -= dt;
      e.acc += dt * 60;
      const pal = PARTICLE_COLORS[e.tone];
      while (e.acc >= 1) {
        e.acc -= 1;
        const a = r() * Math.PI * 2;
        const rad = Math.sqrt(r()) * 0.06;
        const c = r() < 0.5 ? pal.hot : pal.main;
        rig.stars.emit({
          x: e.x + Math.cos(a) * rad, y: e.y + 0.01 + r() * 0.04, z: e.z + Math.sin(a) * rad,
          vx: (r() - 0.5) * 0.04, vy: 0.08 + r() * 0.2, vz: (r() - 0.5) * 0.04,
          life: 1.2 + r() * 1.1,
          size: 0.012 + r() * 0.014, sizeEnd: 0.003,
          r: c[0], g: c[1], b: c[2],
          alpha: 1, gravity: -0.03, drag: 0.35,
        });
      }
      if (e.remaining <= 0) emitters.current.splice(i, 1);
    }

    // crackle
    const cs = crackleState.current;
    if (cs) {
      cs.remaining -= dt;
      cs.regen -= dt;
      if (cs.regen <= 0) {
        cs.regen = 0.04;
        rig.bolts.regenerate(cs.x, cs.y, cs.z, cs.radius);
      }
      const env = clamp01(cs.remaining / cs.total);
      const flick = Math.random() < 0.3 ? 0.2 : 1;
      rig.bolts.setOpacity(cs.remaining > 0 ? env * flick : 0);
      if (cs.remaining <= 0) crackleState.current = null;
    }

    rig.sparks.update(dt, tableY);
    rig.stars.update(dt, tableY);
    rig.smoke.update(dt, tableY);

    // shockwave rings
    rig.rings.forEach((slot, idx) => {
      if (!slot.active) {
        slot.mesh.visible = false;
        return;
      }
      delays.current[idx] -= dt;
      if (delays.current[idx] > 0) {
        slot.mesh.visible = false;
        return;
      }
      slot.t += dt;
      const prog = slot.t / slot.duration;
      if (prog >= 1) {
        slot.active = false;
        slot.mesh.visible = false;
        return;
      }
      slot.mesh.visible = true;
      slot.uniforms.uProgress.value = prog;
      slot.uniforms.uTime.value = time;
    });
    rig.persistent.uniforms.uTime.value = time;
  });

  return <primitive object={rig.root} />;
});

/* -------------------------------------------------------------------------- */
/* InteractiveRollingDie3D                                                     */
/* -------------------------------------------------------------------------- */

const BASE_DURATION: Readonly<Record<DieKind, number>> = { d6: 2.1, d20: 2.5, 'custom-holo': 2.7 };
const HOLO_LEVITATION = 0.04;

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

const _swayQ = new THREE.Quaternion();
const _Y = new THREE.Vector3(0, 1, 0);

export function InteractiveRollingDie3D(props: InteractiveRollingDieProps) {
  const { nonce, dieKind, resultNumber, customLabel, isSecret = false, viewerRole = 'dm', fastMode = false, onSettled } = props;

  const landX = props.landPosition?.[0] ?? DEFAULT_LAND_POSITION[0];
  const landY = props.landPosition?.[1] ?? DEFAULT_LAND_POSITION[1];
  const landZ = props.landPosition?.[2] ?? DEFAULT_LAND_POSITION[2];
  const land = useMemo<Vec3Tuple>(() => [landX, landY, landZ], [landX, landY, landZ]);

  const sx = props.startPosition?.[0] ?? landX - 0.45;
  const sy = props.startPosition?.[1] ?? landY + 0.55;
  const sz = props.startPosition?.[2] ?? landZ + 0.42;
  const start = useMemo<Vec3Tuple>(() => [sx, sy, sz], [sx, sy, sz]);

  // exact result actually shown on the die
  const result = dieKind === 'd6' ? normalizeD6(resultNumber) : dieKind === 'd20' ? normalizeD20(resultNumber) : resultNumber;
  const crit = props.isCrit ?? (dieKind === 'd20' && result === 20);
  const fail = props.isFail ?? (dieKind === 'd20' && result === 1);
  const glow: DieGlow = crit ? 'crit' : fail ? 'fail' : 'none';
  const tone: FxTone = crit ? 'gold' : fail ? 'crimson' : dieKind === 'custom-holo' && !isSecret ? 'violet' : 'arcane';

  const targetQuat = useMemo(() => getLandingQuaternion(dieKind, result), [dieKind, result]);
  const body = useMemo(() => getBodyProfile(dieKind), [dieKind]);
  const labelText: string | number = customLabel !== undefined && customLabel !== '' ? customLabel : resultNumber;

  const rootRef = useRef<THREE.Group>(null);
  const rotRef = useRef<THREE.Group>(null);
  const fxRef = useRef<DiceFxHandle>(null);
  const runtime = useRef(createDieRuntime(true));
  const scratch = useRef(createTossState());
  const anim = useRef({
    lastNonce: Number.NaN,
    rolling: false,
    t: 0,
    nextImpact: 0,
    settledFired: false,
    settleT: 0,
    seed: 1,
  });

  // keep latest callbacks/flags available to the frame loop without re-subscribing
  const latest = useRef({ onSettled, crit, fail, tone, glow });
  latest.current = { onSettled, crit, fail, tone, glow };

  useFrame(({ clock }, delta) => {
    const root = rootRef.current;
    const rot = rotRef.current;
    if (!root || !rot) return;
    const a = anim.current;
    const rt = runtime.current;
    const dt = Math.min(delta, 0.05);
    const duration = BASE_DURATION[dieKind] * (fastMode ? 0.5 : 1);

    if (a.lastNonce !== nonce) {
      a.lastNonce = nonce;
      if (nonce <= 0) {
        a.rolling = false;
      } else {
        a.rolling = true;
        a.t = 0;
        a.nextImpact = 0;
        a.settledFired = false;
        a.settleT = 0;
        a.seed = hashString(`${nonce}:${dieKind}:${result}`);
      }
    }

    const p = a.rolling ? clamp01(a.t / duration) : 1;
    if (a.rolling) a.t += dt;
    const state = sampleDiceTossState(p, a.seed, targetQuat, start, land, body, scratch.current);
    const fx = fxRef.current;
    const cx = state.position.x;
    const cz = state.position.z;

    // table impacts -> sparks + rune flash
    if (a.rolling) {
      while (a.nextImpact < TOSS_IMPACT_TIMES.length && p >= TOSS_IMPACT_TIMES[a.nextImpact]) {
        fx?.impact(cx, land[1], cz, TOSS_IMPACT_STRENGTH[a.nextImpact], latest.current.tone);
        a.nextImpact++;
      }
    }

    // settle events
    if (a.rolling && p >= 1 && !a.settledFired) {
      a.settledFired = true;
      a.settleT = 0;
      const L = latest.current;
      if (fx) {
        if (L.crit) {
          fx.shockwave(land[0], land[1], land[2], 'gold', 0.55);
          fx.shockwave(land[0], land[1], land[2], 'gold', 0.34, 0.2);
          fx.embers(land[0], land[1], land[2], 2.2, 'gold');
          fx.impact(land[0], land[1], land[2], 1, 'gold');
        } else if (L.fail) {
          fx.shockwave(land[0], land[1], land[2], 'crimson', 0.4);
          fx.crackle(land[0], state.position.y, land[2], 1.3, 'crimson', 0.07);
          fx.smoke(land[0], land[1], land[2], 16);
        } else if (dieKind === 'custom-holo') {
          fx.shockwave(land[0], land[1], land[2], L.tone, 0.34);
          fx.crackle(land[0], state.position.y + 0.02, land[2], 0.6, L.tone, 0.08);
        } else {
          fx.shockwave(land[0], land[1], land[2], L.tone, 0.26);
        }
      }
      latest.current.onSettled?.();
    }
    if (a.rolling && a.settledFired) a.settleT += dt;
    const st = a.rolling ? a.settleT : 99;

    // runtime values read by the meshes
    if (p < 1) {
      rt.tumble = 1 - 0.55 * smoothstep(0.75, 1, p);
      rt.settle = 0;
      rt.glow = 0;
    } else {
      rt.tumble = 0.45 * Math.max(0, 1 - st * 4);
      rt.settle = dieKind === 'custom-holo' ? clamp01((st - 0.15) / 0.95) : clamp01(st / 0.6);
      rt.glow = a.rolling && (latest.current.crit || latest.current.fail) ? 0.3 + 0.7 * Math.exp(-st * 0.8) * (0.7 + 0.3 * Math.cos(st * 9)) : 0;
    }
    rt.impact = state.impact;

    // apply transform
    root.position.copy(state.position);
    rot.quaternion.copy(state.quaternion);
    if (dieKind === 'custom-holo') {
      const lev = easeOutBack(clamp01((st - 0.1) / 0.8));
      const settleAmt = p < 1 ? 0 : clamp01((st - 0.1) / 0.8);
      const time = clock.elapsedTime;
      root.position.y += HOLO_LEVITATION * lev * settleAmt + Math.sin(time * 1.7) * 0.0025 * settleAmt;
      rot.quaternion.premultiply(_swayQ.setFromAxisAngle(_Y, Math.sin(time * 0.5) * 0.28 * settleAmt));
      fx?.runeRing(land[0], land[1], land[2], p < 1 ? 0 : smoothstep(0, 1, clamp01((st - 0.05) / 0.9)), isSecret ? 'arcane' : 'violet', 0.125);
    }
  });

  return (
    <>
      <DiceFxLayer ref={fxRef} tableY={landY} />
      <group ref={rootRef} position={[landX, landY + 0.04, landZ]}>
        <group ref={rotRef}>
          {dieKind === 'd6' && <ArcaneD6Mesh runtimeRef={runtime} glow={glow} />}
          {dieKind === 'd20' && <ArcaneD20Mesh runtimeRef={runtime} glow={glow} />}
          {dieKind === 'custom-holo' && (
            <ArcaneHoloDieMesh runtimeRef={runtime} labelText={labelText} isSecret={isSecret} viewerRole={viewerRole} />
          )}
        </group>
      </group>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Tavern scene + Canvas stage                                                 */
/* -------------------------------------------------------------------------- */

const TABLE_CENTER: Vec3Tuple = [0.84, TABLE_Y, 0.1];
const TABLE_SIZE: Vec3Tuple = [3.6, 0.1, 1.9];

function OakTable() {
  const { map, bump, geometry, material, floorGeo, floorMat } = useMemo(() => {
    const tex = createOakTextures();
    tex.map.repeat.set(1.6, 1);
    tex.bump.repeat.set(1.6, 1);
    const geometry = new THREE.BoxGeometry(TABLE_SIZE[0], TABLE_SIZE[1], TABLE_SIZE[2]);
    const material = new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bump,
      bumpScale: 1.6,
      roughness: 0.52,
      metalness: 0.02,
    });
    const floorGeo = new THREE.CircleGeometry(6, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#0b0710', roughness: 0.95 });
    return { map: tex.map, bump: tex.bump, geometry, material, floorGeo, floorMat };
  }, []);

  useEffect(
    () => () => {
      map.dispose();
      bump.dispose();
      geometry.dispose();
      material.dispose();
      floorGeo.dispose();
      floorMat.dispose();
    },
    [map, bump, geometry, material, floorGeo, floorMat],
  );

  return (
    <>
      <mesh geometry={geometry} material={material} position={[TABLE_CENTER[0], TABLE_Y - TABLE_SIZE[1] / 2, TABLE_CENTER[2]]} receiveShadow castShadow />
      <mesh geometry={floorGeo} material={floorMat} position={[TABLE_CENTER[0], 0, TABLE_CENTER[2]]} receiveShadow />
    </>
  );
}

function Candle({ position }: { position: Vec3Tuple }) {
  const light = useRef<THREE.PointLight>(null);
  const flame = useRef<THREE.Mesh>(null);
  const { waxGeo, waxMat, flameGeo, flameMat } = useMemo(
    () => ({
      waxGeo: new THREE.CylinderGeometry(0.018, 0.02, 0.09, 20),
      waxMat: new THREE.MeshStandardMaterial({ color: '#e9dcc0', roughness: 0.7 }),
      flameGeo: new THREE.SphereGeometry(0.008, 12, 10),
      flameMat: new THREE.MeshBasicMaterial({ color: '#ffb25a', toneMapped: false }),
    }),
    [],
  );
  useEffect(
    () => () => {
      waxGeo.dispose();
      waxMat.dispose();
      flameGeo.dispose();
      flameMat.dispose();
    },
    [waxGeo, waxMat, flameGeo, flameMat],
  );
  const seed = useMemo(() => position[0] * 13.37, [position]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed;
    const f = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 23);
    if (light.current) light.current.intensity = 0.22 * f;
    if (flame.current) flame.current.scale.set(1, 1.9 * f, 1);
  });
  return (
    <group position={[position[0], position[1] + 0.045, position[2]]}>
      <mesh geometry={waxGeo} material={waxMat} castShadow />
      <mesh ref={flame} geometry={flameGeo} material={flameMat} position={[0, 0.058, 0]} />
      <pointLight ref={light} color="#ff9d47" position={[0, 0.08, 0]} distance={1.6} decay={2} intensity={0.22} />
    </group>
  );
}

function KeyLight() {
  const ref = useRef<THREE.SpotLight>(null);
  useEffect(() => {
    const l = ref.current;
    if (!l) return;
    l.target.position.set(0.84, TABLE_Y, 0.24);
    l.target.updateMatrixWorld();
  }, []);
  return (
    <spotLight
      ref={ref}
      position={[0.3, 2.1, 1.1]}
      angle={0.42}
      penumbra={0.85}
      intensity={14}
      decay={2}
      color="#ffe2b8"
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-bias={-0.0004}
      shadow-camera-near={0.5}
      shadow-camera-far={5}
    />
  );
}

export interface InteractiveDiceStageProps {
  dice: InteractiveRollingDieProps[];
  className?: string;
}

export function TavernScene({ dice }: { dice: InteractiveRollingDieProps[] }) {
  return (
    <>
      <color attach="background" args={['#07040c']} />
      <fog attach="fog" args={['#07040c', 2.4, 6.5]} />
      <ambientLight intensity={0.22} color="#7c6aa8" />
      <KeyLight />
      <pointLight position={[-0.4, 1.5, -0.7]} color="#7a3cff" intensity={2.6} distance={3.5} decay={2} />
      <pointLight position={[1.9, 1.3, 0.9]} color="#ff9a55" intensity={1.2} distance={3} decay={2} />

      {/* procedural studio-style reflection environment — no external HDRs */}
      <Environment frames={1} resolution={256}>
        <Lightformer form="rect" intensity={5} color="#ffd9a8" position={[0, 4, 3]} scale={[8, 3, 1]} rotation-x={Math.PI / 3} />
        <Lightformer form="rect" intensity={3} color="#8a52ff" position={[-5, 2, -2]} scale={[6, 3, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={2.2} color="#4fc3ff" position={[5, 2, -3]} scale={[6, 2, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="ring" intensity={3} color="#ffffff" position={[0, 5, 0]} scale={3} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.2} color="#ff9a55" position={[0, 1, -5]} scale={[10, 2, 1]} />
      </Environment>

      <OakTable />
      <Candle position={[0.2, TABLE_Y, -0.52]} />
      <Candle position={[1.55, TABLE_Y, -0.46]} />

      {dice.map((d) => (
        <InteractiveRollingDie3D key={d.dieKind} {...d} />
      ))}

      <OrbitControls
        target={[0.84, 0.95, 0.24]}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={0.35}
        maxDistance={1.7}
        minPolarAngle={0.15}
        maxPolarAngle={1.42}
      />
    </>
  );
}

export function InteractiveDiceStage({ dice, className }: InteractiveDiceStageProps) {
  return (
    <div className={className} style={{ width: '100%', height: '100%' }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.84, 1.36, 0.9], fov: 38, near: 0.02, far: 30 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <TavernScene dice={dice} />
      </Canvas>
    </div>
  );
}
