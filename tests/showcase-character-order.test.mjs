import assert from 'node:assert/strict';
import test from 'node:test';
import { characterSelector } from '../js/personal-card.mjs';

const build = (key, name, element, current, other = {}) =>
  ({id: 'b-' + key.repeat(32), name, element, current, ...other});
const labels = html => [...html.matchAll(/data-portrait-label="([^"]+)"/g)].map(x => x[1]);

test('active Hu Tao is first; the archived remain grouped by element and name', () => {
  const huTao = build('a','Hu Tao','Pyro',true);
  const html = characterSelector([
    build('b','Yelan','Hydro',false), build('c','Amber','Pyro',false),
    huTao, build('d','Jean','Anemo'), build('e','Diluc','Pyro',false),
  ], huTao);
  assert.deepEqual(labels(html), ['Hu Tao','Amber','Diluc','Yelan','Jean']);
  assert.match(html, /data-portrait-label="Hu Tao"[\s\S]*?class="showcase-character-divider" aria-hidden="true"[\s\S]*?data-portrait-label="Amber"/);
  assert.equal((html.match(/showcase-character-divider/g) ?? []).length, 1);
  assert.match(html, /data-portrait-label="Hu Tao"[^>]+aria-current="true"/);
});

test('one populated group has no divider; named snapshots keep legacy order and links', () => {
  const a = build('a','Amber','Pyro',false);
  const h = build('b','Hu Tao','Pyro',false);
  assert.doesNotMatch(characterSelector([a,h]), /showcase-character-divider/);
  assert.doesNotMatch(characterSelector([{...a,current:true}]), /showcase-character-divider/);
  const saved = {...a,id:'s-'+'c'.repeat(32),savedName:'Snapshot'};
  const mixed = characterSelector([{...h,current:true},saved]);
  assert.doesNotMatch(mixed, /showcase-character-divider/);
  assert.deepEqual(labels(mixed), ['Snapshot','Hu Tao']);
  assert.match(mixed, /href="#saved\/s-/);
});

test('UID profiles name the in-game and the earlier builds as two groups', () => {
  const current = build('a','Hu Tao','Pyro',true), earlier = build('b','Yelan','Hydro',false);
  const html = characterSelector([earlier,current], undefined, { grouped:true });
  assert.deepEqual([...html.matchAll(/role="group" aria-label="([^"]+)"/g)].map(x => x[1]), ['In-game Showcase','Earlier builds']);
  assert.deepEqual(labels(html), ['Hu Tao','Yelan']);
  assert.match(html, /data-element="pyro"/);
  assert.doesNotMatch(characterSelector([earlier], undefined, { grouped:true }), /In-game Showcase/);
});

test('a private archived build is marked only in the owner view and keeps its selection key', () => {
  const b = { ...build('a','Amber','Pyro',false,{archivePrivate:true}), current:false };
  const owner = characterSelector([b], undefined, { showPrivateBadges:true });
  assert.match(owner, new RegExp(`data-portrait-build="${b.id}"`));
  assert.match(owner, /aria-label="Amber · Private build"/);
  assert.match(owner, /portrait-private-badge/);
  const visitor = characterSelector([b]);
  assert.doesNotMatch(visitor, /Private build|portrait-private-badge/);
});
