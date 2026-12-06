import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScoreRows } from '../js/build-score.mjs';
import { buildCV, slots, totalArtifactCV } from '../js/cv.mjs';
test('the public CV matches the Build Card, including a Crit circlet', () => {
  const artifacts = Object.fromEntries(slots.map((slot,i)=>[slot, {
    mainStat: i===4?'CRIT Rate 31.1%':'HP 100', substats: [['CRIT DMG',i===4?6.2:40]],
  }]));
  assert.equal(buildCV({artifacts}),166.2);
  assert.equal(totalArtifactCV({artifacts}),228.4);
  const html = buildScoreRows([{rank:1,cv:228.4,cvIncludesMain:true,score:999}]);
  assert.match(html,/data-cv-includes-main="true" data-value="228.4"/);
  assert.doesNotMatch(html,/data-value="999"/);
});
