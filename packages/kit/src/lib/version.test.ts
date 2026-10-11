import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KIT_VERSION } from './version.js';

describe('KIT_VERSION', () => {
  it('matches package.json', () => {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
    expect(KIT_VERSION).toBe(pkg.version);
  });
});
