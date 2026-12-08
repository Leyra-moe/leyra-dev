import assert from 'node:assert/strict';
import test from 'node:test';
import { userProfile, profileShowcaseBuilds, profileShowcaseStats, connectProfileShowcase } from '../js/user-profile.mjs';

const p = {id:'p-'+'a'.repeat(32),name:'Example',uid:'742000001'};
test('linked public profiles get the real Showcase strip instead of Teyvat Overview', () => {
  const html = userProfile({displayName:'Traveler',public:true,showAccounts:true,accounts:[p]});
  assert.match(html,/data-profile-showcase=.*Genshin Showcase/s);
  assert.doesNotMatch(html,/Teyvat Overview/);
  assert.match(html, /<a class="leyra-genshin-card"[^>]*>(?:(?!<\/a>)[\s\S])*data-genshin-profile-metrics/);
  assert.doesNotMatch(html.slice(html.indexOf('data-profile-showcase=')), /data-genshin-profile-metrics|leyra-overview-tile/);
  const guest = userProfile({displayName:'Traveler',public:true,showAccounts:false,accounts:[p]});
  assert.doesNotMatch(guest,/data-profile-showcase|742000001|Genshin Showcase|data-genshin-profile-metrics/);
  const unlinked = userProfile({displayName:'Traveler',public:true,isOwner:true,accounts:[]});
  assert.match(unlinked,/Link UID/);
  assert.doesNotMatch(unlinked,/data-profile-showcase/);
});
test('private and unknown builds cannot become embedded album choices', () => {
  const entries = [{id:'b-'+'a'.repeat(32),current:true}, {id:'b-'+'b'.repeat(32),current:false},
    {id:'b-'+'c'.repeat(32),current:false,archivePrivate:true}, {id:'b-'+'d'.repeat(32)}, {id:'invalid',current:true}];
  assert.deepEqual(profileShowcaseBuilds({showcase:entries}),entries.slice(0,2));
});

test('the six Teyvat metrics keep their original tiles and missing-value handling', () => {
  const html = profileShowcaseStats({stats:{worldLevel:9,achievements:1494,maxFriendship:97,
    abyss:{floor:12,chamber:3},stygian:{difficulty:6}}});
  const metrics = [...html.matchAll(/<small>(.*?)<\/small><strong>(.*?)<\/strong>/g)].map(([,label,value]) => [label,value]);
  assert.deepEqual(metrics,[['World Level','9'],['Achievements','1,494'],['Friendship','97'],
    ['Abyss','12-3'],['Theater','—'],['Onslaught','Dire']]);
  assert.match(html,/class="leyra-overview-stats"/);
  assert.match(html,/leyra-overview-tile is-empty/);
  assert.match(profileShowcaseStats({stats:{achievements:0}}),/<small>Achievements<\/small><strong>0<\/strong>/);
});

test('linked account headers get their own stats without double-fetching the selected Showcase', async t => {
  const previousLocation = globalThis.location;
  globalThis.location = {hostname:'example.invalid'};
  t.after(() => {
    if (previousLocation === undefined) delete globalThis.location;
    else globalThis.location = previousLocation;
  });
  const mockNode = () => ({isConnected:true, innerHTML:'', setAttribute(){}, removeAttribute(){}});
  const body = mockNode(), link = {}, headers = [mockNode(),mockNode()];
  const items = headers.map((header,i) => ({dataset:{accountId:'p-' + String(i+1).repeat(32)},querySelector:() => header}));
  const section = {isConnected:true,dataset:{profileShowcase:items[0].dataset.accountId},
    querySelector:key => key === '[data-profile-showcase-body]' ? body : link,
    querySelectorAll:() => [],addEventListener(){}};
  const calls = [];
  connectProfileShowcase({querySelector:() => section,querySelectorAll:() => items}, async (_, {id}) => {
    calls.push(id);
    return {id, stats:{worldLevel:id.endsWith('1') ? 9 : 6},showcase:[]};
  }, () => true);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls,items.map(item => item.dataset.accountId));
  assert.match(headers[0].innerHTML,/<small>World Level<\/small><strong>9<\/strong>/);
  assert.match(headers[1].innerHTML,/<small>World Level<\/small><strong>6<\/strong>/);
  assert.doesNotMatch(body.innerHTML,/World Level/);
});

test('the Leyra profile skeleton mirrors the account card and never shows a Back link', async () => {
  const { pageSkeleton } = await import('../js/skeleton.mjs');
  const html = pageSkeleton('public-profile');
  assert.match(html,/leyra-genshin-top/);
  assert.match(html,/leyra-genshin-stats/);
  assert.equal((html.match(/leyra-overview-tile skeleton-shape/g) ?? []).length,6);
  assert.match(html,/leyra-profile-showcase-filter/);
  assert.doesNotMatch(html,/skeleton-route-back|> Back</);
});
