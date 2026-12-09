// The result, right under the input: the live search string, then one big Copy button and the
// Open buttons. On phones the buttons stick to the bottom of the screen while the tool is in view.
import { Fragment, type RefObject } from 'react';
import { FredBot } from '../shared/FredBot';
import { tokens } from './query';

/** Disabled links point nowhere and say so, like the original's setLink(). */
const link = (href: string, on: boolean) => ({ href: on ? href : '#', 'aria-disabled': on ? ('false' as const) : ('true' as const) });

interface ResultProps {
  str: string;
  /** The string shown before this one, for highlighting what changed. */
  prev: string | null;
  raw: boolean;
  words: number;
  liveText: string;
  note: string;
  refs: { out: RefObject<HTMLDivElement>; live: RefObject<HTMLSpanElement> };
}

export function ResultPanel({ str, prev, raw, words, liveText, note, refs }: ResultProps) {
  const has = !!str;
  return (
    <div className="result" aria-labelledby="resultL">
      <div className="result-head">
        <span className="field-label" id="resultL">Your search</span>
        {has && (
          <span className="live" id="live" ref={refs.live}><span className="dot" aria-hidden /><span id="liveText">{liveText}</span></span>
        )}
        {has && <span className={words > 32 ? 'meter warn' : 'meter'} id="meter">{words} of 32 words Google reads</span>}
      </div>
      {has ? (
        <div className="out" id="out" ref={refs.out} tabIndex={0} aria-label="Search string">
          {/* keyed by the string so new tokens remount and their highlight animation plays */}
          <Fragment key={str}>
            {tokens(str, prev).map((t, i) => {
              const inner = t.cls ? <span className={t.cls}>{t.text}</span> : t.text;
              return t.mark ? <mark key={i}>{inner}</mark> : <Fragment key={i}>{inner}</Fragment>;
            })}
          </Fragment>
        </div>
      ) : (
        <div className="empty" id="out" ref={refs.out}>
          <FredBot size={56} />
          <p>{raw ? 'Write your search above, or copy in the form’s search.' : 'Type a role above, or tap an example. Your search appears here as you type.'}</p>
        </div>
      )}
      {note && <p className="note" id="note" role="note">{note}</p>}
    </div>
  );
}

interface ActionProps {
  str: string;
  native: { label: string; href: string; on: boolean } | null;
  toast: string;
  /** Plays the soft pulse on Copy once, when the search first becomes ready. */
  pulse: number;
  refs: { goG: RefObject<HTMLAnchorElement>; goN: RefObject<HTMLAnchorElement>; copy: RefObject<HTMLButtonElement> };
  onGoogle: () => void;
  onNative: () => void;
  onCopy: () => void;
}

export function ActionBar({ str, native, toast, pulse, refs, onGoogle, onNative, onCopy }: ActionProps) {
  const has = !!str;
  const q = encodeURIComponent(str);
  return (
    <div className="actions">
      <div className="actions-main">
        <button className="btn primary big" type="button" id="copy" ref={refs.copy} onClick={onCopy} disabled={!has} data-pulse={pulse || undefined} key={pulse}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>
          Copy search
        </button>
        <a className="btn" id="goG" {...link('https://www.google.com/search?q=' + q, has)} target="_blank" rel="noopener noreferrer" ref={refs.goG} onClick={(e) => { if (!has) e.preventDefault(); else onGoogle(); }}>
          Open in Google
        </a>
        {native && (
          <a className="btn" id="goN" {...link(native.href, native.on)} target="_blank" rel="noopener noreferrer" ref={refs.goN} onClick={(e) => { if (!native.on) e.preventDefault(); else onNative(); }}>
            {native.label}
          </a>
        )}
      </div>
      <div className="actions-sub">
        <span className="toast" id="toast" role="status" aria-live="polite">{toast}</span>
        <span className="also">
          Also try{' '}
          <a className="link" id="goB" {...link('https://www.bing.com/search?q=' + q, has)} target="_blank" rel="noopener noreferrer">Bing</a>
          {' · '}
          <a className="link" id="goD" {...link('https://duckduckgo.com/?q=' + q, has)} target="_blank" rel="noopener noreferrer">DuckDuckGo</a>
        </span>
      </div>
    </div>
  );
}
