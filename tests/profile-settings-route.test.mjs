import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { profileSettingsContent } from '../js/settings.mjs';
import { settingsHeader, settingsSwitch } from '../js/settings-switch.mjs';

test('The Account tab contains Profile Settings, with the editor limited to an available profile', () => {
  assert.match(settingsSwitch('account'), /href="#settings\/account" data-settings-tab="account" aria-current="page"/);
  assert.match(settingsHeader('account'), /Account/);
  const own = profileSettingsContent({username:'sample', displayName:'Sample profile', featured:[]});
  for (const id of ['user-editor','favorite-characters-settings']) assert.ok(own.includes('id="' + id + '"'));
  assert.doesNotMatch(own,/featured-team-form|Featured Team/);
  assert.doesNotMatch(profileSettingsContent({},true),/data-settings-profile-editor/);
});

test('public profile controls target Settings and the retired Dev URL redirects', () => {
  const source = readFileSync(new URL('../js/user-profile.mjs',import.meta.url), 'utf8');
  assert.match(source, /href="#settings\/account\?section=profile">Edit profile/);
  assert.doesNotMatch(source, /Manage Builds|Featured Builds/);
  assert.doesNotMatch(source, /href="#profileedit"/);
  const notFound = readFileSync(new URL('../404.html',import.meta.url),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
  let redirected;
  runInNewContext(notFound,{location:{pathname:'/leyra-dev/profileedit',search:'',replace: path=>{redirected=path;}}});
  assert.equal(redirected,'/leyra-dev/#settings/account?section=profile');
});
