// One icon set for both tools: 24px grid, 1.6 stroke, round caps.
import type { ReactNode } from 'react';

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

export const ICONS = {
  home: <Svg><path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/></Svg>,
  dash: <Svg><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="4" rx="1.5"/><rect x="13" y="10" width="7" height="10" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/></Svg>,
  roles: <Svg><rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17"/></Svg>,
  report: <Svg><path d="M4 20h16"/><path d="M7 16.5V11M12 16.5V6.5M17 16.5v-4"/></Svg>,
  xray: <Svg><circle cx="10.5" cy="10.5" r="6"/><path d="m20 20-5-5"/><path d="M10.5 7.5v6M7.5 10.5h6"/></Svg>,
  stringer: <Svg><path d="M8 4.5c-2 0-2.5 1-2.5 2.5v2.5c0 1-.7 2-2 2.5 1.3.5 2 1.5 2 2.5V17c0 1.5.5 2.5 2.5 2.5M16 4.5c2 0 2.5 1 2.5 2.5v2.5c0 1 .7 2 2 2.5-1.3.5-2 1.5-2 2.5V17c0 1.5-.5 2.5-2.5 2.5"/></Svg>,
  talent: <Svg><circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.7-3.1 2.9-4.8 5.5-4.8s4.8 1.7 5.5 4.8"/><path d="M15.5 5.3a3.2 3.2 0 0 1 0 6.4M17.5 14.9c1.6.6 2.6 2.2 3 4.6"/></Svg>,
  desk: <Svg><path d="M4 6.5A1.5 1.5 0 0 1 5.5 5H10l2 2.5h6.5A1.5 1.5 0 0 1 20 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/></Svg>,
  wb: <Svg><rect x="4" y="4" width="4.5" height="16" rx="1.2"/><rect x="10" y="4" width="4.5" height="11" rx="1.2"/><rect x="16" y="4" width="4" height="7" rx="1.2"/></Svg>,
  tools: <Svg><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M16.75 13.5v6.5M13.5 16.75H20"/></Svg>,
  chev: <Svg><path d="m7 10 5 5 5-5"/></Svg>,
  arrow: <Svg><path d="M5 12h14M13 6l6 6-6 6"/></Svg>,
  mark: <svg viewBox="0 0 24 24" aria-hidden><circle cx="6" cy="7" r="2.6" fill="currentColor"/><circle cx="18" cy="7" r="2.6" fill="currentColor" opacity=".55"/><circle cx="12" cy="17.5" r="2.6" fill="currentColor" opacity=".8"/><path d="M6 7h12M6 7l6 10.5M18 7l-6 10.5" stroke="currentColor" strokeWidth="1.4" fill="none" opacity=".6"/></svg>,
} as const;

export type IconName = keyof typeof ICONS;
