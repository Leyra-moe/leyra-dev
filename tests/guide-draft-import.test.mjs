import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGuideDraft } from '../js/guide-draft-import.mjs';
import { createGuideStore, GuidePermissionError } from '../js/guide-store.mjs';

const file=fields=>JSON.stringify({format:'leyra.guide-draft',version:1,content:{character:'Example',playstyles:[{name:'DPS'},{name:'Support'}],...fields}});
test('import keeps two modes but strips status, roles and authorship from the supplied file',()=>{
  const parsed=parseGuideDraft(file({role:'owner',status:'published',author:'untrusted',playstyles:[{name:'DPS',id:'untrusted'},{name:'Support'}]}));
  assert.deepEqual(parsed.playstyles.map(x=>[x.name,x.id]),[['DPS','style-1'],['Support','style-2']]);
  assert.equal(parsed.status,undefined);
  assert.equal(parsed.author,undefined);
  assert.equal(parsed.role,undefined);
});
test('import only creates a private draft and never replaces an existing draft',()=>{
  const author={id:'creator',name:'Creator',role:'creator'};
  const store=createGuideStore();
  const content=parseGuideDraft(file({tagline:'Original draft.'}));
  assert.throws(()=>store.createDraft({id:'reader',role:'reader'},{character:content.character,importedContent:content}),GuidePermissionError);
  const draft=store.createDraft(author,{character:content.character,importedContent:content});
  assert.equal(draft.status,'draft');
  assert.equal(draft.authorId,author.id);
  assert.equal(store.published('example'),null);
  assert.throws(()=>store.createDraft(author,{character:content.character,importedContent:{...content,tagline:'Overwrite'}}),/existing draft/);
  assert.equal(store.draft(author,draft.id).content.tagline,'Original draft.');
});
test('malformed files, huge drafts and duplicate extra slots are refused',()=>{
  assert.throws(()=>parseGuideDraft('not a file'),/Guide Draft/);
  assert.throws(()=>parseGuideDraft(file({tagline:'x'.repeat(70000)})),/Guide Draft/);
  assert.throws(()=>parseGuideDraft(file({playstyles:[{name:'A',teams:[{name:'Test',members:['a','b','c','d','e']}]}]})),/Guide Draft/);
});
