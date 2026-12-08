import test from 'node:test';
import assert from 'node:assert/strict';
import { betaEntryLinks, betaEntryPreview, isBetaEntryPreview, isPublicAboutRoute } from '../js/beta-entry.mjs';

test('the About exception cannot cover support, settings or a nested About URL', () => {
  assert.equal(isPublicAboutRoute('about'), true);
  assert.equal(isPublicAboutRoute('about', 'anything'), false);
  assert.equal(isPublicAboutRoute('support'), false);
  assert.equal(isPublicAboutRoute('settings', 'account'), false);
  assert.equal(isPublicAboutRoute('users', 'about'), false);
});

test('Dev remains open by default, the opt-in preview never gates About/Privacy', () => {
  assert.equal(isBetaEntryPreview('', 'home'), false);
  assert.equal(isBetaEntryPreview('?preview=closed-beta', 'home'), true);
  assert.equal(isBetaEntryPreview('?preview=closed-beta', 'about'), false);
  assert.equal(isBetaEntryPreview('?preview=closed-beta', 'support'), true);
});

test('the beta splash offers Privacy and only shows a Discord link after configuration', () => {
  assert.match(betaEntryPreview(), /href="#about\?privacy"/);
  assert.match(betaEntryLinks(), /<a class="button" data-discord-invite hidden target="_blank" rel="noopener noreferrer">/);
  assert.doesNotMatch(betaEntryLinks(), /discord\.gg|#support|<form/);
});
