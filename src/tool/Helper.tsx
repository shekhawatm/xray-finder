// Fred and his speech bubble, shown in the app window's title bar.
import { POSES } from './data';
import type { HelperApi } from './useHelper';

export function Helper({ h }: { h: HelperApi }) {
  return (
    <div className="helper" aria-live="polite">
      <div className="bubble" id="say" ref={h.bubbleRef}>{h.bubble}</div>
      <div
        className="fred"
        id="fred"
        role="img"
        aria-label="Fred, your sourcing helper"
        ref={h.fred.hostRef}
        onClick={h.onClick}
        onDoubleClick={h.onDoubleClick}
      >
        {POSES.map((k) => (
          <img key={k} className={k === h.pose ? 'pose on' : 'pose'} alt="" data-k={k} src={`fred/pose-${k}.webp`} decoding="async" />
        ))}
        <img className="clip" alt="" hidden ref={h.fred.clipRef} />
      </div>
    </div>
  );
}
