import { useState, type ClipboardEvent } from 'react';
import { looksLikeJd } from './jd';

/** onPaste for the big box: a whole job description fills the form instead of the box. */
export const pasteJd = (onFill: (txt: string) => void) => (e: ClipboardEvent<HTMLInputElement>) => {
  const txt = e.clipboardData.getData('text');
  if (!looksLikeJd(txt)) return;
  e.preventDefault();
  onFill(txt);
};

export function JdPanel({ onFill }: { onFill: (txt: string) => void }) {
  const [jd, setJd] = useState('');
  return (
    <div className="adv-block" id="jdBox">
      <label className="field-label" htmlFor="jd">Start from a job description</label>
      <textarea id="jd" rows={4} placeholder="Paste a job description. The role and skills are filled in for you to check." value={jd} onChange={(e) => setJd(e.target.value)} aria-describedby="jdHint" />
      <p className="hint" id="jdHint">Read in this page only. Nothing is sent anywhere.</p>
      <button className="btn ghost" type="button" id="jdGo" onClick={() => onFill(jd)}>Fill the form</button>
    </div>
  );
}
