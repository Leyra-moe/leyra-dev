import test from 'node:test';
import assert from 'node:assert/strict';
import { rememberShowcase, recentShowcases, recentShowcaseLimit, fillRecentShowcaseUid, removeRecentShowcase, clearRecentShowcases } from '../js/showcase-recent.mjs';

const profile = n => ({id:'p-'+n.toString(16).padStart(32,'0'), name:`Fictional test ${n}`});
const browserStorage = () => {
  const values = new Map();
  return {getItem: key=>values.get(key),setItem: (key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
};

test('Only eight unique successful visits remain, newest first', () => {
  const storage = browserStorage();
  for(let n=1;n<=10;n++) rememberShowcase(profile(n),storage);
  assert.equal(recentShowcases(storage).length,recentShowcaseLimit);
  assert.deepEqual(recentShowcases(storage),Array.from({length:8},(_,n)=>profile(10-n)));
  rememberShowcase(profile(5),storage);
  assert.equal(recentShowcases(storage)[0].id,profile(5).id);
  assert.equal(new Set(recentShowcases(storage).map(row=>row.id)).size,8);
});

test('Only public profile information is kept; demos and unrelated data are not stored', () => {
  const storage=browserStorage();
  rememberShowcase({id:'DEMO-001',name:'Not real'},storage);
  rememberShowcase({...profile(1),uid:'700000000',stats:{abyss:{floor:10}}},storage);
  assert.deepEqual(recentShowcases(storage),[{...profile(1),uid:'700000000'}]);
});

test('History entries can be removed individually or cleared', () => {
  const storage=browserStorage();
  rememberShowcase(profile(1),storage);
  rememberShowcase(profile(2),storage);
  removeRecentShowcase(profile(1).id,storage);
  assert.deepEqual(recentShowcases(storage),[profile(2)]);
  clearRecentShowcases(storage);
  assert.deepEqual(recentShowcases(storage),[]);
});

test('recent UID backfill uses only valid public UIDs and does not recreate cleared cards',()=>{
  const storage=browserStorage();
  rememberShowcase(profile(1),storage);
  assert.equal(fillRecentShowcaseUid(profile(1).id,'XXX1234',storage),false);
  assert.equal(fillRecentShowcaseUid(profile(1).id,'700000001',storage),true);
  rememberShowcase(profile(1),storage);
  assert.equal(recentShowcases(storage)[0].uid,'700000001');
  clearRecentShowcases(storage);
  assert.equal(fillRecentShowcaseUid(profile(1).id,'700000001',storage),false);
});
