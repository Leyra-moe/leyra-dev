import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCalendarFeed } from '../js/event-calendar-feed.mjs';
import { bannerPhase } from '../js/event-hero.mjs';

const banner = (id, name, character, start, end) => ({ id, name, version:'7.3', start_time:start, end_time:end,
  characters:[{ id:character[0], name:character[1], rarity:5, icon:'' }], weapons:[] });
const change = 1799143140; // End of phase 1 on Asia
const feed = parseCalendarFeed({ events:[], banners:[
  banner(901,'Character Event Wish',['10000149','Anastasya'],1797375600,change),
  banner(902,'Character Event Wish 2',['10000147','Danica'],1797375600,change),
  banner(903,'Character Event Wish',['10000089','Furina'],change + 60,change + 1800000),
] });
const shown = (server, seconds) => bannerPhase(feed, server, seconds * 1000).leads.map(lead => lead.name);

test('the Events header shows every running banner character on all servers', () => {
  for (const server of ['asia','europe','america']) assert.deepEqual(shown(server, change - 86400), ['Anastasya','Danica']);
});
test('the next phase replaces the header characters when the current one ends on that server', () => {
  assert.deepEqual(shown('asia', change + 120), ['Furina']);
  assert.deepEqual(shown('europe', change + 120), ['Anastasya','Danica']);
  assert.deepEqual(shown('europe', change + 7 * 3600 + 120), ['Furina']);
  assert.deepEqual(shown('america', change + 13 * 3600 + 120), ['Furina']);
});
test('no characters are shown without a running banner', () => {
  assert.deepEqual(shown('asia', change + 1900000), []);
});
