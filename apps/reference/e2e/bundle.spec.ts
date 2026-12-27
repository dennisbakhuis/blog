import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

/*
 * What the production build ships: no trace of the draft, neither to the
 * browser nor on the server, and every post body in a chunk of its own.
 */

const BUILD = join(process.cwd(), 'build');
const CLIENT = join(BUILD, 'client');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const scripts = files(CLIENT)
  .filter((f) => f.endsWith('.js'))
  .map((path) => ({ path, text: readFileSync(path, 'utf8') }));

const DRAFT = [
  'This draft paragraph must never reach',
  'A draft that only shows in development',
  'a production build ships neither',
];

const BODIES = {
  measuring: '<code>seen</code> into a set made',
  plain: 'Links between notes are just relative paths.',
  git: 'checks out the branch you were on before',
  walrus: 'An assignment expression lets a comprehension filter',
};

test('the client build has no trace of the draft', () => {
  expect(scripts.length).toBeGreaterThan(0);
  for (const needle of DRAFT)
    expect(scripts.filter((s) => s.text.includes(needle)).map((s) => s.path)).toEqual([]);
});

test('no file of the build has a trace of the draft, source maps included', () => {
  const texts = files(BUILD).map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  expect(texts.some((f) => !f.path.startsWith(CLIENT) && f.text.includes(BODIES.plain))).toBe(true);
  for (const needle of DRAFT)
    expect(texts.filter((f) => f.text.includes(needle)).map((f) => f.path)).toEqual([]);
});

test('each post body is in its own chunk', () => {
  for (const [name, body] of Object.entries(BODIES)) {
    const holders = scripts.filter((s) => s.text.includes(body));
    expect(holders, name).toHaveLength(1);
    for (const [other, otherBody] of Object.entries(BODIES))
      if (other !== name)
        expect(holders[0].text, `${name} chunk holds ${other}`).not.toContain(otherBody);
  }
});
