import { create } from 'zustand';
import {
  AtlasCategoryId,
  DangerLevel,
  DEFAULT_WORLD_ATLAS_LOCATIONS,
  pctToGridCoord,
  WorldAtlasLocation,
} from '../data/worldAtlasData';

const STORAGE_KEY = 'misty-realms-world-atlas-v1';

interface PersistedAtlasState {
  customLocations: WorldAtlasLocation[];
}

function loadCustomLocations(): WorldAtlasLocation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<PersistedAtlasState>;
    if (!Array.isArray(parsed.customLocations)) return [];
    return parsed.customLocations.filter(
      (item): item is WorldAtlasLocation =>
        Boolean(item && typeof item.id === 'string' && typeof item.xPct === 'number' && typeof item.yPct === 'number'),
    );
  } catch {
    return [];
  }
}

function persistCustomLocations(allLocations: WorldAtlasLocation[]) {
  if (typeof window === 'undefined') return;
  try {
    const customLocations = allLocations.filter((l) => l.isCustom);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ customLocations }));
  } catch {
    // Ignore quota errors
  }
}

export interface NewPinInput {
  nameAz: string;
  nameEn: string;
  category: AtlasCategoryId;
  region: string;
  ruler: string;
  population: string;
  danger: DangerLevel;
  lore: string;
  questHook: string;
  xPct: number;
  yPct: number;
}

interface WorldAtlasStoreState {
  locations: WorldAtlasLocation[];
  selectedLocationId: string | null;
  searchQuery: string;
  activeCategory: AtlasCategoryId | null;
  showGrid: boolean;
  showLabels: boolean;
  showRoutes: boolean;
  showMinimap: boolean;
  addPinMode: boolean;
  selectLocation: (id: string | null) => void;
  setSearchQuery: (q: string) => void;
  toggleCategory: (cat: AtlasCategoryId) => void;
  clearFilters: () => void;
  toggleGrid: () => void;
  toggleLabels: () => void;
  toggleRoutes: () => void;
  toggleMinimap: () => void;
  setAddPinMode: (enabled: boolean) => void;
  addCustomLocation: (input: NewPinInput) => WorldAtlasLocation;
  deleteCustomLocation: (id: string) => void;
  exportAtlasJson: () => string;
  importAtlasJson: (raw: string) => { ok: boolean; count: number; error?: string };
}

function buildInitialLocations(): WorldAtlasLocation[] {
  const custom = loadCustomLocations();
  const baseIds = new Set(DEFAULT_WORLD_ATLAS_LOCATIONS.map((l) => l.id));
  return [...DEFAULT_WORLD_ATLAS_LOCATIONS, ...custom.filter((c) => !baseIds.has(c.id))];
}

export const useWorldAtlasStore = create<WorldAtlasStoreState>((set, get) => ({
  locations: buildInitialLocations(),
  selectedLocationId: null,
  searchQuery: '',
  activeCategory: null,
  showGrid: true,
  showLabels: true,
  showRoutes: true,
  showMinimap: true,
  addPinMode: false,

  selectLocation: (selectedLocationId) => set({ selectedLocationId }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  toggleCategory: (cat) =>
    set((s) => ({ activeCategory: s.activeCategory === cat ? null : cat })),
  clearFilters: () => set({ searchQuery: '', activeCategory: null }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleRoutes: () => set((s) => ({ showRoutes: !s.showRoutes })),
  toggleMinimap: () => set((s) => ({ showMinimap: !s.showMinimap })),
  setAddPinMode: (addPinMode) => set({ addPinMode }),

  addCustomLocation: (input) => {
    const id = `loc-custom-${Date.now()}`;
    const safeAz = input.nameAz.trim() || input.nameEn.trim() || 'Yeni Məkan';
    const safeEn = input.nameEn.trim() || input.nameAz.trim() || 'New Landmark';
    const regionText = input.region.trim() || 'Misty Frontier';
    const rulerText = input.ruler.trim() || 'DM Controlled';
    const popText = input.population.trim() || '—';
    const loreText =
      input.lore.trim() ||
      'Custom landmark charted by the Campaign DM directly on the 2D World Atlas.';
    const hookText =
      input.questHook.trim() ||
      'Whispered rumors draw travelers to inspect this uncharted point of interest.';

    const created: WorldAtlasLocation = {
      id,
      name: { az: safeAz, en: safeEn },
      category: input.category,
      region: { az: regionText, en: regionText },
      ruler: { az: rulerText, en: rulerText },
      population: { az: popText, en: popText },
      xPct: Math.round(input.xPct * 10) / 10,
      yPct: Math.round(input.yPct * 10) / 10,
      gridCoord: pctToGridCoord(input.xPct, input.yPct),
      danger: input.danger,
      lore: { az: loreText, en: loreText },
      questHook: { az: hookText, en: hookText },
      chroniclePage: 160 + get().locations.filter((l) => l.isCustom).length,
      isCustom: true,
    };

    const next = [...get().locations, created];
    persistCustomLocations(next);
    set({ locations: next, selectedLocationId: created.id, addPinMode: false });
    return created;
  },

  deleteCustomLocation: (id) => {
    const next = get().locations.filter((l) => !(l.id === id && l.isCustom));
    persistCustomLocations(next);
    set((s) => ({
      locations: next,
      selectedLocationId: s.selectedLocationId === id ? null : s.selectedLocationId,
    }));
  },

  exportAtlasJson: () => {
    const { locations } = get();
    return JSON.stringify(
      {
        schema: 'misty-realms-world-atlas/v1',
        exportedAt: new Date().toISOString(),
        locations,
      },
      null,
      2,
    );
  },

  importAtlasJson: (raw) => {
    try {
      const parsed = JSON.parse(raw) as { locations?: WorldAtlasLocation[] };
      if (!Array.isArray(parsed.locations)) {
        return { ok: false, count: 0, error: 'Missing locations[] array' };
      }
      const baseIds = new Set(DEFAULT_WORLD_ATLAS_LOCATIONS.map((l) => l.id));
      const importedCustom = parsed.locations
        .filter(
          (l) =>
            l &&
            typeof l.id === 'string' &&
            !baseIds.has(l.id) &&
            typeof l.xPct === 'number' &&
            typeof l.yPct === 'number',
        )
        .map((l) => ({
          ...l,
          gridCoord: pctToGridCoord(l.xPct, l.yPct),
          isCustom: true,
        }));
      const next = [...DEFAULT_WORLD_ATLAS_LOCATIONS, ...importedCustom];
      persistCustomLocations(next);
      set({ locations: next });
      return { ok: true, count: importedCustom.length };
    } catch (e) {
      return { ok: false, count: 0, error: e instanceof Error ? e.message : 'Invalid JSON' };
    }
  },
}));
