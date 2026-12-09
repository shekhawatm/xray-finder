// Top bar: brand, the other tool, the ⌘K search and the theme switch. Kept to four things.
import { FredBot } from './FredBot';
import { ICONS } from './icons';
import { usePalette } from './Palette';
import { ThemeSwitch } from './ThemeSwitch';
import type { ToolId } from './types';
import { modKey, safeUrl } from './util';

const LABEL: Record<ToolId, string> = { xray: 'X-Ray Finder', stringer: 'Boolean Stringer' };

export function Nav({ self, links }: { self: ToolId; links: Record<ToolId, string> }) {
  const openPalette = usePalette((s) => s.setOpen);
  const other: ToolId = self === 'xray' ? 'stringer' : 'xray';
  return (
    <header className="topbar">
      <nav className="topbar-in" aria-label="Sourcing tools">
        <a className="brand" href="./" aria-label={LABEL[self] + ', home'}>
          <FredBot size={34} />
          <span className="brand-t">Sourcing Tools</span>
        </a>
        <a className="nav-link" href={safeUrl(links[other])} aria-label={"Open " + LABEL[other]} title={LABEL[other]}>
          {ICONS[other]}
          <span>{LABEL[other]}</span>
        </a>
        <button className="nav-search" type="button" aria-label="Search commands" aria-keyshortcuts="Meta+K Control+K" onClick={() => openPalette(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" /></svg>
          <span className="nav-search-t">Search</span>
          <kbd>{modKey}K</kbd>
        </button>
        <ThemeSwitch />
      </nav>
    </header>
  );
}
