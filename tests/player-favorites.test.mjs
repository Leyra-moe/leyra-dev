import test from 'node:test';
import assert from 'node:assert/strict';
import { connectProfileFavorite, readPlayerFavorites } from '../js/player-favorites.mjs';

test('the Showcase button adds and removes a favorite without touching other entries', t => {
  const values = new Map([
    ['leyra:player-favorites:v1', JSON.stringify([{ id: 'existing', name: 'Existing favorite' }])],
  ]);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
  } });

  const window = new EventTarget();
  Object.defineProperty(globalThis, 'window', { value: window, configurable: true });

  const button = new EventTarget();
  const attributes = new Map();
  button.setAttribute = (key, value) => attributes.set(key, value);
  const feedback = { dataset: {} };
  const root = { querySelector: selector => selector === '[data-player-favorite]' ? button : feedback };
  const disconnect = connectProfileFavorite(root, { id: 'new-player', name: 'New player' });
  t.after(() => {
    disconnect();
    delete globalThis.window;
    delete globalThis.localStorage;
  });
  assert.equal(attributes.get('aria-pressed'), 'false');

  button.dispatchEvent(new Event('click'));
  assert.equal(attributes.get('aria-pressed'), 'true');
  assert.equal(feedback.textContent, 'Added to favorites');
  assert.deepEqual(readPlayerFavorites().map(entry => entry.id), ['new-player', 'existing']);

  button.dispatchEvent(new Event('click'));
  assert.equal(attributes.get('aria-pressed'), 'false');
  assert.equal(feedback.textContent, 'Removed from favorites');
  assert.deepEqual(readPlayerFavorites().map(entry => entry.id), ['existing']);
});
