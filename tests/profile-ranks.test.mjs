import test from 'node:test';
import assert from 'node:assert/strict';
import {bestRanks} from '../js/profile-ranks.mjs';

const player = {uid:'700000001', showcase:['A','A','B','C','D','E'].map(name=>({name}))};
const boards = ['A1','A2','B1','C1','D1','E1','F1'].map(slug=>({slug,character:slug[0]}));
test('best percentage per showcased character, three at most',async()=>{
  const seen = [];
  const rows = await bestRanks(player,boards,async(slug,uid)=>{
    seen.push([slug,uid]);
    if(slug==='E1') throw Error();
    const [rank,total] = {A1:[5,100],A2:[8,1000],B1:[1,20],C1:[2,100],D1:[3,100]}[slug];
    return {rank,total};
  },()=>true);
  assert.deepEqual(rows.map(x=>x.slug),['A2','C1','D1']);
  assert.equal(seen.length,6);
  assert.ok(seen.every(([s,u])=>s!=='F1' && u===player.uid));
});
test('ignore missing ranks and stop on navigation',async()=>{
  assert.deepEqual(await bestRanks(player,boards,async()=>({rank:null,total:10}),()=>true),[]);
  let calls=0;
  await bestRanks(player,boards,async()=>{calls++},()=>false);
  assert.equal(calls,0);
});
