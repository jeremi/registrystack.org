import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = name => readFileSync(new URL('../src/pages/' + name + '.astro', import.meta.url), 'utf8').replace(/\s+/g, ' ');

test('the legal notice describes the public GovTech site and the invitation-only Registry Studio Preview separately', () => {
  const copy = page('imprint');
  assert.match(copy, /GovTech Studio.*public website/);
  assert.match(copy, /Registry Studio Preview.*invitation/);
});

test('live service planning includes software limitations and upgrade responsibilities', () => {
  assert.match(page('pricing'), /https:\/\/docs\.registrystack\.org\/explanation\/known-limitations\//);
});

// The privacy page must describe the govtech.studio that is live. Today that site
// frames one film from YouTube. When the new govtech.studio goes live, change the
// page and this test together: remove the YouTube sentence, then describe film
// playback from govtech.studio, browser-only search and enquiry drafts, and the
// Registry Studio Preview as a separate service. Set a new effective date too.
test('the privacy notice discloses the YouTube film on the live govtech.studio', () => {
  const copy = page('privacy');
  const section = copy.split('id="privacy-govtech-title"')[1].split('<h2')[0];
  assert.match(section, /govtech\.studio, a test and demonstration service that is open by invitation/);
  assert.match(section, /one film in a frame served from youtube-nocookie\.com, so your browser contacts YouTube when you open that page/);
  assert.match(section, /The service runs no analytics/);
  assert.match(section, /The service is for synthetic data/);
  assert.doesNotMatch(section, /directly from govtech\.studio|enquiry drafting/);
});
