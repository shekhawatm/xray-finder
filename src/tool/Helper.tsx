// Fred beside the title: his image poses, animated clips and a speech bubble.
// Press him for a tip; double-click for a flip.
import { POSES } from './data';
import type { HelperApi } from './useHelper';

export function Helper({ h }: { h: HelperApi }) {
  return (
    <div className="helper">
      <p className="bubble" id="say" ref={h.bubbleRef} aria-live="polite">{h.bubble}</p>
      <button
        type="button"
        className="fred"
        id="fred"
        aria-label="Fred, your sourcing helper. Press for a tip."
        ref={h.fred.hostRef}
        onClick={h.onClick}
        onDoubleClick={h.onDoubleClick}
      >
        {POSES.map((k) => (
          <img key={k} className={k === h.pose ? 'pose on' : 'pose'} alt="" data-k={k} src={`fred/pose-${k}.webp`} decoding="async" />
        ))}
        <img className="clip" alt="" hidden ref={h.fred.clipRef} />
      </button>
    </div>
  );
}
