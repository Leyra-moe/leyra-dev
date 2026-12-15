import test from 'node:test';
import assert from 'node:assert/strict';
import { isLeyraUsername } from '../js/username.mjs';
test('validates canonical profile handles with at least three characters',()=>{
 for(const val of ['abc','l3yra','leyra.dev','leyra-dev','leyra_dev','a._-','a'.repeat(24)]) assert.equal(isLeyraUsername(val),true,val);
 for(const val of ['ab','a'.repeat(25),'a b','a💫c','a/b','a@b','a:b','a#b','..a',' a3','Äbc','ab?','a b','ABC',null]) assert.equal(isLeyraUsername(val),false,String(val));
});
test('showcases name only canonical Leyra handles and never link to a profile page', async ()=>{
 const { profile } = await import('../js/views.mjs');
 const player={verified:true,name:'Example',uid:'742227144',stats:{}};
 for(const val of ['abc','leyra.dev','leyra-dev','leyra_dev']) {
  const html=profile({...player,username:val});
  assert.ok(html.includes('<span class="uid-owner-name">@'+val+'</span>'));
  assert.ok(!html.includes('href="#users/'));
 }
 for(const val of ['ab','a/b','a💫c']) {
  const html=profile({...player,username:val});
  assert.ok(html.includes('Linked Account') && !html.includes('@'+val));
 }
});
