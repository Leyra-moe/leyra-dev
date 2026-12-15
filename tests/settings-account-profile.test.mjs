import test from 'node:test';
import assert from 'node:assert/strict';
import { connectLeyraAccountProfile, leyraAccountProfile, profilePatch } from '../js/settings-account-profile.mjs';

test('Account shows the Leyra editor only for an available signed-in account and escapes profile content', () => {
  const profile = {username:'demo',displayName:'<Tester>',bio:'</textarea><p>test</p>'};
  assert.doesNotMatch(leyraAccountProfile(profile,{guest:true}), /data-settings-profile-form/);
  assert.doesNotMatch(leyraAccountProfile({}), /data-settings-profile-form/);
  const html = leyraAccountProfile(profile);
  assert.match(html,/value="&lt;Tester&gt;"/);
  assert.match(html,/&lt;\/textarea&gt;/);
  // #settings/profile is the short alias that opens Account with the profile section.
  assert.match(html,/href="#settings\/profile"/);
});

test('quick edit only sets display name and bio, leaves the handle and artwork unchanged', () => {
  const profile={username:'test-handle',banner:'old'};
  assert.deepEqual(profilePatch(profile,' New Name ',' Bio '),{category:'profile',username:'test-handle',displayName:'New Name',bio:'Bio'});
  assert.throws(()=>profilePatch(profile,'  ',''),/display name/);
});

test('submitting Account calls the profile save and prevents saving after an account switch', async () => {
  const profile = {username:'demo'};
  const input = {value:'Old'}, bio = {value:'Original'}, button = {disabled:true}, status = {};
  const form = {elements:{displayName:input,bio},isConnected:true,addEventListener(_,run){this.input=run;},
    querySelector(selector){return selector.startsWith('button') ? button : status;}};
  const calls = [], dirty = [];
  let activeOwner='test-owner';
  connectLeyraAccountProfile({querySelector:()=>form},profile,(...args)=>{calls.push(args);},value=>dirty.push(value),()=>activeOwner);
  input.value=' New ';form.input();
  assert.equal(button.disabled,false);
  await form.onsubmit({preventDefault(){}});
  assert.deepEqual(calls,[['patch',{category:'profile',username:'demo',displayName:'New',bio:'Original'}]]);
  assert.equal(input.value,'New');
  assert.equal(dirty.at(-1),false);
  assert.equal(status.textContent,'Leyra profile saved.');
  input.value='Another name';form.input();
  activeOwner='other-owner';
  await form.onsubmit({preventDefault(){}});
  assert.equal(calls.length,1);
});
