import test from 'node:test';
import assert from 'node:assert/strict';
import { accountBadges, userProfile } from '../js/user-profile.mjs';

test('Beta is a separate persistent badge, including on Supporter and staff profiles', () => {
  assert.match(accountBadges({role:'Supporter', betaTester:true}), />Supporter<.*>Beta</);
  assert.match(accountBadges({role:'Owner', betaTester:true}), />Owner<.*>Beta</);
  assert.match(accountBadges({role:'Member', betaTester:true}), />Member<.*>Beta</);
  assert.doesNotMatch(accountBadges({role:'Member', betaTester:'true'}), /badge--beta/);
  assert.doesNotMatch(accountBadges({role:'<script>'}), /<script>/);
  assert.match(userProfile({displayName:'Fixture', username:'fixture', role:'Supporter', betaTester:true, public:true}), /leyra-badge--beta/);
});
