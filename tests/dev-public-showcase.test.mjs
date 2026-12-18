import test from 'node:test';
import assert from 'node:assert/strict';
import { isDemoShowcaseUid, readPublicDevShowcase } from '../js/dev-public-showcase.mjs';

const id='p-1234567890abcdef1234567890abcdef';
test('real Showcase reads omit credentials and do not forward private options', async () => {
  let payload;
  const response = await readPublicDevShowcase('profile',{id,includePrivate:true,token:'demo'},async (url,req)=>{
    assert.equal(url,'https://api.leyra.org/functions/v1/leyra');
    assert.equal(req.credentials,'omit');
    assert.equal(Object.keys(req.headers).length,1);
    payload=JSON.parse(req.body);
    return Response.json({id,uid:'123456789',showcase:[]});
  });
  assert.deepEqual(payload,{action:'profile',id});
  assert.equal(response.devPublicReadOnly,true);
  assert.equal(isDemoShowcaseUid('700000001'),true);
});

test('bad actions, demo identifiers and empty queries never contact the live reader',async()=>{
  let calls=0;
  const fetcher=()=>{calls++;return Promise.reject(new Error('unexpected network'));};
  await assert.rejects(readPublicDevShowcase('import',{uid:'123456789'},fetcher),/Unsupported/);
  await assert.rejects(readPublicDevShowcase('profile',{id:'p-00000000000000000000000000000001'},fetcher),/Unsupported/);
  assert.deepEqual(await readPublicDevShowcase('players',{query:''},fetcher),{rows:[],hasMore:false});
  assert.equal(calls,0);
});
