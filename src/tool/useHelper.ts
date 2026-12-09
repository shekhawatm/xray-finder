// Fred and his speech bubble: poses, clips, the outfit per network, idle animations and what he says.
// Motion respects prefers-reduced-motion: then he only changes pose, with no clips, hops or spins.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { preloadClipsWhenIdle, useFred } from '../shared/fred';
import { CLIPS, IDLE, NET, OUTFIT, TABCLIP, TIPS, type Clip, type NetKey, type Pose } from './data';
import { prefersReducedMotion, restartClass } from './dom';

const isClip = (c: string): c is Clip => Object.prototype.hasOwnProperty.call(CLIPS, c);

export function useHelper(initialNet: NetKey) {
  const fred = useFred();
  const { hostRef, play } = fred;
  const bubbleRef = useRef<HTMLParagraphElement>(null);
  const reduced = useMemo(prefersReducedMotion, []);

  const [bubble, setBubble] = useState<string>(NET[initialNet].say);
  const [pose, setPoseState] = useState<Pose>(OUTFIT[initialNet] ?? 'hips');
  const poseNow = useRef<Pose>(pose);
  const idlePose = useRef<Pose>(OUTFIT[initialNet] ?? 'hips');
  /** Set while a message is fresh (4 s); the page's default line doesn't overwrite it meanwhile. */
  const lastMsg = useRef('');
  const busyUntil = useRef(0);
  const timers = useRef<{ pose?: number; say?: number; typing?: number }>({});
  const loose = useRef(new Set<number>()); // fire-and-forget timers, cleared on unmount

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => { loose.current.delete(id); fn(); }, ms);
    loose.current.add(id);
  }, []);

  const setPose = useCallback((k: Pose, hop?: boolean) => {
    poseNow.current = k;
    setPoseState(k);
    if (hop && !reduced) restartClass(hostRef.current, 'hop');
  }, [hostRef, reduced]);

  const clip = useCallback((name: string) => {
    if (reduced || !isClip(name) || document.hidden) return;
    play(name, CLIPS[name]);
    busyUntil.current = Date.now() + CLIPS[name];
  }, [play, reduced]);

  /** Change outfit for a network: a quick spin, the new pose, then the network's clip. */
  const turn = useCallback((k: NetKey) => {
    idlePose.current = OUTFIT[k] || 'hips';
    const host = hostRef.current;
    if (!reduced && host) {
      restartClass(host, 'spin');
      later(() => host.classList.remove('spin'), 1000);
    }
    later(() => setPose(idlePose.current), 230);
    later(() => clip(TABCLIP[k] || 'wave'), 1000);
  }, [clip, hostRef, later, reduced, setPose]);

  /** Say something; optionally strike a pose for a few seconds and play a clip. */
  const say = useCallback((msg: string, p?: Pose, c?: Clip) => {
    setBubble(msg);
    restartClass(bubbleRef.current, 'pop');
    lastMsg.current = msg;
    clearTimeout(timers.current.say);
    timers.current.say = window.setTimeout(() => { lastMsg.current = ''; }, 4000);
    if (p) {
      setPose(p, true);
      clearTimeout(timers.current.pose);
      timers.current.pose = window.setTimeout(() => setPose(idlePose.current), 3200);
    }
    if (c) clip(c);
  }, [clip, setPose]);

  /** Someone typed in a field: Fred works on his laptop until they pause. */
  const typing = useCallback(() => {
    if (poseNow.current !== 'laptop') setPose('laptop');
    clearTimeout(timers.current.typing);
    timers.current.typing = window.setTimeout(() => setPose(idlePose.current), 1400);
  }, [setPose]);

  const clearLast = useCallback(() => { lastMsg.current = ''; }, []);

  /** The page changed: show its default line unless a fresh message is up. */
  const settle = useCallback((msg: string) => { if (!lastMsg.current) setBubble(msg); }, []);

  const onClick = useCallback(() => say(TIPS[Math.floor(Math.random() * TIPS.length)], 'talk', 'wave'), [say]);
  const onDoubleClick = useCallback(() => clip('upside'), [clip]);

  useEffect(() => preloadClipsWhenIdle(['wave', TABCLIP[initialNet], ...Object.keys(CLIPS)]), []); // eslint-disable-line react-hooks/exhaustive-deps

  // every 20 s of quiet, a little idle animation
  useEffect(() => {
    let i = 0;
    const id = window.setInterval(() => {
      if (!document.hidden && Date.now() > busyUntil.current + 8000) clip(IDLE[i++ % IDLE.length]);
    }, 20000);
    return () => clearInterval(id);
  }, [clip]);

  useEffect(() => {
    const t = timers.current, l = loose.current;
    return () => {
      clearTimeout(t.pose); clearTimeout(t.say); clearTimeout(t.typing);
      l.forEach((id) => clearTimeout(id));
      l.clear();
    };
  }, []);

  return { fred, bubbleRef, bubble, pose, say, turn, typing, clearLast, settle, onClick, onDoubleClick };
}

export type HelperApi = ReturnType<typeof useHelper>;
