import { create } from 'zustand';
import { GameModeId } from './useLandingStore';

export type TavernDoorId =
  | 'Door_Entry_L'
  | 'Door_Entry_R'
  | 'Door_Room_01'
  | 'Door_Room_02'
  | 'Door_Room_03'
  | 'Door_Room_04'
  | 'Door_Room_05';

export const TAVERN_DOOR_HINGE_SIGN: Record<TavernDoorId, 1 | -1> = {
  // Left-hinged doors swing inward (-Z) with positive +Y rotation (+86 deg)
  Door_Entry_L: 1,
  Door_Room_01: 1,
  Door_Room_03: 1,
  Door_Room_04: 1,
  // Right-hinged doors swing inward (-Z) with negative -Y rotation (-86 deg)
  Door_Entry_R: -1,
  Door_Room_02: -1,
  Door_Room_05: -1,
};

export interface TavernPlacedItem {
  id: string;
  url: string;
  labelAz: string;
  labelEn: string;
  position: [number, number, number];
  rotationY: number;
  targetHeightMeters: number;
  /** Optional gameplay table binding so clicking this table in Play Mode zooms in & shows table info */
  tableMode?: GameModeId;
}

export interface AddableCatalogEntry {
  key: string;
  url: string;
  labelAz: string;
  labelEn: string;
  targetHeightMeters: number;
  defaultY?: number;
}

export const ADDABLE_TAVERN_CATALOG: readonly AddableCatalogEntry[] = [
  { key: 'round-table', url: './models/tavern_table_round.glb', labelAz: 'Dairəvi Stol', labelEn: 'Round Table', targetHeightMeters: 0.84 },
  { key: 'long-table', url: './models/tavern_table_long.glb', labelAz: 'Uzun Stol', labelEn: 'Long Table', targetHeightMeters: 0.86 },
  { key: 'chair', url: './models/tavern_chair.glb', labelAz: 'Taxta Stul', labelEn: 'Wooden Chair', targetHeightMeters: 0.96 },
  { key: 'dm-throne', url: './models/tavern_dm_throne.glb', labelAz: 'DM Taxtı', labelEn: 'DM Throne', targetHeightMeters: 1.72 },
  { key: 'bar-counter', url: './models/tavern_bar_counter.glb', labelAz: 'L-Bar Stolu', labelEn: 'L-Bar Counter', targetHeightMeters: 1.14 },
  { key: 'fireplace', url: './models/tavern_fireplace.glb', labelAz: 'Daş Kamin', labelEn: 'Stone Fireplace', targetHeightMeters: 3.05 },
  { key: 'bed', url: './models/tavern_bed.glb', labelAz: 'Yataq (Çarpayı)', labelEn: 'Tavern Bed', targetHeightMeters: 1.05 },
  { key: 'barrel', url: './models/wooden_barrel.glb', labelAz: 'Çəllək', labelEn: 'Wooden Barrel', targetHeightMeters: 0.94 },
  { key: 'crate', url: './models/wooden_crate.glb', labelAz: 'Taxta Yeşik', labelEn: 'Wooden Crate', targetHeightMeters: 0.82 },
  { key: 'chest', url: './models/wooden_chest.glb', labelAz: 'Sandıq', labelEn: 'Treasure Chest', targetHeightMeters: 0.68 },
  { key: 'tankard', url: './models/ale_tankard.glb', labelAz: 'Pivə Parçı', labelEn: 'Ale Tankard', targetHeightMeters: 0.22, defaultY: 0.84 },
  { key: 'chandelier', url: './models/tavern_iron_chandelier.glb', labelAz: 'Dəmir Çilçıraq', labelEn: 'Iron Chandelier', targetHeightMeters: 2.20, defaultY: 5.18 },
  { key: 'wall-lantern', url: './models/tavern_wall_lantern.glb', labelAz: 'Divar Fənəri', labelEn: 'Wall Lantern', targetHeightMeters: 0.56, defaultY: 2.25 },
  { key: 'backbar-shelf', url: './models/tavern_backbar_shelf.glb', labelAz: 'İçki Rəfi', labelEn: 'Bottle Shelf', targetHeightMeters: 1.65, defaultY: 1.12 },
  { key: 'armor-stand', url: './models/tavern_armor_stand.glb', labelAz: 'Cəngavər Zirehi', labelEn: 'Armor Stand', targetHeightMeters: 1.90 },
  { key: 'weapon-rack', url: './models/tavern_weapon_rack.glb', labelAz: 'Silah Stendi', labelEn: 'Weapon Rack', targetHeightMeters: 1.52 },
  { key: 'gold-chest', url: './models/external/prop_treasure_chest_gold.glb', labelAz: 'Qızıl Sandıq', labelEn: 'Gold Loot Chest', targetHeightMeters: 0.74 },
  { key: 'spellbook', url: './models/external/prop_spellbook_leather_tome.glb', labelAz: 'Dəri Sehr Kitabı', labelEn: 'Leather Spellbook', targetHeightMeters: 0.14, defaultY: 0.84 },
  { key: 'chalice', url: './models/external/prop_jeweled_chalice.glb', labelAz: 'Zümrüd Qədəh', labelEn: 'Jeweled Chalice', targetHeightMeters: 0.20, defaultY: 0.84 },
  { key: 'scroll', url: './models/external/prop_ancient_scroll.glb', labelAz: 'Qədim Parşömen', labelEn: 'Ancient Scroll', targetHeightMeters: 0.11, defaultY: 0.84 },
  { key: 'hourglass', url: './models/external/prop_tabletop_hourglass.glb', labelAz: 'Qum Saatı', labelEn: 'Turn Hourglass', targetHeightMeters: 0.23, defaultY: 0.84 },
  { key: 'potion', url: './models/external/prop_purple_potion_flask.glb', labelAz: 'İksir Şüşəsi', labelEn: 'Potion Flask', targetHeightMeters: 0.18, defaultY: 0.84 },
  { key: 'crystals', url: './models/external/prop_arcane_crystals.glb', labelAz: 'Sehrli Kristallar', labelEn: 'Arcane Crystals', targetHeightMeters: 0.20, defaultY: 0.84 },
  { key: 'fig-knight', url: './models/external/fig_knight_miniature.glb', labelAz: 'Cəngavər Fiquru', labelEn: 'Knight Miniature', targetHeightMeters: 0.27, defaultY: 0.86 },
  { key: 'fig-wizard', url: './models/external/fig_wizard_miniature.glb', labelAz: 'Sehrbaz Fiquru', labelEn: 'Wizard Miniature', targetHeightMeters: 0.27, defaultY: 0.86 },
  { key: 'fig-dragon', url: './models/external/fig_dragon_miniature.glb', labelAz: 'Əjdaha Fiquru', labelEn: 'Dragon Miniature', targetHeightMeters: 0.34, defaultY: 0.86 },
];

const STORAGE_KEY = 'misty_realms_timber_lobby_layout_v1';

/**
 * Clean, zero-clutter default furniture arrangement inside `timber_lobby_master.glb`:
 * - Zero procedural shapes, zero temporary miniature boards — pure authentic `.glb` furniture.
 * - Every table, chair, bar, fireplace, barrel, chest, bed, and lantern can be dragged, rotated, or deleted!
 */
export const DEFAULT_TAVERN_ITEMS: TavernPlacedItem[] = [
  // --- Hearth & Bar & Chandelier ---
  {
    id: 'fireplace',
    url: './models/tavern_fireplace.glb',
    labelAz: 'Daş Kamin',
    labelEn: 'Stone Fireplace',
    position: [-6.82, 0, 2.05],
    rotationY: Math.PI / 2,
    targetHeightMeters: 3.05,
  },
  {
    id: 'bar-counter',
    url: './models/tavern_bar_counter.glb',
    labelAz: 'L-Bar Stolu',
    labelEn: 'L-Bar Counter',
    position: [0.0, 0, -3.72],
    rotationY: 0,
    targetHeightMeters: 1.14,
  },
  {
    id: 'bar-tankard-1',
    url: './models/ale_tankard.glb',
    labelAz: 'Bar Parçı 1',
    labelEn: 'Bar Tankard 1',
    position: [-0.55, 1.14, -3.62],
    rotationY: 0.5,
    targetHeightMeters: 0.22,
  },
  {
    id: 'bar-tankard-2',
    url: './models/ale_tankard.glb',
    labelAz: 'Bar Parçı 2',
    labelEn: 'Bar Tankard 2',
    position: [0.35, 1.14, -3.65],
    rotationY: -0.7,
    targetHeightMeters: 0.22,
  },
  {
    id: 'chandelier',
    url: './models/tavern_iron_chandelier.glb',
    labelAz: 'Dəmir Çilçıraq',
    labelEn: 'Iron Chandelier',
    position: [0.0, 5.18, 1.35],
    rotationY: 0,
    targetHeightMeters: 2.20,
  },

  // --- Table 01 (Fireside Round Oak Table + 4 Movable Chairs) ---
  {
    id: 'table-1',
    url: './models/tavern_table_round.glb',
    labelAz: '1-ci Stol (Hekayə və Kartlar)',
    labelEn: 'Table 01 (Story & Cards)',
    position: [-3.65, 0, 3.20],
    rotationY: 0,
    targetHeightMeters: 0.84,
    tableMode: 'story-cards',
  },
  { id: 't1-chair-n', url: './models/tavern_chair.glb', labelAz: 'Stul (1-ci Stol)', labelEn: 'Chair (Table 1)', position: [-3.65, 0, 2.08], rotationY: 0, targetHeightMeters: 0.96 },
  { id: 't1-chair-s', url: './models/tavern_chair.glb', labelAz: 'Stul (1-ci Stol)', labelEn: 'Chair (Table 1)', position: [-3.65, 0, 4.32], rotationY: Math.PI, targetHeightMeters: 0.96 },
  { id: 't1-chair-w', url: './models/tavern_chair.glb', labelAz: 'Stul (1-ci Stol)', labelEn: 'Chair (Table 1)', position: [-4.77, 0, 3.20], rotationY: Math.PI / 2, targetHeightMeters: 0.96 },
  { id: 't1-chair-e', url: './models/tavern_chair.glb', labelAz: 'Stul (1-ci Stol)', labelEn: 'Chair (Table 1)', position: [-2.53, 0, 3.20], rotationY: -Math.PI / 2, targetHeightMeters: 0.96 },

  // --- Table 02 (Center Long Oak Table + DM Throne + 4 Movable Chairs) ---
  {
    id: 'table-2',
    url: './models/tavern_table_long.glb',
    labelAz: '2-ci Stol (3D Taktiki Masa)',
    labelEn: 'Table 02 (3D Battle Table)',
    position: [-0.05, 0, 1.05],
    rotationY: 0,
    targetHeightMeters: 0.86,
    tableMode: 'figurine-map',
  },
  {
    id: 'dm-throne',
    url: './models/tavern_dm_throne.glb',
    labelAz: 'DM Taxtı',
    labelEn: 'DM Throne',
    position: [-1.72, 0, 1.05],
    rotationY: Math.PI / 2,
    targetHeightMeters: 1.72,
  },
  { id: 't2-chair-1', url: './models/tavern_chair.glb', labelAz: 'Stul (2-ci Stol)', labelEn: 'Chair (Table 2)', position: [-0.62, 0, 0.08], rotationY: 0, targetHeightMeters: 0.96 },
  { id: 't2-chair-2', url: './models/tavern_chair.glb', labelAz: 'Stul (2-ci Stol)', labelEn: 'Chair (Table 2)', position: [0.52, 0, 0.08], rotationY: 0, targetHeightMeters: 0.96 },
  { id: 't2-chair-3', url: './models/tavern_chair.glb', labelAz: 'Stul (2-ci Stol)', labelEn: 'Chair (Table 2)', position: [-0.62, 0, 2.02], rotationY: Math.PI, targetHeightMeters: 0.96 },
  { id: 't2-chair-4', url: './models/tavern_chair.glb', labelAz: 'Stul (2-ci Stol)', labelEn: 'Chair (Table 2)', position: [0.52, 0, 2.02], rotationY: Math.PI, targetHeightMeters: 0.96 },

  // --- Table 03 (Front-Right Round Oak Table + 3 Movable Chairs + Leather Spellbook) ---
  {
    id: 'table-3',
    url: './models/tavern_table_round.glb',
    labelAz: '3-cü Stol (Canlı Dünya)',
    labelEn: 'Table 03 (Living World)',
    position: [3.05, 0, 4.35],
    rotationY: 0,
    targetHeightMeters: 0.84,
    tableMode: 'living-world',
  },
  { id: 't3-chair-n', url: './models/tavern_chair.glb', labelAz: 'Stul (3-cü Stol)', labelEn: 'Chair (Table 3)', position: [3.05, 0, 3.23], rotationY: 0, targetHeightMeters: 0.96 },
  { id: 't3-chair-s', url: './models/tavern_chair.glb', labelAz: 'Stul (3-cü Stol)', labelEn: 'Chair (Table 3)', position: [3.05, 0, 5.47], rotationY: Math.PI, targetHeightMeters: 0.96 },
  { id: 't3-chair-e', url: './models/tavern_chair.glb', labelAz: 'Stul (3-cü Stol)', labelEn: 'Chair (Table 3)', position: [4.17, 0, 4.35], rotationY: -Math.PI / 2, targetHeightMeters: 0.96 },
  { id: 't3-tome', url: './models/external/prop_spellbook_leather_tome.glb', labelAz: 'Dəri Sehr Kitabı', labelEn: 'Leather Spellbook', position: [3.08, 0.84, 4.32], rotationY: -0.45, targetHeightMeters: 0.13 },

  // --- Clean Hall Corner Props & Furnished Guest Rooms Behind Openable Doors ---
  { id: 'barrel-nw-1', url: './models/wooden_barrel.glb', labelAz: 'Çəllək', labelEn: 'Barrel', position: [-6.65, 0, -4.45], rotationY: 0.35, targetHeightMeters: 0.94 },
  { id: 'barrel-nw-2', url: './models/wooden_barrel.glb', labelAz: 'Çəllək', labelEn: 'Barrel', position: [-5.78, 0, -4.55], rotationY: -0.25, targetHeightMeters: 0.94 },
  { id: 'armor-ne', url: './models/tavern_armor_stand.glb', labelAz: 'Cəngavər Zirehi', labelEn: 'Armor Stand', position: [6.15, 0, -4.45], rotationY: -0.42, targetHeightMeters: 1.90 },
  { id: 'chest-ne', url: './models/wooden_chest.glb', labelAz: 'Sandıq', labelEn: 'Treasure Chest', position: [6.55, 0, -3.45], rotationY: -Math.PI / 2, targetHeightMeters: 0.68 },
  { id: 'weapon-rack-sw', url: './models/tavern_weapon_rack.glb', labelAz: 'Silah Stendi', labelEn: 'Weapon Rack', position: [-5.65, 0, 9.05], rotationY: Math.PI, targetHeightMeters: 1.52 },
  { id: 'room1-bed', url: './models/tavern_bed.glb', labelAz: 'Yataq (Otaq 1)', labelEn: 'Bed (Room 1)', position: [-6.05, 0, -8.35], rotationY: 0, targetHeightMeters: 1.05 },
  { id: 'room2-bed', url: './models/tavern_bed.glb', labelAz: 'Yataq (Otaq 2)', labelEn: 'Bed (Room 2)', position: [6.05, 0, -8.35], rotationY: 0, targetHeightMeters: 1.05 },
  { id: 'room3-bed', url: './models/tavern_bed.glb', labelAz: 'Yataq (2F Otaq 3)', labelEn: 'Bed (2F Room 3)', position: [-5.95, 3.60, -8.35], rotationY: 0, targetHeightMeters: 1.05 },
  { id: 'room4-bed', url: './models/tavern_bed.glb', labelAz: 'Yataq (2F Otaq 4)', labelEn: 'Bed (2F Room 4)', position: [0.0, 3.60, -8.35], rotationY: 0, targetHeightMeters: 1.05 },
  { id: 'room5-bed', url: './models/tavern_bed.glb', labelAz: 'Yataq (2F Otaq 5)', labelEn: 'Bed (2F Room 5)', position: [5.95, 3.60, -8.35], rotationY: 0, targetHeightMeters: 1.05 },
];

function loadSavedItems(): TavernPlacedItem[] {
  if (typeof window === 'undefined') return DEFAULT_TAVERN_ITEMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TAVERN_ITEMS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return DEFAULT_TAVERN_ITEMS;
}

function persistItems(items: TavernPlacedItem[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

interface TavernLayoutState {
  items: TavernPlacedItem[];
  editMode: boolean;
  selectedItemId: string | null;
  hoveredItemId: string | null;
  isDraggingItem: boolean;
  showAddCatalog: boolean;
  openDoors: Record<TavernDoorId, boolean>;
  setEditMode: (edit: boolean) => void;
  selectItem: (id: string | null) => void;
  setHoveredItem: (id: string | null) => void;
  setIsDraggingItem: (dragging: boolean) => void;
  setShowAddCatalog: (show: boolean) => void;
  moveItem: (id: string, pos: [number, number, number]) => void;
  rotateItem: (id: string, deltaRad: number) => void;
  setItemElevation: (id: string, y: number) => void;
  scaleItemHeight: (id: string, deltaMeters: number) => void;
  duplicateItem: (id: string) => void;
  deleteItem: (id: string) => void;
  addItemFromCatalog: (entry: AddableCatalogEntry) => void;
  resetDefaultLayout: () => void;
  toggleDoor: (doorId: TavernDoorId) => void;
  setFrontDoorsOpen: (open: boolean) => void;
}

export const useTavernLayoutStore = create<TavernLayoutState>((set) => ({
  items: loadSavedItems(),
  editMode: false,
  selectedItemId: null,
  hoveredItemId: null,
  isDraggingItem: false,
  showAddCatalog: false,
  openDoors: {
    Door_Entry_L: false,
    Door_Entry_R: false,
    Door_Room_01: false,
    Door_Room_02: false,
    Door_Room_03: false,
    Door_Room_04: false,
    Door_Room_05: false,
  },
  setEditMode: (editMode) =>
    set((s) => ({
      editMode,
      selectedItemId: editMode ? s.selectedItemId : null,
      isDraggingItem: false,
      showAddCatalog: false,
    })),
  selectItem: (selectedItemId) => set({ selectedItemId }),
  setHoveredItem: (hoveredItemId) => set({ hoveredItemId }),
  setIsDraggingItem: (isDraggingItem) => set({ isDraggingItem }),
  setShowAddCatalog: (showAddCatalog) => set({ showAddCatalog }),
  moveItem: (id, pos) =>
    set((s) => {
      const next = s.items.map((it) => (it.id === id ? { ...it, position: pos } : it));
      persistItems(next);
      return { items: next };
    }),
  rotateItem: (id, deltaRad) =>
    set((s) => {
      const next = s.items.map((it) =>
        it.id === id ? { ...it, rotationY: it.rotationY + deltaRad } : it
      );
      persistItems(next);
      return { items: next };
    }),
  setItemElevation: (id, y) =>
    set((s) => {
      const clampedY = Math.max(0, Math.min(6.5, Number(y.toFixed(2))));
      const next = s.items.map((it) =>
        it.id === id
          ? { ...it, position: [it.position[0], clampedY, it.position[2]] as [number, number, number] }
          : it
      );
      persistItems(next);
      return { items: next };
    }),
  scaleItemHeight: (id, deltaMeters) =>
    set((s) => {
      const next = s.items.map((it) =>
        it.id === id
          ? {
              ...it,
              targetHeightMeters: Math.max(0.08, Math.min(4.5, Number((it.targetHeightMeters + deltaMeters).toFixed(2)))),
            }
          : it
      );
      persistItems(next);
      return { items: next };
    }),
  duplicateItem: (id) =>
    set((s) => {
      const src = s.items.find((it) => it.id === id);
      if (!src) return s;
      const newId = `${src.id}-copy-${Date.now().toString(36).slice(-4)}`;
      const copy: TavernPlacedItem = {
        ...src,
        id: newId,
        tableMode: undefined,
        position: [
          Math.min(6.8, Number((src.position[0] + 0.65).toFixed(2))),
          src.position[1],
          Math.min(9.0, Number((src.position[2] + 0.45).toFixed(2))),
        ],
      };
      const next = [...s.items, copy];
      persistItems(next);
      return { items: next, selectedItemId: newId };
    }),
  deleteItem: (id) =>
    set((s) => {
      const next = s.items.filter((it) => it.id !== id);
      persistItems(next);
      return {
        items: next,
        selectedItemId: s.selectedItemId === id ? null : s.selectedItemId,
      };
    }),
  addItemFromCatalog: (entry) =>
    set((s) => {
      const newId = `${entry.key}-${Date.now().toString(36).slice(-4)}`;
      const item: TavernPlacedItem = {
        id: newId,
        url: entry.url,
        labelAz: entry.labelAz,
        labelEn: entry.labelEn,
        position: [0.0, entry.defaultY ?? 0, 3.2],
        rotationY: 0,
        targetHeightMeters: entry.targetHeightMeters,
      };
      const next = [...s.items, item];
      persistItems(next);
      return { items: next, selectedItemId: newId, showAddCatalog: false };
    }),
  resetDefaultLayout: () => {
    persistItems(DEFAULT_TAVERN_ITEMS);
    set({ items: DEFAULT_TAVERN_ITEMS, selectedItemId: null });
  },
  toggleDoor: (doorId) =>
    set((s) => ({
      openDoors: {
        ...s.openDoors,
        [doorId]: !s.openDoors[doorId],
      },
    })),
  setFrontDoorsOpen: (open) =>
    set((s) => ({
      openDoors: {
        ...s.openDoors,
        Door_Entry_L: open,
        Door_Entry_R: open,
      },
    })),
}));
