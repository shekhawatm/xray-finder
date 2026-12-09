// Three themes for both tools: light (default), dim (warm, for night) and dark.
// A choice is kept in localStorage under 'sh-theme', the key both tools already used, so a visitor's
// choice carries over. With no choice saved, the page follows the system's light or dark setting.
import { create } from 'zustand';

export type Theme = 'light' | 'dim' | 'dark';
export const THEMES: Theme[] = ['light', 'dim', 'dark'];

const KEY = 'sh-theme';
const root = document.documentElement;
const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dim' || v === 'dark';

const saved = (): Theme | null => {
  try {
    const v = localStorage.getItem(KEY);
    return isTheme(v) ? v : null;
  } catch {
    return null;
  }
};
const systemDark = (): boolean => {
  try {
    return matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
};
/** The theme index.html already applied before the first paint. */
const current = (): Theme => (isTheme(root.dataset.theme) ? root.dataset.theme : saved() ?? (systemDark() ? 'dark' : 'light'));

const apply = (t: Theme) => {
  root.dataset.theme = t;
  window.dispatchEvent(new Event('hubtheme'));
};

interface ThemeState {
  theme: Theme;
  setTheme: (t: Theme) => void;
  /** Light → dim → dark → light, for the ⌘K palette. */
  cycle: () => void;
}

export const useTheme = create<ThemeState>((set, get) => ({
  theme: current(),
  setTheme: (t) => {
    root.classList.add('theming');
    apply(t);
    try {
      localStorage.setItem(KEY, t);
    } catch {
      /* not remembered, still applied */
    }
    set({ theme: t });
    setTimeout(() => root.classList.remove('theming'), 300);
  },
  cycle: () => get().setTheme(THEMES[(THEMES.indexOf(get().theme) + 1) % THEMES.length]),
}));

// another tab changed the theme: follow it
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  const t = isTheme(e.newValue) ? e.newValue : systemDark() ? 'dark' : 'light';
  apply(t);
  useTheme.setState({ theme: t });
});

// no saved choice: follow the system when it switches between light and dark
try {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (saved()) return;
    const t: Theme = e.matches ? 'dark' : 'light';
    apply(t);
    useTheme.setState({ theme: t });
  });
} catch {
  /* old browsers: keep the current theme */
}
