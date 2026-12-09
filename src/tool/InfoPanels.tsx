// Under the result: the search in plain words, and short tips for the picked network.
import { explain } from './query';
import type { Network } from './data';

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
