// The page around each tool, in one calm column: a short top bar, the title with Fred and one line on
// what the tool does, the tool itself, then a brief "how it works" and what's included.
import type { ReactNode } from 'react';
import { useCommands } from './commands';
import { Nav } from './Nav';
import { Palette } from './Palette';
import { useTheme } from './theme';
import type { SiteConfig } from './types';
import { safeUrl } from './util';

interface ShellProps {
  site: SiteConfig;
  /** Fred and his speech line, shown beside the title. */
  helper?: ReactNode;
  /** Extra content under the title line (Boolean Stringer's live note). */
  heroExtra?: ReactNode;
  /** The tool itself. */
  children: ReactNode;
}

const NEXT: Record<string, string> = { light: 'dim', dim: 'dark', dark: 'light' };

export function Shell({ site, helper, heroExtra, children }: ShellProps) {
  const L = site.landing;
  const cycle = useTheme((s) => s.cycle);

  // commands every page shares, after the tool's own
  useCommands('~shell', () => {
    const otherLinks = (Object.entries(site.links) as [keyof typeof site.links, string][])
      .filter(([k]) => k !== site.self)
      .map(([k, u]) => ({
        group: 'Go to',
        label: 'Open ' + (k === 'xray' ? 'X-Ray Finder' : 'Boolean Stringer'),
        run: () => { location.href = safeUrl(u); },
      }));
    return [
      { group: 'Go to', label: 'How it works', run: () => { location.hash = '#how'; } },
      ...otherLinks,
      { group: 'Settings', label: 'Switch to ' + NEXT[useTheme.getState().theme] + ' theme', run: cycle },
    ];
  });

  return (
    <>
      <a className="skip" href="#app">Skip to the tool</a>
      <Nav self={site.self} links={site.links} />
      <main className="page">
        <section className="intro" aria-labelledby="appTitle">
          {helper}
          <div className="intro-text">
            <p className="eyebrow">{L.hero.eyebrow}</p>
            <h1 id="appTitle">{L.appName}</h1>
            <p className="lede">{L.hero.sub}</p>
            {heroExtra}
          </div>
        </section>

        <section className="tool" id="app" aria-label={L.appName}>
          {children}
        </section>

        <section className="how" id="how" aria-labelledby="howH">
          <h2 id="howH">How it works</h2>
          <ol className="how-steps">
            {L.steps.map(([t, d], i) => (
              <li key={t}>
                <span className="how-n" aria-hidden>{i + 1}</span>
                <span><b>{t}.</b> {d}</span>
              </li>
            ))}
          </ol>
          <h2 className="how-h2">What’s included</h2>
          <ul className="feats">
            {L.features.map(([, t, d]) => (
              <li key={t}><b>{t}.</b> {d}</li>
            ))}
          </ul>
        </section>

        <footer className="foot">
          <span>Free, no sign-in. Nothing leaves your browser.</span>
          {L.other && <a href={safeUrl(L.other.url)}>Try {L.other.name}</a>}
          {L.byUrl && <a href={safeUrl(L.byUrl)} target="_blank" rel="noopener noreferrer">Made by {L.by}</a>}
        </footer>
      </main>
      <Palette />
    </>
  );
}
