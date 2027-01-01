import assert from 'node:assert/strict';
import test from 'node:test';
import { exampleText } from '../src/lib/examples.ts';
import { notices, submissions } from '../src/data/messaging-guide.ts';

const folder = 'examples/licence-notice/';
const saved = name => JSON.parse(exampleText(folder + 'responses/' + name + '.json'));

test('the two email previews use the captured recipients and the localised licence templates', () => {
  const profile = exampleText(folder + 'notifications.yaml');
  assert.deepEqual(notices.map(item => item.locale), ['en', 'fr']);
  for (const [index, name] of ['send-in-english', 'send-in-french'].entries()) {
    const { data, locale, senderProfile, template, to } = saved(name).request.body;
    const notice = notices[index];
    const path = folder + 'templates/' + template.id + '/' + template.version + '/' + locale + '/';
    assert.equal(notice.locale, locale);
    assert.equal(notice.to, to.email);
    assert.ok(profile.includes(senderProfile + ':\n    channel: email'));
    assert.ok(profile.includes('sender: ' + notice.from));
    assert.equal(notice.subject, exampleText(path + 'subject.j2').replace('{{ reference }}', data.reference));
    assert.equal(notice.text, exampleText(path + 'text.j2')
      .replace('{{ holder }}', data.holder)
      .replace('{{ reference }}', data.reference)
      .replace('{{ date|date }}', data.date.split('-').reverse().join('/')));
    assert.doesNotMatch(notice.subject + notice.text, /\{\{/);
  }
});

test('the recorded requests use one key, including the refusal when only the date changes', () => {
  const files = ['send-in-english', 'repeat-the-request', 'same-key-other-content'];
  assert.equal(submissions.length, files.length);
  for (const [index, name] of files.entries()) {
    const { request, response } = saved(name);
    const call = submissions[index];
    assert.equal(call.request.source, folder + 'responses/' + name + '.json');
    assert.equal(call.request.method + ' ' + call.request.path, 'POST /v1/messages');
    assert.deepEqual(call.request.body, request.body);
    assert.equal(call.idempotencyKey, request.idempotencyKey);
    assert.equal(call.idempotencyKey, submissions[0].idempotencyKey);
    assert.equal(call.responses.length, 1);
    const [reply] = call.responses;
    assert.equal(reply.source, call.request.source);
    assert.equal(reply.status, response.status);
    const { id, status, code, detail } = response.body;
    assert.deepEqual(reply.body, index === 2 ? { code, detail } : { id, status });
  }
  const [first, repeat, changed] = submissions;
  assert.deepEqual(first.request.body, repeat.request.body);
  assert.equal(first.responses[0].status, 202);
  assert.equal(first.responses[0].body.status, 'queued');
  assert.deepEqual(repeat.responses[0].body, first.responses[0].body);
  const original = first.request.body;
  const nextDay = new Date(Date.parse(original.data.date) + 86_400_000).toISOString().slice(0, 10);
  assert.deepEqual(changed.request.body, { ...original, data: { ...original.data, date: nextDay } });
  assert.equal(changed.responses[0].status, 409);
  assert.equal(changed.responses[0].body.code, 'idempotency.key-reused');
});

test('the licence exercise links to the released Notifications operations guide', () => {
  const fit = exampleText('src/components/products/messaging/Integration.astro').split('id="fit"')[1].split('</section>')[0];
  assert.match(fit, /href=\{exampleDocs\(guide\.operations\)\} hreflang=\{english\}>\{t\('Operate Notifications', '[^']+'\)\} \{quickstart\.release\}/);
  assert.ok(!fit.includes('href={guide.operations}'), 'avoid the unversioned redirect');
  assert.doesNotMatch(fit, /Operate Messaging/);
});

test('the legacy address gives Notifications setup after the licence example', () => {
  const page = exampleText('src/pages/products/messaging.astro');
  assert.match(page, /title="Registry Notifications \| Registry Stack"/);
  assert.match(page, /<GuideHero\s+productKey="messaging"[\s\S]+<GuideExercise productKey="messaging"/);
  assert.match(page, /<GuideExercise productKey="messaging" \/>[\s\S]+<Integration \/>/);
  const integration = exampleText('src/components/products/messaging/Integration.astro');
  assert.match(integration, /id="release-preview"[\s\S]+id="fit"/);
  assert.match(integration, /new installations only/i);
  assert.match(integration, /notifications\.yaml/);
  assert.match(integration, /NotificationsProject/);
  assert.match(integration, /productGuides\(locale\)\['messaging'\]/);
});

test('the French guide opens with the French template but replays the original English requests', async () => {
  const fr = await import('../src/data/fr/messaging-guide.ts');
  assert.deepEqual(fr.notices, [notices[1], notices[0]]);
  assert.equal(fr.notices[0].locale, 'fr');
  assert.deepEqual(fr.submissions.map(call => call.label), ['Première requête', 'Même requête', 'Date modifiée']);
  for (const [i, { label, outcome, ...call }] of fr.submissions.entries()) {
    assert.deepEqual({ ...call, label, outcome }, { ...submissions[i], label, outcome });
    assert.notEqual(outcome, submissions[i].outcome);
    assert.equal(call.request.body.locale, 'en');
  }
  assert.match(fr.submissions[1].outcome, /même identifiant/);
  assert.match(fr.submissions[2].outcome, /refuse/);
  assert.match(exampleText('src/components/products/messaging/NoticePreview.astro'), /data-initial=\{locale\}/);
  const page = exampleText('src/pages/fr/products/messaging.astro');
  assert.match(page, /consentement/);
  assert.match(page, /<NoticePreview \/>[\s\S]+<NoticeExplorer \/>[\s\S]+<GuideExercise productKey="messaging" \/>[\s\S]+<Integration \/>/);
});
