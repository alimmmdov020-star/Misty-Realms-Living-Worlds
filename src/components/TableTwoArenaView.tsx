import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Crown,
  FlaskConical,
  Footprints,
  Gift,
  Grid3x3,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ScrollText,
  Shield,
  Skull,
  Swords,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  Zap,
} from 'lucide-react';
import { playSfx, useSoundSettings } from '../audio/soundEngine';
import { AssetModelLoader, type ClipName } from '../scene/AssetModelLoader';
import { detectSoftwareWebGL } from '../scene/glPerf';
import { SoftwareGlFramePacer } from '../scene/SoftwareGlFramePacer';
import { DmSkillBuilderModal } from './DmSkillBuilderModal';
import { useCustomArenaSkillsStore } from '../store/useCustomArenaSkillsStore';
import { useLandingStore, type Language } from '../store/useLandingStore';
import {
  TABLE_II_ARENAS,
  TABLE_II_HEROES,
  TABLE_II_OPPONENTS,
  useTableSettingsStore,
  type ArenaHeroId,
  type ArenaOpponentId,
  type CompactArenaId,
  type Table2Settings,
} from '../store/useTableSettingsStore';
import {
  DEFEND_AC_BONUS,
  ELIXIR_ID,
  basicAttack,
  canBasicAttack,
  canDrinkElixir,
  canRewind,
  canUseSkill,
  castSkill,
  createCombat,
  dmDamageBoss,
  dmForceBossAttack,
  dmHealHero,
  dmInstantVictory,
  drinkCrimsonElixir,
  executeBossTurn,
  getAllHeroSkills,
  getBasicAttackRange,
  getBossProfile,
  getReachableTiles,
  heroDefend,
  isDmMode,
  moveHero,
  removeCustomSkill,
  rewindTurn,
  upsertCustomSkill,
  type ActionCheck,
  type BossClip,
  type CombatEvent,
  type CombatState,
  type GridPos,
  type PopupTone,
  type Side,
  type SkillCard,
  type StatusEffect,
} from '../engine/arenaCombatEngine';

/* ═══════════════════════════ Constants & per-arena look ═══════════════════════════ */

/** Height of the walkable floor in the arena GLB (bottom-center pivot ⇒ floor ≈ 0). */
const GRID_Y = 0.08;
/** Fraction of the arena span used by the tactical grid. */
const GRID_SPAN_RATIO = 0.6;

interface ArenaLook {
  bg: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  floor: string;
  ambient: { color: string; intensity: number };
  sun: { color: string; intensity: number; pos: [number, number, number] };
  /** Max 2 point lights ⇒ total dynamic lights ≤ 4 (limit is 5). */
  points: { color: string; intensity: number; pos: [number, number, number]; distance: number }[];
}

const ARENA_LOOKS: Record<string, ArenaLook> = {
  // Warm golden sun
  'tavern-brawl': {
    bg: '#e9c88a', fog: '#e9c88a', fogNear: 26, fogFar: 70, floor: '#a8895a',
    ambient: { color: '#ffe9c2', intensity: 0.6 },
    sun: { color: '#ffd27a', intensity: 2.6, pos: [9, 15, 7] },
    points: [{ color: '#ffb347', intensity: 14, pos: [-6, 3, -5], distance: 22 }],
  },
  // Volcanic orange underglow
  'spider-cavern': {
    bg: '#1a0904', fog: '#2a0d04', fogNear: 14, fogFar: 46, floor: '#3b1c10',
    ambient: { color: '#ff7a3c', intensity: 0.28 },
    sun: { color: '#ffa466', intensity: 0.9, pos: [-6, 14, 5] },
    points: [
      { color: '#ff5a1f', intensity: 70, pos: [0, 0.35, 0], distance: 20 },
      { color: '#ff8a3d', intensity: 26, pos: [-7, 2, -7], distance: 20 },
    ],
  },
  // Crimson colosseum dusk
  'dungeon-ruins': {
    bg: '#2a0a14', fog: '#3a0d1a', fogNear: 16, fogFar: 54, floor: '#4a2a2e',
    ambient: { color: '#b0304c', intensity: 0.38 },
    sun: { color: '#ff5a48', intensity: 1.7, pos: [-11, 6, 9] },
    points: [{ color: '#ff3b30', intensity: 38, pos: [0, 6, 0], distance: 24 }],
  },
  // Mystic cyan-emerald twilight
  'forest-bridge': {
    bg: '#06201f', fog: '#0a3a34', fogNear: 14, fogFar: 50, floor: '#1d4a3f',
    ambient: { color: '#5ff0d0', intensity: 0.38 },
    sun: { color: '#8dffe6', intensity: 1.05, pos: [6, 14, -6] },
    points: [
      { color: '#38bdf8', intensity: 30, pos: [0, 3.2, 0], distance: 20 },
      { color: '#34d399', intensity: 20, pos: [6, 1.5, 5], distance: 16 },
    ],
  },
};

const HERO_HEIGHT_MUL: Record<string, number> = { knight: 1.45, wizard: 1.55, dragon: 2.1 };
const BOSS_HEIGHT_MUL: Record<string, number> = {
  'shadow-spider': 1.3,
  'chained-skeleton': 1.8,
  'goblin-guardian': 1.5,
  'bronze-dragon': 2.5,
};

const CHEST_URL = './models/external/prop_treasure_chest_gold.glb';

type Tr = (az: string, en: string) => string;

function worldOf(p: GridPos, w: number, h: number, tile: number): { x: number; z: number } {
  return { x: (p[0] - (w - 1) / 2) * tile, z: (p[1] - (h - 1) / 2) * tile };
}

function nowSec(): number {
  return performance.now() / 1000;
}

function dampAngle(cur: number, target: number, lambda: number, dt: number): number {
  const d = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
  return cur + d * (1 - Math.exp(-lambda * dt));
}

const STATUS_ICON: Record<StatusEffect['kind'], string> = { STUN: '💫', BURN: '🔥', SHIELD: '🛡️', POISON: '☠️' };

const REASON_TEXT: Record<NonNullable<ActionCheck['reason']>, { az: string; en: string }> = {
  'not-your-turn': { az: 'Sənin növbən deyil', en: 'Not your turn' },
  cooldown: { az: 'Cooldown davam edir', en: 'Still on cooldown' },
  'out-of-range': { az: 'Mənzildən kənar — yaxınlaş', en: 'Out of range — move closer' },
  passive: { az: 'Passiv xüsusiyyət — avtomatik işləyir', en: 'Passive trait — always active' },
  'unknown-skill': { az: 'Bilinməyən bacarıq', en: 'Unknown skill' },
  'inventory-empty': { az: 'İksir qalmayıb', en: 'No elixirs left' },
  'full-hp': { az: 'HP artıq doludur', en: 'HP is already full' },
  'no-moves': { az: 'Addım qalmayıb', en: 'No moves left' },
  blocked: { az: 'Bu xanaya keçmək olmaz', en: 'Cannot move there' },
  'not-dm': { az: 'Yalnız DM rejimi', en: 'DM mode only' },
};

/* ═══════════════════════════ Visual FX bus (mutable, read in useFrame) ═══════════════════════════ */

interface Fx {
  heroLungeAt: number;
  bossLungeAt: number;
  heroFlashAt: number;
  bossFlashAt: number;
  heroStumbleAt: number;
  bossStumbleAt: number;
  shakeAt: number;
  shakePower: number;
}

function freshFx(): Fx {
  const never = -999;
  return {
    heroLungeAt: never, bossLungeAt: never, heroFlashAt: never, bossFlashAt: never,
    heroStumbleAt: never, bossStumbleAt: never, shakeAt: never, shakePower: 0,
  };
}

interface PopupItem {
  id: number;
  side: Side;
  az: string;
  en: string;
  tone: PopupTone;
}

type BannerKind = 'crit' | 'fumble' | 'warn';
interface BannerItem {
  id: number;
  kind: BannerKind;
  az: string;
  en: string;
}

interface DiceView {
  side: Side;
  roll: number;
  outcome: 'hit' | 'miss' | 'crit' | 'fumble';
}

function eventDuration(ev: CombatEvent): number {
  switch (ev.type) {
    case 'move': return ev.actor === 'boss' ? 750 : 200;
    case 'attack': return ev.target ? 380 : 250;
    case 'popup': return 420;
    case 'telegraph': return 700;
    case 'victory':
    case 'defeat': return 500;
    default: return 0;
  }
}

/* ═══════════════════════════ Error boundary for GLB loading ═══════════════════════════ */

class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    console.warn('[TableTwoArenaView] model failed to load, using fallback.', error);
  }

  render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/* ═══════════════════════════ 3D building blocks ═══════════════════════════ */

function FallbackFigure({ height, color, emoji }: { height: number; color: string; emoji: string }) {
  return (
    <group>
      <mesh castShadow position={[0, height * 0.5, 0]}>
        <capsuleGeometry args={[height * 0.22, height * 0.5, 6, 12]} />
        <meshStandardMaterial color={color} roughness={0.55} metalness={0.2} />
      </mesh>
      <Html position={[0, height * 0.55, 0]} center style={{ pointerEvents: 'none' }} zIndexRange={[10, 0]}>
        <span className="t2a-fallback-emoji">{emoji}</span>
      </Html>
    </group>
  );
}

function FallbackArena({ span, color, accent }: { span: number; color: string; accent: string }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[span * 0.52, 64]} />
        <meshStandardMaterial color={color} roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[span * 0.5, span * 0.52, 64]} />
        <meshBasicMaterial color={accent} />
      </mesh>
    </group>
  );
}

function ShakeGroup({ fxRef, children }: { fxRef: MutableRefObject<Fx>; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const fx = fxRef.current;
    const age = nowSec() - fx.shakeAt;
    if (age >= 0 && age < 0.4) {
      const k = fx.shakePower * (1 - age / 0.4);
      g.position.set((Math.random() - 0.5) * k, (Math.random() - 0.5) * k * 0.6, (Math.random() - 0.5) * k);
    } else {
      g.position.set(0, 0, 0);
    }
  });
  return <group ref={group}>{children}</group>;
}

interface OwnedMat {
  mat: THREE.MeshStandardMaterial;
  color: THREE.Color;
  intensity: number;
}

/** Clones materials on a model so hit-flash never leaks into shared (cached) GLTF materials. */
function ownMaterials(root: THREE.Object3D): OwnedMat[] {
  const out: OwnedMat[] = [];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const swap = (m: THREE.Material): THREE.Material => {
      const c = m.clone();
      if (c instanceof THREE.MeshStandardMaterial) {
        out.push({ mat: c, color: c.emissive.clone(), intensity: c.emissiveIntensity });
      }
      return c;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });
  return out;
}

interface FighterActorProps {
  side: Side;
  url: string;
  emoji: string;
  accent: string;
  name: string;
  target: { x: number; z: number };
  height: number;
  tile: number;
  fxRef: MutableRefObject<Fx>;
  posRef: MutableRefObject<Record<Side, THREE.Vector3>>;
  attackClip: BossClip;
  hp: number;
  maxHp: number;
  statuses: StatusEffect[];
  lang: Language;
  popups: PopupItem[];
  down: boolean;
  windup: boolean;
  defending: boolean;
}

function FighterActor(p: FighterActorProps) {
  const { side, fxRef, posRef, tile, height } = p;
  const root = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const cur = useRef(new THREE.Vector3(p.target.x, 0, p.target.z));
  const yaw = useRef(side === 'hero' ? Math.PI / 2 : -Math.PI / 2);
  const movingRef = useRef(false);
  const [moving, setMoving] = useState(false);
  const owned = useRef<OwnedMat[] | null>(null);
  const flashing = useRef(false);
  const opposite: Side = side === 'hero' ? 'boss' : 'hero';

  useEffect(() => {
    posRef.current[side].copy(cur.current);
  }, [posRef, side]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const g = root.current;
    const inn = inner.current;
    if (!g || !inn) return;
    const fx = fxRef.current;
    const t = nowSec();

    // Smooth tile-to-tile interpolation.
    const c = cur.current;
    c.x = THREE.MathUtils.damp(c.x, p.target.x, 5.5, dt);
    c.z = THREE.MathUtils.damp(c.z, p.target.z, 5.5, dt);
    const dist = Math.hypot(p.target.x - c.x, p.target.z - c.z);
    const isMoving = dist > tile * 0.05;
    if (isMoving !== movingRef.current) {
      movingRef.current = isMoving;
      setMoving(isMoving);
    }
    g.position.set(c.x, 0, c.z);
    posRef.current[side].copy(c);

    // Face the opponent.
    const o = posRef.current[opposite];
    const wantYaw = Math.atan2(o.x - c.x, o.z - c.z);
    yaw.current = dampAngle(yaw.current, wantYaw, 9, dt);
    g.rotation.y = yaw.current;

    // Lunge / recoil / stumble / knock-down.
    const lungeAge = t - (side === 'hero' ? fx.heroLungeAt : fx.bossLungeAt);
    const flashAge = t - (side === 'hero' ? fx.heroFlashAt : fx.bossFlashAt);
    const stumbleAge = t - (side === 'hero' ? fx.heroStumbleAt : fx.bossStumbleAt);
    let fwd = 0;
    let hop = 0;
    if (lungeAge >= 0 && lungeAge < 0.55) {
      const k = lungeAge / 0.55;
      fwd = Math.sin(Math.PI * Math.min(1, k * 1.15)) * tile * 0.75;
      hop = Math.sin(Math.PI * k) * tile * 0.12;
    }
    if (flashAge >= 0 && flashAge < 0.3) fwd -= Math.sin((Math.PI * flashAge) / 0.3) * tile * 0.22;
    inn.position.set(0, hop, fwd);

    let tiltZ = 0;
    let tiltX = 0;
    if (stumbleAge >= 0 && stumbleAge < 0.9) {
      const k = 1 - stumbleAge / 0.9;
      tiltZ = Math.sin(stumbleAge * 26) * 0.35 * k;
      tiltX = Math.sin(Math.PI * Math.min(1, stumbleAge / 0.5)) * 0.35;
    }
    if (p.down && side === 'hero') tiltX = THREE.MathUtils.damp(inn.rotation.x, -1.35, 4, dt);
    inn.rotation.set(tiltX, 0, tiltZ);
    const wantScale = p.down && side === 'boss' ? 0.001 : 1;
    const sc = THREE.MathUtils.damp(inn.scale.x, wantScale, 3.5, dt);
    inn.scale.setScalar(sc);

    // Red hit flash on a private copy of the materials.
    const active = flashAge >= 0 && flashAge < 0.35;
    if ((active || flashing.current) && modelRef.current) {
      if (!owned.current) {
        const list = ownMaterials(modelRef.current);
        if (list.length > 0) owned.current = list;
      }
      if (owned.current) {
        const k = active ? 1 - flashAge / 0.35 : 0;
        for (const m of owned.current) {
          if (k > 0) {
            m.mat.emissive.set('#ff1a1a');
            m.mat.emissiveIntensity = 0.4 + k * 1.8;
          } else {
            m.mat.emissive.copy(m.color);
            m.mat.emissiveIntensity = m.intensity;
          }
        }
      }
      flashing.current = active;
    }

    // Pulsing wind-up ring.
    if (ringRef.current) {
      const s = 1 + Math.sin(t * 9) * 0.12;
      ringRef.current.scale.set(s, s, s);
    }
  });

  const clip: ClipName = p.attackClip ?? (moving ? 'Walk' : 'Idle');
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const mine = p.popups.filter((x) => x.side === side);

  return (
    <group ref={root} position={[p.target.x, 0, p.target.z]}>
      <group ref={inner}>
        <group ref={modelRef}>
          <ModelBoundary key={p.url} fallback={<FallbackFigure height={height} color={p.accent} emoji={p.emoji} />}>
            <Suspense fallback={<FallbackFigure height={height} color={p.accent} emoji={p.emoji} />}>
              <AssetModelLoader
                url={p.url}
                targetHeightMeters={height}
                pivotMode="bottom-center"
                position={[0, 0, 0]}
                rotation={[0, 0, 0]}
                playAnimation={clip}
                castShadow
                receiveShadow
              />
            </Suspense>
          </ModelBoundary>
        </group>
      </group>

      {/* Soft contact shadow disc grounding the fighter */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GRID_Y + 0.012, 0]}>
        <circleGeometry args={[tile * 0.42, 24]} />
        <meshBasicMaterial color="#0b080d" transparent opacity={0.44} depthWrite={false} />
      </mesh>
      {/* Ground ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GRID_Y + 0.02, 0]}>
        <ringGeometry args={[tile * 0.36, tile * 0.44, 40]} />
        <meshBasicMaterial color={p.defending ? '#fde047' : p.accent} transparent opacity={0.9} depthWrite={false} />
      </mesh>
      {p.windup && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, GRID_Y + 0.04, 0]}>
          <ringGeometry args={[tile * 0.75, tile * 1.05, 40]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.85} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Floating HP bar */}
      <Html position={[0, height + 0.55, 0]} center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`t2a-hp3d t2a-hp3d-${side}`}>
          <div className="t2a-hp3d-name">{p.emoji} {p.name}</div>
          <div className="t2a-hp3d-track">
            <div className="t2a-hp3d-fill" style={{ width: `${hpPct}%` }} />
          </div>
          <div className="t2a-hp3d-num">
            {p.hp}/{p.maxHp}
            {p.statuses.map((s) => (
              <span key={s.kind} className={`t2a-chip t2a-chip-${s.kind.toLowerCase()}`}>
                {STATUS_ICON[s.kind]}
                {s.kind === 'SHIELD' ? s.value : s.turns}
              </span>
            ))}
          </div>
        </div>
      </Html>

      {/* Damage popups */}
      {mine.length > 0 && (
        <Html position={[0, height + 1.5, 0]} center zIndexRange={[40, 0]} style={{ pointerEvents: 'none' }}>
          <div className="t2a-popup-stack">
            {mine.map((pp, i) => (
              <div key={pp.id} className={`t2a-popup t2a-popup-${pp.tone}`} style={{ top: -i * 26 }}>
                {p.lang === 'az' ? pp.az : pp.en}
              </div>
            ))}
          </div>
        </Html>
      )}
    </group>
  );
}

interface TacticalGridProps {
  state: CombatState;
  tile: number;
  accent: string;
  interactive: boolean;
  onTile: (pos: GridPos) => void;
}

function TacticalGrid({ state, tile, accent, interactive, onTile }: TacticalGridProps) {
  const { gridW: w, gridH: h } = state;
  const [hover, setHover] = useState<string | null>(null);

  const geo = useMemo(() => new THREE.PlaneGeometry(tile * 0.94, tile * 0.94).rotateX(-Math.PI / 2), [tile]);
  const lines = useMemo(() => {
    const pts: number[] = [];
    const hw = (w * tile) / 2;
    const hh = (h * tile) / 2;
    for (let i = 0; i <= w; i++) pts.push(-hw + i * tile, 0, -hh, -hw + i * tile, 0, hh);
    for (let j = 0; j <= h; j++) pts.push(-hw, 0, -hh + j * tile, hw, 0, -hh + j * tile);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [w, h, tile]);
  const mats = useMemo(() => {
    const mk = (color: string, opacity: number) =>
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    return {
      base: mk(accent, 0.07),
      hover: mk('#ffffff', 0.2),
      reach: mk('#fde047', 0.34),
      reachHover: mk('#fff7b0', 0.62),
      boss: mk('#ef4444', 0.36),
      hero: mk('#60a5fa', 0.34),
    };
  }, [accent]);

  useEffect(() => {
    return () => {
      geo.dispose();
      lines.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [geo, lines, mats]);

  const reachable = useMemo(
    () => new Set(getReachableTiles(state).map((t) => `${t[0]},${t[1]}`)),
    [state],
  );

  const tiles: { key: string; pos: GridPos; x: number; z: number }[] = [];
  for (let gx = 0; gx < w; gx++) {
    for (let gz = 0; gz < h; gz++) {
      const wp = worldOf([gx, gz], w, h, tile);
      tiles.push({ key: `${gx},${gz}`, pos: [gx, gz], x: wp.x, z: wp.z });
    }
  }

  return (
    <group position={[0, GRID_Y, 0]}>
      <lineSegments geometry={lines} position={[0, 0.004, 0]}>
        <lineBasicMaterial color={accent} transparent opacity={0.5} depthWrite={false} />
      </lineSegments>
      {tiles.map((t) => {
        const isBoss = t.pos[0] === state.boss.pos[0] && t.pos[1] === state.boss.pos[1];
        const isHero = t.pos[0] === state.hero.pos[0] && t.pos[1] === state.hero.pos[1];
        const isReach = interactive && reachable.has(t.key);
        const isHover = hover === t.key;
        const clickable = interactive && (isReach || (isBoss && canBasicAttack(state).ok));
        let material = mats.base;
        if (isBoss) material = mats.boss;
        else if (isHero) material = mats.hero;
        else if (isReach) material = isHover ? mats.reachHover : mats.reach;
        else if (isHover) material = mats.hover;
        return (
          <mesh
            key={t.key}
            geometry={geo}
            material={material}
            position={[t.x, 0, t.z]}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              setHover(t.key);
              if (clickable) document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setHover((cur) => (cur === t.key ? null : cur));
              document.body.style.cursor = '';
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              if (e.delta > 6 || !clickable) return;
              onTile(t.pos);
            }}
          />
        );
      })}
    </group>
  );
}

function LootChest({ x, z, tile }: { x: number; z: number; tile: number }) {
  const outer = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const born = useRef(nowSec());
  useFrame((_, delta) => {
    const t = nowSec() - born.current;
    const k = Math.min(1, t / 0.9);
    const ease = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); // easeOutBack
    if (outer.current) {
      outer.current.scale.setScalar(Math.max(0.001, ease));
      outer.current.position.y = 0.15 + Math.sin(t * 2.2) * 0.08;
    }
    if (spin.current) spin.current.rotation.y += delta * 1.6;
  });
  const fallback = (
    <mesh castShadow position={[0, tile * 0.3, 0]}>
      <boxGeometry args={[tile * 0.9, tile * 0.55, tile * 0.6]} />
      <meshStandardMaterial color="#f5b73b" metalness={0.8} roughness={0.28} emissive="#a86a00" emissiveIntensity={0.5} />
    </mesh>
  );
  return (
    <group position={[x, GRID_Y, z]}>
      <group ref={outer}>
        <group ref={spin}>
          <ModelBoundary key={CHEST_URL} fallback={fallback}>
            <Suspense fallback={fallback}>
              <AssetModelLoader
                url={CHEST_URL}
                targetHeightMeters={tile * 0.95}
                pivotMode="bottom-center"
                position={[0, 0, 0]}
                rotation={[0, 0, 0]}
                playAnimation={false}
                castShadow
              />
            </Suspense>
          </ModelBoundary>
        </group>
      </group>
      <Sparkles count={70} scale={[tile * 3, tile * 2.4, tile * 3]} position={[0, tile * 0.9, 0]} size={7} speed={0.7} color="#ffd54a" />
    </group>
  );
}

interface BattleSceneProps {
  state: CombatState;
  arena: (typeof TABLE_II_ARENAS)[number];
  heroDef: (typeof TABLE_II_HEROES)[number];
  bossDef: (typeof TABLE_II_OPPONENTS)[number];
  tile: number;
  showGrid: boolean;
  interactive: boolean;
  lang: Language;
  soft: boolean;
  fxRef: MutableRefObject<Fx>;
  posRef: MutableRefObject<Record<Side, THREE.Vector3>>;
  bossClip: BossClip;
  shownHp: { hero: number; boss: number };
  popups: PopupItem[];
  lootVisible: boolean;
  onTile: (pos: GridPos) => void;
}

function BattleScene(p: BattleSceneProps) {
  const { state, arena, tile } = p;
  const look = ARENA_LOOKS[arena.id] ?? ARENA_LOOKS['tavern-brawl'];
  const heroW = worldOf(state.hero.pos, state.gridW, state.gridH, tile);
  const bossW = worldOf(state.boss.pos, state.gridW, state.gridH, tile);
  const span = arena.arenaSpanMeters;
  const heroName = p.lang === 'az' ? p.heroDef.nameAz : p.heroDef.nameEn;
  const bossName = p.lang === 'az' ? p.bossDef.nameAz : p.bossDef.nameEn;
  const arenaFallback = <FallbackArena span={span} color={look.floor} accent={arena.accent} />;

  return (
    <>
      <color attach="background" args={[look.bg]} />
      <fog attach="fog" args={[look.fog, look.fogNear, look.fogFar]} />
      <ambientLight color={look.ambient.color} intensity={look.ambient.intensity} />
      <directionalLight
        color={look.sun.color}
        intensity={look.sun.intensity}
        position={look.sun.pos}
        castShadow={!p.soft}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-span * 0.45}
        shadow-camera-right={span * 0.45}
        shadow-camera-top={span * 0.45}
        shadow-camera-bottom={-span * 0.45}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0005}
      />
      <directionalLight
        color="#93c5fd"
        intensity={0.55}
        position={[-look.sun.pos[0], look.sun.pos[1] * 0.65, -look.sun.pos[2]]}
      />
      {look.points.map((pl, i) => (
        <pointLight key={i} color={pl.color} intensity={pl.intensity} position={pl.pos} distance={pl.distance} decay={2} />
      ))}

      <ShakeGroup fxRef={p.fxRef}>
        <ModelBoundary key={arena.glbUrl} fallback={arenaFallback}>
          <Suspense fallback={arenaFallback}>
            <AssetModelLoader
              url={arena.glbUrl}
              targetWidthMeters={arena.arenaSpanMeters}
              pivotMode="bottom-center"
              position={[0, 0, 0]}
              rotation={[0, 0, 0]}
              playAnimation={false}
              castShadow
              receiveShadow
            />
          </Suspense>
        </ModelBoundary>

        {p.showGrid && (
          <TacticalGrid state={state} tile={tile} accent={arena.accent} interactive={p.interactive} onTile={p.onTile} />
        )}

        <FighterActor
          side="hero"
          url={p.heroDef.glbUrl}
          emoji={p.heroDef.emoji}
          accent={p.heroDef.accent}
          name={heroName}
          target={heroW}
          height={tile * (HERO_HEIGHT_MUL[p.heroDef.id] ?? 1.5)}
          tile={tile}
          fxRef={p.fxRef}
          posRef={p.posRef}
          attackClip={null}
          hp={p.shownHp.hero}
          maxHp={state.hero.maxHp}
          statuses={state.hero.statuses}
          lang={p.lang}
          popups={p.popups}
          down={state.phase === 'defeat'}
          windup={false}
          defending={state.hero.defending}
        />
        <FighterActor
          side="boss"
          url={p.bossDef.glbUrl}
          emoji={p.bossDef.emoji}
          accent={p.bossDef.accent}
          name={bossName}
          target={bossW}
          height={tile * (BOSS_HEIGHT_MUL[p.bossDef.id] ?? 1.6)}
          tile={tile}
          fxRef={p.fxRef}
          posRef={p.posRef}
          attackClip={p.bossClip}
          hp={p.shownHp.boss}
          maxHp={state.boss.maxHp}
          statuses={state.boss.statuses}
          lang={p.lang}
          popups={p.popups}
          down={state.phase === 'victory'}
          windup={state.telegraph !== null}
          defending={false}
        />

        {p.lootVisible && <LootChest x={bossW.x} z={bossW.z} tile={tile} />}
      </ShakeGroup>

      <OrbitControls
        makeDefault
        enablePan={false}
        target={[0, 0.6, 0]}
        minDistance={span * 0.35}
        maxDistance={span * 1.15}
        minPolarAngle={0.25}
        maxPolarAngle={1.38}
        enableDamping={!p.soft}
        dampingFactor={0.08}
      />
    </>
  );
}

/* ═══════════════════════════ Battle (stateful) ═══════════════════════════ */

interface ArenaBattleProps {
  heroDef: (typeof TABLE_II_HEROES)[number];
  bossDef: (typeof TABLE_II_OPPONENTS)[number];
  arena: (typeof TABLE_II_ARENAS)[number];
  settings: Table2Settings;
  onRematch: () => void;
}

function ArenaBattle({ heroDef, bossDef, arena, settings, onRematch }: ArenaBattleProps) {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const updateTable2 = useTableSettingsStore((s) => s.updateTable2);
  const lang: Language = language;
  const tr: Tr = useCallback((az: string, en: string) => (lang === 'az' ? az : en), [lang]);

  const savedCustomSkills = useCustomArenaSkillsStore((s) => s.skills);
  const saveCustomSkillToStore = useCustomArenaSkillsStore((s) => s.upsertSkill);
  const deleteCustomSkillFromStore = useCustomArenaSkillsStore((s) => s.deleteSkill);

  const [combat, setCombat] = useState<CombatState>(() =>
    createCombat({
      hero: heroDef,
      opponent: bossDef,
      arenaId: arena.id,
      gridLabel: arena.gridLabel,
      difficulty: settings.difficulty,
      combatRule: settings.combatRule,
      customSkills: useCustomArenaSkillsStore.getState().skills,
    }),
  );
  const combatRef = useRef(combat);
  combatRef.current = combat;

  const fxRef = useRef<Fx>(freshFx());
  const posRef = useRef<Record<Side, THREE.Vector3>>({ hero: new THREE.Vector3(), boss: new THREE.Vector3() });
  const timers = useRef<number[]>([]);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [popups, setPopups] = useState<PopupItem[]>([]);
  const [banner, setBanner] = useState<BannerItem | null>(null);
  const [dice, setDice] = useState<DiceView | null>(null);
  const [bossClip, setBossClip] = useState<BossClip>(null);
  const [shownHp, setShownHp] = useState({ hero: combat.hero.hp, boss: combat.boss.hp });
  const [logOpen, setLogOpen] = useState(false);
  const [skillBuilderOpen, setSkillBuilderOpen] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [pending, setPending] = useState({ heroId: heroDef.id, opponentId: bossDef.id, arenaId: arena.id });
  const logRef = useRef<HTMLDivElement>(null);
  const soft = useMemo(() => detectSoftwareWebGL(), []);

  const dm = isDmMode(combat);
  const tile = (arena.arenaSpanMeters * GRID_SPAN_RATIO) / Math.max(combat.gridW, combat.gridH);

  const later = useCallback((ms: number, fn: () => void) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }, []);

  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((id) => window.clearTimeout(id));
      document.body.style.cursor = '';
    };
  }, []);

  const playEvent = useCallback(
    (ev: CombatEvent) => {
      const fx = fxRef.current;
      const t = nowSec();
      switch (ev.type) {
        case 'attack': {
          if (ev.target) {
            if (ev.actor === 'hero') fx.heroLungeAt = t;
            else fx.bossLungeAt = t;
          }
          if (ev.actor === 'boss') {
            if (ev.clip) {
              setBossClip(ev.clip);
              later(1100, () => setBossClip(null));
            }
          }
          const lr = combatRef.current.lastRoll;
          if (ev.target && lr && lr.side === ev.actor) {
            playSfx('dice');
            setDice({ side: lr.side, roll: lr.roll, outcome: lr.outcome });
          }
          if (ev.outcome === 'fumble') {
            playSfx('fumble');
            if (ev.actor === 'hero') fx.heroStumbleAt = t + 0.15;
            else fx.bossStumbleAt = t + 0.15;
            const entry = [...combatRef.current.log].reverse().find((l) => l.isFail && l.d20Roll === 1);
            setBanner({
              id: ev.id,
              kind: 'fumble',
              az: entry?.textAz ?? 'KRİTİK SƏHV! Komik büdrəmə!',
              en: entry?.textEn ?? 'FUMBLE! A comic stumble!',
            });
            later(2200, () => setBanner((b) => (b && b.id === ev.id ? null : b)));
          } else if (ev.outcome === 'crit' && ev.target) {
            playSfx('crit');
            setBanner({ id: ev.id, kind: 'crit', az: '⭐ KRİTİK ZƏRBƏ! ⭐', en: '⭐ CRITICAL HIT! ⭐' });
            later(1700, () => setBanner((b) => (b && b.id === ev.id ? null : b)));
          } else if (ev.outcome === 'hit') {
            playSfx('hit');
          }
          break;
        }
        case 'popup': {
          if (ev.target && ev.popupEn && ev.popupAz) {
            if (ev.tone === 'heal') playSfx('potion');
            const item: PopupItem = { id: ev.id, side: ev.target, az: ev.popupAz, en: ev.popupEn, tone: ev.tone ?? 'damage' };
            setPopups((list) => [...list.slice(-5), item]);
            later(1500, () => setPopups((list) => list.filter((x) => x.id !== ev.id)));
            if (ev.hpAfter !== undefined) {
              const hp = ev.hpAfter;
              const side = ev.target;
              setShownHp((s) => ({ ...s, [side]: hp }));
            }
            if ((ev.tone === 'damage' || ev.tone === 'crit') && (ev.amount ?? 0) > 0) {
              if (ev.target === 'hero') fx.heroFlashAt = t;
              else fx.bossFlashAt = t;
              fx.shakeAt = t;
              fx.shakePower = ev.tone === 'crit' ? 0.2 : 0.09;
            }
          }
          break;
        }
        case 'victory': {
          playSfx('victory');
          break;
        }
        case 'telegraph': {
          setBanner({ id: ev.id, kind: 'warn', az: '⚠️ AĞIR HÜCUM HAZIRLANIR!', en: '⚠️ HEAVY ATTACK INCOMING!' });
          later(1800, () => setBanner((b) => (b && b.id === ev.id ? null : b)));
          break;
        }
        case 'rewind': {
          setPopups([]);
          setBanner(null);
          setDice(null);
          setBossClip(null);
          fx.heroFlashAt = -999;
          fx.bossFlashAt = -999;
          break;
        }
        default:
          break;
      }
    },
    [later],
  );

  // Play back engine events on a timeline (animations, popups, HP sync).
  useEffect(() => {
    if (combat.events.length === 0) return;
    let offset = 0;
    busyRef.current = true;
    setBusy(true);
    for (const ev of combat.events) {
      later(offset, () => playEvent(ev));
      offset += eventDuration(ev);
    }
    later(offset + 120, () => {
      busyRef.current = false;
      setBusy(false);
    });
  }, [combat.events, later, playEvent]);

  // Keep floating/HUD bars in sync whenever the timeline is idle.
  useEffect(() => {
    if (busyRef.current) return;
    setShownHp({ hero: combat.hero.hp, boss: combat.boss.hp });
  }, [combat, busy]);

  // Boss AI turn after player animations settle.
  useEffect(() => {
    if (combat.phase !== 'boss' || busy || busyRef.current) return;
    const id = window.setTimeout(() => setCombat((c) => executeBossTurn(c, Math.random)), 650);
    return () => window.clearTimeout(id);
  }, [combat.phase, busy]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [combat.log.length, logOpen]);

  const locked = busy || combat.phase !== 'hero';

  const act = useCallback((fn: (c: CombatState) => CombatState) => {
    if (busyRef.current) return;
    const c = combatRef.current;
    const n = fn(c);
    if (n !== c) {
      combatRef.current = n;
      setCombat(n);
    }
  }, []);

  const onTile = useCallback(
    (pos: GridPos) => {
      const c = combatRef.current;
      if (pos[0] === c.boss.pos[0] && pos[1] === c.boss.pos[1]) act((s) => basicAttack(s, Math.random));
      else act((s) => moveHero(s, pos));
    },
    [act],
  );

  const skills = getAllHeroSkills(combat);
  const bossProfile = getBossProfile(combat.boss.id);
  const elixir = combat.inventory.find((i) => i.id === ELIXIR_ID);
  const basicCheck = canBasicAttack(combat);
  const elixirCheck = canDrinkElixir(combat);
  const rewindOk = !busy && canRewind(combat);
  const ended = combat.phase === 'victory' || combat.phase === 'defeat';
  const lootVisible = combat.lootSpawned && !busy;

  // PC keyboard controls: WASD/Arrows move 1 tile, Space basic attack, 1-9 skills, F defend, E elixir, H hide HUD
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Escape') {
        if (skillBuilderOpen) setSkillBuilderOpen(false);
        else if (hudHidden) setHudHidden(false);
        return;
      }
      if (skillBuilderOpen) return;
      if (e.code === 'KeyH') {
        setHudHidden((v) => !v);
        return;
      }
      const c = combatRef.current;
      if (busyRef.current || c.phase !== 'hero') return;

      const moveDeltas: Record<string, [number, number]> = {
        KeyW: [0, -1],
        ArrowUp: [0, -1],
        KeyS: [0, 1],
        ArrowDown: [0, 1],
        KeyA: [-1, 0],
        ArrowLeft: [-1, 0],
        KeyD: [1, 0],
        ArrowRight: [1, 0],
      };
      const delta = moveDeltas[e.code];
      if (delta) {
        e.preventDefault();
        const nextPos: GridPos = [c.hero.pos[0] + delta[0], c.hero.pos[1] + delta[1]];
        act((s) => moveHero(s, nextPos));
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        act((s) => basicAttack(s, Math.random));
        return;
      }
      if (e.code === 'KeyF') {
        act(heroDefend);
        return;
      }
      if (e.code === 'KeyE') {
        act(drinkCrimsonElixir);
        return;
      }
      const digitMatch = /^Digit([1-9])$/.exec(e.code);
      if (digitMatch) {
        const idx = Number(digitMatch[1]) - 1;
        const heroSkills = getAllHeroSkills(c);
        const chosen = heroSkills[idx];
        if (chosen && chosen.kind !== 'PASSIVE_TRAIT') {
          act((s) => castSkill(s, chosen.id, Math.random));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [act, skillBuilderOpen, hudHidden]);

  const handleSaveCustomSkill = useCallback((card: SkillCard) => {
    saveCustomSkillToStore(card);
    setCombat((prev) => upsertCustomSkill(prev, card));
  }, [saveCustomSkillToStore]);

  const handleDeleteCustomSkill = useCallback((id: string) => {
    deleteCustomSkillFromStore(id);
    setCombat((prev) => removeCustomSkill(prev, id));
  }, [deleteCustomSkillFromStore]);

  const reasonTitle = (c: ActionCheck): string | undefined => {
    if (c.ok || !c.reason) return undefined;
    const r = REASON_TEXT[c.reason];
    return tr(r.az, r.en);
  };

  const phaseLabel =
    combat.phase === 'hero'
      ? tr('Sənin hərəkətin', 'Your move')
      : combat.phase === 'boss'
        ? tr('Boss hərəkət edir…', 'Boss acts…')
        : combat.phase === 'victory'
          ? tr('Qələbə!', 'Victory!')
          : tr('Məğlubiyyət', 'Defeat');

  const heroName = lang === 'az' ? heroDef.nameAz : heroDef.nameEn;
  const bossName = lang === 'az' ? bossDef.nameAz : bossDef.nameEn;
  const heroPct = Math.max(0, (shownHp.hero / combat.hero.maxHp) * 100);
  const bossPct = Math.max(0, (shownHp.boss / combat.boss.maxHp) * 100);
  const lastLog = combat.log[combat.log.length - 1];
  const logText = (e: { textAz: string; textEn: string }) => (lang === 'az' ? e.textAz : e.textEn);

  const kindLabel = (k: SkillCard['kind']): string =>
    k === 'ACTIVE_ABILITY' ? tr('AKTİV', 'ACTIVE') : k === 'PASSIVE_TRAIT' ? tr('PASSİV', 'PASSIVE') : tr('REAKSİYA', 'REACTION');

  const cardCheck = (c: SkillCard): ActionCheck => canUseSkill(combat, c.id);

  const { muted, toggleMute } = useSoundSettings();

  const startRematch = () => {
    playSfx('click');
    updateTable2({
      heroId: pending.heroId as ArenaHeroId,
      opponentId: pending.opponentId as ArenaOpponentId,
      arenaId: pending.arenaId as CompactArenaId,
    });
    onRematch();
  };

  return (
    <div className="t2a-root">
      {/* ───────── 3D battlefield ───────── */}
      <div className="t2a-canvas">
        <Canvas
          frameloop={soft ? 'demand' : 'always'}
          shadows={!soft}
          dpr={soft ? 0.7 : [1, 1.75]}
          gl={{
            antialias: !soft,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          camera={{
            position: [0, arena.arenaSpanMeters * 0.62, arena.arenaSpanMeters * 0.72],
            fov: 40,
            near: 0.1,
            far: 220,
          }}
        >
          <SoftwareGlFramePacer enabled={soft} idleGapMs={240} />
          <BattleScene
            state={combat}
            arena={arena}
            heroDef={heroDef}
            bossDef={bossDef}
            tile={tile}
            showGrid={settings.showTacticalGrid}
            interactive={!locked}
            lang={lang}
            soft={soft}
            fxRef={fxRef}
            posRef={posRef}
            bossClip={bossClip}
            shownHp={shownHp}
            popups={popups}
            lootVisible={lootVisible}
            onTile={onTile}
          />
        </Canvas>
      </div>

      {/* ───────── Top bar ───────── */}
      {!hudHidden && (
      <header className="t2a-top">
        <button
          className="t2a-btn t2a-btn-ghost"
          data-testid="arena-back-lobby-btn"
          onClick={() => setActiveView('landing')}
        >
          <ArrowLeft size={16} />
          <span>{tr('Lobbiyə Qayıt', 'Back to Lobby')}</span>
        </button>

        <div className="t2a-matchup">
          <div className="t2a-side">
            <div className="t2a-side-name" style={{ color: heroDef.accent }}>{heroDef.emoji} {heroName}</div>
            <div className="t2a-bar"><div className="t2a-bar-fill t2a-bar-hero" style={{ width: `${heroPct}%` }} /></div>
            <div className="t2a-side-num"><Heart size={11} /> {shownHp.hero}/{combat.hero.maxHp}</div>
          </div>
          <div className="t2a-vs">VS</div>
          <div className="t2a-side t2a-side-right">
            <div className="t2a-side-name" style={{ color: bossDef.accent }}>{bossName} {bossDef.emoji}</div>
            <div className="t2a-bar"><div className="t2a-bar-fill t2a-bar-boss" style={{ width: `${bossPct}%` }} /></div>
            <div className="t2a-side-num"><Heart size={11} /> {shownHp.boss}/{combat.boss.maxHp}</div>
          </div>
        </div>

        <div className={`t2a-turn t2a-turn-${combat.phase}`}>
          <b>{tr('Növbə', 'Turn')} {combat.turn}</b>
          <span>{phaseLabel}</span>
        </div>

        <div className="t2a-top-tools">
          <select
            className="t2a-select"
            aria-label={tr('Arena', 'Arena')}
            title={tr('Arenanı dəyiş (döyüş yenidən başlayır)', 'Switch arena (restarts the duel)')}
            value={arena.id}
            onChange={(e) => updateTable2({ arenaId: e.target.value as CompactArenaId })}
          >
            {TABLE_II_ARENAS.map((a) => (
              <option key={a.id} value={a.id}>
                {lang === 'az' ? a.nameAz : a.nameEn} · {a.gridLabel}
              </option>
            ))}
          </select>
          <button
            className={`t2a-icon-btn ${settings.showTacticalGrid ? 't2a-on' : ''}`}
            onClick={() => updateTable2({ showTacticalGrid: !settings.showTacticalGrid })}
            title={tr('Taktiki şəbəkə', 'Tactical grid')}
            aria-pressed={settings.showTacticalGrid}
          >
            <Grid3x3 size={16} />
          </button>
          <button
            className={`t2a-icon-btn ${!muted ? 't2a-on' : ''}`}
            onClick={toggleMute}
            title={muted ? tr('Səsi aç', 'Unmute audio') : tr('Səsi bağla', 'Mute audio')}
            aria-pressed={!muted}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            type="button"
            className="t2a-btn t2a-btn-sm t2a-btn-gold"
            data-testid="dm-skill-builder-btn"
            onClick={() => setSkillBuilderOpen(true)}
            title={tr('DM Xüsusi Bacarıq Yarat', 'Create DM Custom Skill')}
          >
            <Wand2 size={14} />
            <span>{tr('Bacarıq Yarat', 'Skill Builder')}</span>
          </button>
          <div className="t2a-lang" role="group" aria-label="Language">
            <button className={lang === 'en' ? 't2a-on' : ''} onClick={() => setLanguage('en')}>EN</button>
            <button className={lang === 'az' ? 't2a-on' : ''} onClick={() => setLanguage('az')}>AZ</button>
          </div>
        </div>
      </header>
      )}

      {/* ───────── Centre banners & dice ───────── */}
      {banner && (
        <div key={banner.id} className={`t2a-banner t2a-banner-${banner.kind}`}>
          {lang === 'az' ? banner.az : banner.en}
        </div>
      )}
      {combat.telegraph && combat.phase === 'hero' && (
        <div className="t2a-warning">
          ⚠️ {lang === 'az' ? `${bossName} «${combat.telegraph.nameAz}» hazırlayır — SƏRSƏM et və ya müdafiə ol!` : `${bossName} is charging «${combat.telegraph.nameEn}» — STUN it or defend!`}
        </div>
      )}
      {dice && (
        <div key={`${dice.side}-${dice.roll}-${combat.nextId}`} className={`t2a-dice t2a-dice-${dice.outcome}`} title="d20">
          <span className="t2a-dice-face">{dice.roll}</span>
          <span className="t2a-dice-tag">
            {dice.side === 'hero' ? tr('SƏN', 'YOU') : 'BOSS'} · d20
          </span>
        </div>
      )}

      {/* ───────── End-of-battle panel (rematch + switchers) ───────── */}
      {ended && !busy && (
        <div className={`t2a-end ${combat.phase === 'victory' ? 't2a-end-win' : 't2a-end-lose'}`}>
          <div className="t2a-end-title">
            {combat.phase === 'victory' ? <Trophy size={22} /> : <Skull size={22} />}
            {combat.phase === 'victory' ? tr('QƏLƏBƏ! Qızıl sandıq səninkidir', 'VICTORY! The golden chest is yours') : tr('Məğlubiyyət… Yenidən cəhd et', 'Defeat… Try again')}
          </div>
          <div className="t2a-end-grid">
            <label>
              <span>{tr('Qəhrəman', 'Hero')}</span>
              <select className="t2a-select" value={pending.heroId} onChange={(e) => setPending((s) => ({ ...s, heroId: e.target.value as ArenaHeroId }))}>
                {TABLE_II_HEROES.map((h) => <option key={h.id} value={h.id}>{h.emoji} {lang === 'az' ? h.nameAz : h.nameEn}</option>)}
              </select>
            </label>
            <label>
              <span>{tr('Rəqib', 'Opponent')}</span>
              <select className="t2a-select" value={pending.opponentId} onChange={(e) => setPending((s) => ({ ...s, opponentId: e.target.value as ArenaOpponentId }))}>
                {TABLE_II_OPPONENTS.map((o) => <option key={o.id} value={o.id}>{o.emoji} {lang === 'az' ? o.nameAz : o.nameEn}</option>)}
              </select>
            </label>
            <label>
              <span>{tr('Arena', 'Arena')}</span>
              <select className="t2a-select" value={pending.arenaId} onChange={(e) => setPending((s) => ({ ...s, arenaId: e.target.value as CompactArenaId }))}>
                {TABLE_II_ARENAS.map((a) => <option key={a.id} value={a.id}>{lang === 'az' ? a.nameAz : a.nameEn}</option>)}
              </select>
            </label>
          </div>
          <div className="t2a-end-actions">
            <button className="t2a-btn t2a-btn-gold" onClick={startRematch}>
              <RotateCcw size={16} /> {tr('Revanş', 'Rematch')}
            </button>
            {dm && (
              <button className="t2a-btn" disabled={!rewindOk} onClick={() => act(rewindTurn)}>
                <Undo2 size={16} /> {tr('Geri sar', 'Rewind')}
              </button>
            )}
            <button className="t2a-btn t2a-btn-ghost" onClick={() => setActiveView('landing')}>
              <ArrowLeft size={16} /> {tr('Lobbi', 'Lobby')}
            </button>
          </div>
        </div>
      )}

      {/* ───────── Bottom: log + dock ───────── */}
      {!hudHidden && (
      <div className="t2a-bottom">
        <div className={`t2a-log ${logOpen ? 't2a-log-open' : ''}`} data-testid="arena-combat-log">
          <button className="t2a-log-head" onClick={() => setLogOpen((o) => !o)} aria-expanded={logOpen}>
            <ScrollText size={14} />
            <span className="t2a-log-title">{tr('Döyüş jurnalı', 'Combat log')}</span>
            {!logOpen && lastLog && <span className="t2a-log-last">{logText(lastLog)}</span>}
            {logOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
          {logOpen && (
            <div className="t2a-log-body" ref={logRef}>
              {combat.log.slice(-24).map((e) => (
                <div
                  key={e.id}
                  className={`t2a-log-line t2a-log-${e.actor} ${e.isCrit ? 't2a-log-crit' : ''} ${e.isFail ? 't2a-log-fail' : ''}`}
                >
                  <i>{e.turn}</i>
                  <span>{logText(e)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="t2a-dock">
          <div className="t2a-hint">
            <Footprints size={14} />
            <span>
              {combat.phase === 'hero'
                ? settings.showTacticalGrid
                  ? tr(
                      `Qalan addım: ${combat.heroMovesLeft} — WASD və ya parlayan xanaya klik et. Space: Hücum · 1-9: Bacarıq · F: Müdafiə.`,
                      `Moves left: ${combat.heroMovesLeft} — WASD or click a glowing tile. Space: Attack · 1-9: Skills · F: Defend.`,
                    )
                  : tr('Şəbəkə gizlidir — hərəkət üçün yuxarıdakı ⌗ düyməsini yandır.', 'Grid hidden — toggle the ⌗ button above to move.')
                : tr('Gözləyin…', 'Please wait…')}
            </span>
            <em>
              {tr('Boss: ', 'Boss: ')}
              {lang === 'az' ? bossProfile.attackNameAz : bossProfile.attackNameEn} · {tr('ağır', 'heavy')}: {lang === 'az' ? bossProfile.heavyNameAz : bossProfile.heavyNameEn}
            </em>
          </div>

          <div className="t2a-dock-row">
            <button
              className="t2a-action t2a-action-basic"
              disabled={locked || !basicCheck.ok}
              title={reasonTitle(basicCheck)}
              onClick={() => act((s) => basicAttack(s, Math.random))}
            >
              <Swords size={18} />
              <b>{tr('Əsas hücum', 'Basic Attack')}</b>
              <small>ATK {combat.hero.atk} · {tr('mənzil', 'range')} {getBasicAttackRange(combat)}</small>
            </button>

            <div className="t2a-cards" aria-label={tr('Bacarıq kartları', 'Skill cards')}>
              {skills.map((c) => {
                const chk = cardCheck(c);
                const cd = combat.cooldowns[c.id] ?? 0;
                const passive = c.kind === 'PASSIVE_TRAIT';
                const disabled = locked || !chk.ok;
                return (
                  <button
                    key={c.id}
                    data-testid={`arena-skill-card-${c.id}`}
                    className={`t2a-card t2a-card-${c.kind.toLowerCase().replace('_', '-')} ${passive ? 't2a-card-passive' : ''}`}
                    disabled={passive ? false : disabled}
                    aria-disabled={passive}
                    title={passive ? lang === 'az' ? c.descAz : c.descEn : reasonTitle(chk) ?? (lang === 'az' ? c.descAz : c.descEn)}
                    onClick={() => {
                      if (!passive) act((s) => castSkill(s, c.id, Math.random));
                    }}
                    style={{ cursor: passive ? 'default' : undefined }}
                  >
                    <span className="t2a-card-top">
                      <span className="t2a-card-emoji">{c.emoji}</span>
                      <span className="t2a-card-kind">{c.custom ? 'DM' : kindLabel(c.kind)}</span>
                    </span>
                    <b>{lang === 'az' ? c.nameAz : c.nameEn}</b>
                    <small>{lang === 'az' ? c.descAz : c.descEn}</small>
                    <span className={`t2a-pill ${cd > 0 ? 't2a-pill-cd' : passive ? 't2a-pill-passive' : 't2a-pill-ready'}`}>
                      {passive ? tr('HƏMİŞƏ AKTİV', 'ALWAYS ON') : cd > 0 ? `⏳ CD ${cd}` : `✓ ${tr('HAZIR', 'READY')} · CD ${c.cooldown}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="t2a-inv" aria-label={tr('Çanta', 'Inventory')}>
              <span className="t2a-inv-label">{tr('ÇANTA', 'INVENTORY')}</span>
              <button
                className="t2a-item"
                disabled={locked || !elixirCheck.ok}
                title={reasonTitle(elixirCheck) ?? tr('Qırmızı İksiri iç (+12 HP)', 'Drink Crimson Elixir (+12 HP)')}
                onClick={() => act(drinkCrimsonElixir)}
              >
                <FlaskConical size={18} />
                <span>
                  <b>{lang === 'az' ? elixir?.nameAz : elixir?.nameEn}</b>
                  <small>+{elixir?.healAmount ?? 12} HP</small>
                </span>
                <span className="t2a-qty">×{elixir?.quantity ?? 0}</span>
              </button>
            </div>

            <button
              className="t2a-action t2a-action-defend"
              disabled={locked}
              onClick={() => act(heroDefend)}
              title={tr(`Müdafiə: ZR +${DEFEND_AC_BONUS}, növbə bitir`, `Defend: AC +${DEFEND_AC_BONUS}, ends your turn`)}
            >
              <Shield size={18} />
              <b>{tr('Müdafiə', 'Defend')}</b>
              <small>AC +{DEFEND_AC_BONUS}</small>
            </button>
          </div>

          {dm && (
            <div className="t2a-dm-row">
              <span className="t2a-dm-tag"><Crown size={13} /> {tr('DM Dava', 'DM Skirmish')}</span>
              <button className="t2a-btn t2a-btn-sm" disabled={busy || combat.phase === 'boss' || combat.phase === 'victory'} onClick={() => act((s) => dmHealHero(s))}>
                <Plus size={13} /> 10 HP
              </button>
              <button className="t2a-btn t2a-btn-sm" disabled={busy || combat.phase !== 'hero'} onClick={() => act((s) => dmDamageBoss(s))}>
                <Minus size={13} /> 10 {tr('Boss HP', 'Boss HP')}
              </button>
              <button className="t2a-btn t2a-btn-sm" disabled={busy || combat.phase !== 'hero'} onClick={() => act((s) => dmForceBossAttack(s, Math.random))}>
                <Zap size={13} /> {tr('Boss hücum etsin', 'Force Boss Attack')}
              </button>
              <button className="t2a-btn t2a-btn-sm t2a-btn-gold" disabled={busy || combat.phase === 'boss' || combat.phase === 'victory'} onClick={() => act(dmInstantVictory)}>
                <Gift size={13} /> {tr('Ani qələbə sandığı', 'Instant Victory Chest')}
              </button>
              <button className="t2a-btn t2a-btn-sm" disabled={!rewindOk} onClick={() => act(rewindTurn)} title={tr('Növbəni geri sar', 'Rewind turn')}>
                <Undo2 size={13} /> ⏪ {tr('Geri sar', 'Rewind')} <small>({Math.max(0, combat.checkpoints.length - (combat.turnDirty ? 0 : 1))})</small>
              </button>
            </div>
          )}
        </div>
      </div>
      )}

      {hudHidden && (
        <button
          type="button"
          onClick={() => setHudHidden(false)}
          style={{
            position: 'fixed',
            top: 14,
            right: 14,
            zIndex: 55,
            padding: '8px 13px',
            borderRadius: 10,
            border: '1px solid rgba(224, 180, 87, 0.5)',
            background: 'rgba(18, 13, 22, 0.92)',
            color: '#f5d68a',
            fontWeight: 600,
            fontSize: 12.5,
            cursor: 'pointer',
          }}
        >
          {tr('HUD Göstər (H)', 'Show HUD (H)')}
        </button>
      )}

      {skillBuilderOpen && (
        <DmSkillBuilderModal
          lang={lang}
          heroId={combat.hero.id}
          heroAtk={combat.hero.atk}
          existingSkills={savedCustomSkills}
          onSave={handleSaveCustomSkill}
          onDelete={handleDeleteCustomSkill}
          onClose={() => setSkillBuilderOpen(false)}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════ Public entry ═══════════════════════════ */

export function TableTwoArenaView() {
  const table2 = useTableSettingsStore((s) => s.table2);
  const [rematchNo, setRematchNo] = useState(0);

  const heroDef = TABLE_II_HEROES.find((h) => h.id === table2.heroId) ?? TABLE_II_HEROES[0];
  const bossDef = TABLE_II_OPPONENTS.find((o) => o.id === table2.opponentId) ?? TABLE_II_OPPONENTS[0];
  const arena = TABLE_II_ARENAS.find((a) => a.id === table2.arenaId) ?? TABLE_II_ARENAS[0];

  const key = `${heroDef.id}|${bossDef.id}|${arena.id}|${table2.difficulty}|${table2.combatRule}|${rematchNo}`;

  return (
    <ArenaBattle
      key={key}
      heroDef={heroDef}
      bossDef={bossDef}
      arena={arena}
      settings={table2}
      onRematch={() => setRematchNo((n) => n + 1)}
    />
  );
}

export default TableTwoArenaView;
