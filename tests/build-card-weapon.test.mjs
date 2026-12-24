import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildWeaponSummary, fillBuildCardWeapons } from '../js/game-database.mjs';
import { inGame, personalCard, weaponCardStatChips } from '../js/personal-card.mjs';

const item = { rarity:5, baseAtk:674, secondary:'CRIT DMG',
  detail:{ secondaryType:'FIGHT_PROP_CRITICAL_HURT', levels:[
    {label:'40',atk:261,special:.201}, {label:'40+',atk:293,special:.201}, {label:'90',atk:674,special:.441},
  ] } };

test('weapon chips use the equipped level and ascension, not max values',()=>{
  assert.deepEqual(buildWeaponSummary(item,40,1),{base:261,secondary:'20.1%',secondaryLabel:'CRIT DMG',stars:5});
  assert.equal(buildWeaponSummary(item,40,2).base,293);
  assert.equal(buildWeaponSummary(item,40,undefined).base,null);
  assert.deepEqual(buildWeaponSummary(item,90,6),{base:674,secondary:'44.1%',secondaryLabel:'CRIT DMG',stars:5});
  assert.equal(buildWeaponSummary({baseAtk:674},75,5).base,null);
  assert.equal(buildWeaponSummary({baseAtk:674},90,6).base,674);
  assert.equal(buildWeaponSummary({rarity:99},90,6).stars,0);
});
test('weapon card still renders name, refinement and level without game metadata',()=>{
  const html=personalCard({name:'Venti',element:'Anemo',weapon:{itemId:15501,name:'Test bow',level:40,promote:2,refinement:1}},{});
  assert.match(html,/data-build-weapon="15501" data-build-weapon-level="40" data-build-weapon-promote="2"/);
  assert.match(html,/card-weapon-tags"><span>R1<\/span><span>Lv\. 40<\/span>/);
  assert.doesNotMatch(html,/674|44\.1%/);
  const chips=weaponCardStatChips(buildWeaponSummary(item,40,2));
  assert.match(chips,/Base ATK[\s\S]*293[\s\S]*20\.1%/);
  assert.doesNotMatch(chips,/674|44\.1%/);
  assert.equal(weaponCardStatChips({base:null}), '');
  assert.equal(typeof fillBuildCardWeapons,'function');
});

test('weapon values without percent are whole numbers, percent keeps one decimal', () => {
  const shown = secondary => weaponCardStatChips({ base:607.8, secondary, secondaryLabel:'Elemental Mastery' }).replace(/<[^>]+>/g, ' ');
  assert.match(shown('198.46'), /\b198 *$/);
  assert.match(shown('198.46'), /\b608\b/);
  assert.match(shown('22.05%'), /22\.1% *$/);
  assert.match(shown('165'), /\b165 *$/);
});
test('the weapon details use the same numbers as the card', () => {
  assert.deepEqual([608.07, '198.46', '22.05%', '1,234.6', null].map(inGame), [608, 198, '22.1%', 1235, null]);
  assert.doesNotMatch(weaponCardStatChips({ base:608.07, secondary:'198.46', secondaryLabel:'Elemental Mastery' }), /\d\.\d/);
  assert.match(readFileSync(new URL('../js/game-database.mjs', import.meta.url), 'utf8'), /n\(inGame\(base\)\)[^\n]*inGame\(secondary\)/);
});
