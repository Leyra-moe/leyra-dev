import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { readFile } from 'node:fs/promises';
import { currentGuideActor, canOpenGuideStudio } from '../js/guide-access.mjs';
import { currentRoute, routeHref } from '../js/routes.mjs';

const devOrigin = 'https://leyra-org.github.io';
const url = path => new URL(devOrigin + '/leyra-dev' + path);
test('Studio has a separate route and old Studio links preserve editor state', () => {
  globalThis.location = url('/');
  assert.equal(routeHref('#guide-studio?new=1'), '/leyra-dev/studio/guide/?new=1');
  assert.equal(routeHref('#studio'), '/leyra-dev/studio/');
  assert.equal(currentRoute(url('/studio/guide/?edit=draft-1')), '#guide-studio?edit=draft-1');
  assert.equal(currentRoute(url('/studio/')), '#studio');
  assert.equal(currentRoute(url('/guides/studio?edit=draft-1')), '#guide-studio?edit=draft-1');
  assert.equal(currentRoute(url('/#guides/studio?edit=draft-1')), '#guide-studio?edit=draft-1');
  assert.equal(currentRoute(url('/guides/anastasya')), '#guides/anastasya');
});
test('Studio rights are shared by menu and route, excluding readers and ordinary staff roles', () => {
  for (const role of ['owner','creator','reviewer']) assert.equal(canOpenGuideStudio({id:'person',role}),true);
  for (const actor of [undefined, {id:'person',role:'reader'}, {id:'person',role:'developer'}, {role:'owner'}])
    assert.equal(canOpenGuideStudio(actor),false);
  globalThis.location = new URL('https://leyra.org/guide-studio');
  assert.equal(canOpenGuideStudio(currentGuideActor()),false);
});
test('The working Studio stays in the account menu and not in public Guides', async () => {
  const view = await readFile(new URL('../js/guides.mjs',import.meta.url), 'utf8');
  const overview = view.slice(view.indexOf('export async function showGuidesHome'), view.indexOf('export async function showGuide('));
  assert.match(overview,/const actor = guideReader/);
  assert.doesNotMatch(overview,/studioLinks\(actor\)/);
  assert.doesNotMatch(view,/Write this guide|Suggest a revision|Continue your draft/);
  assert.match(view,/<h1>Studio<\/h1>/);
  assert.doesNotMatch(view,/\bGuide Studio\b/);
  assert.match(view,/if \(!canOpenGuideStudio\(actor\)\)/);
  const html = await readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/<\/svg>Studio<\/button>/);
  assert.match(html,/<li id="guide-studio-menu-entry" hidden><button type="button" data-account-view="guide-studio"/);
});

test('The clean Studio deep link has its own GitHub Pages entry, not a 404 redirect', async () => {
  const page = await readFile(new URL('../guide-studio/index.html',import.meta.url), 'utf8');
  const redirect = page.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(redirect);
  let target;
  runInNewContext(redirect, { location:{ search:'?edit=draft-1', replace:value=>{target=value;} } });
  assert.equal(target, '/leyra-dev/#guide-studio?edit=draft-1');
  assert.match(page, /<a href="\/leyra-dev\/#guide-studio">Open Studio<\/a>/);
  assert.match(page, /noindex, nofollow/);
});

test('Studio and its Guides subpage have separate GitHub Pages entries', async () => {
  for (const [file, hash] of [['studio/index.html','studio'],['studio/guide/index.html','guide-studio']]) {
    const page = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    let target;
    runInNewContext(page.match(/<script>([\s\S]*?)<\/script>/)?.[1], { location:{search:'?new=1',replace:v=>{target=v;}} });
    assert.equal(target, '/leyra-dev/#' + hash + '?new=1');
  }
});

test('Studio home uses a dedicated Guides tool link without a full-width primary button', async () => {
  const view = await readFile(new URL('../js/guides.mjs', import.meta.url), 'utf8');
  const home = view.slice(view.indexOf('export function showStudioHome'), view.indexOf('export async function showStudio('));
  assert.match(home, /allowed \? `<ul class="studio-hub-tools"/);
  assert.match(home, /<a class="studio-hub-tool" href="\$\{routeHref\(route\('studio'\)\)\}"/);
  assert.match(home, /Drafts &amp; reviews/);
  assert.doesNotMatch(home, /studio-head|button primary/);
});
