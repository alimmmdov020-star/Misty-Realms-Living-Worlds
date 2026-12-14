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
 * Exact 1:1 bindings between TAVERN_ANCHORS (tavernShellSpec.ts) and user's Meshy .glb models
 * in `public/models/`. The instant any .glb lands in `public/models/`, it automatically appears
 * grounded at Y = 0 and scaled to real-world meters inside the 3D Tavern!
 */
export const TAVERN_GLB_SLOTS: readonly TavernGlbSlot[] = [
  {
    id: 'bar-counter',
    url: './models/tavern_bar_counter.glb',
    position: [
      TAVERN_ANCHORS.barCounterAnchor.position[0],
      0,
      TAVERN_ANCHORS.barCounterAnchor.position[2],
    ],
    rotation: [0, 0, 0],
    targetHeightMeters: 1.15,
  },
  {
    id: 'table-1-round',
    url: './models/tavern_table_round.glb',
    position: [
      TAVERN_ANCHORS.leftHallTables[0].position[0],
      0,
      TAVERN_ANCHORS.leftHallTables[0].position[2],
    ],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.82,
  },
  {
    id: 'table-2-long',
    url: './models/tavern_table_long.glb',
    position: [
      TAVERN_ANCHORS.leftHallTables[1].position[0],
      0,
      TAVERN_ANCHORS.leftHallTables[1].position[2],
    ],
    rotation: [0, Math.PI / 2, 0],
    targetHeightMeters: 0.84,
  },
  {
    id: 'table-3-round',
    url: './models/tavern_table_round.glb',
    position: [
      TAVERN_ANCHORS.leftHallTables[2].position[0],
      0,
      TAVERN_ANCHORS.leftHallTables[2].position[2],
    ],
    rotation: [0, 0.5, 0],
    targetHeightMeters: 0.82,
  },
  {
    id: 'chair-t1-a',
    url: './models/tavern_chair.glb',
    position: [
      TAVERN_ANCHORS.leftHallTables[0].position[0] + 1.15,
      0,
      TAVERN_ANCHORS.leftHallTables[0].position[2],
    ],
    rotation: [0, -Math.PI / 2, 0],
    targetHeightMeters: 0.96,
  },
  {
    id: 'chair-t1-b',
    url: './models/tavern_chair.glb',
    position: [
      TAVERN_ANCHORS.leftHallTables[0].position[0] - 1.15,
      0,
      TAVERN_ANCHORS.leftHallTables[0].position[2],
    ],
    rotation: [0, Math.PI / 2, 0],
    targetHeightMeters: 0.96,
  },
  {
    id: 'dm-throne',
    url: './models/tavern_dm_throne.glb',
    position: [
      TAVERN_ANCHORS.dmExpandedTableCenter.position[0],
      0,
      TAVERN_ANCHORS.dmExpandedTableCenter.position[2] - 2.1,
    ],
    rotation: [0, 0, 0],
    targetHeightMeters: 1.75,
  },
  {
    id: 'fireplace',
    url: './models/tavern_fireplace.glb',
    position: [6.4, 0, -6.1],
    rotation: [0, 0, 0],
    targetHeightMeters: 3.1,
  },
  {
    id: 'barrel-bar-left',
    url: './models/wooden_barrel.glb',
    position: [-6.6, 0, -5.8],
    rotation: [0, 0.4, 0],
    targetHeightMeters: 0.95,
  },
  {
    id: 'crate-corner',
    url: './models/wooden_crate.glb',
    position: [-6.7, 0, 5.4],
    rotation: [0, 0.2, 0],
    targetHeightMeters: 0.85,
  },
  {
    id: 'chest-upper-room',
    url: './models/wooden_chest.glb',
    position: [-4.5, 4.0, -5.8],
    rotation: [0, 0, 0],
    targetHeightMeters: 0.68,
  },
  {
    id: 'tankard-table-1',
    url: './models/ale_tankard.glb',
    position: [
      TAVERN_ANCHORS.leftHallTables[0].position[0] + 0.25,
      0.82,
      TAVERN_ANCHORS.leftHallTables[0].position[2] - 0.15,
    ],
    rotation: [0, 0.7, 0],
    targetHeightMeters: 0.22,
  },
  {
    id: 'bed-upper-room',
    url: './models/tavern_bed.glb',
    position: [0.0, 4.0, -5.9],
    rotation: [0, Math.PI / 2, 0],
    targetHeightMeters: 1.05,
    recolorTint: '#9b2c2c',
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
