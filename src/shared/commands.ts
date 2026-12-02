// The ⌘K palette asks every registered source for its commands each time it opens,
// so the list always reflects what's on screen right now.
import { useEffect, useRef } from 'react';
import { create } from 'zustand';
import type { Command } from './types';

type Source = () => Command[];

interface CommandState {
  sources: Map<string, Source>;
  register: (id: string, src: Source) => () => void;
}

export const useCommandRegistry = create<CommandState>((set, get) => ({
  sources: new Map(),
  register: (id, src) => {
    const next = new Map(get().sources);
    next.set(id, src);
    set({ sources: next });
    return () => {
      const m = new Map(get().sources);
      m.delete(id);
      set({ sources: m });
    };
  },
}));

/** Collect every command, in registration order. */
export const allCommands = (): Command[] =>
  [...useCommandRegistry.getState().sources.entries()]
    // sources whose id starts with '~' (the shell's shared commands) always come last
    .sort(([a], [b]) => Number(a.startsWith('~')) - Number(b.startsWith('~')))
    .map(([, src]) => src)
    .flatMap((src) => {
    try {
      return src();
    } catch {
      return [];
    }
  });

/**
 * Offer commands to the palette. `build` is read fresh each time the palette opens,
 * so it can close over current state without re-registering.
 */
export function useCommands(id: string, build: Source): void {
  const ref = useRef(build);
  ref.current = build;
  useEffect(() => useCommandRegistry.getState().register(id, () => ref.current()), [id]);
}
