import test from 'node:test';
import assert from 'node:assert/strict';
import { profile } from '../js/views.mjs';

test('the profile header shows the official badge only for a cleared Stygian Onslaught', () => {
  const player = { id:'p-' + 'a'.repeat(32), name:'Test player', uid:'700000001', region:'europe', rank:60 };
  const full = profile({ ...player, stats:{ abyss:{floor:12,chamber:3,stars:36}, theater:{act:10,stars:10}, stygian:{difficulty:5,seconds:164} } });
  assert.equal((full.match(/class="uid-tile-medal"/g) ?? []).length, 1);
  assert.match(full, /UI_LeyLineChallenge_Medal_5\.png/);
  assert.match(full, /12-3/);
  assert.match(full, /Act 10/);
  assert.doesNotMatch(full, /World Level/);
  assert.doesNotMatch(profile(player), /uid-tile-medal/);
});
