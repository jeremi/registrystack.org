import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const film = await readFile(new URL('../src/components/Film.astro', import.meta.url), 'utf8');
const figure = film.match(/<figure\b[\s\S]*?<\/figure>/)?.[0] ?? '';

test('the film caption distinguishes sound, on-screen text and optional scene descriptions', () => {
  const caption = figure.match(/<figcaption\b[\s\S]*?<\/figcaption>/)?.[0] ?? '';
  assert.doesNotMatch(caption, /narration/i);
  assert.match(caption, /music and sound effects but no speech/i);
  assert.match(caption, /text on screen is in English/i);
  assert.match(caption, /optional captions describe the scenes/i);
  assert.match(caption, /sans paroles/);
  assert.match(caption, /texte à l’écran est en anglais/);
  assert.match(caption, /sous-titres en français décrivent les scènes/);
  assert.match(figure, /aria-describedby=\{captionId\}/);
  assert.match(caption, /id=\{captionId\}/);
});

test('readers can open the localised scene descriptions without playing the film', () => {
  const details = figure.match(/<details\b[\s\S]*?<\/details>/)?.[0] ?? '';
  assert.doesNotMatch(details, /narration/i);
  assert.match(details, /<summary>.*Read the scene descriptions.*Lire la description des scènes.*<\/summary>/s);
  assert.match(details, /<p>\{paragraph\}<\/p>/);
});
