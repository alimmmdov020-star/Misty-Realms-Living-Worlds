import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  sampleFlattenWeight,
  sampleFlattenedHeight,
  type WorldBlueprintV2,
  type WorldBuilding,
  type WorldNpc,
} from './tabletopBlueprint';
import { getWorldSampler, type InfiniteWorldSampler } from './tabletopSampler';
import {
  isWorldLayerVisible,
  useTabletopMapStore,
  type PlayerMapState,
} from '../../store/useTabletopMapStore';
import { SCRY_WORLD_OFFSET_X } from './tabletopConstants';

export const SCRY_FOG_COLOR = '#c4d0dc';

/* -------------------------------------------------------------------------- */
/*  Terrain disc around the player (real scale, bounded by vision radius)      */
/* -------------------------------------------------------------------------- */

function buildScryTerrain(
  blueprint: WorldBlueprintV2,
  sampler: InfiniteWorldSampler,
  cx: number,
  cz: number,
  radius: number,
): THREE.BufferGeometry {
  const size = radius * 2.1;
  const segs = Math.min(190, Math.max(60, Math.ceil(size / 1.3)));
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const heights = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wz = cz + pos.getZ(i);
    const h = sampleFlattenedHeight(wx, wz, blueprint, sampler);
    heights[i] = h;
    pos.setXYZ(i, wx, h, wz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const normal = geo.getAttribute('normal') as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const sand = new THREE.Color(0.8, 0.72, 0.5);
  const grass = new THREE.Color(0.56, 0.7, 0.38);
  const forest = new THREE.Color(0.26, 0.42, 0.27);
  const rock = new THREE.Color(0.45, 0.47, 0.52);
  const snow = new THREE.Color(0.95, 0.97, 1);
  const dirt = new THREE.Color(0.68, 0.58, 0.4);
  const bed = new THREE.Color(0.2, 0.32, 0.31);
  const wl = blueprint.waterLevel;

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i);
    const h = heights[i];
    const slope = 1 - normal.getY(i);
    const var1 = (sampler.valueNoise(wx * 0.35, wz * 0.35, 300) - 0.5) * 0.16;
    const var2 = (sampler.valueNoise(wx * 0.05, wz * 0.05, 310) - 0.5) * 0.14;
    c.copy(grass);
    const f = sampler.sampleForestDensity(wx, wz);
    const flat = sampleFlattenWeight(wx, wz, blueprint);
    c.lerp(forest, f * (1 - flat) * 0.85 * (1 - THREE.MathUtils.smoothstep(h, 30, 45)));
    c.lerp(sand, 1 - THREE.MathUtils.smoothstep(h, wl + 0.2, wl + 1.8));
    c.lerp(bed, 1 - THREE.MathUtils.smoothstep(h, wl - 3, wl));
    c.lerp(rock, Math.max(THREE.MathUtils.smoothstep(h, 34, 52), THREE.MathUtils.smoothstep(slope, 0.18, 0.42)));
    c.lerp(snow, THREE.MathUtils.smoothstep(h, 62, 76) * (1 - THREE.MathUtils.smoothstep(slope, 0.4, 0.7)));
    c.lerp(dirt, flat * 0.7);
    const k = 1 + var1 + var2;
    colors[i * 3] = Math.min(1, c.r * k);
    colors[i * 3 + 1] = Math.min(1, c.g * k);
    colors[i * 3 + 2] = Math.min(1, c.b * k);
  }
  // Palette values above are authored in sRGB â€“ convert to linear working space.
  for (let i = 0; i < colors.length; i++) colors[i] = Math.pow(colors[i], 1.7);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeBoundingSphere();
  return geo;
}

/* -------------------------------------------------------------------------- */
/*  Trees (instanced)                                                          */
/* -------------------------------------------------------------------------- */

interface TreeInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  rot: number;
  tone: number;
}

function scatterTrees(
  blueprint: WorldBlueprintV2,
  sampler: InfiniteWorldSampler,
  cx: number,
  cz: number,
  radius: number,
): TreeInstance[] {
  const step = 6.5;
  const trees: TreeInstance[] = [];
  const x0 = Math.floor((cx - radius) / step);
  const x1 = Math.ceil((cx + radius) / step);
  const z0 = Math.floor((cz - radius) / step);
  const z1 = Math.ceil((cz + radius) / step);
  for (let ix = x0; ix <= x1; ix++) {
    for (let iz = z0; iz <= z1; iz++) {
      const x = (ix + sampler.random2(ix, iz, 201)) * step;
      const z = (iz + sampler.random2(ix, iz, 202)) * step;
      const d = Math.hypot(x - cx, z - cz);
      if (d > radius * 0.97 || d < 3.5) continue;
      const density = sampler.sampleForestDensity(x, z);
      if (sampler.random2(ix, iz, 203) > density * 0.95) continue;
      if (sampleFlattenWeight(x, z, blueprint) > 0.12) continue;
      const y = sampleFlattenedHeight(x, z, blueprint, sampler);
      if (y < blueprint.waterLevel + 0.9 || y > 50) continue;
      let blocked = false;
      for (const b of blueprint.buildings) {
        if (Math.hypot(b.x - x, b.z - z) < Math.max(b.width, b.depth) * 0.75 + 4) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      trees.push({
        x,
        y,
        z,
        scale: 0.8 + sampler.random2(ix, iz, 204) * 0.9,
        rot: sampler.random2(ix, iz, 205) * Math.PI * 2,
        tone: sampler.random2(ix, iz, 206),
      });
      if (trees.length >= 2600) return trees;
    }
  }
  return trees;
}

function Trees({ trees }: { trees: TreeInstance[] }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const trunk = trunkRef.current;
    const canopy = canopyRef.current;
    if (!trunk || !canopy) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const col = new THREE.Color();
    trees.forEach((t, i) => {
      q.setFromEuler(e.set(0, t.rot, 0));
      p.set(t.x, t.y + 0.9 * t.scale, t.z);
      s.setScalar(t.scale);
      trunk.setMatrixAt(i, m.compose(p, q, s));
      p.set(t.x, t.y + 3.6 * t.scale, t.z);
      s.set(t.scale, t.scale * (0.9 + t.tone * 0.4), t.scale);
      canopy.setMatrixAt(i, m.compose(p, q, s));
      col.setRGB(0.12 + t.tone * 0.1, 0.34 + t.tone * 0.16, 0.14 + t.tone * 0.06, THREE.SRGBColorSpace);
      canopy.setColorAt(i, col);
    });
    trunk.instanceMatrix.needsUpdate = true;
    canopy.instanceMatrix.needsUpdate = true;
    if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
    trunk.computeBoundingSphere();
    canopy.computeBoundingSphere();
  }, [trees]);

  if (trees.length === 0) return null;
  return (
    <group>
      <instancedMesh key={`t-${trees.length}`} ref={trunkRef} args={[undefined, undefined, trees.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.2, 0.3, 1.8, 6]} />
        <meshStandardMaterial color="#5a3d26" roughness={1} />
      </instancedMesh>
      <instancedMesh key={`c-${trees.length}`} ref={canopyRef} args={[undefined, undefined, trees.length]} frustumCulled={false}>
        <coneGeometry args={[1.6, 4.4, 7]} />
        <meshStandardMaterial roughness={0.95} />
      </instancedMesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Buildings                                                                  */
/* -------------------------------------------------------------------------- */

function Roof({ w, d, h, color }: { w: number; d: number; h: number; color: string }) {
  return (
    <mesh position={[0, h + h * 0.31, 0]} rotation={[0, Math.PI / 4, 0]} scale={[w * 1.16, h * 0.62, d * 1.16]}>
      <coneGeometry args={[Math.SQRT1_2, 1, 4]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

function WindowPane({ x, y, z, s = 0.7 }: { x: number; y: number; z: number; s?: number }) {
  return (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[s, s * 0.9, 0.08]} />
      <meshStandardMaterial color="#ffd27a" emissive="#ffb347" emissiveIntensity={1.6} />
    </mesh>
  );
}

function BuildingMesh({ building, y }: { building: WorldBuilding; y: number }) {
  const { kind, width: w, depth: d, height: h } = building;
  const glow = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!glow.current) return;
    glow.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3.1) * 0.18);
  });

  let body: React.ReactNode;
  switch (kind) {
    case 'house':
      body = (
        <>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color={building.wallColor} roughness={0.9} />
          </mesh>
          <Roof w={w} d={d} h={h} color={building.roofColor} />
          <mesh position={[0, 0.9, d / 2 + 0.02]}>
            <boxGeometry args={[0.9, 1.8, 0.1]} />
            <meshStandardMaterial color="#4b3220" />
          </mesh>
          <WindowPane x={w * 0.3} y={h * 0.6} z={d / 2 + 0.03} />
          <WindowPane x={-w * 0.3} y={h * 0.6} z={d / 2 + 0.03} />
        </>
      );
      break;
    case 'tavern':
      body = (
        <>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color={building.wallColor} roughness={0.9} />
          </mesh>
          {/* timber frame */}
          {[-0.5, -0.17, 0.17, 0.5].map((f) => (
            <mesh key={f} position={[f * (w - 0.3), h / 2, d / 2 + 0.05]}>
              <boxGeometry args={[0.25, h, 0.12]} />
              <meshStandardMaterial color="#4a3020" />
            </mesh>
          ))}
          <Roof w={w} d={d} h={h} color={building.roofColor} />
          <mesh position={[w * 0.28, h + 1.8, -d * 0.15]}>
            <boxGeometry args={[1, 3.4, 1]} />
            <meshStandardMaterial color="#6a6258" />
          </mesh>
          <mesh position={[0, 1.2, d / 2 + 0.08]}>
            <boxGeometry args={[1.4, 2.4, 0.14]} />
            <meshStandardMaterial color="#3b2616" />
          </mesh>
          <WindowPane x={w * 0.3} y={2.4} z={d / 2 + 0.1} s={1.1} />
          <WindowPane x={-w * 0.3} y={2.4} z={d / 2 + 0.1} s={1.1} />
          <WindowPane x={w * 0.3} y={4.1} z={d / 2 + 0.1} s={0.9} />
          <WindowPane x={-w * 0.3} y={4.1} z={d / 2 + 0.1} s={0.9} />
          {/* hanging sign */}
          <mesh position={[-w / 2 - 0.9, 3.4, d / 2 - 0.5]}>
            <boxGeometry args={[1.5, 1, 0.1]} />
            <meshStandardMaterial color="#c58a3b" emissive="#5a3300" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[-w / 2 - 0.15, 3.9, d / 2 - 0.5]}>
            <boxGeometry args={[1.6, 0.1, 0.1]} />
            <meshStandardMaterial color="#2c1c10" />
          </mesh>
        </>
      );
      break;
    case 'forge':
      body = (
        <>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color={building.wallColor} roughness={1} />
          </mesh>
          <mesh position={[0, h + 0.4, 0]}>
            <boxGeometry args={[w + 0.6, 0.8, d + 0.6]} />
            <meshStandardMaterial color={building.roofColor} roughness={0.9} />
          </mesh>
          <mesh position={[w * 0.28, h + 3, -d * 0.2]}>
            <boxGeometry args={[1.2, 5, 1.2]} />
            <meshStandardMaterial color="#4a4c52" roughness={1} />
          </mesh>
          <mesh ref={glow} position={[w * 0.28, h + 5.8, -d * 0.2]}>
            <sphereGeometry args={[0.55, 12, 10]} />
            <meshBasicMaterial color="#ff7a2a" toneMapped={false} />
          </mesh>
          <mesh position={[0, 1.4, d / 2 + 0.05]}>
            <boxGeometry args={[w * 0.5, 1.6, 0.1]} />
            <meshStandardMaterial color="#ff6a1c" emissive="#ff5a10" emissiveIntensity={2.2} />
          </mesh>
        </>
      );
      break;
    case 'arena':
      body = (
        <>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[w / 2 - 1.2, w / 2 - 1.2, 0.16, 40]} />
            <meshStandardMaterial color="#d6bb82" roughness={1} />
          </mesh>
          <mesh position={[0, h / 2, 0]}>
            <cylinderGeometry args={[w / 2, w / 2 + 0.8, h, 40, 1, true]} />
            <meshStandardMaterial color={building.wallColor} roughness={0.95} side={THREE.DoubleSide} />
          </mesh>
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * (w / 2 + 0.2), h + 0.9, Math.sin(a) * (w / 2 + 0.2)]}>
                <boxGeometry args={[1.1, 1.8, 1.1]} />
                <meshStandardMaterial color={building.roofColor} roughness={1} />
              </mesh>
            );
          })}
        </>
      );
      break;
    case 'lairTower':
      body = (
        <>
          <mesh position={[0, h / 2, 0]}>
            <cylinderGeometry args={[w * 0.32, w * 0.5, h, 8]} />
            <meshStandardMaterial color={building.wallColor} roughness={0.85} />
          </mesh>
          <mesh position={[0, h + 4, 0]}>
            <coneGeometry args={[w * 0.5, 8, 8]} />
            <meshStandardMaterial color={building.roofColor} roughness={0.7} />
          </mesh>
          <mesh ref={glow} position={[0, h * 0.7, w * 0.3]}>
            <sphereGeometry args={[0.9, 14, 12]} />
            <meshBasicMaterial color="#ff2a3a" toneMapped={false} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.256) * w * 0.8, 3, Math.sin(i * 1.256) * w * 0.8]} rotation={[0, 0, (i % 2) * 0.2 - 0.1]}>
              <coneGeometry args={[0.7, 6 + i, 5]} />
              <meshStandardMaterial color="#25222c" roughness={0.8} />
            </mesh>
          ))}
        </>
      );
      break;
  }

  return (
    <group position={[building.x, y, building.z]} rotation={[0, building.rotationY, 0]}>
      {body}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  NPCs and party beacons                                                     */
/* -------------------------------------------------------------------------- */

function NpcFigure({ npc, y, locale, showLabel }: { npc: WorldNpc; y: number; locale: 'az' | 'en'; showLabel: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const phase = useMemo(() => (npc.x * 0.13 + npc.z * 0.07) % 6.28, [npc.x, npc.z]);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.position.y = y + Math.abs(Math.sin(t * 1.6 + phase)) * 0.04;
    g.rotation.y = Math.sin(t * 0.4 + phase) * 0.6;
  });
  return (
    <group ref={ref} position={[npc.x, y, npc.z]}>
      <mesh position={[0, 0.85, 0]}>
        <capsuleGeometry args={[0.28, 0.9, 6, 12]} />
        <meshStandardMaterial color={npc.color} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.62, 0]}>
        <sphereGeometry args={[0.2, 16, 12]} />
        <meshStandardMaterial color="#e2b48c" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.82, 0]}>
        <coneGeometry args={[0.24, 0.26, 10]} />
        <meshStandardMaterial color="#3b2a1d" />
      </mesh>
      {showLabel && (
        <Html position={[0, 2.35, 0]} center distanceFactor={9} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-md border border-white/20 bg-stone-950/75 px-2 py-0.5 text-center text-[11px] text-white">
            <div className="font-semibold">{npc.name[locale]}</div>
            <div className="text-[9px] text-amber-200">{npc.role[locale]}</div>
          </div>
        </Html>
      )}
    </group>
  );
}

function PartyBeacon({ player, y }: { player: PlayerMapState; y: number }) {
  const orb = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (orb.current) orb.current.position.y = 2.6 + Math.sin(clock.elapsedTime * 2 + player.x) * 0.15;
  });
  return (
    <group position={[player.x, y, player.z]}>
      <mesh position={[0, 7, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 14, 8, 1, true]} />
        <meshBasicMaterial color={player.color} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={orb} position={[0, 2.6, 0]}>
        <sphereGeometry args={[0.3, 16, 12]} />
        <meshBasicMaterial color={player.color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <capsuleGeometry args={[0.28, 0.9, 6, 12]} />
        <meshStandardMaterial color={player.color} emissive={player.color} emissiveIntensity={0.5} />
      </mesh>
      <Html position={[0, 3.4, 0]} center distanceFactor={9} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-full border bg-stone-950/80 px-2 py-0.5 text-[11px] font-semibold text-white" style={{ borderColor: player.color }}>
          {player.name}
        </div>
      </Html>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Sky dome                                                                   */
/* -------------------------------------------------------------------------- */

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAGMENT = /* glsl */ `
varying vec3 vDir;
uniform vec3 uHorizon;
uniform vec3 uZenith;
void main() {
  vec3 d = normalize(vDir);
  float up = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(up, 0.55));
  vec3 sunDir = normalize(vec3(0.5, 0.42, 0.3));
  float s = max(dot(d, sunDir), 0.0);
  col += vec3(1.0, 0.86, 0.6) * (pow(s, 90.0) * 0.9 + pow(s, 6.0) * 0.18);
  gl_FragColor = vec4(col, 1.0);
}
`;

function SkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uHorizon: { value: new THREE.Color(0.77, 0.82, 0.86) },
          uZenith: { value: new THREE.Color(0.33, 0.5, 0.74) },
        },
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh material={material} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[900, 24, 16]} />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- */
/*  Public component                                                           */
/* -------------------------------------------------------------------------- */

export function ScryWorld3D() {
  const blueprint = useTabletopMapStore((s) => s.activeBlueprint);
  const activeId = useTabletopMapStore((s) => s.activeScryPlayerId);
  const pov = useTabletopMapStore((s) => (s.activeScryPlayerId ? s.scryStates[s.activeScryPlayerId] : undefined));
  if (!blueprint || !activeId || !pov) return null;
  return (
    <ScryWorldBody
      blueprint={blueprint}
      playerId={activeId}
      cx={pov.worldX}
      cz={pov.worldZ}
      radius={pov.revealRadius}
    />
  );
}

interface ScryWorldBodyProps {
  blueprint: WorldBlueprintV2;
  playerId: string;
  cx: number;
  cz: number;
  radius: number;
}

function ScryWorldBody({ blueprint, playerId, cx, cz, radius }: ScryWorldBodyProps) {
  const visible = useTabletopMapStore(isWorldLayerVisible);
  const locale = useTabletopMapStore((s) => s.locale);
  const playerStates = useTabletopMapStore((s) => s.playerStates);
  const scene = useThree((s) => s.scene);
  const sampler = useMemo(() => getWorldSampler(blueprint.seed), [blueprint.seed]);

  const terrain = useMemo(
    () => buildScryTerrain(blueprint, sampler, cx, cz, radius),
    [blueprint, sampler, cx, cz, radius],
  );
  useEffect(() => () => terrain.dispose(), [terrain]);

  const trees = useMemo(() => scatterTrees(blueprint, sampler, cx, cz, radius), [blueprint, sampler, cx, cz, radius]);

  // Only simulate what the player could plausibly see â€“ fog-of-war bounded.
  const buildings = useMemo(
    () =>
      blueprint.buildings
        .filter((b) => Math.hypot(b.x - cx, b.z - cz) - Math.max(b.width, b.depth) * 0.5 < radius)
        .map((b) => ({ building: b, y: sampleFlattenedHeight(b.x, b.z, blueprint, sampler) })),
    [blueprint, sampler, cx, cz, radius],
  );
  const npcs = useMemo(
    () =>
      blueprint.npcs
        .filter((n) => Math.hypot(n.x - cx, n.z - cz) < radius * 0.95)
        .map((npc) => ({
          npc,
          y: sampleFlattenedHeight(npc.x, npc.z, blueprint, sampler),
          near: Math.hypot(npc.x - cx, npc.z - cz) < 38,
        })),
    [blueprint, sampler, cx, cz, radius],
  );
  const allies = useMemo(
    () =>
      Object.values(playerStates)
        .filter((p) => p.playerId !== playerId && Math.hypot(p.x - cx, p.z - cz) < radius * 0.95)
        .map((player) => ({ player, y: sampleFlattenedHeight(player.x, player.z, blueprint, sampler) })),
    [playerStates, playerId, blueprint, sampler, cx, cz, radius],
  );

  // Arcane mist wall at the edge of the player's vision.
  useEffect(() => {
    if (!visible) return;
    const prevFog = scene.fog;
    const prevBg = scene.background;
    scene.fog = new THREE.Fog(SCRY_FOG_COLOR, radius * 0.22, radius * 0.98);
    scene.background = new THREE.Color(SCRY_FOG_COLOR);
    return () => {
      scene.fog = prevFog;
      scene.background = prevBg;
    };
  }, [visible, radius, scene]);

  const waterRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (waterRef.current) waterRef.current.position.y = blueprint.waterLevel + Math.sin(clock.elapsedTime * 0.8) * 0.04;
  });

  const eyeY = sampleFlattenedHeight(cx, cz, blueprint, sampler);

  return (
    <group visible={visible} position={[SCRY_WORLD_OFFSET_X, 0, 0]}>
      <hemisphereLight args={['#dfeaff', '#7d7b58', 1.9]} />
      <directionalLight position={[60, 80, 30]} intensity={3.2} color="#fff1d6" />
      <group position={[cx, eyeY, cz]}>
        <SkyDome />
      </group>

      <mesh geometry={terrain}>
        <meshStandardMaterial vertexColors roughness={1} metalness={0} />
      </mesh>
      <mesh ref={waterRef} position={[cx, blueprint.waterLevel, cz]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius * 1.2, 64]} />
        <meshStandardMaterial color="#1c7a80" transparent opacity={0.78} roughness={0.12} metalness={0.25} />
      </mesh>

      <Trees trees={trees} />
      {buildings.map(({ building, y }) => (
        <BuildingMesh key={building.id} building={building} y={y} />
      ))}
      {npcs.map(({ npc, y, near }) => (
        <NpcFigure key={npc.id} npc={npc} y={y} locale={locale} showLabel={near} />
      ))}
      {allies.map(({ player, y }) => (
        <PartyBeacon key={player.playerId} player={player} y={y} />
      ))}
    </group>
  );
}

