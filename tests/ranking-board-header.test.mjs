import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { leaderboardRouteKey } from '../js/leaderboard-paths.mjs';
import { boardForKey, boardSets, buildScorePage, rankingBoards } from '../js/build-score.mjs';

test('a board has one title, no build count and its artifact sets', () => {
  const html = buildScorePage([], 'Furina', 4321, 0);
  assert.equal(html.match(/<h1/g).length, 1);
  assert.doesNotMatch(html, /4,321|\d ranked builds/);
  assert.match(html, /<strong>Artifact sets<\/strong>/);
  assert.match(html, /Golden Troupe set details/);
  assert.equal(html.match(/data-open-scoring-notes/g).length, 1);
  assert.doesNotMatch(html, /Change character/);
});
test('every built-in board lists at least one set', () => {
  for (const board of rankingBoards()) assert.ok(boardSets(board).length, board.key);
});
test('sets from the server replace the built-in list', () => {
  const board = { ...boardForKey('Furina'), profile: { setRules: [{ ids: [15032] }, { ids: [15017, 15032] }], sets: ['15001'] } };
  assert.deepEqual(boardSets(board).map(set => set.id), [15032, 15017, 15001]);
});
test('opening or reloading a board address leads to that board', async () => {
  const script = (await readFile(new URL('../404.html', import.meta.url), 'utf8')).match(/<script>([\s\S]*?)<\/script>/)[1];
  let target;
  runInNewContext(script, { location: { pathname: '/leyra-dev/leaderboard/yae-miko/stellar-conduct', search: '?offset=20', replace: url => { target = url; } } });
  assert.equal(target, '/leyra-dev/#leaderboard/yae-miko/stellar-conduct?offset=20');
  assert.match(leaderboardRouteKey(target.split('#')[1]), /^build-score\?offset=20&character=Yae\+Miko\+Stellar-Conduct$/);
});
