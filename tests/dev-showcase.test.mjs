import test from 'node:test';
import assert from 'node:assert/strict';
import { directoryProfiles, openDevShowcaseUid } from '../js/dev-showcase.mjs';

test('a submitted UID uses the normal import on the isolated Dev site', async () => {
  const calls=[];
  const api=async (...args)=>{calls.push(args);return {id:'p-test'};};
  await openDevShowcaseUid(api,'700000001',new URL('https://leyra-org.github.io/leyra-dev/showcase'));
  assert.deepEqual(calls,[['import',{uid:'700000001'}]]);
});
test('a different host never enters the Dev import flow', async () => {
  const calls=[];
  const api=async (action)=>{calls.push(action);return {rows:[]};};
  await openDevShowcaseUid(api,'700000001',new URL('https://leyra.org/showcase'));
  assert.deepEqual(calls,['players']);
});
test('only the known ranking fixture IDs are filtered out of Showcase', () => {
  const real={id:'p-abc',name:'Test · real user name'};
  const fixture={id:'p-30ace597b089858fb0f061655267eb95'};
  assert.deepEqual(directoryProfiles([real,fixture]),[real]);
});
