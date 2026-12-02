// Raycast-style command palette, built on cmdk: ⌘K (or /) jumps to any network, role or action.
import { Command as Cmdk } from 'cmdk';
import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { allCommands } from './commands';
import { ICONS } from './icons';
import type { Command } from './types';

interface PaletteState {
  open: boolean;
  setOpen: (v: boolean) => void;
}

export const usePalette = create<PaletteState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

export function Palette() {
  const open = usePalette((s) => s.open);
  const setOpen = usePalette((s) => s.setOpen);
  const [items, setItems] = useState<Command[]>([]);
  const [query, setQuery] = useState('');
  const lastFocus = useRef<HTMLElement | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // global shortcuts: ⌘K / Ctrl+K toggles, "/" opens when not typing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!usePalette.getState().open);
      } else if (e.key === '/' && !typing && !usePalette.getState().open) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setOpen]);

  // on open: snapshot the commands, lock scroll, focus the input; on close: give focus back
  useEffect(() => {
    const root = document.documentElement;
    if (open) {
      lastFocus.current = document.activeElement as HTMLElement | null;
      setItems(allCommands());
      setQuery('');
      root.classList.add('pk-lock');
      setTimeout(() => input.current?.focus(), 0);
    } else {
      root.classList.remove('pk-lock');
      lastFocus.current?.focus?.();
    }
  }, [open]);

  const close = () => setOpen(false);
  const run = (c: Command) => {
    close();
    setTimeout(c.run, 30);
  };

  // keep groups in the order their first command appears
  const groups: [string, Command[]][] = [];
  items.forEach((c) => {
    const g = groups.find(([name]) => name === c.group);
    if (g) g[1].push(c);
    else groups.push([c.group, [c]]);
  });

  return (
    <div className="pk" hidden={!open} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <Cmdk
        className="pk-box"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        loop
        filter={(value, search) => (value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            close();
          } else if (e.key === 'Tab') e.preventDefault();
        }}
      >
        <div className="pk-in">
          {ICONS.xray}
          <Cmdk.Input
            ref={input}
            value={query}
            onValueChange={setQuery}
            placeholder="Search networks, roles and actions…"
            aria-label="Search commands"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>esc</kbd>
        </div>
        <Cmdk.List className="pk-list">
          <Cmdk.Empty className="pk-empty">No matches. Try a network or a role.</Cmdk.Empty>
          {groups.map(([name, cmds]) => (
            <Cmdk.Group key={name} heading={name}>
              {cmds.map((c, i) => (
                <Cmdk.Item key={name + i + c.label} value={`${name} ${c.label} #${i}`} className="pk-it" onSelect={() => run(c)}>
                  <span>{c.label}</span>
                  <kbd className="pk-enter">↵</kbd>
                </Cmdk.Item>
              ))}
            </Cmdk.Group>
          ))}
        </Cmdk.List>
        <div className="pk-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
          <span><kbd>↵</kbd> to run</span>
          <span><kbd>esc</kbd> to close</span>
        </div>
      </Cmdk>
    </div>
  );
}
