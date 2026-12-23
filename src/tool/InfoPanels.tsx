// Under the result: the search in plain words, and short tips for the picked network.
import { explain, type FormVals } from './query';
import type { Network } from './data';
import { githubSearch, githubUrl } from './github';

export function ExplainPanel({ str }: { str: string }) {
  const lines = str ? explain(str) : [];
  if (!lines.length) return null;
  return (
    <section className="card" aria-labelledby="explainL">
      <h2 className="card-title" id="explainL">What this search does</h2>
      <ul className="explain" id="explain">
        {lines.map((line, i) => (
          <li key={i}>{line.map((seg, j) => (typeof seg === 'string' ? seg : <b key={j}>{seg.b}</b>))}</li>
        ))}
      </ul>
    </section>
  );
}

/** GitHub only: the same search as GitHub's own filters, and what to check on a profile. */
export function GithubPanel({ form }: { form: FormVals }) {
  const g = githubSearch(form);
  return (
    <details className="card fold gh-panel">
      <summary className="card-title">Search GitHub with its own filters</summary>
      <p className="hint">GitHub’s people search can filter by language, location and activity, which Google can’t.{!g.languages.length && ' Add a language or tool such as Go, Python or React to filter by it.'}</p>
      {g.users && (
        <div className="gh-q"><code>{g.users}</code><a className="btn sm" href={githubUrl(g.users, 'users')} target="_blank" rel="noopener noreferrer">Find people</a></div>
      )}
      {g.repos && (
        <div className="gh-q"><code>{g.repos}</code><a className="btn sm" href={githubUrl(g.repos, 'repositories')} target="_blank" rel="noopener noreferrer">Find active projects</a></div>
      )}
      {g.repos && <p className="hint">Open a project that fits, then read its Contributors tab: these are people already doing the work.</p>}
      <h3 className="gh-h">Check a profile</h3>
      <ul className="gh-check">
        <li className="ok">Pushes in the last few months, and a steady contribution graph</li>
        <li className="ok">Original projects with a README and tests, or pull requests merged into known projects</li>
        <li className="ok">Clear commit messages, such as “fix: handle empty cart”</li>
        <li className="no">Only tutorials, clones or practice repos, or messages like “updates” and “WIP”</li>
        <li className="meh">An empty profile is not a bad sign: most paid work is private</li>
      </ul>
    </details>
  );
}

export function StepsPanel({ n }: { n: Network }) {
  return (
    <details className="card fold">
      <summary className="card-title" id="stepsLbl">{'Tips for ' + n.label}</summary>
      <ol className="steps" id="steps">
        {n.steps.map((s) => <li key={s}>{s}</li>)}
      </ol>
    </details>
  );
}
