// The right column's reading panels: the plain-English explanation and the per-network how-to.
import { explain } from './query';
import type { Network } from './data';

export function ExplainPanel({ str }: { str: string }) {
  const lines = str ? explain(str) : [];
  return (
    <div className="panel">
      <div className="lbl" style={{ marginTop: 0 }}>In plain English</div>
      <ul className="explain" id="explain">
        {lines.length ? (
          lines.map((line, i) => (
            <li key={i}>{line.map((seg, j) => (typeof seg === 'string' ? seg : <b key={j}>{seg.b}</b>))}</li>
          ))
        ) : (
          <li className="muted">Add a job title or keyword and the search is explained here.</li>
        )}
      </ul>
    </div>
  );
}

export function StepsPanel({ n }: { n: Network }) {
  return (
    <div className="panel">
      <div className="lbl" style={{ marginTop: 0 }} id="stepsLbl">{'How to use ' + n.label}</div>
      <ol className="steps" id="steps">
        {n.steps.map((s) => <li key={s}>{s}</li>)}
      </ol>
    </div>
  );
}
