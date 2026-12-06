import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { elementIcon, weaponTypeIcon, onslaughtMedal, statIcon, standardElements, standardWeaponTypes } from '../js/standard-icons.mjs';

test('reused icons are bundled WebP files', async () => {
  const paths = [...standardElements.map(elementIcon), ...standardWeaponTypes.map(weaponTypeIcon),
    ...[1,2,3,4,5,6].map(onslaughtMedal), ...['Max HP','ATK','DEF','CRIT Rate','CRIT DMG','Energy Recharge'].map(statIcon)];
  for (const path of paths) {
    assert.match(path, /^assets\/icons\/.+\.webp$/);
    const file = await readFile(new URL('../'+path,import.meta.url));
    assert.equal(file.subarray(8,12).toString(),'WEBP');
  }
  assert.equal(statIcon('Max HP'),statIcon('HP%'));
  assert.equal(elementIcon('../bad'),undefined);
  assert.equal(weaponTypeIcon('toString'),undefined);
  assert.equal(onslaughtMedal(7),undefined);
});
