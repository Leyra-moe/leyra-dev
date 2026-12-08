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

test('a private archive uses only an in-profile link and retains its internal selection key', () => {
  const b = build('a','Amber','Pyro',false,{archivePrivate:true});
  const html = characterSelector([b]);
  assert.match(html, /href="#profile-character-builds"/);
  assert.match(html, new RegExp(`data-portrait-build="${b.id}"`));
  assert.doesNotMatch(html, /href="#builds\//);
  assert.match(html, /aria-label="Amber · Private archived build"/);
});
