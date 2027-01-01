import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const films = new URL('../public/films/', import.meta.url);
const file = name => readFileSync(new URL('govtech-stall-12-' + name, films));

for (const [cut, count] of [['designer-en', 20], ['designer-fr', 20], ['builder-en', 26], ['builder-fr', 27]]) {
  test(cut + ' has a lightweight fast-start film, matching captions, poster and descriptive transcript', () => {
    const asset = suffix => readFileSync(new URL('govtech-' + cut + suffix, films));
    const movie = asset('-720.mp4');
    assert.ok(movie.indexOf('moov') > 0 && movie.indexOf('moov') < movie.indexOf('mdat'));
    assert.ok(movie.includes('avc1') && movie.includes('mp4a'));
    assert.ok(movie.length < 15 * 1024 * 1024, 'Keep the on-demand web cut under 15 MiB');
    assert.equal(asset('-poster.webp').toString('ascii', 8, 12), 'WEBP');
    const transcript = asset('-transcript.txt').toString().replace(/\s+/g, ' ');
    assert.match(transcript, cut.endsWith('fr') ? /exemple fictif/i : /fictional/i);
    assert.ok(transcript.includes(cut.startsWith('designer') ? 'Service Designer' : 'Service Builder'));
    const [format, ...cues] = asset('.vtt').toString().trim().split('\n\n');
    assert.equal(format, 'WEBVTT');
    assert.equal(cues.length, count);
    let last = '';
    for (const cue of cues) {
      const [timing, ...lines] = cue.split('\n');
      const [start, end] = timing.split(' --> ');
      assert.ok(start >= last && end > start, timing);
      assert.ok(transcript.includes(lines.join(' ').replace(/\s+/g, ' ')), timing);
      last = end;
    }
  });
}

test('Stall 12 ships the 720p web cut, its poster, captions and text alternative only', () => {
  assert.deepEqual(readdirSync(films).filter(name => name.startsWith('govtech-stall-12-')).sort(),
    ['720.mp4', 'en.vtt', 'fr.vtt', 'poster.png', 'poster.webp', 'transcript-fr.md', 'transcript.md'].map(name => 'govtech-stall-12-' + name));
  const mp4 = file('720.mp4');
  assert.ok(mp4.indexOf('moov') > 0 && mp4.indexOf('moov') < mp4.indexOf('mdat'));
  assert.ok(mp4.includes('avc1') && mp4.includes('mp4a'));
  assert.equal(file('720.mp4').toString('ascii', 4, 8), 'ftyp');
  assert.equal(file('poster.png').readUInt32BE(16), 1280);
  assert.equal(file('poster.png').readUInt32BE(20), 720);
  assert.equal(file('poster.webp').toString('ascii', 8, 12), 'WEBP');
  assert.ok(file('poster.webp').length < file('poster.png').length);
});

test('French subtitles follow the same film and the descriptive transcript covers every cue', () => {
  const cues = lang => file(lang + '.vtt').toString().trim().split(/\n\n/).slice(1).map(block => block.split('\n'));
  const french = cues('fr');
  assert.deepEqual(french.map(cue => cue[0]), cues('en').map(cue => cue[0]));
  const transcript = file('transcript-fr.md').toString().replace(/\s+/g, ' ');
  for (const [time, ...lines] of french) {
    assert.ok(lines.length > 0 && lines.length <= 2, time);
    assert.ok(lines.every(line => line.length <= 42), lines.join(' '));
    assert.ok(transcript.includes(lines.join(' ').replace(/\s+/g, ' ')), time);
  }
  assert.match(transcript, /Rapport reçu\. Permis en attente\..*Aubex configure le registre\..*partenaire local.*agente.*accorde le permis/);
  assert.match(transcript, /exemple fictif/i);
  assert.match(transcript, /panier/);
});

test('Stall 12 describes the spoken pilot story and keeps receipt separate from a permit decision', () => {
  const vtt = file('en.vtt').toString().trim();
  assert.match(vtt, /^WEBVTT/);
  const cues = vtt.split(/\n\n/).slice(1).map(block => {
    const [timing, ...lines] = block.split('\n');
    const [start, end] = timing.split(' --> ');
    assert.match(end, /^\d{2}:\d{2}:\d{2}\.\d{3}$/);
    return [start, end, lines.join(' ')];
  });
  assert.equal(cues.length, 18);
  assert.equal(cues.at(-1)[1], '00:00:49.770');
  const transcript = file('transcript.md').toString().replace(/\s+/g, ' ');
  for (const [i, [start, end, line]] of cues.entries()) {
    assert.ok(start < end && (!i || start >= cues[i - 1][1]));
    assert.ok(transcript.includes(line.replace(/\s+/g, ' ')), start);
  }
  const spoken = cues.map(([, , line]) => line).join(' ');
  for (const text of [spoken, transcript]) {
    assert.match(text, /Report received\. Permit pending\..*Aubex configures the register\..*local partner builds the screen\..*officer checks.*then approves the permit\./);
    assert.match(text, /GovTech Studio by Aubex\./);
  }
  assert.match(transcript, /fictional illustration/i);
  assert.match(transcript, /basket/);
});
