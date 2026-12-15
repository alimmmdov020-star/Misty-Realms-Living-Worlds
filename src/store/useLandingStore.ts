import { create } from 'zustand';

export type Language = 'en' | 'az';
export type GameModeId = 'story-cards' | 'figurine-map' | 'living-world';
export type TablePlayStyle = 'cards' | 'cardless-sheet';
export type ProgressionMode = 'level-tree' | 'sequence';
export type AppWorkspaceView = 'landing' | 'table1-seat' | 'building-studio' | 'world-atlas';

export interface ModularMechanicsState {
  hpEnabled: boolean;
  physicalStatsEnabled: boolean;
  cardsEnabled: boolean;
  secretDmInkVisible: boolean;
  progression: ProgressionMode;
  customDieSides: number;
}

interface LandingState {
  activeView: AppWorkspaceView;
  language: Language;
  selectedMode: GameModeId | null;
  hoveredMode: GameModeId | null;
  tablePlayStyle: TablePlayStyle;
  showConceptImages: boolean;
  showLaunchModal: boolean;
  launchRole: 'dm' | 'player';
  launchMode: GameModeId;
  mechanics: ModularMechanicsState;
  setActiveView: (view: AppWorkspaceView) => void;
  setLanguage: (lang: Language) => void;
  selectMode: (mode: GameModeId | null) => void;
  toggleMode: (mode: GameModeId) => void;
  setHoveredMode: (mode: GameModeId | null) => void;
  setTablePlayStyle: (style: TablePlayStyle) => void;
  setShowConceptImages: (show: boolean) => void;
  openLaunchModal: (mode?: GameModeId) => void;
  closeLaunchModal: () => void;
  setLaunchRole: (role: 'dm' | 'player') => void;
  setLaunchMode: (mode: GameModeId) => void;
  toggleMechanic: (key: 'hpEnabled' | 'physicalStatsEnabled' | 'cardsEnabled' | 'secretDmInkVisible') => void;
  setProgression: (prog: ProgressionMode) => void;
  setCustomDieSides: (sides: number) => void;
}

function getInitialActiveView(): AppWorkspaceView {
  if (typeof window === 'undefined') return 'landing';
  const params = new URLSearchParams(window.location.search);
  if (params.get('view') === 'building-studio') return 'building-studio';
  if (params.get('view') === 'world-atlas') return 'world-atlas';
  return params.get('autostart') === '1' ? 'table1-seat' : 'landing';
}

function getInitialShowConceptImages(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return Boolean(params.get('images'));
}

export const useLandingStore = create<LandingState>((set) => ({
  activeView: getInitialActiveView(),
  language: 'en',
  selectedMode: null,
  hoveredMode: null,
  tablePlayStyle: 'cards',
  showConceptImages: getInitialShowConceptImages(),
  showLaunchModal: false,
  launchRole: 'dm',
  launchMode: 'story-cards',
  mechanics: {
    hpEnabled: true,
    physicalStatsEnabled: true,
    cardsEnabled: true,
    secretDmInkVisible: true,
    progression: 'sequence',
    customDieSides: 20,
  },
  setActiveView: (activeView) => set({ activeView }),
  setLanguage: (language) => set({ language }),
  selectMode: (selectedMode) => set({ selectedMode }),
  toggleMode: (mode) =>
    set((state) => ({
      selectedMode: state.selectedMode === mode ? null : mode,
    })),
  setHoveredMode: (hoveredMode) => set({ hoveredMode }),
  setTablePlayStyle: (tablePlayStyle) =>
    set((state) => ({
      tablePlayStyle,
      mechanics: { ...state.mechanics, cardsEnabled: tablePlayStyle === 'cards' },
    })),
  setShowConceptImages: (showConceptImages) => set({ showConceptImages }),
  openLaunchModal: (mode) =>
    set((state) => ({
      showLaunchModal: true,
      launchMode: mode ?? state.selectedMode ?? state.launchMode,
    })),
  closeLaunchModal: () => set({ showLaunchModal: false }),
  setLaunchRole: (launchRole) => set({ launchRole }),
  setLaunchMode: (launchMode) => set({ launchMode }),
  toggleMechanic: (key) =>
    set((state) => {
      const nextVal = !state.mechanics[key];
      return {
        mechanics: { ...state.mechanics, [key]: nextVal },
        tablePlayStyle:
          key === 'cardsEnabled' ? (nextVal ? 'cards' : 'cardless-sheet') : state.tablePlayStyle,
      };
    }),
  setProgression: (progression) =>
    set((state) => ({
      mechanics: { ...state.mechanics, progression },
    })),
  setCustomDieSides: (customDieSides) =>
    set((state) => ({
      mechanics: { ...state.mechanics, customDieSides },
    })),
}));
