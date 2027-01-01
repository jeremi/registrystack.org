import { request, response } from '../lib/examples.ts';
import { people } from './licence-example.ts';

const complete = 'examples/licence-letter/responses/make-the-letter.json';
const missing = 'examples/licence-letter/responses/missing-holder.json';

export const letterCalls = [
  {
    id: 'complete', label: 'With a name',
    sample: { request: request(complete, people), responses: [response(complete)] },
  },
  {
    id: 'missing', label: 'Missing name',
    sample: { request: request(missing, people), responses: [response(missing, ['code'])] },
  },
];

// Keep the rows in the order of the table in reinstatement.typ.
export const { data: licence } = letterCalls[0].sample.request.body as { data: Record<string, string> };
export const letterFields = [
  { id: 'reference', label: 'Licence' },
  { id: 'holder', label: 'Holder' },
  { id: 'status', label: 'Status' },
  { id: 'date', label: 'Date' },
].map(field => ({ ...field, value: licence[field.id] }));
