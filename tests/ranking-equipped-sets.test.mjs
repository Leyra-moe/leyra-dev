import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScoreRows } from '../js/build-score.mjs';

test('a ranked build shows its active four-piece set without exposing the raw score', () => {
  const html = buildScoreRows([{rank:1, top:1, score:123.456, artifactSets:[
    {id:15032, pieces:4, name:'Golden Troupe'},
  ]}]);
  assert.match(html, /data-ranking-id="15032" data-ranking-set-context="4-piece set equipped"/);
  assert.match(html, /Golden Troupe/);
  assert.match(html, /UI_RelicIcon_15032_4/);
  assert.doesNotMatch(html, /123\.456/);
});

test('both two-piece sets are shown and a single off-piece is skipped', () => {
  const html = buildScoreRows([{rank:1, artifactSets:[
    {id:15001, pieces:2},{id:15002, pieces:2},{id:15003, pieces:1},{id:'invalid',pieces:4},
  ]}]);
  assert.match(html, /data-ranking-id="15001"/);
  assert.match(html, /data-ranking-id="15002"/);
  assert.doesNotMatch(html, /data-ranking-id="(?:15003|invalid)"/);
  assert.match(buildScoreRows([{rank:1}]), /No active artifact set bonus/);
});
