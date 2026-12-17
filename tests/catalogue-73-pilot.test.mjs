import assert from 'node:assert/strict';
import test from 'node:test';
import { mergePilotRows, pilotItem, pilotMatches, pilotWithSnapshot, requiresRemoteCatalogue } from '../js/catalogue-73-pilot.mjs';
import { comparePilot } from '../scripts/compare-catalogue-pilot.mjs';

const anastasya=pilotItem('characters','10000149'), epochal=pilotItem('artifacts','15049');
const staleCharacter={id:10000021,name:'Amber',rarity:4};
test('stale but healthy API cannot hide a local pilot search result', () => {
  assert.deepEqual(mergePilotRows('characters',[],{base:{query:'Tsaritsa',sort:'name'}}),[anastasya]);
  assert.deepEqual(mergePilotRows('artifacts',[],{base:{query:'15049',sort:'name'}}),[epochal]);
  assert.deepEqual(mergePilotRows('characters',[staleCharacter],{base:{sort:'release'}}),[anastasya,pilotItem('characters','10000147'),staleCharacter]);
  assert.deepEqual(mergePilotRows('characters',[staleCharacter],{base:{sort:'release'},offset:24}),[staleCharacter]);
});
test('filters and stable ID deduplication apply to pilot records', () => {
  assert.equal(pilotMatches(anastasya,{region:'Snezhnaya'},[['element',['Cryo']],['weapon',['Bow']],['rarity',['5']]]),true);
  assert.deepEqual(mergePilotRows('characters',[],{base:{query:'Anastasya'},groups:[['weapon',['Sword']]]}),[]);
  assert.deepEqual(mergePilotRows('artifacts',[],{base:{effect:'cryo'},groups:[['rarity',['4']]]}),[epochal]);
  assert.deepEqual(mergePilotRows('artifacts',[],{base:{effect:'hydro'}}),[]);
  assert.equal(mergePilotRows('characters',[{...anastasya,id:10000149}],{base:{query:'Anastasya'}}).length,1);
  assert.deepEqual(pilotWithSnapshot('characters',[{...anastasya,id:10000149},staleCharacter]),[anastasya,pilotItem('characters','10000147'),staleCharacter]);
  assert.equal(pilotItem('artifacts','14001'),undefined);
  assert.deepEqual(epochal.detail.bonuses.map(x=>x.pieces),[2,4]);
  assert.equal(anastasya.detail.talents,undefined);
});
test('upstream compare flags gaps and differences by ID and does not rewrite records', () => {
  const old={characters:()=>[staleCharacter],weapons:()=>[{id:123}],artifacts:()=>[{id:14001}]};
  assert.deepEqual(comparePilot(old).map(x=>x.status),Array(7).fill('missing-upstream'));
  const newer={
    characters:()=>[{id:10000149,name:'Anastasya',title:'Frostcrown Revival',rarity:5,elementText:'Cryo',weaponText:'Sword',region:'Snezhnaya'}],
    weapons:()=>[{id:15517,name:'Silverdawn',rarity:5,weaponText:'Bow'}],
    artifacts:()=>[{id:15049,name:'Epochal Advent',rarityList:[5,4],effect2Pc:'ATK +18%.'}],
  };
  const results=comparePilot(newer);
  const char=results.find(entry=>entry.id==='10000149'),set=results.find(entry=>entry.id==='15049');
  assert.deepEqual(char.differences,[{field:'weapon',leyra:'Bow',upstream:'Sword'}]);
  assert.equal(set.status,'review-effects');
  assert.equal(set.review[1].upstream,null);
  assert.equal(anastasya.weapon,'Bow');
});

test('all seven verified patch entries can be searched without the catalogue API', () => {
  for(const [category,id,name] of [
    ['characters','10000149','Anastasya'], ['characters','10000147','Danica'],
    ['weapons','15517','Silverdawn'], ['weapons','12517','Torrents of Spring'], ['weapons','12438','Blazing Lionfang'],
    ['artifacts','15049','Epochal Advent'], ['artifacts','15050','Empyrean Sojourn'],
  ]){
    const row=pilotItem(category,id);
    assert.equal(row.name,name);
    assert.equal(mergePilotRows(category,[],{base:{query:name}})[0],row);
    assert.ok(pilotMatches(row,{query:id}));
    assert.ok(pilotWithSnapshot(category,[]).includes(row));
  }
  assert.match(pilotItem('weapons','12438').detail.sources[0],/event starts December 31, 2026/);
  assert.match(pilotItem('artifacts','15050').detail.bonuses[1].description,/25%/);
});
test('default archive browsing uses its snapshot while advanced searches may consult the API', () => {
  assert.equal(requiresRemoteCatalogue('weapons',{sort:'release'}),false);
  assert.equal(requiresRemoteCatalogue('characters',{region:'Snezhnaya'}),false);
  assert.equal(requiresRemoteCatalogue('weapons',{sort:'attack'}),true);
  assert.equal(requiresRemoteCatalogue('weapons',{secondary:'CRIT DMG'}),true);
  assert.equal(requiresRemoteCatalogue('artifacts',{effect:'cryo'}),true);
});
