import assert from 'node:assert/strict';
import test from 'node:test';
import { mergePilotRows, pilotItem, pilotMatches, pilotWithSnapshot } from '../js/catalogue-73-pilot.mjs';
import { comparePilot } from '../scripts/compare-catalogue-pilot.mjs';

const anastasya=pilotItem('characters','10000149'), epochal=pilotItem('artifacts','15049');
const staleCharacter={id:10000021,name:'Amber',rarity:4};
test('stale but healthy API cannot hide a local pilot search result', () => {
  assert.deepEqual(mergePilotRows('characters',[],{base:{query:'Tsaritsa',sort:'name'}}),[anastasya]);
  assert.deepEqual(mergePilotRows('artifacts',[],{base:{query:'15049',sort:'name'}}),[epochal]);
  assert.deepEqual(mergePilotRows('characters',[staleCharacter],{base:{sort:'release'}}),[anastasya,staleCharacter]);
  assert.deepEqual(mergePilotRows('characters',[staleCharacter],{base:{sort:'release'},offset:24}),[staleCharacter]);
});
test('filters and stable ID deduplication apply to pilot records', () => {
  assert.equal(pilotMatches(anastasya,{region:'Snezhnaya'},[['element',['Cryo']],['weapon',['Bow']],['rarity',['5']]]),true);
  assert.deepEqual(mergePilotRows('characters',[],{base:{query:'Anastasya'},groups:[['weapon',['Sword']]]}),[]);
  assert.deepEqual(mergePilotRows('artifacts',[],{base:{effect:'cryo'},groups:[['rarity',['4']]]}),[epochal]);
  assert.deepEqual(mergePilotRows('artifacts',[],{base:{effect:'hydro'}}),[]);
  assert.equal(mergePilotRows('characters',[{...anastasya,id:10000149}],{}).length,1);
  assert.deepEqual(pilotWithSnapshot('characters',[{...anastasya,id:10000149},staleCharacter]),[anastasya,staleCharacter]);
  assert.equal(pilotItem('artifacts','14001'),undefined);
  assert.deepEqual(epochal.detail.bonuses.map(x=>x.pieces),[2,4]);
  assert.equal(anastasya.detail.talents,undefined);
});
test('upstream compare flags gaps and differences by ID and does not rewrite records', () => {
  const old={characters:()=>[staleCharacter],artifacts:()=>[{id:14001}]};
  assert.deepEqual(comparePilot(old).map(x=>x.status),['missing-upstream','missing-upstream']);
  const newer={
    characters:()=>[{id:10000149,name:'Anastasya',title:'Frostcrown Revival',rarity:5,elementText:'Cryo',weaponText:'Sword',region:'Snezhnaya'}],
    artifacts:()=>[{id:15049,name:'Epochal Advent',rarityList:[5,4],effect2Pc:'ATK +18%.'}],
  };
  const [char,set]=comparePilot(newer);
  assert.deepEqual(char.differences,[{field:'weapon',leyra:'Bow',upstream:'Sword'}]);
  assert.equal(set.status,'review-effects');
  assert.equal(set.review[1].upstream,null);
  assert.equal(anastasya.weapon,'Bow');
});
