// Pure string building and parsing for X-Ray Finder. No React, no DOM: every function here takes
// plain values and returns plain values, so it can be checked against the single-page version
// (scripts/parity.mjs).
import { COUNTRIES, EDU, IN, NET, SKILLS, SYN, isEduKey, type NetKey, type Network } from './data';

/** The builder form, stored as-is in localStorage 'xf-form' and in saved searches. */
export interface FormVals {
  title: string;
  inc: string;
  exc: string;
  loc: string;
  emp: string;
  /** '' | 'd' | 'm' | 'p' */
  edu: string;
  noin: boolean;
}

export const FIELDS = ['title', 'inc', 'exc', 'loc', 'emp', 'edu', 'noin'] as const;
export type FieldId = (typeof FIELDS)[number];
export type TextFieldId = 'title' | 'inc' | 'exc' | 'loc' | 'emp';

export const EMPTY_FORM: FormVals = {title: '', inc: '', exc: '', loc: '', emp: '', edu: '', noin: false};
export const DEFAULT_FORM: FormVals = {title: 'Security Engineer, AppSec Engineer', inc: 'AWS, Kubernetes', exc: 'intern, student', loc: '', emp: '', edu: '', noin: false};

/**
 * Copy the fields that are present in `v` over `base`, coercing values the way the old form
 * controls did (a select falls back to '' for an unknown value, a checkbox takes truthiness).
 */
export function mergeVals(base: FormVals, v: unknown): FormVals {
  const out = {...base};
  if (!v || typeof v !== 'object') return out;
  const src = v as Partial<Record<FieldId, unknown>>;
  for (const id of FIELDS) {
    const x = src[id];
    if (x === undefined) continue;
    if (id === 'noin') out.noin = Boolean(x);
    else if (id === 'edu') out.edu = isEduKey(x) || x === '' ? (x as string) : '';
    else out[id] = x === null ? '' : String(x);
  }
  return out;
}

export const quote = (s: string): string => (/[\s/]/.test(s) && !/^".*"$/.test(s) ? '"' + s + '"' : s);
export const split = (s: string, re: RegExp): string[] => s.split(re).map((x) => x.trim()).filter(Boolean);
export const orTerms = (s: string): string[] => split(s, /\||\bOR\b/);
export const grp = (a: string[]): string => (a.length > 1 ? '(' + a.map(quote).join(' OR ') + ')' : a[0] ? quote(a[0]) : '');
export const andGroups = (s: string): string[] => split(s, /,|&|\bAND\b|\n/).map((p) => grp(orTerms(p))).filter(Boolean);

export interface Built {
  /** The full Google string. */
  str: string;
  /** Titles, keywords and place only: what the network's own search gets. */
  core: string;
  hasInput: boolean;
}

export function build(net: NetKey, v: FormVals): Built {
  const n: Network = NET[net];
  const parts: string[] = [n.site];
  const titles = split(v.title, /,|\n|\||\bOR\b/);
  if (titles.length) parts.push(grp(titles));
  parts.push(...andGroups(v.inc));
  const loc = v.loc.trim();
  if (loc) parts.push(grp(orTerms(loc)));
  let emp = '', edu = '';
  if (n.li) {
    emp = v.emp.trim();
    if (emp) parts.push(grp(orTerms(emp)));
    edu = isEduKey(v.edu) ? v.edu : '';
    if (isEduKey(edu)) parts.push(grp(EDU[edu]));
  }
  let ex = split(v.exc, /,|\||\bOR\b/);
  if (n.auto) ex = ex.concat(n.auto);
  if (v.noin && !/india/i.test(loc)) ex = ex.concat(IN);
  const seen = new Set<string>();
  ex.forEach((t) => {
    const k = t.toLowerCase();
    if (!seen.has(k)) { seen.add(k); parts.push('-' + quote(t)); }
  });
  const str = parts.join(' ').replace(/\s+/g, ' ').trim();
  const core = [grp(titles), ...andGroups(v.inc), loc ? grp(orTerms(loc)) : ''].filter(Boolean).join(' ');
  return {str, core, hasInput: !!(titles.length || v.inc.trim() || loc || emp || edu)};
}

export type Mode = 'builder' | 'raw';

/** The string that is shown, opened, copied and saved. */
export const currentString = (mode: Mode, raw: string, built: Built): string =>
  mode === 'raw' ? raw.replace(/\s+/g, ' ').trim() : built.hasInput ? built.str : '';

/** Words Google counts towards its 32-word limit. */
export const words = (s: string): number => s.replace(/\b(OR|AND)\b|[()"|]/g, ' ').split(/\s+/).filter(Boolean).length;

/* ---------- syntax highlighting ---------- */
const TOK = /(-?(?:site|intitle|inurl|filetype):(?:"[^"]*"|\S+))|((?:^|(?<=\s))-(?:"[^"]*"|\S+))|("[^"]*")|(\b(?:AND|OR|AROUND\(\d+\))(?=\s|$))|([()|])|([^"()|\s]+|\s+)/g;

export type TokClass = 't' | 'n' | 's' | 'o';
export interface Tok {
  text: string;
  cls?: TokClass;
  /** New since the previous string: gets a fading highlight. */
  mark: boolean;
}

/** Split a string into coloured tokens; tokens that weren't in `prev` are marked. */
export function tokens(str: string, prev: string | null): Tok[] {
  const old = new Map<string, number>();
  if (prev) (prev.match(TOK) || []).forEach((t) => { if (t.trim()) old.set(t, (old.get(t) || 0) + 1); });
  const out: Tok[] = [];
  let last = 0;
  for (const m of str.matchAll(TOK)) {
    const [all, op, neg, qs, bo, par] = m;
    const at = m.index ?? 0;
    if (at > last) out.push({text: str.slice(last, at), mark: false}); // characters no token matches (a lone quote)
    last = at + all.length;
    if (par) { out.push({text: all, cls: 'o', mark: false}); continue; }
    const cls: TokClass | undefined = op ? (op[0] === '-' ? 'n' : 't') : neg ? 'n' : qs ? 's' : bo ? 'o' : undefined;
    let mark = false;
    if (prev && all.trim()) {
      const c = old.get(all) || 0;
      if (c > 0) old.set(all, c - 1);
      else mark = true;
    }
    out.push({text: all, cls, mark});
  }
  if (last < str.length) out.push({text: str.slice(last), mark: false});
  return out;
}

/* ---------- plain-English explanation ---------- */
/** One line of the explanation: plain text and bold runs. */
export type ExplainLine = (string | {b: string})[];

export function explain(str: string): ExplainLine[] {
  const out: ExplainLine[] = [];
  const pos: ({any: string[]} | {op: 'intitle' | 'inurl' | 'filetype'; v: string} | {one: string})[] = [];
  const neg: string[] = [];
  let site = '';
  const re = /(-?)(\([^)]*\)|[a-z]+:"[^"]*"|[a-z]+:\S+|"[^"]*"|\S+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(str))) {
    const isNeg = m[1] === '-', t = m[2];
    if (/^site:/i.test(t) && !isNeg) { site = t.replace(/^site:/i, ''); continue; }
    if (isNeg) { neg.push(t.replace(/"/g, '')); continue; }
    if (t[0] === '(') {
      const parts = t.slice(1, -1).split(/\s+OR\s+|\s*\|\s*/i).map((x) => x.replace(/"/g, '').trim()).filter(Boolean);
      if (parts.length && parts.every((p) => /^site:/i.test(p))) { site = parts.map((p) => p.replace(/^site:/i, '')).join(' or '); continue; }
      pos.push({any: parts});
      continue;
    }
    if (/^(AND|OR|\|)$/i.test(t)) continue;
    const mt = t.match(/^(intitle|inurl|filetype):(.*)$/i);
    if (mt) { pos.push({op: mt[1].toLowerCase() as 'intitle' | 'inurl' | 'filetype', v: mt[2].replace(/"/g, '')}); continue; }
    pos.push({one: t.replace(/"/g, '')});
  }
  if (site) out.push(['Only looks on ', {b: site}, '.']);
  const OPW = {intitle: 'in the page title', inurl: 'in the web address', filetype: 'as the file type'};
  pos.forEach((p) => out.push(
    'any' in p ? ['Must mention ', {b: 'one of'}, ': ' + p.any.join(', ') + '.']
      : 'op' in p ? ['Has ', {b: p.v}, ' ' + OPW[p.op] + '.']
        : ['Must mention ', {b: p.one}, '.'],
  ));
  const inn = IN.every((c) => neg.some((n) => n.toLowerCase() === c.toLowerCase()));
  const rest = neg.filter((n) => !(inn && IN.some((c) => c.toLowerCase() === n.toLowerCase())));
  if (rest.length) out.push(['Leaves out pages with: ' + rest.join(', ') + '.']);
  if (inn) out.push(['Leaves out ', {b: 'India'}, ' and its main cities.']);
  return out;
}

/* ---------- builder helpers ---------- */
/** Title variations to offer for the first title typed. */
export function suggestions(title: string): string[] {
  const ts = split(title, /,|\n/);
  const have = new Set(ts.map((x) => x.toLowerCase())), first = ts[0] || '';
  if (!first) return [];
  let list: string[] = [];
  SYN.forEach(([re, a]) => { if (re.test(first)) list = list.concat(a); });
  return [...new Set(list)].filter((x) => !have.has(x.toLowerCase())).slice(0, 8);
}

/** Add one term to a comma list ("a, b," + "c" → "a, b, c"). */
export const appendTerm = (value: string, term: string): string => {
  const v = value.trim();
  return v ? v.replace(/,\s*$/, '') + ', ' + term : term;
};

export const addRecruiterTerms = (exc: string): string => {
  const v = exc.trim();
  return (v ? v.replace(/,\s*$/, '') + ', ' : '') + 'recruiter, talent acquisition';
};

/**
 * Insert `txt` at the selection [s, e) of `value`. curPos -1 puts the caret inside a pair
 * ("" or ()); a selection gets wrapped by a pair instead.
 */
export function insertText(value: string, s: number, e: number, txt: string, curPos?: number): {value: string; caret: number} {
  const sel = value.slice(s, e);
  let t = txt;
  if ((txt === '""' || txt === '()') && sel) { t = txt[0] + sel + txt[1]; curPos = 0; }
  // keep a space between the previous word and an inserted operator
  if (s > 0 && !/\s/.test(value[s - 1]) && /^[A-Za-z"(*]/.test(t)) { t = ' ' + t; if (curPos === -1) curPos = -2; }
  const next = value.slice(0, s) + t + value.slice(e);
  const caret = curPos === -1 ? s + 1 : curPos === -2 ? s + 2 : s + t.length;
  return {value: next, caret};
}

export const tidy = (raw: string): string => raw.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' ').trim();

/** An operator's example as a full raw string on the current network. */
export const exampleRaw = (net: NetKey, ex: string): string =>
  ((/^site:/.test(ex) ? '' : NET[net].site + ' ') + ex).replace(/\s+/g, ' ').trim();

/* ---------- job description reader ---------- */
export interface JdResult {
  title: string;
  /** Skills found, in the order they appear, Golang/Node.js folded into Go/Node. */
  skills: string[];
  place?: string;
}

export function parseJd(txt: string): JdResult {
  const lines = split(txt, /\n/);
  const re = /(engineer|designer|developer|marketer|manager|director|lead|architect|analyst|recruiter|scientist|specialist|writer|operations|executive|representative)/i;
  let t = lines.find((l) => /^(job title|title|role|position)\s*[:-]/i.test(l)) || lines.find((l) => l.length < 80 && re.test(l)) || lines[0] || '';
  t = t.replace(/^(job title|title|role|position)\s*[:-]\s*/i, '').replace(/\s*[([|\-–—].*$/, '').trim();
  // short names such as Go, SQL or AWS must match in their written case, so ordinary words aren't read as skills
  const found = SKILLS.filter((s) => new RegExp('(^|[^A-Za-z0-9])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z0-9]|$)', s.length <= 5 ? '' : 'i').test(txt));
  const low = txt.toLowerCase();
  found.sort((a, b) => low.indexOf(a.toLowerCase()) - low.indexOf(b.toLowerCase()));
  const skills = found.filter((s) => !(s === 'Golang' && found.includes('Go')) && !(s === 'Node.js' && found.includes('Node')));
  const place = COUNTRIES.find((c) => new RegExp('\\b' + c + '\\b', 'i').test(txt));
  return {title: t, skills, place};
}

/** The toast after filling the form from a job description. */
export const jdToast = (r: JdResult): string =>
  `Filled: ${r.title || 'no title'}, ${Math.min(r.skills.length, 3)} keyword${r.skills.length === 1 ? '' : 's'}${r.place ? ', ' + r.place : ''}.`;
