import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// An unclosed brace silently nests every later rule inside the previous block.
test('every stylesheet has balanced braces', () => {
  for (const name of readdirSync('assets').filter(file => file.endsWith('.css'))) {
    const css = readFileSync('assets/' + name, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.equal(css.split('{').length, css.split('}').length, name);
  }
});
