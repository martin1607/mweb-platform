import { create } from 'zustand';

const initial = () => {
  try {
    return localStorage.getItem('cursos-theme') || 'light';
  } catch {
    return 'light';
  }
};

export const useTheme = create((set, get) => ({
  theme: initial(),
  toggle: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem('cursos-theme', next);
    } catch {
      /* sin almacenamiento */
    }
    document.documentElement.setAttribute('data-theme', next);
    set({ theme: next });
  },
}));