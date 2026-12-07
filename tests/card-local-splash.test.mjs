import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splashKey } from '../js/card-local-splash.mjs';

test('local artwork is keyed by character, independent of player or build', () => {
  assert.equal(splashKey({characterId:'c-10000014',id:'b-first'}), splashKey({characterId:10000014,id:'b-second'}));
  assert.notEqual(splashKey({characterId:'c-10000005-1'}), splashKey({characterId:'c-10000005-2'}));
  assert.notEqual(splashKey({characterId:10000014}), splashKey({characterId:10000015}));
  assert.equal(splashKey({name:' Vodyanitsa '}), 'name:vodyanitsa');
  assert.equal(splashKey({}), null);
});

test('custom artwork uses isolated browser storage and is painted before PNG image processing', () => {
  const local = readFileSync(new URL('../js/card-local-splash.mjs', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../js/card.mjs', import.meta.url), 'utf8');
  assert.match(local, /indexedDB\.open\('leyra-custom-splasharts'/);
  assert.doesNotMatch(local, /\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage)\b/);
  const generate = card.slice(card.indexOf('export async function downloadCard'));
  assert.ok(generate.indexOf('await paintLocalSplash(frame, build)') >= 0);
  assert.ok(generate.indexOf('await paintLocalSplash(frame, build)') < generate.indexOf('.map(inlineImage)'));
});
