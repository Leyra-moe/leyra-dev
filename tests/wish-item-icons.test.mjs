import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wishItemsById } from '../js/wish-items.mjs';
import { wishItemPosition, wishIconColumns, wishIconRows } from '../js/wish-item-icons.mjs';
import { wishItemPortrait } from '../js/wish-item-portraits.mjs';

test('every known wish item has a local portrait or a valid atlas position', () => {
  for (const [itemId, [name]] of Object.entries(wishItemsById)) {
    const src = wishItemPortrait({ itemId, name });
    if (src) assert.equal(readFileSync(new URL(src)).toString('ascii', 8, 12), 'WEBP', name);
    else {
      const position = wishItemPosition({ itemId, name });
      assert.ok(Number.isInteger(position) && position >= 0 && position < wishIconColumns * wishIconRows, name);
    }
  }
});

test('both import formats resolve new portraits and slot zero is an icon', () => {
  for (const [itemId, name] of [['10000136', 'Mitya'], ['10000137', 'Valeriy']]) {
    assert.equal(wishItemPortrait({ itemId }), wishItemPortrait({ name }));
    assert.ok(wishItemPortrait({ name }).endsWith(`UI_AvatarIcon_${name}.webp`));
  }
  assert.equal(wishItemPortrait({ name: 'Valerie' }), wishItemPortrait({ name: 'Valeriy' }));
  assert.equal(wishItemPortrait({ itemId: '10000005', name: 'Mitya' }), '');
  assert.equal(wishItemPosition({ itemId: '10000005' }), 0);
  const renderer = readFileSync(new URL('../js/wish-counter.mjs', import.meta.url), 'utf8');
  assert.match(renderer, /if \(match === null\) return '';/);
  assert.match(renderer, /wishItemPortrait\(iconWish\)/);
});
