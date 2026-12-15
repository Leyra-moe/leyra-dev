import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { showcaseBuilds } from '../js/saved-builds.mjs';

test('showcase-only includes only confirmed current Genshin characters', () => {
  const builds=[{id:'a',current:false},{id:'b',current:true},{id:'c'},{id:'d',current:true},{id:'e',current:'true'}];
  assert.deepEqual(showcaseBuilds(builds,true).map(build=>build.id),['b','d']);
  assert.deepEqual(showcaseBuilds(builds,false).map(build=>build.id),['a','b','c','d','e']);
  assert.equal(showcaseBuilds(builds,true).length,2);
  assert.equal(builds.length,5,'Filter must not delete archived builds');
});


test('saved builds open in place and only link back to a well-formed public Showcase', () => {
  const app = readFileSync(new URL('../js/app.mjs', import.meta.url), 'utf8');
  assert.match(app, /if \(isPublicId\(build\.playerId\)\) backTo = `#players\/\$\{encodeURIComponent\(build\.playerId\)\}`/);
});
