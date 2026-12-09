// Fred beside the title, with one short line from him. Click him for a tip.
import { FredBot } from '../shared/FredBot';
import type { HelperApi } from './useHelper';

export function Helper({ h }: { h: HelperApi }) {
  return (
    <div className="helper">
      <button type="button" className="fred-btn" onClick={h.onClick} aria-label="Fred, your sourcing helper. Press for a tip.">
        <FredBot mood={h.mood} size={72} />
      </button>
      <p className="bubble" id="say" ref={h.bubbleRef} aria-live="polite">{h.bubble}</p>
    </div>
  );
}
