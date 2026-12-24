import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRankingRelease } from '../js/ranking-release-order.mjs';
import { buildScorePage, rankingBoards, setRankingBoards } from '../js/build-score.mjs?v=20261224.leaderboard-landing';

const sorted = rows => [...rows].sort(compareRankingRelease).map(([name]) => name);
test('listed characters sort from the newest release to the oldest', () => {
  assert.deepEqual(sorted([['Venti'], ['Mitya'], ['Anastasya'], ['Kinich'], ['Emilie'], ['Mavuika']]), ['Anastasya', 'Mitya', 'Mavuika', 'Kinich', 'Emilie', 'Venti']);
});
test('a character that is not listed yet comes first by itself', () => {
  const tile = (name, record) => [name, '', 'Cryo', '', record];
  assert.deepEqual(sorted([['Anastasya'], tile('Someone New', { id:'c-10000160' }), tile('Next Patch', { id:'c-10000147', introduced:'7.4' }), tile('Old One', { id:'10000050' }), ['Venti']]),
    ['Someone New', 'Next Patch', 'Anastasya', 'Venti', 'Old One']);
});
test('the newest leaderboards follow a new board without a code change', () => {
  const before = rankingBoards();
  try {
    setRankingBoards([...before, { slug:'someone-new', character:'Someone New', mode:'DPS' }], [{ name:'Someone New', id:'c-10000160', element:'Geo', portrait:'' }]);
    const names = [...buildScorePage().matchAll(/data-ranking-leader="([^"]+)"/g)].map(match => match[1]);
    assert.equal(names.length, 4);
    assert.equal(names[0], 'Someone New');
  } finally { setRankingBoards(before); }
});
test('the menu and older /leaderboards links open the overview', async () => {
  const { leaderboardRouteKey } = await import('../js/leaderboard-paths.mjs');
  const { readFileSync } = await import('node:fs');
  assert.equal(leaderboardRouteKey('leaderboards'), leaderboardRouteKey('leaderboard'));
  assert.doesNotMatch(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /href="#leaderboards"/);
});
