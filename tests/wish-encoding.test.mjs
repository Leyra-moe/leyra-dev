import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wishItemDetails, knownWishItem } from '../js/wish-item-identity.mjs';
import { wishItemPosition } from '../js/wish-item-icons.mjs';
import { bannerSummary, mergeWishFile, parseWishFile } from '../js/wish-data.mjs';

const names = [['MagiefÃ¼hrer','Magic Guide'],['KÃ¼hle Klinge','Cool Steel'],
  ['Eid des ScharfschÃ¼tzen',"Sharpshooter's Oath"],['Schwert der DÃ¤mmerung','Harbinger of Dawn']];
const fakeUid = '799987614';
const id = '1700000000000000001';
const time = '2026-11-04 23:10:47';

test('legacy garbled names resolve to canonical items and icons without mutating browser history',()=>{
  for (const [bad,expected] of names) {
    const old = Object.freeze({name:bad,rank:3,itemId:null});
    const recovered = wishItemDetails(old);
    assert.equal(recovered?.name,expected,bad);
    assert.ok(Number.isInteger(wishItemPosition({itemId:recovered?.id,name:recovered?.name})),bad);
    assert.equal(old.name,bad);
    assert.equal(old.itemId,null);
  }
  assert.equal(knownWishItem('Not a real item Ã¼',3),null);
  assert.equal(knownWishItem('MagiefÃ¼hrer',5),null);
});

test('older corrupted copy pairs with the clean pull while keeping distinct copies intact',()=>{
  const legacy = { format:'leyra.wishes',version:1,accounts:[{uid:fakeUid,pulls:[
    { id:'legacy:302:2026-11-04_23:10:47:weapon:magiefahrer:1',banner:'302',name:'MagiefÃ¼hrer',rank:3,time,legacyOrder:0 },
  ]}] };
  const clean = parseWishFile({uid:fakeUid,wishes:[
    {id,gacha_type:'302',name:'Magic Guide',rank_type:'3',time},
    {id:'1700000000000000002',gacha_type:'302',name:'Magic Guide',rank_type:'3',time},
  ]});
  const result=mergeWishFile(legacy,clean);
  assert.equal(result.preview[0].total,2);
  assert.equal(result.preview[0].duplicates,1);
  assert.equal(legacy.accounts[0].pulls.length,1);
});

test('history shows current pity distinct from gaps; a newest 5-star resets current pity',()=>{
  const source=readFileSync(new URL('../js/wish-counter.mjs',import.meta.url),'utf8');
  assert.match(source,/Current 5★ pity:/);
  assert.match(source,/Gap is the distance between pulls of the same rarity/);
  const input=parseWishFile({uid:fakeUid,wishes:[
    {id,gacha_type:'302',name:"Wolf's Gravestone",rank_type:'5',time},
  ]});
  assert.equal(bannerSummary(input.accounts[0],'302').fiveStatus.count,0);
});
