/**
 * Misty Realms — Tavern 3D Physics & Interaction Engine Contract
 *
 * Pure TypeScript spatial registry + adapter interfaces for `timber_lobby_master.glb`.
 * Designed so the upcoming Arena AI 3D Physics/Interaction implementation plugs straight
 * into `TavernSceneCanvas` & `LobbyWalkExplorer` with zero coordinate guesswork.
 */

import type * as THREE from 'three';
import type { TavernDoorId } from '../store/useTavernLayoutStore';

export type Vec3Tuple = [number, number, number];

export interface AabbBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface StairRampSpec {
  id: string;
  minX: number;
  maxX: number;
  /** Z coordinate at bottom of staircase (ground floor, y = baseY). */
  startZ: number;
  /** Z coordinate at top landing of staircase (2F balcony, y = topY). */
  endZ: number;
  baseY: number;
  topY: number;
}

export interface DoorInteractableSpec {
  doorId: TavernDoorId;
  hingePos: Vec3Tuple;
  floorLevel: 1 | 2;
  promptEn: string;
  promptAz: string;
}

export interface SeatInteractableSpec {
  id: string;
  seatPos: Vec3Tuple;
  facingYaw: number;
  seatHeightY: number;
  tableId: 'table-1' | 'table-2' | 'table-3' | 'bar';
}

export interface BedInteractableSpec {
  id: 'guest-bed-1' | 'guest-bed-2';
  roomDoorId: TavernDoorId;
  sleepPos: Vec3Tuple;
  lyingYaw: number;
  mattressY: number;
}

export interface BarTapSpec {
  tapPos: Vec3Tuple;
  serveCounterPos: Vec3Tuple;
  barkeepStandPos: Vec3Tuple;
  mugSpawnPos: Vec3Tuple;
}

export interface GrabbablePropSpec {
  id: string;
  kind: 'chair' | 'mug' | 'barrel' | 'candlestick' | 'dice_cup';
  massKg: number;
  throwImpulse: number;
  canFillAle?: boolean;
}

export type BarkeepOrderPhase =
  | 'idle'
  | 'taking_order'
  | 'walking_to_tap'
  | 'pouring_ale'
  | 'sliding_mug'
  | 'served';

export interface BarkeepOrderState {
  phase: BarkeepOrderPhase;
  activeMugId: string | null;
  fillProgress: number; // 0..1
}

export interface PlayerInteractionPrompt {
  targetId: string;
  kind: 'door' | 'seat' | 'bed' | 'grab' | 'barkeep' | 'stairs';
  keyHint: 'E' | 'F' | 'LMB' | 'RMB';
  labelEn: string;
  labelAz: string;
}

export interface TavernWorldRegistry {
  buildingGlbPath: string;
  groundFloorBounds: AabbBounds;
  secondFloorBalconyZones: AabbBounds[];
  stairRamp: StairRampSpec;
  doors: DoorInteractableSpec[];
  beds: BedInteractableSpec[];
  barTap: BarTapSpec;
  defaultSpawn: Vec3Tuple;
}

/**
 * Exact spatial registry matching `public/models/timber_lobby_master.glb`
 * and `useTavernLayoutStore` v11 furniture coordinates.
 */
export const TIMBER_LOBBY_WORLD_REGISTRY: TavernWorldRegistry = {
  buildingGlbPath: './models/timber_lobby_master.glb',
  groundFloorBounds: {
    minX: -7.1,
    maxX: 6.8,
    minY: 0,
    maxY: 3.35,
    minZ: -9.5,
    maxZ: 9.2,
  },
  secondFloorBalconyZones: [
    // East & South-East oak gallery walkway
    { minX: 4.5, maxX: 6.9, minY: 3.35, maxY: 6.6, minZ: -9.4, maxZ: 6.8 },
    // North upper hallway outside Door_Room_03..05
    { minX: -7.0, maxX: 6.9, minY: 3.35, maxY: 6.6, minZ: -9.4, maxZ: -4.2 },
  ],
  stairRamp: {
    id: 'east-oak-staircase',
    minX: 4.85,
    maxX: 6.75,
    startZ: 5.6,
    endZ: -0.4,
    baseY: 0.0,
    topY: 3.42,
  },
  doors: [
    { doorId: 'Door_Entry_L', hingePos: [-1.15, 0, 9.45], floorLevel: 1, promptEn: 'Open Entry Door', promptAz: 'Giriş Qapısını Aç' },
    { doorId: 'Door_Entry_R', hingePos: [1.15, 0, 9.45], floorLevel: 1, promptEn: 'Open Entry Door', promptAz: 'Giriş Qapısını Aç' },
    { doorId: 'Door_Room_01', hingePos: [-4.65, 0, -5.85], floorLevel: 1, promptEn: 'Open West Guest Room', promptAz: 'Qərb Otağını Aç' },
    { doorId: 'Door_Room_02', hingePos: [4.65, 0, -5.85], floorLevel: 1, promptEn: 'Open East Guest Room', promptAz: 'Şərq Otağını Aç' },
    { doorId: 'Door_Room_03', hingePos: [-4.95, 3.42, -5.85], floorLevel: 2, promptEn: 'Open Upper West Suite', promptAz: 'Yuxarı Qərb Otağı' },
    { doorId: 'Door_Room_04', hingePos: [0.0, 3.42, -5.85], floorLevel: 2, promptEn: 'Open Upper Center Suite', promptAz: 'Yuxarı Mərkəz Otağı' },
    { doorId: 'Door_Room_05', hingePos: [4.95, 3.42, -5.85], floorLevel: 2, promptEn: 'Open Upper East Suite', promptAz: 'Yuxarı Şərq Otağı' },
  ],
  beds: [
    { id: 'guest-bed-1', roomDoorId: 'Door_Room_01', sleepPos: [-5.65, 0, -8.1], lyingYaw: Math.PI / 2, mattressY: 0.62 },
    { id: 'guest-bed-2', roomDoorId: 'Door_Room_02', sleepPos: [5.65, 0, -8.1], lyingYaw: -Math.PI / 2, mattressY: 0.62 },
  ],
  barTap: {
    tapPos: [0.95, 1.16, -3.55],
    serveCounterPos: [0.0, 1.15, -3.05],
    barkeepStandPos: [0.0, 0.0, -4.22],
    mugSpawnPos: [0.95, 1.15, -3.45],
  },
  defaultSpawn: [0.0, 0.0, 5.95],
};

/**
 * Pure stair elevation solver: returns the interpolated floor Y when (x, z) is on the
 * east oak staircase ramp, or `null` if the point is outside the stair footprint.
 */
export function computeStairElevationAt(
  x: number,
  z: number,
  ramp: StairRampSpec = TIMBER_LOBBY_WORLD_REGISTRY.stairRamp,
): number | null {
  if (x < ramp.minX || x > ramp.maxX) return null;
  const minZ = Math.min(ramp.startZ, ramp.endZ);
  const maxZ = Math.max(ramp.startZ, ramp.endZ);
  if (z < minZ || z > maxZ) return null;
  const span = ramp.endZ - ramp.startZ;
  if (Math.abs(span) < 1e-4) return ramp.baseY;
  const t = Math.max(0, Math.min(1, (z - ramp.startZ) / span));
  return ramp.baseY + (ramp.topY - ramp.baseY) * t;
}

/**
 * Pure walkable bounds check for ground floor, staircase, and 2F balcony zones.
 */
export function isPointInsideWalkableTavern(
  x: number,
  y: number,
  z: number,
  registry: TavernWorldRegistry = TIMBER_LOBBY_WORLD_REGISTRY,
): boolean {
  const g = registry.groundFloorBounds;
  if (y < 2.2) {
    return x >= g.minX && x <= g.maxX && z >= g.minZ && z <= g.maxZ;
  }
  const onStairs = computeStairElevationAt(x, z, registry.stairRamp) !== null;
  if (onStairs) return true;
  return registry.secondFloorBalconyZones.some(
    (zone) => x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ,
  );
}

/**
 * Adapter interface to be implemented by the Arena AI 3D Physics & Interaction Engine
 * and connected to the player's `HumanoidAnimationController`.
 */
export interface TavernPhysicsInteractionEngine {
  init(sceneRoot: THREE.Object3D, registry: TavernWorldRegistry): void;
  registerStaticCollider(meshOrGroup: THREE.Object3D, tag?: string): void;
  registerGrabbableProp(meshOrGroup: THREE.Object3D, spec: GrabbablePropSpec): void;
  step(deltaSec: number, input: {
    moveX: number;
    moveZ: number;
    sprint: boolean;
    jump: boolean;
    cameraYaw: number;
    cameraPitch: number;
  }): {
    playerPos: Vec3Tuple;
    playerYaw: number;
    grounded: boolean;
    posture: 'stand' | 'walk' | 'run' | 'sit' | 'sleep';
    heldPropId: string | null;
    activePrompt: PlayerInteractionPrompt | null;
    barkeepState: BarkeepOrderState;
  };
  interact(): void;
  grabOrRelease(camera: THREE.Camera): void;
  rotateHeldProp(deltaYawRad: number, deltaPitchRad: number): void;
  throwHeldProp(camera: THREE.Camera, chargeRatio: number): void;
  requestAleFromBarkeep(): void;
  dispose(): void;
}
