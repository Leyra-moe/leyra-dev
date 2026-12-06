import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

// A module imported under two ?v= values loads twice: one copy keeps stale code from the cache
// and shared state (boards, caches) splits between them. Every module needs exactly one version.
test('each module and stylesheet is referenced with one cache version', () => {
  const files = ['index.html', ...readdirSync('js').filter(name => name.endsWith('.mjs')).map(name => 'js/' + name)];
  const versions = new Map();
  for (const file of files) {
    for (const [, name, version] of readFileSync(file, 'utf8').matchAll(/([\w-]+\.(?:mjs|css))\?v=([\w.-]+)/g)) {
      if (!versions.has(name)) versions.set(name, new Map());
      versions.get(name).set(version, [...(versions.get(name).get(version) ?? []), file]);
    }
  }
  const split = [...versions].filter(([, byVersion]) => byVersion.size > 1)
    .map(([name, byVersion]) => `${name}: ${[...byVersion].map(([v, where]) => `${v} (${where.join(', ')})`).join(' vs ')}`);
  assert.deepEqual(split, [], 'Modules loaded under several versions:\n' + split.join('\n'));
});
