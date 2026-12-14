import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  buildTavernShellInstances,
  InstanceSpec,
  MaterialKey,
  ShapeKey,
  TAVERN_ANCHORS,
  TAVERN_DIMENSIONS,
  TavernShellProps,
  TavernStyle,
} from './tavernShellSpec';

export { TAVERN_ANCHORS, TAVERN_DIMENSIONS };
export type { TavernShellProps, TavernStyle };

type MaterialSet = Record<MaterialKey, THREE.MeshStandardMaterial>;

interface TavernAssets {
  materials: MaterialSet;
  textures: THREE.Texture[];
}

const sharedLoader = new THREE.TextureLoader();

function loadSeamlessTexture(
  url: string,
  repeatX: number,
  repeatY: number,
  onReady?: () => void,
): THREE.Texture {
  const texture = sharedLoader.load(url, () => {
    texture.needsUpdate = true;
    onReady?.();
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 4;
  return texture;
}

/**
 * Lightweight 512x512 real seamless texture asset set for the 3D Tavern Shell
 * (replaces heavy procedural JS canvas stroke loops for instant boot & crisp painterly PBR).
 */
function createAssets(style: TavernStyle, onReady?: () => void): TavernAssets {
  const stylized = style === 'stylized';

  const floorWood = loadSeamlessTexture('./textures/modular/wood_oak_warm_planks.jpg', 1.4, 2.2, onReady);
  const beamWood = loadSeamlessTexture('./textures/modular/wood_ceiling_beams.jpg', 2.0, 1.0, onReady);
  const plasterTex = loadSeamlessTexture('./textures/modular/plaster_cream_warm.jpg', 2.5, 2.0, onReady);
  const stoneTex = loadSeamlessTexture('./textures/modular/stone_cobble_medieval.jpg', 3.0, 1.0, onReady);

  const materials: MaterialSet = {
    floor: new THREE.MeshStandardMaterial({
      map: floorWood,
      color: stylized ? '#ffffff' : '#d6c1ab',
      roughness: stylized ? 0.82 : 0.74,
      metalness: 0,
      side: THREE.FrontSide,
    }),
    oak: new THREE.MeshStandardMaterial({
      map: floorWood,
      color: stylized ? '#f8e0be' : '#dfcab0',
      roughness: stylized ? 0.84 : 0.78,
      metalness: 0,
      side: THREE.FrontSide,
    }),
    oakLight: new THREE.MeshStandardMaterial({
      map: floorWood,
      color: stylized ? '#e6c294' : '#c09c74',
      roughness: 0.86,
      metalness: 0,
      side: THREE.FrontSide,
    }),
    oakDark: new THREE.MeshStandardMaterial({
      map: beamWood,
      color: stylized ? '#a37b58' : '#7c5d45',
      roughness: stylized ? 0.88 : 0.84,
      metalness: 0,
      side: THREE.FrontSide,
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: plasterTex,
      color: stylized ? '#ffffff' : '#e5ddd0',
      roughness: 0.95,
      metalness: 0,
      side: THREE.FrontSide,
    }),
    lowerWall: stylized
      ? new THREE.MeshStandardMaterial({
          map: floorWood,
          color: '#b8885c',
          roughness: 0.85,
          metalness: 0,
          side: THREE.FrontSide,
        })
      : new THREE.MeshStandardMaterial({
          map: stoneTex,
          color: '#ffffff',
          roughness: 0.93,
          metalness: 0,
          side: THREE.FrontSide,
        }),
    iron: new THREE.MeshStandardMaterial({
      color: stylized ? '#45403b' : '#43413d',
      roughness: stylized ? 0.58 : 0.44,
      metalness: stylized ? 0.52 : 0.82,
      side: THREE.FrontSide,
    }),
    shadow: new THREE.MeshStandardMaterial({
      color: stylized ? '#241c16' : '#161310',
      roughness: 1,
      metalness: 0,
      side: THREE.FrontSide,
    }),
  };

  return {
    materials,
    textures: [floorWood, beamWood, plasterTex, stoneTex],
  };
}

interface AssetCacheEntry {
  assets: TavernAssets;
  users: number;
  releaseVersion: number;
}

const assetCache = new Map<TavernStyle, AssetCacheEntry>();

function getCachedAssets(style: TavernStyle, onReady?: () => void): TavernAssets {
  const cached = assetCache.get(style);
  if (cached) return cached.assets;
  const entry: AssetCacheEntry = {
    assets: createAssets(style, onReady),
    users: 0,
    releaseVersion: 0,
  };
  assetCache.set(style, entry);
  return entry.assets;
}

function retainAssets(style: TavernStyle): void {
  const entry = assetCache.get(style);
  if (!entry) return;
  entry.users += 1;
  entry.releaseVersion += 1;
}

function releaseAssets(style: TavernStyle): void {
  const entry = assetCache.get(style);
  if (!entry) return;
  entry.users = Math.max(0, entry.users - 1);
  const releaseVersion = ++entry.releaseVersion;
  queueMicrotask(() => {
    const current = assetCache.get(style);
    if (!current || current !== entry || current.users !== 0 || current.releaseVersion !== releaseVersion) return;
    Object.values(current.assets.materials).forEach((m) => m.dispose());
    current.assets.textures.forEach((t) => t.dispose());
    assetCache.delete(style);
  });
}

interface GeometryCacheEntry {
  box: THREE.BoxGeometry;
  bolt: THREE.SphereGeometry;
  gable: THREE.ExtrudeGeometry;
  users: number;
  releaseVersion: number;
}

let geometryCache: GeometryCacheEntry | null = null;

function createGableGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-8, 0);
  shape.lineTo(8, 0);
  shape.lineTo(0, 3.05);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.3,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.15);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + 8) / 16, pos.getY(i) / 4);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function getCachedGeometries(): GeometryCacheEntry {
  if (!geometryCache) {
    geometryCache = {
      box: new THREE.BoxGeometry(1, 1, 1),
      bolt: new THREE.SphereGeometry(0.5, 6, 4),
      gable: createGableGeometry(),
      users: 0,
      releaseVersion: 0,
    };
  }
  return geometryCache;
}

function retainGeometries(): void {
  const entry = getCachedGeometries();
  entry.users += 1;
  entry.releaseVersion += 1;
}

function releaseGeometries(): void {
  const entry = geometryCache;
  if (!entry) return;
  entry.users = Math.max(0, entry.users - 1);
  const releaseVersion = ++entry.releaseVersion;
  queueMicrotask(() => {
    if (!geometryCache || geometryCache !== entry || entry.users !== 0 || entry.releaseVersion !== releaseVersion) return;
    entry.box.dispose();
    entry.bolt.dispose();
    entry.gable.dispose();
    geometryCache = null;
  });
}

interface InstanceBatchProps {
  items: readonly InstanceSpec[];
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  receiveShadow: boolean;
}

function InstanceBatch({ items, geometry, material, receiveShadow }: InstanceBatchProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      dummy.position.set(item.position[0], item.position[1], item.position[2]);
      dummy.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
      dummy.scale.set(item.scale[0], item.scale[1], item.scale[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, items.length]}
      castShadow
      receiveShadow={receiveShadow}
      frustumCulled={false}
    />
  );
}

function TavernShell({
  style,
  hideRoof = false,
  hideUpperFloor = false,
  hideFrontWall = false,
  receiveShadow = true,
}: TavernShellProps & { style: TavernStyle }) {
  const invalidate = useThree((s) => s.invalidate);
  const assets = useMemo(() => getCachedAssets(style, invalidate), [style, invalidate]);
  const geometries = useMemo(() => getCachedGeometries(), []);

  const instances = useMemo(
    () => buildTavernShellInstances(style, { hideRoof, hideUpperFloor, hideFrontWall, receiveShadow }),
    [style, hideRoof, hideUpperFloor, hideFrontWall, receiveShadow],
  );

  const batches = useMemo(() => {
    const grouped = new Map<string, InstanceSpec[]>();
    instances.forEach((item) => {
      const key = `${item.shape}:${item.material}`;
      const group = grouped.get(key);
      if (group) group.push(item);
      else grouped.set(key, [item]);
    });
    return Array.from(grouped.entries()).map(([key, items]) => {
      const separator = key.indexOf(':');
      return {
        key,
        shape: key.slice(0, separator) as ShapeKey,
        material: key.slice(separator + 1) as MaterialKey,
        items,
      };
    });
  }, [instances]);

  useEffect(() => {
    retainAssets(style);
    retainGeometries();
    return () => {
      releaseAssets(style);
      releaseGeometries();
    };
  }, [style]);

  return (
    <group name={style === 'stylized' ? 'TavernShellStylized' : 'TavernShellStonePBR'} dispose={null}>
      {batches.map((batch) => (
        <InstanceBatch
          key={`${batch.key}:${batch.items.length}`}
          items={batch.items}
          geometry={batch.shape === 'bolt' ? geometries.bolt : geometries.box}
          material={assets.materials[batch.material]}
          receiveShadow={receiveShadow}
        />
      ))}

      {/* Solid triangular plaster gable end walls closing Y = 7.6 .. 10.6 */}
      {!hideRoof && !hideUpperFloor && (
        <>
          <mesh
            geometry={geometries.gable}
            material={assets.materials.plaster}
            position={[0, 7.6, -7]}
            castShadow
            receiveShadow={receiveShadow}
          />
          {!hideFrontWall && (
            <mesh
              geometry={geometries.gable}
              material={assets.materials.plaster}
              position={[0, 7.6, 7]}
              castShadow
              receiveShadow={receiveShadow}
            />
          )}
        </>
      )}
    </group>
  );
}

export function TavernShellStylized(props: TavernShellProps) {
  return <TavernShell {...props} style="stylized" />;
}

export function TavernShellStonePBR(props: TavernShellProps) {
  return <TavernShell {...props} style="stone" />;
}

export default TavernShellStylized;
