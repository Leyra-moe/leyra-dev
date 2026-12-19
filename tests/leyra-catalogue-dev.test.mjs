import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Dev database, collection and achievement data load exclusively from local Leyra assets', async () => {
  const calls=[];
  const old=globalThis.fetch;
  globalThis.fetch=async href=>{
    const location=new URL(href);
    assert.equal(location.protocol,'file:');
    calls.push(location.pathname);
    return new Response(await readFile(location));
  };
  try {
    const {leyraRows,leyraGameDetail,matchesLeyraRow}=await import('../js/leyra-catalogue-preview.mjs');
    const {publishedCatalogue}=await import('../js/collection-catalogue.mjs');
    const {loadAchievementCatalogue}=await import('../js/achievement-data.mjs');
    const [characters,weapons,artifacts]=await Promise.all(
      ['characters','weapons','artifacts'].map(leyraRows));
    assert.deepEqual([characters.length,weapons.length,artifacts.length],[156,259,65]);
    assert.equal(calls.filter(x=>x.endsWith('/leyra-catalogue-preview.json')).length,1);
    assert(characters.some(x=>x.name==='Anastasya' && matchesLeyraRow(x,{query:'10000149'},[['element',['Cryo']]])));
    assert(weapons.some(x=>matchesLeyraRow(x,{query:'Silverdawn',secondary:x.secondary})));
    assert(artifacts.some(x=>x.name==='Epochal Advent' && matchesLeyraRow(x,{effect:'stellar'})));
    assert.equal((await publishedCatalogue('weapons')).length,259);
    for(const [kind,id] of [['characters','10000149'],['characters','10000147'],['characters','10000005-504'],
                             ['weapons','15517'],['weapons','12517'],['weapons','12438'],
                             ['artifacts','15049'],['artifacts','15050']]){
      const row=await leyraGameDetail(kind,id);
      assert.equal(row?.item.id,id);
      assert(row.item.detail && !row.staticUnavailable);
    }
    const traveller=await leyraGameDetail('characters','10000005-504');
    assert.equal(traveller.item.detail.constellations.length,6);
    assert(traveller.item.detail.talents.length>2);
    const [first,second]=await Promise.all([loadAchievementCatalogue(),loadAchievementCatalogue()]);
    assert.equal(first,second);
    assert.equal(first.achievements.length,1924);
    assert(first.achievements.some(x=>x.id==='81757'&&x.version==='7.3'));
    assert.equal(calls.filter(x=>x.endsWith('/achievements-en.json.gz')).length,1);
  } finally {globalThis.fetch=old;}
});
