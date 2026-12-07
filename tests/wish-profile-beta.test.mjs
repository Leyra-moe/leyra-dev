import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolveIndexedUid } from '../js/uid-profile-route.mjs';
test('Wish profile metadata uses the normal Leyra session and only reads an indexed Showcase',async()=>{
  const text=await readFile(new URL('../js/wish-counter.mjs',import.meta.url),'utf8');
  assert.match(text,/await resolveIndexedUid\(api, uid\)/);
  const app=await readFile(new URL('../js/app.mjs',import.meta.url),'utf8');
  const apiSpecifier=s=>s.match(/from '(\.\/api\.mjs[^']*)'/)?.[1];
  assert.ok(apiSpecifier(app));
  assert.equal(apiSpecifier(text),apiSpecifier(app),'both must use the API instance carrying the session provider');
  const uid='742000012', playerId='p-'+'7'.repeat(32), calls=[];
  const profile=await resolveIndexedUid(async (operation,options)=>{
    calls.push([operation,options]);
    if(operation==='players') return {rows:[{uid,id:playerId}]};
    return {uid,id:playerId,name:'Teyvat Player'};
  },uid);
  assert.equal(profile.name,'Teyvat Player');
  assert.deepEqual(calls,[['players',{query:'0012',offset:0}],['profile',{id:playerId}]]);
});
