// A small still Fred (one of his image poses) for the top bar and empty states.
// The big animated Fred beside the title lives in each tool's Helper.

interface Props {
  /** Rendered height in px; the width follows the image. */
  size?: number;
  pose?: string;
  className?: string;
}

export function FredBot({ size = 56, pose = 'hips', className = '' }: Props) {
  return (
    <img
      className={`fred-mini ${className}`.trim()}
      src={`fred/pose-${pose}.webp`}
      alt=""
      aria-hidden
      width={Math.round((size * 214) / 360)}
      height={size}
      decoding="async"
    />
  );
}
