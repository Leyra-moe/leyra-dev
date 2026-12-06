import test from 'node:test';
import assert from 'node:assert/strict';
import { players } from '../js/views.mjs';

test('Showcase Overview can hide discovery without removing search or either personal shelf', () => {
  for (const loading of [false, true]) {
    const html = players({ playerDirectoryEnabled:false, loading, favoriteCount:1, recentCount:1 });
    assert.match(html, /id="player-filters"/);
    assert.match(html, /id="player-results" aria-live="polite" hidden><\/div>/);
    assert.match(html, /Favorites<span[\s\S]+Recently viewed/);
    assert.doesNotMatch(html, /<details|data-directory-tools|>Player directory|class="section-switch\b/);
  }
});

test('Legacy Favorites links show the same overview while discovery is disabled', () => {
  assert.match(players(), /<h2>Player directory<\/h2>/);
  const html = players({ favoritesTab:true, playerDirectoryEnabled:false });
  assert.match(html, /data-player-favorites/);
  assert.match(html, /Recently viewed/);
  assert.doesNotMatch(html, /data-directory-tools|class="section-switch/);
});
