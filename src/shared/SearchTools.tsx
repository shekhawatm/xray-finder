interface Props {
  /** Copies a link that opens this search; null while there is no search. */
  onCopyLink: (() => void) | null;
  /** Puts back what a preset, shared link or Start over replaced; null when there is nothing to undo. */
  onUndo: (() => void) | null;
  /** Empties the form; null when it is empty already. */
  onClear?: (() => void) | null;
  /** The same search in the other tool. */
  other?: { label: string; href: string } | null;
}

/** The small row under the main buttons. Outside the bar that sticks on phones, so it shows there too. */
export function SearchTools({ onCopyLink, onUndo, onClear, other }: Props) {
  if (!onCopyLink && !onUndo && !onClear) return null;
  return (
    <div className="search-tools">
      {onUndo && <button className="link" type="button" id="undo" onClick={onUndo}>Undo and bring my search back</button>}
      {onClear && <button className="link" type="button" id="clear" onClick={onClear}>Start over</button>}
      {onCopyLink && <button className="link" type="button" id="copyLink" onClick={onCopyLink}>Copy a link to this search</button>}
      {other && <a className="link" id="otherTool" href={other.href}>{other.label}</a>}
    </div>
  );
}
