// A search as a link. Everything sits after the #, which browsers never send to a server, so a
// shared link still keeps the search between the people who have it.

const KEY = '#s&';
const MAX = 4000;
/** A link needs at least one of these to be a search. */
const NEEDS = ['title', 'inc', 'must', 'loc', 'emp', 'raw'];

/** This page's address, or the other tool's, with `fields` packed after the #. Empty fields are left out. */
export function shareLink(fields: Record<string, string>, page = location.origin + location.pathname): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(fields)) if (v) p.set(k, v);
  return page + KEY + p.toString();
}

/** The fields packed in a link's hash, or null when it isn't a shared search. */
export function readShared(hash: string): Record<string, string> | null {
  if (!hash.startsWith(KEY) || hash.length > MAX) return null;
  const out: Record<string, string> = {};
  new URLSearchParams(hash.slice(KEY.length)).forEach((v, k) => { out[k] = v; });
  return NEEDS.some((k) => out[k]) ? out : null;
}

/** Take the search out of the address bar once it is loaded, so a reload keeps later edits. */
export const clearShared = (): void => {
  if (location.hash.startsWith(KEY)) history.replaceState(null, '', location.pathname + location.search);
};
