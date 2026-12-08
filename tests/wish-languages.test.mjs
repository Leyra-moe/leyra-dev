import test from 'node:test';
import assert from 'node:assert/strict';
import { bannerSummary, mergeWishFile, parseWishFile } from '../js/wish-data.mjs';
import { readPaimonExport, assignPaimonUids } from '../js/wish-paimon.mjs';
import { wishItems } from '../js/wish-items.mjs';
import { knownWishItem } from '../js/wish-item-identity.mjs';

const uid='712345678';
const time='2026-12-04 10:00:00';
const later='2026-12-05 10:00:00';
const empty={accounts:[]};
const formatted = [
  ["Wolf's Gravestone","Debate Club"], ['Wolfsgrab','Schlagfestes Argument'],
  ['狼の末路','理屈責め'], ['Mort-du-loup','Épée de la raison'],
  ['Lápida del Lobo','Garrote del Debate'], ['Волчья погибель','Дубина переговоров'],
  ['狼的末路','以理服人'],
];
const history = (names, alternate='12305', start=0, user=uid) => parseWishFile({uid:user,wishes:[
  {id:String(1700000000000000000n + BigInt(start)),gacha_type:'302',rank_type:'5',name:names[0],time},
  {id:String(1700000000000000001n + BigInt(start)),gacha_type:'302',rank_type:'3',name:names[1],time:later,item_id:alternate},
  {id:String(1700000000000000002n + BigInt(start)),gacha_type:'302',rank_type:'3',name:names[1],time:later,item_id:alternate},
]});
const backup = (names,user=uid) => assignPaimonUids(readPaimonExport({
  'wish-uid':user, 'wish-counter-weapon-event': { pulls:[
    {type:'weapon',id:names[0],time},
    {type:'weapon',id:names[1],time:later},
    {type:'weapon',id:names[1],time:later},
  ] },
},wishItems),[]);

test('exporting from multiple game languages preserves each official pull once, not each spelling',()=>{
  let doc=mergeWishFile(empty,history(formatted[0],'' )).document;
  for(const names of formatted.slice(1)){
    const mixed=mergeWishFile(doc,history(names,''));
    assert.equal(mixed.preview[0].added,0);
    assert.equal(mixed.preview[0].total,3);
    assert.equal(bannerSummary(mixed.document.accounts[0],'302').fiveStatus.count,2);
    assert.deepEqual(mixed.document.accounts[0].pulls.map(row=>row.itemId),['12502','12305','12305']);
    doc=mixed.document;
  }
});

test('older local-language imports without IDs and new Leyra imports dedupe one-to-one',()=>{
  const old=backup(['wolfsgrab','schlagfestes_argument']);
  const [account]=old.accounts;
  for (const row of account.pulls) row.itemId=null; // simulate an old app backup
  account.pulls[0].name='Wolfsgrab';
  account.pulls[1].name=account.pulls[2].name='Schlagfestes Argument';
  const base=parseWishFile(old);
  const seen=mergeWishFile(base,history(formatted[0])).document;
  assert.equal(seen.accounts[0].pulls.length,3);
  assert.equal(bannerSummary(seen.accounts[0],'302').fiveStatus.count,2);
  const germanAgain=mergeWishFile(seen,backup(['wolfs_gravestone','debate_club']));
  assert.equal(germanAgain.preview[0].total,3);
  assert.equal(germanAgain.preview[0].added,0);
});

test('two legacy language copies use the same positions and keep each distinct pull',()=>{
  const old=backup(['wolfsgrab','schlagfestes_argument']);
  const result=mergeWishFile(old,backup(['wolfs_gravestone','debate_club']));
  assert.equal(result.preview[0].added,0);
  assert.equal(result.preview[0].total,3);
  const french=mergeWishFile(result.document,backup(formatted[3]));
  assert.equal(french.preview[0].total,3);
});

test('different official IDs, UIDs, or numeric item IDs never collapse by translated name',()=>{
  const english=history(formatted[0]);
  assert.equal(mergeWishFile(english,history(formatted[1],'12305',10)).preview[0].total,6);
  assert.equal(mergeWishFile(english,history(formatted[1],'12305',0,'812345678')).document.accounts.length,2);
  assert.throws(()=>mergeWishFile(english,history(formatted[1],'12301')),/same UID and Wish ID disagree/);
  assert.equal(knownWishItem('Prized Isshin Blade',4,'weapon'),null);
});

test('reimport previews repair for matching copies already stored, without removing distinct pulls',()=>{
  const original=backup(['wolfsgrab','schlagfestes_argument']);
  for(const row of original.accounts[0].pulls) row.itemId=null;
  original.accounts[0].pulls[0].name='Wolfsgrab';
  original.accounts[0].pulls[1].name=original.accounts[0].pulls[2].name='Schlagfestes Argument';
  const imported=history(formatted[0]);
  const existing={ accounts:[{...original.accounts[0],pulls:[...original.accounts[0].pulls,...imported.accounts[0].pulls]}] };
  const reviewed=mergeWishFile(existing,imported);
  assert.equal(existing.accounts[0].pulls.length,6);
  assert.equal(reviewed.preview[0].total,3);
  assert.equal(reviewed.preview[0].repaired,3);
  assert.equal(bannerSummary(reviewed.document.accounts[0],'302').fiveStatus.count,2);
});
