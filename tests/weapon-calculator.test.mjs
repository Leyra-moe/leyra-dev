import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {calculateWeaponPlan, weaponStagesAt, weaponCalculatorMarkup} from '../js/weapon-calculator.mjs';

const data=JSON.parse(await readFile(new URL('../assets/data/weapon-calculator.json',import.meta.url),'utf8'));
const weapon=id=>data.weapons.find(w=>w.id===id);

test('game-data catalogue is local and all included weapons have complete upgrade rows',()=>{
  assert.equal(data.source.labels,'genshin-db 5.2.15');
  assert.equal(data.xp.length,89);
  assert.equal(new Set(data.weapons.map(w=>w.id)).size,data.weapons.length);
  assert.equal(data.weapons.length,252);
  for (const w of data.weapons) {
    const end=w.stages.at(-1);
    assert.equal(end.max,w.rarity<3?70:90);
    assert.ok(calculateWeaponPlan(data,w,1,end.max));
  }
});

test('Starsealed Edict has the right full curve and promotion materials',()=>{
  const w=weapon(14525);
  assert.equal(w.name,'Starsealed Edict');
  assert.equal(w.type,'Catalyst');
  assert.equal(data.materials[112158][0],'Snowborn Heartshard');
  const result=calculateWeaponPlan(data,w,1,90);
  assert.equal(result.xp,9064450);
  assert.equal(result.oreEquivalent,907);
  assert.equal(result.ascensionMora,225000);
  assert.equal(new Map(result.materials).get(114094),14);
  assert.equal(new Map(result.materials).get(112158),23);
});

test('ascension at the same level is optional and already-paid stages are excluded',()=>{
  const w=weapon(14525);
  assert.deepEqual(weaponStagesAt(w,20).map(s=>s.stage),[0,1]);
  assert.deepEqual(calculateWeaponPlan(data,w,20,20,0,0),{xp:0,oreEquivalent:0,ascensionMora:0,materials:[]});
  assert.deepEqual(calculateWeaponPlan(data,w,20,20,0,1),
    {xp:0,oreEquivalent:0,ascensionMora:10000,materials:[[112146,3],[112158,5],[114093,5]]});
  assert.equal(calculateWeaponPlan(data,w,20,21,1,1).ascensionMora,0);
  assert.equal(calculateWeaponPlan(data,w,20,20,1,0),null);
  assert.equal(calculateWeaponPlan(data,w,90,89),null);
  assert.equal(calculateWeaponPlan(data,weapon(11101),1,90),null);
});

test('the calculator has distinct accessible controls and no externally configured writes',()=>{
  const view=weaponCalculatorMarkup();
  assert.match(view,/aria-labelledby="weapon-calculator-title"/);
  assert.match(view,/Search weapons/);
  assert.match(view,/Weapon materials needed/);
  assert.match(view,/Current ascension/);
  assert.match(view,/Try again/);
  assert.doesNotMatch(view,/<script|https?:/i);
});
