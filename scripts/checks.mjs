// Checks for the parts that are easiest to break by accident:
// the role library, GitHub's own search, the job-description reader and shared links.
//   node scripts/checks.mjs
import { build as esbuild } from 'esbuild';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = await esbuild({ stdin: { contents: "export * from './src/tool/github'; export * from './src/tool/jd'; export * from './src/tool/library'; export * from './src/tool/query'; export { NET, NET_KEYS } from './src/tool/data'; export * from './src/shared/share';", resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', write: false, logLevel: 'error' });
globalThis.location = { origin: 'https://example.com', pathname: '/', hash: '', search: '' };
const m = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

let pass = 0; const bad = [];
const is = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) pass++; else bad.push(`${name}\n  got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`); };
const form = (v) => ({ ...m.EMPTY_FORM, ...v });
const gh = (v, now) => m.githubSearch(form(v), now);

// library
const roles = m.ROLE_LIBRARY.flatMap((g) => g.roles);
is('role names are unique', new Set(roles.map((r) => r.name)).size, roles.length);
is('role titles are unique', new Set(roles.map((r) => r.title)).size, roles.length);
for (const r of roles) {
  is(r.name + ' is found by its titles', m.findLibraryRole(r.title)?.name, r.name);
  is(r.name + ' names real networks', r.nets.every((k) => m.NET_KEYS.includes(k)), true);
  for (const k of m.NET_KEYS) is(`${r.name} on ${k} fits Google's limit`, m.words(m.build(k, form({ title: r.title, inc: r.inc, exc: r.exc, loc: 'Brazil' })).str) <= 32, true);
}
is('an edited title is no longer that role', m.findLibraryRole(roles[0].title + ', X'), null);

// GitHub
is('a named language beats a tool', gh({ inc: 'React, TypeScript' }).languages, ['TypeScript']);
is('a tool alone implies its languages', gh({ inc: 'React' }).languages, ['JavaScript', 'TypeScript']);
is('every named language is searched', gh({ inc: 'Go | Golang | Java' }).users, 'type:user language:Go language:Java repos:>3');
is('every place is searched', gh({ inc: 'Go', loc: 'Brazil | Mexico City' }).users, 'type:user language:Go location:Brazil location:"Mexico City" repos:>3');
is('no search for everyone on GitHub', gh({ title: 'Account Executive', inc: 'SaaS' }).users, '');
is('no React Native projects in Swift', gh({ inc: 'Swift | React Native' }).topic, '');
is('six months before 31 August', gh({ inc: 'Go' }, new Date(2026, 7, 31, 12)).repos, 'language:Go pushed:>2026-02-28 stars:>20');
is('six months before 15 March', gh({ inc: 'Go' }, new Date(2026, 2, 15, 12)).repos, 'language:Go pushed:>2025-09-15 stars:>20');
is('Open on GitHub never sends Boolean', roles.filter((r) => /\bOR\b|[()]/.test(m.githubPeople(form({ title: r.title, inc: r.inc })))), []);
is('Open on GitHub falls back to the title', m.githubPeople(form({ title: 'Product Designer, UX Designer' })), 'type:user "Product Designer"');

// job descriptions
const jd = (t) => { const r = m.readJd(t); return [r.title, r.place ?? '']; };
is('title inside a sentence', jd('We are hiring a Senior Backend Engineer in Berlin. You know Go.'), ['Senior Backend Engineer', 'Berlin']);
is('lower-case title inside a sentence', jd('We’re looking for a product designer to join us in London.'), ['product designer', 'London']);
is('Location: line', jd('Account Executive\nLocation: Leeds, UK\nSaaS sales'), ['Account Executive', 'Leeds']);
is('remote is not a place', jd('Role: Data Analyst\nLocation: Remote (US)'), ['Data Analyst', 'United States']);
is('"us" is not a country', jd('Data Analyst\nCome and join us.'), ['Data Analyst', '']);
is('clean postings read as before', jd('Role: Product Designer (Remote, Brazil)\nFigma'), ['Product Designer', 'Brazil']);

// links
const f = { net: 'github', title: 'C++ Engineer, R&D "Lead"', loc: 'São Paulo | 東京', noin: '' };
is('a shared link reads back the same', m.readShared(new URL(m.shareLink(f)).hash), { net: f.net, title: f.title, loc: f.loc });
is('a broken link is ignored', m.readShared('#s&%E0%A4%A'), null);
is('other hashes are ignored', m.readShared('#app'), null);

if (bad.length) { console.error(bad.join('\n')); console.error(`checks: ${pass} passed, ${bad.length} failed`); process.exit(1); }
console.log(`checks: ${pass} passed, 0 failed`);
