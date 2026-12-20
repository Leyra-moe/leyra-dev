import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectionRosterIds, collectionCharacterProgress } from '../js/collection-roster.mjs';

const traveler = 'c-10000005', male = 'c-10000117', female = 'c-10000118';
test('the 7.3 roster counts one Traveler and each Manekin separately', () => {
  const snapshot = JSON.parse(readFileSync(new URL('../assets/data/leyra-catalogue-preview.json', import.meta.url), 'utf8'));
  const ids = collectionRosterIds(snapshot.groups.characters);
  assert.equal(ids.size, snapshot.groups.characters.filter(({ id }) => !/^10000007(?:-|$)|^10000005-|^1000011[78]-/.test(id)).length);
  assert(ids.has(traveler) && ids.has(male) && ids.has(female));
  assert(!ids.has('c-10000007') && ![...ids].some(id => /^c-1000011[78]-/.test(id)));
});

test('both Traveler variants and element forms count once; both Manekins can be owned', () => {
  const characters = {
    'c-10000005-502': {owned:true, level:90},
    'c-10000007-703': {owned:true, level:90},
    'c-10000117': {owned:true},
    'c-10000118-11802': {owned:true},
  };
  const builds = [{characterId:'c-10000118-11803'}, {characterId:'c-10000007'}];
  const progress = collectionCharacterProgress(characters, builds);
  assert.deepEqual([...progress.knownIds].filter(progress.owned).sort(), [traveler, male, female]);
  assert.deepEqual([...progress.knownIds].filter(id => progress.level(id) >= 90), [traveler]);
});

test('the two Manekin ownership choices are independent and base choices override forms', () => {
  const progress = collectionCharacterProgress({
    [male]: {owned:false},
    'c-10000117-11702': {owned:true},
    [female]: {owned:true}
  });
  assert.equal(progress.owned(male), false);
  assert.equal(progress.owned(female), true);
});
