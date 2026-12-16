import { useCallback, useEffect, useState } from 'react';
import { TAVERN_ANCHORS } from './tavernShellSpec';
import { AssetModelLoader } from './AssetModelLoader';

export interface TavernGlbSlot {
  id: string;
  url: string;
  position: [number, number, number];
  rotation: [number, number, number];
  targetHeightMeters?: number;
  targetWidthMeters?: number;
  recolorTint?: string;
}

/**
 * Separate, modular `.glb` furniture & decorative props layer arranged inside
 * `tavern_lobby_interior_shell.glb` (16m x 14m, floor Y = 0.000).
 * Every table, chair, bar counter, shelf, throne, fireplace, barrel, chest, lantern,
 * and candlestick remains an independent `.glb` placement so future layout edits stay effortless.
 * (Note: The 3 interactive gameplay tables + their chairs & table props are rendered inside
 * TableOneStoryCards, TableTwoFigurineMap, and TableThreeWizardWorld for hover/click physics.)
 */
export const TAVERN_GLB_SLOTS: readonly TavernGlbSlot[] = [
  // --- 1. CENTER FLAT BACK WALL: L-Bar Counter + Glowing 3-Tier Bottle Shelf + Bar Stools/Tankards ---
  {
    id: 'bar-counter',
    url: './models/tavern_bar_counter.glb',
    position: [TAVERN_ANCHORS.barCounterAnchor.position[0], 0, -5.35],
    rotation: [0, 0, 0],
    targetHeightMeters: 1.14,
  },
  {
    id: 'backbar-bottle-shelf',
    url: './models/tavern_backbar_shelf.glb',
    position: [-0.75, 1.12, -6.64],
    rotation: [0, 0, 0],
    targetWidthMeters: 2.85,
  },
  {
    id: 'bar-tankard-left',
    url: './models/ale_tankard.glb',
    position: [-1.32, 1.14, -5.26],
    rotation: [0, 0.55, 0],
    targetHeightMeters: 0.23,
  },
  {
    id: 'bar-tankard-right',
    url: './models/ale_tankard.glb',
    position: [-0.15, 1.14, -5.30],
    rotation: [0, -0.8, 0],
    targetHeightMeters: 0.23,
  },
  {
    id: 'bar-candlestick',
    url: './models/tavern_candlestick.glb',
    position: [0.38, 1.14, -5.28],
    rotation: [0, 0.3, 0],
    targetHeightMeters: 0.28,
  },

  // --- 2. COMMANDING DM THRONE (Positioned cleanly beside Table 2 so L-Bar stays 100% unobstructed!) ---
  {
    id: 'dm-throne',
    url: './models/tavern_dm_throne.glb',
    position: [-1.68, 0, -0.58],
    rotation: [0, 0.56, 0],
    targetHeightMeters: 1.76,
  },

  // --- 3. LEFT HEARTH ALCOVE: Stone Fireplace + Hearth Barrels, Crates & Mantel Props ---
  {
    id: 'hearth-fireplace',
    url: './models/tavern_fireplace.glb',
    position: [-7.12, 0, -0.40],
    rotation: [0, Math.PI / 2, 0],
    targetHeightMeters: 3.12,
  },
  {
    id: 'barrel-back-left-a',
    url: './models/wooden_barrel.glb',
    position: [-6.95, 0, -5.95],
    rotation: [0, 0.35, 0],
    targetHeightMeters: 0.94,
  },
  {
    id: 'barrel-back-left-b',
    url: './models/wooden_barrel.glb',
    position: [-6.05, 0, -6.12],
    rotation: [0, -0.25, 0],
    targetHeightMeters: 0.94,
  },
  {
    id: 'barrel-back-left-top',
    url: './models/wooden_barrel.glb',
    position: [-6.52, 0.93, -6.05],
    rotation: [0, 0.85, 0],
    targetHeightMeters: 0.88,
  },
  {
    id: 'crate-hearth-south',
    url: './models/wooden_crate.glb',
    position: [-7.05, 0, 2.35],
    rotation: [0, 0.22, 0],
    targetHeightMeters: 0.82,
  },
  {
    id: 'barrel-hearth-south',
    url: './models/wooden_barrel.glb',
    position: [-7.02, 0, -2.55],
    rotation: [0, 0.5, 0],
    targetHeightMeters: 0.92,
  },

  // --- 4. ADVENTURER HALL ACCENTS (Knight Armor, Weapon Rack, Treasure Chests & 2F Props) ---
  {
    id: 'knight-armor-stand',
    url: './models/tavern_armor_stand.glb',
    position: [4.55, 0, -6.08],
    rotation: [0, -0.32, 0],
    targetHeightMeters: 1.90,
  },
  {
    id: 'weapon-rack-front-left',
    url: './models/tavern_weapon_rack.glb',
    position: [-6.45, 0, 6.08],
    rotation: [0, Math.PI - 0.18, 0],
    targetHeightMeters: 1.52,
  },
  {
    id: 'chest-under-gallery',
    url: './models/wooden_chest.glb',
    position: [5.05, 0, -4.65],
    rotation: [0, -Math.PI / 2, 0],
    targetHeightMeters: 0.68,
  },
  {
    id: 'chest-upper-balcony',
    url: './models/wooden_chest.glb',
    position: [-2.15, 4.02, -5.95],
    rotation: [0, 0.08, 0],
    targetHeightMeters: 0.66,
  },

  // --- 5. FORGED-IRON WALL SCONCE LANTERNS MOUNTED ON TIMBER POSTS ---
  {
    id: 'lantern-bar-left',
    url: './models/tavern_wall_lantern.glb',
    position: [-2.95, 2.24, -6.38],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.58,
  },
  {
    id: 'lantern-bar-right',
    url: './models/tavern_wall_lantern.glb',
    position: [1.45, 2.24, -6.38],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.58,
  },
  {
    id: 'lantern-hearth-north',
    url: './models/tavern_wall_lantern.glb',
    position: [-7.28, 2.26, -2.05],
    rotation: [0, Math.PI / 2, 0],
    targetHeightMeters: 0.58,
  },
  {
    id: 'lantern-hearth-south',
    url: './models/tavern_wall_lantern.glb',
    position: [-7.28, 2.26, 1.25],
    rotation: [0, Math.PI / 2, 0],
    targetHeightMeters: 0.58,
  },
  {
    id: 'lantern-stair-post',
    url: './models/tavern_wall_lantern.glb',
    position: [7.32, 2.30, 2.00],
    rotation: [0, -Math.PI / 2, 0],
    targetHeightMeters: 0.58,
  },
  {
    id: 'lantern-2f-back-left',
    url: './models/tavern_wall_lantern.glb',
    position: [-2.25, 5.42, -6.48],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.56,
  },
  {
    id: 'lantern-2f-back-right',
    url: './models/tavern_wall_lantern.glb',
    position: [2.15, 5.42, -6.48],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.56,
  },
  {
    id: 'lantern-2f-stair-wall',
    url: './models/tavern_wall_lantern.glb',
    position: [7.32, 5.42, 0.55],
    rotation: [0, -Math.PI / 2, 0],
    targetHeightMeters: 0.56,
  },
];

export function TavernGlbPropsLayer({
  hideUpperFloor = false,
  onLoadedCountChange,
}: {
  hideUpperFloor?: boolean;
  onLoadedCountChange?: (loadedCount: number, totalSlots: number) => void;
}) {
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});

  const handleStatus = useCallback((slotId: string, loaded: boolean) => {
    setLoadedMap((prev) => {
      if (prev[slotId] === loaded) return prev;
      return { ...prev, [slotId]: loaded };
    });
  }, []);

  useEffect(() => {
    const count = Object.values(loadedMap).filter(Boolean).length;
    onLoadedCountChange?.(count, TAVERN_GLB_SLOTS.length);
  }, [loadedMap, onLoadedCountChange]);

  return (
    <group name="TavernMeshyGlbProps">
      {TAVERN_GLB_SLOTS.filter((slot) => !(hideUpperFloor && slot.position[1] >= 3.5)).map(
        (slot) => (
          <AssetModelLoader
            key={slot.id}
            url={slot.url}
            position={slot.position}
            rotation={slot.rotation}
            targetHeightMeters={slot.targetHeightMeters}
            targetWidthMeters={slot.targetWidthMeters}
            recolorTint={slot.recolorTint}
            onLoadedStatusChange={(loaded) => handleStatus(slot.id, loaded)}
          />
        )
      )}
    </group>
  );
}
