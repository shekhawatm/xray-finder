// Saved searches (this browser only). Same payload as the single-page version saved, so old ones load.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { isNetKey, NET } from './data';
import type { FormVals } from './query';

/** What X-Ray Finder stores as a saved search's payload. */
export interface SavedXray {
  name: string;
  net: string;
  v: Partial<FormVals>;
  /** Present when it was saved in Raw mode. */
  raw?: string;
}

export type SavedItem = SavedXray & { _id: string; _name: string };

interface Props {
  items: SavedItem[];
  saveRef: RefObject<HTMLButtonElement>;
  /** Returns true when it saved, so the name box can clear. */
  onSave: (name: string) => boolean;
  onLoad: (s: SavedItem) => void;
  onDelete: (id: string) => void;
}

export function SavedPanel({ items, saveRef, onSave, onLoad, onDelete }: Props) {
  const [name, setName] = useState('');
  // Delete asks for a second click within 3 s
  const [armed, setArmed] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef(new Map<string, number>());

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => clearTimeout(id));
  }, []);

  const del = (id: string) => {
    if (!armed.has(id)) {
      setArmed((a) => new Set(a).add(id));
      clearTimeout(timers.current.get(id));
      timers.current.set(id, window.setTimeout(() => {
        timers.current.delete(id);
        setArmed((a) => { const n = new Set(a); n.delete(id); return n; });
      }, 3000));
      return;
    }
    onDelete(id);
  };

  return (
    <details className="card fold" open={items.length > 0 || undefined}>
      <summary className="card-title">Saved searches{items.length ? ` (${items.length})` : ''}</summary>
      <form className="save-row" onSubmit={(e) => { e.preventDefault(); if (onSave(name)) setName(''); }}>
        <label className="sr-only" htmlFor="sname">Name for this search</label>
        <input type="text" id="sname" placeholder="Name it, e.g. Designers, Bangalore" autoComplete="off" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn" type="submit" id="save" ref={saveRef}>Save</button>
      </form>
      <div id="savedList">
        {!items.length ? (
          <p className="hint">Nothing saved yet. Saved searches stay in this browser only.</p>
        ) : (
          <ul className="saved-list">
            {items.map((s) => (
              <li className="saved" key={s._id}>
                <span className="saved-name">
                  <b>{s.name}</b>
                  <span>{(isNetKey(s.net) ? NET[s.net].label : '') + (s.raw ? ' · written by hand' : '')}</span>
                </span>
                <span className="saved-btns">
                  <button type="button" className="chip" onClick={() => onLoad(s)}>Load</button>
                  <button type="button" className={armed.has(s._id) ? 'chip danger armed' : 'chip danger'} onClick={() => del(s._id)}>
                    {armed.has(s._id) ? 'Press again to delete' : 'Delete'}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
