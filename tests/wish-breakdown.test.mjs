import test from 'node:test';
import assert from 'node:assert/strict';
import { wishBreakdown, wishGapTone } from '../js/wish-breakdown.mjs';
const pull = (id,rank,name,itemId=null) => ({id:String(id),rank,name,itemId});
test('rates, character/weapon classification, and recorded gaps use only the provided banner',()=>{
  const results=wishBreakdown([
    pull(1,5,'Raiden Shogun'),pull(2,3,'Slingshot'),
    pull(3,4,'Bennett'),pull(4,4,'Lance de Favonius','13401'),
    pull(5,5,'Raiden Shogun'),pull(6,4,'Unrecognised'),
  ]);
  assert.equal(results.total,6);
  assert.deepEqual(results.five,{count:2,share:100/3,average:4});
  assert.equal(results.four.average,1.5);
  assert.equal(results.characters.count,1);
  assert.equal(results.weapons.count,1);
  assert.equal(results.unknownFour,1);
  assert.equal(results.weapons.average,1);
  assert.equal(results.gaps.get('1'),null);
  assert.deepEqual(results.latest.map(({pull,gap})=>[pull.id,gap]),[['5',4],['1',null]]);
});
test('unknown rarities conservatively break gap calculations for both rarities',()=>{
  const result=wishBreakdown([pull(1,5,'Raiden Shogun'),pull(2,4,'Bennett'),pull(3,null,'Unknown'),
    pull(4,4,'Bennett'),pull(5,5,'Raiden Shogun'),pull(6,5,'Raiden Shogun')]);
  assert.equal(result.unknown,1);
  assert.equal(result.gaps.get('4'),null);
  assert.equal(result.gaps.get('5'),null);
  assert.equal(result.gaps.get('6'),1);
  assert.equal(result.four.average,null);
  assert.deepEqual(wishBreakdown([]).five,{count:0,share:0,average:null});
});
test('early, middle, late and high colours respect banner and rarity',()=>{
  assert.deepEqual([25,55,70,80].map(n=>wishGapTone(n,5,'301')),['early','middle','late','high']);
  assert.equal(wishGapTone(65,5,'302'),'high');
  assert.equal(wishGapTone(7,4,'301'),'late');
  assert.equal(wishGapTone(null,5,'301'),'unknown');
});

test('retains all recorded five-star drops in newest-first order',()=>{
  const results=wishBreakdown(Array.from({length:36},(_,i)=>pull(i+1,i%2===0 ? 5 : 4,'Example')));
  assert.equal(results.five.count,18);
  assert.deepEqual(results.latest.map(({pull})=>Number(pull.id)),Array.from({length:18},(_,i)=>35-2*i));
  assert.equal(results.latest.at(-1).gap,null);
});

test('past impossible five-star gaps are not reported or included in the average',()=>{
  const result = wishBreakdown([pull(1,5,'One'),...Array.from({length:114},(_,i)=>pull(i+2,3,'Common')),
    pull(116,5,'Two'),pull(117,5,'Three')],'301');
  assert.equal(result.five.count,3);
  assert.equal(result.five.average,1);
  assert.deepEqual([...result.invalidFiveGaps],['116']);
  assert.equal(result.gaps.get('116'),null);
  assert.equal(result.gaps.get('117'),1);
  const exactly = (banner, gap) => wishBreakdown([pull(1,5,'One'),...Array.from({length:gap-1},(_,i)=>pull(i+2,3,'Common')),pull(gap+1,5,'Two')],banner);
  assert.equal(exactly('302',80).five.average,80);
  assert.equal(exactly('302',81).five.average,null);
});
