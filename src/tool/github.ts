// GitHub's own search, built from the same form: people search with language:, location: and repos:
// qualifiers, and a repository search for active projects (then read their contributors). These are
// filters a Google X-ray can't apply. Pure functions; nothing is fetched.
import type { FormVals } from './query';

/** Words people type, mapped to GitHub's language names. */
const LANGS: [RegExp, string][] = [
  [/^(html|css)$/i, 'HTML'],
  [/^(go|golang)$/i, 'Go'],
  [/^(ts|typescript)$/i, 'TypeScript'],
  [/^(js|javascript)$/i, 'JavaScript'],
  [/^(py|python)$/i, 'Python'],
  [/^(rust)$/i, 'Rust'],
  [/^(java)$/i, 'Java'],
  [/^(kotlin)$/i, 'Kotlin'],
  [/^(swift)$/i, 'Swift'],
  [/^(ruby)$/i, 'Ruby'],
  [/^(php)$/i, 'PHP'],
  [/^(c#|csharp|\.net|dotnet)$/i, 'C#'],
  [/^(c\+\+|cpp)$/i, 'C++'],
  [/^(scala)$/i, 'Scala'],
  [/^(elixir)$/i, 'Elixir'],
  [/^(dart)$/i, 'Dart'],
  [/^(hcl)$/i, 'HCL'],
  [/^(solidity)$/i, 'Solidity'],
];

/** Tools that point to a language. Used only when no language is named, so "React, TypeScript" means TypeScript. */
const IMPLIED: [RegExp, string[]][] = [
  [/^(node|node\.?js|react|react native|vue|angular|next\.?js)$/i, ['JavaScript', 'TypeScript']],
  [/^(django|flask|fastapi|pytorch|tensorflow|airflow)$/i, ['Python']],
  [/^(spring|spring boot)$/i, ['Java']],
  [/^(android)$/i, ['Kotlin']],
  [/^(ios|swiftui)$/i, ['Swift']],
  [/^(rails|ruby on rails)$/i, ['Ruby']],
  [/^(laravel)$/i, ['PHP']],
  [/^(phoenix)$/i, ['Elixir']],
  [/^(flutter)$/i, ['Dart']],
  [/^(terraform)$/i, ['HCL']],
];

/** Topics whose projects are only ever in these languages. */
const TOPIC_LANGS: Record<string, string[]> = { react: ['JavaScript', 'TypeScript'], 'react-native': ['JavaScript', 'TypeScript'] };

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
const uniq = (a: string[]) => [...new Set(a)];
const all = (list: [RegExp, string][], terms: string[]) => uniq(terms.flatMap((t) => list.filter(([re]) => re.test(t)).map(([, v]) => v)));
/** GitHub reads repeated language: or location: qualifiers as "any of these". */
const each = (key: string, vals: string[]) => vals.map((v) => key + ':' + q(v));

export interface GithubSearch {
  languages: string[];
  locations: string[];
  topic: string;
  /** Query for github.com/search?type=users, or '' without a language or place (it would match everyone). */
  users: string;
  /** Query for github.com/search?type=repositories, or '' without a language or topic. */
  repos: string;
}

/** Six months before `now`, as YYYY-MM-DD. 31 August gives 28 February, not 3 March. */
const sixMonthsAgo = (now: Date): string => {
  const y = now.getFullYear(), m = now.getMonth() - 6;
  const day = Math.min(now.getDate(), new Date(y, m + 1, 0).getDate());
  return new Date(Date.UTC(y, m, day)).toISOString().slice(0, 10);
};

export function githubSearch(v: FormVals, now = new Date()): GithubSearch {
  const terms = [...words(v.inc), ...words(v.title)];
  const named = all(LANGS, terms);
  const languages = (named.length ? named : uniq(terms.flatMap((t) => IMPLIED.find(([re]) => re.test(t))?.[1] ?? []))).slice(0, 4);
  const locations = words(v.loc).slice(0, 4);
  const topic = all(TOPICS, terms).find((t) => !TOPIC_LANGS[t] || !languages.length || TOPIC_LANGS[t].some((l) => languages.includes(l))) ?? '';
  const users = languages.length || locations.length
    ? ['type:user', ...each('language', languages), ...each('location', locations), 'repos:>3'].join(' ')
    : '';
  // a topic that belongs to a language only makes sense with that language
  const repoLangs = TOPIC_LANGS[topic] ? languages.filter((l) => TOPIC_LANGS[topic].includes(l)) : languages;
  const repos = languages.length || topic
    ? [...(topic ? ['topic:' + topic] : []), ...each('language', repoLangs), 'pushed:>' + sixMonthsAgo(now), 'stars:>20'].join(' ')
    : '';
  return { languages, locations, topic, users, repos };
}

/** What "Open on GitHub" searches: the filters above, or the first title when there are none. */
export function githubPeople(v: FormVals): string {
  const g = githubSearch(v);
  if (g.users) return g.users;
  const title = words(v.title)[0] ?? words(v.inc)[0];
  return title ? 'type:user ' + q(title) : '';
}

export const githubUrl = (query: string, type: 'users' | 'repositories') =>
  'https://github.com/search?type=' + type + '&q=' + encodeURIComponent(query);
