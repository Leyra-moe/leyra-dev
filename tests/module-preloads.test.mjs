import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withPreloads } from '../scripts/module-preloads.mjs';

// Stale preloads download old module versions for nothing; regenerate with
// `node scripts/module-preloads.mjs`.
test('index.html preloads exactly the current start-up modules', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.equal(html, withPreloads(html));
});
