import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { databaseHome, databaseSwitch, connectDatabaseArt, searchDatabaseOverview } from '../js/database-home.mjs';
import { currentRoute, routeHref } from '../js/routes.mjs';

const data=JSON.parse(readFileSync(new URL('../assets/data/leyra-catalogue-preview.json',import.meta.url),'utf8'));

test('Database overview puts search first, keeps three fixed shortcut links and does not change subpage tabs',()=>{
  const html=databaseHome();
  assert.ok(html.indexOf('role="search"') < html.indexOf('Browse categories'));
  assert.ok(!html.includes('Pause artwork'));
  assert.match(html,/<h1 class="database-overview-title">Database<\/h1>/);
  assert.doesNotMatch(html,/database-category-hero/);
  assert.match(html,/<label class="sr-only" for="database-overview-query">/);
  for (const kind of ['characters','weapons','artifacts']) assert.ok(html.includes('href="#'+kind+'"'));
  assert.match(databaseSwitch('characters'),/aria-current/);
  assert.match(databaseHome(true),/aria-hidden="true" inert/);
});

test('Database overview matches real local character, weapon and artifact data',()=>{
  for (const [query,kind,id] of [['  daníca  ','characters','10000147'],['silverdawn','weapons','15517'],['epochal advent','artifacts','15049']]) {
    const matches=searchDatabaseOverview(data.groups,query);
    assert.equal(matches[0].key,kind);
    assert.equal(matches[0].items[0].id,id);
  }
  assert.deepEqual(searchDatabaseOverview(data.groups,'xyzzy-not-a-result'),[]);
  assert.equal(searchDatabaseOverview(data.groups,'lumine')[0].items[0].id,'10000007');
  assert.equal(searchDatabaseOverview(data.groups,'traveler')[0].items[0].id,'10000005');
});

test('Database search exposes correct detail URLs and versioned new entries',async ()=>{
  const input=new EventTarget();
  input.value='Danica';
  const form=new EventTarget();
  form.querySelector=()=>input;
  const results={};
  const status={};
  const fresh={};
  const root={querySelector:s=>({
    '.database-overview-search':form,'.database-overview-results':results,
    '.database-overview-status':status,'.database-overview-new':fresh
  })[s]};
  const cleanup=connectDatabaseArt(root,()=>true,async()=>data);
  await Promise.resolve();
  const liveLocation=new URL('https://leyra-moe.github.io/leyra-dev/database');
  const previous=globalThis.location;
  try {
    globalThis.location=liveLocation;
    for(const [query,hash,href] of [
      ['Danica','#characters/c-10000147','/leyra-dev/database/characters/c-10000147'],
      ['Silverdawn','#weapons/15517','/leyra-dev/database/weapons/15517'],
      ['Epochal Advent','#artifacts/15049','/leyra-dev/database/artifacts/15049'],
    ]) {
      input.value=query;
      input.dispatchEvent(new Event('input'));
      assert.equal(results.hidden,false);
      assert.ok(results.innerHTML.includes('href="'+hash+'"'));
      assert.equal(routeHref(hash),href);
      assert.equal(currentRoute(new URL(href,liveLocation),true),hash);
    }
    assert.ok(fresh.innerHTML.includes('New in '+data.version));
    input.value='not-in-catalogue';
    input.dispatchEvent(new Event('input'));
    assert.equal(results.hidden,true);
    assert.match(status.textContent,/No matches/);
  } finally { globalThis.location=previous; cleanup(); }
});
