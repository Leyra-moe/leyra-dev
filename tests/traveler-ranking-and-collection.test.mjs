import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScorePage, characterBuildScoreLink } from '../js/build-score.mjs';
import { readCollectionTraveler, travelerShowcaseRow } from '../js/collection-traveler-showcase.mjs';

test('both Cryo forms share the ranking route and split portrait in both modes', () => {
  const links = [
    characterBuildScoreLink('Aether','Cryo','c-10000005-505'),
    characterBuildScoreLink('Lumine','Cryo','c-10000007-705'),
  ];
  assert.equal(links[0],links[1]);
  assert.match(links[0], /Cryo(?:%20|\+)Traveler/);
  assert.notEqual(characterBuildScoreLink('Lumine','Pyro','c-10000007-702'), links[0]);
  for(const key of ['Cryo Traveler','Cryo Traveler Support']){
    const html = buildScorePage([],key);
    assert.equal((html.match(/data-board-option="Cryo Traveler"/g)??[]).length,2);
    assert.equal((html.match(/ranking-traveler-half--right/g)??[]).length,4);
    assert.match(html,/data-character-aliases="aether lumine"/);
  }
  assert.equal((buildScorePage([], 'Skirk').match(/ranking-switch-portrait ranking-split-portrait/g)??[]).length,0);
});
test('Traveler progression reads only the first matching linked public UID', async () => {
  const primary='p-'+'a'.repeat(32), secondary='p-'+'b'.repeat(32);
  const hits=[];
  const request = async (action, opts) => {
    hits.push([action,opts]);
    if(action==='account')return {owned:[{id:secondary,published:true},{id:primary,published:true,primary:true}]};
    if(action==='profile')return {showcase:[{id:'b-traveler',name:'Lumine'},{id:'b-other',name:'Amber'}]};
    return {playerId:primary,characterId:'c-10000007-705',level:80,constellations:3,
      talents:[['Attack',6],['Skill',8],['Burst',9]],weapon:{itemId:'123',name:'Sword',level:70,refinement:2}};
  };
  const rows=await readCollectionTraveler(request,()=>true);
  assert.equal(rows.length,1);
  assert.deepEqual(rows[0].talents,{normal:6,skill:8,burst:9});
  assert.equal(rows[0].level,80);
  assert.equal(rows[0].constellation,3);
  assert.equal(rows[0].element,'Cryo');
  assert.deepEqual(hits.map(([action,opts])=>[action,opts.id]),[['account',undefined],['profile',primary],['build','b-traveler']]);
  assert.equal(await readCollectionTraveler(request,()=>false),null);
  assert.equal(travelerShowcaseRow({characterId:'c-10000021'}),null);
});
