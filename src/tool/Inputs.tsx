// The inputs: the one big "Role or skills" box, the raw-string editor that can replace it, the
// fields under Advanced options, and the job-description reader.
import { useState, type ChangeEvent, type RefObject } from 'react';
import { COUNTRIES } from './data';
import { CITIES } from './jd';
import type { FormVals, TextFieldId } from './query';

type TextProps = (id: TextFieldId) => {
  id: TextFieldId;
  type: 'text';
  autoComplete: 'off';
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onFocus: () => void;
};
const textProps = (form: FormVals, onText: (id: TextFieldId, v: string) => void, onFocusField: (id: TextFieldId) => void): TextProps => (id) => ({
  id,
  type: 'text',
  autoComplete: 'off',
  value: form[id],
  onChange: (e) => onText(id, e.target.value),
  onFocus: () => onFocusField(id),
});

interface MainProps {
  form: FormVals;
  suggestions: string[];
  inputRef: RefObject<HTMLInputElement>;
  onText: (id: TextFieldId, v: string) => void;
  onFocusField: (id: TextFieldId) => void;
  onSuggest: (title: string) => void;
}

/** The first and biggest thing on the page. */
export function MainInput({ form, suggestions, inputRef, onText, onFocusField, onSuggest }: MainProps) {
  const text = textProps(form, onText, onFocusField);
  const more = suggestions.slice(0, 3);
  return (
    <div className="field main-field" id="formPanel">
      <label className="field-label big" htmlFor="title">Role or skills</label>
      <input {...text('title')} ref={inputRef} className="input-big" placeholder="e.g. Product Designer, UX Designer" aria-describedby="titleHint" enterKeyHint="done" />
      <p className="hint" id="titleHint">Add a few job titles or skills, separated by commas. Any one of them can match.</p>
      {more.length > 0 && (
        <div className="suggest" id="sugg">
          <span className="hint">Also try:</span>
          {more.map((t) => (
            <button key={t} type="button" className="chip add" onClick={() => onSuggest(t)}>+ {t}</button>
          ))}
        </div>
      )}
    </div>
  );
}

type LocationProps = Pick<MainProps, 'form' | 'onText' | 'onFocusField'>;

/** Almost every search needs a place, so this sits in the main card. */
export function LocationInput({ form, onText, onFocusField }: LocationProps) {
  const text = textProps(form, onText, onFocusField);
  return (
    <div className="field loc-field">
      <label className="field-label" htmlFor="loc">Location</label>
      <input {...text('loc')} list="places" placeholder="e.g. Brazil, or Berlin | Munich" aria-describedby="locHint" enterKeyHint="done" />
      <datalist id="places">
        {[...COUNTRIES, ...CITIES].map((c) => <option key={c} value={c} />)}
      </datalist>
      <p className="hint" id="locHint">Optional. A city or country. Use | for any of several.</p>
    </div>
  );
}

interface RawProps {
  value: string;
  inputRef: RefObject<HTMLTextAreaElement>;
  onInput: (v: string) => void;
  onFromBuilder: () => void;
  onTidy: () => void;
  onBack: () => void;
}

/** Replaces the big box while someone writes the search themselves. */
export function RawPanel({ value, inputRef, onInput, onFromBuilder, onTidy, onBack }: RawProps) {
  return (
    <div className="field main-field" id="rawPanel">
      <label className="field-label big" htmlFor="raw">Your own search</label>
      <textarea
        id="raw"
        rows={5}
        spellCheck={false}
        className="input-big mono"
        placeholder='site:linkedin.com/in ("Security Engineer" OR "AppSec Engineer") AWS -intern'
        ref={inputRef}
        value={value}
        onChange={(e) => onInput(e.target.value)}
        aria-describedby="rawHint"
      />
      <p className="hint" id="rawHint">Write anything Google understands. The operators under Advanced options insert at the cursor.</p>
      <div className="btn-row">
        <button className="btn ghost" type="button" id="rawBack" onClick={onBack}>Back to the simple form</button>
        <button className="btn ghost" type="button" id="rawFromB" onClick={onFromBuilder}>Copy in the form’s search</button>
        <button className="btn ghost" type="button" id="rawTidy" onClick={onTidy}>Tidy spaces</button>
      </div>
    </div>
  );
}

interface AdvProps {
  form: FormVals;
  /** LinkedIn: show employer and education. */
  li: boolean;
  disabled: boolean;
  refs: { inc: RefObject<HTMLInputElement>; exc: RefObject<HTMLInputElement> };
  onText: (id: TextFieldId, v: string) => void;
  onEdu: (v: string) => void;
  onNoin: (v: boolean) => void;
  onFocusField: (id: TextFieldId) => void;
  onAddRecruiter: () => void;
}

/** Everything that narrows the search, tucked under Advanced options. */
export function AdvancedFields({ form, li, disabled, refs, onText, onEdu, onNoin, onFocusField, onAddRecruiter }: AdvProps) {
  const text = textProps(form, onText, onFocusField);
  return (
    <fieldset className="adv-fields" disabled={disabled}>
      <legend className="sr-only">Narrow the search</legend>
      {disabled && <p className="hint">These apply to the simple form. You’re writing your own search right now.</p>}
      <div className="grid2">
        <div className="field">
          <label className="field-label" htmlFor="inc">Must also mention</label>
          <input {...text('inc')} ref={refs.inc} placeholder="AWS, Kubernetes" aria-describedby="incHint" />
          <p className="hint" id="incHint">Commas mean all of these. Use | for either one: Go | Golang.</p>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="exc">Leave out</label>
          <input {...text('exc')} ref={refs.exc} placeholder="intern, student" aria-describedby="excHint" />
          <p className="hint" id="excHint">
            Pages with these words are skipped.{' '}
            <button className="link" type="button" id="addRec" onClick={onAddRecruiter}>Add recruiter words</button>
          </p>
        </div>
        {li && (
          <div className="field" id="liOnly">
            <label className="field-label" htmlFor="emp">Current company</label>
            <input {...text('emp')} placeholder="Stripe" aria-describedby="empHint" />
            <p className="hint" id="empHint">LinkedIn only.</p>
          </div>
        )}
        {li && (
          <div className="field">
            <label className="field-label" htmlFor="edu">Education</label>
            <select id="edu" value={form.edu} onChange={(e) => onEdu(e.target.value)}>
              <option value="">Any</option>
              <option value="d">Degree</option>
              <option value="m">Masters</option>
              <option value="p">Doctoral</option>
            </select>
          </div>
        )}
      </div>
      <label className="check">
        <input type="checkbox" id="noin" checked={form.noin} onChange={(e) => onNoin(e.target.checked)} />
        <span>Leave out India (the country and its main cities)</span>
      </label>
    </fieldset>
  );
}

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
