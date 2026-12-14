import * as THREE from 'three';

/**
 * Misty Realms RPG — Shared Tavern Architecture Spec & Pure Instance Builder
 *
 * 1 unit = 1 meter. Ground floor surface = Y 0. Hall center = (0, 0, 0).
 * Back wall = Z -7 (flat solid center section for L-bar & shelves).
 * Front entrance wall = Z +7.
 * Left sunlit window wall = X -8. Right staircase & bedroom wall = X +8.
 */

export type Vec3 = readonly [x: number, y: number, z: number];
export type Euler3 = readonly [x: number, y: number, z: number];
export type TavernStyle = 'stylized' | 'stone';

export interface TavernAnchor {
  readonly id: string;
  readonly labelEn: string;
  readonly labelAz: string;
  readonly position: Vec3;
  readonly rotation: Euler3;
  readonly color: string;
}

export interface TavernCameraPreset {
  readonly id: 'entrance' | 'bar-wall' | 'stairs-balcony' | 'top-down';
  readonly labelEn: string;
  readonly labelAz: string;
  readonly position: Vec3;
  readonly target: Vec3;
  readonly recommendCutaway?: {
    hideRoof?: boolean;
    hideUpperFloor?: boolean;
    hideFrontWall?: boolean;
  };
}

export const TAVERN_DIMENSIONS = {
  width: 16,
  depth: 14,
  minX: -8,
  maxX: 8,
  backZ: -7,
  frontZ: 7,
  groundFloorY: 0,
  groundFloorCeilingY: 4,
  balconyFloorY: 4,
  upperWallTopY: 7.6,
  roofEaveY: 7.6,
  roofPeakY: 10.6,
  wallThickness: 0.3,
  entranceWidth: 2.4,
  entranceHeight: 2.9,
  wcWidth: 1.6,
  wcHeight: 2.6,
  kitchenWidth: 1.8,
  kitchenHeight: 2.6,
  staircaseWidth: 2.2,
  staircaseRise: 4,
  staircaseRun: 7,
} as const;

export const TAVERN_ANCHORS = {
  entranceDoor: {
    id: 'entranceDoor',
    labelEn: 'Main Entrance',
    labelAz: 'Əsas Giriş',
    position: [0, 0, 7] as Vec3,
    rotation: [0, 0, 0] as Euler3,
    color: '#38bdf8',
  },
  centerFlatBackWall: {
    id: 'centerFlatBackWall',
    labelEn: 'Flat Back Wall (Shelves)',
    labelAz: 'Düz Arxa Divar (Rəflər)',
    position: [-0.75, 2, -6.82] as Vec3,
    rotation: [0, 0, 0] as Euler3,
    color: '#fbbf24',
  },
  barCounterAnchor: {
    id: 'barCounterAnchor',
    labelEn: 'L-Bar Counter',
    labelAz: 'Barmen Stolu (L-Bar)',
    position: [-0.75, 0, -5.6] as Vec3,
    rotation: [0, 0, 0] as Euler3,
    color: '#f59e0b',
  },
  wcDoorway: {
    id: 'wcDoorway',
    labelEn: 'WC Doorway',
    labelAz: 'Kiçik WC',
    position: [-3.8, 0, -7] as Vec3,
    rotation: [0, 0, 0] as Euler3,
    color: '#94a3b8',
  },
  kitchenDoorway: {
    id: 'kitchenDoorway',
    labelEn: 'Kitchen Doorway',
    labelAz: 'Mətbəx Girişi',
    position: [2.4, 0, -7] as Vec3,
    rotation: [0, 0, 0] as Euler3,
    color: '#fb923c',
  },
  staircaseBottom: {
    id: 'staircaseBottom',
    labelEn: 'Staircase Start',
    labelAz: 'Pilləkən Başlanğıcı',
    position: [6.7, 0, 5.5] as Vec3,
    rotation: [0, 0, 0] as Euler3,
    color: '#34d399',
  },
  staircaseTop: {
    id: 'staircaseTop',
    labelEn: '2F Landing',
    labelAz: '2-ci Mərtəbə Çıxışı',
    position: [6.7, 4, -1.5] as Vec3,
    rotation: [0, 0, 0] as Euler3,
    color: '#10b981',
  },
  upperBedroomDoors: [
    {
      id: 'bedroom-1',
      labelEn: 'Room 01',
      labelAz: 'Otaq 01',
      position: [-4.5, 4, -6.7] as Vec3,
      rotation: [0, 0, 0] as Euler3,
      color: '#c084fc',
    },
    {
      id: 'bedroom-2',
      labelEn: 'Room 02',
      labelAz: 'Otaq 02',
      position: [0, 4, -6.7] as Vec3,
      rotation: [0, 0, 0] as Euler3,
      color: '#c084fc',
    },
    {
      id: 'bedroom-3',
      labelEn: 'Room 03',
      labelAz: 'Otaq 03',
      position: [4.3, 4, -6.7] as Vec3,
      rotation: [0, 0, 0] as Euler3,
      color: '#c084fc',
    },
    {
      id: 'bedroom-4',
      labelEn: 'Room 04',
      labelAz: 'Otaq 04',
      position: [7.65, 4, -5.5] as Vec3,
      rotation: [0, Math.PI / 2, 0] as Euler3,
      color: '#c084fc',
    },
    {
      id: 'bedroom-5',
      labelEn: 'Room 05',
      labelAz: 'Otaq 05',
      position: [7.65, 4, -3.4] as Vec3,
      rotation: [0, Math.PI / 2, 0] as Euler3,
      color: '#c084fc',
    },
  ] satisfies readonly TavernAnchor[],
  leftHallTables: [
    {
      id: 'table-1',
      labelEn: 'Table 01 (Cards/Voice)',
      labelAz: 'Stol 01 (Səsli/Kart)',
      position: [-4.8, 0, -2.5] as Vec3,
      rotation: [0, 0, 0] as Euler3,
      color: '#facc15',
    },
    {
      id: 'table-2',
      labelEn: 'Table 02 (3D Minis)',
      labelAz: 'Stol 02 (3D Fiqur)',
      position: [-4.8, 0, 0.3] as Vec3,
      rotation: [0, 0, 0] as Euler3,
      color: '#facc15',
    },
    {
      id: 'table-3',
      labelEn: 'Table 03 (3D World)',
      labelAz: 'Stol 03 (3D Dünya)',
      position: [-4.8, 0, 3.1] as Vec3,
      rotation: [0, 0, 0] as Euler3,
      color: '#facc15',
    },
  ] satisfies readonly TavernAnchor[],
  dmExpandedTableCenter: {
    id: 'dmExpandedTableCenter',
    labelEn: 'DM Grand Table Center',
    labelAz: 'DM Böyük Masa Mərkəzi',
    position: [0, 0, 0.4] as Vec3,
    rotation: [0, 0, 0] as Euler3,
    color: '#f43f5e',
  },
} as const;

export const TAVERN_CAMERA_PRESETS: readonly TavernCameraPreset[] = [
  {
    id: 'entrance',
    labelEn: 'Entrance View',
    labelAz: 'Girişdən Baxış',
    position: [-0.35, 2.35, 6.72],
    target: [0.45, 2.65, -6.5],
  },
  {
    id: 'bar-wall',
    labelEn: 'Flat Back Wall (Bar)',
    labelAz: 'Arxa Bar Divarı',
    position: [-0.75, 2.0, -0.5],
    target: [-0.75, 1.8, -6.9],
  },
  {
    id: 'stairs-balcony',
    labelEn: 'Stairs & 2F Rooms',
    labelAz: 'Pilləkən & 2-ci Mərtəbə',
    position: [-3.8, 5.1, 4.9],
    target: [5.4, 3.2, -3.5],
  },
  {
    id: 'top-down',
    labelEn: 'Floorplan Cutaway',
    labelAz: 'Üstdən Plan',
    position: [-0.4, 15.8, 10.6],
    target: [0, 0.8, -0.8],
    recommendCutaway: { hideRoof: true, hideFrontWall: true },
  },
];

export interface TavernShellProps {
  hideRoof?: boolean;
  hideUpperFloor?: boolean;
  hideFrontWall?: boolean;
  receiveShadow?: boolean;
}

export type MaterialKey =
  | 'floor'
  | 'oak'
  | 'oakLight'
  | 'oakDark'
  | 'plaster'
  | 'lowerWall'
  | 'iron'
  | 'shadow';

export type ShapeKey = 'box' | 'bolt';

export interface InstanceSpec {
  readonly shape: ShapeKey;
  readonly material: MaterialKey;
  readonly position: [number, number, number];
  readonly scale: [number, number, number];
  readonly rotation: [number, number, number];
  readonly tag?: string;
}

/**
 * Pure deterministic architecture builder used by both TavernShellStylized
 * and TavernShellStonePBR. Zero DOM/WebGL side effects so unit tests can
 * directly validate every wall, doorway, stair, and anchor invariant.
 */
export function buildTavernShellInstances(
  style: TavernStyle,
  flags: Required<TavernShellProps>,
): InstanceSpec[] {
  const items: InstanceSpec[] = [];

  const add = (
    position: [number, number, number],
    scale: [number, number, number],
    material: MaterialKey,
    rotation: [number, number, number] = [0, 0, 0],
    shape: ShapeKey = 'box',
    tag?: string,
  ) => items.push({ shape, material, position, scale, rotation, tag });

  const addBeam = (
    start: THREE.Vector3,
    end: THREE.Vector3,
    width: number,
    material: MaterialKey,
    depth = width,
    tag?: string,
  ) => {
    const direction = end.clone().sub(start);
    const length = direction.length();
    if (length <= 0.0001) return;
    const midpoint = start.clone().add(end).multiplyScalar(0.5);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize(),
    );
    const rotation = new THREE.Euler().setFromQuaternion(quaternion);
    add(
      [midpoint.x, midpoint.y, midpoint.z],
      [width, length, depth],
      material,
      [rotation.x, rotation.y, rotation.z],
      'box',
      tag,
    );
  };

  const addWallX = (
    x1: number,
    x2: number,
    z: number,
    y1: number,
    y2: number,
    material: MaterialKey,
    thickness = 0.3,
    tag?: string,
  ) => {
    if (x2 <= x1 || y2 <= y1) return;
    add([(x1 + x2) / 2, (y1 + y2) / 2, z], [x2 - x1, y2 - y1, thickness], material, [0, 0, 0], 'box', tag);
  };

  const addWallZ = (
    x: number,
    z1: number,
    z2: number,
    y1: number,
    y2: number,
    material: MaterialKey,
    thickness = 0.3,
    tag?: string,
  ) => {
    if (z2 <= z1 || y2 <= y1) return;
    add([x, (y1 + y2) / 2, (z1 + z2) / 2], [thickness, y2 - y1, z2 - z1], material, [0, 0, 0], 'box', tag);
  };

  const addIronPlate = (
    position: [number, number, number],
    scale: [number, number, number],
    boltPositions: [number, number, number][],
    tag?: string,
  ) => {
    add(position, scale, 'iron', [0, 0, 0], 'box', tag);
    boltPositions.forEach((p) => add(p, [0.065, 0.065, 0.035], 'iron', [0, 0, 0], 'bolt', tag));
  };

  // Ground-floor subfloor slab (top at Y = -0.02 so floorboards sit flush at Y = 0)
  add([0, -0.13, 0], [16, 0.22, 14], 'oakDark', [0, 0, 0], 'box', 'subfloor');

  // Staggered front-to-back wide oak floorboards (top surface exactly Y = 0)
  const plankWidth = 0.292;
  const plankStep = 0.308;
  for (let i = 0; i < 52; i++) {
    const x = -7.846 + i * plankStep;
    const joints = i % 2 === 0 ? [-7, -2.6, 2.35, 7] : [-7, -1.65, 3.25, 7];
    for (let segment = 0; segment < joints.length - 1; segment++) {
      const z1 = joints[segment];
      const z2 = joints[segment + 1];
      const usableLength = z2 - z1 - 0.018;
      const centreZ = (z1 + z2) / 2;
      add([x, -0.01, centreZ], [plankWidth, 0.02, usableLength], 'floor', [0, 0, 0], 'box', 'floorboard');

      // Iron nail heads on both ends of each plank (both styles have plank nails in references!)
      const nailSize = style === 'stone' ? 0.036 : 0.03;
      add([x - 0.07, 0.002, z1 + 0.13], [nailSize, 0.016, nailSize], 'iron', [0, 0, 0], 'bolt', 'floor-nail');
      add([x + 0.07, 0.002, z1 + 0.13], [nailSize, 0.016, nailSize], 'iron', [0, 0, 0], 'bolt', 'floor-nail');
      add([x - 0.07, 0.002, z2 - 0.13], [nailSize, 0.016, nailSize], 'iron', [0, 0, 0], 'bolt', 'floor-nail');
      add([x + 0.07, 0.002, z2 - 0.13], [nailSize, 0.016, nailSize], 'iron', [0, 0, 0], 'bolt', 'floor-nail');
    }
  }

  // ---------------------------------------------------------------------------
  // GROUND FLOOR WALLS
  // ---------------------------------------------------------------------------

  // BACK WALL (Z = -7):
  // Left doorway (WC): [-4.6, -3.0] | Flat solid center bar wall: [-3.0, +1.5] | Right doorway (Kitchen): [+1.5, +3.3]
  const backSpans: [number, number][] = [
    [-8, -4.6],
    [-3.0, 1.5],
    [3.3, 8],
  ];
  backSpans.forEach(([a, b]) => {
    const tag = a === -3.0 ? 'center-flat-back-wall' : 'back-wall';
    addWallX(a, b, -7, 0, 1.02, 'lowerWall', 0.3, tag);
    addWallX(a, b, -7, 1.02, 4, 'plaster', 0.3, tag);
    add([(a + b) / 2, 1.06, -6.79], [b - a, 0.12, 0.14], 'oakDark', [0, 0, 0], 'box', 'wainscot-rail');
  });
  addWallX(-4.6, -3.0, -7, 2.6, 4, 'plaster', 0.3, 'back-wall-header');
  addWallX(1.5, 3.3, -7, 2.6, 4, 'plaster', 0.3, 'back-wall-header');

  // Open timber-framed ground back doorways (no door leaves installed)
  const backDoorFrames: [number, number, string][] = [
    [-3.8, 1.6, 'wc-doorway'],
    [2.4, 1.8, 'kitchen-doorway'],
  ];
  backDoorFrames.forEach(([cx, width, tag]) => {
    const left = cx - width / 2;
    const right = cx + width / 2;
    add([left - 0.055, 1.3, -6.79], [0.13, 2.6, 0.18], 'oakDark', [0, 0, 0], 'box', tag);
    add([right + 0.055, 1.3, -6.79], [0.13, 2.6, 0.18], 'oakDark', [0, 0, 0], 'box', tag);
    add([cx, 2.665, -6.79], [width + 0.24, 0.13, 0.18], 'oakDark', [0, 0, 0], 'box', tag);
    // Exterior recessed corridor depth BEHIND the back wall (z < -7) with solid floor
    add([cx, 1.28, -7.75], [width - 0.06, 2.58, 0.08], 'shadow', [0, 0, 0], 'box', `${tag}-recess`);
    add([cx, -0.04, -7.42], [width, 0.08, 0.76], 'oakDark', [0, 0, 0], 'box', `${tag}-recess`);
    add([cx - width / 2 + 0.04, 1.3, -7.42], [0.08, 2.6, 0.72], 'oakDark', [0, 0, 0], 'box', `${tag}-recess`);
    add([cx + width / 2 - 0.04, 1.3, -7.42], [0.08, 2.6, 0.72], 'oakDark', [0, 0, 0], 'box', `${tag}-recess`);
    add([cx, 2.58, -7.42], [width, 0.08, 0.72], 'oakDark', [0, 0, 0], 'box', `${tag}-recess`);
  });

  // LEFT WALL (X = -8):
  // FIX #2: Continuous lower masonry/wainscot across ALL 5 left-wall segments (not just under windows!)
  const leftPiers: [number, number][] = [
    [-7, -4.5],
    [-2.5, 2.5],
    [4.5, 7],
  ];
  leftPiers.forEach(([z1, z2]) => {
    addWallZ(-8, z1, z2, 0, 1.02, 'lowerWall', 0.3, 'left-lower-wall');
    addWallZ(-8, z1, z2, 1.02, 4, 'plaster', 0.3, 'left-wall');
  });
  // Under & above the 2 ground-floor window cutouts (Z = -3.5 and +3.5, width 2.0, Y = 1.02..2.9)
  [-3.5, 3.5].forEach((z) => {
    addWallZ(-8, z - 1.0, z + 1.0, 0, 1.02, 'lowerWall', 0.3, 'left-lower-wall');
    addWallZ(-8, z - 1.0, z + 1.0, 2.9, 4, 'plaster', 0.3, 'left-wall');
    // Timber jambs, sill, and header — open cutout, no window glass
    add([-7.79, 1.96, z - 1.04], [0.19, 1.9, 0.14], 'oakDark', [0, 0, 0], 'box', 'left-window-frame');
    add([-7.79, 1.96, z + 1.04], [0.19, 1.9, 0.14], 'oakDark', [0, 0, 0], 'box', 'left-window-frame');
    add([-7.79, 1.04, z], [0.28, 0.14, 2.22], 'oakDark', [0, 0, 0], 'box', 'left-window-frame');
    add([-7.79, 2.92, z], [0.22, 0.14, 2.22], 'oakDark', [0, 0, 0], 'box', 'left-window-frame');
    if (style === 'stylized') {
      add([-7.72, 0.94, z], [0.38, 0.1, 2.34], 'oakLight', [0, 0, 0], 'box', 'left-window-sill');
    }
  });
  add([-7.79, 1.06, 0], [0.14, 0.12, 14], 'oakDark', [0, 0, 0], 'box', 'wainscot-rail');

  // RIGHT WALL (X = +8): solid lower masonry/wainscot + plaster above
  addWallZ(8, -7, 7, 0, 1.02, 'lowerWall', 0.3, 'right-lower-wall');
  addWallZ(8, -7, 7, 1.02, 4, 'plaster', 0.3, 'right-wall');
  add([7.79, 1.06, 0], [0.14, 0.12, 14], 'oakDark', [0, 0, 0], 'box', 'wainscot-rail');

  // FRONT ENTRANCE WALL (Z = +7): 2.4m x 2.9m central doorway cutout (no door leaf)
  if (!flags.hideFrontWall) {
    addWallX(-8, -1.2, 7, 0, 1.02, 'lowerWall', 0.3, 'front-lower-wall');
    addWallX(1.2, 8, 7, 0, 1.02, 'lowerWall', 0.3, 'front-lower-wall');
    addWallX(-8, -1.2, 7, 1.02, 4, 'plaster', 0.3, 'front-wall');
    addWallX(1.2, 8, 7, 1.02, 4, 'plaster', 0.3, 'front-wall');
    addWallX(-1.2, 1.2, 7, 2.9, 4, 'plaster', 0.3, 'front-wall');
    add([-4.6, 1.06, 6.79], [6.8, 0.12, 0.14], 'oakDark', [0, 0, 0], 'box', 'wainscot-rail');
    add([4.6, 1.06, 6.79], [6.8, 0.12, 0.14], 'oakDark', [0, 0, 0], 'box', 'wainscot-rail');
    add([-1.26, 1.45, 6.79], [0.14, 2.9, 0.18], 'oakDark', [0, 0, 0], 'box', 'entrance-frame');
    add([1.26, 1.45, 6.79], [0.14, 2.9, 0.18], 'oakDark', [0, 0, 0], 'box', 'entrance-frame');
    add([0, 2.92, 6.79], [2.66, 0.14, 0.18], 'oakDark', [0, 0, 0], 'box', 'entrance-frame');
  }

  // Stylized wooden vertical wainscot battens (matching Image 1)
  if (style === 'stylized') {
    backSpans.forEach(([a, b]) => {
      for (let x = a + 0.24; x < b - 0.12; x += 0.48) {
        add([x, 0.51, -6.82], [0.045, 0.92, 0.06], 'oakDark', [0, 0, 0], 'box', 'wainscot-batten');
      }
    });
    for (let z = -6.75; z <= 6.75; z += 0.48) {
      add([-7.82, 0.51, z], [0.06, 0.92, 0.045], 'oakDark', [0, 0, 0], 'box', 'wainscot-batten');
      add([7.82, 0.51, z], [0.06, 0.92, 0.045], 'oakDark', [0, 0, 0], 'box', 'wainscot-batten');
    }
    if (!flags.hideFrontWall) {
      for (const [a, b] of [[-8, -1.2], [1.2, 8]] as [number, number][]) {
        for (let x = a + 0.24; x < b - 0.12; x += 0.48) {
          add([x, 0.51, 6.82], [0.045, 0.92, 0.06], 'oakDark', [0, 0, 0], 'box', 'wainscot-batten');
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // HEAVY PERIMETER TIMBER POSTS, KNEE BRACES & IRON CROSS BRACKETS
  // (Center hall stays 100% open!)
  // ---------------------------------------------------------------------------

  const sidePostZ = [-6.55, -1.55, 1.55, 6.55];
  sidePostZ.forEach((z) => {
    add([-7.56, 2, z], [0.36, 4, 0.36], 'oakDark', [0, 0, 0], 'box', 'perimeter-post');
    if (style === 'stone') {
      add([-7.56, 0.17, z], [0.46, 0.34, 0.46], 'iron', [0, 0, 0], 'box', 'post-iron-shoe');
    }
    // Diagonal timber knee braces under wall-head beam
    addBeam(
      new THREE.Vector3(-7.56, 2.95, z),
      new THREE.Vector3(-7.56, 3.72, z + (z < 0 ? 0.85 : -0.85)),
      0.18,
      'oakDark',
      0.22,
      'knee-brace',
    );
    // Forged iron cross bracket on side posts (signature detail from both images!)
    if (z === -1.55 || z === 1.55) {
      add([-7.34, 3.78, z], [0.06, 0.58, 0.18], 'iron', [0, 0, 0], 'box', 'iron-cross');
      add([-7.34, 3.78, z], [0.06, 0.18, 0.58], 'iron', [0, 0, 0], 'box', 'iron-cross');
    }
  });

  // Right-wall perimeter posts clear of the stair flight
  [-6.55, 6.55].forEach((z) => {
    add([7.56, 2, z], [0.34, 4, 0.34], 'oakDark', [0, 0, 0], 'box', 'perimeter-post');
    if (style === 'stone') {
      add([7.56, 0.17, z], [0.44, 0.34, 0.44], 'iron', [0, 0, 0], 'box', 'post-iron-shoe');
    }
  });

  // Back wall perimeter posts flanking the WC, flat bar wall, and kitchen doorway
  [-7.56, -2.92, 1.42, 7.56].forEach((x) => {
    add([x, 2, -6.68], [0.34, 4, 0.34], 'oakDark', [0, 0, 0], 'box', 'perimeter-post');
    if (style === 'stone') {
      add([x, 0.17, -6.68], [0.44, 0.34, 0.44], 'iron', [0, 0, 0], 'box', 'post-iron-shoe');
    }
  });

  // Back balcony supporting knee braces (matching the wooden arch-feel braces in both references!)
  [-2.92, 1.42].forEach((x) => {
    addBeam(
      new THREE.Vector3(x, 2.95, -6.62),
      new THREE.Vector3(x, 3.85, -5.05),
      0.2,
      'oakDark',
      0.22,
      'balcony-brace',
    );
  });

  // Wall-head beams
  add([0, 3.78, -6.58], [16, 0.34, 0.36], 'oakDark', [0, 0, 0], 'box', 'wall-beam');
  add([-7.54, 3.78, 0], [0.36, 0.34, 14], 'oakDark', [0, 0, 0], 'box', 'wall-beam');
  add([7.54, 3.78, -4.25], [0.36, 0.34, 5.5], 'oakDark', [0, 0, 0], 'box', 'wall-beam');
  add([7.54, 3.78, 6.25], [0.36, 0.34, 1.5], 'oakDark', [0, 0, 0], 'box', 'wall-beam');
  if (!flags.hideFrontWall) {
    add([0, 3.78, 6.58], [16, 0.34, 0.36], 'oakDark', [0, 0, 0], 'box', 'wall-beam');
  }

  // ---------------------------------------------------------------------------
  // UPPER FLOOR: WALLS, 5 BEDROOM DOORWAYS, 2 LEFT WINDOWS, BALCONY & STAIRCASE
  // ---------------------------------------------------------------------------

  if (!flags.hideUpperFloor) {
    // Upper back wall (Y = 4..7.6) with 3 framed open bedroom doorways
    const upperBackDoorCentres = [-4.5, 0, 4.3];
    const upperDoorWidth = 1.6;
    const upperBackSpans: [number, number][] = [
      [-8, upperBackDoorCentres[0] - upperDoorWidth / 2],
      [upperBackDoorCentres[0] + upperDoorWidth / 2, upperBackDoorCentres[1] - upperDoorWidth / 2],
      [upperBackDoorCentres[1] + upperDoorWidth / 2, upperBackDoorCentres[2] - upperDoorWidth / 2],
      [upperBackDoorCentres[2] + upperDoorWidth / 2, 8],
    ];
    upperBackSpans.forEach(([a, b]) => addWallX(a, b, -7, 4, 7.6, 'plaster', 0.3, 'upper-back-wall'));
    upperBackDoorCentres.forEach((x) => {
      addWallX(x - upperDoorWidth / 2, x + upperDoorWidth / 2, -7, 6.6, 7.6, 'plaster', 0.3, 'upper-back-wall');
      add([x - upperDoorWidth / 2 - 0.06, 5.3, -6.78], [0.13, 2.6, 0.18], 'oakDark', [0, 0, 0], 'box', 'upper-door-frame');
      add([x + upperDoorWidth / 2 + 0.06, 5.3, -6.78], [0.13, 2.6, 0.18], 'oakDark', [0, 0, 0], 'box', 'upper-door-frame');
      add([x, 6.63, -6.78], [upperDoorWidth + 0.25, 0.14, 0.18], 'oakDark', [0, 0, 0], 'box', 'upper-door-frame');
      // Dark bedroom depth strictly BEHIND back wall (z < -7) with solid floor
      add([x, 5.28, -7.62], [upperDoorWidth - 0.1, 2.56, 0.08], 'shadow', [0, 0, 0], 'box', 'upper-back-recess');
      add([x, 3.96, -7.32], [upperDoorWidth, 0.08, 0.68], 'oakDark', [0, 0, 0], 'box', 'upper-back-recess');
      add([x - upperDoorWidth / 2 + 0.05, 5.3, -7.32], [0.08, 2.56, 0.64], 'oakDark', [0, 0, 0], 'box', 'upper-back-recess');
      add([x + upperDoorWidth / 2 - 0.05, 5.3, -7.32], [0.08, 2.56, 0.64], 'oakDark', [0, 0, 0], 'box', 'upper-back-recess');
      add([x, 6.56, -7.32], [upperDoorWidth, 0.08, 0.64], 'oakDark', [0, 0, 0], 'box', 'upper-back-recess');
    });

    // Upper right wall (X = +8) with 2 framed open bedroom doorways opening onto the rear gallery
    const upperRightDoorCentres = [-5.5, -3.4];
    const upperRightSpans: [number, number][] = [
      [-7, upperRightDoorCentres[0] - upperDoorWidth / 2],
      [upperRightDoorCentres[0] + upperDoorWidth / 2, upperRightDoorCentres[1] - upperDoorWidth / 2],
      [upperRightDoorCentres[1] + upperDoorWidth / 2, 7],
    ];
    upperRightSpans.forEach(([a, b]) => addWallZ(8, a, b, 4, 7.6, 'plaster', 0.3, 'upper-right-wall'));
    upperRightDoorCentres.forEach((z) => {
      addWallZ(8, z - upperDoorWidth / 2, z + upperDoorWidth / 2, 6.6, 7.6, 'plaster', 0.3, 'upper-right-wall');
      add([7.78, 5.3, z - upperDoorWidth / 2 - 0.06], [0.18, 2.6, 0.13], 'oakDark', [0, 0, 0], 'box', 'upper-door-frame');
      add([7.78, 5.3, z + upperDoorWidth / 2 + 0.06], [0.18, 2.6, 0.13], 'oakDark', [0, 0, 0], 'box', 'upper-door-frame');
      add([7.78, 6.63, z], [0.18, 0.14, upperDoorWidth + 0.25], 'oakDark', [0, 0, 0], 'box', 'upper-door-frame');
      // FIX #1: Dark bedroom recess strictly BEHIND right wall (x > +8.0, never poking inside balcony!)
      add([8.62, 5.28, z], [0.08, 2.52, upperDoorWidth - 0.1], 'shadow', [0, 0, 0], 'box', 'upper-right-recess');
      add([8.32, 5.3, z - upperDoorWidth / 2 + 0.05], [0.64, 2.56, 0.08], 'oakDark', [0, 0, 0], 'box', 'upper-right-recess');
      add([8.32, 5.3, z + upperDoorWidth / 2 - 0.05], [0.64, 2.56, 0.08], 'oakDark', [0, 0, 0], 'box', 'upper-right-recess');
      add([8.32, 6.56, z], [0.64, 0.08, upperDoorWidth], 'oakDark', [0, 0, 0], 'box', 'upper-right-recess');
    });

    // Upper left wall (X = -8): 2 sunlit rectangular window cutouts (Y = 4.95..6.9)
    addWallZ(-8, -7, -4.5, 4, 7.6, 'plaster', 0.3, 'upper-left-wall');
    addWallZ(-8, -2.5, 2.5, 4, 7.6, 'plaster', 0.3, 'upper-left-wall');
    addWallZ(-8, 4.5, 7, 4, 7.6, 'plaster', 0.3, 'upper-left-wall');
    [-3.5, 3.5].forEach((z) => {
      addWallZ(-8, z - 1, z + 1, 4, 4.95, 'plaster', 0.3, 'upper-left-wall');
      addWallZ(-8, z - 1, z + 1, 6.9, 7.6, 'plaster', 0.3, 'upper-left-wall');
      add([-7.79, 5.925, z - 0.98], [0.2, 1.95, 0.14], 'oakDark', [0, 0, 0], 'box', 'upper-window-frame');
      add([-7.79, 5.925, z + 0.98], [0.2, 1.95, 0.14], 'oakDark', [0, 0, 0], 'box', 'upper-window-frame');
      add([-7.79, 4.98, z], [0.26, 0.14, 2.12], 'oakDark', [0, 0, 0], 'box', 'upper-window-frame');
      add([-7.79, 6.91, z], [0.22, 0.14, 2.12], 'oakDark', [0, 0, 0], 'box', 'upper-window-frame');
    });
    // Stylized upper-left timber band beneath windows (matching Image 1)
    if (style === 'stylized') {
      add([-7.81, 4.46, 0], [0.12, 0.9, 14], 'lowerWall', [0, 0, 0], 'box', 'upper-left-wainscot');
      add([-7.78, 4.92, 0], [0.14, 0.11, 14], 'oakDark', [0, 0, 0], 'box', 'upper-left-rail');
    }

    if (!flags.hideFrontWall) {
      addWallX(-8, 8, 7, 4, 7.6, 'plaster', 0.3, 'upper-front-wall');
    }

    // Upper-level perimeter posts & eave braces
    sidePostZ.forEach((z) => {
      add([-7.56, 5.8, z], [0.36, 3.6, 0.36], 'oakDark', [0, 0, 0], 'box', 'upper-post');
      addBeam(
        new THREE.Vector3(-7.56, 6.68, z),
        new THREE.Vector3(-6.48, 7.52, z),
        0.2,
        'oakDark',
        0.2,
        'upper-brace',
      );
    });
    [-6.65, -4.45, -2.35, 0.1, 3.4, 6.55].forEach((z) => {
      add([7.56, 5.8, z], [0.36, 3.6, 0.36], 'oakDark', [0, 0, 0], 'box', 'upper-post');
      addBeam(
        new THREE.Vector3(7.56, 6.68, z),
        new THREE.Vector3(6.48, 7.52, z),
        0.2,
        'oakDark',
        0.2,
        'upper-brace',
      );
    });

    // Upper back posts framing the 3 bedrooms
    [-2.25, 2.15].forEach((x) => {
      add([x, 5.8, -6.68], [0.3, 3.6, 0.3], 'oakDark', [0, 0, 0], 'box', 'upper-back-post');
    });

    // -------------------------------------------------------------------------
    // BACK + RIGHT BALCONY DECK (cleanly stops at z = -1.5 for stairwell!)
    // -------------------------------------------------------------------------

    add([0, 3.88, -5.9], [16, 0.24, 2.2], 'oakDark', [0, 0, 0], 'box', 'balcony-deck');
    add([6.9, 3.88, -4.25], [2.2, 0.24, 5.5], 'oakDark', [0, 0, 0], 'box', 'balcony-deck');

    for (let z = -6.92; z <= -4.92; z += 0.28) {
      add([0, 4.006, z], [15.92, 0.012, 0.25], 'oak', [0, 0, 0], 'box', 'balcony-plank');
    }
    for (let x = 5.92; x <= 7.88; x += 0.28) {
      add([x, 4.006, -4.25], [0.25, 0.012, 5.42], 'oak', [0, 0, 0], 'box', 'balcony-plank');
    }

    // Back balcony guardrail & newel posts
    const backRailZ = -4.78;
    const backRailLength = 13.4;
    const backRailCentreX = -1.0;
    add([backRailCentreX, 4.91, backRailZ], [backRailLength, 0.16, 0.18], 'oakDark', [0, 0, 0], 'box', 'balcony-rail');
    add([backRailCentreX, 4.16, backRailZ], [backRailLength, 0.14, 0.16], 'oakDark', [0, 0, 0], 'box', 'balcony-rail');
    [-2.25, 2.15, 5.65].forEach((x) => {
      add([x, 4.54, backRailZ], [0.24, 1.02, 0.24], 'oakDark', [0, 0, 0], 'box', 'balcony-newel');
    });
    for (let x = -7.3; x <= 5.4; x += 0.44) {
      add([x, 4.54, backRailZ], [0.09, 0.72, 0.09], 'oak', [0, 0, 0], 'box', 'balcony-baluster');
    }

    // Right balcony guardrail (strictly z = -4.78 .. -1.5, ending cleanly at top of stairs!)
    const rightRailX = 5.65;
    add([rightRailX, 4.91, -3.14], [0.18, 0.16, 3.28], 'oakDark', [0, 0, 0], 'box', 'balcony-rail');
    add([rightRailX, 4.16, -3.14], [0.16, 0.14, 3.28], 'oakDark', [0, 0, 0], 'box', 'balcony-rail');
    for (let z = -4.4; z <= -1.8; z += 0.44) {
      add([rightRailX, 4.54, z], [0.09, 0.72, 0.09], 'oak', [0, 0, 0], 'box', 'balcony-baluster');
    }

    // Thick balcony fascia beams & forged-iron plates
    add([backRailCentreX, 3.94, backRailZ], [13.55, 0.34, 0.28], 'oakDark', [0, 0, 0], 'box', 'balcony-fascia');
    add([rightRailX, 3.94, -3.14], [0.28, 0.34, 3.4], 'oakDark', [0, 0, 0], 'box', 'balcony-fascia');

    // Iron plates on balcony fascia (FIX #3: strictly inside z <= -1.5, ZERO floating plates!)
    const backPlates = [-2.25, 2.15];
    backPlates.forEach((x) => {
      addIronPlate(
        [x, 3.95, backRailZ + 0.16],
        [0.52, 0.34, 0.07],
        [
          [x - 0.16, 3.95, backRailZ + 0.205],
          [x + 0.16, 3.95, backRailZ + 0.205],
        ],
        'balcony-iron-plate',
      );
    });
    if (style === 'stone') {
      [-4.1, -2.1].forEach((z) => {
        addIronPlate(
          [rightRailX - 0.16, 3.95, z],
          [0.07, 0.34, 0.46],
          [
            [rightRailX - 0.205, 3.95, z - 0.13],
            [rightRailX - 0.205, 3.95, z + 0.13],
          ],
          'right-balcony-iron-plate',
        );
      });
    }

    // -------------------------------------------------------------------------
    // RIGHT-WALL STRAIGHT STAIRCASE: front-right bottom -> back-right 2F landing
    // -------------------------------------------------------------------------

    const stepCount = 16;
    const stairStartZ = 5.5;
    const stairEndZ = -1.5;
    const stairRun = stairStartZ - stairEndZ;
    const treadDepth = stairRun / stepCount;
    const stairWidth = 2.2;
    const stairLeftX = 5.65;
    const stairRightX = 7.72;
    const stairCentreX = 6.7;

    for (let i = 0; i < stepCount; i++) {
      const riseY = ((i + 1) / stepCount) * 4;
      const z = stairStartZ - (i + 0.5) * treadDepth;
      add([stairCentreX, riseY - 0.065, z], [stairWidth, 0.13, treadDepth * 0.96], 'oak', [0, 0, 0], 'box', 'stair-tread');
      add([stairCentreX, riseY - 0.11, z + treadDepth * 0.44], [stairWidth, 0.045, 0.055], 'oakDark', [0, 0, 0], 'box', 'stair-nosing');
    }

    // Solid enclosed stair underside triangle feel via heavy sloped stringers
    addBeam(
      new THREE.Vector3(stairLeftX, 0.02, stairStartZ + 0.18),
      new THREE.Vector3(stairLeftX, 4.02, stairEndZ - 0.18),
      0.24,
      'oakDark',
      0.32,
      'stair-stringer',
    );
    addBeam(
      new THREE.Vector3(stairRightX, 0.02, stairStartZ + 0.18),
      new THREE.Vector3(stairRightX, 4.02, stairEndZ - 0.18),
      0.24,
      'oakDark',
      0.32,
      'stair-stringer',
    );

    // Parallel wooden handrails
    addBeam(
      new THREE.Vector3(stairLeftX, 0.98, stairStartZ),
      new THREE.Vector3(stairLeftX, 4.94, stairEndZ),
      0.16,
      'oakDark',
      0.18,
      'stair-handrail',
    );
    addBeam(
      new THREE.Vector3(stairRightX, 0.98, stairStartZ),
      new THREE.Vector3(stairRightX, 4.94, stairEndZ),
      0.16,
      'oakDark',
      0.18,
      'stair-handrail',
    );

    for (let i = 0; i < stepCount; i++) {
      const t = (i + 0.5) / stepCount;
      const z = stairStartZ - t * stairRun;
      const treadY = t * 4;
      add([stairLeftX, treadY + 0.54, z], [0.085, 0.82, 0.085], 'oak', [0, 0, 0], 'box', 'stair-baluster');
      add([stairRightX, treadY + 0.54, z], [0.085, 0.82, 0.085], 'oak', [0, 0, 0], 'box', 'stair-baluster');
    }

    // Bottom and top newel posts with heavy forged iron footplates
    [stairLeftX, stairRightX].forEach((x) => {
      const w = x === stairRightX ? 0.28 : 0.36;
      add([x, 0.66, stairStartZ], [w, 1.32, 0.36], 'oakDark', [0, 0, 0], 'box', 'stair-newel');
      add([x, 0.17, stairStartZ], [w + 0.1, 0.34, 0.46], 'iron', [0, 0, 0], 'box', 'stair-iron-collar');
      add([x, 4.54, stairEndZ], [w, 1.08, 0.34], 'oakDark', [0, 0, 0], 'box', 'stair-newel');
    });
    addIronPlate(
      [stairLeftX, 0.18, stairStartZ + 0.21],
      [0.44, 0.34, 0.06],
      [
        [stairLeftX - 0.13, 0.18, stairStartZ + 0.25],
        [stairLeftX + 0.13, 0.18, stairStartZ + 0.25],
      ],
      'stair-iron-collar',
    );
  }

  // ---------------------------------------------------------------------------
  // EXPOSED PITCHED TIMBER ROOF, TRUSSES & FORGED IRON T-BRACKETS
  // ---------------------------------------------------------------------------

  if (!flags.hideRoof) {
    const roofPitch = Math.atan2(3, 8);
    const rafterLength = Math.sqrt(8 * 8 + 3 * 3);

    // Two pitched planked roof planes rising cleanly to ridge at X = 0, Y = 10.6
    add([-4, 9.1, 0], [rafterLength, 0.16, 14.3], 'oak', [0, 0, roofPitch], 'box', 'roof-slope-left');
    add([4, 9.1, 0], [rafterLength, 0.16, 14.3], 'oak', [0, 0, -roofPitch], 'box', 'roof-slope-right');
    add([0, 10.48, 0], [0.42, 0.42, 14.3], 'oakDark', [0, 0, 0], 'box', 'roof-ridge');

    // Five exposed heavy oak trusses with diagonal braces & forged iron T-plates
    const trussZ = [-6.2, -3.1, 0, 3.1, 6.2];
    trussZ.forEach((z) => {
      addBeam(new THREE.Vector3(-8, 7.6, z), new THREE.Vector3(0, 10.6, z), 0.3, 'oakDark', 0.3, 'roof-rafter');
      addBeam(new THREE.Vector3(0, 10.6, z), new THREE.Vector3(8, 7.6, z), 0.3, 'oakDark', 0.3, 'roof-rafter');
      add([0, 7.72, z], [16, 0.32, 0.32], 'oakDark', [0, 0, 0], 'box', 'roof-tie-beam');

      // King post & diagonal truss struts
      add([0, 9.1, z], [0.26, 2.7, 0.26], 'oakDark', [0, 0, 0], 'box', 'roof-kingpost');
      addBeam(new THREE.Vector3(-4.1, 9.05, z), new THREE.Vector3(-0.15, 7.82, z), 0.2, 'oakDark', 0.2, 'roof-strut');
      addBeam(new THREE.Vector3(4.1, 9.05, z), new THREE.Vector3(0.15, 7.82, z), 0.2, 'oakDark', 0.2, 'roof-strut');

      // Iron T-plate at center tie-beam junction (signature detail from both images!)
      addIronPlate(
        [0, 7.78, z + 0.18],
        [0.64, 0.24, 0.06],
        [
          [-0.22, 7.78, z + 0.22],
          [0.22, 7.78, z + 0.22],
        ],
        'roof-iron-plate',
      );
      addIronPlate(
        [0, 8.05, z + 0.18],
        [0.24, 0.42, 0.06],
        [[0, 8.15, z + 0.22]],
        'roof-iron-plate',
      );
    });

    // Long horizontal purlins
    add([-4.2, 9.05, 0], [0.24, 0.24, 14.2], 'oakDark', [0, 0, 0], 'box', 'roof-purlin');
    add([4.2, 9.05, 0], [0.24, 0.24, 14.2], 'oakDark', [0, 0, 0], 'box', 'roof-purlin');
    add([0, 7.72, -6.8], [16, 0.26, 0.26], 'oakDark', [0, 0, 0], 'box', 'roof-purlin');
    if (!flags.hideFrontWall) {
      add([0, 7.72, 6.8], [16, 0.26, 0.26], 'oakDark', [0, 0, 0], 'box', 'roof-purlin');
    }
  }

  return items;
}

/**
 * Pure helper returning all flat anchor items for optional visual inspection markers.
 */
export function getAllTavernAnchors(): TavernAnchor[] {
  return [
    TAVERN_ANCHORS.entranceDoor,
    TAVERN_ANCHORS.centerFlatBackWall,
    TAVERN_ANCHORS.barCounterAnchor,
    TAVERN_ANCHORS.wcDoorway,
    TAVERN_ANCHORS.kitchenDoorway,
    TAVERN_ANCHORS.staircaseBottom,
    TAVERN_ANCHORS.staircaseTop,
    TAVERN_ANCHORS.dmExpandedTableCenter,
    ...TAVERN_ANCHORS.leftHallTables,
    ...TAVERN_ANCHORS.upperBedroomDoors,
  ];
}
