import test from 'node:test';
import assert from 'node:assert/strict';
import {playerRanks, rankBuildIcons, rankList, rankTier} from '../js/profile-ranks.mjs';

const player = {uid:'700000001', showcase:['A','A','B','C','D','E'].map(name=>({name}))};
const boards = ['A1','A2','B1','C1','D1','E1','F1'].map(slug=>({slug,character:slug[0]}));
test('every showcased character with a placement, best percentage first',async()=>{
  const seen = [];
  const rows = await playerRanks(player,boards,async(slug,uid)=>{
    seen.push([slug,uid]);
    if(slug==='E1') throw Error();
    const [rank,total] = {A1:[5,100],A2:[8,1000],B1:[1,20],C1:[2,100],D1:[3,100]}[slug];
    return {rank,total};
  },()=>true);
  assert.deepEqual(rows.map(x=>x.slug),['A2','C1','D1','B1']);
  assert.equal(seen.length,6);
  assert.ok(seen.every(([s,u])=>s!=='F1' && u===player.uid));
});
test('ignore missing ranks and stop on navigation',async()=>{
  assert.deepEqual(await playerRanks(player,boards,async()=>({rank:null,total:10}),()=>true),[]);
  let calls=0;
  await playerRanks(player,boards,async()=>{calls++},()=>false);
  assert.equal(calls,0);
});
test('all boards failing is an error, not an empty list',async()=>{
  await assert.rejects(playerRanks(player,boards,async()=>{throw Error();},()=>true),/unavailable/);
});
test('the list numbers the characters and escapes their names',()=>{
  const html = rankList([{character:'<b>',mode:'Melt',element:'Pyro',rank:3,total:1284,buildId:'b-1'}],x=>String(x).replaceAll('<','&lt;'));
  assert.match(html,/Top 1%/);
  assert.match(html,/#3</);
  assert.doesNotMatch(html,/1,284/);
  assert.match(html,/data-rank-open="b-1"/);
  assert.doesNotMatch(html,/<strong><b>/);
  assert.deepEqual([1,5,20,21].map(rankTier),['mythic','legendary','epic','rare']);
});
test('weapon and artifact sets are shown as icons with their names',()=>{
  const piece = setId => ({setId});
  const html = rankBuildIcons({constellations:2,weapon:{name:'Skyward Harp',icon:'https://enka.network/ui/UI_EquipIcon_Bow_Dvalin.png'},
    artifacts:{Flower:piece(15002),Plume:piece(15002),Sands:piece(15002),Goblet:piece(15002),Circlet:piece(15020)},setBonuses:['4-piece · Viridescent Venerer']},String);
  assert.match(html,/alt="Skyward Harp"/);
  assert.match(html,/UI_RelicIcon_15002_4/);
  assert.match(html,/Viridescent Venerer · 4-piece set/);
  assert.doesNotMatch(html,/15020/);
  assert.equal(rankBuildIcons(null,String),'');
});
