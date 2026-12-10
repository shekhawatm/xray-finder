// Where to search (three popular networks, the rest behind "More networks"), the three examples that
// fill the form, and the common-role presets that live under Advanced options.
import { useState, type MutableRefObject } from 'react';
import { Brand } from '../shared/brands';
import { ICONS } from '../shared/icons';
import { NET, NET_KEYS, ROLES, type NetKey } from './data';
import { EXAMPLES } from './examples';

/** Always visible. When another network is picked it takes the third slot, so there are never more than three. */
const POPULAR: NetKey[] = ['linkedin', 'github', 'dribbble'];

interface NetProps {
  net: NetKey;
  onPick: (k: NetKey, el: HTMLButtonElement) => void;
  /** Each network's button, for the palette. */
  refs: MutableRefObject<Map<NetKey, HTMLButtonElement>>;
}

export function NetworkPicker({ net, onPick, refs }: NetProps) {
  const [more, setMore] = useState(false);
  const shown: NetKey[] = POPULAR.includes(net) ? POPULAR : [POPULAR[0], POPULAR[1], net];
  const setRef = (k: NetKey) => (el: HTMLButtonElement | null) => { if (el) refs.current.set(k, el); };
  const pill = (k: NetKey) => (
    <button
      key={k}
      type="button"
      className="pill"
      aria-pressed={k === net}
      data-k={k}
      ref={setRef(k)}
      onClick={(e) => { onPick(k, e.currentTarget); setMore(false); }}
    >
      <Brand k={k} />{NET[k].label}
    </button>
  );
  return (
    <div className="field netpick">
      <span className="field-label" id="netLabel">Search on</span>
      <div className="pills" role="group" aria-labelledby="netLabel">
        {shown.map(pill)}
        <button type="button" className="pill pill-more" aria-expanded={more} aria-controls="moreNets" onClick={() => setMore((m) => !m)}>
          {more ? 'Fewer' : 'More networks'} {ICONS.chev}
        </button>
      </div>
      <div className="more-nets" id="moreNets" hidden={!more}>
        {NET_KEYS.filter((k) => !shown.includes(k)).map(pill)}
      </div>
    </div>
  );
}

export function Examples({ onPick }: { onPick: (i: number) => void }) {
  return (
    <div className="examples">
      <span className="examples-l">Try an example:</span>
      {EXAMPLES.map((e, i) => (
        <button key={e.label} type="button" className="example" onClick={() => onPick(i)}>{e.label}</button>
      ))}
    </div>
  );
}

interface RolesProps {
  onPick: (role: string) => void;
  refs: MutableRefObject<Map<string, HTMLButtonElement>>;
}

/** The fuller role presets: titles, keywords and exclusions in one tap. */
export function QuickStart({ onPick, refs }: RolesProps) {
  return (
    <div className="adv-block">
      <span className="field-label" id="rolesL">Start from a common role</span>
      <div className="chips" role="group" aria-labelledby="rolesL">
        {Object.keys(ROLES).map((k) => (
          <button
            key={k}
            type="button"
            className="chip"
            data-role={k}
            ref={(el) => { if (el) refs.current.set(k, el); else refs.current.delete(k); }}
            onClick={() => onPick(k)}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
