// One theme for both tools: dark unless someone picks light. Kept in localStorage under 'sh-theme',
// the same key the single-page versions used, so a visitor's choice carries over.
import { create } from 'zustand';

export type Theme = 'light' | 'dark';

const root = document.documentElement;
const current = (): Theme => (root.dataset.theme === 'light' ? 'light' : 'dark');

interface ThemeState {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggle: () => void;
}

export const useTheme = create<ThemeState>((set, get) => ({
  theme: current(),
  setTheme: (t) => {
    root.classList.add('theming');
    root.dataset.theme = t;
    try {
      localStorage.setItem('sh-theme', t);
    } catch {
      /* not remembered, still applied */
    }
    set({ theme: t });
    window.dispatchEvent(new Event('hubtheme'));
    setTimeout(() => root.classList.remove('theming'), 350);
  },
  toggle: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),
}));

// another tab changed the theme: follow it
window.addEventListener('storage', (e) => {
  if (e.key !== 'sh-theme' || !e.newValue) return;
  const t: Theme = e.newValue === 'light' ? 'light' : 'dark';
  root.dataset.theme = t;
  useTheme.setState({ theme: t });
  window.dispatchEvent(new Event('hubtheme'));
});
