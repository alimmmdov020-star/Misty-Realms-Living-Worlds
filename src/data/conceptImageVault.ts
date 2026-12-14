import type { Language } from '../store/useLandingStore';
import vaultData from './conceptImageVault.json';

export type ConceptCategory = 'all' | 'tavern' | 'modular' | 'drinks' | 'props' | 'miniatures';
export type UploadableConceptCategory = Exclude<ConceptCategory, 'all'>;

export interface ConceptImageItem {
  id: string;
  category: UploadableConceptCategory;
  fileName: string;
  imageUrl: string;
  targetGlb: string;
  status: 'image-ready' | 'glb-ready';
  title: Record<Language, string>;
  note: Record<Language, string>;
}

export const CONCEPT_CATEGORIES: Array<{
  id: ConceptCategory;
  label: Record<Language, string>;
}> = [
  { id: 'all', label: { en: 'All', az: 'Hamısı' } },
  { id: 'tavern', label: { en: 'Tavern', az: 'Taverna' } },
  { id: 'modular', label: { en: 'Modular Building', az: 'Modulyar Tikinti' } },
  { id: 'drinks', label: { en: 'Drinks & Potions', az: 'İçkilər' } },
  { id: 'props', label: { en: 'Props', az: 'Obyektlər' } },
  { id: 'miniatures', label: { en: 'Mode 2 Miniatures', az: 'Mod 2 Fiqurlar' } },
];

export const UPLOADABLE_CONCEPT_CATEGORIES = CONCEPT_CATEGORIES.filter(
  (c): c is { id: UploadableConceptCategory; label: Record<Language, string> } => c.id !== 'all'
);

export const conceptImageVault: ConceptImageItem[] = vaultData as ConceptImageItem[];

export function filterConceptImages(
  items: ConceptImageItem[],
  category: ConceptCategory
): ConceptImageItem[] {
  if (category === 'all') return items;
  return items.filter((item) => item.category === category);
}

export function getConceptCategoryCounts(
  items: ConceptImageItem[]
): Record<ConceptCategory, number> {
  const counts: Record<ConceptCategory, number> = {
    all: items.length,
    tavern: 0,
    modular: 0,
    drinks: 0,
    props: 0,
    miniatures: 0,
  };
  for (const item of items) {
    counts[item.category] += 1;
  }
  return counts;
}
