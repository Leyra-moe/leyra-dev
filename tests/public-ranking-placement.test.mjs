import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScoreRows } from '../js/build-score.mjs';

test('leaderboards render signed placement and CV, never the numerical sorting score', () => {
  const html = buildScoreRows([{id:'b-test',rank:4,top:2.4,tier:'Legendary',score:173.42,cv:224.1,playerName:'Test'}]);
  assert.match(html,/Top 2\.4%/);
  assert.match(html,/ranking-score--legendary/);
  assert.match(html,/224\.1/);
  assert.doesNotMatch(html,/173\.42|data-score-version|Score details/);
});
