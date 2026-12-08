import assert from 'node:assert/strict';
import test from 'node:test';
import { connectDiscordWebhookSettings, discordWebhookSettings } from '../js/discord-webhook-settings.mjs';

const url = 'https://discord.com/api/webhooks/123456789012345678/' + 'synthetic_test_token_123';
const settle = () => new Promise(resolve => setImmediate(resolve));
function controls() {
  const events = {};
  const input = { value:'', disabled:true, focus() { input.focused = true; } };
  const save = { disabled:true };
  const remove = { disabled:true, hidden:true, addEventListener(name, callback) { events[name]=callback; } };
  const status = { textContent:'' }, state = { textContent:'Checking webhook…' };
  const selectors = { url:input, save, remove, status, state };
  const selected = selector => selectors[selector.slice('[data-discord-webhook-'.length, -1)];
  const form = { isConnected:true, querySelector:selected, addEventListener(name, callback) { events[name]=callback; } };
  const container = { querySelector: selector => selector === '[data-discord-webhook-form]' ? form : selected(selector) };
  return { input, save, remove, status, state, form, container,
    clickRemove() { events.click(); }, submit() { events.submit({preventDefault() {}}); } };
}

test('the owner form has a masked field and reports only whether the webhook exists', async () => {
  const ui = controls();
  const api = async (...args) => {
    assert.deepEqual(args,['admin',{section:'discord',operation:'webhook-read'}]);
    return {configured:true,url}; // Even an unexpected response field must never populate the UI.
  };
  assert.match(discordWebhookSettings(), /type="password"/);
  assert.match(discordWebhookSettings(), /Discord name and Discord ID/);
  assert.doesNotMatch(discordWebhookSettings(), /data-discord-invite-form|value="/);
  connectDiscordWebhookSettings(ui.container, api, () => true);
  await settle();
  assert.equal(ui.input.value,'');
  assert.equal(ui.input.disabled,false);
  assert.equal(ui.state.textContent,'Webhook configured');
  assert.equal(ui.remove.hidden,false);
});

test('save validates URLs locally and clears the value before waiting for a response', async () => {
  const ui = controls(), requests = [];
  let finish;
  connectDiscordWebhookSettings(ui.container, async (endpoint, payload) => {
    requests.push([endpoint,payload]);
    return payload.operation==='webhook-read' ? {configured:false} : await new Promise(resolve => {finish=resolve;});
  }, () => true);
  await settle();
  assert.equal(ui.remove.hidden,true);
  for (const bad of ['',url.replace('discord.com','discord.com.example'),url+'?wait=true']) {
    ui.input.value=bad;
    ui.submit();
    assert.equal(requests.length,1);
    assert.ok(ui.input.focused);
  }
  ui.input.value='  '+url+'   ';
  ui.submit();
  assert.equal(ui.input.value,'');
  assert.equal(ui.input.disabled,true);
  assert.deepEqual(requests[1],['admin',{section:'discord',operation:'webhook-save',url}]);
  ui.submit();
  assert.equal(requests.length,2);
  finish({configured:true});
  await settle();
  assert.equal(ui.state.textContent,'Webhook configured');
  assert.equal(ui.status.textContent,'Webhook saved.');
  assert.equal(ui.input.value,'');
});

test('removal requires confirmation, and errors cannot echo the secret', async () => {
  const ui = controls(), requested = [];
  let confirmed = false, fail = true;
  connectDiscordWebhookSettings(ui.container, async (endpoint, payload) => {
    requested.push(payload);
    if (payload.operation==='webhook-read') return {configured:true};
    if (fail) throw new Error(url);
    return {configured:false};
  }, () => true, () => confirmed);
  await settle();
  ui.clickRemove();
  assert.equal(requested.length,1);
  confirmed=true;
  ui.clickRemove();
  await settle();
  assert.equal(ui.status.textContent,'Could not remove the webhook.');
  assert.equal(ui.state.textContent,'Webhook configured');
  assert.deepEqual(requested[1],{section:'discord',operation:'webhook-save',url:''});
  fail=false;
  ui.clickRemove();
  await settle();
  assert.equal(ui.status.textContent,'Webhook removed.');
  assert.equal(ui.state.textContent,'No webhook configured');
  assert.equal(ui.remove.hidden,true);
});
