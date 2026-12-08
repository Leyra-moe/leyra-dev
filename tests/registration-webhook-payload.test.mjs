import assert from 'node:assert/strict';
import test from 'node:test';
import { isRecentRegistration, publishRegistration, registrationPayload } from '../supabase/functions/_shared/registration-webhook.mjs';

const discordId = '123456789012345678';
const url = `https://discord.com/api/webhooks/${discordId}/${'a'.repeat(60)}`;
const entry = {url,discordId,discordName:'User @everyone',email:'keep-private@example.invalid',uid:'999999999'};

test('a registration message contains only Discord name and ID, without pings', () => {
  const payload = registrationPayload(entry);
  assert.deepEqual(payload.allowed_mentions, { parse:[] });
  assert.deepEqual(payload.embeds[0].fields, [
    {name:'Discord name',value:'User @everyone'}, {name:'Discord ID',value:discordId},
  ]);
  assert.equal(registrationPayload({...entry,discordName:'keep-private@example.invalid'}).embeds[0].fields[0].value,'Unavailable');
  assert.equal(registrationPayload({...entry,url:'https://example.invalid/'}),null);
  assert.equal(isRecentRegistration('2026-01-01T04:30:00Z', Date.parse('2026-01-01T04:30:01Z')),true);
  assert.equal(isRecentRegistration('2026-01-01T04:30:00Z', Date.parse('2026-01-03T04:30:01Z')),false);
});

test('send only an atomic claim to the approved HTTPS webhook, without redirects', async () => {
  const identity = {p_user:'fixture',p_session:'fixture-session'};
  assert.equal(await publishRegistration(async (name,args) => {
    assert.equal(name,'claim_registration_webhook');
    assert.deepEqual(args,identity);
    return entry;
  },identity,async (destination, options)=>{
    assert.equal(destination,url);
    assert.equal(options.redirect,'error');
    assert.equal(options.method,'POST');
    assert.deepEqual(JSON.parse(options.body), registrationPayload(entry));
    return {ok:true};
  }),true);
  let attempted=false;
  assert.equal(await publishRegistration(async ()=>null,identity,async ()=>{attempted=true;}),false);
  assert.equal(attempted,false);
  assert.equal(await publishRegistration(async ()=>entry,identity,async ()=>{throw Error('test');}),false);
});
