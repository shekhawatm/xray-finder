// Top bar: the two public tools, the palette button, a "runs in your browser" note and the theme switch.
import { ICONS } from './icons';
import { usePalette } from './Palette';
import { useTheme } from './theme';
import type { ToolId } from './types';
import { modKey, safeUrl } from './util';

const SUN = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const MOON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
  </svg>
);

const TOOLS: { id: ToolId; label: string }[] = [
  { id: 'xray', label: 'X-Ray Finder' },
  { id: 'stringer', label: 'Boolean Stringer' },
];

export function Nav({ self, links }: { self: ToolId; links: Record<ToolId, string> }) {
  const theme = useTheme((s) => s.theme);
  const toggle = useTheme((s) => s.toggle);
  const openPalette = usePalette((s) => s.setOpen);
  const themeLabel = theme === 'dark' ? 'Switch to light' : 'Switch to dark';

  return (
    <nav className="hubnav" aria-label="Sourcing tools">
      <a className="hb" href="./" aria-label="Sourcing Tools home">
        <span className="mk">{ICONS.mark}</span>
        <span>Sourcing Tools</span>
      </a>
      <div className="hm">
        {TOOLS.map((t) =>
          t.id === self ? (
            <a key={t.id} className="hl on" href="./" aria-current="page">
              {ICONS[t.id]}
              <span>{t.label}</span>
            </a>
          ) : (
            <a key={t.id} className="hl" href={safeUrl(links[t.id])}>
              {ICONS[t.id]}
              <span>{t.label}</span>
            </a>
          ),
        )}
        <a className="hl pl-anchor" href="#how"><span>How it works</span></a>
        <a className="hl pl-anchor" href="#features"><span>Features</span></a>
      </div>
      <button className="pk-open" type="button" aria-label="Search commands" onClick={() => openPalette(true)}>
        {ICONS.xray}
        <span>Search</span>
        <kbd>{modKey}</kbd>
        <kbd>K</kbd>
      </button>
      <span className="hs local">
        <i />
        <span>Free · runs in your browser</span>
      </span>
      <button className="ht" type="button" id="hubTheme" title={themeLabel} aria-label={themeLabel} onClick={toggle}>
        {theme === 'dark' ? SUN : MOON}
      </button>
    </nav>
  );
}
