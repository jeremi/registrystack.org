import { exampleText, excerpt, request, response } from '../lib/examples.ts';
import { people } from './licence-example.ts';

const folder = 'examples/licence-notice/';
const source = (name: string) => folder + 'responses/' + name + '.json';

type NoticeRequest = {
  idempotencyKey: string;
  body: {
    senderProfile: string;
    to: { email: string };
    template: { id: string; version: string };
    locale: 'en' | 'fr';
    data: { holder: string; reference: string; date: string };
  };
};

const savedRequest = (name: string): NoticeRequest => JSON.parse(exampleText(source(name))).request;

// Illustrate the two text templates with the values the application sent.
// Both locales use DD/MM/YYYY for the date filter in the licence project.
export const notices = ['send-in-english', 'send-in-french'].map(name => {
  const { senderProfile, template, locale, to, data } = savedRequest(name).body;
  const profile = excerpt(folder + 'notifications.yaml', senderProfile + ':', 4);
  const from = profile.code.match(/^\s*sender: (\S+)$/m)?.[1];
  if (!from) throw new Error('Missing sender in ' + profile.name);
  const path = [folder + 'templates', template.id, template.version, locale].join('/');
  const fill = (part: string) => exampleText(path + '/' + part + '.j2')
    .replaceAll('{{ holder }}', data.holder)
    .replaceAll('{{ reference }}', data.reference)
    .replaceAll('{{ date|date }}', data.date.split('-').reverse().join('/'));
  return {
    locale, label: locale === 'en' ? 'English' : 'Français',
    from, to: to.email, subject: fill('subject'), text: fill('text'),
  };
});

export const submissions = [
  {
    id: 'first', label: 'First request', name: 'send-in-english',
    outcome: 'The application gets a message ID. The email is in the queue. The provider has yet to confirm delivery.',
  },
  {
    id: 'retry', label: 'Exact retry', name: 'repeat-the-request',
    outcome: 'The application repeats the same request with the same key. It gets the original message ID without queuing a second email.',
  },
  {
    id: 'changed', label: 'Changed date', name: 'same-key-other-content',
    outcome: 'The application changes the date but reuses the key. The service refuses the new request. The original notice is unchanged.',
  },
].map(({ name, ...item }) => ({
  ...item,
  idempotencyKey: savedRequest(name).idempotencyKey,
  request: request(source(name), people),
  responses: [response(source(name), item.id === 'changed' ? ['code', 'detail'] : ['id', 'status'])],
}));
