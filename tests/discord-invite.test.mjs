import assert from 'node:assert/strict';
import test from 'node:test';
import { connectDiscordInviteSettings, discordInviteSettings, normalizeDiscordInvite, normalizeDiscordInviteInput, refreshDiscordInvite } from '../js/discord-invite.mjs';

test('only canonical HTTPS Discord invites become links; blank means hidden', () => {
  assert.equal(normalizeDiscordInvite(' https://discord.gg/Test_ab-1/ '), 'https://discord.gg/Test_ab-1');
  assert.equal(normalizeDiscordInvite('https://discord.com/invite/Test_ab-1'), 'https://discord.gg/Test_ab-1');
  assert.equal(normalizeDiscordInvite(' \n '), '');
  for (const bad of [null, 'https://discord.gg.evil.test/ok', 'https://discord.gg@evil.test/ok', 'https://discord.gg/ok?bad=1',
    'javascript:alert(1)', 'https://discord.com/channels/123', 'http://discord.gg/ok', 'https://discord.gg:443/ok',
    'https://discord.gg/ok#fragment','https://discord.gg/%2fok', 'https://discord.gg/' + 'a'.repeat(65)])
    assert.equal(normalizeDiscordInvite(bad), null, String(bad));
});

function mock() {
  const link = { hidden:true, attrs:{}, setAttribute(key, value) { this.attrs[key] = value; }, removeAttribute(key) { delete this.attrs[key]; } };
  const document = { querySelectorAll(selector) { assert.equal(selector,'[data-discord-invite]'); return [link]; } };
  const input = { value:'',focus() { input.focused = true; } };
  const submit = { disabled:true };
  const status = { textContent:'' };
  const form = { elements:{ invite:input }, ownerDocument:document,isConnected:true,
    querySelector(selector) { return selector.startsWith('button') ? submit : status; },
    addEventListener(name,fn) { assert.equal(name,'submit'); form.save=() => fn({ preventDefault() {} }); } };
  return { document,link,input,submit,status,form,container:{querySelector:()=>form} };
}

test('public read is sessionless and only paints a valid invite', async () => {
  const { document,link } = mock();
  const api = async (...args) => {
    assert.deepEqual(args,['discord-invite',{},'']);
    return {url:'https://discord.gg/Team'};
  };
  await refreshDiscordInvite(api,document);
  assert.equal(link.attrs.href,'https://discord.gg/Team');
  assert.equal(link.hidden,false);
  await refreshDiscordInvite(async () => ({url:'https://evil.test/'}),document);
  assert.equal(link.hidden,true);
  assert.equal(Object.hasOwn(link.attrs,'href'),false);
});

test('owner form validates before requests and clearing immediately hides all painted links', async () => {
  const { document,link,input,submit,status,form,container } = mock();
  const history = [];
  const api = async (action, options) => {
    history.push([action,options]);
    return {url: options.operation==='read' ? 'https://discord.gg/Old' : options.url || null};
  };
  assert.match(discordInviteSettings(),/Leave it blank to hide it/);
  connectDiscordInviteSettings(container,api,()=>true);
  await Promise.resolve();
  assert.equal(input.value,'https://discord.gg/Old');
  assert.equal(submit.disabled,false);
  input.value='https://evil.test/x';
  await form.save();
  assert.equal(history.length,1);
  assert.equal(input.focused,true);
  input.value='discord.com/invite/New';
  await form.save();
  assert.equal(history[1][1].url,'https://discord.gg/New');
  assert.equal(link.attrs.href,'https://discord.gg/New');
  assert.equal(link.hidden,false);
  input.value='';
  await form.save();
  assert.equal(history[2][1].url,'');
  assert.equal(link.hidden,true);
  assert.match(status.textContent,/hidden/);
  assert.equal(form.ownerDocument,document);
});

test('console accepts short Discord invites but keeps strict host validation',()=>{
  assert.equal(normalizeDiscordInviteInput(' discord.gg/Test_ab-1/ '),'https://discord.gg/Test_ab-1');
  assert.equal(normalizeDiscordInviteInput('discord.com/invite/Test_ab-1'),'https://discord.gg/Test_ab-1');
  assert.equal(normalizeDiscordInvite('discord.gg/Test_ab-1'),null);
  for (const bad of ['discord.gg.fake.example/x','discord.gg/@evil.test','//discord.gg/x','http://discord.gg/x','discord.gg/x?no=1'])
    assert.equal(normalizeDiscordInviteInput(bad),null,bad);
});

test('header, open mobile menu, and footer share one invite and hide when it is cleared', async () => {
  const links = Array.from({length: 3}, () => mock().link);
  const document = { querySelectorAll: selector => selector === '[data-discord-invite]' ? links : [] };
  await refreshDiscordInvite(async () => ({url:'https://discord.gg/LeyraTest'}),document);
  assert.deepEqual(links.map(link => [link.hidden, link.attrs.href]), Array(3).fill([false, 'https://discord.gg/LeyraTest']));
  await refreshDiscordInvite(async () => ({url:''}),document);
  assert.deepEqual(links.map(link => [link.hidden, link.attrs.href]), Array(3).fill([true, undefined]));
});
