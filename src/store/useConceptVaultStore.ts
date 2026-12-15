/// <reference types="vite/client" />
import { create } from 'zustand';
import {
  conceptImageVault,
  ConceptImageItem,
  UploadableConceptCategory,
} from '../data/conceptImageVault';

interface UploadImageInput {
  category: UploadableConceptCategory;
  fileName: string;
  dataUrl: string;
  customTitle?: string;
}

interface ActionResult {
  ok: boolean;
  persistedToDisk: boolean;
  item?: ConceptImageItem;
  error?: string;
}

interface ConceptVaultState {
  items: ConceptImageItem[];
  busyIds: Record<string, boolean>;
  isUploading: boolean;
  syncFromDiskData: (items: ConceptImageItem[]) => void;
  toggleQueueFor3d: (id: string) => void;
  uploadImage: (input: UploadImageInput) => Promise<ActionResult>;
  deleteImage: (id: string) => Promise<ActionResult>;
}

function slugifyFileBase(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned || `concept_${Date.now()}`;
}

function prettifyTitle(base: string): string {
  return base
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const useConceptVaultStore = create<ConceptVaultState>((set, get) => ({
  items: conceptImageVault,
  busyIds: {},
  isUploading: false,

  syncFromDiskData: (items) => set({ items }),

  toggleQueueFor3d: (id) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id && item.status !== 'glb-ready'
          ? {
              ...item,
              queuedFor3d: !item.queuedFor3d,
              meshyCredits: item.meshyCredits ?? 20,
              meshyPreset: item.meshyPreset ?? 'Akıllı Topoloji · Üçgen · Poz OFF',
            }
          : item
      ),
    })),

  uploadImage: async ({ category, fileName, dataUrl, customTitle }) => {
    set({ isUploading: true });
    try {
      const res = await fetch('/api/dev/concept-images/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, fileName, dataUrl, customTitle }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          ok: boolean;
          item?: ConceptImageItem;
          items?: ConceptImageItem[];
          error?: string;
        };
        if (json.ok && Array.isArray(json.items)) {
          set({ items: json.items, isUploading: false });
          return { ok: true, persistedToDisk: true, item: json.item };
        }
        set({ isUploading: false });
        return { ok: false, persistedToDisk: false, error: json.error || 'Upload failed' };
      }

      // Graceful fallback for static builds without dev middleware
      const base = slugifyFileBase(customTitle?.trim() || fileName);
      const label = customTitle?.trim() || prettifyTitle(base);
      const extMatch = fileName.match(/\.(png|jpe?g|webp)$/i);
      const ext = extMatch ? extMatch[1].toLowerCase().replace('jpeg', 'jpg') : 'jpg';
      const localItem: ConceptImageItem = {
        id: `${category}-${base}-${Date.now()}`,
        category,
        fileName: `${base}.${ext}`,
        imageUrl: dataUrl,
        targetGlb:
          category === 'modular'
            ? `public/models/modular/${base}.glb`
            : `public/models/${base}.glb`,
        status: 'image-ready',
        title: { en: label, az: label },
        note: {
          en: 'Added locally in session (run dev server to save to disk)',
          az: 'Sessiyada əlavə edildi (diskə yazmaq üçün lokal dev serverdə işlədin)',
        },
      };
      set({ items: [localItem, ...get().items], isUploading: false });
      return { ok: true, persistedToDisk: false, item: localItem };
    } catch {
      const base = slugifyFileBase(customTitle?.trim() || fileName);
      const label = customTitle?.trim() || prettifyTitle(base);
      const localItem: ConceptImageItem = {
        id: `${category}-${base}-${Date.now()}`,
        category,
        fileName: `${base}.jpg`,
        imageUrl: dataUrl,
        targetGlb:
          category === 'modular'
            ? `public/models/modular/${base}.glb`
            : `public/models/${base}.glb`,
        status: 'image-ready',
        title: { en: label, az: label },
        note: {
          en: 'Added locally in session (run dev server to save to disk)',
          az: 'Sessiyada əlavə edildi (diskə yazmaq üçün lokal dev serverdə işlədin)',
        },
      };
      set({ items: [localItem, ...get().items], isUploading: false });
      return { ok: true, persistedToDisk: false, item: localItem };
    }
  },

  deleteImage: async (id) => {
    set((s) => ({ busyIds: { ...s.busyIds, [id]: true } }));
    try {
      const res = await fetch('/api/dev/concept-images/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          ok: boolean;
          items?: ConceptImageItem[];
          error?: string;
        };
        if (json.ok && Array.isArray(json.items)) {
          set((s) => {
            const nextBusy = { ...s.busyIds };
            delete nextBusy[id];
            return { items: json.items!, busyIds: nextBusy };
          });
          return { ok: true, persistedToDisk: true };
        }
      }

      // Graceful fallback for static builds
      set((s) => {
        const nextBusy = { ...s.busyIds };
        delete nextBusy[id];
        return {
          items: s.items.filter((item) => item.id !== id),
          busyIds: nextBusy,
        };
      });
      return { ok: true, persistedToDisk: false };
    } catch {
      set((s) => {
        const nextBusy = { ...s.busyIds };
        delete nextBusy[id];
        return {
          items: s.items.filter((item) => item.id !== id),
          busyIds: nextBusy,
        };
      });
      return { ok: true, persistedToDisk: false };
    }
  },
}));

if (import.meta.hot) {
  import.meta.hot.accept('../data/conceptImageVault', (mod) => {
    const nextVault = (mod as { conceptImageVault?: ConceptImageItem[] } | undefined)?.conceptImageVault;
    if (Array.isArray(nextVault)) {
      useConceptVaultStore.getState().syncFromDiskData(nextVault);
    }
  });
}
