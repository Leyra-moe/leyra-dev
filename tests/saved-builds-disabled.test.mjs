import test from 'node:test';
import assert from 'node:assert/strict';
import { userProfile } from '../js/user-profile.mjs';

// Builds live on the Showcase; the Leyra profile page no longer embeds build cards.
test('the profile page shows no featured build cards', () => {
  const featured = [
    {id:'s-test',kind:'Saved',name:'Old snapshot',public:true},
    {id:'b-test',kind:'Current',name:'Current showcase build',public:true},
  ];
  const page = userProfile({displayName:'Player',public:true,featured,role:'Member'},null);
  assert.doesNotMatch(page,/Featured Builds|Old snapshot|Current showcase build|#saved\/|#builds\//);
  assert.match(page,/<h1>Player<\/h1>/);
  assert.equal(featured.length,2);
});
