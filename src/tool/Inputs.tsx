// The left column: raw string editor, builder form and the job-description reader.
import { useState, type ChangeEvent, type RefObject } from 'react';
import { COUNTRIES } from './data';
import type { FormVals, TextFieldId } from './query';

interface RawProps {
  hidden: boolean;
  value: string;
  inputRef: RefObject<HTMLTextAreaElement>;
  onInput: (v: string) => void;
  onFromBuilder: () => void;
  onTidy: () => void;
}

export function RawPanel({ hidden, value, inputRef, onInput, onFromBuilder, onTidy }: RawProps) {
  return (
    <div className="panel" id="rawPanel" hidden={hidden}>
      <label htmlFor="raw">Your own string</label>
      <textarea
        id="raw"
        rows={7}
        spellCheck={false}
        placeholder='site:linkedin.com/in ("Security Engineer" OR "AppSec Engineer") AWS -intern'
        ref={inputRef}
        value={value}
        onChange={(e) => onInput(e.target.value)}
      />
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn" type="button" id="rawFromB" onClick={onFromBuilder}>Start from the builder string</button>
        <button className="btn" type="button" id="rawTidy" onClick={onTidy}>Tidy spaces</button>
      </div>
      <div className="hint">Write anything Google understands. The operators above insert at the cursor.</div>
    </div>
  );
}

interface FormProps {
  hidden: boolean;
  form: FormVals;
  /** LinkedIn: show employer and education. */
  li: boolean;
  suggestions: string[];
  refs: { title: RefObject<HTMLInputElement>; inc: RefObject<HTMLInputElement>; exc: RefObject<HTMLInputElement> };
  onText: (id: TextFieldId, v: string) => void;
  onEdu: (v: string) => void;
  onNoin: (v: boolean) => void;
  onFocusField: (id: TextFieldId) => void;
  onSuggest: (title: string) => void;
  onAddRecruiter: () => void;
}

export function BuilderForm({ hidden, form, li, suggestions, refs, onText, onEdu, onNoin, onFocusField, onSuggest, onAddRecruiter }: FormProps) {
  const text = (id: TextFieldId) => ({
    id,
    type: 'text',
    autoComplete: 'off',
    value: form[id],
    onChange: (e: ChangeEvent<HTMLInputElement>) => onText(id, e.target.value),
    onFocus: () => onFocusField(id),
  });
  return (
    <div className="panel" id="formPanel" hidden={hidden}>
      <label htmlFor="title">Job title</label>
      <input {...text('title')} ref={refs.title} placeholder="Security Engineer, AppSec Engineer" />
      <div className="hint">Separate titles with commas. Any one of them can match.</div>
      <div className="row" id="sugg" style={{ marginTop: 8 }}>
        {suggestions.map((t) => (
          <button key={t} type="button" className="chip add" onClick={() => onSuggest(t)}>{t}</button>
        ))}
      </div>

      <label htmlFor="inc">Keywords to include</label>
      <input {...text('inc')} ref={refs.inc} placeholder="AWS, Kubernetes, SOC 2" />
      <div className="hint">A comma means AND. Use | or OR inside one term: Go | Golang, Node.</div>

      <label htmlFor="exc">Keywords to exclude</label>
      <input {...text('exc')} ref={refs.exc} placeholder="intern, student" />
      <div className="hint"><button className="link" type="button" id="addRec" onClick={onAddRecruiter}>Add recruiter terms</button></div>

      <label htmlFor="loc">Country or city</label>
      <input {...text('loc')} list="places" placeholder="Brazil" />
      <datalist id="places">
        {COUNTRIES.map((c) => <option key={c} value={c} />)}
      </datalist>
      <div className="hint">Use | for several places: Brazil | Argentina | Chile.</div>

      <div id="liOnly" hidden={!li}>
        <label htmlFor="emp">Current employer</label>
        <input {...text('emp')} placeholder="Stripe" />
        <label htmlFor="edu">Education</label>
        <select id="edu" value={form.edu} onChange={(e) => onEdu(e.target.value)}>
          <option value="">Any</option>
          <option value="d">Degree</option>
          <option value="m">Masters</option>
          <option value="p">Doctoral</option>
        </select>
      </div>

      <label className="check">
        <input type="checkbox" id="noin" checked={form.noin} onChange={(e) => onNoin(e.target.checked)} /> Leave out India (country and main cities)
      </label>
    </div>
  );
}

export function JdPanel({ onFill }: { onFill: (txt: string) => void }) {
  const [jd, setJd] = useState('');
  return (
    <div className="panel">
      <details id="jdBox">
        <summary>Start from a job description</summary>
        <textarea id="jd" rows={6} placeholder="Paste a job description. The title and keywords are filled in for you to edit." value={jd} onChange={(e) => setJd(e.target.value)} />
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn" type="button" id="jdGo" onClick={() => onFill(jd)}>Fill the form</button>
        </div>
        <div className="hint">Reads common titles and skills in the text, in this page. Nothing is sent anywhere. Review before searching.</div>
      </details>
    </div>
  );
}
