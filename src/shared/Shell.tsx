// The page around each tool: nav, centred hero, the tool framed as one app window (Fred in its
// title bar), then how it works, features, a call to action and a footer. Same markup and classes
// the single-page versions ended up with, so the existing CSS styles it unchanged.
import type { ReactNode } from 'react';
import { useCommands } from './commands';
import { ICONS } from './icons';
import { Nav } from './Nav';
import { Palette } from './Palette';
import { useTheme } from './theme';
import type { FeatureIcon, SiteConfig } from './types';
import { modKey, safeUrl } from './util';

const FeatSvg = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

const FEATURE_ICONS: Record<FeatureIcon, ReactNode> = {
  globe: <FeatSvg><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5s1.3-6.1 3.9-8.5z" /></FeatSvg>,
  layers: <FeatSvg><path d="m12 4 8.5 4.5L12 13 3.5 8.5z" /><path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" /></FeatSvg>,
  spark: <FeatSvg><path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.6 2.6M15.4 15.4 18 18M6 18l2.6-2.6M15.4 8.6 18 6" /></FeatSvg>,
  doc: <FeatSvg><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z" /><path d="M14 3.5v4h4M10 12h5M10 15.5h5" /></FeatSvg>,
  gauge: <FeatSvg><path d="M4.5 17a8 8 0 1 1 15 0" /><path d="m12 13 4-4" /></FeatSvg>,
  bookmark: <FeatSvg><path d="M7 4h10a.5.5 0 0 1 .5.5V20l-5.5-3.5L6.5 20V4.5A.5.5 0 0 1 7 4z" /></FeatSvg>,
  copy: <FeatSvg><rect x="8" y="8" width="11.5" height="11.5" rx="2" /><path d="M15.5 8V5.5a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H8" /></FeatSvg>,
  slider: <FeatSvg><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></FeatSvg>,
  lock: <FeatSvg><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></FeatSvg>,
};

interface ShellProps {
  site: SiteConfig;
  /** Fred and his speech bubble; shown in the app window's title bar. */
  helper?: ReactNode;
  /** Extra hero content under the call to action (Boolean Stringer's live note). */
  heroExtra?: ReactNode;
  /** Class on the hero's text column ('heroText' in X-Ray Finder). */
  heroTextClass?: string;
  /** The tool itself. */
  children: ReactNode;
}

export function Shell({ site, helper, heroExtra, heroTextClass, children }: ShellProps) {
  const L = site.landing;
  const toggleTheme = useTheme((s) => s.toggle);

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
      { group: 'Go to', label: 'Features', run: () => { location.hash = '#features'; } },
      ...otherLinks,
      {
        group: 'Settings',
        label: useTheme.getState().theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        run: toggleTheme,
      },
    ];
  });

  return (
    <>
      <div className="sh-aura" aria-hidden="true" />
      <Nav self={site.self} links={site.links} />
      <div className="wrap">
        <div className="top">
          <span className="eyebrow"><i className="pub-dot" />{L.hero.eyebrow}</span>
        </div>
        <div className="hero">
          <div className={heroTextClass}>
            <h1>{L.hero.title}</h1>
            <p className="sub">{L.hero.sub}</p>
            <div className="pubcta">
              <a className="btn p" href="#app">Start searching {ICONS.arrow}</a>
              <span className="pk-hint">or press <kbd>{modKey}</kbd><kbd>K</kbd></span>
            </div>
            {heroExtra}
          </div>
        </div>
        <div className="pubstage">
          <section className="pubapp" id="app" aria-label={L.appName}>
            <div className="pubapp-bar">
              <span className="pubapp-lights" aria-hidden="true"><i /><i /><i /></span>
              <span className="pubapp-name">{L.appName}</span>
              {helper}
            </div>
            <div className="pubapp-body">{children}</div>
          </section>
        </div>
        <div className="publand">
          <section className="pl-sec" id="how" aria-labelledby="howH">
            <p className="pl-eyebrow">How it works</p>
            <h2 id="howH">{L.howTitle}</h2>
            {L.howSub && <p className="pl-sub">{L.howSub}</p>}
            <ol className="pl-steps">
              {L.steps.map(([t, d], i) => (
                <li className="pl-step" key={t}>
                  <span className="pl-n">{i + 1}</span>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </li>
              ))}
            </ol>
          </section>
          <section className="pl-sec" id="features" aria-labelledby="featH">
            <p className="pl-eyebrow">Features</p>
            <h2 id="featH">{L.featTitle}</h2>
            {L.featSub && <p className="pl-sub">{L.featSub}</p>}
            <ul className="pl-feats">
              {L.features.map(([ic, t, d]) => (
                <li className="pl-feat" key={t}>
                  <span className="pl-ic">{FEATURE_ICONS[ic] ?? FEATURE_ICONS.spark}</span>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </li>
              ))}
            </ul>
          </section>
          <section className="pl-cta" aria-labelledby="ctaH">
            <div>
              <h2 id="ctaH">{L.ctaTitle}</h2>
              <p>{L.ctaText}</p>
            </div>
            <div className="pl-cta-btns">
              <a className="btn pl-light" href="#app">Start searching {ICONS.arrow}</a>
              {L.other && <a className="btn pl-ghost" href={safeUrl(L.other.url)}>Try {L.other.name}</a>}
            </div>
          </section>
          <footer className="pl-foot">
            <span><b>Sourcing Tools</b> · Free, no sign-in, nothing leaves your browser.</span>
            <span>
              {L.byUrl && <a href={safeUrl(L.byUrl)} target="_blank" rel="noopener noreferrer">Made by {L.by}</a>}
            </span>
          </footer>
        </div>
      </div>
      <Palette />
    </>
  );
}
