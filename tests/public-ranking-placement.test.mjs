import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildScorePage, buildScoreRows } from '../js/build-score.mjs';

test('leaderboards render signed placement and CV, never the numerical sorting score', () => {
  const html = buildScoreRows([{id:'b-test',rank:4,top:2.4,tier:'Legendary',score:173.42,cv:224.1,playerName:'Test'}]);
  assert.match(html,/Top 2\.4%/);
  assert.match(html,/ranking-score--legendary/);
  assert.match(html,/224\.1/);
  assert.doesNotMatch(html,/173\.42|data-score-version|Score details/);
});

test('public ranking pagination does not render population or page totals', () => {
  const html = buildScorePage([{id:'b-test',rank:21,top:100,playerName:'Test'}], 'Hu Tao', 27, 20);
  assert.match(html, /Page <strong>2<\/strong><\/span>/);
  assert.doesNotMatch(html, /Showing 21|of 27|<\/strong> of 2/);
});

test('the Build Card leaderboard tooltip shows rank and character without the population', async () => {
  const app = await readFile(new URL('../js/app.mjs', import.meta.url), 'utf8');
  assert.ok(app.includes('Rank #${result.rank} on the ${board.character} leaderboard'));
  assert.ok(!app.includes('of ${result.total}'));
});
