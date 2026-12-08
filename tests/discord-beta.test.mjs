import assert from 'node:assert/strict';
import test from 'node:test';
import { createDiscordBetaGate, verifiedDiscordId } from '../supabase/functions/_shared/discord-beta.mjs';

const member = '100000000000000001', guild = '100000000000000002';
const basic = {betaMode:true,session:true,role:'Member',betaTester:false};

test('reads only a unique Discord identity bound to the verified user', () => {
  const identity = {provider:'discord',user_id:'example-user',id:member};
  const user = {id:'example-user',user_metadata:{provider_id:member}};
  assert.equal(verifiedDiscordId(user),null);
  assert.equal(verifiedDiscordId({...user,identities:[identity]}),member);
  assert.equal(verifiedDiscordId({...user,identities:[{...identity,user_id:'other'}]}),null);
  assert.equal(verifiedDiscordId({...user,identities:[identity,{...identity,id:guild}]}),null);
});

test('accepts a confirmed member only; caches briefly and handles membership removal', async () => {
  let now=0, calls=0, status=200;
  const gate = createDiscordBetaGate({enabled:'true',guildId:guild,token:'fake-token',now:()=>now,fetcher:async (url,options)=>{
    assert.equal(url,`https://discord.com/api/v10/guilds/${guild}/members/${member}`);
    assert.equal(options.headers.Authorization,'Bot fake-token');
    assert.equal(options.redirect,'error');
    calls++;
    return Response.json({user:{id:member}}, {status});
  }});
  assert.equal((await gate(basic,member)).betaTester,true);
  assert.equal((await gate(basic,member)).betaTester,true);
  assert.equal(calls,1);
  now=60_001;
  status=404;
  assert.equal(await gate(basic,member),basic);
  assert.equal(calls,2);
});

test('does not alter staff, manual Beta, suspended, open or anonymous access', async () => {
  let calls=0;
  const cfg = {enabled:'true',guildId:guild,token:'fake-token',fetcher:async ()=>{calls++;throw Error('offline');}};
  const gate=createDiscordBetaGate(cfg);
  for (const extra of [{betaTester:true},{role:'Owner'},{role:'Developer'},{suspended:true},
      {maintenance:true},{betaMode:false},{session:false},{role:null}]) {
    const state={...basic,...extra};
    assert.equal(await gate(state,member),state);
  }
  assert.equal(await createDiscordBetaGate({...cfg,enabled:'false'})(basic,member),basic);
  assert.equal(calls,0);
  assert.equal(await gate(basic,member),basic);
  assert.equal(calls,1);
});

test('rejects an incorrect response identity and pending members', async () => {
  for (const body of [{user:{id:guild}}, {user:{id:member},pending:true}, {user:{id:member,bot:true}}]) {
    const gate=createDiscordBetaGate({enabled:'true',guildId:guild,token:'fake-token',fetcher:async ()=>Response.json(body)});
    assert.equal(await gate(basic,member),basic);
  }
});
