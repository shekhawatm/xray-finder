// The search string: highlighted output, word meter, open/copy buttons, toast and warning note.
import { Fragment, type RefObject } from 'react';
import { tokens } from './query';

/** Disabled links point nowhere and say so, like the original's setLink(). */
const link = (href: string, on: boolean) => ({ href: on ? href : '#', 'aria-disabled': on ? ('false' as const) : ('true' as const) });

interface Props {
  str: string;
  /** The string shown before this one, for highlighting what changed. */
  prev: string | null;
  raw: boolean;
  words: number;
  liveText: string;
  native: { label: string; href: string; on: boolean } | null;
  toast: string;
  note: string;
  refs: {
    out: RefObject<HTMLDivElement>;
    live: RefObject<HTMLSpanElement>;
    goG: RefObject<HTMLAnchorElement>;
    goN: RefObject<HTMLAnchorElement>;
    copy: RefObject<HTMLButtonElement>;
  };
  onGoogle: () => void;
  onNative: () => void;
  onCopy: () => void;
}

export function OutputPanel({ str, prev, raw, words, liveText, native, toast, note, refs, onGoogle, onNative, onCopy }: Props) {
  const has = !!str;
  const q = encodeURIComponent(str);
  return (
    <div className="panel">
      <div className="outhead">
        <div className="lbl">Search string</div>
        <span className="live" id="live" ref={refs.live}><span className="dot" /><span id="liveText">{liveText}</span></span>
        <span className={words > 32 ? 'meter warn' : 'meter'} id="meter">{has ? `${words} of 32 words Google reads` : ''}</span>
      </div>
      <div className={has ? 'out' : 'out empty'} id="out" ref={refs.out}>
        {has ? (
          // keyed by the string so new tokens remount and their highlight animation plays
          <Fragment key={str}>
            {tokens(str, prev).map((t, i) => {
              const inner = t.cls ? <span className={t.cls}>{t.text}</span> : t.text;
              return t.mark ? <mark key={i}>{inner}</mark> : <Fragment key={i}>{inner}</Fragment>;
            })}
          </Fragment>
        ) : raw ? (
          'Write a string on the left, or press Start from the builder string.'
        ) : (
          'Add a job title or a keyword to see the search string.'
        )}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <a className="btn p" id="goG" {...link('https://www.google.com/search?q=' + q, has)} target="_blank" rel="noopener noreferrer" ref={refs.goG} onClick={onGoogle}>Open in Google</a>
        <a
          className="btn"
          id="goN"
          {...(native ? link(native.href, native.on) : { href: '#' })}
          target="_blank"
          rel="noopener noreferrer"
          hidden={!native}
          ref={refs.goN}
          onClick={onNative}
        >
          {native ? native.label : 'Open natively'}
        </a>
        <button className="btn" type="button" id="copy" ref={refs.copy} onClick={onCopy}>Copy</button>
      </div>
      <div className="row" style={{ marginTop: 10, gap: 14 }}>
        <span className="hint" style={{ margin: 0 }}>Also try:</span>
        <a className="link" id="goB" {...link('https://www.bing.com/search?q=' + q, has)} target="_blank" rel="noopener noreferrer">Bing</a>
        <a className="link" id="goD" {...link('https://duckduckgo.com/?q=' + q, has)} target="_blank" rel="noopener noreferrer">DuckDuckGo</a>
      </div>
      <div className="toast" id="toast" role="status">{toast}</div>
      <div className="note" id="note" hidden={!note}>{note}</div>
    </div>
  );
}
