import assert from 'node:assert/strict';
import test from 'node:test';
import { personalCard } from '../js/personal-card.mjs';
import { rankingBoards, setRankingBoards } from '../js/build-score.mjs?v=20261224.leaderboard-landing';

const build = (name, element) => ({ name, element,
  stats:[['Max HP',30000],['ATK',900],['DEF',700],['Elemental Mastery',100],['Energy Recharge','180.0%'],['CRIT Rate','60.0%'],['CRIT DMG','200.0%']],
  artifacts:{ Sands:{ name:'Sands', level:20, mainStat:'HP 46.6%', substats:[['HP',299],['HP','4.7%'],['Elemental Mastery',40],['CRIT Rate','3.9%']] } } });
const useful = html => [...html.matchAll(/data-stat="([^"]+)" class="card-stat-useful"/g)].map(match => match[1]);

test('Build Card highlights the stats the character needs on the leaderboard', () => {
  assert.deepEqual(useful(personalCard(build('Furina','Hydro'),{})), ['HP%','Energy Recharge','CRIT Rate','CRIT DMG','HP%','CRIT Rate']);
  assert.deepEqual(useful(personalCard(build('Kaedehara Kazuha','Anemo'),{})), ['Elemental Mastery','Energy Recharge','Elemental Mastery']);
});
test('characters without a leaderboard fall back to CRIT', () => {
  assert.deepEqual(useful(personalCard(build('Amber','Pyro'),{})), ['CRIT Rate','CRIT DMG','CRIT Rate']);
});
test('a changed leaderboard changes the highlighted stats', () => {
  const before = rankingBoards();
  try {
    setRankingBoards(before.map(board => board.key === 'Furina' ? { ...board, profile:{ weights:{ 'Elemental Mastery':1 } } } : board));
    assert.deepEqual(useful(personalCard(build('Furina','Hydro'),{})), ['Elemental Mastery','Elemental Mastery']);
  } finally { setRankingBoards(before); }
});
