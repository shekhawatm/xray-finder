// The network tabs and the quick-start role chips above the builder.
import type { MutableRefObject } from 'react';
import { NET, NET_KEYS, ROLES, type NetKey } from './data';

interface TabsProps {
  net: NetKey;
  onPick: (k: NetKey, el: HTMLButtonElement) => void;
  /** Each tab's button, for the palette. */
  refs: MutableRefObject<Map<NetKey, HTMLButtonElement>>;
}

export function NetworkTabs({ net, onPick, refs }: TabsProps) {
  return (
    <div className="tabs" id="tabs" role="tablist" aria-label="Network">
      {NET_KEYS.map((k) => (
        <button
          key={k}
          type="button"
          className={k === net ? 'tab on' : 'tab'}
          role="tab"
          aria-selected={k === net}
          data-k={k}
          ref={(el) => { if (el) refs.current.set(k, el); else refs.current.delete(k); }}
          onClick={(e) => onPick(k, e.currentTarget)}
        >
          {NET[k].label}
        </button>
      ))}
    </div>
  );
}

interface RolesProps {
  onPick: (role: string) => void;
  refs: MutableRefObject<Map<string, HTMLButtonElement>>;
}

export function QuickStart({ onPick, refs }: RolesProps) {
  return (
    <div className="roles" id="roles">
      <span className="lab">Quick start</span>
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
  );
}
