import type { Language } from '../store/useLandingStore';

export type ConceptCategory = 'all' | 'tavern' | 'drinks' | 'props' | 'miniatures';

export interface ConceptImageItem {
  id: string;
  category: Exclude<ConceptCategory, 'all'>;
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
  { id: 'drinks', label: { en: 'Drinks & Potions', az: 'İçkilər' } },
  { id: 'props', label: { en: 'Props', az: 'Obyektlər' } },
  { id: 'miniatures', label: { en: 'Mode 2 Miniatures', az: 'Mod 2 Fiqurlar' } },
];

export const conceptImageVault: ConceptImageItem[] = [
  {
    id: 'tavern-table-round',
    category: 'tavern',
    fileName: 'tavern_table_round.jpg',
    imageUrl: './concept-3d/tavern/tavern_table_round.jpg',
    targetGlb: 'public/models/tavern_table_round.glb',
    status: 'image-ready',
    title: {
      en: 'Round Oak Tavern Table',
      az: 'Dairəvi Palıd Taverna Stolu',
    },
    note: {
      en: 'Heavy oak planks with hammered iron rim band & cross base · Mode 01 & Interactive Cover',
      az: 'Dəmir qurşaqlı qalın palıd masa · 1-ci stol və qalxan kimi aşırılan obyekt',
    },
  },
  {
    id: 'tavern-table-long',
    category: 'tavern',
    fileName: 'tavern_table_long.jpg',
    imageUrl: './concept-3d/tavern/tavern_table_long.jpg',
    targetGlb: 'public/models/tavern_table_long.glb',
    status: 'image-ready',
    title: {
      en: 'Long Oval Banquet / Diorama Table',
      az: 'Uzun Oval Taverna / Diorama Stolu',
    },
    note: {
      en: 'Extended iron-banded oak table · Ideal for Mode 02 miniature map & large parties',
      az: 'Geniş dəmir bəndli palıd masa · Mod 2 miniatür xəritəsi və böyük qruplar üçün',
    },
  },
  {
    id: 'tavern-bar-counter',
    category: 'tavern',
    fileName: 'tavern_bar_counter.jpg',
    imageUrl: './concept-3d/tavern/tavern_bar_counter.jpg',
    targetGlb: 'public/models/tavern_bar_counter.glb',
    status: 'image-ready',
    title: {
      en: 'L-Shaped Tavern Bar Counter',
      az: 'L-Formalı Taverna Bar Piştaxtası',
    },
    note: {
      en: 'Oak counter with iron footrail, corner straps & inner shelves · Gnome Bartender station',
      az: 'Dəmir ayaqaltı və daxili rəfli bar piştaxtası · Cücə Barmen bölməsi',
    },
  },
];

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
    drinks: 0,
    props: 0,
    miniatures: 0,
  };
  for (const item of items) {
    counts[item.category] += 1;
  }
  return counts;
}
