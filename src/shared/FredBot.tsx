// Fred, the tools' helper: a small rounded bot drawn in inline SVG, coloured from the theme tokens.
// He blinks now and then, tilts his head while you type and does a small happy bounce on Copy.
// All motion is CSS (see .fred-bot in ui.css) and switches off with prefers-reduced-motion.

export type FredMood = 'idle' | 'tilt' | 'happy';

interface Props {
  mood?: FredMood;
  /** Rendered width in px; the height follows. */
  size?: number;
  /** Accessible name. Leave empty when a nearby text already says who he is. */
  label?: string;
  className?: string;
}

export function FredBot({ mood = 'idle', size = 56, label = '', className = '' }: Props) {
  return (
    <span className={`fred-bot is-${mood} ${className}`.trim()} style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 64 64" width={size} height={size} focusable="false">
        <ellipse className="fb-shadow" cx="32" cy="60.5" rx="13" ry="2.2" />
        <g className="fb-body">
          {/* arms */}
          <rect x="12.5" y="44" width="7" height="11" rx="3.5" fill="var(--fred-shade)" />
          <rect x="44.5" y="44" width="7" height="11" rx="3.5" fill="var(--fred-shade)" />
          {/* body */}
          <rect x="18" y="41" width="28" height="18" rx="9" fill="var(--fred-body)" />
          <circle cx="32" cy="50" r="3" fill="var(--warm)" opacity=".9" />
        </g>
        <g className="fb-head">
          {/* antenna */}
          <path d="M32 11.5V6" stroke="var(--fred-shade)" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="5" r="3.4" fill="var(--warm)" />
          {/* head */}
          <rect x="8" y="11" width="48" height="33" rx="15" fill="var(--fred-body)" />
          <rect x="4.5" y="22" width="5" height="11" rx="2.5" fill="var(--fred-shade)" />
          <rect x="54.5" y="22" width="5" height="11" rx="2.5" fill="var(--fred-shade)" />
          {/* face */}
          <rect x="14" y="17" width="36" height="22" rx="10" fill="var(--fred-face)" />
          <g className="fb-eyes" fill="var(--fred-eye)">
            <ellipse cx="25" cy="26.5" rx="3.2" ry="3.8" />
            <ellipse cx="39" cy="26.5" rx="3.2" ry="3.8" />
          </g>
          <path className="fb-smile" d="M28 32.5q4 3.2 8 0" stroke="var(--fred-eye)" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="19.5" cy="33" r="2.2" fill="var(--fred-cheek)" opacity=".75" />
          <circle cx="44.5" cy="33" r="2.2" fill="var(--fred-cheek)" opacity=".75" />
        </g>
      </svg>
    </span>
  );
}
