// Where to search (three popular networks, the rest behind "More networks"), the three examples that
// fill the form, and the common-role presets that live under Advanced options.
import { useEffect, useState, type MutableRefObject } from 'react';
import { Brand } from '../shared/brands';
import { ICONS } from '../shared/icons';
import { tabKeys } from '../shared/tabs';
import { NET, NET_KEYS, ROLES, type NetKey } from './data';
import { EXAMPLES } from './examples';
import { groupOf, LIBRARY_COUNT, ROLE_LIBRARY, type LibraryRole } from './library';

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

interface LibraryProps {
  /** The role last loaded, if any. */
  active: LibraryRole | null;
  net: NetKey;
  onPick: (r: LibraryRole) => void;
  onNet: (k: NetKey) => void;
}

/** One-click roles for every function, grouped; after a pick, the networks where that work shows. */
export function RoleLibrary({ active, net, onPick, onNet }: LibraryProps) {
  const [group, setGroup] = useState(groupOf(active));
  // a role picked elsewhere (⌘K, a shared link) opens its own tab
  useEffect(() => { if (active) setGroup(groupOf(active)); }, [active]);
  const g = ROLE_LIBRARY.find((x) => x.id === group) ?? ROLE_LIBRARY[0];
  return (
    <div className="rolelib">
      <span className="field-label" id="libL">One-click roles <span className="rolelib-n">{LIBRARY_COUNT}</span></span>
      <div className="rolelib-groups" role="tablist" aria-labelledby="libL" onKeyDown={tabKeys}>
        {ROLE_LIBRARY.map((x) => (
          <button key={x.id} type="button" role="tab" id={'lib-' + x.id} aria-selected={x.id === g.id} aria-controls="libPanel" tabIndex={x.id === g.id ? 0 : -1} className="rolelib-g" onClick={() => setGroup(x.id)}>{x.label}</button>
        ))}
      </div>
      <div className="rolelib-roles" role="tabpanel" id="libPanel" aria-labelledby={'lib-' + g.id}>
        {g.roles.map((r) => (
          <button key={r.name} type="button" className="example" aria-pressed={active?.name === r.name} onClick={() => onPick(r)}>{r.name}</button>
        ))}
      </div>
      {active && (
        <p className="rolelib-best">
          <span>Best for {active.name}:</span>
          {active.nets.map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={k === net} onClick={() => onNet(k)}><Brand k={k} />{NET[k].label}</button>
          ))}
        </p>
      )}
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
