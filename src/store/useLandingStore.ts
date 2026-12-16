import { create } from 'zustand';

export type Language = 'en' | 'az';
export type GameModeId = 'story-cards' | 'figurine-map' | 'living-world';
export type TablePlayStyle = 'cards' | 'cardless-sheet';
export type ProgressionMode = 'level-tree' | 'sequence';
export type AppWorkspaceView = 'landing' | 'table1-seat' | 'building-studio' | 'world-atlas';
export type LobbyStageView = 'interior' | 'exterior';
export type LobbyCameraAngle = 'overview' | 'hearth' | 'bar' | 'balcony';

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
  lobbyStage: LobbyStageView;
  cameraAngle: LobbyCameraAngle;
  cameraResetNonce: number;
  hideLobbyHud: boolean;
  showTableDetails: boolean;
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
  setLobbyStage: (stage: LobbyStageView) => void;
  setCameraAngle: (angle: LobbyCameraAngle) => void;
  resetCamera: () => void;
  setHideLobbyHud: (hide: boolean) => void;
  setShowTableDetails: (show: boolean) => void;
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

export const useLandingStore = create<LandingState>((set) => ({
  activeView: getInitialActiveView(),
  lobbyStage: getInitialLobbyStage(),
  cameraAngle: 'overview',
  cameraResetNonce: 0,
  hideLobbyHud: getInitialHideLobbyHud(),
  showTableDetails: false,
  language: 'az',
  selectedMode: getInitialSelectedMode(),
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
  setLobbyStage: (lobbyStage) =>
    set((state) => ({
      lobbyStage,
      selectedMode: lobbyStage === 'exterior' ? null : state.selectedMode,
      showTableDetails: false,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  setCameraAngle: (cameraAngle) =>
    set((state) => ({
      lobbyStage: 'interior',
      cameraAngle,
      selectedMode: null,
      showTableDetails: false,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  resetCamera: () =>
    set((state) => ({
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  setHideLobbyHud: (hideLobbyHud) => set({ hideLobbyHud }),
  setShowTableDetails: (showTableDetails) => set({ showTableDetails }),
  setLanguage: (language) => set({ language }),
  selectMode: (selectedMode) =>
    set((state) => ({
      selectedMode,
      showTableDetails: selectedMode === null ? false : state.selectedMode === selectedMode ? state.showTableDetails : false,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),
  toggleMode: (mode) =>
    set((state) => {
      const next = state.selectedMode === mode ? null : mode;
      return {
        selectedMode: next,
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
