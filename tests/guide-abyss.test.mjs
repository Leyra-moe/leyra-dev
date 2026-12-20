import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { abyssContent, abyssStatus, showAbyss } from '../js/guide-abyss.mjs';

const utc = Date.parse;
test('December has the verified six Floor 12 encounters and distinct announced January buffs', async () => {
  const markup = abyssContent('europe', utc('2026-12-19T13:00:00Z'));
  assert.match(markup, /Glistening Moon/);
  assert.match(markup, /\+75% Stellar Glimmer DMG/);
  // Element names carry an icon, so check the visible text.
  assert.match(markup.replace(/<[^>]+>/g, ''), /\+75% Anemo DMG for the active character/);
  assert.match(markup, /Next rotation · Crowning Moon/);
  assert.match(markup, /\+200% Superconduct DMG/);
  assert.deepEqual([...markup.matchAll(/<dt>(?:First|Second) half<\/dt><dd>([^<]+)<\/dd>/g)].map(x => x[1]), [
    'Chimeric Winged Lion', 'The Open-Eyed', 'Immortal Construct', 'Battle-Hardened Glacial Wolf',
    'Battle-Hardened Chimeric Volkodlak Archer', 'Primo Geovishap (Cryo)',
  ]);
  assert.doesNotMatch(markup, /Boss HP|Coming soon/i);
  const guide = await readFile(new URL('../js/guides.mjs', import.meta.url), 'utf8');
  assert.match(guide, /return showAbyss\(content,/);
});
test('each server switches blessings at 04:00 server time and does not carry over stale chambers', () => {
  for (const [server, iso] of [
    ['europe', '2027-01-16T03:00:00Z'],
    ['america', '2027-01-16T09:00:00Z'],
    ['asia', '2027-01-15T20:00:00Z'],
    ['tw', '2027-01-15T20:00:00Z'],
  ]) {
    const boundary = utc(iso);
    assert.equal(abyssStatus(server, boundary - 1000).current.blessing, 'Glistening Moon');
    assert.equal(abyssStatus(server, boundary - 1000).reset, boundary);
    assert.match(abyssContent(server, boundary - 1000), /00h 00m 01s/);
    assert.equal(abyssStatus(server, boundary).current.blessing, 'Crowning Moon');
    const page = abyssContent(server, boundary);
    assert.match(page, /chamber lineup has not been verified/);
    assert.doesNotMatch(page, /Glistening Moon|Chimeric Winged Lion|Next rotation · Crowning Moon/);
  }
  assert.equal(abyssStatus('europe', utc('2027-02-16T03:00:00Z')).current, undefined);
});
test('standalone page retains its back navigation and returns its timer cleanup', () => {
  const content = { querySelector: () => ({isConnected: true}) };
  const clean = showAbyss(content, { back:'#guides?published=1', now: () => utc('2026-12-19T13:00:00Z') });
  try {
    assert.match(content.innerHTML, /<h1 id="abyss-title">Spiral Abyss/);
    assert.match(content.innerHTML, /href="#guides\?published=1">← Back to Guides/);
    assert.doesNotMatch(content.innerHTML, /<dialog/);
  } finally { clean(); }
});

test('enemy tiles open a detail window with sourced data only', async () => {
  const { enemyDetails } = await import('../js/guide-abyss.mjs');
  const { abyssEnemies } = await import('../js/abyss-enemies.mjs');
  const markup = abyssContent('europe', utc('2026-12-19T13:00:00Z'));
  for (const name of Object.keys(abyssEnemies)) assert.match(markup, new RegExp(`data-abyss-enemy="${name.replace(/[()]/g, '\\$&')}"`));
  const lion = enemyDetails('Chimeric Winged Lion', { chamber: '1', half: 'First half', level: '95' });
  assert.match(lion, /Chamber 1 · First half · Lv\. 95/);
  assert.match(lion, /Thundercall/);
  assert.match(lion, /Not published in a source we could verify yet\. Leaked numbers are left out\./);
  assert.match(lion, /Team ideas for the first half/);
  const archer = enemyDetails('Battle-Hardened Chimeric Volkodlak Archer', { chamber: '3', half: 'First half', level: '100' });
  assert.doesNotMatch(archer, /class="abyss-res"/, 'no resistance table without a source');
  for (const enemy of Object.values(abyssEnemies)) assert.ok(enemy.sources.length > 0);
  assert.equal(enemyDetails('Unknown'), '');
});
