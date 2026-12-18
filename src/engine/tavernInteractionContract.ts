/**
 * tavernInteractionContract.ts
 * ---------------------------------------------------------------------------
 * Single source of truth for the Timber Lobby world coordinates and the typed
 * adapter interface (`TavernPhysicsInteractionEngine`) that the R3F scene binds to.
 *
 * Coordinate / angle conventions (identical to a three.js camera):
 *   +X east, +Y up, +Z south.  yaw = 0 looks toward -Z (north).
 *   forward(yaw) = (-sin yaw, -cos yaw)   right(yaw) = (cos yaw, -sin yaw)
 *   A prop with rotation.y = psi has its local +Z ("front") toward (sin psi, cos psi).
 */

import type { Vector3 } from 'three';

export type Vec2Tuple = readonly [number, number];
export type Vec3Tuple = readonly [number, number, number];

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

/* ------------------------------------------------------------------ ids ---- */

export const TAVERN_DOOR_IDS = [
  'Door_Entry_L',
  'Door_Entry_R',
  'Door_Room_01',
  'Door_Room_02',
  'Door_Room_03',
  'Door_Room_04',
  'Door_Room_05',
] as const;
export type TavernDoorId = (typeof TAVERN_DOOR_IDS)[number];

export type PropKind = 'chair' | 'mug' | 'barrel' | 'candlestick' | 'dice_cup';
export type PlayerPosture = 'stand' | 'sit' | 'sleep';
export type PostureTransition = 'none' | 'entering' | 'settled' | 'exiting';
export type CameraMode = 'first' | 'third';
export type TimeOfDay = 'day' | 'night';

export type HumanoidAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sit'
  | 'sleep'
  | 'interact'
  | 'hold_prop'
  | 'drink'
  | 'throw';

export type BarkeepStateId =
  | 'idle'
  | 'taking_order'
  | 'walking_to_tap'
  | 'pouring_ale'
  | 'sliding_mug'
  | 'served';

/* ------------------------------------------------------------- registry ---- */

export interface DoorDef {
  readonly id: TavernDoorId;
  readonly floor: 1 | 2;
  /** world Y of the door threshold */
  readonly baseY: number;
  /** hinge pivot (x, z) */
  readonly hinge: Vec2Tuple;
  /** leaf direction when closed, radians in the (x, z) plane: dir = (cos a, sin a) */
  readonly closedAngle: number;
  /** +1 / -1: sign applied to the swing angle in the same (x, z) plane */
  readonly swingSign: 1 | -1;
  readonly leafLength: number;
  readonly leafThickness: number;
  readonly leafHeight: number;
  readonly maxOpenAngle: number;
}

export interface TableDef {
  readonly id: string;
  readonly position: Vec3Tuple;
  readonly halfExtents: Vec2Tuple;
  readonly height: number;
}

export interface ChairDef {
  readonly id: string;
  readonly tableId: string;
  readonly position: Vec3Tuple;
  /** rotation.y of the chair; local +Z is the seat front */
  readonly yaw: number;
}

export interface StoolDef {
  readonly id: string;
  readonly position: Vec3Tuple;
  readonly seatHeight: number;
  readonly radius: number;
  /** player yaw while seated (facing the bar) */
  readonly sitYaw: number;
}

export interface BedDef {
  readonly id: 'guest-bed-1' | 'guest-bed-2';
  readonly position: Vec3Tuple;
  readonly doorId: TavernDoorId;
  readonly mattressY: number;
  /** player yaw while lying: head points along forward(lyingYaw) */
  readonly lyingYaw: number;
  readonly halfExtents: Vec2Tuple;
  /** which side (z direction) the player wakes up on */
  readonly wakeSideZ: 1 | -1;
}

export interface PropSpawnDef {
  readonly id: string;
  readonly kind: PropKind;
  readonly position: Vec3Tuple;
  readonly yaw: number;
  readonly liquid?: number;
}

export interface FloorRect {
  readonly x: Vec2Tuple;
  readonly z: Vec2Tuple;
  readonly y: number;
}

export interface TavernWorldRegistry {
  readonly modelUrl: string;
  readonly aleTankardModelUrl: string;
  readonly spawn: { readonly position: Vec3Tuple; readonly yaw: number };
  readonly groundFloor: FloorRect;
  readonly stairs: {
    readonly x: Vec2Tuple;
    readonly startZ: number;
    readonly endZ: number;
    readonly startY: number;
    readonly endY: number;
  };
  readonly secondFloor: {
    readonly y: number;
    readonly eastGallery: { readonly x: Vec2Tuple; readonly z: Vec2Tuple };
    readonly northHallway: { readonly x: Vec2Tuple; readonly z: Vec2Tuple };
  };
  readonly doors: readonly DoorDef[];
  readonly beds: readonly BedDef[];
  readonly barCounter: {
    readonly position: Vec3Tuple;
    readonly halfExtents: Vec2Tuple;
    readonly topY: number;
    readonly serveCounterPos: Vec3Tuple;
    readonly tapPos: Vec3Tuple;
    readonly barkeepStandPos: Vec3Tuple;
  };
  readonly tables: readonly TableDef[];
  readonly chairs: readonly ChairDef[];
  readonly stools: readonly StoolDef[];
  readonly fireplace: { readonly min: Vec3Tuple; readonly max: Vec3Tuple };
  readonly props: readonly PropSpawnDef[];
}

const TABLE_HEIGHT = 0.78;
const BAR_TOP_Y = 1.15;

function makeTables(): TableDef[] {
  const half: Vec2Tuple = [0.82, 0.46];
  return [
    { id: 'table-1', position: [-3.9, 0, 3.2], halfExtents: half, height: TABLE_HEIGHT },
    { id: 'table-2', position: [-0.15, 0, 2.45], halfExtents: half, height: TABLE_HEIGHT },
    { id: 'table-3', position: [2.95, 0, 3.2], halfExtents: half, height: TABLE_HEIGHT },
  ];
}

function makeChairs(tables: readonly TableDef[]): ChairDef[] {
  const offsets: readonly Vec2Tuple[] = [
    [-0.38, -0.8],
    [0.38, -0.8],
    [-0.38, 0.8],
    [0.38, 0.8],
    [-1.08, 0],
    [1.08, 0],
  ];
  const out: ChairDef[] = [];
  for (const t of tables) {
    offsets.forEach((o, i) => {
      const x = t.position[0] + o[0];
      const z = t.position[2] + o[1];
      const dx = t.position[0] - x;
      const dz = t.position[2] - z;
      out.push({
        id: `chair-${t.id.split('-')[1]}-${i + 1}`,
        tableId: t.id,
        position: [x, 0, z],
        yaw: Math.atan2(dx, dz),
      });
    });
  }
  return out;
}

function makeStools(): StoolDef[] {
  return [-1.8, -0.6, 0.6, 1.8].map((x, i) => ({
    id: `stool-${i + 1}`,
    position: [x, 0, -2.45] as Vec3Tuple,
    seatHeight: 0.72,
    radius: 0.21,
    // facing the bar (-Z): yaw 0
    sitYaw: 0,
  }));
}

function makeProps(): PropSpawnDef[] {
  const t = TABLE_HEIGHT;
  const b = BAR_TOP_Y;
  return [
    { id: 'mug-1', kind: 'mug', position: [-4.25, t, 3.0], yaw: 0.4, liquid: 0.7 },
    { id: 'mug-2', kind: 'mug', position: [-3.5, t, 3.45], yaw: 1.9, liquid: 0.3 },
    { id: 'mug-3', kind: 'mug', position: [-0.45, t, 2.25], yaw: 0.2, liquid: 0.9 },
    { id: 'mug-4', kind: 'mug', position: [0.25, t, 2.65], yaw: 2.4, liquid: 0 },
    { id: 'mug-5', kind: 'mug', position: [2.65, t, 3.05], yaw: 0.9, liquid: 0.5 },
    { id: 'mug-6', kind: 'mug', position: [3.3, t, 3.45], yaw: 3.0, liquid: 0.8 },
    { id: 'mug-7', kind: 'mug', position: [-1.5, b, -3.3], yaw: 0, liquid: 0.2 },
    { id: 'mug-8', kind: 'mug', position: [1.8, b, -3.2], yaw: 0, liquid: 0.6 },
    { id: 'candle-1', kind: 'candlestick', position: [-3.9, t, 3.2], yaw: 0 },
    { id: 'candle-2', kind: 'candlestick', position: [-0.15, t, 2.45], yaw: 0 },
    { id: 'candle-3', kind: 'candlestick', position: [2.95, t, 3.2], yaw: 0 },
    { id: 'candle-4', kind: 'candlestick', position: [-2.4, b, -3.4], yaw: 0 },
    { id: 'candle-5', kind: 'candlestick', position: [2.6, b, -3.45], yaw: 0 },
    { id: 'dice-cup-1', kind: 'dice_cup', position: [-0.55, t, 2.7], yaw: 0.3 },
    { id: 'dice-cup-2', kind: 'dice_cup', position: [3.2, t, 2.9], yaw: 1.2 },
    { id: 'barrel-1', kind: 'barrel', position: [-6.45, 0, -2.2], yaw: 0 },
    { id: 'barrel-2', kind: 'barrel', position: [-6.45, 0, -3.1], yaw: 0.6 },
    { id: 'barrel-3', kind: 'barrel', position: [-6.45, 0, 4.4], yaw: 0 },
    { id: 'barrel-4', kind: 'barrel', position: [6.35, 0, -4.9], yaw: 0.3 },
  ];
}

const TABLES = makeTables();
const CHAIRS = makeChairs(TABLES);

/** Authoritative world data for `public/models/timber_lobby_master.glb`. */
export const TIMBER_LOBBY_WORLD_REGISTRY: TavernWorldRegistry = {
  modelUrl: '/models/timber_lobby_master.glb',
  aleTankardModelUrl: '/models/ale_tankard.glb',
  spawn: { position: [0, 0, 5.95], yaw: 0 },
  groundFloor: { x: [-7.1, 6.8], z: [-9.5, 9.2], y: 0 },
  stairs: { x: [4.85, 6.75], startZ: 5.6, endZ: -0.4, startY: 0, endY: 3.42 },
  secondFloor: {
    y: 3.42,
    eastGallery: { x: [4.5, 6.9], z: [-9.4, 6.8] },
    northHallway: { x: [-7.0, 6.9], z: [-9.4, -4.2] },
  },
  doors: [
    // Entry pair on the south wall (z = 9.2), swinging inward (-Z)
    {
      id: 'Door_Entry_L', floor: 1, baseY: 0, hinge: [-1.1, 9.2], closedAngle: 0, swingSign: -1,
      leafLength: 1.1, leafThickness: 0.07, leafHeight: 2.3, maxOpenAngle: 1.75,
    },
    {
      id: 'Door_Entry_R', floor: 1, baseY: 0, hinge: [1.1, 9.2], closedAngle: Math.PI, swingSign: 1,
      leafLength: 1.1, leafThickness: 0.07, leafHeight: 2.3, maxOpenAngle: 1.75,
    },
    // Ground-floor guest rooms (partition wall z = -6.6), swinging out into the hall (+Z)
    {
      id: 'Door_Room_01', floor: 1, baseY: 0, hinge: [-6.15, -6.6], closedAngle: 0, swingSign: 1,
      leafLength: 1.0, leafThickness: 0.06, leafHeight: 2.1, maxOpenAngle: 1.75,
    },
    {
      id: 'Door_Room_02', floor: 1, baseY: 0, hinge: [5.15, -6.6], closedAngle: 0, swingSign: 1,
      leafLength: 1.0, leafThickness: 0.06, leafHeight: 2.1, maxOpenAngle: 1.75,
    },
    // Second-floor rooms
    {
      id: 'Door_Room_03', floor: 2, baseY: 3.42, hinge: [-6.15, -6.6], closedAngle: 0, swingSign: 1,
      leafLength: 1.0, leafThickness: 0.06, leafHeight: 2.1, maxOpenAngle: 1.75,
    },
    {
      id: 'Door_Room_04', floor: 2, baseY: 3.42, hinge: [-0.5, -6.6], closedAngle: 0, swingSign: 1,
      leafLength: 1.0, leafThickness: 0.06, leafHeight: 2.1, maxOpenAngle: 1.75,
    },
    {
      id: 'Door_Room_05', floor: 2, baseY: 3.42, hinge: [5.15, -6.6], closedAngle: 0, swingSign: 1,
      leafLength: 1.0, leafThickness: 0.06, leafHeight: 2.1, maxOpenAngle: 1.75,
    },
  ],
  beds: [
    {
      id: 'guest-bed-1', position: [-5.65, 0, -8.1], doorId: 'Door_Room_01',
      mattressY: 0.62, lyingYaw: Math.PI / 2, halfExtents: [1.05, 0.55], wakeSideZ: 1,
    },
    {
      id: 'guest-bed-2', position: [5.65, 0, -8.1], doorId: 'Door_Room_02',
      mattressY: 0.62, lyingYaw: -Math.PI / 2, halfExtents: [1.05, 0.55], wakeSideZ: 1,
    },
  ],
  barCounter: {
    position: [0, 0, -3.38],
    halfExtents: [3.2, 0.43],
    topY: BAR_TOP_Y,
    serveCounterPos: [0, 1.15, -3.05],
    tapPos: [0.95, 1.16, -3.55],
    barkeepStandPos: [0, 0, -4.22],
  },
  tables: TABLES,
  chairs: CHAIRS,
  stools: makeStools(),
  fireplace: { min: [-7.1, 0, -0.7], max: [-6.2, 3.3, 1.7] },
  props: [
    ...CHAIRS.map<PropSpawnDef>((c) => ({ id: c.id, kind: 'chair', position: c.position, yaw: c.yaw })),
    ...makeProps(),
  ],
};

/* ------------------------------------------------------- engine outputs ---- */

export interface PlayerInteractionPrompt {
  targetId: string;
  kind:
    | 'door'
    | 'sit'
    | 'sleep'
    | 'stand'
    | 'wake'
    | 'order_ale'
    | 'grab'
    | 'drop'
    | 'drink';
  keyHint: 'E' | 'F' | 'LMB' | 'RMB' | 'G';
  labelEn: string;
  labelAz: string;
  enabled: boolean;
  /** optional companion prompt, e.g. `[E] Sit` plus `[F] Pick up` on the same chair */
  secondary: PlayerInteractionPrompt | null;
}

export interface PlayerSnapshot {
  /** physics feet position */
  position: Vec3Like;
  /** smoothed feet position for rendering (hides stair/step pops) */
  visualPosition: Vec3Like;
  eye: Vec3Like;
  yaw: number;
  pitch: number;
  /** body facing (camera convention yaw) */
  bodyYaw: number;
  velocity: Vec3Like;
  speed: number;
  grounded: boolean;
  floorLevel: 1 | 2;
  onStairs: boolean;
  posture: PlayerPosture;
  postureTransition: PostureTransition;
  postureBlend: number;
  seatId: string | null;
  bedId: string | null;
}

export interface DoorSnapshot {
  id: TavernDoorId;
  open: boolean;
  /** current swing amount 0..maxOpenAngle (radians, unsigned) */
  angle: number;
  /** delta rotation.y to apply to the door pivot node relative to its closed pose */
  pivotYawDelta: number;
  /** true while an obstacle (player / prop) stalls the swing */
  blocked: boolean;
}

export interface PropSnapshot {
  id: string;
  kind: PropKind;
  /** origin (base-centre) pose, ready to copy into an Object3D */
  position: Vec3Like;
  quaternion: { x: number; y: number; z: number; w: number };
  liquid: number;
  foam: number;
  lit: boolean;
  held: boolean;
  occupied: boolean;
  highlighted: boolean;
  asleep: boolean;
  modelUrl: string | null;
}

export interface BarkeepSnapshot {
  state: BarkeepStateId;
  subPhase: 'none' | 'carrying' | 'sliding';
  position: Vec3Like;
  yaw: number;
  anim: 'idle' | 'turn' | 'walk' | 'pour' | 'carry' | 'slide' | 'greet';
  mugId: string | null;
  pourProgress: number;
  stream: { active: boolean; from: Vec3Like; to: Vec3Like };
  servedCount: number;
}

export type TavernEvent =
  | { type: 'door_toggle'; doorId: TavernDoorId; open: boolean }
  | { type: 'door_blocked'; doorId: TavernDoorId }
  | { type: 'sit'; seatId: string }
  | { type: 'stand'; seatId: string | null }
  | { type: 'sleep'; bedId: string }
  | { type: 'wake'; bedId: string }
  | { type: 'rest_cycle'; to: TimeOfDay }
  | { type: 'grab'; propId: string }
  | { type: 'place'; propId: string }
  | { type: 'throw'; propId: string; speed: number }
  | { type: 'impact'; propId: string; speed: number }
  | { type: 'drink'; propId: string; liquid: number }
  | { type: 'spill'; propId: string }
  | { type: 'order_ale' }
  | { type: 'barkeep_state'; state: BarkeepStateId }
  | { type: 'pour_start' }
  | { type: 'pour_end' }
  | { type: 'mug_served'; propId: string }
  | { type: 'jump' }
  | { type: 'land'; speed: number };

export interface TavernEngineFrame {
  time: number;
  player: PlayerSnapshot;
  camera: { position: Vec3Like; yaw: number; pitch: number; mode: CameraMode };
  prompt: PlayerInteractionPrompt | null;
  highlightedPropId: string | null;
  heldPropId: string | null;
  isCharging: boolean;
  throwCharge: number;
  isDrinking: boolean;
  doors: Record<TavernDoorId, DoorSnapshot>;
  props: PropSnapshot[];
  propsVersion: number;
  barkeep: BarkeepSnapshot;
  animation: { state: HumanoidAnimState; timeScale: number };
  /** 0..1 black overlay used for the rest / day-night transition */
  fade: number;
  timeOfDay: TimeOfDay;
  events: TavernEvent[];
}

/* ------------------------------------------------------------ adapters ---- */

/** Minimal camera shape (a `THREE.Camera` satisfies it). */
export interface CameraLike {
  position: Vec3Like;
  getWorldDirection(target: Vector3): Vector3;
}

/**
 * Typed adapter for the existing rigged `HumanoidAnimationController`.
 * The engine never rewrites it; the bridge only forwards state changes.
 */
export interface HumanoidAnimationAdapter {
  setState(
    state: HumanoidAnimState,
    options: { timeScale: number; loop: boolean; fadeSeconds: number },
  ): void;
  /** optional: called each frame with the root pose so the rig can follow the engine */
  setRootPose?(position: Vec3Like, yaw: number, visible: boolean): void;
}

export interface TavernEngineHooks {
  /** fired at the darkest point of the rest transition. Default toggles Day <-> Night in the layout store. */
  onToggleDayNight?(next: TimeOfDay): void;
  /** SFX / VFX hook for every engine event */
  onEvent?(event: TavernEvent): void;
}

/** Subset of the zustand layout store that the engine depends on. */
export interface TavernLayoutStoreState {
  openDoors: Record<TavernDoorId, boolean>;
  timeOfDay: TimeOfDay;
  toggleDoor(doorId: TavernDoorId): void;
  setDoorOpen(doorId: TavernDoorId, open: boolean): void;
  toggleTimeOfDay(): void;
  setTimeOfDay(t: TimeOfDay): void;
}

export interface TavernLayoutStoreApi {
  getState(): TavernLayoutStoreState;
  subscribe(listener: (state: TavernLayoutStoreState, prev: TavernLayoutStoreState) => void): () => void;
}

/** The adapter interface implemented by `TavernPhysicsEngineImpl`. */
export interface TavernPhysicsInteractionEngine {
  readonly registry: TavernWorldRegistry;

  /** Advance the simulation by `dt` seconds and return the (reused) frame snapshot. */
  update(dt: number): TavernEngineFrame;
  getFrame(): TavernEngineFrame;

  /* --- locomotion / look --- */
  setMoveInput(strafe: number, forward: number, run: boolean): void;
  look(deltaYaw: number, deltaPitch: number): void;
  jump(): void;
  toggleCameraMode(): CameraMode;
  zoomCamera(wheelDelta: number): CameraMode;

  /* --- contextual [E] --- */
  interact(): boolean;
  orderAle(): boolean;

  /* --- props: [F]/LMB grab, rotate, set down, throw --- */
  grabOrRelease(): boolean;
  primaryAction(down: boolean): void;
  setThrowCharging(charging: boolean): void;
  rotateHeldProp(yawDelta: number, pitchDelta: number, rollDelta?: number): void;
  throwHeldProp(camera: CameraLike, chargeRatio: number): boolean;

  setHooks(hooks: TavernEngineHooks): void;
  dispose(): void;
}
