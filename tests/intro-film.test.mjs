import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { introFilm } from '../src/data/media.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('the introduction film plays from YouTube and adds no video file to the repository', () => {
  assert.equal(introFilm.watch, 'https://www.youtube.com/watch?v=' + introFilm.id);
  const player = new URL(introFilm.player);
  assert.equal(player.origin, 'https://www.youtube-nocookie.com');
  assert.equal(player.pathname, '/embed/' + introFilm.id);
  for (const file of ['720.mp4', 'en.vtt', 'sounds.vtt', 'poster.jpg']) {
    assert.ok(!existsSync(new URL('../public/films/registry-stack-solmara-' + file, import.meta.url)), file);
  }
});

test('the page source holds no player frame, so nothing loads from YouTube before a click', () => {
  const player = read('src/components/home/IntroFilm.astro');
  assert.doesNotMatch(player.split('<script>')[0], /<iframe|ytimg|youtube-nocookie/);
  assert.match(player, /addEventListener\('click'/);
});

test('the transcript tells the farm story from the question to the proof', () => {
  const text = introFilm.transcript.join(' ');
  assert.match(text, /^Registry Stack gives you open-source components/);
  assert.match(text, /Is this company registered\?/);
  assert.match(text, /digitally signed PDF\./);
  assert.match(text, /adapt one from the Marketplace\.$/);
});

test('the privacy policy says when the homepage film contacts YouTube', () => {
  const privacy = read('src/pages/privacy.astro').replace(/\s+/g, ' ');
  assert.match(privacy, /homepage film plays from YouTube, at youtube-nocookie\.com\. Your browser contacts YouTube only when you choose to watch it/);
  assert.doesNotMatch(privacy, /this site does not embed that service/);
});
