import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { connectOnslaught, onslaughtDialog, onslaughtRotation } from '../js/guide-onslaught.mjs';

test('7.3 displays all three encounters, with bundled icon and art for each', async () => {
  const markup = onslaughtDialog();
  assert.equal(onslaughtRotation.version, '7.3');
  assert.match(markup, /Dec 23, 2026.+Jan 26, 2027/);
  assert.match(markup, /Combat advantages/);
  assert.match(markup, /Advanced stats · Preview/);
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
  assert.match(source, /connectOnslaught\(page\)/);
  const eventTarget = (dataset = {}) => {
    const listeners = new Map(), attrs = new Map();
    return { dataset, attrs, hidden: false, isConnected: true, addEventListener: (type, f) => listeners.set(type, f),
      fire: type => listeners.get(type)(), setAttribute: (k,v) => attrs.set(k,v) };
  };
  const buttons = onslaughtRotation.bosses.map(({id}) => eventTarget({onslaughtBoss:id}));
  const details = onslaughtRotation.bosses.map(({id}) => eventTarget({onslaughtDetail:id}));
  const opener = { ...eventTarget(), focus: () => { opener.focused = true; } };
  const dialog = { ...eventTarget(), open: false, showModal: () => { dialog.open = true; },
    querySelectorAll: selector => selector === '[data-onslaught-boss]' ? buttons : details };
  connectOnslaught({querySelector: selector => selector === '[data-open-onslaught]' ? opener : dialog});
  opener.fire('click');
  assert.equal(dialog.open, true);
  buttons[2].fire('click');
  assert.deepEqual(buttons.map(b => b.attrs.get('aria-pressed')), ['false','false','true']);
  assert.deepEqual(details.map(d => d.hidden), [true,true,false]);
  dialog.fire('close');
  assert.equal(opener.focused, true);
});
