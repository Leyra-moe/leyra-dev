import test from 'node:test';
import assert from 'node:assert/strict';
import {teamSwapLists,teamSwapSelection} from '../js/guide-team-swaps.mjs';
import {listView} from '../js/guide-editor-fields.mjs';

const members=['Anastasya','Danica','Odette','Yae Miko'];
test('a team stores different alternatives for two slots and keeps them after reopening',()=>{
  const slotAlternatives=teamSwapSelection(members,[
    {original:'Anastasya',alternatives:['Wriothesley','Sandrone']},
    {original:'Yae Miko',alternatives:['Alyosha','Odette','alyosha']}
  ]);
  assert.deepEqual(slotAlternatives,{'1':['Wriothesley','Sandrone'],'4':['Alyosha']});
  assert.deepEqual(teamSwapLists({members,slotAlternatives}),{bySlot:slotAlternatives,suggestions:[]});
  const html=listView('teams',[{name:'Stellar',members,slotAlternatives}],{catalog:{}});
  assert.equal((html.match(/data-slot-alternatives/g)||[]).length,4);
  assert.match(html,/Slot 1 alternatives[^]*Wriothesley[^]*Sandrone[^]*Slot 4 alternatives[^]*Alyosha/);
  assert.doesNotMatch(html,/Slot for alternatives/);
});
test('legacy saved alternatives retain their slot; unassigned suggestions stay unassigned',()=>{
  assert.deepEqual(teamSwapLists({members,alternatives:['Alyosha'],swapSlot:'4'}),{bySlot:{'4':['Alyosha']},suggestions:[]});
  assert.deepEqual(teamSwapLists({members,alternatives:['Alyosha']}),{bySlot:{},suggestions:['Alyosha']});
});
