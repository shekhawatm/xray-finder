interface Props {
  /** Copies a link that opens this search; null while there is no search. */
  onCopyLink: (() => void) | null;
  /** Puts back what a preset or shared link replaced; null when there is nothing to undo. */
  onUndo: (() => void) | null;
}

/** The small row under the main buttons. Outside the bar that sticks on phones, so it shows there too. */
export function SearchTools({ onCopyLink, onUndo }: Props) {
  if (!onCopyLink && !onUndo) return null;
  return (
    <div className="search-tools">
      {onUndo && <button className="link" type="button" id="undo" onClick={onUndo}>Undo and bring my search back</button>}
      {onCopyLink && <button className="link" type="button" id="copyLink" onClick={onCopyLink}>Copy a link to this search</button>}
    </div>
  );
}
