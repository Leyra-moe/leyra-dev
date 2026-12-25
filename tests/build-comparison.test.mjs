import assert from 'node:assert/strict';
import test from 'node:test';
import { boardForKey } from '../js/build-score.mjs';
import { compareBuild, comparedStats, comparisonMarkup, exampleRows, nearestPoint, referenceSize } from '../js/build-comparison.mjs';

const furina = boardForKey('Furina');
const piece = (mainStat, substats) => ({ mainStat, substats });
const build = { stats: [['Max HP', 38012], ['Energy Recharge', '123.3%'], ['CRIT Rate', '82.1%'], ['CRIT DMG', '235.3%'], ['Hydro DMG Bonus', '0%']],
  artifacts: Object.fromEntries(['Flower', 'Plume', 'Sands', 'Goblet', 'Circlet'].map(slot => [slot, piece(slot === 'Circlet' ? 'CRIT Rate 31.1%' : 'HP 46.6%', [['CRIT DMG', '20%']])])) };
const row = (i = 0) => ({ cvIncludesMain: true, cv: 250 + i, stats: { 'Max HP': 30000, 'Energy Recharge': '171%', 'CRIT Rate': '84%', 'CRIT DMG': '230%' } });

test('the scored values of a board are compared, with Crit Value', () => {
  assert.deepEqual(comparedStats(furina.profile), ['CRIT DMG', 'CRIT Rate', 'HP', 'Energy Recharge', 'Crit Value']);
  assert.ok(comparedStats(boardForKey('Mavuika').profile).includes('Pyro DMG Bonus'));
  for (const key of ['Kaedehara Kazuha', 'Venti Support', 'Skirk', 'Nahida']) assert.ok(comparedStats(boardForKey(key).profile).length >= 4, key);
});
test('at least ten builds are averaged, the top 1 % on large boards', () => {
  assert.deepEqual(referenceSize(110), { count: 10, label: 'Top 10' });
  assert.deepEqual(referenceSize(1200), { count: 12, label: 'Top 1%' });
  assert.deepEqual(referenceSize(9000), { count: 20, label: 'Top 20' });
  assert.equal(compareBuild(build, furina, Array.from({ length: 9 }, row), 9), null);
});
test('only the best builds count and the difference is relative', () => {
  const rows = [...Array.from({ length: 10 }, () => row()), ...Array.from({ length: 10 }, () => ({ ...row(), cv: 1 }))];
  const { label, stats } = compareBuild(build, furina, rows, 110);
  const by = Object.fromEntries(stats.map(entry => [entry.stat, entry]));
  assert.equal(label, 'Top 10');
  assert.equal(by['Crit Value'].average, 250);
  assert.equal(by['Crit Value'].own, 162.2);
  assert.equal(by.HP.difference, 27);
  assert.equal(by['Energy Recharge'].difference, -28);
});
test('the panel shows values only and labels example data', () => {
  const result = compareBuild(build, furina, exampleRows(build, furina), 10);
  const html = comparisonMarkup(result, { element: 'Hydro', example: true });
  assert.match(html, /<details class="build-compare" data-element="hydro">/);
  assert.match(html, /Example data/);
  assert.match(html, /38,012/);
  assert.doesNotMatch(html, /Weapon|Constellation|NaN|undefined/);
  assert.doesNotMatch(comparisonMarkup(result, {}), /Example data/);
});
test('only a pointer close to a point of the diagram picks it', () => {
  const points = [[0, -100], [95, -30], [100, 0]];
  assert.equal(nearestPoint(5, -90, points, 26), 0);
  assert.equal(nearestPoint(97, -12, points, 26), 2);
  assert.equal(nearestPoint(0, 0, points, 26), -1);
  assert.equal(nearestPoint(0, -60, points, 26), -1);
  assert.equal(nearestPoint(0, -60, points, 48), 0);
});
