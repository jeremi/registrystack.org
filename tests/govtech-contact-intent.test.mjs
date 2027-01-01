import assert from 'node:assert/strict';
import test from 'node:test';
import * as draft from '../src/lib/govtech-draft.ts';
import { quoteMessage, readQuote } from '../src/lib/govtech-pricing.ts';

const quote = readQuote(new URLSearchParams('context=Service+Builder&plan=Pro&country=SN'));
const topics = new Map([
  ['Service Builder', 'Service Builder'],
  ['Service Designer', 'Service Designer'],
  ['Licences and permits', 'Licences et permis'],
  ['Private installation', 'Installation privée'],
]);

for (const fr of [false, true]) {
  const intent = (type, context) => draft.contactIntent(type, context, topics, quote, fr);
  test('only the original proposal restores its quote and pricing link in ' + (fr ? 'French' : 'English'), () => {
    const original = intent('proposal', 'Service Builder');
    assert.equal(original.suggestion, quoteMessage(quote, fr));
    assert.deepEqual(Object.fromEntries(original.params), { type: 'proposal', ...quote });
    for (const [type, context] of [
      ['preview', 'Service Builder'], ['service', 'Service Builder'], ['partner', 'Service Builder'],
      ['proposal', 'Service Designer'],
    ]) {
      const changed = intent(type, context);
      assert.equal(changed.suggestion, '');
      assert.deepEqual(Object.fromEntries(changed.params), { type, context });
    }
    const restored = intent('proposal', 'Service Builder');
    assert.equal(restored.suggestion, original.suggestion);
    assert.deepEqual(Object.fromEntries(restored.params), Object.fromEntries(original.params));
  });
}

test('the language link carries translated public topics and drops the entire topic if any part is private', () => {
  const intent = context => draft.contactIntent('service', context, topics, quote, false);
  assert.equal(intent('Licences and permits / Private installation').params.get('context'),
    'Licences et permis / Installation privée');
  for (const context of ['', 'My private subject', 'Licences and permits / Personal note', 'constructor']) {
    assert.equal(intent(context).params.toString(), 'type=service');
  }
});

test('the language switch warns for each field that would be lost, including an edited or cleared quote', () => {
  const intent = draft.contactIntent('proposal', 'Service Builder', topics, quote, false);
  const fields = new FormData();
  fields.set('context', 'Service Builder');
  fields.set('message', intent.suggestion);
  assert.equal(draft.hasDraftEdits(fields, intent), false);
  for (const field of ['organisation', 'name', 'email', 'message']) {
    fields.set(field, 'Personal detail');
    assert.equal(draft.hasDraftEdits(fields, intent), true, field);
    fields.delete(field);
  }
  fields.set('message', '');
  assert.equal(draft.hasDraftEdits(fields, intent), true);
  fields.set('context', 'A private topic');
  const custom = draft.contactIntent('partner', 'A private topic', topics, quote, false);
  assert.equal(draft.hasDraftEdits(fields, custom), true);
  fields.set('context', '');
  const empty = draft.contactIntent('partner', '', topics, null, false);
  assert.equal(draft.hasDraftEdits(fields, empty), false);
});
