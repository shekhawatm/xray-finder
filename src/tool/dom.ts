// Tiny DOM helpers for one-shot CSS animations (pop, hop, spin, tick, flash).
// The classes are toggled on elements whose className React never changes, so they don't clash.

/** Remove and re-add a class so its CSS animation plays again from the start. */
export function restartClass(el: HTMLElement | null, cls: string): void {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // force a reflow so the animation restarts
  el.classList.add(cls);
}

/** Visible on the page right now (the old palette's test). */
export const shown = (el: HTMLElement | null): el is HTMLElement => !!el && !el.hidden && el.offsetParent !== null;

export const prefersReducedMotion = (): boolean => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};
