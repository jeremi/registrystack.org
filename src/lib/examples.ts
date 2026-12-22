import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The samples on the pages come from the files in examples/ when the site is
// built. Anything that is missing throws, so a page never shows an old copy.
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

const repository = 'https://github.com/jeremi/registrystack.org';
export const exampleHref = (path: string, kind: 'blob' | 'tree' = 'blob') => `${repository}/${kind}/main/${path}`;
const read = (path: string) => readFileSync(resolve(path), 'utf8');

/** The whole of a text file, such as a program or the output of a run. */
export const exampleText = (path: string) => read(path).trimEnd();

export interface Change { name: string; text: string }

/** One entry for each file in a unified diff, without its headers. */
export function changes(source: string): Change[] {
  return exampleText(source).split(/^--- .*\n\+\+\+ b\//m).slice(1).map(part => {
    const [name, ...lines] = part.trimEnd().split('\n');
    return { name, text: lines.filter(line => !line.startsWith('@@')).join('\n') };
  });
}

/** A rule from the example, as a diff that deletes it. */
export const removal = ({ name, source, first, last }: Rule): Change => ({
  name,
  text: read(source).split('\n').slice(first - 1, last).map(line => '-' + line).join('\n'),
});

export interface Rule { source: string; name: string; href: string; first: number; last: number; code: string }

/** `count` lines from the only line whose text is `start`, without their common indent. */
export function excerpt(source: string, start: string, count: number): Rule {
  const lines = read(source).trimEnd().split('\n');
  const matches = lines.flatMap((line, index) => (line.trim() === start ? [index] : []));
  if (matches.length !== 1) throw new Error(`${source}: expected one line "${start}", found ${matches.length}`);
  const [from] = matches;
  if (from + count > lines.length) throw new Error(`${source}: fewer than ${count} lines from "${start}"`);
  const indent = lines[from].length - lines[from].trimStart().length;
  return {
    source,
    // The project folder is clear from the page. Keep the path inside it.
    name: source.split('/').slice(2).join('/'),
    href: `${exampleHref(source)}#L${from + 1}-L${from + count}`,
    first: from + 1,
    last: from + count,
    code: lines.slice(from, from + count).map(line => line.slice(indent)).join('\n'),
  };
}

/** Keep the fields at `paths` where they are. `*` stands for each entry of a list. */
export function pick(value: Json, paths: string[]): Json {
  const keep = (part: Json, wanted: string[][]): Json => {
    if (wanted.some(path => path.length === 0)) return part;
    if (Array.isArray(part)) {
      if (wanted.some(([key]) => key !== '*')) throw new Error(`Use * for a list, not ${wanted.map(path => path.join('/'))}`);
      return part.map(item => keep(item, wanted.map(path => path.slice(1)).filter(path => has(item, path))));
    }
    if (part === null || typeof part !== 'object') throw new Error('No fields to keep');
    return Object.fromEntries(Object.entries(part).flatMap(([key, item]) => {
      const inside = wanted.filter(path => path[0] === key).map(path => path.slice(1));
      return inside.length ? [[key, keep(item, inside)]] : [];
    }));
  };
  const has = (part: Json, [key, ...rest]: string[]): boolean => {
    if (key === undefined) return true;
    if (Array.isArray(part)) return key === '*' && part.some(item => has(item, rest));
    return part !== null && typeof part === 'object' && Object.hasOwn(part, key) && has(part[key], rest);
  };
  const wanted = paths.map(path => path.split('/'));
  for (const path of wanted) if (!has(value, path)) throw new Error(`Missing field ${path.join('/')}`);
  return keep(value, wanted);
}

interface Saved {
  as: string;
  request: { method: string; path: string; idempotencyKey?: string; body: Json };
  response: { status: number; body: Json };
  decodedPayload?: Json;
}
const saved = (source: string): Saved => JSON.parse(read(source));
const shorten = (body: Json, fields?: string[]) => {
  const part = fields && body !== null ? pick(body, fields) : body;
  return { body: part, shortened: JSON.stringify(part) !== JSON.stringify(body) };
};

/** `people` gives the words for each person who sends a request in the example. */
export function request(source: string, people: Record<string, string>, fields?: string[]) {
  const { as, request: { method, path, idempotencyKey, body } } = saved(source);
  if (!Object.hasOwn(people, as)) throw new Error(`${source}: no words for "${as}"`);
  return { source, from: people[as], method, path, idempotencyKey, ...shorten(body, fields) };
}

export function response(source: string, fields?: string[], label?: string) {
  const { status, body } = saved(source).response;
  return { source, label, status, decoded: false, ...shorten(body, fields) };
}

/** The payload inside a signed answer. The file also keeps the signed form. */
export function decodedAnswer(source: string, fields: string[], label?: string) {
  const file = saved(source);
  if (file.decodedPayload === undefined) throw new Error(`${source}: no decoded payload`);
  return { source, label, status: file.response.status, decoded: true, ...shorten(file.decodedPayload, fields) };
}

/** JSON with short objects and lists on one line. Only the spacing differs from the file. */
export function formatJson(value: Json, width = 58, indent = ''): string {
  const inline = (part: Json): string => {
    if (Array.isArray(part)) return `[${part.map(inline).join(', ')}]`;
    if (part === null || typeof part !== 'object') return JSON.stringify(part);
    return `{${Object.entries(part).map(([key, item]) => `${JSON.stringify(key)}: ${inline(item)}`).join(', ')}}`;
  };
  const line = inline(value);
  if (value === null || typeof value !== 'object' || (indent && indent.length + line.length <= width)) return line;
  const next = indent + '  ';
  const [open, close] = Array.isArray(value) ? '[]' : '{}';
  const entries = Array.isArray(value)
    ? value.map(item => formatJson(item, width, next))
    : Object.entries(value).map(([key, item]) => `${JSON.stringify(key)}: ${formatJson(item, width, next)}`);
  return `${open}\n${entries.map(entry => next + entry).join(',\n')}\n${indent}${close}`;
}

export interface Sample {
  /** Two rules sit side by side where there is room. */
  rules?: Rule[];
  request?: ReturnType<typeof request>;
  responses?: ReturnType<typeof response>[];
  /** The page of a PDF response, saved as an image beside the responses. */
  page?: { source: string; alt: string };
}
