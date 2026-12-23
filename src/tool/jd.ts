// A second pass over the job-description reader. parseJd() stays as it was in the single-page
// version; this tidies what it misses: a title buried in a sentence, and cities or "Location:" lines.
import { parseJd, type JdResult } from './query';

const NOUN = '(?:engineer|designer|developer|marketer|manager|director|lead|architect|analyst|recruiter|scientist|researcher|specialist|writer|executive|representative|partner|consultant)';
const ASK = new RegExp('\\b(?:hiring|looking for|seeking|searching for|need|join us as|as)\\s+(?:for\\s+)?(?:an?\\s+|our\\s+next\\s+|our\\s+|the\\s+)?((?:[\\w/&+.#-]+\\s+){0,4}?' + NOUN + ')\\b', 'i');
const NAMED = new RegExp('\\b((?:[A-Z][\\w/&+.#-]*\\s+){0,4}(?:' + NOUN.slice(3, -1).split('|').map((w) => w[0].toUpperCase() + w.slice(1)).join('|') + '))\\b');

/** Cities people hire in, offered as suggestions and looked for in job descriptions. */
export const CITIES = ['Amsterdam', 'Austin', 'Bangalore', 'Bengaluru', 'Barcelona', 'Berlin', 'Bogotá', 'Boston', 'Buenos Aires', 'Cape Town', 'Chicago', 'Dubai', 'Dublin', 'Hyderabad', 'Lagos', 'Lisbon', 'London', 'Madrid', 'Melbourne', 'Mexico City', 'Mumbai', 'Munich', 'Nairobi', 'New York', 'Paris', 'Prague', 'Pune', 'San Francisco', 'São Paulo', 'Seattle', 'Singapore', 'Stockholm', 'Sydney', 'Tel Aviv', 'Toronto', 'Vancouver', 'Warsaw', 'Zurich'];

const has = (txt: string, word: string) => new RegExp('(^|[^\\p{L}])' + word + '($|[^\\p{L}])', 'iu').test(txt);
const isSentence = (t: string) => t.length > 60 || /\b(we|we’re|we're|you|hiring|looking|seeking|join)\b/i.test(t);

function findPlace(txt: string): string | undefined {
  const line = txt.match(/^\s*(?:job\s+)?(?:location|based in|office)\s*[:–-]\s*(.+)$/im)?.[1];
  const named = line?.split(/[,(|;/]| or /)[0].trim();
  if (named && named.length <= 40 && !/remote|hybrid|anywhere|flexible|on-?site/i.test(named)) return named;
  const city = CITIES.find((c) => has(txt, c));
  if (city) return city;
  // written in capitals only, so the word "us" isn't read as a country
  if (/\b(USA|U\.S\.|US)(?![\w])/.test(txt)) return 'United States';
  if (/\b(UK|U\.K\.)(?![\w])/.test(txt)) return 'United Kingdom';
  return undefined;
}

export function readJd(txt: string): JdResult {
  const r = parseJd(txt);
  let title = r.title;
  if (isSentence(title)) title = (title.match(ASK)?.[1] ?? title.match(NAMED)?.[1] ?? txt.match(ASK)?.[1] ?? txt.match(NAMED)?.[1] ?? '').trim();
  return { ...r, title, place: r.place ?? findPlace(txt) };
}
