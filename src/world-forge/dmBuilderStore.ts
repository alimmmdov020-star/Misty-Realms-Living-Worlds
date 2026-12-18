import { create } from 'zustand';
import {
  createInitialBuilderState,
  dmBuilderReducer,
  type DmBuilderAction,
  type DmBuilderState,
  type DmEncounterTag,
  type DmItemKind,
  type PlacementStatus,
} from './dmWorldBuilderEngine';

/**
 * Shared DM builder store. The pure reducer lives in the engine; this store only wires it to React
 * (HUD) and R3F (3D layer) which cannot share a React context reliably across the canvas boundary.
 */
export type DmTool = 'select' | DmItemKind;

export interface DmBuilderStore {
  builder: DmBuilderState;
  tool: DmTool;
  /** Player Preview: hides rings, ghost, selection and disables editing input. */
  previewMode: boolean;
  selectedId: string | null;
  /** Yaw of the ghost while a placement brush is active. */
  ghostRotY: number;
  /** Encounter tag applied to the next NPC / boss placed. */
  encounterDraft: DmEncounterTag;
  hoverStatus: PlacementStatus | null;

  dispatch: (action: DmBuilderAction) => void;
  setTool: (tool: DmTool) => void;
  setPreviewMode: (on: boolean) => void;
  select: (id: string | null) => void;
  setGhostRotY: (rotY: number) => void;
  setEncounterDraft: (tag: DmEncounterTag) => void;
  setHoverStatus: (status: PlacementStatus | null) => void;
  resetBuilder: (seed: string, archetype: string) => void;
}

export const useDmBuilderStore = create<DmBuilderStore>((set) => ({
  builder: createInitialBuilderState('misty-realms', 'emerald-valley'),
  tool: 'select',
  previewMode: false,
  selectedId: null,
  ghostRotY: 0,
  encounterDraft: { level: 1, title: '' },
  hoverStatus: null,

  dispatch: (action) =>
    set((s) => {
      const builder = dmBuilderReducer(s.builder, action);
      if (builder === s.builder) return s;
      const selectedId = s.selectedId && builder.blueprint.placements.some((p) => p.id === s.selectedId) ? s.selectedId : null;
      return { builder, selectedId };
    }),
  setTool: (tool) => set((s) => ({ tool, selectedId: tool === 'select' ? s.selectedId : null, hoverStatus: null })),
  setPreviewMode: (previewMode) => set((s) => ({ previewMode, tool: previewMode ? 'select' : s.tool, selectedId: previewMode ? null : s.selectedId, hoverStatus: null })),
  select: (selectedId) => set({ selectedId }),
  setGhostRotY: (ghostRotY) => set({ ghostRotY }),
  setEncounterDraft: (encounterDraft) => set({ encounterDraft }),
  setHoverStatus: (hoverStatus) => set({ hoverStatus }),
  resetBuilder: (seed, archetype) =>
    set({ builder: createInitialBuilderState(seed, archetype), selectedId: null, tool: 'select', hoverStatus: null }),
}));
