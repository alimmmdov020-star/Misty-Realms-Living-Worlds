import { useCallback, useEffect, useState } from 'react';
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
 * Clean, modular `.glb` furniture & props layer calibrated to the exact millimeter bounds of
 * `timber_lobby_master.glb`:
 * - Main Hall interior: X = [-7.25, +7.25], Z = [-5.16, +9.71], floor top Y = 0.000
 * - Center Back Wall under 2F Gallery (between Door_Room_01 X=-3.29 and Door_Room_02 X=+3.29): Z = -5.16
 * - Left Wall Stone Chimney & Fireplace Slot: X = -6.72, Z = +2.05 (Z = +1.14 .. +2.96)
 * - Right Wall Staircase: X = +4.85 .. +7.20, Z = -2.96 .. +3.12 (kept 100% clear)
 * - 2nd Floor Gallery floor top: Y = 3.60, Z = [-5.16, -2.63]
 */
export const TAVERN_GLB_SLOTS: readonly TavernGlbSlot[] = [
  // --- 1. UNDER-GALLERY CENTER BAR (Between Door_Room_01 & Door_Room_02, back wall Z = -5.16) ---
  {
    id: 'bar-counter',
    url: './models/tavern_bar_counter.glb',
    position: [-0.20, 0, -3.65],
    rotation: [0, 0, 0],
    targetHeightMeters: 1.14,
  },
  {
    id: 'backbar-bottle-shelf',
    url: './models/tavern_backbar_shelf.glb',
    position: [-0.20, 1.12, -4.96],
    rotation: [0, 0, 0],
    targetWidthMeters: 2.85,
  },
  {
    id: 'bar-tankard-left',
    url: './models/ale_tankard.glb',
    position: [-0.82, 1.14, -3.56],
    rotation: [0, 0.55, 0],
    targetHeightMeters: 0.23,
  },
  {
    id: 'bar-tankard-right',
    url: './models/ale_tankard.glb',
    position: [0.22, 1.14, -3.60],
    rotation: [0, -0.8, 0],
    targetHeightMeters: 0.23,
  },
  {
    id: 'bar-candlestick',
    url: './models/tavern_candlestick.glb',
    position: [0.76, 1.14, -3.58],
    rotation: [0, 0.3, 0],
    targetHeightMeters: 0.28,
  },

  // --- 2. COMMANDING DM THRONE (Beside Table 2, leaving L-Bar 100% unobstructed) ---
  {
    id: 'dm-throne',
    url: './models/tavern_dm_throne.glb',
    position: [-1.92, 0, 0.65],
    rotation: [0, 0.54, 0],
    targetHeightMeters: 1.76,
  },

  // --- 3. DEDICATED HEARTH SLOT (Aligned flush with Chimney at X = -6.42..-8.23, Z = +1.14..+2.96) ---
  {
    id: 'hearth-fireplace',
    url: './models/tavern_fireplace.glb',
    position: [-6.65, 0, 2.05],
    rotation: [0, Math.PI / 2, 0],
    targetHeightMeters: 3.12,
  },
  {
    id: 'crate-hearth-south',
    url: './models/wooden_crate.glb',
    position: [-6.75, 0, 4.15],
    rotation: [0, 0.22, 0],
    targetHeightMeters: 0.80,
  },
  {
    id: 'barrel-hearth-north',
    url: './models/wooden_barrel.glb',
    position: [-6.72, 0, -0.75],
    rotation: [0, 0.5, 0],
    targetHeightMeters: 0.92,
  },

  // --- 4. CLEAN HALL CORNERS (Barrels, Armor Stand, Weapon Rack & Chests — Zero Door/Stair Overlap) ---
  {
    id: 'barrel-back-left-a',
    url: './models/wooden_barrel.glb',
    position: [-6.65, 0, -4.45],
    rotation: [0, 0.35, 0],
    targetHeightMeters: 0.94,
  },
  {
    id: 'barrel-back-left-b',
    url: './models/wooden_barrel.glb',
    position: [-5.78, 0, -4.60],
    rotation: [0, -0.25, 0],
    targetHeightMeters: 0.94,
  },
  {
    id: 'barrel-back-left-top',
    url: './models/wooden_barrel.glb',
    position: [-6.22, 0.93, -4.52],
    rotation: [0, 0.85, 0],
    targetHeightMeters: 0.88,
  },
  {
    id: 'knight-armor-stand',
    url: './models/tavern_armor_stand.glb',
    position: [5.85, 0, -4.55],
    rotation: [0, -0.38, 0],
    targetHeightMeters: 1.90,
  },
  {
    id: 'chest-under-gallery',
    url: './models/wooden_chest.glb',
    position: [6.55, 0, -3.65],
    rotation: [0, -Math.PI / 2, 0],
    targetHeightMeters: 0.68,
  },
  {
    id: 'weapon-rack-front-left',
    url: './models/tavern_weapon_rack.glb',
    position: [-5.85, 0, 9.05],
    rotation: [0, Math.PI, 0],
    targetHeightMeters: 1.52,
  },
  {
    id: 'chest-front-right',
    url: './models/wooden_chest.glb',
    position: [5.95, 0, 9.05],
    rotation: [0, Math.PI, 0],
    targetHeightMeters: 0.68,
  },

  // --- 5. FORGED-IRON WALL LANTERNS ON ACTUAL WALLS & GALLERY ---
  {
    id: 'lantern-bar-left',
    url: './models/tavern_wall_lantern.glb',
    position: [-2.45, 2.22, -4.98],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.56,
  },
  {
    id: 'lantern-bar-right',
    url: './models/tavern_wall_lantern.glb',
    position: [2.45, 2.22, -4.98],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.56,
  },
  {
    id: 'lantern-hearth-north',
    url: './models/tavern_wall_lantern.glb',
    position: [-7.12, 2.30, 0.45],
    rotation: [0, Math.PI / 2, 0],
    targetHeightMeters: 0.56,
  },
  {
    id: 'lantern-hearth-south',
    url: './models/tavern_wall_lantern.glb',
    position: [-7.12, 2.30, 3.65],
    rotation: [0, Math.PI / 2, 0],
    targetHeightMeters: 0.56,
  },
  {
    id: 'lantern-stair-wall',
    url: './models/tavern_wall_lantern.glb',
    position: [7.12, 2.75, 1.45],
    rotation: [0, -Math.PI / 2, 0],
    targetHeightMeters: 0.56,
  },
  {
    id: 'lantern-2f-gallery-left',
    url: './models/tavern_wall_lantern.glb',
    position: [-2.05, 5.15, -4.98],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.54,
  },
  {
    id: 'lantern-2f-gallery-right',
    url: './models/tavern_wall_lantern.glb',
    position: [2.05, 5.15, -4.98],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.54,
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
