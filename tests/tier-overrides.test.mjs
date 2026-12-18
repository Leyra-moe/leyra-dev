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
  assert.equal(orderTeams(ranked, null), ranked);
});

test('the editor is only reachable for the Dev Owner console', async () => {
  const { readFile } = await import('node:fs/promises');
  const admin = await readFile(new URL('../js/administration.mjs', import.meta.url), 'utf8');
  assert.match(admin, /\(id!=='guides'&&id!=='tiers'\)\|\|guideConsole/);
  assert.match(admin, /\(section==='guides'\|\|section==='tiers'\) && !guideConsole/);
  const overrides = await readFile(new URL('../js/tier-overrides.mjs', import.meta.url), 'utf8');
  assert.match(overrides, /if \(!demoAvailable\(\)\) return null;/);
});
