import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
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
  textures: THREE.CanvasTexture[];
}

function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function createWoodCanvas(style: TavernStyle): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('TavernShell: unable to create wood texture canvas.');

  ctx.fillStyle = style === 'stylized' ? '#9c6a3e' : '#6c492e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Flowing hand-painted / weathered oak grain
  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * canvas.height;
    const wave = 1.6 + seeded(i + 3) * 5.0;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      240,
      y + Math.sin(i * 0.42) * wave,
      680,
      y + Math.cos(i * 0.31) * wave,
      canvas.width,
      y + Math.sin(i * 0.21) * wave,
    );
    const isInkSeam = style === 'stylized' && i % 16 === 0;
    ctx.strokeStyle = isInkSeam
      ? 'rgba(26,14,7,0.72)'
      : i % 7 === 0
        ? 'rgba(38,23,12,0.48)'
        : i % 3 === 0
          ? 'rgba(235,186,125,0.22)'
          : 'rgba(38,23,12,0.12)';
    ctx.lineWidth = isInkSeam ? 3.2 : i % 7 === 0 ? 2.2 : 1;
    ctx.stroke();
  }

  // Wood knots
  for (let i = 0; i < 28; i++) {
    const x = 30 + seeded(i + 401) * 960;
    const y = 14 + seeded(i + 811) * 484;
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + seeded(i + 17) * 11, 2.4 + seeded(i + 99) * 3.6, 0, 0, Math.PI * 2);
    ctx.strokeStyle = style === 'stylized' ? 'rgba(28,15,7,0.58)' : 'rgba(35,21,12,0.44)';
    ctx.lineWidth = style === 'stylized' ? 2.1 : 1.7;
    ctx.stroke();
  }

  const vignette = ctx.createLinearGradient(0, 0, 0, canvas.height);
  vignette.addColorStop(0, 'rgba(255,226,178,0.10)');
  vignette.addColorStop(0.5, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(18,10,5,0.18)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

function createWoodBumpCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('TavernShell: unable to create wood bump canvas.');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 96; i++) {
    const y = (i / 96) * 256;
    ctx.strokeStyle = i % 6 === 0 ? '#363636' : i % 2 === 0 ? '#a8a8a8' : '#646464';
    ctx.lineWidth = i % 6 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + Math.sin(i) * 3, 350, y + Math.cos(i) * 3, 512, y);
    ctx.stroke();
  }
  return canvas;
}

function createPlasterCanvas(style: TavernStyle): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('TavernShell: unable to create plaster texture canvas.');

  ctx.fillStyle = style === 'stylized' ? '#b89f7e' : '#a9997f';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const x = seeded(i + 100) * 512;
    const y = seeded(i + 700) * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,241,214,0.14)' : 'rgba(67,49,32,0.08)';
    const size = 1 + seeded(i + 1300) * 3.5;
    ctx.fillRect(x, y, size, size * 0.7);
  }

  // Delicate architectural plaster cracks matching both references
  const crackCount = style === 'stone' ? 32 : 18;
  for (let i = 0; i < crackCount; i++) {
    const x = seeded(i + 2000) * 490;
    const y = seeded(i + 3000) * 470;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4 + seeded(i + 30) * 9, y + 10);
    ctx.lineTo(x - 2, y + 22 + seeded(i + 60) * 14);
    ctx.strokeStyle = style === 'stylized' ? 'rgba(54,39,24,0.28)' : 'rgba(57,43,29,0.22)';
    ctx.lineWidth = style === 'stylized' ? 1.35 : 1;
    ctx.stroke();
  }
  return canvas;
}

function createStoneCanvases(): { color: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const color = document.createElement('canvas');
  color.width = 512;
  color.height = 512;
  const ctx = color.getContext('2d');

  const bump = document.createElement('canvas');
  bump.width = 512;
  bump.height = 512;
  const bctx = bump.getContext('2d');

  if (!ctx || !bctx) throw new Error('TavernShell: unable to create stone canvases.');

  ctx.fillStyle = '#534b42';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, 512, 512);

  const colors = ['#928675', '#7b7165', '#a1937f', '#6f665c', '#887d6e', '#a99b86'];
  const rowHeight = 64;

  for (let row = 0; row < 8; row++) {
    let x = row % 2 === 0 ? -56 : -112;
    let column = 0;
    while (x < 560) {
      const w = 84 + seeded(row * 41 + column * 13 + 1) * 82;
      const y = row * rowHeight;
      const inset = 4 + seeded(row * 13 + column * 7 + 2) * 4;
      const h = rowHeight - inset * 2;
      const left = x + inset;
      const right = x + w - inset;
      const top = y + inset;
      const bottom = top + h;
      const n = seeded(row * 101 + column * 17 + 9);

      const drawStonePath = (c: CanvasRenderingContext2D) => {
        c.beginPath();
        c.moveTo(left + 7, top + 2);
        c.lineTo(right - 9, top);
        c.quadraticCurveTo(right + 2, top + 4, right, top + 13);
        c.lineTo(right - 2, bottom - 9);
        c.quadraticCurveTo(right - 8, bottom + 2, right - 18, bottom);
        c.lineTo(left + 8, bottom - 1);
        c.quadraticCurveTo(left - 3, bottom - 5, left, bottom - 16);
        c.lineTo(left + 1, top + 12);
        c.quadraticCurveTo(left + 1, top + 3, left + 7, top + 2);
        c.closePath();
      };

      drawStonePath(ctx);
      ctx.fillStyle = colors[Math.floor(n * colors.length)];
      ctx.fill();
      ctx.strokeStyle = 'rgba(28,23,19,0.78)';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(left + 8, top + 7);
      ctx.lineTo(right - 13, top + 6);
      ctx.strokeStyle = 'rgba(235,220,196,0.26)';
      ctx.lineWidth = 2;
      ctx.stroke();

      drawStonePath(bctx);
      const lum = Math.floor(175 + n * 65);
      bctx.fillStyle = `rgb(${lum},${lum},${lum})`;
      bctx.fill();
      bctx.strokeStyle = '#181818';
      bctx.lineWidth = 5;
      bctx.stroke();

      x += w;
      column++;
    }
  }

  return { color, bump };
}

function makeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function createAssets(style: TavernStyle): TavernAssets {
  const woodTexture = makeTexture(createWoodCanvas(style), 2, 1, true);
  const woodBump = makeTexture(createWoodBumpCanvas(), 2, 1, false);
  const plasterTexture = makeTexture(createPlasterCanvas(style), 2.5, 2.5, true);
  const stonePair = createStoneCanvases();
  const stoneTexture = makeTexture(stonePair.color, 3, 1, true);
  const stoneBump = makeTexture(stonePair.bump, 3, 1, false);

  const stylized = style === 'stylized';
  const materials: MaterialSet = {
    floor: new THREE.MeshStandardMaterial({
      map: woodTexture,
      bumpMap: woodBump,
      bumpScale: stylized ? 0.014 : 0.028,
      color: '#ffffff',
      roughness: stylized ? 0.84 : 0.72,
      metalness: 0,
    }),
    oak: new THREE.MeshStandardMaterial({
      map: woodTexture,
      bumpMap: woodBump,
      bumpScale: stylized ? 0.012 : 0.022,
      color: stylized ? '#f7d9b0' : '#e6ccb0',
      roughness: stylized ? 0.86 : 0.78,
      metalness: 0,
    }),
    oakLight: new THREE.MeshStandardMaterial({
      map: woodTexture,
      color: stylized ? '#d8a872' : '#b28558',
      roughness: 0.88,
      metalness: 0,
    }),
    oakDark: new THREE.MeshStandardMaterial({
      map: woodTexture,
      bumpMap: woodBump,
      bumpScale: 0.016,
      color: stylized ? '#6d472b' : '#4f3521',
      roughness: stylized ? 0.9 : 0.86,
      metalness: 0,
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: plasterTexture,
      color: '#ffffff',
      roughness: 0.96,
      metalness: 0,
    }),
    lowerWall: stylized
      ? new THREE.MeshStandardMaterial({
          map: woodTexture,
          bumpMap: woodBump,
          bumpScale: 0.014,
          color: '#b07b4d',
          roughness: 0.86,
          metalness: 0,
        })
      : new THREE.MeshStandardMaterial({
          map: stoneTexture,
          bumpMap: stoneBump,
          bumpScale: 0.055,
          color: '#ffffff',
          roughness: 0.94,
          metalness: 0,
        }),
    iron: new THREE.MeshStandardMaterial({
      color: stylized ? '#4b4640' : '#4a4742',
      roughness: stylized ? 0.62 : 0.44,
      metalness: stylized ? 0.48 : 0.86,
    }),
    shadow: new THREE.MeshStandardMaterial({
      color: stylized ? '#292019' : '#161310',
      roughness: 1,
      metalness: 0,
    }),
  };

  return {
    materials,
    textures: [woodTexture, woodBump, plasterTexture, stoneTexture, stoneBump],
  };
}

interface AssetCacheEntry {
  assets: TavernAssets;
  users: number;
  releaseVersion: number;
}

const assetCache = new Map<TavernStyle, AssetCacheEntry>();

function getCachedAssets(style: TavernStyle): TavernAssets {
  const cached = assetCache.get(style);
  if (cached) return cached.assets;
  const entry: AssetCacheEntry = {
    assets: createAssets(style),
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
  // Normalize UVs cleanly into plaster tile scale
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
  const assets = useMemo(() => getCachedAssets(style), [style]);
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

      {/* FIX #4: Solid triangular plaster gable end walls closing Y = 7.6 .. 10.6 */}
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
