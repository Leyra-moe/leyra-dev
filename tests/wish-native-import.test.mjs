import test from 'node:test';
import assert from 'node:assert/strict';
import { assignPaimonUids, readPaimonExport } from '../js/wish-paimon.mjs';
import { makeWishBackup, mergeWishFile, parseWishFile } from '../js/wish-data.mjs';
import { wishItems } from '../js/wish-items.mjs';

test('Paimon input is normalized to Leyra items and a native-only export', () => {
  const uid = '712345678';
  const time = '2026-12-04 10:00:00';
  const groups = readPaimonExport({ 'wish-uid': uid, 'unrelated-setting': true,
    'wish-counter-character-event': { pulls: [
      { id: 'mitya', type: 'character', time },
      { id: 'valerie', type: 'character', time },
      { id: 'debate_club', type: 'weapon', time },
      { type: 'unknown_3_star', time },
    ] },
  }, wishItems);
  const input = assignPaimonUids(groups, []);
  const saved = mergeWishFile({ accounts: [] }, input).document;
  const result = makeWishBackup(saved);
  assert.equal(result.format, 'leyra.wishes');
  assert.deepEqual(result.accounts[0].pulls.map(row => [row.itemId, row.rank]), [
    ['10000136', 5], ['10000137', 4], ['12305', 3], [null, 3],
  ]);
  assert.ok(!/wish-counter|unrelated-setting|paimonCounters/i.test(JSON.stringify(result)));
  assert.deepEqual(parseWishFile(JSON.parse(JSON.stringify(result))).accounts[0].pulls, result.accounts[0].pulls);
});

test('mixed imports keep unresolved anonymous wishes instead of guessing a match', () => {
  const uid = '712345678', time = '2026-12-04 10:00:00';
  const paimon = assignPaimonUids(readPaimonExport({ 'wish-uid': uid,
    'wish-counter-character-event': { pulls: [
      { id: 'mitya', type: 'character', time }, { type: 'unknown_3_star', time },
    ] },
  }, wishItems), []);
  const native = parseWishFile({ uid, wishes: [
    { id:'1700000000000000011', gacha_type:'301', item_id:'10000136', rank_type:'5', time },
    { id:'1700000000000000012', gacha_type:'301', item_id:'12305', rank_type:'3', time },
  ] });
  const saved = mergeWishFile({ accounts: [] }, paimon).document;
  const result = mergeWishFile(saved, native);
  assert.equal(result.preview[0].duplicates, 1);
  assert.equal(result.preview[0].unmatchedOverlap, true);
  assert.deepEqual(result.document.accounts[0].pulls.map(row => row.itemId).sort(), ['10000136', '12305', null]);
});
