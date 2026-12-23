import type { KeyboardEvent } from 'react';

/** Arrow keys, Home and End for a row of tabs: moves the focus and picks the tab. */
export function tabKeys(e: KeyboardEvent<HTMLElement>): void {
  const tabs = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')];
  const at = tabs.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  const last = tabs.length - 1;
  const to = e.key === 'ArrowRight' ? (at === last ? 0 : at + 1)
    : e.key === 'ArrowLeft' ? (at === 0 ? last : at - 1)
      : e.key === 'Home' ? 0
        : e.key === 'End' ? last : -1;
  if (to < 0) return;
  e.preventDefault();
  tabs[to].focus();
  tabs[to].click();
}
