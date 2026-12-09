// Fred's animations: a smooth hand-off between still poses and animated clips.
// The clips are framed differently from the poses, so each clip takes the pose's exact size and feet
// position, is shifted so his body stays centred, is decoded before it shows, and cross-fades in and out
// (the fade itself is CSS in ui.css: .fred.xf, .fred.playing, img.clip.show).
import { useCallback, useEffect, useRef, type RefObject } from 'react';

const CLIP_CX: Record<string, number> = { wave: 0.43, arms: 0.59, magnify: 0.52, upside: 0.53 }; // body centre in each clip's first frame
const CLIP_SWAP: Record<string, string> = { joy: 'arms' }; // joy shrinks Fred to two-thirds; use ta-da instead
const clipSrc = (n: string) => `fred/clip-${n}.webp`;
const cache: Record<string, HTMLImageElement> = {};

export function preloadClips(names: string[]): void {
  names.forEach((name) => {
    const n = CLIP_SWAP[name] ?? name;
    if (cache[n]) return;
    const i = new Image();
    i.src = clipSrc(n);
    cache[n] = i;
    i.decode?.().catch(() => {});
  });
}

/** After the page settles, fetch the clips one at a time in idle moments so the first play starts at once.
 *  Skipped on data-saver or very slow connections and when motion is reduced (clips never play then). */
export function preloadClipsWhenIdle(names: string[]): () => void {
  let stopped = false;
  try {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (c?.saveData || /(^|-)2g$/.test(c?.effectiveType ?? '')) return () => {};
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  } catch { /* old browsers: just preload */ }
  const queue = [...new Set(names.map((n) => CLIP_SWAP[n] ?? n))];
  const idle = (fn: () => void) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 300));
  const next = () => {
    if (stopped || !queue.length) return;
    const n = queue.shift()!;
    if (cache[n]) return idle(next);
    const i = new Image();
    cache[n] = i;
    i.onload = i.onerror = () => idle(next);
    i.src = clipSrc(n);
  };
  const start = window.setTimeout(() => idle(next), 2500);
  return () => { stopped = true; clearTimeout(start); };
}

export interface FredControls {
  hostRef: RefObject<HTMLButtonElement>;
  clipRef: RefObject<HTMLImageElement>;
  play: (name: string, ms?: number) => void;
  stop: () => void;
}

/** Drive Fred's clip <img> inside his host element. */
export function useFred(): FredControls {
  const hostRef = useRef<HTMLButtonElement>(null);
  const clipRef = useRef<HTMLImageElement>(null);
  const timers = useRef<{ end?: number; hide?: number; xf?: number }>({});

  const crossFade = (host: HTMLElement) => {
    host.classList.add('xf');
    clearTimeout(timers.current.xf);
    timers.current.xf = window.setTimeout(() => host.classList.remove('xf'), 300);
  };

  const stop = useCallback(() => {
    const host = hostRef.current, el = clipRef.current;
    if (!host || !el) return;
    clearTimeout(timers.current.end);
    clearTimeout(timers.current.hide);
    crossFade(host);
    host.classList.remove('playing');
    el.classList.remove('show');
    timers.current.hide = window.setTimeout(() => {
      if (!el.classList.contains('show')) el.hidden = true;
    }, 240);
  }, []);

  const play = useCallback((name: string, ms = 5000) => {
    const host = hostRef.current, el = clipRef.current;
    if (!host || !el) return;
    const n = CLIP_SWAP[name] ?? name;
    clearTimeout(timers.current.end);
    clearTimeout(timers.current.hide);
    const pose = host.querySelector<HTMLImageElement>('img.pose.on') ?? host.querySelector<HTMLImageElement>('img.pose');
    if (pose) {
      const cs = getComputedStyle(pose);
      el.style.height = cs.height;
      el.style.bottom = cs.bottom;
    }
    el.dataset.n = n;
    el.classList.remove('show');
    el.hidden = false;
    el.removeAttribute('src');
    el.src = clipSrc(n); // restart the animation from frame one
    const show = () => {
      if (el.dataset.n !== n) return;
      const w = el.getBoundingClientRect().width || 0;
      el.style.transform = `translateX(calc(-50% + ${((0.5 - (CLIP_CX[n] ?? 0.5)) * w).toFixed(1)}px))`;
      crossFade(host);
      el.classList.add('show');
      host.classList.add('playing');
    };
    const loaded = () =>
      new Promise<void>((res, rej) => {
        if (el.complete && el.naturalWidth) return res();
        el.addEventListener('load', () => res(), { once: true });
        el.addEventListener('error', rej, { once: true });
      });
    (el.decode ? el.decode().catch(loaded) : loaded()).then(show, stop);
    timers.current.end = window.setTimeout(stop, ms + 80);
  }, [stop]);

  useEffect(() => () => {
    clearTimeout(timers.current.end);
    clearTimeout(timers.current.hide);
    clearTimeout(timers.current.xf);
  }, []);

  return { hostRef, clipRef, play, stop };
}
