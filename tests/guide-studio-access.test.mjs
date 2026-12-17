import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { currentGuideActor, canOpenGuideStudio } from '../js/guide-access.mjs';
import { currentRoute, routeHref } from '../js/routes.mjs';

const devOrigin = 'https://leyra-org.github.io';
const url = path => new URL(devOrigin + '/leyra-dev' + path);
test('Studio has a separate route and old Studio links preserve editor state', () => {
  globalThis.location = url('/');
  assert.equal(routeHref('#guide-studio?new=1'), '/leyra-dev/guide-studio?new=1');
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
