// Fred's speech line and mood. He says one short thing at a time, tilts his head while you type and
// bounces when something good happens (copied, saved, loaded). No idle loops: he only reacts.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FredMood } from '../shared/FredBot';
import { NET, TIPS, type NetKey } from './data';
import { restartClass } from './dom';

export function useHelper(initialNet: NetKey) {
  const bubbleRef = useRef<HTMLParagraphElement>(null);
  const [bubble, setBubble] = useState<string>(NET[initialNet].say);
  const [mood, setMood] = useState<FredMood>('idle');
  /** Set while a message is fresh (4 s); the page's default line doesn't overwrite it meanwhile. */
  const lastMsg = useRef('');
  const timers = useRef<{ mood?: number; say?: number }>({});

  const react = useCallback((m: FredMood, ms: number) => {
    setMood(m);
    clearTimeout(timers.current.mood);
    timers.current.mood = window.setTimeout(() => setMood('idle'), ms);
  }, []);

  /** Say something. happy: a small bounce with it. */
  const say = useCallback((msg: string, happy = false) => {
    setBubble(msg);
    restartClass(bubbleRef.current, 'pop');
    lastMsg.current = msg;
    clearTimeout(timers.current.say);
    timers.current.say = window.setTimeout(() => { lastMsg.current = ''; }, 4000);
    if (happy) react('happy', 700);
  }, [react]);

  /** A network was picked. */
  const turn = useCallback((_k: NetKey) => react('happy', 700), [react]);

  /** Someone typed: Fred tilts his head until they pause. */
  const typing = useCallback(() => react('tilt', 900), [react]);

  const clearLast = useCallback(() => { lastMsg.current = ''; }, []);

  /** The page changed: show its default line unless a fresh message is up. */
  const settle = useCallback((msg: string) => { if (!lastMsg.current) setBubble(msg); }, []);

  const onClick = useCallback(() => say(TIPS[Math.floor(Math.random() * TIPS.length)], true), [say]);

  useEffect(() => {
    const t = timers.current;
    return () => { clearTimeout(t.mood); clearTimeout(t.say); };
  }, []);

  return { bubbleRef, bubble, mood, say, turn, typing, clearLast, settle, onClick };
}

export type HelperApi = ReturnType<typeof useHelper>;
