/**
 * FantasyDiceMeshes.tsx — ArcaneD6Mesh, ArcaneD20Mesh, ArcaneHoloDieMesh.
 * Pure presentation: motion is applied by a parent group (see InteractiveDiceStage).
 * All geometries / materials / textures are created once per mount and disposed on unmount.
 */
import { useEffect, useMemo, useRef } from 'react';
import type { MutableRefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  D20_RADIUS,
  D20_RIB_RADIUS,
  D20_STUD_RADIUS,
  D6_BRACKET_PROTRUSION,
  D6_FACE_FRAMES,
  D6_SIZE,
  D6_VALUES,
  DODECA_FACE_NORMALS,
  DODECA_VERTICES,
  HOLO_RADIUS,
  ICOSA_VERTICES,
  POLYHEDRON_INRADIUS_RATIO,
  clamp01,
  smoothstep,
} from './diceMath';
import {
  GLYPH_ATLAS_GRID,
  buildD20Geometry,
  createD20Atlas,
  createD6FaceTextures,
  createGlyphAtlasTexture,
  createHologramLabelTexture,
} from './diceTextures';
import {
  beamFragment,
  createBeamUniforms,
  createHologramUniforms,
  createNebulaUniforms,
  hologramFragment,
  hologramVertex,
  nebulaCoreFragment,
  nebulaCoreVertex,
  type BeamUniforms,
  type HologramUniforms,
  type NebulaUniforms,
} from './diceShaders';

/* -------------------------------------------------------------------------- */
/* Shared runtime contract between the stage and the meshes                    */
/* -------------------------------------------------------------------------- */

export interface DieRuntime {
  /** 1 while tossed / tumbling, eases to 0 once settled. */
  tumble: number;
  /** 0 → 1 after the die has settled (drives hologram materialisation / levitation). */
  settle: number;
  /** 0..1 crit / fail glow pulse. */
  glow: number;
  /** 0..1 table-impact flash. */
  impact: number;
}

export function createDieRuntime(settled = true): DieRuntime {
  return { tumble: settled ? 0 : 1, settle: settled ? 1 : 0, glow: 0, impact: 0 };
}

export type DieGlow = 'none' | 'crit' | 'fail';

export interface DieMeshProps {
  runtimeRef?: MutableRefObject<DieRuntime>;
  glow?: DieGlow;
}

interface Disposable {
  dispose(): void;
}

function useDisposeOnUnmount(items: ReadonlyArray<Disposable | null | undefined>): void {
  useEffect(
    () => () => {
      for (const item of items) item?.dispose();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    items,
  );
}

const GLOW_COLORS: Readonly<Record<DieGlow, THREE.Color>> = {
  none: new THREE.Color('#000000'),
  crit: new THREE.Color('#ffb81c'),
  fail: new THREE.Color('#ff1030'),
};

const _qParent = new THREE.Quaternion();
const _qInv = new THREE.Quaternion();

/** Makes `obj` ignore the parent's rotation (and optionally face the camera). Returns the inverse parent rotation. */
function counterRotate(obj: THREE.Object3D, camera: THREE.Camera, faceCamera: boolean): THREE.Quaternion {
  const parent = obj.parent;
  if (!parent) return _qInv.identity();
  parent.getWorldQuaternion(_qParent);
  _qInv.copy(_qParent).invert();
  obj.quaternion.copy(_qInv);
  if (faceCamera) obj.quaternion.multiply(camera.quaternion);
  return _qInv;
}

/* -------------------------------------------------------------------------- */
/* D6                                                                          */
/* -------------------------------------------------------------------------- */

interface D6Assets {
  body: THREE.BufferGeometry;
  brackets: THREE.BufferGeometry;
  plate: THREE.PlaneGeometry;
  bodyMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  plateMats: THREE.MeshStandardMaterial[];
  textures: THREE.CanvasTexture[];
  plates: Array<{ value: number; position: THREE.Vector3; quaternion: THREE.Quaternion }>;
}

function buildD6Assets(): D6Assets {
  const S = D6_SIZE;
  const half = S / 2;
  const e = D6_BRACKET_PROTRUSION;

  const body = new RoundedBoxGeometry(S, S, S, 5, S * 0.075);
  const plate = new THREE.PlaneGeometry(S * 0.8, S * 0.8);

  // aged gold filigree corner brackets: corner stud + three bars + end knobs
  const parts: THREE.BufferGeometry[] = [];
  const L = S * 0.34;
  const t = S * 0.07;
  const rs = S * 0.085;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const stud = new THREE.SphereGeometry(rs, 14, 10);
        stud.translate(sx * (half - rs * 0.7), sy * (half - rs * 0.7), sz * (half - rs * 0.7));
        parts.push(stud);

        const edge = half + e - t / 2;
        const far = half + e - L / 2;
        const barX = new THREE.BoxGeometry(L, t, t);
        barX.translate(sx * far, sy * edge, sz * edge);
        const barY = new THREE.BoxGeometry(t, L, t);
        barY.translate(sx * edge, sy * far, sz * edge);
        const barZ = new THREE.BoxGeometry(t, t, L);
        barZ.translate(sx * edge, sy * edge, sz * far);
        parts.push(barX, barY, barZ);

        const tip = half + e - L;
        const kx = new THREE.SphereGeometry(t * 0.62, 8, 6);
        kx.translate(sx * tip, sy * edge, sz * edge);
        const ky = new THREE.SphereGeometry(t * 0.62, 8, 6);
        ky.translate(sx * edge, sy * tip, sz * edge);
        const kz = new THREE.SphereGeometry(t * 0.62, 8, 6);
        kz.translate(sx * edge, sy * edge, sz * tip);
        parts.push(kx, ky, kz);
      }
    }
  }
  const brackets = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!brackets) throw new Error('Failed to merge D6 bracket geometry');

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#1d1511', roughness: 0.36, metalness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#d9a93e',
    roughness: 0.27,
    metalness: 1,
    emissive: new THREE.Color('#000000'),
  });

  const tex = createD6FaceTextures();
  const plateMats = D6_VALUES.map(
    (v) =>
      new THREE.MeshStandardMaterial({
        map: tex.maps[v - 1],
        bumpMap: tex.bumps[v - 1],
        bumpScale: 1.6,
        roughness: 0.42,
        metalness: 0.55,
        emissive: new THREE.Color('#ffb340'),
        emissiveMap: tex.maps[v - 1],
        emissiveIntensity: 0.12,
      }),
  );

  const basis = new THREE.Matrix4();
  const plates = D6_VALUES.map((value) => {
    const f = D6_FACE_FRAMES[value];
    basis.makeBasis(f.right, f.up, f.normal);
    return {
      value,
      position: f.normal.clone().multiplyScalar(half + 0.0006),
      quaternion: new THREE.Quaternion().setFromRotationMatrix(basis),
    };
  });

  return { body, brackets, plate, bodyMat, goldMat, plateMats, textures: [...tex.maps, ...tex.bumps], plates };
}

export function ArcaneD6Mesh({ runtimeRef, glow = 'none' }: DieMeshProps) {
  const assets = useMemo(buildD6Assets, []);
  const fallback = useRef<DieRuntime>(createDieRuntime(true));
  const rt = runtimeRef ?? fallback;

  useDisposeOnUnmount([assets.body, assets.brackets, assets.plate, assets.bodyMat, assets.goldMat, ...assets.plateMats, ...assets.textures]);

  useFrame(() => {
    const g = rt.current.glow;
    assets.goldMat.emissive.copy(GLOW_COLORS[glow]);
    assets.goldMat.emissiveIntensity = g * 0.9;
    for (const m of assets.plateMats) {
      m.emissive.set('#ffb340').lerp(GLOW_COLORS[glow], g);
      m.emissiveIntensity = 0.12 + g * 0.55;
    }
  });

  return (
    <group>
      <mesh geometry={assets.body} material={assets.bodyMat} castShadow receiveShadow />
      <mesh geometry={assets.brackets} material={assets.goldMat} castShadow />
      {assets.plates.map((p) => (
        <mesh
          key={p.value}
          geometry={assets.plate}
          material={assets.plateMats[p.value - 1]}
          position={p.position}
          quaternion={p.quaternion}
        />
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* D20                                                                         */
/* -------------------------------------------------------------------------- */

const _Y = new THREE.Vector3(0, 1, 0);

/** Cylinder spanning a→b. */
function makeCylinderBetween(a: THREE.Vector3, b: THREE.Vector3, radius: number, radial = 8): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  dir.normalize();
  const geo = new THREE.CylinderGeometry(radius, radius, length, radial, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(_Y, dir);
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  geo.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  return geo;
}

/** Collects the unique edges (as vertex pairs) of a faceted geometry. */
function extractEdges(geometry: THREE.BufferGeometry): Array<[THREE.Vector3, THREE.Vector3]> {
  const edges = new THREE.EdgesGeometry(geometry, 1);
  const pos = edges.getAttribute('position');
  const out: Array<[THREE.Vector3, THREE.Vector3]> = [];
  for (let i = 0; i < pos.count; i += 2) {
    out.push([new THREE.Vector3().fromBufferAttribute(pos, i), new THREE.Vector3().fromBufferAttribute(pos, i + 1)]);
  }
  edges.dispose();
  return out;
}

function mergeAndDispose(parts: THREE.BufferGeometry[], label: string): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) throw new Error(`Failed to merge ${label} geometry`);
  return merged;
}

interface D20Assets {
  faces: THREE.BufferGeometry;
  frame: THREE.BufferGeometry;
  gemMat: THREE.MeshPhysicalMaterial;
  frameMat: THREE.MeshStandardMaterial;
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
}

function buildD20Assets(): D20Assets {
  const faces = buildD20Geometry(D20_RADIUS);

  // raised dark-brass / gold bevelled ribs along all 30 edges + a stud on each of the 12 vertices
  const parts: THREE.BufferGeometry[] = [];
  for (const [a, b] of extractEdges(faces)) parts.push(makeCylinderBetween(a, b, D20_RIB_RADIUS, 8));
  for (const v of ICOSA_VERTICES) {
    const stud = new THREE.SphereGeometry(D20_STUD_RADIUS, 14, 10);
    stud.translate(v.x * D20_RADIUS, v.y * D20_RADIUS, v.z * D20_RADIUS);
    parts.push(stud);
  }
  const frame = mergeAndDispose(parts, 'D20 frame');

  const atlas = createD20Atlas();
  const gemMat = new THREE.MeshPhysicalMaterial({
    map: atlas.map,
    bumpMap: atlas.bump,
    bumpScale: 2,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    emissive: new THREE.Color('#7f8cff'),
    emissiveMap: atlas.map,
    emissiveIntensity: 0.32,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#b88a2c',
    roughness: 0.3,
    metalness: 1,
    emissive: new THREE.Color('#000000'),
  });
  return { faces, frame, gemMat, frameMat, map: atlas.map, bump: atlas.bump };
}

const _gemBase = new THREE.Color('#7f8cff');

export function ArcaneD20Mesh({ runtimeRef, glow = 'none' }: DieMeshProps) {
  const assets = useMemo(buildD20Assets, []);
  const fallback = useRef<DieRuntime>(createDieRuntime(true));
  const rt = runtimeRef ?? fallback;

  useDisposeOnUnmount([assets.faces, assets.frame, assets.gemMat, assets.frameMat, assets.map, assets.bump]);

  useFrame(() => {
    const g = rt.current.glow;
    const gc = GLOW_COLORS[glow];
    assets.gemMat.emissive.copy(_gemBase).lerp(gc, g);
    assets.gemMat.emissiveIntensity = 0.32 + g * 1.0;
    assets.frameMat.emissive.copy(gc);
    assets.frameMat.emissiveIntensity = g * 0.8;
  });

  return (
    <group>
      <mesh geometry={assets.faces} material={assets.gemMat} castShadow receiveShadow />
      <mesh geometry={assets.frame} material={assets.frameMat} castShadow />
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Holo die (gothic arcane lightning crystal)                                  */
/* -------------------------------------------------------------------------- */

export const HOLO_LABEL_LIFT = 0.128;
const HOLO_LABEL_WIDTH = 0.17;

interface HoloStaticAssets {
  cage: THREE.BufferGeometry;
  shell: THREE.DodecahedronGeometry;
  backfill: THREE.DodecahedronGeometry;
  core: THREE.SphereGeometry;
  labelPlane: THREE.PlaneGeometry;
  glyphPlane: THREE.PlaneGeometry;
  beam: THREE.CylinderGeometry;
  cageMat: THREE.MeshStandardMaterial;
  shellMat: THREE.MeshPhysicalMaterial;
  backMat: THREE.MeshBasicMaterial;
  coreMat: THREE.ShaderMaterial;
  glyphMat: THREE.ShaderMaterial;
  beamMat: THREE.ShaderMaterial;
  glyphTex: THREE.CanvasTexture;
  nebula: NebulaUniforms;
  glyphUniforms: HologramUniforms;
  beamUniforms: BeamUniforms;
}

function buildHoloStaticAssets(): HoloStaticAssets {
  const R = HOLO_RADIUS;

  // ---- gunmetal / amethyst filigree cage: edge ribs, corner spikes + sockets, pentagonal bezels ----
  const shellForEdges = new THREE.DodecahedronGeometry(R, 0);
  const parts: THREE.BufferGeometry[] = [];
  for (const [a, b] of extractEdges(shellForEdges)) parts.push(makeCylinderBetween(a, b, R * 0.03, 8));
  shellForEdges.dispose();

  const m = new THREE.Matrix4();
  const one = new THREE.Vector3(1, 1, 1);
  for (const v of DODECA_VERTICES) {
    const socket = new THREE.SphereGeometry(R * 0.052, 12, 8);
    socket.translate(v.x * R, v.y * R, v.z * R);
    parts.push(socket);

    const h = R * 0.26;
    const spike = new THREE.ConeGeometry(R * 0.042, h, 6, 1);
    spike.translate(0, h / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(_Y, v);
    m.compose(v.clone().multiplyScalar(R * 0.985), q, one);
    spike.applyMatrix4(m);
    parts.push(spike);
  }
  const inradius = R * POLYHEDRON_INRADIUS_RATIO;
  for (const n of DODECA_FACE_NORMALS) {
    // align the pentagonal ring with the face's own vertices
    let best = DODECA_VERTICES[0];
    let bestDot = -Infinity;
    for (const v of DODECA_VERTICES) {
      const d = v.dot(n);
      if (d > bestDot + 1e-6) {
        bestDot = d;
        best = v;
      }
    }
    const xAxis = best.clone().sub(n.clone().multiplyScalar(best.dot(n))).normalize();
    const yAxis = new THREE.Vector3().crossVectors(n, xAxis);
    m.makeBasis(xAxis, yAxis, n);
    m.setPosition(n.clone().multiplyScalar(inradius + R * 0.004));

    const outerRing = new THREE.RingGeometry(R * 0.44, R * 0.5, 5, 1);
    outerRing.applyMatrix4(m);
    parts.push(outerRing);
    const innerRing = new THREE.RingGeometry(R * 0.26, R * 0.285, 5, 1);
    innerRing.applyMatrix4(m);
    parts.push(innerRing);
  }
  const cage = mergeAndDispose(parts, 'holo cage');

  const cageMat = new THREE.MeshStandardMaterial({
    color: '#3b2f5c',
    roughness: 0.34,
    metalness: 1,
    emissive: new THREE.Color('#5a1fa8'),
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
  });
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: '#8446d8',
    transparent: true,
    opacity: 0.18,
    roughness: 0.04,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    depthWrite: false,
    envMapIntensity: 1.4,
  });
  const backMat = new THREE.MeshBasicMaterial({ color: '#10031d', side: THREE.BackSide });

  const nebula = createNebulaUniforms(R * 0.76, Math.random() * 10);
  const coreMat = new THREE.ShaderMaterial({
    uniforms: nebula,
    vertexShader: nebulaCoreVertex,
    fragmentShader: nebulaCoreFragment,
    transparent: true,
    depthWrite: false,
  });

  const glyphTex = createGlyphAtlasTexture();
  const glyphUniforms = createHologramUniforms(glyphTex);
  glyphUniforms.uUvScale.value.set(1 / GLYPH_ATLAS_GRID, 1 / GLYPH_ATLAS_GRID);
  glyphUniforms.uReveal.value = 1;
  glyphUniforms.uGlitch.value = 1;
  const glyphMat = new THREE.ShaderMaterial({
    uniforms: glyphUniforms,
    vertexShader: hologramVertex,
    fragmentShader: hologramFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const beamUniforms = createBeamUniforms();
  const beamMat = new THREE.ShaderMaterial({
    uniforms: beamUniforms,
    vertexShader: hologramVertex,
    fragmentShader: beamFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  return {
    cage,
    shell: new THREE.DodecahedronGeometry(R * 0.985, 0),
    backfill: new THREE.DodecahedronGeometry(R * 0.97, 0),
    core: new THREE.SphereGeometry(R * 0.76, 48, 32),
    labelPlane: new THREE.PlaneGeometry(HOLO_LABEL_WIDTH, HOLO_LABEL_WIDTH / 2),
    glyphPlane: new THREE.PlaneGeometry(R * 1.05, R * 1.05),
    beam: new THREE.CylinderGeometry(0.046, 0.013, 1, 28, 1, true),
    cageMat,
    shellMat,
    backMat,
    coreMat,
    glyphMat,
    beamMat,
    glyphTex,
    nebula,
    glyphUniforms,
    beamUniforms,
  };
}

export interface ArcaneHoloDieMeshProps extends DieMeshProps {
  /** Number or any custom DM text: 777, "CRIT", "TƏLƏ", "💀", "⚡". */
  labelText: string | number;
  isSecret?: boolean;
  viewerRole?: 'dm' | 'player';
}

export function ArcaneHoloDieMesh({ runtimeRef, labelText, isSecret = false, viewerRole = 'dm' }: ArcaneHoloDieMeshProps) {
  const assets = useMemo(buildHoloStaticAssets, []);
  const fallback = useRef<DieRuntime>(createDieRuntime(true));
  const rt = runtimeRef ?? fallback;

  const sealed = isSecret && viewerRole === 'player';
  const text = sealed ? '???' : String(labelText);

  // crisp hi-res label texture (regenerated only when the shown value changes)
  const labelTex = useMemo(() => createHologramLabelTexture(text, sealed), [text, sealed]);
  const labelUniforms = useMemo(() => createHologramUniforms(labelTex), [labelTex]);
  const labelMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: labelUniforms,
        vertexShader: hologramVertex,
        fragmentShader: hologramFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [labelUniforms],
  );

  useDisposeOnUnmount([
    assets.cage, assets.shell, assets.backfill, assets.core, assets.labelPlane, assets.glyphPlane, assets.beam,
    assets.cageMat, assets.shellMat, assets.backMat, assets.coreMat, assets.glyphMat, assets.beamMat, assets.glyphTex,
  ]);
  useDisposeOnUnmount([labelTex, labelMat]);

  useEffect(() => {
    // sealed seal glows a deeper magenta
    labelUniforms.uTintA.value.set(sealed ? '#b040ff' : '#9e4dff');
    labelUniforms.uTintB.value.set(sealed ? '#ff4fd8' : '#ffc652');
  }, [labelUniforms, sealed]);

  const beamGroup = useRef<THREE.Group>(null);
  const labelGroup = useRef<THREE.Group>(null);
  const glyphGroup = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const glyphClock = useRef(0);

  useFrame(({ camera, clock }, delta) => {
    const time = clock.elapsedTime;
    const r = rt.current;

    // nebula core
    assets.nebula.uTime.value = time;
    assets.nebula.uChaos.value = r.tumble;
    assets.nebula.uSettle.value = r.settle;
    assets.nebula.uFlash.value = r.impact;

    if (light.current) light.current.intensity = 0.035 * (0.6 + r.tumble * 1.6 + r.impact * 2.2 + 0.2 * Math.sin(time * 3));

    // cycling glyphs while tumbling
    if (glyphGroup.current) {
      const show = r.tumble > 0.2;
      glyphGroup.current.visible = show;
      if (show) {
        counterRotate(glyphGroup.current, camera, true);
        glyphClock.current += delta;
        if (glyphClock.current > 0.07) {
          glyphClock.current = 0;
          const idx = Math.floor(Math.random() * GLYPH_ATLAS_GRID * GLYPH_ATLAS_GRID);
          const col = idx % GLYPH_ATLAS_GRID;
          const row = Math.floor(idx / GLYPH_ATLAS_GRID);
          assets.glyphUniforms.uUvOffset.value.set(col / GLYPH_ATLAS_GRID, (GLYPH_ATLAS_GRID - 1 - row) / GLYPH_ATLAS_GRID);
          assets.glyphUniforms.uOpacity.value = 0.45 + Math.random() * 0.55;
        }
        assets.glyphUniforms.uTime.value = time;
        const s = 0.85 + 0.3 * Math.random();
        glyphGroup.current.scale.setScalar(s * r.tumble);
      }
    }

    // hologram projection — billboards to the camera, rises from the crystal on settle
    const reveal = smoothstep(0.0, 1.0, clamp01(r.settle));
    if (labelGroup.current && beamGroup.current) {
      const visible = r.settle > 0.001;
      labelGroup.current.visible = visible;
      beamGroup.current.visible = visible;
      if (visible) {
        const rise = 1 - Math.pow(1 - clamp01(r.settle), 3);
        const lift = HOLO_LABEL_LIFT * rise;

        const inv = counterRotate(beamGroup.current, camera, false).clone();
        const beamBottom = HOLO_RADIUS * 0.7;
        const beamTop = Math.max(beamBottom + 0.001, lift - 0.036);
        beamGroup.current.position.set(0, 0, 0);
        const beamMesh = beamGroup.current.children[0];
        if (beamMesh) {
          beamMesh.scale.set(1, beamTop - beamBottom, 1);
          beamMesh.position.set(0, (beamTop + beamBottom) / 2, 0);
        }

        counterRotate(labelGroup.current, camera, true);
        labelGroup.current.position.set(0, lift, 0).applyQuaternion(inv);
        const pop = 0.82 + 0.18 * rise;
        labelGroup.current.scale.setScalar(pop);

        labelUniforms.uTime.value = time;
        labelUniforms.uReveal.value = reveal;
        labelUniforms.uGlitch.value = Math.max(0, 1 - r.settle * 1.6) * 0.8 + 0.05 * (0.5 + 0.5 * Math.sin(time * 9));
        assets.beamUniforms.uTime.value = time;
        assets.beamUniforms.uReveal.value = reveal;
      }
    }
  });

  return (
    <group>
      <mesh geometry={assets.backfill} material={assets.backMat} renderOrder={0} />
      <mesh geometry={assets.core} material={assets.coreMat} renderOrder={1} />
      <mesh geometry={assets.shell} material={assets.shellMat} renderOrder={2} />
      <mesh geometry={assets.cage} material={assets.cageMat} castShadow />
      <pointLight ref={light} color="#a45cff" distance={0.7} decay={2} intensity={0.04} />

      <group ref={glyphGroup} visible={false} renderOrder={3}>
        <mesh geometry={assets.glyphPlane} material={assets.glyphMat} renderOrder={3} />
      </group>

      <group ref={beamGroup} visible={false}>
        <mesh geometry={assets.beam} material={assets.beamMat} renderOrder={4} />
      </group>
      <group ref={labelGroup} visible={false}>
        <mesh geometry={assets.labelPlane} material={labelMat} renderOrder={5} />
      </group>
    </group>
  );
}
