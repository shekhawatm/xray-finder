// Reads a job description in the page: the title, the skills and the place. Nothing is sent anywhere.
// parseJd() is the single-page version's reader; readJd() adds titles buried in a sentence, cities and
// "Location:" lines.
export const SKILLS = ['Go', 'Golang', 'Node', 'Node.js', 'TypeScript', 'JavaScript', 'React', 'Python', 'Rust', 'Java', 'Kotlin', 'Swift', 'SwiftUI', 'Ruby', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Terraform', 'Docker', 'PostgreSQL', 'GraphQL', 'Kafka', 'Figma', 'Framer', 'Webflow', 'Meta Ads', 'Google Ads', 'SEO', 'SQL', 'design systems', 'threat modeling', 'SOC 2', 'AppSec', 'prototyping', 'brand identity', 'motion', 'CAC', 'ROAS', 'LLM', 'PyTorch', 'machine learning', 'Salesforce', 'HubSpot', 'SaaS'];
export const COUNTRIES = ['Argentina', 'Australia', 'Brazil', 'Canada', 'Chile', 'Colombia', 'Egypt', 'France', 'Germany', 'Ghana', 'Ireland', 'Israel', 'Italy', 'Kenya', 'Mexico', 'Netherlands', 'Nigeria', 'Pakistan', 'Philippines', 'Poland', 'Portugal', 'Romania', 'South Africa', 'Spain', 'Sweden', 'Switzerland', 'Turkey', 'Ukraine', 'United Kingdom', 'United States', 'Uruguay', 'Vietnam'];

const split = (s: string, re: RegExp): string[] => s.split(re).map((x) => x.trim()).filter(Boolean);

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

/** A long paste with several lines is a job description, not a job title. */
export const looksLikeJd = (txt: string): boolean => txt.length > 180 && txt.trim().split(/\n/).length > 2;
