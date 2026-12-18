import { create } from 'zustand';

export type Language = 'en' | 'az';
export type GameModeId = 'story-cards' | 'figurine-map' | 'living-world';
export type TablePlayStyle = 'cards' | 'cardless-sheet';
export type ProgressionMode = 'level-tree' | 'sequence';
export type AppWorkspaceView =
  | 'landing'
  | 'table1-seat'
  | 'table2-arena'
  | 'building-studio'
  | 'world-atlas'
  | 'world-forge'
  | 'meshy-showcase';
export type LobbyStageView = 'interior' | 'exterior';
export type LobbyCameraAngle = 'overview' | 'hearth' | 'bar' | 'balcony';
export type TavernTimeOfDay = 'day' | 'night';

export interface ModularMechanicsState {
  hpEnabled: boolean;
  physicalStatsEnabled: boolean;
  cardsEnabled: boolean;
  secretDmInkVisible: boolean;
  progression: ProgressionMode;
  customDieSides: number;
}

export const MODE_TOUR_ORDER: readonly GameModeId[] = [
  'story-cards',
  'figurine-map',
  'living-world',
];
const TOUR_STORAGE_KEY = 'misty_realms_mode_tour_seen_v1';

function loadHasSeenTour(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveHasSeenTour(seen: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (seen) {
      window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(TOUR_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

const TIME_STORAGE_KEY = 'misty_realms_tavern_time_v1';

function loadSavedTimeOfDay(): TavernTimeOfDay {
  if (typeof window === 'undefined') return 'day';
  try {
    return window.localStorage.getItem(TIME_STORAGE_KEY) === 'night' ? 'night' : 'day';
  } catch {
    return 'day';
  }
}

function saveTimeOfDay(mode: TavernTimeOfDay): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TIME_STORAGE_KEY, mode);
  } catch {
    // ignore storage quota errors
  }
}

const LANG_STORAGE_KEY = 'misty_realms_lang_v1';

function loadSavedLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('lang');
    if (q === 'az' || q === 'en') return q;
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'az' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function saveLanguage(lang: Language): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage quota errors
  }
}

interface LandingState {
  activeView: AppWorkspaceView;
  lobbyStage: LobbyStageView;
  tavernTimeOfDay: TavernTimeOfDay;
  lobbyCutaway: boolean;
  walkMode: boolean;
  cameraAngle: LobbyCameraAngle;
  cameraResetNonce: number;
  hideLobbyHud: boolean;
  showTableDetails: boolean;
  showPlayPicker: boolean;
  showRoadmapModal: boolean;
  activeInfoMode: GameModeId | null;
  tourStep: number | null;
  hasSeenTour: boolean;
  language: Language;
  selectedMode: GameModeId | null;
  hoveredMode: GameModeId | null;
  tablePlayStyle: TablePlayStyle;
  showConceptImages: boolean;
  mechanics: ModularMechanicsState;
  setActiveView: (view: AppWorkspaceView) => void;
  setLobbyStage: (stage: LobbyStageView) => void;
  setTavernTimeOfDay: (mode: TavernTimeOfDay) => void;
  toggleTavernTimeOfDay: () => void;
  setLobbyCutaway: (cutaway: boolean) => void;
  toggleLobbyCutaway: () => void;
  setWalkMode: (walk: boolean) => void;
  toggleWalkMode: () => void;
  setCameraAngle: (angle: LobbyCameraAngle) => void;
  resetCamera: () => void;
  setHideLobbyHud: (hide: boolean) => void;
  setShowTableDetails: (show: boolean) => void;
  setShowPlayPicker: (show: boolean) => void;
  setShowRoadmapModal: (show: boolean) => void;
  setActiveInfoMode: (mode: GameModeId | null) => void;
  startModeTour: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  finishModeTour: (showTablesAfter?: boolean) => void;
  setLanguage: (lang: Language) => void;
  selectMode: (mode: GameModeId | null) => void;
  toggleMode: (mode: GameModeId) => void;
  setHoveredMode: (mode: GameModeId | null) => void;
  setTablePlayStyle: (style: TablePlayStyle) => void;
  setShowConceptImages: (show: boolean) => void;
  toggleMechanic: (key: 'hpEnabled' | 'physicalStatsEnabled' | 'cardsEnabled' | 'secretDmInkVisible') => void;
  setProgression: (prog: ProgressionMode) => void;
  setCustomDieSides: (sides: number) => void;
}

function getInitialActiveView(): AppWorkspaceView {
  if (typeof window === 'undefined') return 'landing';
  const params = new URLSearchParams(window.location.search);
  if (params.get('view') === 'table2-arena') return 'table2-arena';
  if (params.get('view') === 'building-studio') return 'building-studio';
  if (params.get('view') === 'world-atlas') return 'world-atlas';
  if (params.get('view') === 'world-forge') return 'world-forge';
  if (params.get('view') === 'meshy-showcase') return 'meshy-showcase';
  return params.get('autostart') === '1' ? 'table1-seat' : 'landing';
}

function getInitialShowConceptImages(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return Boolean(params.get('images'));
}

function getInitialLobbyStage(): LobbyStageView {
  if (typeof window === 'undefined') return 'interior';
  const params = new URLSearchParams(window.location.search);
  return params.get('stage') === 'exterior' ? 'exterior' : 'interior';
}

function getInitialHideLobbyHud(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('clean') === '1';
}

function getInitialSelectedMode(): GameModeId | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const t = params.get('table');
  if (t === '1' || t === 'story-cards') return 'story-cards';
  if (t === '2' || t === 'figurine-map') return 'figurine-map';
  if (t === '3' || t === 'living-world') return 'living-world';
  return null;
}

const initialSelected = getInitialSelectedMode();

export const useLandingStore = create<LandingState>((set) => ({
  activeView: getInitialActiveView(),
  lobbyStage: getInitialLobbyStage(),
  tavernTimeOfDay: loadSavedTimeOfDay(),
  lobbyCutaway: false,
  walkMode: false,
  cameraAngle: 'overview',
  cameraResetNonce: 0,
  hideLobbyHud: getInitialHideLobbyHud(),
  showTableDetails: false,
  showPlayPicker: false,
  showRoadmapModal: false,
  activeInfoMode: null,
  tourStep: null,
  hasSeenTour: loadHasSeenTour(),
  language: loadSavedLanguage(),
  selectedMode: initialSelected,
  hoveredMode: null,
  tablePlayStyle: 'cards',
  showConceptImages: getInitialShowConceptImages(),
  mechanics: {
    hpEnabled: true,
    physicalStatsEnabled: true,
    cardsEnabled: true,
    secretDmInkVisible: true,
    progression: 'sequence',
    customDieSides: 20,
  },
  setActiveView: (activeView) =>
    set((state) =>
      activeView === 'landing'
        ? {
            activeView,
            selectedMode: null,
            activeInfoMode: null,
            showTableDetails: false,
            showPlayPicker: false,
            tourStep: null,
            walkMode: false,
            cameraAngle: 'overview',
            cameraResetNonce: state.cameraResetNonce + 1,
          }
        : { activeView, walkMode: false }
    ),
  setLobbyStage: (lobbyStage) =>
    set((state) => ({
      lobbyStage,
      walkMode: lobbyStage === 'exterior' ? false : state.walkMode,
      selectedMode: lobbyStage === 'exterior' ? null : state.selectedMode,
      showTableDetails: false,
      activeInfoMode: null,
      tourStep: lobbyStage === 'exterior' ? null : state.tourStep,
      showPlayPicker: lobbyStage === 'exterior' ? false : state.showPlayPicker,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  setTavernTimeOfDay: (tavernTimeOfDay) => {
    saveTimeOfDay(tavernTimeOfDay);
    set({ tavernTimeOfDay });
  },
  toggleTavernTimeOfDay: () =>
    set((state) => {
      const next: TavernTimeOfDay = state.tavernTimeOfDay === 'day' ? 'night' : 'day';
      saveTimeOfDay(next);
      return { tavernTimeOfDay: next };
    }),
  setLobbyCutaway: (lobbyCutaway) =>
    set((state) => ({
      lobbyCutaway,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  toggleLobbyCutaway: () =>
    set((state) => ({
      lobbyCutaway: !state.lobbyCutaway,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  setWalkMode: (walkMode) =>
    set((state) => ({
      walkMode,
      lobbyStage: walkMode ? 'interior' : state.lobbyStage,
      selectedMode: walkMode ? null : state.selectedMode,
      activeInfoMode: walkMode ? null : state.activeInfoMode,
      showTableDetails: walkMode ? false : state.showTableDetails,
      showPlayPicker: walkMode ? false : state.showPlayPicker,
      tourStep: walkMode ? null : state.tourStep,
      cameraResetNonce: walkMode ? state.cameraResetNonce : state.cameraResetNonce + 1,
    })),
  toggleWalkMode: () =>
    set((state) => {
      const next = !state.walkMode;
      return {
        walkMode: next,
        lobbyStage: next ? 'interior' : state.lobbyStage,
        selectedMode: next ? null : state.selectedMode,
        activeInfoMode: next ? null : state.activeInfoMode,
        showTableDetails: next ? false : state.showTableDetails,
        showPlayPicker: next ? false : state.showPlayPicker,
        tourStep: next ? null : state.tourStep,
        cameraResetNonce: next ? state.cameraResetNonce : state.cameraResetNonce + 1,
      };
    }),
  setCameraAngle: (cameraAngle) =>
    set((state) => ({
      lobbyStage: 'interior',
      walkMode: false,
      cameraAngle,
      selectedMode: null,
      showTableDetails: false,
      activeInfoMode: null,
      tourStep: null,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  resetCamera: () =>
    set((state) => ({
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  setHideLobbyHud: (hideLobbyHud) => set({ hideLobbyHud }),
  setShowTableDetails: (showTableDetails) =>
    set((state) => ({
      showTableDetails,
      activeInfoMode: showTableDetails ? null : state.activeInfoMode,
    })),
  setShowPlayPicker: (showPlayPicker) => set({ showPlayPicker }),
  setShowRoadmapModal: (showRoadmapModal) => set({ showRoadmapModal }),
  setActiveInfoMode: (activeInfoMode) =>
    set((state) => ({
      activeInfoMode,
      showTableDetails: activeInfoMode ? false : state.showTableDetails,
    })),
  startModeTour: () =>
    set((state) => ({
      lobbyStage: 'interior',
      tourStep: 0,
      selectedMode: MODE_TOUR_ORDER[0],
      activeInfoMode: null,
      showTableDetails: false,
      showPlayPicker: false,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  nextTourStep: () =>
    set((state) => {
      if (state.tourStep === null) return state;
      const next = state.tourStep + 1;
      if (next >= MODE_TOUR_ORDER.length) {
        saveHasSeenTour(true);
        return {
          tourStep: null,
          hasSeenTour: true,
          selectedMode: null,
          cameraAngle: 'overview',
          showPlayPicker: true,
          activeInfoMode: null,
          showTableDetails: false,
          cameraResetNonce: state.cameraResetNonce + 1,
        };
      }
      return {
        tourStep: next,
        selectedMode: MODE_TOUR_ORDER[next],
        cameraResetNonce: state.cameraResetNonce + 1,
      };
    }),
  prevTourStep: () =>
    set((state) => {
      if (state.tourStep === null || state.tourStep <= 0) return state;
      const prev = state.tourStep - 1;
      return {
        tourStep: prev,
        selectedMode: MODE_TOUR_ORDER[prev],
        cameraResetNonce: state.cameraResetNonce + 1,
      };
    }),
  finishModeTour: (showTablesAfter = true) =>
    set((state) => {
      saveHasSeenTour(true);
      return {
        tourStep: null,
        hasSeenTour: true,
        selectedMode: null,
        cameraAngle: 'overview',
        showPlayPicker: showTablesAfter,
        activeInfoMode: null,
        showTableDetails: false,
        cameraResetNonce: state.cameraResetNonce + 1,
      };
    }),
  setLanguage: (language) => {
    saveLanguage(language);
    set({ language });
  },
  selectMode: (selectedMode) =>
    set((state) => ({
      selectedMode,
      tourStep: null,
      activeInfoMode: null,
      showPlayPicker: selectedMode === null ? state.showPlayPicker : false,
      showTableDetails: false,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  toggleMode: (mode) =>
    set((state) => {
      const next = state.selectedMode === mode ? null : mode;
      return {
        selectedMode: next,
        tourStep: null,
        activeInfoMode: null,
        showPlayPicker: false,
        showTableDetails: false,
        cameraResetNonce: state.cameraResetNonce + 1,
      };
    }),
  setHoveredMode: (hoveredMode) => set({ hoveredMode }),
  setTablePlayStyle: (tablePlayStyle) =>
    set((state) => ({
      tablePlayStyle,
      mechanics: { ...state.mechanics, cardsEnabled: tablePlayStyle === 'cards' },
    })),
  setShowConceptImages: (showConceptImages) => set({ showConceptImages }),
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
