// The search operators cheat sheet, under Advanced options (open state in localStorage 'pub-ops').
import type { RefObject } from 'react';
import { ICONS } from '../shared/icons';
import { OPS } from './data';

interface Props {
  open: boolean;
  onToggle: () => void;
  toggleRef: RefObject<HTMLButtonElement>;
  /** Index of the operator whose card is shown. */
  active: number | null;
  onOp: (i: number) => void;
  onTry: (i: number) => void;
}

export function Operators({ open, onToggle, toggleRef, active, onOp, onTry }: Props) {
  const o = active === null ? null : OPS[active];
  return (
    <div className="adv-block">
      <button type="button" className="disclose" aria-controls="opPanel" aria-expanded={open} ref={toggleRef} onClick={onToggle}>
        <span>Search operators, explained</span>
        {ICONS.chev}
      </button>
      <div id="opPanel" hidden={!open}>
        <p className="hint">Tap one to add it where your cursor is and see what it does.</p>
        <div className="chips" id="opRow">
          {OPS.map((op, i) => (
            <button key={op.t} type="button" className="chip mono" aria-pressed={i === active} data-op={i} title={op.d} onClick={() => onOp(i)}>
              {op.t}
            </button>
          ))}
        </div>
        {o && active !== null && (
          <div className="opcard" id="opCard">
            <p><b className="mono">{o.t}</b> {o.d}</p>
            <code>{o.ex}</code>
            <p className="hint">{o.b}</p>
            <button className="btn ghost" type="button" id="tryEx" onClick={() => onTry(active)}>Try this example</button>
          </div>
        )}
      </div>
    </div>
  );
}
