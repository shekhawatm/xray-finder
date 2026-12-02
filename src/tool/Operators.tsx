// The Boolean operators cheat sheet, tucked behind a toggle (open state in localStorage 'pub-ops').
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
    <>
      <button
        type="button"
        className={open ? 'pub-optoggle on' : 'pub-optoggle'}
        aria-controls="opPanel"
        aria-expanded={open}
        ref={toggleRef}
        onClick={onToggle}
      >
        <span>{open ? 'Hide Boolean operators' : 'Show Boolean operators'}</span>
        {ICONS.chev}
      </button>
      <div className="panel" style={{ marginBottom: 16 }} id="opPanel" hidden={!open}>
        <div className="lbl" style={{ marginTop: 0 }}>
          Boolean operators <span style={{ fontWeight: 400 }}>· tap one to insert it and see what it does</span>
        </div>
        <div className="row" id="opRow">
          {OPS.map((op, i) => (
            <button key={op.t} type="button" className={i === active ? 'chip op on' : 'chip op'} data-op={i} title={op.d} onClick={() => onOp(i)}>
              {op.t}
            </button>
          ))}
        </div>
        <div className="opcard" id="opCard" hidden={!o}>
          {o && active !== null && (
            <>
              <div className="opt"><b>{o.t}</b><span>{o.d}</span></div>
              <code>{o.ex}</code>
              <div className="opb">{o.b}</div>
              <div className="row">
                <button className="btn" type="button" id="tryEx" onClick={() => onTry(active)}>Try this example in Raw</button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
