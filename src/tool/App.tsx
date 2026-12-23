// X-Ray Finder: pick a network, describe the person, open a Google X-ray search.
// State lives here; the string building is pure (query.ts) and each panel is its own component.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { site } from '../config';
import { useCommands } from '../shared/commands';
import { useSaved, useSavedFor } from '../shared/savedSearches';
import { JdPanel } from '../shared/JdPanel';
import { placeNote, plain } from '../shared/plain';
import { clearShared, readShared, shareLink } from '../shared/share';
import { SearchTools } from '../shared/SearchTools';
import { Shell } from '../shared/Shell';
import type { Command } from '../shared/types';
import { jumpTo, store } from '../shared/util';
import { isNetKey, NET, NET_KEYS, OPS, ROLES, type NetKey, type Network } from './data';
import { restartClass, shown } from './dom';
import { Helper } from './Helper';
import { ExplainPanel, GithubPanel, StepsPanel } from './InfoPanels';
import { AdvancedFields, LocationInput, MainInput, RawPanel } from './Inputs';
import { Operators } from './Operators';
import { ActionBar, ResultPanel } from './OutputPanel';
import { Examples, NetworkPicker, QuickStart, RoleLibrary } from './Pickers';
import { githubPeople, githubUrl } from './github';
import { readJd } from './jd';
import { findLibraryRole, ROLE_LIBRARY, type LibraryRole } from './library';
import { EXAMPLES } from './examples';
import {
  addRecruiterTerms, appendTerm, build, currentString, DEFAULT_FORM, EMPTY_FORM, exampleRaw, insertText, jdToast,
  mergeVals, split, suggestions, tidy, words, type FormVals, type Mode, type TextFieldId,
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
/** Titles, skills and exclusions exactly as a preset, an example or the first visit filled them: nothing of the person's to lose. */
const untouched = (f: FormVals): boolean =>
  [DEFAULT_FORM, ...Object.values(ROLES), ...ROLE_LIBRARY.flatMap((g) => g.roles), ...EXAMPLES.map((e) => e.v)]
    .some((p) => p.title === f.title && p.inc === f.inc && p.exc === f.exc);
/** What the page opens with: a shared link if there is one, else the search from last time. */
function boot(): { net: NetKey; form: FormVals; raw: string; replaced: FormVals | null } {
  const last = mergeVals(EMPTY_FORM, store.get<unknown>(K_FORM, DEFAULT_FORM));
  const s = readShared(location.hash);
  if (!s) return { net: readNet(), form: last, raw: '', replaced: null };
  return {
    net: isNetKey(s.net) ? s.net : 'linkedin',
    form: s.raw ? last : mergeVals(EMPTY_FORM, { ...s, noin: s.noin === '1' }),
    raw: s.raw ?? '',
    replaced: !s.raw && store.get<unknown>(K_FORM, null) ? last : null,
  };
}
const textOf = (el: HTMLElement) => (el.textContent || '').replace(/\s+/g, ' ').trim();

export function App() {
  const [init] = useState(boot);
  const [net, setNet] = useState<NetKey>(init.net);
  const n: Network = NET[net];
  const h = useHelper(net);
  const [mode, setModeState] = useState<Mode>(init.raw ? 'raw' : 'builder');
  const [form, setForm] = useState<FormVals>(init.form);
  const [raw, setRaw] = useState(init.raw);
  /** The form as it was before a preset or shared link replaced it. */
  const [undoForm, setUndoForm] = useState<FormVals | null>(init.replaced);
  const [opsOpen, setOpsOpen] = useState(readOps);
  const [opCard, setOpCard] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [liveText, setLiveText] = useState('Live');
  const libRole = findLibraryRole(form.title);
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
  const advRef = useRef<HTMLDetailsElement>(null);
  const tabRefs = useRef(new Map<NetKey, HTMLButtonElement>());
  const roleRefs = useRef(new Map<string, HTMLButtonElement>());
  const caret = useRef<{ el: HTMLInputElement | HTMLTextAreaElement; pos: number } | null>(null);
  const toastT = useRef<number>();
  const lastChange = useRef(0);

  /** The form as it was meant: "Brazil, Argentina" is two places. What was typed stays in the boxes. */
  const meant = useMemo(() => plain(form), [form]);
  const built = useMemo(() => build(net, meant), [net, meant]);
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

  // a shared link has been read: tidy the address, and open the next one pasted into this tab
  useEffect(() => {
    clearShared();
    const onHash = () => { if (readShared(location.hash)) location.reload(); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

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

  /** Fill the form from a preset, keeping what was there so it can be brought back. */
  const fill = (v: Partial<FormVals>) => {
    // clicking through several presets still goes back to the search the person wrote
    if (!undoForm && (form.title.trim() || form.inc.trim()) && !untouched(form)) setUndoForm(form);
    setForm((f) => ({ ...f, ...v }));
    if (mode === 'raw') setModeState('builder');
  };
  const undo = () => {
    if (!undoForm) return;
    setForm(undoForm);
    setUndoForm(null);
    h.say('Your search is back.', 'bounce');
  };

  const clear = () => {
    setUndoForm(form);
    setForm(EMPTY_FORM);
    setRaw('');
    setModeState('builder');
    h.say('All clear. Who are we looking for?', 'bounce');
    requestAnimationFrame(() => titleRef.current?.focus());
  };

  const onText = (id: TextFieldId, v: string) => {
    setUndoForm(null);
    h.typing();
    h.clearLast();
    setForm((f) => ({ ...f, [id]: v }));
  };
  const onRaw = (v: string) => {
    h.typing();
    setRaw(v);
  };

  const pickNet = (k: NetKey, el?: HTMLButtonElement) => {
    setNet(k);
    store.set(K_NET, k);
    setRenders((r) => r + 1);
    h.say(NET[k].say);
    h.turn(k);
    void el;
  };

  /** A role from the one-click library: titles, skills and exclusions; the location stays. */
  const pickLib = (r: LibraryRole) => {
    fill({ title: r.title, inc: r.inc, exc: r.exc });
    const best = r.nets[0];
    h.say(best === net ? r.name + ' loaded. ' + NET[best].label + ' is the best place to start.' : r.name + ' loaded. Try ' + NET[best].label + ' first for this role.', 'bounce', 'arms');
  };

  const pickRole = (name: string) => {
    const v = ROLES[name];
    fill({ title: v.title, inc: v.inc, exc: v.exc });
    h.say(name + ' loaded. Now add a location.', 'bounce', 'arms');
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

  const copyLink = () => {
    const url = shareLink(mode === 'raw' ? { net, raw: str } : { net, title: form.title, inc: form.inc, exc: form.exc, loc: form.loc, emp: form.emp, edu: form.edu, noin: form.noin ? '1' : '' });
    const blocked = () => toast('Your browser blocked copying');
    try { navigator.clipboard.writeText(url).then(() => toast('Link copied'), blocked); } catch { blocked(); }
  };

  const fillFromJd = (txt: string) => {
    if (!txt.trim()) { toast('Paste a job description first'); return; }
    const r = readJd(txt);
    if (!r.title && !r.skills.length) { toast('No job title or skills found in that text'); return; }
    fill({
      title: r.title || form.title,
      inc: r.skills.slice(0, 3).join(', '),
      loc: r.place && !form.loc ? r.place : form.loc,
      exc: form.exc ? form.exc : 'intern, student',
    });
    toast(jdToast(r));
    h.say('Filled. Check the role and skills.', 'notes', 'notes');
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
    setUndoForm(null);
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

  /** One of the three examples under the big box: fills the whole form. */
  const pickExample = (i: number) => {
    const e = EXAMPLES[i];
    fill({ ...e.v, emp: '', edu: '', noin: false });
    h.say('Example loaded. Copy it, or change the role.', 'bounce', 'heart');
  };

  /* ---------- the soft pulse on Copy, once, when the search first becomes ready ---------- */
  const [pulse, setPulse] = useState(0);
  const hadStr = useRef(has);
  useEffect(() => {
    if (has && !hadStr.current) setPulse((p) => p + 1);
    hadStr.current = has;
  }, [has]);

  /* ---------- ⌘K palette ---------- */
  useCommands('xray', () => {
    const c: Command[] = [];
    NET_KEYS.forEach((k) => {
      const el = tabRefs.current.get(k);
      if (el) c.push({ group: 'Networks', label: 'Search ' + textOf(el), run: () => { el.click(); jumpTo(tabRefs.current.get(k)); } });
    });
    ROLE_LIBRARY.forEach((g) => g.roles.forEach((r) => c.push({ group: 'One-click roles', label: r.name + ' (' + g.label + ')', run: () => { pickLib(r); jumpTo(titleRef.current); } })));
    EXAMPLES.forEach((e, i) => c.push({ group: 'Examples', label: e.label, run: () => { pickExample(i); jumpTo(titleRef.current); } }));
    Object.keys(ROLES).forEach((r) => {
      const el = roleRefs.current.get(r);
      if (el) c.push({ group: 'Roles', label: textOf(el), run: () => { el.click(); jumpTo(titleRef.current); } });
    });
    const actions: [RefObject<HTMLElement>, string | null][] = [
      [copyRef, 'Copy the search'],
      [goGRef, 'Open the search in Google'],
      [goNRef, null],
    ];
    actions.forEach(([ref, label]) => {
      const el = ref.current;
      if (shown(el) && str) c.push({ group: 'Actions', label: label ?? textOf(el), run: () => el.click() });
    });
    if (str) c.push({ group: 'Actions', label: 'Copy a link to this search', run: copyLink });
    if (str) c.push({ group: 'Actions', label: 'Start over', run: clear });
    if (undoForm) c.push({ group: 'Actions', label: 'Undo and bring my search back', run: undo });
    if (str) c.push({ group: 'Actions', label: 'Save this search', run: () => save('') });
    c.push(isRaw
      ? { group: 'Actions', label: 'Use the simple form', run: () => setMode('builder') }
      : { group: 'Actions', label: 'Write the search yourself', run: () => { setMode('raw'); setTimeout(() => rawRef.current?.focus(), 40); } });
    c.push({ group: 'Actions', label: 'Show advanced options', run: () => { if (advRef.current) { advRef.current.open = true; jumpTo(advRef.current); } } });
    const ot = toggleRef.current;
    if (ot) c.push({ group: 'Actions', label: (opsOpen ? 'Hide' : 'Show') + ' search operators', run: () => { if (advRef.current) advRef.current.open = true; ot.click(); jumpTo(ot); } });
    return c;
  });

  /* ---------- derived view ---------- */
  const isRaw = mode === 'raw';
  // GitHub's people search finds nobody with Boolean groups, so it gets GitHub's own filters instead
  const ghPeople = githubPeople(meant);
  const native = net === 'github' && !isRaw ? { label: 'Open on GitHub', href: githubUrl(ghPeople, 'users'), on: !!ghPeople } : n.native && !isRaw ? { label: n.nativeLabel ?? 'Open natively', href: n.native(built.core), on: !!built.core } : null;
  const note = w > 32
    ? 'This search is longer than the 32 words Google reads, so the last “leave out” words may be ignored. ' + (isRaw ? 'Cut a few words.' : form.noin && !/india/i.test(meant.loc) ? 'Unticking Leave out India saves the most words.' : 'Remove a job title or a skill.')
    : !isRaw && form.noin && !/india/i.test(meant.loc)
      ? 'India and its main cities are left out. Google sometimes drops these on long searches, so skim the first page of results.'
      : '';

  return (
    <Shell site={site} helper={<Helper h={h} />}>
      <div className="tool-card">
        <NetworkPicker net={net} onPick={pickNet} refs={tabRefs} />

        {isRaw ? (
          <RawPanel
            value={raw}
            inputRef={rawRef}
            onInput={onRaw}
            onFromBuilder={() => { setRaw(built.str); h.say('Copied in the form’s search. Edit away.'); }}
            onTidy={() => setRaw((r) => tidy(r))}
            onBack={() => setMode('builder')}
          />
        ) : (
          <MainInput
            form={form}
            suggestions={suggestions(form.title)}
            inputRef={titleRef}
            onText={onText}
            onFocusField={(id) => { lastField.current = id; }}
            onSuggest={(t) => setForm((f) => ({ ...f, title: appendTerm(f.title, t) }))}
            onEnter={() => { if (str) goGRef.current?.click(); }}
            onJd={fillFromJd}
          />
        )}
        {!isRaw && <LocationInput form={form} note={placeNote(form.loc, meant.loc)} onText={onText} onFocusField={(id) => { lastField.current = id; }} />}
        {!isRaw && <Examples onPick={pickExample} />}
        {!isRaw && <RoleLibrary active={libRole} net={net} onPick={pickLib} onNet={(k) => pickNet(k)} />}

        <ResultPanel str={str} prev={prev} raw={isRaw} words={w} liveText={liveText} note={note} refs={{ out: outRef, live: liveRef }} />

        <ActionBar
          str={str}
          native={native}
          toast={toastMsg}
          pulse={pulse}
          refs={{ goG: goGRef, goN: goNRef, copy: copyRef }}
          onGoogle={() => h.say('Opening Google. Skim page one, then refine.', 'laptop', 'magnify')}
          onNative={() => h.say('Opening it there. Your own login applies.', 'laptop', 'typing')}
          onCopy={copy}
        />
        <SearchTools
          onCopyLink={has ? copyLink : null}
          onUndo={undoForm ? undo : null}
          onClear={has ? clear : null}
          other={has && !isRaw ? { label: 'Get every string for this role', href: shareLink({ title: form.title, must: form.inc, exc: form.exc, loc: form.loc, noin: form.noin ? '1' : '' }, site.links.stringer) } : null}
        />

        <details className="adv" ref={advRef}>
          <summary>
            <span>Advanced options</span>
            <span className="adv-sum">Must-have skills, words to leave out, job description reader, and more</span>
          </summary>
          <div className="adv-body">
            <AdvancedFields
              form={form}
              li={!!n.li}
              disabled={isRaw}
              refs={{ inc: incRef, exc: excRef }}
              onText={onText}
              onEdu={(v) => { h.clearLast(); setForm((f) => ({ ...f, edu: v })); }}
              onNoin={(v) => { h.clearLast(); setForm((f) => ({ ...f, noin: v })); }}
              onFocusField={(id) => { lastField.current = id; }}
              onAddRecruiter={() => setForm((f) => ({ ...f, exc: addRecruiterTerms(f.exc) }))}
            />
            <QuickStart onPick={pickRole} refs={roleRefs} />
            <JdPanel onFill={fillFromJd} />
            <div className="adv-block">
              <span className="field-label" id="modeL">How to build the search</span>
              <div className="seg" role="group" aria-labelledby="modeL">
                <button type="button" aria-pressed={!isRaw} id="mB" ref={mBRef} onClick={() => setMode('builder')}>Simple form</button>
                <button type="button" aria-pressed={isRaw} id="mR" ref={mRRef} onClick={() => setMode('raw')}>Write it yourself</button>
              </div>
            </div>
            <Operators open={opsOpen} onToggle={() => setOpsOpen((o) => !o)} toggleRef={toggleRef} active={opCard} onOp={onOp} onTry={tryExample} />
          </div>
        </details>
      </div>

      <div className="below">
        <ExplainPanel str={str} />
        {net === 'github' && !isRaw && <GithubPanel form={meant} />}
        <SavedPanel items={savedItems} saveRef={saveRef} onSave={save} onLoad={load} onDelete={del} />
        <StepsPanel n={n} />
        <p className="fine">Results are public pages that search engines have indexed. Google reads only the first 32 words of a search, so long ones can lose their last “leave out” words. Skim page one, then tighten.</p>
      </div>
    </Shell>
  );
}
