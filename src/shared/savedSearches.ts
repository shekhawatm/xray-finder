// Saved searches, kept in this browser only. Stored exactly as the single-page versions stored them
// (localStorage 'hub.v1.searches', a map of id -> record), so searches people already saved still show up.
import { create } from 'zustand';
import type { ToolId } from './types';
import { store, uid } from './util';

const KEY = 'hub.v1.searches';

export interface SavedRecord<P = unknown> {
  tool: ToolId;
  name: string;
  payload: P;
  by: string | null;
  at: number;
}

type RecordMap = Record<string, SavedRecord>;

interface SavedState {
  records: RecordMap;
  add: <P>(tool: ToolId, name: string, payload: P) => string;
  remove: (id: string) => void;
}

const read = (): RecordMap => {
  const m = store.get<RecordMap>(KEY, {});
  return m && typeof m === 'object' ? m : {};
};

export const useSaved = create<SavedState>((set, get) => ({
  records: read(),
  add: (tool, name, payload) => {
    const id = uid();
    const records = { ...get().records, [id]: { tool, name, payload, by: null, at: Date.now() } };
    store.set(KEY, records);
    set({ records });
    return id;
  },
  remove: (id) => {
    const records = { ...get().records };
    delete records[id];
    store.set(KEY, records);
    set({ records });
  },
}));

window.addEventListener('storage', (e) => {
  if (e.key === KEY) useSaved.setState({ records: read() });
});

/** This tool's saved searches, newest first, each with its id. */
export function useSavedFor<P>(tool: ToolId): (P & { _id: string; _name: string })[] {
  const records = useSaved((s) => s.records);
  return Object.entries(records)
    .filter(([, r]) => r && r.tool === tool && r.payload)
    .sort(([, a], [, b]) => (b.at || 0) - (a.at || 0))
    .map(([id, r]) => ({ ...(r.payload as P), _id: id, _name: r.name }));
}
