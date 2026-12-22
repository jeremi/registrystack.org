import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

// The projects in examples/ as one licence.tar.gz. Saved responses and hidden
// files stay out. Names are sorted and times, owners and modes are fixed, so
// the same files always give the same archive.
export function buildArchive(folders: readonly string[]): Buffer {
  const paths = folders.flatMap(folder => readdirSync(resolve('examples', folder), { recursive: true, encoding: 'utf8' })
    .map(name => folder + '/' + name)
    .filter(path => !/\/(?:responses(?:\/|$)|\.)/.test(path) && statSync(resolve('examples', path)).isFile())).sort();
  const blocks = paths.flatMap(path => {
    const body = readFileSync(resolve('examples', path));
    return [header('licence/' + path, body.length, path.endsWith('.sh') ? 0o755 : 0o644), body, Buffer.alloc(-body.length & 511)];
  });
  const file = gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]), { level: 9 });
  file[9] = 255; // The gzip header names the build machine's system. Say "unknown".
  return file;
}

function header(name: string, size: number, mode: number): Buffer {
  if (Buffer.byteLength(name) > 100) throw new Error(`${name} is too long for the archive`);
  const block = Buffer.alloc(512);
  const octal = (value: number, start: number, length: number) => block.write(value.toString(8).padStart(length - 1, '0') + '\0', start, 'latin1');
  block.write(name, 0);
  octal(mode, 100, 8);
  octal(0, 108, 8);
  octal(0, 116, 8);
  octal(size, 124, 12);
  octal(0, 136, 12);
  block.write('        0', 148);
  block.write('ustar\x0000', 257, 'latin1');
  octal(block.reduce((sum, byte) => sum + byte, 0), 148, 7);
  return block;
}
