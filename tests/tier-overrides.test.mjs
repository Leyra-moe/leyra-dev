import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBoard, cleanTierOverrides, effectiveBoard, orderTeams, publishedBoard } from '../js/tier-overrides.mjs';

const shape = { roles: ['Main DPS', 'Sustain'], tiers: ['SS', 'S', 'A'] };
const characters = [
  { name: 'A', role: 'Main DPS', tier: 'SS', score: 99 },
  { name: 'B', role: 'Main DPS', tier: 'SS', score: 98 },
  { name: 'C', role: 'Main DPS', tier: 'S', score: 80 },
  { name: 'A', role: 'Sustain', tier: 'A', score: 60 },
];
const compare = (a, b) => b.score - a.score;

test('edits move characters between tiers and reorder them, per role', () => {
  const edit = cleanTierOverrides({ characters: { 'Main DPS': { SS: ['C', 'A'], S: ['B'], A: [] } } }, shape);
  const board = effectiveBoard(characters, shape, compare, edit);
  assert.deepEqual(board['Main DPS'], { SS: ['C', 'A'], S: ['B'], A: [] });
  assert.deepEqual(board.Sustain, publishedBoard(characters, shape, compare).Sustain);
  const { list, compare: order } = applyBoard(characters, board);
  assert.equal(list.find(c => c.name === 'C' && c.role === 'Main DPS').tier, 'SS');
  assert.equal(list.find(c => c.name === 'A' && c.role === 'Sustain').tier, 'A');
  assert.deepEqual(list.filter(c => c.role === 'Main DPS' && c.tier === 'SS').sort(order).map(c => c.name), ['C', 'A']);
});

test('unknown names, roles and tiers are ignored; missing characters keep their place', () => {
  const edit = cleanTierOverrides({ characters: { 'Main DPS': { SS: ['Ghost', 'B', 'B', 42], X: ['A'] }, Healer: { SS: ['A'] } } }, shape);
  assert.deepEqual(Object.keys(edit.characters), ['Main DPS']);
  const board = effectiveBoard(characters, shape, compare, edit);
  assert.deepEqual(board['Main DPS'], { SS: ['B', 'A'], S: ['C'], A: [] });
  assert.equal(cleanTierOverrides('nope', shape), null);
});

test('team edits reorder and hide teams without dropping new ones', () => {
  const ranked = [{ title: 'One' }, { title: 'Two' }, { title: 'Three' }, { title: 'Four' }];
  const edit = cleanTierOverrides({ teams: { order: ['Three', 'One', 'Ghost'], hidden: ['One'] } }, shape).teams;
  assert.deepEqual(orderTeams(ranked, edit).map(t => t.title), ['Three', 'Two', 'Four']);
  assert.deepEqual(orderTeams(ranked, null).map(t => t.title), ranked.map(t => t.title));
});

test('the editor is only reachable for the Dev Owner console', async () => {
  const { readFile } = await import('node:fs/promises');
  const admin = await readFile(new URL('../js/administration.mjs', import.meta.url), 'utf8');
  assert.match(admin, /\(id!=='guides'&&id!=='tiers'\)\|\|guideConsole/);
  assert.match(admin, /\(section==='guides'\|\|section==='tiers'\) && !guideConsole/);
  const overrides = await readFile(new URL('../js/tier-overrides.mjs', import.meta.url), 'utf8');
  assert.match(overrides, /if \(!demoAvailable\(\)\) return null;/);
});

test('new and edited teams are cleaned, merged and ordered', async () => {
  const { buildTeams, cleanTeam } = await import('../js/tier-overrides.mjs');
  assert.equal(cleanTeam({ title: 'X', members: ['A', 'B', 'C'] }), null);
  assert.equal(cleanTeam({ title: 'X', members: ['A', 'A', 'C', 'D'] }), null);
  assert.deepEqual(cleanTeam({ title: ' Team ', members: ['A', 'B', 'C', 'D'], dps: '12.34', note: 'n' }), { title: 'Team', reaction: '', members: ['A', 'B', 'C', 'D'], dps: 12.3, note: 'n' });
  assert.equal(cleanTeam({ title: 'T', members: ['A', 'B', 'C', 'D'], dps: -5 }).dps, null);
  const ranked = [{ title: 'One', members: ['A', 'B', 'C', 'D'], dps: 200, loadoutKey: 'g1' }, { title: 'Two', members: ['E', 'F', 'G', 'H'], dps: 100 }];
  const edit = cleanTierOverrides({ teams: {
    order: ['custom:abcd12', 'Two'], hidden: [],
    edits: { One: { title: 'One renamed', members: ['A', 'B', 'C', 'X'], dps: 210 } },
    added: [{ id: 'abcd12', title: 'Fresh', members: ['P', 'Q', 'R', 'S'] }, { id: 'bad id', title: 'Nope', members: ['P', 'Q', 'R', 'S'] }],
  } }, shape).teams;
  assert.equal(edit.added.length, 1);
  const list = buildTeams(ranked, edit, name => ({ A: 'Pyro', P: 'Hydro' })[name]);
  assert.deepEqual(list.map(team => team.title), ['Fresh', 'Two', 'One renamed']);
  assert.equal(list[0].custom, true);
  assert.equal(list[0].element, 'Hydro');
  assert.equal(list[2].edited, true);
  assert.equal(list[2].loadoutKey, undefined, 'changed members drop the measured loadout');
});

test('hidden characters leave a role and new characters can join one', () => {
  const edit = cleanTierOverrides({
    characters: { 'Main DPS': { SS: ['New', 'A'], S: ['C'], A: [] } },
    removed: { 'Main DPS': ['B'], Healer: ['A'] },
    people: { New: { element: 'Cryo', asset: 'New_01' }, Bad: { element: 'Fire', asset: 'x' } },
  }, shape);
  assert.deepEqual(Object.keys(edit.removed), ['Main DPS']);
  assert.deepEqual(Object.keys(edit.people), ['New']);
  const board = effectiveBoard(characters, shape, compare, edit);
  assert.deepEqual(board['Main DPS'], { SS: ['New', 'A'], S: ['C'], A: [] });
  const { list } = applyBoard(characters, board, edit.people);
  assert.equal(list.some(c => c.name === 'B' && c.role === 'Main DPS'), false);
  assert.deepEqual(list.find(c => c.name === 'New'), { name: 'New', element: 'Cryo', role: 'Main DPS', tier: 'SS', score: 0, constellation: null, asset: 'New_01', added: true });
  const onlyRemoved = effectiveBoard(characters, shape, compare, cleanTierOverrides({ removed: { 'Main DPS': ['A'] } }, shape));
  assert.deepEqual(onlyRemoved['Main DPS'].SS, ['B']);
});
