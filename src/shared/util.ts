// Small helpers both tools use.

/** Only https links leave the page; anything else falls back to this tool's home. */
export const safeUrl = (u: string | undefined): string => (/^https:\/\//.test(u ?? '') ? (u as string) : './');

export const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const modKey = isMac ? '⌘' : 'Ctrl';

/** Unique enough id for items kept in this browser. */
export const uid = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Read and write JSON in localStorage without ever throwing (private windows, blocked storage). */
export const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : (JSON.parse(v) as T);
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable: the tool still works, it just won't remember */
    }
  },
};

/** Scroll an element into the middle of the view. */
export const jumpTo = (el: Element | null | undefined): void => {
  el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
};
