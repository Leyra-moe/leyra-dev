import test from 'node:test';
import assert from 'node:assert/strict';
import { createTravelerDraft, travelerDraftChanges } from '../js/collection-editor.mjs';
import { applyCollectionChanges, emptyCollection } from '../js/collection-data.mjs';
import { travelerCollectionLevel, travelerForm, travelerId } from '../js/traveler-planning.mjs';

const anemo = travelerForm(travelerId,'Anemo');
const pyro = travelerForm(travelerId,'Pyro');
const geo = travelerForm(travelerId,'Geo');
const fields = values => new Map(Object.entries(values));

test('draft saves two Traveler elements plus shared level and preserves other elements', () => {
  const previous = {...emptyCollection(),characters:{
    [travelerId]:{owned:true,level:80},
    [geo]:{owned:true,level:80,constellation:2,talents:{burst:11}},
  }};
  const draft = createTravelerDraft(80);
  draft.capture('Anemo',anemo,fields({level:'90',constellation:'0',normal:'6',skill:'7',burst:'8'}),true);
  draft.capture('Pyro',pyro,fields({level:'90',constellation:'3',normal:'9',skill:'10',burst:'11'}),true);
  draft.capture('General',travelerId,fields({level:'100'}),true);
  const saved = applyCollectionChanges(previous,travelerDraftChanges(previous.characters,draft));
  assert.equal(travelerCollectionLevel(saved.characters),100);
  assert.deepEqual(saved.characters[anemo],{owned:true,constellation:0,talents:{normal:6,skill:7,burst:8}});
  assert.deepEqual(saved.characters[pyro],{owned:true,constellation:3,talents:{normal:9,skill:10,burst:11}});
  assert.deepEqual(saved.characters[geo],{owned:true,constellation:2,talents:{burst:11}});
});
test('a shared level edit alone does not overwrite existing element drafts', () => {
  const draft = createTravelerDraft(80);
  draft.capture('Anemo',anemo,fields({level:'80',constellation:'4',skill:'8'}),true);
  draft.capture('Anemo',anemo,fields({level:'90'}),false);
  assert.deepEqual(draft.forms.get('Anemo').values,{constellation:4,talents:{skill:8}});
  assert.equal(draft.level,90);
});
