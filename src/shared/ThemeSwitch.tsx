// A small three-way theme switch: Light, Dim, Dark.
import type { ReactNode } from 'react';
import { THEMES, useTheme, type Theme } from './theme';

const ico = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
);
const ICON: Record<Theme, ReactNode> = {
  light: ico(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>),
  dim: ico(<><path d="M3 18h18M6 14.5a6 6 0 0 1 12 0" /><path d="M12 5v2M5.5 8l1.3 1.3M18.5 8l-1.3 1.3" /></>),
  dark: ico(<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />),
};
const NAME: Record<Theme, string> = { light: 'Light', dim: 'Dim', dark: 'Dark' };

export function ThemeSwitch() {
  const theme = useTheme((s) => s.theme);
  const setTheme = useTheme((s) => s.setTheme);
  return (
    <div className="theme-switch" role="group" aria-label="Theme">
      {THEMES.map((t) => (
        <button key={t} type="button" aria-pressed={t === theme} title={NAME[t] + ' theme'} onClick={() => setTheme(t)}>
          {ICON[t]}
          <span className="sr-only">{NAME[t]}</span>
        </button>
      ))}
    </div>
  );
}
