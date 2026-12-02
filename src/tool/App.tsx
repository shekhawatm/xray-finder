// X-Ray Finder: pick a network, describe the person, open a Google X-ray search.
// State lives here; the string building is pure (query.ts) and each panel is its own component.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { site } from '../config';
import { useCommands } from '../shared/commands';
import { useSaved, useSavedFor } from '../shared/savedSearches';
import { Shell } from '../shared/Shell';
import type { Command } from '../shared/types';
import { jumpTo, store } from '../shared/util';
import { isNetKey, NET, NET_KEYS, OPS, ROLES, type NetKey, type Network } from './data';
import { restartClass, shown } from './dom';
import { Helper } from './Helper';
import { ExplainPanel, StepsPanel } from './InfoPanels';
import { BuilderForm, JdPanel, RawPanel } from './Inputs';
import { Operators } from './Operators';
import { OutputPanel } from './OutputPanel';
import { NetworkTabs, QuickStart } from './Pickers';
import {
  addRecruiterTerms, appendTerm, build, currentString, DEFAULT_FORM, EMPTY_FORM, exampleRaw, insertText, jdToast,
  mergeVals, parseJd, split, suggestions, tidy, words, type FormVals, type Mode, type TextFieldId,
} from './query';
import { SavedPanel, type SavedItem, type SavedXray } from './SavedPanel';
import { useHelper } from './useHelper';

// localStorage keys, unchanged from the single-page version
const K_NET = 'xf-net'; // JSON string
const K_FORM = 'xf-form'; // JSON FormVals
const K_OPS = 'pub-ops'; // plain '1' or '0'

const readNet = (): NetKey => {
  const k = store.get<unknown>(K_NET, 'linkedin');
  return isNetKey(k) ? k : 'linkedin';
};
const readOps = (): boolean => {
  try { return localStorage.getItem(K_OPS) === '1'; } catch { return false; }
};
const textOf = (el: HTMLElement) => (el.textContent || '').replace(/\s+/g, ' ').trim();

export function App() {
  const [net, setNet] = useState<NetKey>(readNet);
  const n: Network = NET[net];
  const h = useHelper(net);
  const [mode, setModeState] = useState<Mode>('builder');
  const [form, setForm] = useState<FormVals>(() => mergeVals(EMPTY_FORM, store.get<unknown>(K_FORM, DEFAULT_FORM)));
  const [raw, setRaw] = useState('');
  const [opsOpen, setOpsOpen] = useState(readOps);
  const [opCard, setOpCard] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [liveText, setLiveText] = useState('Live');
  const [renders, setRenders] = useState(0); // bumped where the original re-rendered without a state change

  const savedItems = useSavedFor<SavedXray>('xray');
  const addSaved = useSaved((s) => s.add);
  const removeSaved = useSaved((s) => s.remove);

  const lastField = useRef<TextFieldId>('inc');
  const titleRef = useRef<HTMLInputElement>(null);
  const incRef = useRef<HTMLInputElement>(null);
  const excRef = useRef<HTMLInputElement>(null);
  const rawRef = useRef<HTMLTextAreaElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLSpanElement>(null);
  const goGRef = useRef<HTMLAnchorElement>(null);
  const goNRef = useRef<HTMLAnchorElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const mBRef = useRef<HTMLButtonElement>(null);
  const mRRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef(new Map<NetKey, HTMLButtonElement>());
  const roleRefs = useRef(new Map<string, HTMLButtonElement>());
  const caret = useRef<{ el: HTMLInputElement | HTMLTextAreaElement; pos: number } | null>(null);
  const toastT = useRef<number>();
  const lastChange = useRef(0);

  const built = useMemo(() => build(net, form), [net, form]);
  const str = currentString(mode, raw, built);
  const has = !!str;
  const w = words(str);

  /* ---------- what changed since the last string: highlight and the Live tick ---------- */
  const [shownStr, setShownStr] = useState<{ str: string; prev: string | null }>({ str, prev: null });
  const prev = shownStr.str === str ? shownStr.prev : shownStr.str;
  useLayoutEffect(() => {
    if (shownStr.str === str) return;
    setShownStr({ str, prev: shownStr.str });
    if (str) {
      lastChange.current = Date.now();
      restartClass(liveRef.current, 'tick');
      setLiveText('Updated just now');
    }
  }, [str, shownStr]);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (lastChange.current && Date.now() - lastChange.current > 4000) setLiveText('Live');
    }, 2000);
    return () => clearInterval(id);
  }, []);

  // after an operator is inserted, put the caret where it belongs
  useLayoutEffect(() => {
    const c = caret.current;
    if (!c) return;
    caret.current = null;
    try { c.el.setSelectionRange(c.pos, c.pos); } catch { /* not a text control */ }
  });

  /* ---------- persistence ---------- */
  useEffect(() => { if (mode !== 'raw') store.set(K_FORM, form); }, [form, mode]);
  useEffect(() => {
    try { localStorage.setItem(K_OPS, opsOpen ? '1' : '0'); } catch { /* storage unavailable */ }
  }, [opsOpen]);

  /* ---------- Fred's default line whenever the page changes and nothing fresh was said ---------- */
  const sig = useRef({ net, mode, form, raw, renders });
  const { settle } = h;
  useEffect(() => {
    const s = sig.current;
    if (s.net === net && s.mode === mode && s.form === form && s.raw === raw && s.renders === renders) return;
    sig.current = { net, mode, form, raw, renders };
    settle(has ? 'Looks ready. Open it in Google.' : 'Start with a job title. One word is enough.');
  }, [net, mode, form, raw, renders, has, settle]);

  /* ---------- actions ---------- */
  const toast = useCallback((m: string) => {
    setToastMsg(m);
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToastMsg(''), 2500);
  }, []);
  useEffect(() => () => clearTimeout(toastT.current), []);

  const setMode = (m: Mode) => {
    setModeState(m);
    if (m === 'raw' && !raw.trim()) setRaw(built.str);
    setRenders((r) => r + 1);
  };

  const onText = (id: TextFieldId, v: string) => {
    h.typing();
    h.clearLast();
    setForm((f) => ({ ...f, [id]: v }));
  };
  const onRaw = (v: string) => {
    h.typing();
    setRaw(v);
  };

  const pickNet = (k: NetKey, el: HTMLButtonElement) => {
    setNet(k);
    store.set(K_NET, k);
    setRenders((r) => r + 1);
    h.say(NET[k].say);
    h.turn(k);
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const pickRole = (name: string) => {
    const v = ROLES[name];
    setForm((f) => ({ ...f, title: v.title, inc: v.inc, exc: v.exc }));
    if (mode === 'raw') setModeState('builder');
    h.say(name + ' loaded. Add a country.', 'bounce', 'arms');
  };

  const copy = () => {
    const s = str;
    if (!s) { toast('Nothing to copy yet'); return; }
    const done = () => {
      toast('Copied');
      h.say('Copied. Paste it anywhere.', 'email', 'joy');
      restartClass(outRef.current, 'flash');
    };
    const fallback = () => {
      const el = outRef.current, sel = getSelection();
      if (el && sel) {
        const r = document.createRange();
        r.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(r);
      }
      toast('Selected. Press Ctrl+C or ⌘C to copy.');
    };
    try { navigator.clipboard.writeText(s).then(done, fallback); } catch { fallback(); }
  };

  const fillFromJd = (txt: string) => {
    if (!txt.trim()) { toast('Paste a job description first'); return; }
    const r = parseJd(txt);
    if (mode === 'raw') setModeState('builder');
    setForm((f) => ({
      ...f,
      title: r.title,
      inc: r.skills.slice(0, 3).join(', '),
      loc: r.place && !f.loc ? r.place : f.loc,
      exc: f.exc ? f.exc : 'intern, student',
    }));
    toast(jdToast(r));
    h.say('Filled. Check the title and keywords.', 'notes', 'notes');
  };

  const save = (nameInput: string): boolean => {
    if (!str) { toast('Build a search first'); return false; }
    const name = nameInput.trim() || split(form.title, /,/)[0] || 'Search';
    const entry: SavedXray = { name, net, v: { ...form } };
    if (mode === 'raw') entry.raw = raw;
    addSaved('xray', name, entry);
    toast('Saved');
    h.say('Saved. It’s under Saved searches.', 'tasks', 'calendar');
    return true;
  };

  const load = (s: SavedItem) => {
    const k = isNetKey(s.net) ? s.net : 'linkedin';
    setNet(k);
    store.set(K_NET, k);
    if (s.raw) {
      setModeState('raw');
      setRaw(s.raw);
    } else {
      setForm((f) => mergeVals(f, s.v));
      setModeState('builder');
    }
    setRenders((r) => r + 1);
    h.say('Loaded “' + String(s.name) + '”.');
  };

  const del = (id: string) => {
    removeSaved(id);
    toast('Deleted');
  };

  /** Insert at the caret of a field, as if typed there. */
  const insertInto = (el: HTMLInputElement | HTMLTextAreaElement | null, txt: string, cur: number | undefined, apply: (v: string) => void) => {
    if (!el) return;
    el.focus();
    const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
    const r = insertText(el.value, s, e, txt, cur);
    apply(r.value);
    caret.current = { el, pos: r.caret };
  };

  const onOp = (i: number) => {
    const o = OPS[i];
    if (mode === 'raw') insertInto(rawRef.current, o.ins, o.cur, onRaw);
    else if (o.exc) excRef.current?.focus();
    else if (o.bi) {
      const id: TextFieldId = lastField.current === 'title' ? 'title' : 'inc';
      insertInto(id === 'title' ? titleRef.current : incRef.current, o.bi, undefined, (v) => onText(id, v));
    }
    setOpCard(i);
    h.say(o.d, 'notes');
  };

  const tryExample = (i: number) => {
    setModeState('raw');
    setRaw(exampleRaw(net, OPS[i].ex));
    h.say('Loaded. Open it in Google and see what changes.');
  };

  /* ---------- ⌘K palette ---------- */
  useCommands('xray', () => {
    const c: Command[] = [];
    NET_KEYS.forEach((k) => {
      const el = tabRefs.current.get(k);
      if (el) c.push({ group: 'Networks', label: 'Search ' + textOf(el), run: () => { el.click(); jumpTo(el); } });
    });
    Object.keys(ROLES).forEach((r) => {
      const el = roleRefs.current.get(r);
      if (el) c.push({ group: 'Roles', label: textOf(el), run: () => { el.click(); jumpTo(el); } });
    });
    const actions: [RefObject<HTMLElement>, string | null][] = [
      [goGRef, 'Open the search in Google'],
      [goNRef, null],
      [copyRef, 'Copy the search string'],
      [saveRef, 'Save this search'],
      [mRRef, 'Write a raw string'],
      [mBRef, 'Use the builder'],
    ];
    actions.forEach(([ref, label]) => {
      const el = ref.current;
      if (shown(el)) c.push({ group: 'Actions', label: label ?? textOf(el), run: () => el.click() });
    });
    const ot = toggleRef.current;
    if (ot) c.push({ group: 'Actions', label: (ot.getAttribute('aria-expanded') === 'true' ? 'Hide' : 'Show') + ' Boolean operators', run: () => { ot.click(); jumpTo(ot); } });
    return c;
  });

  /* ---------- derived view ---------- */
  const isRaw = mode === 'raw';
  const native = n.native && !isRaw ? { label: n.nativeLabel ?? 'Open natively', href: n.native(built.core), on: !!built.core } : null;
  const note = w > 32
    ? 'This string is longer than the 32 words Google reads, so the last exclusions may be ignored. Drop a title variation or a keyword, or untick Leave out India.'
    : !isRaw && form.noin && !/india/i.test(form.loc)
      ? 'India and its main cities are excluded. Google sometimes drops exclusions on long strings, so skim the first page of results.'
      : '';

  return (
    <Shell site={site} heroTextClass="heroText" helper={<Helper h={h} />}>
      <NetworkTabs net={net} onPick={pickNet} refs={tabRefs} />
      <QuickStart onPick={pickRole} refs={roleRefs} />

      <div className="modebar">
        <div className="seg" role="group" aria-label="Mode">
          <button type="button" className={isRaw ? '' : 'on'} id="mB" ref={mBRef} onClick={() => setMode('builder')}>Builder</button>
          <button type="button" className={isRaw ? 'on' : ''} id="mR" ref={mRRef} onClick={() => setMode('raw')}>Raw string</button>
        </div>
        <span className="hint" id="modeHint" style={{ margin: 0 }}>
          {isRaw ? 'Write any Boolean string yourself.' : 'Fill the boxes. The string builds itself.'}
        </span>
      </div>

      <Operators open={opsOpen} onToggle={() => setOpsOpen((o) => !o)} toggleRef={toggleRef} active={opCard} onOp={onOp} onTry={tryExample} />

      <div className="cols">
        <div className="stack">
          <RawPanel
            hidden={!isRaw}
            value={raw}
            inputRef={rawRef}
            onInput={onRaw}
            onFromBuilder={() => { setRaw(built.str); h.say('Loaded the builder string. Edit away.'); }}
            onTidy={() => setRaw((r) => tidy(r))}
          />
          <BuilderForm
            hidden={isRaw}
            form={form}
            li={!!n.li}
            suggestions={suggestions(form.title)}
            refs={{ title: titleRef, inc: incRef, exc: excRef }}
            onText={onText}
            onEdu={(v) => { h.clearLast(); setForm((f) => ({ ...f, edu: v })); }}
            onNoin={(v) => { h.clearLast(); setForm((f) => ({ ...f, noin: v })); }}
            onFocusField={(id) => { lastField.current = id; }}
            onSuggest={(t) => setForm((f) => ({ ...f, title: appendTerm(f.title, t) }))}
            onAddRecruiter={() => setForm((f) => ({ ...f, exc: addRecruiterTerms(f.exc) }))}
          />
          <JdPanel onFill={fillFromJd} />
        </div>

        <div className="stack">
          <OutputPanel
            str={str}
            prev={prev}
            raw={isRaw}
            words={w}
            liveText={liveText}
            native={native}
            toast={toastMsg}
            note={note}
            refs={{ out: outRef, live: liveRef, goG: goGRef, goN: goNRef, copy: copyRef }}
            onGoogle={() => h.say('Opening Google. Skim page one, then refine.', 'laptop', 'magnify')}
            onNative={() => h.say('Opening it natively. Your own login applies there.', 'laptop', 'typing')}
            onCopy={copy}
          />
          <ExplainPanel str={str} />
          <SavedPanel items={savedItems} saveRef={saveRef} onSave={save} onLoad={load} onDelete={del} />
          <StepsPanel n={n} />
        </div>
      </div>

      <p className="foot">Results are public pages that search engines have indexed. Google reads only the first 32 words of a query, so long strings can lose their last exclusions. Skim page one, then tighten.</p>
    </Shell>
  );
}
