import { create } from 'zustand';
import {
  MAP_DRAW_COLORS,
  MapBoardTool,
  MapPinKind,
  MapStrokePoint,
  TableMapPin,
  TableMapStroke,
  createMapPin,
} from '../engine/tableMapBoardLogic';

type HistoryEntry = { type: 'pin'; id: string } | { type: 'stroke'; id: string };

interface MapPingState {
  x: number;
  y: number;
  nonce: number;
}

interface TableMapBoardState {
  isBoardOpen: boolean;
  isMapTuckedAside: boolean;
  activeTool: MapBoardTool;
  selectedPinKind: MapPinKind;
  pinDraftLabel: string;
  drawColor: string;
  pins: TableMapPin[];
  strokes: TableMapStroke[];
  history: HistoryEntry[];
  ping: MapPingState | null;

  setBoardOpen: (open: boolean) => void;
  toggleBoardOpen: () => void;
  setMapTuckedAside: (tucked: boolean) => void;
  tuckMapForDiceRoll: () => void;
  setActiveTool: (tool: MapBoardTool) => void;
  setSelectedPinKind: (kind: MapPinKind) => void;
  setPinDraftLabel: (label: string) => void;
  setDrawColor: (color: string) => void;
  addPin: (x: number, y: number, overrideLabel?: string) => void;
  removePin: (id: string) => void;
  addStroke: (points: MapStrokePoint[]) => void;
  triggerPing: (x: number, y: number) => void;
  undoLastAnnotation: () => void;
  clearAnnotations: () => void;
}

let seq = 1;
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${seq++}`;

export const useTableMapBoardStore = create<TableMapBoardState>((set, get) => ({
  isBoardOpen: false,
  isMapTuckedAside: false,
  activeTool: 'pin',
  selectedPinKind: 'pin',
  pinDraftLabel: '',
  drawColor: MAP_DRAW_COLORS[0],
  pins: [
    createMapPin({ id: 'starter-hero-pin', x: 0.34, y: 0.62, kind: 'hero', label: 'Dəstə' }),
    createMapPin({ id: 'starter-quest-pin', x: 0.67, y: 0.36, kind: 'enemy', label: 'Hədəf' }),
  ],
  strokes: [],
  history: [],
  ping: null,

  setBoardOpen: (isBoardOpen) =>
    set((state) => ({
      isBoardOpen,
      isMapTuckedAside: isBoardOpen ? false : state.isMapTuckedAside,
    })),

  toggleBoardOpen: () => {
    const next = !get().isBoardOpen;
    set((state) => ({
      isBoardOpen: next,
      isMapTuckedAside: next ? false : state.isMapTuckedAside,
    }));
  },

  setMapTuckedAside: (isMapTuckedAside) =>
    set((state) => ({
      isMapTuckedAside,
      isBoardOpen: isMapTuckedAside ? false : state.isBoardOpen,
    })),

  tuckMapForDiceRoll: () =>
    set({
      isBoardOpen: false,
      isMapTuckedAside: true,
    }),

  setActiveTool: (activeTool) => set({ activeTool }),
  setSelectedPinKind: (selectedPinKind) => set({ selectedPinKind, activeTool: 'pin' }),
  setPinDraftLabel: (pinDraftLabel) => set({ pinDraftLabel }),
  setDrawColor: (drawColor) => set({ drawColor, activeTool: 'draw' }),

  addPin: (x, y, overrideLabel) => {
    const { selectedPinKind, pinDraftLabel, pins, history } = get();
    const id = nextId('pin');
    const pin = createMapPin({
      id,
      x,
      y,
      kind: selectedPinKind,
      label: overrideLabel ?? pinDraftLabel,
    });
    set({
      pins: [...pins, pin],
      history: [...history, { type: 'pin', id }],
      pinDraftLabel: '',
    });
  },

  removePin: (id) =>
    set((state) => ({
      pins: state.pins.filter((p) => p.id !== id),
      history: state.history.filter((h) => !(h.type === 'pin' && h.id === id)),
    })),

  addStroke: (points) => {
    if (points.length < 2) return;
    const { drawColor, strokes, history } = get();
    const id = nextId('stroke');
    set({
      strokes: [...strokes, { id, color: drawColor, width: 4, points }],
      history: [...history, { type: 'stroke', id }],
    });
  },

  triggerPing: (x, y) =>
    set((state) => ({
      ping: { x, y, nonce: (state.ping?.nonce ?? 0) + 1 },
    })),

  undoLastAnnotation: () => {
    const { history, pins, strokes } = get();
    if (history.length === 0) return;
    const last = history[history.length - 1];
    const nextHistory = history.slice(0, -1);
    if (last.type === 'pin') {
      set({
        pins: pins.filter((p) => p.id !== last.id),
        history: nextHistory,
      });
    } else {
      set({
        strokes: strokes.filter((s) => s.id !== last.id),
        history: nextHistory,
      });
    }
  },

  clearAnnotations: () =>
    set({
      pins: [],
      strokes: [],
      history: [],
      ping: null,
    }),
}));
