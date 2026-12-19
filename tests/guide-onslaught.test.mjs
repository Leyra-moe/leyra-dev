import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { connectOnslaught, onslaughtCountdown, onslaughtDialog, onslaughtRotation } from '../js/guide-onslaught.mjs';

test('7.3 displays all three encounters, with bundled icon and art for each', async () => {
  const markup = onslaughtDialog();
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

test('hub opens the native dialog and selecting an opponent switches only its detail', async () => {
  const source = await readFile(new URL('../js/guides.mjs', import.meta.url), 'utf8');
  assert.match(source, /data-open-onslaught aria-haspopup="dialog"/);
  assert.match(source, /connectOnslaught\(page, \{ server, now: clock \}\)/);
  const eventTarget = (dataset = {}) => {
    const listeners = new Map(), attrs = new Map();
    return { dataset, attrs, hidden: false, isConnected: true, addEventListener: (type, f) => listeners.set(type, f),
      fire: type => listeners.get(type)(), setAttribute: (k,v) => attrs.set(k,v) };
  };
  const buttons = onslaughtRotation.bosses.map(({id}) => eventTarget({onslaughtBoss:id}));
  const details = onslaughtRotation.bosses.map(({id}) => eventTarget({onslaughtDetail:id}));
  const opener = { ...eventTarget(), focus: () => { opener.focused = true; } };
  const dialog = { ...eventTarget(), open: false, showModal: () => { dialog.open = true; },
    querySelector: () => ({textContent: ''}), querySelectorAll: selector => selector === '[data-onslaught-boss]' ? buttons : details };
  connectOnslaught({querySelector: selector => selector === '[data-open-onslaught]' ? opener : dialog});
  opener.fire('click');
  assert.equal(dialog.open, true);
  buttons[2].fire('click');
  assert.deepEqual(buttons.map(b => b.attrs.get('aria-pressed')), ['false','false','true']);
  assert.deepEqual(details.map(d => d.hidden), [true,true,false]);
  dialog.fire('close');
  assert.equal(opener.focused, true);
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
