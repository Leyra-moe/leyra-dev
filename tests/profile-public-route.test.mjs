import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { currentRoute, normalizeLegacyRoute, routeHref } from '../js/routes.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const base = 'https://leyra-org.github.io/leyra-dev/';
const scripts = path => [...read(path).matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);

test('new name URLs work on reload and legacy profile URLs normalize without altering the username', () => {
  for (const source of ['profile/leyra_member?source=share', 'users/leyra_member?source=share', '#users/leyra_member?source=share', '#profile/leyra_member?source=share']) {
    globalThis.location = new URL(source, base);
    globalThis.history = {replaceState: (_state, _title, url) => { globalThis.location = new URL(url); }};
    assert.equal(currentRoute(), '#users/leyra_member?source=share');
    assert.equal(routeHref('#users/leyra_member'), '/leyra-dev/profile/leyra_member');
    normalizeLegacyRoute();
    assert.equal(location.href, base + 'profile/leyra_member?source=share');
  }
  assert.equal(routeHref('#myprofile'), '/leyra-dev/myprofile');
  delete globalThis.location;
  delete globalThis.history;
});

test('GitHub Pages hands both the new and old deep URLs back to the application', () => {
  for (const prefix of ['profile', 'users']) {
    let target;
    runInNewContext(scripts('404.html')[0], {location:{pathname:'/leyra-dev/' + prefix + '/leyra_member', search:'?source=share', replace:value => { target = value; }}});
    assert.equal(target, '/leyra-dev/?source=share#' + prefix + '/leyra_member');
  }
});

test('only the home route mounts the home placeholder while the app loads', () => {
  const available = scripts('index.html');
  const gate = available.find(body => body.includes('dataset.homeBoot'));
  const mount = available.find(body => body.includes('template.content.cloneNode'));
  assert.match(read('index.html'), /<template id="home-boot-template">[\s\S]*?skeleton-boot[\s\S]*?<\/template>/);
  for (const [path, home] of [['',true],['home',true],['#home',true],['profile/leyra_member',false],['#profile/leyra_member',false],['myprofile',false],['settings/account',false],['admin',false],['progress/wish',false],['database/characters',false],['announcements',false]]) {
    let mounted = false;
    const dataset = {};
    const document = {baseURI:base, documentElement:{dataset,hasAttribute:() => Object.hasOwn(dataset,'homeBoot')}, head:{append(){}}, createElement:() => ({setAttribute(){}}), getElementById:() => ({before:() => { mounted = true; },content:{cloneNode(){}}})};
    const context = {location:new URL(path,base),document,URL};
    runInNewContext(gate,context);
    runInNewContext(mount,context);
    assert.equal(mounted,home,path);
  }
  const app = read('js/app.mjs');
  assert.match(app,/homeRoute \? homeSkeleton\?\.outerHTML/);
  assert.match(app,/!\(homeRoute && homeBoot\?\.isConnected/);
});

test('My Profile opens the published linked Showcase and old profile links redirect without leaking private ones', async () => {
  const body = read('js/app.mjs').split('async function openUserPage(')[1].split('\nasync function savedRequest(')[0];
  const navigateCalls = [];
  let owner = 'u1', profile = {username:'leyra_member',isOwner:true}, links = [{uid:'700000001',published:true}];
  const page = runInNewContext('(async function openUserPage(' + body + ')', {
    authReady:Promise.resolve(), accessToken:async () => 'synthetic',
    accountSettings:{currentUser:() => owner}, readCollectionAccounts:async () => links,
    linkedShowcaseRoute:(rows, { requirePublished }) => rows.find(row => !requirePublished || row.published) ? '#showcase/' + rows.find(row => !requirePublished || row.published).uid : '',
    userRequest:async () => ({profile}), legacyShowcaseRoute:() => '#players', isLeyraUsername:value => /^[a-z0-9._-]{3,}$/.test(value),
    navigate:(route,params) => navigateCalls.push([route,params.replace]),
  });
  await page('myprofile',null,null,() => true);
  assert.deepEqual(navigateCalls.splice(0),[['#showcase/700000001',true]]);
  links = [{uid:'700000001',published:false}];
  await page('myprofile',null,null,() => true);
  assert.deepEqual(navigateCalls.splice(0),[['#settings/linked',true]]);
  owner = null;
  await page('myprofile',null,null,() => true);
  assert.deepEqual(navigateCalls.splice(0),[['#settings/linked',true]]);
  owner = 'u1';
  await page('users',profile.username,null,() => true);
  assert.deepEqual(navigateCalls.splice(0),[['#myprofile',true]]);
  profile = {username:'someone',isOwner:false};
  await page('users',profile.username,null,() => true);
  assert.deepEqual(navigateCalls.splice(0),[['#players',true]]);
  const settings = read('js/settings.mjs');
  assert.doesNotMatch(settings,/Make my Leyra profile public/);
  assert.match(settings,/public:latest\.public/);
});
