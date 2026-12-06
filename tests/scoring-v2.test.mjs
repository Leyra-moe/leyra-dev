import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreBuild, referencePoints, statName, parseMainStat, parseSubstats, rankRows, validateProfile, normalizeProfile } from '../js/scoring-v2.mjs';

const piece = (mainStat, substats) => ({ mainStat, substats });

const sandrone = {
  weights: { 'CRIT Rate': 1, 'CRIT DMG': 1, 'ATK%': 0.85, ATK: 0.3, 'Energy Recharge': 0.25, 'Elemental Mastery': 0.55 },
  mains: { Sands: { 'ATK%': 1 }, Goblet: { 'ATK%': 1, 'Elemental Mastery': 0.8, 'Cryo DMG Bonus': 0.35 }, Circlet: { 'CRIT DMG': 1, 'CRIT Rate': 1 } },
  erTarget: 140,
};
const sandroneBuild = { artifacts: {
  Flower: piece('HP 4,780', [['CRIT DMG', '21%'], ['DEF', '5.1%'], ['ATK', '33'], ['CRIT Rate', '7%']]),
  Plume: piece('ATK 311', [['CRIT Rate', '6.6%'], ['Energy Recharge', '18.1%'], ['Elemental Mastery', '37'], ['CRIT DMG', '12.4%']]),
  Sands: piece('ATK% 46.6%', [['DEF', '6.6%'], ['CRIT DMG', '18.7%'], ['CRIT Rate', '5.4%'], ['Energy Recharge', '12.3%']]),
  Goblet: piece('ATK% 46.6%', [['ATK', '14'], ['CRIT DMG', '13.2%'], ['CRIT Rate', '13.2%'], ['Elemental Mastery', '37']]),
  Circlet: piece('CRIT DMG 62.2%', [['HP', '239'], ['ATK', '14.6%'], ['CRIT Rate', '10.9%'], ['DEF', '14.6%']]),
} };

const arlecchino = {
  weights: { 'CRIT Rate': 1, 'CRIT DMG': 1, 'ATK%': 0.8, 'Elemental Mastery': 0.8, ATK: 0.35 },
  mains: { Sands: { 'ATK%': 1, 'Elemental Mastery': 1 }, Goblet: { 'Pyro DMG Bonus': 1, 'ATK%': 0.85 }, Circlet: { 'CRIT DMG': 1, 'CRIT Rate': 1 } },
  erTarget: 110,
};
const arlecchinoBuild = { artifacts: {
  Flower: piece('HP 4780', [['CRIT DMG', '21.8%'], ['CRIT Rate', '9.7%'], ['HP', '4.1%'], ['Energy Recharge', '5.8%']]),
  Plume: piece('ATK 311', [['DEF', '21'], ['ATK', '10.5%'], ['CRIT Rate', '10.5%'], ['CRIT DMG', '21.8%']]),
  Sands: piece('ATK 46.6%', [['CRIT Rate', '9.7%'], ['CRIT DMG', '14%'], ['DEF', '16'], ['Elemental Mastery', '65']]),
  Goblet: piece('Pyro DMG Bonus 46.6%', [['CRIT Rate', '13.6%'], ['CRIT DMG', '13.2%'], ['ATK', '14'], ['DEF', '10.2%']]),
  Circlet: piece('CRIT Rate 31.1%', [['CRIT DMG', '29.5%'], ['ATK', '19'], ['HP', '209'], ['Elemental Mastery', '37']]),
} };

test('stat names normalise labels and flat/percent forms', () => {
  assert.equal(statName('ATK', true), 'ATK%');
  assert.equal(statName('ATK'), 'ATK');
  assert.equal(statName('Flat HP'), 'HP');
  assert.equal(statName('ER'), 'Energy Recharge');
  assert.equal(statName('hydro dmg bonus'), 'Hydro DMG Bonus');
  assert.deepEqual(parseMainStat('HP% 46.6%'), { stat: 'HP%', value: 46.6 });
  assert.deepEqual(parseMainStat('ATK 46.6%'), { stat: 'ATK%', value: 46.6 });
  assert.deepEqual(parseMainStat('HP 4,780'), { stat: 'HP', value: 4780 });
  assert.deepEqual(parseSubstats([['DEF', '5.1%'], ['DEF', '21'], ['bad', 'x']]), [{ stat: 'DEF%', value: 5.1 }, { stat: 'DEF', value: 21 }]);
});

test('Sandrone example from the guide scores 86.5', () => {
  const result = scoreBuild(sandroneBuild, sandrone);
  assert.equal(result.reference, 29.19);
  assert.equal(result.points, 25.26);
  assert.equal(result.score, 86.5);
});

test('Arlecchino example from the guide scores 96.7', () => {
  const result = scoreBuild(arlecchinoBuild, arlecchino);
  assert.equal(result.score, 96.7);
  assert.equal(result.cv, 187.3);
});

test('wrong main stat applies the fallback factor to that piece only', () => {
  const wrong = structuredClone(arlecchinoBuild);
  wrong.artifacts.Goblet.mainStat = 'DEF% 58.3%';
  const right = scoreBuild(arlecchinoBuild, arlecchino), off = scoreBuild(wrong, arlecchino);
  const goblet = right.pieces.find(p => p.slot === 'Goblet').points;
  assert.ok(Math.abs((right.points - off.points) - goblet * 0.4) < 0.02);
});

test('ER above the target counts at 20 %', () => {
  const profile = { weights: { 'Energy Recharge': 1 }, mains: { Sands: { 'Energy Recharge': 1 }, Goblet: { 'HP%': 1 }, Circlet: { 'HP%': 1 } }, erTarget: 160 };
  const build = { artifacts: { Sands: piece('Energy Recharge 51.8%', [['Energy Recharge', '19.4%']]) } };
  const line = scoreBuild(build, profile).pieces.find(p => p.slot === 'Sands').lines[0];
  // 151.8 % before the substat: 8.2 % fits, 11.2 % is over the target.
  assert.ok(Math.abs(line.wastedRolls - 11.2 / 6.48) < 1e-9);
  assert.ok(Math.abs(line.points - (8.2 / 6.48 + 0.2 * 11.2 / 6.48)) < 1e-9);
});

test('CRIT Rate above the cap counts at 20 %', () => {
  const profile = { ...arlecchino, critBase: 80 };
  assert.ok(scoreBuild(arlecchinoBuild, profile).score < scoreBuild(arlecchinoBuild, arlecchino).score);
});

test('reference does not depend on the build', () => {
  assert.equal(Math.round(referencePoints(normalizeProfile(sandrone)) * 100) / 100, 29.19);
});

test('rankRows breaks ties by CV, then by the older submission', () => {
  const rows = rankRows([
    { id: 'a', score: 90, cv: 200, submittedAt: '2026-02-01' },
    { id: 'b', score: 90, cv: 210, submittedAt: '2026-03-01' },
    { id: 'c', score: 90, cv: 210, submittedAt: '2026-01-01' },
    { id: 'd', score: 95, cv: 100, submittedAt: '2026-01-01' },
  ]);
  assert.deepEqual(rows.map(r => r.id), ['d', 'c', 'b', 'a']);
  assert.equal(rows[0].top, 25);
  const many = rankRows(Array.from({ length: 200 }, (_, i) => ({ id: String(i), score: 200 - i })));
  assert.deepEqual([many[1].tier, many[2].tier, many[9].tier, many[39].tier, many[40].tier], ['Mythic', 'Legendary', 'Legendary', 'Epic', 'Rare']);
});

test('validateProfile reports missing parts', () => {
  assert.deepEqual(validateProfile(sandrone), []);
  const problems = validateProfile({ weights: {}, mains: {}, erTarget: 50 });
  assert.equal(problems.length, 5);
});

test('profiles with few useful stats get a smaller reference', () => {
  const kazuha = { weights: { 'Elemental Mastery': 1, 'Energy Recharge': 1 }, mains: { Sands: { 'Elemental Mastery': 1 }, Goblet: { 'Elemental Mastery': 1 }, Circlet: { 'Elemental Mastery': 1 } } };
  // Flower/Plume: 0.9 × (2 + 3.5 × 1); EM pieces: 0.9 × (1 + 3.5 × 0.5)
  assert.ok(Math.abs(referencePoints(normalizeProfile(kazuha)) - (2 * 0.9 * 5.5 + 3 * 0.9 * 2.75)) < 1e-9);
});
