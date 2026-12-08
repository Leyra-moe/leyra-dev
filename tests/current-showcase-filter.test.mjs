import assert from 'node:assert/strict';
import test from 'node:test';
import { showcaseBuilds, savedBuildShowcaseRoute } from '../js/saved-builds.mjs';

test('showcase-only includes only confirmed current Genshin characters', () => {
  const builds=[{id:'a',current:false},{id:'b',current:true},{id:'c'},{id:'d',current:true},{id:'e',current:'true'}];
  assert.deepEqual(showcaseBuilds(builds,true).map(build=>build.id),['b','d']);
  assert.deepEqual(showcaseBuilds(builds,false).map(build=>build.id),['a','b','c','d','e']);
  assert.equal(showcaseBuilds(builds,true).length,2);
  assert.equal(builds.length,5,'Filter must not delete archived builds');
});

test('old saved-build pages go to the corresponding Showcase or the public landing page', () => {
  const playerId = 'p-' + 'a'.repeat(32);
  assert.equal(savedBuildShowcaseRoute({playerId}), '#players/' + playerId + '?tab=characters');
  for (const snapshot of [null, {}, {playerId: 'https://other.invalid'}, {playerId: playerId + '/evil'}]) {
    assert.equal(savedBuildShowcaseRoute(snapshot), '#players');
  }
});
