import test from 'node:test';
import assert from 'node:assert/strict';
import { showcaseNamecard } from '../js/showcase-namecard.mjs';
import { showcaseDemoRows } from '../js/showcase-demo.mjs';
import { rememberShowcase, recentShowcases } from '../js/showcase-recent.mjs';
const approved = 'https://enka.network/ui/UI_NameCardPic_Ayaka_P.jpg';
test('The directory accepts game namecards only', () => {
  assert.equal(showcaseNamecard(approved), approved);
  assert.equal(showcaseNamecard(approved+'?external=1'), null);
  assert.equal(showcaseNamecard('https://unrelated.test/ui/UI_NameCardPic_Ayaka_P.jpg'), null);
  assert.equal(showcaseNamecard('https://enka.network/ui/UI_AvatarIcon_Ayaka.png'), null);
  assert(showcaseDemoRows().rows.every(row=>showcaseNamecard(row.namecard)));
});
test('A visited profile keeps its safe public namecard and UID locally', () => {
  let value;
  const store={getItem:()=>value,setItem:(_,data)=>{value=data;}};
  rememberShowcase({id:'p-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',name:'Test',namecard:approved,uid:'743000002'},store);
  assert.deepEqual(recentShowcases(store),[{id:'p-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',name:'Test',namecard:approved,uid:'743000002'}]);
});
