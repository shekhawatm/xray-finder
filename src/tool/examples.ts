// The three examples under the main box. Each one fills the whole form, so people see what a good
// search looks like before writing their own.
import type { FormVals } from './query';

export interface Example {
  label: string;
  v: Pick<FormVals, 'title' | 'inc' | 'exc' | 'loc'>;
}

export const EXAMPLES: Example[] = [
  { label: 'Senior Product Designer, Bangalore', v: { title: 'Senior Product Designer, Product Designer', inc: 'Figma', exc: 'intern, student', loc: 'Bangalore | Bengaluru' } },
  { label: 'Backend engineer (Go), Berlin', v: { title: 'Backend Engineer, Software Engineer', inc: 'Go | Golang', exc: 'intern, student', loc: 'Berlin' } },
  { label: 'Data analyst, London', v: { title: 'Data Analyst, Analytics Engineer', inc: 'SQL', exc: 'intern, student', loc: 'London' } },
];
