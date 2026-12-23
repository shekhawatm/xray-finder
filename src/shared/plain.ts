// Reads the form the way people type it: "Brazil, Argentina", "java or python", "Product Designer in
// Berlin", quotes pasted from Word. Google and LinkedIn would take those as exact phrases and find
// almost nobody. Presets and Boolean typed on purpose come back unchanged. Pure functions.
import { CITIES, COUNTRIES, SKILLS } from './jd';

const key = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.]/g, '');
const set = (a: string[]) => new Set(a.map(key));

const NATIONS = set([...COUNTRIES, 'US', 'USA', 'UK', 'UAE', 'United Arab Emirates', 'India', 'China', 'Japan', 'Singapore', 'South Korea', 'Indonesia', 'Malaysia', 'Thailand', 'Taiwan', 'Bangladesh', 'Sri Lanka', 'Nepal', 'Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Czech Republic', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'Greece', 'Hungary', 'Latvia', 'Lithuania', 'Luxembourg', 'Norway', 'Serbia', 'Slovakia', 'Slovenia', 'Morocco', 'Tunisia', 'Ethiopia', 'Uganda', 'Rwanda', 'Saudi Arabia', 'Qatar', 'Jordan', 'Lebanon', 'Armenia', 'Peru', 'Ecuador', 'Bolivia', 'Paraguay', 'Venezuela', 'Costa Rica', 'Panama', 'Guatemala', 'Dominican Republic', 'New Zealand', 'England', 'Scotland', 'Wales', 'Northern Ireland']);
const STATES = set(['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming', 'Ontario', 'Quebec', 'British Columbia', 'Alberta', 'Karnataka', 'Maharashtra', 'Telangana', 'Tamil Nadu', 'New South Wales', 'Victoria', 'Queensland']);
/** Where the cities we suggest are, so "Berlin, Poland" is read as two places and "Berlin, Germany" as one. */
const CITY_IN: Record<string, string[]> = {
  amsterdam: ['netherlands'], bangalore: ['india'], bengaluru: ['india'], barcelona: ['spain'], berlin: ['germany'], bogota: ['colombia'],
  'buenos aires': ['argentina'], 'cape town': ['south africa'], dubai: ['uae', 'united arab emirates'], dublin: ['ireland'], hyderabad: ['india'],
  lagos: ['nigeria'], lisbon: ['portugal'], madrid: ['spain'], melbourne: ['australia'], 'mexico city': ['mexico'], mumbai: ['india'], munich: ['germany'],
  nairobi: ['kenya'], paris: ['france'], prague: ['czech republic', 'czechia'], pune: ['india'], 'sao paulo': ['brazil'], stockholm: ['sweden'], sydney: ['australia'],
  'tel aviv': ['israel'], toronto: ['canada'], vancouver: ['canada'], warsaw: ['poland'], zurich: ['switzerland'], london: ['uk', 'united kingdom', 'england'],
  austin: ['us', 'usa', 'united states'], boston: ['us', 'usa', 'united states'], chicago: ['us', 'usa', 'united states'], 'new york': ['us', 'usa', 'united states'],
  'san francisco': ['us', 'usa', 'united states'], seattle: ['us', 'usa', 'united states'],
};
const PLACES = new Set([...NATIONS, ...set(CITIES)]);
const TOOLS = set([...SKILLS, 'PHP', 'C++', 'C#', '.NET', 'Scala', 'Elixir', 'Vue', 'Angular', 'Next.js', 'Django', 'Flask', 'Spring', 'Rails', 'Laravel', 'MySQL', 'MongoDB', 'Redis', 'Spark', 'Airflow', 'dbt', 'Snowflake', 'Tableau', 'Looker', 'Excel', 'Sketch', 'Photoshop', 'Illustrator', 'iOS', 'Android', 'TensorFlow', 'JS', 'TS']);

/** Apply `fn` outside quoted phrases only. */
const outside = (s: string, fn: (part: string) => string) => s.split(/("[^"]*")/).map((p, i) => (i % 2 ? p : fn(p))).join('');
const straight = (s: string) => s.replace(/[“”„]/g, '"').replace(/[‘’]/g, '’');
const parts = (s: string, re: RegExp) => s.split(re).map((x) => x.trim()).filter(Boolean);

/** "java or python" is either one; "java/python" too, and "Figma and SQL" is both, when each side is a known tool. */
function skills(s: string): string {
  return outside(straight(s), (p) => p
    .replace(/;/g, ',')
    .replace(/\s+or\s+/gi, ' | ')
    .split(',').map((term) => {
      const slash = term.split('/');
      if (slash.length > 1 && slash.every((x) => TOOLS.has(key(x)))) return term.replace(/\s*\/\s*/g, ' | ');
      const both = term.split(/\s+and\s+/i);
      return both.length > 1 && both.every((x) => TOOLS.has(key(x))) ? both.join(', ') : term;
    }).join(','));
}

/** One place per item, joined with |. A country or state after its city only says where the city is. */
function place(s: string): string {
  const t = straight(s).trim();
  if (!t || t.includes('"')) return t;
  const groups = parts(t.replace(/\s+and\s+(?!tobago|herzegovina|barbuda)/gi, ' | '), /\||;|\n|\s+or\s+/i);
  const out: string[] = [];
  groups.forEach((g) => {
    let city = '';
    parts(g, /,/).forEach((p) => {
      const k = key(p), nation = NATIONS.has(k), state = STATES.has(k) || /^[A-Z]{2}$/.test(p);
      if (city && nation && (CITY_IN[city]?.includes(k) ?? true)) return;
      if (city && state && !nation) return;
      city = nation || /^(remote|hybrid|anywhere)$/.test(k) ? '' : k;
      out.push(p);
    });
  });
  // "Remote, US" is about the US: people rarely write "remote" as where they live
  const real = out.filter((p) => !/^(remote|hybrid|anywhere)$/i.test(p));
  if (real.length && real.length < out.length) return real.join(' | ');
  return out.filter((p, i) => out.findIndex((x) => key(x) === key(p)) === i).join(' | ');
}

const NOUN = /\b(engineer|developer|designer|manager|marketer|analyst|recruiter|scientist|researcher|architect|specialist|consultant|writer|executive|representative|director|lead)s?$/i;

/** Titles separated by commas, plus any place written after them ("… in Berlin"). */
function titles(s: string): { title: string; loc: string } {
  let t = straight(s).replace(/^\s*\(([^()]*)\)\s*$/, '$1');
  t = outside(t, (p) => p.replace(/;/g, ',').replace(/\s*\|\s*/g, ', ').replace(/(^|\s+)OR(\s+|$)/g, ', ').replace(/([^,]+?)\s+or\s+([^,]+)/gi, (_, a: string, b: string) => {
    // "backend engineer or developer" means a backend developer, not any developer
    const lead = NOUN.test(a.trim()) ? a.trim().replace(NOUN, '').trim() : '';
    return a + ', ' + (lead && NOUN.test(b.trim()) && !/\s/.test(b.trim()) ? lead + ' ' + b.trim() : b);
  }));
  const list = parts(t, /,|\n/);
  for (let i = 0; i < list.length; i++) {
    const m = list[i].includes('"') ? null : list[i].match(/^(.*\S)\s+(?:based in|in|from|near)\s+(.+)$/i);
    if (!m || !parts(m[2], /\s+or\s+|\s+and\s+/i).every((x) => PLACES.has(key(x)))) continue;
    let end = i + 1;
    while (end < list.length && (PLACES.has(key(list[end])) || STATES.has(key(list[end])))) end++;
    const loc = [m[2], ...list.slice(i + 1, end)].join(', ');
    return { title: [...list.slice(0, i), m[1], ...list.slice(end)].join(', '), loc };
  }
  return { title: t === s ? s : list.join(', '), loc: '' };
}

/** "Google, Meta" is either company. "Inc" and the like aren't companies of their own. */
const company = (s: string) => s.includes('"') ? straight(s) : parts(straight(s), /,|;|\||\n|\s+or\s+/i).filter((x) => !/^(inc|ltd|llc|gmbh|corp)\.?$/i.test(x)).join(' | ');

interface Fields { title: string; loc: string; inc?: string; must?: string; nice?: string; exc?: string; emp?: string }

/** The same form with every field written the way the search builders expect it. */
export function plain<T extends Fields>(f: T): T {
  const t = titles(f.title);
  const out: T = { ...f, title: t.title, loc: place(f.loc.trim() ? f.loc : t.loc) };
  if (f.inc) out.inc = skills(f.inc);
  if (f.must) out.must = skills(f.must);
  if (f.nice) out.nice = skills(f.nice);
  if (f.exc) out.exc = skills(f.exc);
  if (f.emp) out.emp = company(f.emp);
  return out;
}

/** A line saying how the place was read, or '' when it is just what was typed. */
export function placeNote(typed: string, read: string): string {
  if (!read || read === typed.trim()) return '';
  const all = read.split(' | ');
  const list = all.length > 1 ? all.slice(0, -1).join(', ') + ' or ' + all[all.length - 1] : all[0];
  if (/\||\bOR\b/.test(typed) && typed.split(/\||\bOR\b/).filter((x) => x.trim()).length === all.length) return '';
  return 'Searching in ' + list + (typed.trim() ? '.' : ', from the role box.');
}
