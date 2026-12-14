import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

/**
 * Misty Realms RPG — unified tavern architecture file.
 * Contains shared world-space anchors and both hot-swappable shells.
 * 1 unit = 1 meter. Ground floor surface = Y 0. Hall center = (0,0,0).
 *
 * Usage:
 *   <TavernShellStylized hideRoof={false} />
 *   <TavernShellStonePBR hideRoof={false} />
 *
 * The shell intentionally contains no furniture, doors, glass, lights,
 * bar, barrels, tables, chairs, or gameplay props.
 */

export type Vec3 = readonly [number, number, number];
export type Euler3 = readonly [number, number, number];
export interface TavernAnchor {
  position: Vec3;
  rotation: Euler3;
}

export const TAVERN_DIMENSIONS = {
  width: 16,
  depth: 14,
  halfWidth: 8,
  halfDepth: 7,
  groundY: 0,
  groundCeilingY: 4,
  balconyY: 4,
  upperFloorTopY: 7.6,
  roofPeakY: 10.6,
  roofEaveY: 7.6,
  wallThickness: 0.3,
  entranceWidth: 2.4,
  entranceHeight: 2.9,
  wcWidth: 1.6,
  wcHeight: 2.6,
  kitchenWidth: 1.8,
  kitchenHeight: 2.6,
  staircaseWidth: 2.2,
  staircaseHeight: 4,
} as const;

export const TAVERN_ANCHORS = {
  entranceDoor: { position: [0, 0, 7], rotation: [0, 0, 0] },
  centerFlatBackWall: { position: [0, 2, -7], rotation: [0, 0, 0] },
  barCounterAnchor: { position: [0, 0, -6.35], rotation: [0, 0, 0] },
  wcDoorway: { position: [-3.8, 0, -7], rotation: [0, 0, 0] },
  kitchenDoorway: { position: [2.4, 0, -7], rotation: [0, 0, 0] },
  staircaseBottom: { position: [6.7, 0, 5.5], rotation: [0, 0, 0] },
  staircaseTop: { position: [6.7, 4, -1.5], rotation: [0, 0, 0] },
  upperBedroomDoors: [
    { position: [-4.5, 4, -7], rotation: [0, 0, 0] },
    { position: [0, 4, -7], rotation: [0, 0, 0] },
    { position: [4.3, 4, -7], rotation: [0, 0, 0] },
    { position: [8, 4, -3.5], rotation: [0, Math.PI / 2, 0] },
    { position: [8, 4, 1.5], rotation: [0, Math.PI / 2, 0] },
  ] satisfies TavernAnchor[],
  leftHallTables: [
    { position: [-5.1, 0, -2.7], rotation: [0, 0, 0] },
    { position: [-5.1, 0, 0], rotation: [0, 0, 0] },
    { position: [-5.1, 0, 2.7], rotation: [0, 0, 0] },
  ] satisfies TavernAnchor[],
  dmExpandedTableCenter: { position: [0, 0, 0], rotation: [0, 0, 0] },
} satisfies Record<string, TavernAnchor | TavernAnchor[]>;

export interface TavernShellProps {
  hideRoof?: boolean;
  hideUpperFloor?: boolean;
  hideFrontWall?: boolean;
  receiveShadow?: boolean;
}

type Style = "stylized" | "stone";
type BoxSpec = {
  p: [number, number, number];
  s: [number, number, number];
  r?: [number, number, number];
  material: THREE.Material;
  castShadow?: boolean;
};
type MaterialSet = {
  floor: THREE.MeshStandardMaterial;
  oak: THREE.MeshStandardMaterial;
  darkOak: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  masonry: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
};

// Deterministic procedural canvas maps; no external image or texture URLs.
function makeCanvasTexture(kind: "wood" | "plaster" | "stone", style: Style) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create procedural tavern texture canvas.");

  if (kind === "wood") {
    ctx.fillStyle = style === "stylized" ? "#805536" : "#563923";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 96; i++) {
      const y = i * (512 / 96);
      ctx.strokeStyle = i % 5 === 0 ? "rgba(28,17,10,0.55)" : "rgba(207,157,103,0.22)";
      ctx.lineWidth = i % 5 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(130, y + Math.sin(i * 1.7) * 5, 350, y + Math.cos(i) * 4, 512, y + Math.sin(i * 0.7) * 3);
      ctx.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const x = (i * 83 + 37) % 512;
      const y = (i * 137 + 61) % 512;
      ctx.strokeStyle = "rgba(24,15,9,0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 10 + (i % 4) * 2, 3 + (i % 3), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Small dark nail marks in the plank grain.
    for (let i = 0; i < 44; i++) {
      const x = (i * 97 + 29) % 512;
      const y = (i * 59 + 17) % 512;
      ctx.fillStyle = "rgba(20,17,14,0.5)";
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "stone") {
    ctx.fillStyle = "#74695c";
    ctx.fillRect(0, 0, 512, 512);
    const colors = ["#887b6b", "#655c52", "#998a76", "#75695d", "#a0917d"];
    const rowH = 64;
    for (let row = 0; row < 8; row++) {
      let x = row % 2 ? -58 : 0;
      let col = 0;
      while (x < 512) {
        const w = 95 + ((row * 31 + col * 47) % 65);
        const y = row * rowH;
        ctx.fillStyle = colors[(row * 3 + col * 2) % colors.length];
        ctx.fillRect(x + 3, y + 3, w - 6, rowH - 6);
        ctx.strokeStyle = "rgba(35,29,23,0.7)";
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 3, y + 3, w - 6, rowH - 6);
        ctx.strokeStyle = "rgba(230,213,188,0.18)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 9, y + 9);
        ctx.lineTo(x + w - 12, y + 9);
        ctx.stroke();
        x += w;
        col++;
      }
    }
  } else {
    ctx.fillStyle = style === "stylized" ? "#b9a58a" : "#a99b83";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1900; i++) {
      const x = (i * 73 + 19) % 512;
      const y = (i * 131 + 43) % 512;
      ctx.fillStyle = i % 2 ? "rgba(245,226,194,0.13)" : "rgba(55,42,29,0.09)";
      ctx.fillRect(x, y, 2 + (i % 4), 2 + (i % 3));
    }
    if (style === "stone") {
      for (let i = 0; i < 30; i++) {
        const x = (i * 71 + 23) % 512;
        const y = (i * 113 + 7) % 512;
        ctx.strokeStyle = "rgba(60,45,31,0.2)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 5, y + 11);
        ctx.lineTo(x + 1, y + 23);
        ctx.stroke();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function createMaterials(style: Style): { materials: MaterialSet; textures: THREE.Texture[] } {
  const wood = makeCanvasTexture("wood", style);
  const plaster = makeCanvasTexture("plaster", style);
  const stone = makeCanvasTexture("stone", style);
  const stylized = style === "stylized";
  const materials: MaterialSet = {
    floor: new THREE.MeshStandardMaterial({ map: wood, color: "#ffffff", roughness: stylized ? 0.9 : 0.84 }),
    oak: new THREE.MeshStandardMaterial({ map: wood, color: stylized ? "#ffffff" : "#e4d0b5", roughness: stylized ? 0.9 : 0.82 }),
    darkOak: new THREE.MeshStandardMaterial({ map: wood, color: stylized ? "#56371f" : "#49301e", roughness: 0.92 }),
    plaster: new THREE.MeshStandardMaterial({ map: plaster, color: "#ffffff", roughness: 0.96 }),
    masonry: new THREE.MeshStandardMaterial({ map: stone, color: "#ffffff", roughness: 0.98 }),
    iron: new THREE.MeshStandardMaterial({ color: stylized ? "#48423b" : "#494640", roughness: 0.72, metalness: stylized ? 0.35 : 0.78 }),
    dark: new THREE.MeshStandardMaterial({ color: "#171613", roughness: 1 }),
  };
  return { materials, textures: [wood, plaster, stone] };
}

function buildShell(style: Style, props: Required<TavernShellProps>, m: MaterialSet): BoxSpec[] {
  const boxes: BoxSpec[] = [];
  const add = (p: [number, number, number], s: [number, number, number], material: THREE.Material, r?: [number, number, number]) => {
    boxes.push({ p, s, material, r });
  };

  // Ground floor slab.
  add([0, -0.12, 0], [16, 0.24, 14], m.floor);

  // Back wall: lower sections preserve the WC and kitchen openings.
  const backSpans: [number, number][] = [[-8, -4.6], [-3, 1.5], [3.3, 8]];
  backSpans.forEach(([a, b]) => {
    add([(a + b) / 2, 2, -7], [b - a, 4, 0.3], m.plaster);
    add([(a + b) / 2, 0.52, -6.81], [b - a, 1.04, 0.16], style === "stone" ? m.masonry : m.oak);
  });
  // Solid, flat upper back-wall band; no recess or counter ledge.
  add([0, 3.3, -7], [16, 1.4, 0.3], m.plaster);

  // Two open, timber-framed back doorways.
  [[-3.8, 1.6], [2.4, 1.8]].forEach(([x, w]) => {
    add([x - w / 2 - 0.07, 1.3, -6.78], [0.14, 2.6, 0.18], m.darkOak);
    add([x + w / 2 + 0.07, 1.3, -6.78], [0.14, 2.6, 0.18], m.darkOak);
    add([x, 2.67, -6.78], [w + 0.28, 0.14, 0.18], m.darkOak);
  });

  // Left wall: two ground-floor window openings at Z +/-3.5.
  [[-7, -4.55], [-2.45, 2.45], [4.55, 7]].forEach(([a, b]) => {
    add([-8, 2, (a + b) / 2], [0.3, 4, b - a], m.plaster);
  });
  add([-7.81, 0.52, 0], [0.16, 1.04, 14], style === "stone" ? m.masonry : m.oak);
  [-3.5, 3.5].forEach(z => {
    add([-7.78, 1.45, z - 1.05], [0.22, 2.0, 0.14], m.darkOak);
    add([-7.78, 1.45, z + 1.05], [0.22, 2.0, 0.14], m.darkOak);
    add([-7.78, 2.42, z], [0.22, 0.14, 2.24], m.darkOak);
    add([-7.78, 0.48, z], [0.22, 0.14, 2.24], m.darkOak);
  });

  // Right ground wall and lower finish.
  add([8, 2, 0], [0.3, 4, 14], m.plaster);
  add([7.81, 0.52, 0], [0.16, 1.04, 14], style === "stone" ? m.masonry : m.oak);

  // Front entrance wall: 2.4m clear opening, no door or glass.
  if (!props.hideFrontWall) {
    add([-4.7, 2, 7], [6.6, 4, 0.3], m.plaster);
    add([4.7, 2, 7], [6.6, 4, 0.3], m.plaster);
    add([-4.7, 0.52, 6.81], [6.6, 1.04, 0.16], style === "stone" ? m.masonry : m.oak);
    add([4.7, 0.52, 6.81], [6.6, 1.04, 0.16], style === "stone" ? m.masonry : m.oak);
    add([0, 3.45, 7], [2.4, 1.1, 0.3], m.plaster);
    add([-1.3, 1.45, 6.78], [0.14, 2.9, 0.18], m.darkOak);
    add([1.3, 1.45, 6.78], [0.14, 2.9, 0.18], m.darkOak);
    add([0, 2.9, 6.78], [2.68, 0.14, 0.18], m.darkOak);
  }

  // Floorboard seams are represented by shallow, repeated boards.
  for (let z = -6.7; z <= 6.7; z += 0.42) add([0, 0.015, z], [15.8, 0.035, 0.39], m.floor);

  // Heavy ground-floor timber posts and beams.
  [-7.7, -4, 0, 4, 7.7].forEach(x => [-6.7, 0, 6.7].forEach(z => {
    add([x, 2, z], [0.34, 4, 0.34], m.darkOak);
    if (style === "stone") add([x, 0.16, z], [0.46, 0.32, 0.46], m.iron);
  }));
  [-6.7, 6.7].forEach(z => add([0, 3.65, z], [16, 0.34, 0.34], m.darkOak));

  // Upper level, U-shaped back/right balcony and bedroom openings.
  if (!props.hideUpperFloor) {
    add([0, 4, -6.05], [16, 0.28, 1.9], m.oak);
    add([7.05, 4, 0], [1.9, 0.28, 14], m.oak);

    const upperBackSpans: [number, number][] = [[-8, -5.25], [-3.75, -1.25], [0.25, 3.05], [4.55, 8]];
    upperBackSpans.forEach(([a, b]) => add([(a + b) / 2, 5.8, -7], [b - a, 3.6, 0.3], m.plaster));
    const upperRightSpans: [number, number][] = [[-7, -4.65], [-2.35, 0.65], [2.95, 7]];
    upperRightSpans.forEach(([a, b]) => add([8, 5.8, (a + b) / 2], [0.3, 3.6, b - a], m.plaster));

    // Three recessed bedroom openings on the back and two on the right.
    [-4.5, 0, 4.3].forEach(x => {
      add([x, 5.25, -6.84], [1.25, 2.45, 0.08], m.dark);
      add([x - 0.72, 5.25, -6.72], [0.14, 2.5, 0.16], m.darkOak);
      add([x + 0.72, 5.25, -6.72], [0.14, 2.5, 0.16], m.darkOak);
      add([x, 6.53, -6.72], [1.58, 0.14, 0.16], m.darkOak);
    });
    [-3.5, 1.5].forEach(z => {
      add([7.84, 5.25, z], [0.08, 2.45, 1.25], m.dark);
      add([7.72, 5.25, z - 0.72], [0.16, 2.5, 0.14], m.darkOak);
      add([7.72, 5.25, z + 0.72], [0.16, 2.5, 0.14], m.darkOak);
      add([7.72, 6.53, z], [0.16, 0.14, 1.58], m.darkOak);
    });

    // Upper-left wall windows; openings remain empty.
    [[-7, -4.55], [-2.45, 2.45], [4.55, 7]].forEach(([a, b]) => {
      add([-8, 5.8, (a + b) / 2], [0.3, 3.6, b - a], m.plaster);
    });
    [-3.5, 3.5].forEach(z => {
      add([-7.78, 5.8, z - 1.05], [0.22, 1.8, 0.14], m.darkOak);
      add([-7.78, 5.8, z + 1.05], [0.22, 1.8, 0.14], m.darkOak);
      add([-7.78, 6.7, z], [0.22, 0.14, 2.24], m.darkOak);
      add([-7.78, 4.9, z], [0.22, 0.14, 2.24], m.darkOak);
    });

    // Balcony railing and evenly spaced balusters.
    add([0, 4.86, -5.15], [16, 0.18, 0.18], m.darkOak);
    add([7, 4.86, 0], [0.18, 0.18, 14], m.darkOak);
    for (let x = -7.8; x <= 7.8; x += 0.48) add([x, 4.45, -5.15], [0.09, 0.82, 0.09], m.oak);
    for (let z = -6.7; z <= 6.7; z += 0.48) add([7, 4.45, z], [0.09, 0.82, 0.09], m.oak);
    add([0, 4, -5.15], [16, 0.28, 0.28], m.darkOak);
    add([7, 4, 0], [0.28, 0.28, 14], m.darkOak);

    // Iron balcony corner plates in the PBR variant.
    if (style === "stone") {
      [[-7, -5.15], [7, -5.15], [7, -6.5], [7, 6.5]].forEach(([x, z]) => {
        add([x, 3.68, z], [0.48, 0.12, 0.12], m.iron);
      });
    }
  }

  // Right-wall straight staircase: front-right bottom to back-right top.
  if (!props.hideUpperFloor) {
    const steps = 16;
    const startZ = 5.5;
    const endZ = -1.5;
    const stepDepth = (startZ - endZ) / steps;
    for (let i = 0; i < steps; i++) {
      const y = ((i + 1) / steps) * 4;
      const z = startZ - i * stepDepth - stepDepth / 2;
      add([6.7, y - 0.11, z], [2.1, 0.22, stepDepth * 0.94], m.oak);
    }
    const slope = Math.atan2(4, 7);
    // These long members are aligned along the staircase run.
    add([5.65, 2, 2], [0.24, 0.24, 8.15], m.darkOak, [slope, 0, 0]);
    add([7.75, 2, 2], [0.24, 0.24, 8.15], m.darkOak, [slope, 0, 0]);
    add([5.65, 2.55, 2], [0.16, 0.18, 8.15], m.darkOak, [slope, 0, 0]);
    add([7.75, 2.55, 2], [0.16, 0.18, 8.15], m.darkOak, [slope, 0, 0]);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = 0.45 + t * 4;
      const z = startZ - t * 7;
      add([5.65, y, z], [0.09, 0.65, 0.09], m.oak);
      add([7.75, y, z], [0.09, 0.65, 0.09], m.oak);
    }
    add([5.65, 0.65, 5.5], [0.36, 1.3, 0.36], m.darkOak);
    add([5.65, 0.16, 5.5], [0.48, 0.32, 0.48], m.iron);
  }

  // Exposed pitched roof, planked underside, ridge, rafters and tie beams.
  if (!props.hideRoof) {
    const pitch = Math.atan2(3, 8);
    add([-4, 9.1, 0], [8.95, 0.22, 14.4], m.oak, [0, 0, -pitch]);
    add([4, 9.1, 0], [8.95, 0.22, 14.4], m.oak, [0, 0, pitch]);
    add([0, 10.5, 0], [0.45, 0.45, 14.4], m.darkOak);
    [-6, -3, 0, 3, 6].forEach(z => {
      add([0, 7.9, z], [16, 0.3, 0.3], m.darkOak);
      add([-4, 9.1, z], [8.9, 0.32, 0.32], m.darkOak, [0, 0, -pitch]);
      add([4, 9.1, z], [8.9, 0.32, 0.32], m.darkOak, [0, 0, pitch]);
      add([0, 8.02, z - 0.18], [0.5, 0.55, 0.07], m.iron);
    });
    [-5, 0, 5].forEach(z => {
      add([-3.8, 8.8, z], [4.5, 0.18, 0.18], m.darkOak, [0, 0, Math.PI / 4]);
      add([3.8, 8.8, z], [4.5, 0.18, 0.18], m.darkOak, [0, 0, -Math.PI / 4]);
    });
  }

  return boxes;
}

function TavernShell({ style, hideRoof = false, hideUpperFloor = false, hideFrontWall = false, receiveShadow = true }: TavernShellProps & { style: Style }) {
  const boxGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const resources = useMemo(() => createMaterials(style), [style]);
  const props = { hideRoof, hideUpperFloor, hideFrontWall, receiveShadow };
  const boxes = useMemo(() => buildShell(style, props, resources.materials), [style, hideRoof, hideUpperFloor, hideFrontWall, receiveShadow, resources]);

  useEffect(() => {
    return () => {
      boxGeometry.dispose();
      Object.values(resources.materials).forEach(material => material.dispose());
      resources.textures.forEach(texture => texture.dispose());
    };
  }, [boxGeometry, resources]);

  return (
    <group name={style === "stylized" ? "TavernShellStylized" : "TavernShellStonePBR"}>
      {boxes.map((box, index) => (
        <mesh
          key={index}
          geometry={boxGeometry}
          material={box.material}
          position={box.p}
          rotation={box.r ?? [0, 0, 0]}
          scale={box.s}
          castShadow={box.castShadow ?? true}
          receiveShadow={receiveShadow}
        />
      ))}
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
