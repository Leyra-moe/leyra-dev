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

test('Leyra profiles show a validated public UID and preserve hidden links', () => {
  const fixture = {displayName:'Fixture', username:'fixture', public:true, showAccounts:true,
    accounts:[{id:'p-test',name:'Fixture alt',uid:'799999991',uidLastFour:'9991',primary:true}]};
  assert.ok(userProfile(fixture).includes('<dt>UID</dt><dd>799999991</dd>'));
  const unknown = userProfile({...fixture,accounts:[{...fixture.accounts[0],uid:null}]});
  assert.ok(unknown.includes('<dt>UID</dt><dd>—</dd>'));
  assert.doesNotMatch(unknown, /XXXXX|9991/);
  assert.doesNotMatch(userProfile({...fixture,showAccounts:false}), /799999991/);
});
