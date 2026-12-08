import test from 'node:test';
import assert from 'node:assert/strict';
import { badgeAssignmentData, badgeCreateData, publicProfileBadges } from '../js/profile-badges.mjs';
import { customBadgeSettings } from '../js/badge-admin.mjs';

const base={label:'Showcase Star',tone:'purple',icon:'star',minYears:null};
test('Manual and age badges share a fixed label, icon and color model',()=>{
  assert.deepEqual(badgeCreateData({...base,label:'  Gründer  '}),{...base,label:'Gründer'});
  assert.deepEqual(badgeCreateData({...base,minYears:1}),{...base,minYears:1});
  assert.deepEqual(badgeCreateData({...base,minYears:10}),{...base,minYears:10});
  for(const payload of [{label:'Owner'},{label:'beta'},{label:'<img />'},{tone:'#fff'},{icon:'https://x.invalid'},{minYears:0},{minYears:1.2},{minYears:'1'},{minYears:11}]) {
    assert.throws(()=>badgeCreateData({...base,...payload}));
  }
});
test('Assignments use a single valid badge and exact Leyra username',()=>{
  const id='22222222-2222-2222-2222-222222222222';
  assert.deepEqual(badgeAssignmentData({id,account:'  Someone-Else  '}),{id,account:'someone-else'});
  assert.throws(()=>badgeAssignmentData({id,account:'anyone @anywhere'}));
  assert.throws(()=>badgeAssignmentData({id:'fake',account:'member'}));
});
test('Public chips only display confirmed allowed metadata and do not echo hostile markup or links',()=>{
  assert.match(publicProfileBadges([base]),/>Showcase Star<\/span>/);
  assert.equal(publicProfileBadges([{label:'<img />',tone:'purple',icon:'star'}, {...base,icon:'https://x.invalid'}, {...base,tone:'url(https://x.invalid)'}]),'');
  assert.doesNotMatch(publicProfileBadges([{...base,label:'Beta'}]),/Beta/);
});
test('Console exposes separate creation rules and assignment actions and starts disabled',()=>{
  const markup=customBadgeSettings();
  assert.match(markup,/Account anniversary/);
  assert.match(markup,/min="1" max="10" step="1"/);
  assert.match(markup,/Create badge/);
  assert.match(markup,/Assign badge/);
  assert.match(markup,/Remove badge/);
  assert.match(markup,/<fieldset disabled>/);
});
