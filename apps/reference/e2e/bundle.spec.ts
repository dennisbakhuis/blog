import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

/*
 * What the production build ships to the browser: no trace of the draft, and
 * every post body in a chunk of its own.
 */

const CLIENT = join(process.cwd(), 'build/client');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const scripts = files(CLIENT)
  .filter((f) => f.endsWith('.js'))
  .map((path) => ({ path, text: readFileSync(path, 'utf8') }));

const BODIES = {
  measuring: '<code>seen</code> into a set made',
  plain: 'Links between notes are just relative paths.',
  git: 'checks out the branch you were on before',
  walrus: 'An assignment expression lets a comprehension filter',
};

test('the client build has no trace of the draft', () => {
  expect(scripts.length).toBeGreaterThan(0);
  for (const needle of [
    'This draft paragraph must never reach',
    'A draft that only shows in development',
    'a production build ships neither',
  ])
    expect(scripts.filter((s) => s.text.includes(needle)).map((s) => s.path)).toEqual([]);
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
