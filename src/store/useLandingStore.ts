import { create } from 'zustand';

export type Language = 'en' | 'az';
export type GameModeId = 'story-cards' | 'figurine-map' | 'living-world';

interface LandingState {
  language: Language;
  selectedMode: GameModeId | null;
  hoveredMode: GameModeId | null;
  showAssetGuide: boolean;
  setLanguage: (lang: Language) => void;
  selectMode: (mode: GameModeId | null) => void;
  toggleMode: (mode: GameModeId) => void;
  setHoveredMode: (mode: GameModeId | null) => void;
  setShowAssetGuide: (show: boolean) => void;
}

export const useLandingStore = create<LandingState>((set) => ({
  language: 'en', // Opens in English by default as requested
  selectedMode: null,
  hoveredMode: null,
  showAssetGuide: false,
  setLanguage: (language) => set({ language }),
  selectMode: (selectedMode) => set({ selectedMode }),
  toggleMode: (mode) =>
    set((state) => ({
      selectedMode: state.selectedMode === mode ? null : mode,
    })),
  setHoveredMode: (hoveredMode) => set({ hoveredMode }),
  setShowAssetGuide: (showAssetGuide) => set({ showAssetGuide }),
}));
