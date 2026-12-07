import test from 'node:test';
import assert from 'node:assert/strict';
import { settingsCategories, settingsHeader, settingsSwitch } from '../js/settings-switch.mjs';
import { pageSkeleton } from '../js/skeleton.mjs';
import { backupSettings } from '../js/settings-backup.mjs';

test('settings has five distinct keyboard-accessible routes including Data', () => {
  assert.equal(Object.keys(settingsCategories)[0], 'account');
  assert.match(settingsSwitch(), /data-settings-tab="appearance" aria-current="page"/);
  const tabs = settingsSwitch('data');
  assert.equal((tabs.match(/<a href=/g) ?? []).length,5);
  assert.match(tabs, /href="#settings\/data" data-settings-tab="data" aria-current="page"/);
  assert.equal((tabs.match(/aria-current="page"/g) ?? []).length,1);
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
