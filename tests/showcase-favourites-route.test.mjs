import { connectDesktopNavigation } from '../js/desktop-navigation.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { currentRoute, linkRoute, normalizeLegacyRoute, routeHref } from '../js/routes.mjs';

const origin = 'https://leyra-moe.github.io';
const prefix = '/leyra-dev';
const setLocation = path => { globalThis.location = new URL(prefix + path, origin); };

test('Showcase Favorites has a clean URL while its tab and optional data source still work', () => {
  setLocation('/showcase/favourites/?view=live');
  assert.equal(routeHref('#players?view=live&tab=favorites'), prefix + '/showcase/favourites?view=live');
  assert.equal(currentRoute(), '#players?view=live&tab=favorites');
  assert.equal(linkRoute({getAttribute: () => prefix + '/showcase/favourites'}), '#players?tab=favorites');
  assert.equal(routeHref('#players/742000001'), prefix + '/showcase/742000001');
  assert.equal(routeHref('#players?tab=favorites', false), '#players?tab=favorites');
});

test('legacy Showcase favorites query and static route redirect land on the clean URL', () => {
  for (const [source, target] of [
    ['/showcase/?tab=favorites&view=live', '/showcase/favourites?view=live'],
    ['/?view=live#showcase/favourites', '/showcase/favourites?view=live'],
    ['/showcase/favourites/', '/showcase/favourites'],
    ['/showcase/742000001', '/showcase/742000001'],
  ]) {
    setLocation(source);
    globalThis.history = { replaceState: (_state, _unused, url) => { globalThis.location = new URL(url); } };
    normalizeLegacyRoute();
    assert.equal(location.pathname + location.search + location.hash, prefix + target);
  }
  delete globalThis.history;
  delete globalThis.location;
});

test('desktop Showcase is a direct link, with no Favorites flyout', () => {
  setLocation('/showcase/');
  globalThis.matchMedia = () => ({ matches:true, addEventListener() {} });
  globalThis.window = { addEventListener() {} };
  globalThis.document = { addEventListener() {}, createElement() { assert.fail('Unexpected Showcase flyout'); } };
  const nav = { querySelectorAll: () => [{ getAttribute: () => prefix + '/showcase' }] };
  try { connectDesktopNavigation(nav); }
  finally { for (const key of ['location','matchMedia','window','document']) delete globalThis[key]; }
});
