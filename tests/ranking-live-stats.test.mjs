import assert from 'node:assert/strict';
import test from 'node:test';
import { buildScoreRows, rankingRegion } from '../js/build-score.mjs';

const row = {
  rank: 1, total: 4, id: 'b1', playerName: 'NgoTra', score: 80, cv: 246.4, region: 'europe',
  stats: [['Max HP', 37716], ['ATK', 956], ['DEF', 740], ['Elemental Mastery', 35], ['Energy Recharge', '201.2%'], ['CRIT Rate', '76.3%'], ['CRIT DMG', '192.2%'], ['Hydro DMG Bonus', '0%']],
};

test('profile region keys become server badges', () => {
  assert.deepEqual(rankingRegion('europe').slice(0, 2), ['EU', 'eu']);
  assert.deepEqual(rankingRegion('tw-hk-mo').slice(0, 2), ['TW/HK/MO', 'twhkmo']);
  assert.equal(rankingRegion('america')[0], 'NA');
  assert.equal(rankingRegion('EU')[0], 'EU');
  assert.equal(rankingRegion('global'), null);
  assert.equal(rankingRegion('<x>'), null);
});

test('Enka stat pairs fill the leaderboard columns', () => {
  const html = buildScoreRows([row], ['Hydro DMG Bonus', 'HP', 'ATK', 'Energy Recharge']);
  assert.match(html, /ranking-region--eu[^>]*>EU</);
  assert.match(html, /37,716/);
  assert.match(html, /201\.2%/);
  assert.match(html, /76\.3<span aria-hidden="true">:<\/span>.*192\.2/);
  assert.match(html, /0\.0%/);
});

test('missing element bonus stays empty, not a fake value', () => {
  const html = buildScoreRows([{ ...row, stats: [['Max HP', 30000]] }], ['Hydro DMG Bonus', 'HP']);
  assert.match(html, /—/);
});
