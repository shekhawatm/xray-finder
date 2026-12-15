// GitHub's own search, built from the same form: people search with language:, location: and repos:
// qualifiers, and a repository search for active projects (then read their contributors). These are
// filters a Google X-ray can't apply. Pure functions; nothing is fetched.
import type { FormVals } from './query';

/** Words people type, mapped to GitHub's language names. */
const LANGS: [RegExp, string][] = [
  [/^(go|golang)$/i, 'Go'],
  [/^(ts|typescript)$/i, 'TypeScript'],
  [/^(js|javascript|node|node\.?js|react|vue|angular|next\.?js)$/i, 'JavaScript'],
  [/^(py|python|django|flask|fastapi|pytorch|tensorflow)$/i, 'Python'],
  [/^(rust)$/i, 'Rust'],
  [/^(java|spring|spring boot)$/i, 'Java'],
  [/^(kotlin|android)$/i, 'Kotlin'],
  [/^(swift|ios|swiftui)$/i, 'Swift'],
  [/^(ruby|rails|ruby on rails)$/i, 'Ruby'],
  [/^(php|laravel)$/i, 'PHP'],
  [/^(c#|csharp|\.net|dotnet)$/i, 'C#'],
  [/^(c\+\+|cpp)$/i, 'C++'],
  [/^(scala)$/i, 'Scala'],
  [/^(elixir|phoenix)$/i, 'Elixir'],
  [/^(dart|flutter)$/i, 'Dart'],
  [/^(terraform|hcl)$/i, 'HCL'],
  [/^(solidity)$/i, 'Solidity'],
];

/** Skills that are repository topics rather than languages. */
const TOPICS: [RegExp, string][] = [
  [/^(k8s|kubernetes)$/i, 'kubernetes'],
  [/^(docker)$/i, 'docker'],
  [/^(llm|llms|rag|gen ?ai|generative ai)$/i, 'llm'],
  [/^(machine learning|ml)$/i, 'machine-learning'],
  [/^(react)$/i, 'react'],
  [/^(react native)$/i, 'react-native'],
  [/^(aws)$/i, 'aws'],
  [/^(graphql)$/i, 'graphql'],
  [/^(kafka)$/i, 'kafka'],
  [/^(postgres|postgresql)$/i, 'postgresql'],
  [/^(playwright)$/i, 'playwright'],
  [/^(dbt)$/i, 'dbt'],
  [/^(airflow)$/i, 'airflow'],
  [/^(spark)$/i, 'spark'],
];

const words = (s: string): string[] => s.split(/,|\||\bOR\b|\bAND\b|&|\n/).map((x) => x.trim().replace(/^"|"$/g, '')).filter(Boolean);
const q = (s: string) => (/\s/.test(s) ? '"' + s + '"' : s);
const first = <T,>(list: [RegExp, T][], terms: string[]): T | '' => {
  for (const t of terms) for (const [re, v] of list) if (re.test(t)) return v;
  return '';
};

export interface GithubSearch {
  language: string;
  location: string;
  topic: string;
  /** Query for github.com/search?type=users */
  users: string;
  /** Query for github.com/search?type=repositories, or '' without a language or topic */
  repos: string;
}

/** Six months before `now`, as YYYY-MM-DD. */
const sixMonthsAgo = (now: Date): string => {
  const d = new Date(now.getTime());
  d.setMonth(d.getMonth() - 6);
  return d.toISOString().slice(0, 10);
};

export function githubSearch(v: FormVals, now = new Date()): GithubSearch {
  const terms = [...words(v.inc), ...words(v.title)];
  const language = first(LANGS, terms);
  const topic = first(TOPICS, terms);
  const location = words(v.loc)[0] ?? '';
  const users = ['type:user', language && 'language:' + q(language), location && 'location:' + q(location), 'repos:>3'].filter(Boolean).join(' ');
  const repos = language || topic
    ? [topic && 'topic:' + topic, language && 'language:' + q(language), 'pushed:>' + sixMonthsAgo(now), 'stars:>20'].filter(Boolean).join(' ')
    : '';
  return { language, location, topic, users, repos };
}

export const githubUrl = (query: string, type: 'users' | 'repositories') =>
  'https://github.com/search?type=' + type + '&q=' + encodeURIComponent(query);
