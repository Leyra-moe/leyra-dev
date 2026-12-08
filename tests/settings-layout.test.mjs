import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paintSettingsSwitch, settingsEntryRoute, settingsCategories, settingsHeader, settingsSwitch } from '../js/settings-switch.mjs';
import { pageSkeleton } from '../js/skeleton.mjs';
import { backupSettings } from '../js/settings-backup.mjs';

test('settings has five distinct keyboard-accessible routes including Data', () => {
  assert.equal(Object.keys(settingsCategories)[0], 'account');
  assert.match(settingsSwitch(), /data-settings-tab="account" aria-current="page"/);
  const tabs = settingsSwitch('data');
  assert.match(tabs, /<aside class="console-sidebar settings-sidebar-panel"/);
  assert.match(tabs, /<details class="console-menu"><summary>/);
  assert.match(tabs, /<nav class="console-nav"/);
  assert.equal((tabs.match(/href="#settings\//g) ?? []).length,10);
  assert.match(tabs, /href="#settings\/data" data-settings-tab="data" aria-current="page"/);
  assert.equal((tabs.match(/aria-current="page"/g) ?? []).length,2);
});
test('all Settings routes have matching themed loading layouts for guests and members', () => {
  for (const key of Object.keys(settingsCategories)) {
    assert.match(settingsHeader(key), /id="settings-heading"/);
    for (const settingsGuest of [true,false]) {
      const skeleton = pageSkeleton('settings-layout',{settingsTab:key,settingsGuest});
      assert.ok(skeleton.includes(`data-settings-tone="${key}"`));
      assert.ok(skeleton.includes(`data-settings-tab="${key}" aria-current="page"`));
      assert.equal(skeleton.includes('Export JSON'),key === 'data');
    }
  }
});
test('Data keeps the export, import and privacy guidance together', () => {
  const view = backupSettings();
  assert.match(view, /data-leyra-export/);
  assert.match(view, /data-leyra-import/);
  assert.match(view, /Genshin UIDs/);
});


test('switching a Settings section updates both menus and closes the mobile list', () => {
  function item(name) {
    return {dataset:{settingsTab:name}, setAttribute(k,v){this[k]=v;}, removeAttribute(k){delete this[k];}};
  }
  const a = item('account'), d = item('data');
  const summary={focus(){this.focused=true;}}, text={}, icon={};
  const menu={open:true,contains:()=>true,querySelector(selector){return selector==='summary' ? summary : selector.includes('icon') ? icon : text;}};
  paintSettingsSwitch({querySelectorAll:()=>[a,d],querySelector:()=>menu,ownerDocument:{activeElement:a}},'data');
  assert.equal(a['aria-current'],undefined);
  assert.equal(d['aria-current'],'page');
  assert.equal(text.textContent,'Data');
  assert.match(icon.innerHTML,/<svg/);
  assert.equal(menu.open,false);
  assert.equal(summary.focused,true);
});


test('Appearance no longer offers the header name switch and signed-in navigation ignores old settings', () => {
  const appearance = pageSkeleton('settings-layout', {settingsTab:'appearance'});
  assert.match(appearance, /Reduce motion/);
  assert.doesNotMatch(appearance, /Show my Leyra display name/);
  const menu = readFileSync(new URL('../js/account-menu.mjs', import.meta.url), 'utf8');
  assert.match(menu, /displayName\?\.trim\(\) \|\| discordName/);
  assert.doesNotMatch(menu, /leyra_show_header_name/);
});

test('general Settings and legacy editor links land in the combined Account tab',()=>{
  assert.equal(settingsEntryRoute('#settings'),'#settings/account');
  assert.equal(settingsEntryRoute('#settings/profile?keep=1'),'#settings/account?keep=1&section=profile');
  assert.equal(settingsEntryRoute('#profileedit'),'#settings/account?section=profile');
  for (const route of ['#settings/account','#settings/account?section=featured-builds','#settings/privacy','#settings/data','#settings/appearance'])
    assert.equal(settingsEntryRoute(route),'');
  assert.doesNotMatch(settingsSwitch(), /data-settings-tab="profile"/);
  const skeleton=pageSkeleton('settings-layout',{settingsGuest:false});
  assert.equal((skeleton.match(/Display name/g) ?? []).length,1);
  assert.doesNotMatch(skeleton,/Favorite Characters/);
  const source=readFileSync(new URL('../js/settings.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/leyraAccountProfile|connectLeyraAccountProfile/);
  assert.match(source,/id="settings-profile-section"/);
});

test('desktop, mobile, and profile links point into the combined Account settings',()=>{
  const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
  assert.match(read('index.html'),/id="guest-settings"[^>]+href="#settings\/account"/);
  assert.match(read('js/account-menu.mjs'),/settings: 'settings\/account'/);
  assert.match(read('js/mobile-navigation.mjs'),/routeHref\('#settings\/account'\)/);
  assert.match(read('js/user-profile.mjs'),/href="#settings\/account\?section=profile">Edit profile/);
  assert.match(read('settings/index.html'),/location\.replace\("\/leyra-dev\/#settings\/account"/);
});

test('Discord connection stays below the Leyra profile and account actions in the Account tab',()=>{
  const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
  for (const [source,label] of [
    [read('js/settings.mjs'), 'class="settings-card settings-identity-card"'],
    [pageSkeleton('settings-layout',{settingsGuest:false}), 'class="settings-card settings-identity-card"'],
  ]) {
    const actions = source.indexOf('settings-account-actions');
    const discord = source.indexOf(label);
    assert.ok(actions >= 0 && discord > actions);
  }
  assert.match(pageSkeleton('settings-layout',{settingsGuest:true}), /Discord connection/);
});

test('Account profile fills the workspace and only its form splits on wide screens',()=>{
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const source = read('js/settings.mjs');
  const css = read('assets/settings.css');
  assert.doesNotMatch(source,/settings-profile-features/);
  assert.match(source,/class="settings-profile-heading"[\s\S]*?class="button settings-view-profile"[\s\S]*?\${userEditor\(profile\)}/);
  assert.doesNotMatch(css,/\.settings-profile-layout\s*\{[^}]*grid-template-columns/);
  assert.match(css,/@media \(min-width: 891px\)\s*\{\s*\.settings-profile-layout \.user-editor\s*\{\s*grid-template-columns:/);
});
