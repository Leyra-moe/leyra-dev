import test from 'node:test';
import assert from 'node:assert/strict';
import { listView } from '../js/guide-editor-fields.mjs';

test('talent priority contains only talents and drops the legacy character level row', () => {
  const view=listView('order',[{item:'Elemental Burst'},{item:'Character Level 90'},{item:'Normal Attack'},{}]);
  assert.doesNotMatch(view,/Character Level 90/i);
  assert.match(view,/<option value="Normal Attack" selected>/);
  assert.match(view,/<option value="Elemental Burst" selected>/);
  assert.match(view,/<option value="Elemental Skill">/);
  assert.equal((view.match(/ data-edit-row\s/g)??[]).length,3);
  assert.ok(view.indexOf('value="Elemental Burst" selected')<view.indexOf('value="Normal Attack" selected'));
});
test('target level is still separate from talent priority', () => {
  const view=listView('targets',[{talent:'Elemental Skill',level:'9'}]);
  assert.match(view,/<option value="Elemental Skill" selected>/);
  assert.match(view,/<option value="9" selected>/);
});
