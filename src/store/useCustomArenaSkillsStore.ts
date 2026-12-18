import { create } from 'zustand';
import type { SkillCard } from '../engine/arenaCombatEngine';

const STORAGE_KEY = 'misty_realms_custom_arena_skills_v1';

function loadSkills(): SkillCard[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SkillCard =>
        Boolean(item && typeof item.id === 'string' && typeof item.nameEn === 'string' && typeof item.kind === 'string'),
    );
  } catch {
    return [];
  }
}

function saveSkills(skills: SkillCard[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(skills));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

interface CustomArenaSkillsState {
  skills: SkillCard[];
  upsertSkill: (card: SkillCard) => void;
  deleteSkill: (id: string) => void;
  clearAll: () => void;
}

export const useCustomArenaSkillsStore = create<CustomArenaSkillsState>((set) => ({
  skills: loadSkills(),
  upsertSkill: (card) =>
    set((state) => {
      const normalized: SkillCard = { ...card, custom: true };
      const idx = state.skills.findIndex((s) => s.id === normalized.id);
      const next =
        idx >= 0
          ? state.skills.map((s, i) => (i === idx ? normalized : s))
          : [...state.skills, normalized];
      saveSkills(next);
      return { skills: next };
    }),
  deleteSkill: (id) =>
    set((state) => {
      const next = state.skills.filter((s) => s.id !== id);
      saveSkills(next);
      return { skills: next };
    }),
  clearAll: () => {
    saveSkills([]);
    set({ skills: [] });
  },
}));
