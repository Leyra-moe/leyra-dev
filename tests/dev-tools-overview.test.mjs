import test from 'node:test';
import assert from 'node:assert/strict';
import { progressHome, collectionLive, wishLive } from '../js/progress-home.mjs';
import { emptyCollection } from '../js/collection-data.mjs';
import { pageMetadata } from '../js/public-page-meta.mjs';
import { databaseCategoryHero } from '../js/database-category-hero.mjs';

test('Tools shows all four primary cards without a secondary section', () => {
  const html = progressHome();
  assert.match(html, /<h1>Tools<\/h1>/);
  assert.match(html, /href="#tools\/wish"[\s\S]*href="#my-collection"[\s\S]*href="#achievements"[\s\S]*href="#tools\/calculator"/);
  assert.doesNotMatch(html, /More tools|progress-hub-compact|progress-hub-secondary/);
  assert.equal((html.match(/progress-hub-summary/g) ?? []).length, 4);
  assert.match(html, /<h2>Wish Tracker<\/h2>/);
  assert.equal((html.match(/<a /g) ?? []).length, 4);
  assert.doesNotMatch(html, /Back to Home|database-category-hero/);
  const placeholder = progressHome(true);
  assert.match(placeholder, /aria-hidden="true" inert/);
  assert.doesNotMatch(placeholder, /<a /);
});

test('Wish Tracker keeps the existing route and matching visible page title', () => {
  assert.equal(pageMetadata('/progress/wish').title,'Leyra | Wish Tracker');
  assert.match(databaseCategoryHero('wish'),/<h1>Wish Tracker<\/h1>/);
});

test('Collection switches between selected/primary UID and explicit browser scope', async () => {
  const owner='test-owner', primary='p-'+'a'.repeat(32), second='p-'+'b'.repeat(32);
  const collection=characters=>({...emptyCollection(),characters});
  const byKey=new Map([
    ['leyra.collection.v1:'+owner+'/'+second,JSON.stringify({collection:collection({'c-10000002':{owned:true}}),showcase:[]})],
    ['leyra.collection.v1:'+owner+'/'+primary,JSON.stringify({collection:collection({'c-10000002':{owned:true},'c-10000003':{owned:true,level:90}}),showcase:[]})],
    ['leyra.collection.v1', JSON.stringify(collection({}))],
  ]);
  const storage={getItem:key=>byKey.get(key)??null};
  const loadLinked=read=>read(async()=>({owned:[
    {id:second,lastFour:'4321'}, {id:primary,primary:true,lastFour:'1234'},
  ]}),()=>true);
  const options={userId:owner,loadLinked,storage,loadCatalogue:async()=>[{id:10000005},{id:10000002},{id:10000003}]};
  const result=await collectionLive(options);
  assert.equal(result.badge,'UID ••••1234');
  assert.match(result.html,/3<small> \/ 3 characters/);
  byKey.set('leyra.collection.active.v1:'+owner,second);
  assert.equal((await collectionLive(options)).badge,'UID ••••4321');
  byKey.set('leyra.collection.active.v1:'+owner,'');
  assert.equal((await collectionLive(options)).badge,'Browser collection');
  assert.equal((await collectionLive({...options,userId:null,loadLinked:()=>assert.fail('guest requested accounts')})).badge,'Browser collection');
});

test('Wish summary retains local counts and offers an import prompt without history', async () => {
  const empty=await wishLive({loadHistory:async()=>({document:{accounts:[]}})});
  assert.match(empty.html,/Import wishes/);
  const saved=await wishLive({loadHistory:async()=>({document:{accounts:[{uid:'123456789',pulls:[{rank:5}]}]}}),
    summarizeBanner:(_account,banner)=>({fiveStatus:{count:banner==='301'?2:0,kind:'known'}})});
  assert.equal(saved.badge,'UID 123456789');
  assert.match(saved.html,/1<small> wishes<\/small>/);
  assert.match(saved.html,/Character[\s\S]*<b>2<small>\/90<\/small>/);
});
