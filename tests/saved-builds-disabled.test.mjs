import test from 'node:test';
import assert from 'node:assert/strict';
import { userProfile } from '../js/user-profile.mjs';
test('disabled snapshots do not appear in featured cards, but current builds still do', () => {
  const featured = [
    {id:'s-test',kind:'Saved',name:'Old snapshot',public:true},
    {id:'b-test',kind:'Current',name:'Current showcase build',public:true},
  ];
  const profile = {displayName:'Player',public:true,featured};
  const page = userProfile(profile,null,{savedBuilds:false});
  assert.doesNotMatch(page,/Old snapshot|#saved\//);
  assert.match(page,/Current showcase build/);
  assert.match(page,/#builds\/b-test/);
  assert.equal(featured.length,2);
});
