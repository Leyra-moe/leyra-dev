import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { connectOnslaught, onslaughtCountdown, onslaughtPage, onslaughtRotation } from '../js/guide-onslaught.mjs';

test('7.3 displays all three encounters, with bundled icon and art for each', async () => {
  const markup = onslaughtPage('europe', '#guides?published=1');
  assert.match(markup, /<h1 id="onslaught-title">Stygian Onslaught/);
  assert.match(markup, /href="#guides\?published=1">← Back to Guides/);
  assert.doesNotMatch(markup, /<dialog|aria-haspopup|method="dialog"/);
  assert.equal(onslaughtRotation.version, '7.3');
  assert.match(markup, /Dec 23, 2026.+Jan 26, 2027/);
  assert.match(markup, /Combat advantages/);
  assert.match(markup, /Boss HP by difficulty/);
  assert.match(markup, /10,281,600/);
  assert.doesNotMatch(markup, /<dt>(Normal|Advancing|Hard)<\/dt>|HP not available/);
  for (const tier of ['Menacing', 'Fearless', 'Dire']) assert.equal(markup.split(`<dt>${tier}</dt>`).length - 1, 3);
  assert.match(markup, /Advanced stats · Preview/);
  assert.match(markup, /Official event preview/);
  assert.doesNotMatch(markup, /Fearless \/ Dire data|alioth\.wiki/i);
  assert.match(markup, /Preview data · HP may change at launch/);
  assert.doesNotMatch(markup, /gamesandchill\.com/i);
  assert.doesNotMatch(markup, /recommended teams|coming soon/i);
  assert.equal(onslaughtRotation.bosses.length, 3);
  assert.equal((markup.match(/data-onslaught-detail="[^"]+"[^>]* hidden/g) ?? []).length, 2);
  for (const { id, hp } of onslaughtRotation.bosses) {
    assert.ok(hp[0] > 0 && hp[1] > hp[0]);
    for (const file of [id + '.webp', id + '-icon.webp']) {
      assert.ok(markup.includes(file));
      const image = await readFile(new URL('../assets/onslaught/' + file, import.meta.url));
      assert.equal(image.toString('ascii', 8, 12), 'WEBP');
    }
  }
});

test('standalone page starts the clock, switches opponents and returns a cleanup', async () => {
  const source = await readFile(new URL('../js/guides.mjs', import.meta.url), 'utf8');
  assert.match(source, /route\('stygian-onslaught', params\)/);
  assert.match(source, /route\('spiral-abyss', params\)/);
  assert.doesNotMatch(source, /data-open-onslaught|onslaughtDialog/);
  const eventTarget = (dataset = {}) => {
    const listeners = new Map(), attrs = new Map();
    return { dataset, attrs, hidden: false, addEventListener: (type, f) => listeners.set(type, f),
      fire: type => listeners.get(type)(), setAttribute: (k,v) => attrs.set(k,v) };
  };
  const buttons = onslaughtRotation.bosses.map(({id}) => eventTarget({onslaughtBoss:id}));
  const details = onslaughtRotation.bosses.map(({id}) => eventTarget({onslaughtDetail:id}));
  const cells = new Map();
  const root = { isConnected: true, querySelector: key => {
    if (!cells.has(key)) cells.set(key,{textContent:''});
    return cells.get(key);
  }, querySelectorAll: selector => selector === '[data-onslaught-boss]' ? buttons : details };
  const cleanup = connectOnslaught({querySelector: selector => selector === '[data-onslaught-page]' ? root : null},
    {server:'europe', now: () => Date.parse('2026-12-23T08:59:59Z')});
  try {
    assert.equal(cells.get('[data-onslaught-clock-time]').textContent, '00h 00m 01s');
    buttons[2].fire('click');
    assert.deepEqual(buttons.map(b => b.attrs.get('aria-pressed')), ['false','false','true']);
    assert.deepEqual(details.map(d => d.hidden), [true,true,false]);
  } finally { cleanup(); }
});

test('rotation countdown follows server time and switches from opening to ending to closed', () => {
  const utc = value => new Date(value).getTime();
  const before = utc('2026-12-23T08:59:59Z');
  assert.deepEqual(onslaughtCountdown('europe', before), {label:'Rotation starts in',time:'00h 00m 01s',outbreak:''});
  assert.equal(onslaughtCountdown('asia', before).label, 'Rotation ends in');
  assert.equal(onslaughtCountdown('america', before).time, '06h 00m 01s');
  assert.equal(onslaughtCountdown('europe', utc('2026-12-23T09:00:00Z')).label, 'Rotation ends in');
  assert.equal(onslaughtCountdown('europe', utc('2027-01-02T03:00:00Z')).outbreak, 'Outbreak ended');
  assert.equal(onslaughtCountdown('europe', utc('2027-01-26T02:59:59Z')).time, '00h 00m 01s');
  assert.equal(onslaughtCountdown('europe', utc('2027-01-26T03:00:00Z')).label, 'Rotation ended');
});
