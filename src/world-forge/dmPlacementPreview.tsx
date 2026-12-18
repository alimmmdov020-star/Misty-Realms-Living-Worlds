import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactElement } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useDmBuilderStore } from './dmBuilderStore';
import { cloneDmModel, disposeDmClone, disposeDmModelCache, loadDmModel, type DmModelAsset } from './dmModelCache';
import {
  DM_CATALOG,
  computePlacementTargetY,
  degToRad,
  marchHeightfield,
  normalizeAngle,
  sampleFlattenedHeight,
  snapValue,
  validatePlacement,
  type DmItemKind,
  type DmWorldPlacement,
  type HeightFn,
  type PlacementStatus,
  type WorldBlueprintV2,
} from './dmWorldBuilderEngine';

/* ───────────────────────────── Public props ───────────────────────────── */

export interface DmPlacementLayerProps {
  /** Raw terrain height (InfiniteWorldSampler.sampleHeight). Flatten pads are applied internally. */
  baseHeightFn: HeightFn;
  waterLevel: number;
}

interface PointerState {
  x: number;
  y: number;
  inside: boolean;
}

interface GhostInfo {
  x: number;
  z: number;
  status: PlacementStatus;
}

const TAU = Math.PI * 2;
const VALID_COLOR = 0x44ff88;
const INVALID_COLOR = 0xff4455;

/* ───────────────────────────── Hooks / helpers ───────────────────────────── */

function useDmAsset(kind: DmItemKind): DmModelAsset | null {
  const [loaded, setLoaded] = useState<{ kind: DmItemKind; asset: DmModelAsset } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadDmModel(kind).then((asset) => {
      if (!cancelled) setLoaded({ kind, asset });
    });
    return () => {
      cancelled = true;
    };
  }, [kind]);
  return loaded && loaded.kind === kind ? loaded.asset : null;
}

/** Terrain-conforming ribbon (follows the flattened height field) used for all ground rings. */
function buildConformingRing(heightFn: HeightFn, cx: number, cz: number, radius: number, width: number): THREE.BufferGeometry {
  const segments = Math.max(48, Math.min(160, Math.round(radius * 6)));
  const inner = Math.max(0.01, radius - width / 2);
  const outer = radius + width / 2;
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const indices: number[] = [];
  const radii = [inner, outer];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * TAU;
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let j = 0; j < 2; j++) {
      const x = cx + c * radii[j];
      const z = cz + s * radii[j];
      const k = (i * 2 + j) * 3;
      positions[k] = x;
      positions[k + 1] = heightFn(x, z) + 0.14;
      positions[k + 2] = z;
    }
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return geometry;
}

function findPlacementId(object: THREE.Object3D): string | null {
  let o: THREE.Object3D | null = object;
  while (o) {
    const id: unknown = o.userData.placementId;
    if (typeof id === 'string') return id;
    o = o.parent;
  }
  return null;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable;
}

/** Validates and applies a MOVE_ITEM. The item's own pad is excluded so it can re-seat itself. */
function tryMoveItem(id: string, x: number, z: number, base: HeightFn, waterLevel: number): void {
  const st = useDmBuilderStore.getState();
  const bp = st.builder.blueprint;
  const item = bp.placements.find((p) => p.id === id);
  if (!item) return;
  const sx = snapValue(x, st.builder.snap);
  const sz = snapValue(z, st.builder.snap);
  const pads = bp.flattenPads.filter((p) => p.id !== `pad:${id}`);
  const h: HeightFn = (px, pz) => sampleFlattenedHeight(base, px, pz, pads);
  const status = validatePlacement({ kind: item.kind, x: sx, z: sz, scale: item.scale, placements: bp.placements, heightFn: h, waterLevel, ignoreId: id });
  if (status !== 'valid') return;
  st.dispatch({ type: 'MOVE_ITEM', id, x: sx, z: sz, targetY: computePlacementTargetY(item.kind, sx, sz, item.scale, h) });
}

/* ───────────────────────────── Ground rings ───────────────────────────── */

interface GroundRingProps {
  heightFn: HeightFn;
  x: number;
  z: number;
  radius: number;
  width: number;
  color: number;
  opacity: number;
  pulse?: boolean;
}

function GroundRing({ heightFn, x, z, radius, width, color, opacity, pulse = true }: GroundRingProps): ReactElement {
  const geometry = useMemo(() => buildConformingRing(heightFn, x, z, radius, width), [heightFn, x, z, radius, width]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (pulse && materialRef.current) materialRef.current.opacity = opacity * (0.62 + 0.38 * Math.sin(clock.elapsedTime * 2.2 + x));
  });
  return (
    <mesh geometry={geometry} renderOrder={6} frustumCulled={false}>
      <meshBasicMaterial
        ref={materialRef}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        polygonOffset
        polygonOffsetFactor={-2}
        toneMapped={false}
      />
    </mesh>
  );
}

interface EditorRingsProps {
  blueprint: WorldBlueprintV2;
  heightFn: HeightFn;
  selectedId: string | null;
}

/** Settlement rings, encounter rings and the selection ring. Only rendered in DM Edit mode. */
function EditorRings({ blueprint, heightFn, selectedId }: EditorRingsProps): ReactElement {
  const selected = selectedId ? blueprint.placements.find((p) => p.id === selectedId) : undefined;
  return (
    <group>
      {blueprint.settlementCenters.map((s) => (
        <GroundRing
          key={`s:${s.id}`}
          heightFn={heightFn}
          x={s.x}
          z={s.z}
          radius={Math.max(2, s.radius - 0.5)}
          width={0.7}
          color={s.kind === 'village' ? 0xffc766 : 0xff5a4a}
          opacity={0.42}
        />
      ))}
      {blueprint.placements.map((p) => {
        if (!p.encounter) return null;
        const entry = DM_CATALOG[p.kind];
        return (
          <GroundRing
            key={`e:${p.id}`}
            heightFn={heightFn}
            x={p.x}
            z={p.z}
            radius={entry.footprint * p.scale + 0.9}
            width={0.22}
            color={entry.category === 'boss' ? 0xff4a4a : 0x6fd8ff}
            opacity={entry.category === 'boss' ? 0.55 : 0.32}
          />
        );
      })}
      {selected && (
        <GroundRing
          heightFn={heightFn}
          x={selected.x}
          z={selected.z}
          radius={DM_CATALOG[selected.kind].footprint * selected.scale + 0.7}
          width={0.35}
          color={0x7dffd4}
          opacity={0.95}
        />
      )}
    </group>
  );
}

/* ───────────────────────────── Placed object ───────────────────────────── */

interface PlacedObjectProps {
  placement: DmWorldPlacement;
  heightFn: HeightFn;
  selected: boolean;
}

const PlacedObject = memo(function PlacedObject({ placement, heightFn, selected }: PlacedObjectProps): ReactElement | null {
  const asset = useDmAsset(placement.kind);
  const object = useMemo(() => (asset ? cloneDmModel(asset) : null), [asset]);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);

  useEffect(() => {
    if (!object) return;
    return () => disposeDmClone(object);
  }, [object]);

  // Idle animation for rigged characters / mounts.
  useEffect(() => {
    if (!object || !asset || asset.animations.length === 0) return;
    const mixer = new THREE.AnimationMixer(object);
    const clip = asset.animations.find((c) => /idle|stand/i.test(c.name)) ?? asset.animations[0];
    const action = mixer.clipAction(clip);
    action.time = Math.random() * clip.duration;
    action.play();
    mixerRef.current = mixer;
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(object);
      mixerRef.current = null;
    };
  }, [asset, object]);

  useFrame((_, dt) => {
    mixerRef.current?.update(Math.min(dt, 0.1));
  });

  // Selection highlight: swap in emissive material clones (shared originals stay untouched).
  useEffect(() => {
    if (!selected || !object) return;
    const swaps: { mesh: THREE.Mesh; original: THREE.Material | THREE.Material[]; clones: THREE.Material[] }[] = [];
    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const original = child.material;
      const list: THREE.Material[] = Array.isArray(original) ? original : [original];
      const clones = list.map((m) => {
        const c = m.clone();
        if (c instanceof THREE.MeshStandardMaterial) {
          c.emissive = new THREE.Color(0x40e0b0);
          c.emissiveIntensity = 0.4;
        }
        return c;
      });
      child.material = Array.isArray(original) ? clones : clones[0];
      swaps.push({ mesh: child, original, clones });
    });
    return () => {
      for (const s of swaps) {
        s.mesh.material = s.original;
        s.clones.forEach((c) => c.dispose());
      }
    };
  }, [selected, object]);

  if (!object) return null;
  const y = heightFn(placement.x, placement.z);
  return (
    <group
      position={[placement.x, y, placement.z]}
      rotation={[0, placement.rotY, 0]}
      scale={placement.scale}
      userData={{ placementId: placement.id }}
    >
      <primitive object={object} dispose={null} />
    </group>
  );
});

/* ───────────────────────────── Ghost preview ───────────────────────────── */

interface GhostPreviewProps {
  kind: DmItemKind;
  flatHeight: HeightFn;
  waterLevel: number;
  pointerRef: MutableRefObject<PointerState>;
  infoRef: MutableRefObject<GhostInfo | null>;
}

function GhostPreview({ kind, flatHeight, waterLevel, pointerRef, infoRef }: GhostPreviewProps): ReactElement {
  const asset = useDmAsset(kind);
  const groupRef = useRef<THREE.Group>(null);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const lastStatus = useRef<PlacementStatus | null>(null);

  const materials = useMemo(
    () => ({
      valid: new THREE.MeshBasicMaterial({ color: VALID_COLOR, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }),
      invalid: new THREE.MeshBasicMaterial({ color: INVALID_COLOR, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }),
    }),
    [],
  );
  useEffect(
    () => () => {
      materials.valid.dispose();
      materials.invalid.dispose();
    },
    [materials],
  );

  const ghost = useMemo(() => {
    if (!asset) return null;
    const g = cloneDmModel(asset);
    g.traverse((c) => {
      if (c instanceof THREE.Mesh) {
        c.material = materials.valid;
        c.castShadow = false;
        c.receiveShadow = false;
        c.renderOrder = 8;
      }
    });
    return g;
  }, [asset, materials]);
  useEffect(() => {
    if (!ghost) return;
    return () => disposeDmClone(ghost);
  }, [ghost]);

  const applyStatus = (status: PlacementStatus | null): void => {
    if (lastStatus.current === status) return;
    lastStatus.current = status;
    useDmBuilderStore.getState().setHoverStatus(status);
    if (ghost && status) {
      const mat = status === 'valid' ? materials.valid : materials.invalid;
      ghost.traverse((c) => {
        if (c instanceof THREE.Mesh) c.material = mat;
      });
    }
  };

  useEffect(() => () => useDmBuilderStore.getState().setHoverStatus(null), []);
  // New ghost instance starts from the "valid" material; force a re-apply on next frame.
  useEffect(() => {
    lastStatus.current = null;
  }, [ghost]);

  useFrame(({ camera }) => {
    const g = groupRef.current;
    if (!g) return;
    const ptr = pointerRef.current;
    const hide = (): void => {
      g.visible = false;
      infoRef.current = null;
      applyStatus(null);
    };
    if (!ptr.inside) return hide();

    ndc.set(ptr.x, ptr.y);
    raycaster.setFromCamera(ndc, camera);
    const hit = marchHeightfield(raycaster.ray.origin, raycaster.ray.direction, flatHeight);
    if (!hit) return hide();

    const st = useDmBuilderStore.getState();
    const x = snapValue(hit.x, st.builder.snap);
    const z = snapValue(hit.z, st.builder.snap);
    const status = validatePlacement({
      kind,
      x,
      z,
      scale: 1,
      placements: st.builder.blueprint.placements,
      heightFn: flatHeight,
      waterLevel,
    });
    g.visible = ghost !== null;
    g.position.set(x, flatHeight(x, z), z);
    g.rotation.y = st.ghostRotY;
    infoRef.current = { x, z, status };
    applyStatus(status);
  });

  return <group ref={groupRef} visible={false}>{ghost && <primitive object={ghost} dispose={null} />}</group>;
}

/* ───────────────────────────── Main layer ───────────────────────────── */

export function DmPlacementLayer({ baseHeightFn, waterLevel }: DmPlacementLayerProps): ReactElement {
  const blueprint = useDmBuilderStore((s) => s.builder.blueprint);
  const tool = useDmBuilderStore((s) => s.tool);
  const previewMode = useDmBuilderStore((s) => s.previewMode);
  const selectedId = useDmBuilderStore((s) => s.selectedId);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);

  const flatHeight = useMemo<HeightFn>(
    () => (x, z) => sampleFlattenedHeight(baseHeightFn, x, z, blueprint.flattenPads),
    [baseHeightFn, blueprint.flattenPads],
  );

  const objectsRef = useRef<THREE.Group>(null);
  const pointerRef = useRef<PointerState>({ x: 0, y: 0, inside: false });
  const ghostInfoRef = useRef<GhostInfo | null>(null);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const live = useRef({ flatHeight, baseHeightFn, waterLevel });
  live.current = { flatHeight, baseHeightFn, waterLevel };

  // Free every cached GLB template when Mode 3 unmounts.
  useEffect(() => () => disposeDmModelCache(), []);

  // Pointer: hover tracking + click-vs-drag detection (OrbitControls keeps working).
  useEffect(() => {
    const el = gl.domElement;
    let down: { x: number; y: number; button: number } | null = null;
    const ndcOf = (e: PointerEvent): THREE.Vector2 => {
      const r = el.getBoundingClientRect();
      return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };

    const handleClick = (ndc: THREE.Vector2, shift: boolean): void => {
      const st = useDmBuilderStore.getState();
      if (st.previewMode) return;
      const { flatHeight: fh, baseHeightFn: base, waterLevel: wl } = live.current;
      raycaster.setFromCamera(ndc, camera);

      if (st.tool === 'select') {
        if (shift && st.selectedId) {
          const hit = marchHeightfield(raycaster.ray.origin, raycaster.ray.direction, fh);
          if (hit) tryMoveItem(st.selectedId, hit.x, hit.z, base, wl);
          return;
        }
        const group = objectsRef.current;
        const hits = group ? raycaster.intersectObjects(group.children, true) : [];
        let id: string | null = null;
        for (const h of hits) {
          id = findPlacementId(h.object);
          if (id) break;
        }
        st.select(id);
        return;
      }

      const info = ghostInfoRef.current;
      if (!info || info.status !== 'valid') return;
      const kind = st.tool;
      const category = DM_CATALOG[kind].category;
      const title = st.encounterDraft.title.trim();
      st.dispatch({
        type: 'PLACE_ITEM',
        kind,
        x: info.x,
        z: info.z,
        rotY: st.ghostRotY,
        targetY: computePlacementTargetY(kind, info.x, info.z, 1, fh),
        encounter: (category === 'npc' || category === 'boss') && title ? { level: st.encounterDraft.level, title } : undefined,
      });
    };

    const onMove = (e: PointerEvent): void => {
      const n = ndcOf(e);
      pointerRef.current = { x: n.x, y: n.y, inside: true };
    };
    const onLeave = (): void => {
      pointerRef.current = { ...pointerRef.current, inside: false };
    };
    const onDown = (e: PointerEvent): void => {
      down = { x: e.clientX, y: e.clientY, button: e.button };
    };
    const onUp = (e: PointerEvent): void => {
      const d = down;
      down = null;
      if (!d || d.button !== 0 || e.button !== 0) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
      handleClick(ndcOf(e), e.shiftKey);
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
    };
  }, [gl, camera, raycaster]);

  // Keyboard: Q/E rotate, Delete removes, arrows nudge, Esc → select, Ctrl+Z / Ctrl+Y history.
  useEffect(() => {
    const forward = new THREE.Vector3();
    const onKey = (e: KeyboardEvent): void => {
      if (isTypingTarget(e.target)) return;
      const st = useDmBuilderStore.getState();
      if (st.previewMode) return;
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && key === 'z') {
        e.preventDefault();
        st.dispatch({ type: e.shiftKey ? 'REDO' : 'UNDO' });
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        st.dispatch({ type: 'REDO' });
        return;
      }
      if (mod) return;

      const stepRad = degToRad(st.builder.rotationStepDeg);
      if (key === 'q' || key === 'e') {
        const dir = key === 'q' ? -1 : 1;
        if (st.tool !== 'select') st.setGhostRotY(normalizeAngle(st.ghostRotY + dir * stepRad));
        else if (st.selectedId) st.dispatch({ type: 'ROTATE_ITEM', id: st.selectedId, steps: dir });
        return;
      }
      if (key === 'escape') {
        st.setTool('select');
        st.select(null);
        return;
      }
      if ((key === 'delete' || key === 'backspace') && st.selectedId) {
        e.preventDefault();
        st.dispatch({ type: 'DELETE_ITEM', id: st.selectedId });
        return;
      }
      if (st.selectedId && (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright')) {
        const item = st.builder.blueprint.placements.find((p) => p.id === st.selectedId);
        if (!item) return;
        e.preventDefault();
        camera.getWorldDirection(forward);
        // Camera-relative nudge, snapped to the dominant world axis.
        let fx = forward.x;
        let fz = forward.z;
        if (key === 'arrowdown') {
          fx = -fx;
          fz = -fz;
        } else if (key === 'arrowleft') {
          [fx, fz] = [fz, -fx];
        } else if (key === 'arrowright') {
          [fx, fz] = [-fz, fx];
        }
        const dx = Math.abs(fx) > Math.abs(fz) ? Math.sign(fx) : 0;
        const dz = Math.abs(fx) > Math.abs(fz) ? 0 : Math.sign(fz);
        const step = st.builder.snap || 0.5;
        tryMoveItem(item.id, item.x + dx * step, item.z + dz * step, live.current.baseHeightFn, live.current.waterLevel);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [camera]);

  return (
    <group>
      <group ref={objectsRef}>
        {blueprint.placements.map((p) => (
          <PlacedObject key={p.id} placement={p} heightFn={flatHeight} selected={!previewMode && p.id === selectedId} />
        ))}
      </group>
      {!previewMode && <EditorRings blueprint={blueprint} heightFn={flatHeight} selectedId={selectedId} />}
      {!previewMode && tool !== 'select' && (
        <GhostPreview
          key={tool}
          kind={tool}
          flatHeight={flatHeight}
          waterLevel={waterLevel}
          pointerRef={pointerRef}
          infoRef={ghostInfoRef}
        />
      )}
    </group>
  );
}
