import assert from 'node:assert/strict';
import test from 'node:test';
import { userProfile, profileShowcaseBuilds } from '../js/user-profile.mjs';

const p = {id:'p-'+'a'.repeat(32),name:'Example',uid:'742000001'};
test('linked public profiles get the real Showcase strip instead of Teyvat Overview', () => {
  const html = userProfile({displayName:'Traveler',public:true,showAccounts:true,accounts:[p]});
  assert.match(html,/data-profile-showcase=.*Genshin Showcase/s);
  assert.doesNotMatch(html,/Teyvat Overview/);
  const guest = userProfile({displayName:'Traveler',public:true,showAccounts:false,accounts:[p]});
  assert.doesNotMatch(guest,/data-profile-showcase|742000001|Genshin Showcase/);
  const unlinked = userProfile({displayName:'Traveler',public:true,isOwner:true,accounts:[]});
  assert.match(unlinked,/Link UID/);
  assert.doesNotMatch(unlinked,/data-profile-showcase/);
});
test('private and unknown builds cannot become embedded album choices', () => {
  const entries = [{id:'b-'+'a'.repeat(32),current:true}, {id:'b-'+'b'.repeat(32),current:false},
    {id:'b-'+'c'.repeat(32),current:false,archivePrivate:true}, {id:'b-'+'d'.repeat(32)}, {id:'invalid',current:true}];
  assert.deepEqual(profileShowcaseBuilds({showcase:entries}),entries.slice(0,2));
});
