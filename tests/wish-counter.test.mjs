import test from 'node:test';
import assert from 'node:assert/strict';
import { assignPaimonUids, readPaimonExport } from '../js/wish-paimon.mjs';
import { wishItems } from '../js/wish-items.mjs';
import { bannerSummary, makeWishBackup, mergeWishFile, parseWishFile } from '../js/wish-data.mjs';

const uid = '712345678';
const other = '812345678';
const id = n => String(1700000000000000000n + BigInt(n));
const wish = (n, banner = '301', rank = 3) => ({
  id: id(n), banner, rank, time: '2026-12-04 10:00:00', name: rank === 5 ? 'Amber' : 'Debate Club',
});
const empty = { accounts: [] };
const data = (pulls, account = uid) => parseWishFile({
  format: 'leyra.wishes', version: 1, accounts: [{ uid: account, pulls }],
});
const confirm = (...keys) => new Set(keys.map(key => uid + ':' + key));
const account = document => document.accounts[0];

test('merges overlap by full-precision ID and preserves older wishes', () => {
  const first = mergeWishFile(empty, data([wish(1), wish(2, '301', 5), wish(3)])).document;
  const { document, preview } = mergeWishFile(first, data([wish(3), wish(4), wish(4)]));
  assert.deepEqual(account(document).pulls.map(row => row.id), [1, 2, 3, 4].map(id));
  assert.deepEqual(preview, [{ uid, added: 1, duplicates: 2, previous: 3, total: 4 }]);
});

test('confirmed overlapping ranges can establish pity but disjoint or contradicted ranges cannot', () => {
  const start = mergeWishFile(empty, data([wish(2, '301', 5), wish(4)]), confirm('301')).document;
  assert.equal(bannerSummary(account(start), '301').pity, 1);
  const disjoint = mergeWishFile(start, data([wish(5), wish(6)]), confirm('301')).document;
  assert.equal(bannerSummary(account(disjoint), '301').pity, null);
  const overlap = mergeWishFile(start, data([wish(4), wish(5), wish(6)]), confirm('301')).document;
  assert.equal(bannerSummary(account(overlap), '301').pity, 3);
  assert.equal(bannerSummary(account(mergeWishFile(overlap, data([wish(3)])).document), '301').pity, null);
  assert.equal(bannerSummary(account(mergeWishFile(overlap, data([wish(7)])).document), '301').pity, null);
  assert.equal(bannerSummary(account(mergeWishFile(empty, data([wish(2, '301', 5), wish(4)])).document), '301').pity, null);
  const unknownRarity = mergeWishFile(empty, data([wish(2, '301', 5), wish(4, '301', null)]), confirm('301')).document;
  assert.equal(bannerSummary(account(unknownRarity), '301').pity, null);
});

test('Character Event and Event-2 share pity, the four other pools are independent', () => {
  const input = data([wish(1, '301', 5), wish(2, '302', 5), wish(3, '200', 5), wish(4, '500', 5), wish(5, '100', 5),
    wish(6, '400'), wish(7, '301', 4), wish(8, '302')]);
  const result = account(mergeWishFile(empty, input, confirm('301', '302', '200', '500', '100')).document);
  assert.equal(bannerSummary(result, '301').pity, 2);
  assert.equal(bannerSummary(result, '302').pity, 1);
  for (const key of ['200', '500', '100']) assert.equal(bannerSummary(result, key).pity, 0);
});

test('Wish History remains conservative, duplicates are per UID, and native JSON round-trips', async () => {
  const history = { uid: other, wishes: [
    { id: id(1), gacha_type: '301', item_id: '10000021', rank_type: '5', time: '2026-12-04 10:00:00' },
  ] };
  const first = mergeWishFile(empty, data([wish(1, '301', 5), wish(2)]), confirm('301')).document;
  const { document } = mergeWishFile(first, parseWishFile(history));
  assert.equal(document.accounts.length, 2);
  assert.equal(account(document).pulls.length, 2);
  assert.equal(bannerSummary(document.accounts[1], '301').pity, null);
  assert.deepEqual(mergeWishFile(empty, parseWishFile(JSON.parse(JSON.stringify(document)))).document, document);
  assert.throws(() => mergeWishFile(document, data([wish(1, '302', 5)])), /disagree/);
  assert.throws(() => data([{ ...wish(1), id: Number(id(1)) }]), /invalid ID/);
});


const legacy = (item, type = 'weapon') => ({ id:item, type, time:'2026-12-04 10:00:00' });

test('Paimon backup uses item slugs not Wish IDs, ignores unrelated keys and requires missing UIDs', () => {
  const native = {
    'wish-uid':Number(uid),
    'wish-counter-character-event':{ pulls:[legacy('debate_club'), legacy('amber','character'), legacy('debate_club')] },
    'account2-wish-counter-chronicled':{ pulls:[legacy('unknown_3_star','unknown_3_star')] },
    'account3-wish-counter-standard':{ total:77 },
    'patreon-token':'not-imported',
  };
  const groups = readPaimonExport(native, wishItems);
  assert.deepEqual(groups.map(a => a.uid), [uid,'']);
  assert.throws(() => assignPaimonUids(groups, []), /unique Genshin UID/);
  assert.throws(() => assignPaimonUids(groups, [null, uid]), /unique Genshin UID/);
  const input = assignPaimonUids(groups, ['ignored', other]);
  assert.deepEqual(input.accounts.map(a => a.uid), [uid,other]);
  assert.deepEqual(input.accounts[0].pulls.map(p => [p.name,p.rank]), [
    ['Debate Club',3], ['Amber',4], ['Debate Club',3],
  ]);
  assert.equal(input.accounts[1].pulls[0].rank,3);
  assert.equal(new Set(input.accounts[0].pulls.map(p => p.id)).size,3);
  const first = mergeWishFile(empty,input).document;
  const { document, preview } = mergeWishFile(first,input);
  assert.deepEqual(preview.map(row => [row.added,row.duplicates]), [[0,3],[0,1]]);
  assert.deepEqual(mergeWishFile(empty, parseWishFile(JSON.parse(JSON.stringify(document)))).document,document);
  assert.ok(!JSON.stringify(input).includes('patreon-token'));
  assert.ok(input.accounts[0].pulls.every(p => p.id.startsWith('legacy:')));
  assert.equal(readPaimonExport({ 'other-token':'ignored' }), null);
  assert.throws(() => readPaimonExport({ 'wish-uid':uid, 'wish-counter-standard':{pulls:[{...legacy('debate_club'),uid:other}]} }), /UID/);
});

const legacyDocument = (pulls, uidForImport = uid) => assignPaimonUids(readPaimonExport({
  'wish-uid':uidForImport, 'wish-counter-character-event':{ pulls },
}, wishItems), []);

test('Paimon first, Leyra JSON after: keep old wishes, replace overlaps, add only new pulls', () => {
  const oldest = {...legacy('debate_club'),time:'2026-12-03 10:00:00'};
  const first = mergeWishFile(empty,legacyDocument([oldest,legacy('debate_club')])).document;
  const incoming = parseWishFile({uid,wishes:[
    { id:id(1), gacha_type:'400', item_id:'12305', rank_type:'3', name:'Debate Club', time:'2026-12-04 10:00:00' },
    { id:id(2), gacha_type:'301', item_id:'12305', rank_type:'3', name:'Debate Club', time:'2026-12-05 10:00:00' },
  ]});
  const result = mergeWishFile(first,incoming);
  assert.deepEqual(result.preview,[{uid,added:1,duplicates:1,previous:2,total:3}]);
  assert.deepEqual(account(result.document).pulls.map(p=>p.id),[account(first).pulls[0].id,id(1),id(2)]);
  const roundTrip = parseWishFile(JSON.parse(JSON.stringify(result.document)));
  assert.equal(mergeWishFile(roundTrip,incoming).preview[0].added,0);
  assert.equal(mergeWishFile(roundTrip,legacyDocument([oldest,legacy('debate_club')])).preview[0].added,0);
  assert.equal(mergeWishFile(data([wish(1)]),legacyDocument([legacy('debate_club')])).preview[0].total,1);
});

test('same-second identical pulls reconcile one at a time even across backups and imports', () => {
  const paimon = legacyDocument([legacy('debate_club'),legacy('debate_club')]);
  const first = mergeWishFile(paimon,data([wish(1)])).document;
  assert.equal(account(first).pulls.length,2);
  const loaded = parseWishFile(JSON.parse(JSON.stringify(first)));
  assert.equal(account(mergeWishFile(loaded,data([wish(1)])).document).pulls.length,2);
  assert.equal(account(mergeWishFile(loaded,paimon).document).pulls.length,2);
  const full = mergeWishFile(loaded,data([wish(1),wish(2),wish(3)]));
  assert.deepEqual(full.preview,[{uid,added:1,duplicates:2,previous:2,total:3}]);
  assert.deepEqual(account(full.document).pulls.map(row=>row.id),[1,2,3].map(id));
});

test('preserves ambiguous pulls and never reconciles across banners or UIDs', () => {
  const before = legacyDocument([legacy('unknown_3_star','unknown_3_star'),legacy('cool_steel')]);
  const result = mergeWishFile(before,data([wish(1)]));
  assert.equal(result.preview[0].unmatchedOverlap,true);
  assert.equal(result.preview[0].total,3);
  assert.equal(result.preview[0].duplicates,0);
  assert.equal(mergeWishFile(before,data([wish(1,'302')])).preview[0].unmatchedOverlap,undefined);
  assert.equal(mergeWishFile(before,data([wish(1)],other)).document.accounts.length,2);
});

test('10,000 Paimon pulls can be replayed and overlapping newer rows append exactly once', () => {
  const pulls = Array.from({length:10_000},(_,i) => ({
    ...legacy('debate_club'), time:new Date(1_750_000_000_000+i*60_000).toISOString().slice(0,19),
  }));
  const file = p => ({ 'wish-uid':uid, 'wish-counter-standard':{ pulls:p } });
  const ingest = p => assignPaimonUids(readPaimonExport(file(p),wishItems),[]);
  const first = mergeWishFile(empty,ingest(pulls)).document;
  assert.equal(account(first).pulls.length,10_000);
  const { document,preview } = mergeWishFile(first,ingest([...pulls.slice(-100),
    { ...legacy('debate_club'), time:'2026-12-04 10:00:00' }]));
  assert.equal(account(document).pulls.length,10_001);
  assert.equal(preview[0].duplicates,100);
  assert.equal(preview[0].added,1);
});

test('unconfirmed imports report separate estimates but never invent a missing rarity', () => {
  const pulls = [wish(1, '301', 5), wish(2, '301', 4), wish(3, '400'), wish(4, '302', 5), wish(5, '200')];
  const saved = account(mergeWishFile(empty, data(pulls)).document);
  const char = bannerSummary(saved, '301');
  assert.deepEqual([char.pity, char.sinceFour, char.recordedSinceFive, char.recordedSinceFour], [null, null, 2, 1]);
  assert.equal(bannerSummary(saved, '302').recordedSinceFive, 0);
  assert.equal(bannerSummary(saved, '302').recordedSinceFour, null);
  assert.equal(bannerSummary(saved, '200').recordedSinceFive, null);
  const uncertain = account(mergeWishFile(empty, data([...pulls, wish(6, '301', null), wish(7, '301', 4)])).document);
  const summary = bannerSummary(uncertain, '301');
  assert.equal(summary.recordedSinceFive, null);
  assert.equal(summary.recordedSinceFour, 0);
  const exact = bannerSummary(account(mergeWishFile(empty, data(pulls), confirm('301')).document), '301');
  assert.deepEqual([exact.pity, exact.sinceFour], [2, 1]);
});

test('Paimon stored pity survives duplicate reimport and backup, but not a changed banner snapshot', () => {
  const raw = {
    'wish-uid':uid,
    'wish-counter-character-event':{ legendary:8, rare:5, pulls:[legacy('mona','character'),legacy('debate_club')] },
    'wish-counter-weapon-event':{ legendary:81, rare:0, pulls:[legacy('debate_club')] },
    'wish-counter-standard':{ legendary:0, rare:5, pulls:[legacy('mona','character')] },
  };
  const load = raw => assignPaimonUids(readPaimonExport(raw,wishItems),[]);
  // Reimport over an older Leyra copy that did not store pity counters.
  const before = load(raw);
  delete before.accounts[0].importedCounters;
  const merged = mergeWishFile(before,load(raw));
  assert.deepEqual(merged.preview.map(x=>[x.added,x.duplicates]),[[0,4]]);
  const snapshot = account(parseWishFile(JSON.parse(JSON.stringify(merged.document))));
  const get = code => bannerSummary(snapshot,code);
  assert.deepEqual([get('301').importedPity,get('301').importedFour],[8,5]);
  assert.deepEqual([get('302').importedPity,get('302').importedFour],[null,0]);
  assert.deepEqual([get('200').importedPity,get('200').importedFour],[0,5]);
  const next = {...raw,'wish-counter-character-event':{pulls:[{...legacy('debate_club'),time:'2026-12-05 10:00:00'}]}};
  const changed = account(mergeWishFile(merged.document,load(next)).document);
  assert.equal(bannerSummary(changed,'301').importedPity,null);
  assert.equal(bannerSummary(changed,'301').recordedSinceFive,2);
  assert.equal(bannerSummary(changed,'200').importedPity,0);
});

const withTime = (n, banner, rank, time) => ({ ...wish(n, banner, rank), time });
const importedAccount = (pulls, complete = new Set()) => account(mergeWishFile(empty, data(pulls), complete).document);

test('six calendar months are banner-local, month-end clamped, and strict at the cutoff', () => {
  const snapshot = importedAccount([
    withTime(1, '301', 5, '2026-02-28 10:00:00'), withTime(2, '301', 4, '2026-02-28 09:59:59'),
    withTime(3, '301', 3, '2026-08-31 10:00:00'), withTime(4, '302', 5, '2025-01-01 10:00:00'),
    withTime(5, '302', 3, '2025-02-01 10:00:00'), withTime(6, '200', 4, '2025-01-01 10:00:00'),
  ]);
  assert.deepEqual(bannerSummary(snapshot, '301').fiveStatus, {kind:'recorded',count:2});
  assert.deepEqual(bannerSummary(snapshot, '301').fourStatus, {kind:'estimate',count:1});
  assert.deepEqual(bannerSummary(snapshot, '302').fiveStatus, {kind:'recorded',count:1});
  assert.deepEqual(bannerSummary(snapshot, '200').fourStatus, {kind:'recorded',count:0});
  assert.deepEqual(bannerSummary(snapshot, '200').fiveStatus, {kind:'recorded',count:1});
});

test('unknown tail is incomplete while over-limit known runs are inconsistent', () => {
  const reset = (banner, count) => [withTime(1, banner, 5, '2025-01-01 10:00:00'),
    ...Array.from({ length: count }, (_, n) => withTime(2+n, banner, 3, '2026-01-01 10:00:00'))];
  const five = (banner, count) => bannerSummary(importedAccount(reset(banner, count)), banner).fiveStatus;
  assert.deepEqual(five('302',79), {kind:'estimate',count:79});
  assert.deepEqual(five('302',80), {kind:'inconsistent',count:null});
  assert.deepEqual(five('301',89), {kind:'estimate',count:89});
  assert.deepEqual(five('301',90), {kind:'inconsistent',count:null});
  const unknown = importedAccount([withTime(1, '301', 5, '2025-01-01 10:00:00'),
    withTime(2, '301', null, '2026-01-01 10:00:00')]);
  assert.deepEqual(bannerSummary(unknown,'301').fiveStatus, {kind:'unavailable',count:null});
});

test('confirmed ranges and valid Paimon snapshot counters retain exact status', () => {
  const pulls = [withTime(1, '301', 5, '2025-01-01 10:00:00'),
    withTime(2, '301', 4, '2025-01-01 10:00:00'), withTime(3, '301', 3, '2026-01-01 10:00:00')];
  const exact = bannerSummary(importedAccount(pulls, confirm('301')), '301');
  assert.deepEqual(exact.fiveStatus, {kind:'exact',count:2});
  assert.deepEqual(exact.fourStatus, {kind:'exact',count:1});
  const paimon = snapshot => assignPaimonUids(readPaimonExport({ 'wish-uid':uid,
    'wish-counter-character-event':snapshot },wishItems),[]);
  const before = paimon({legendary:0, rare:4, pulls:[{...legacy('mona','character'),time:'2025-01-01 10:00:00'}]});
  const saved = bannerSummary(account(before),'301');
  assert.deepEqual(saved.fiveStatus,{kind:'exact',count:0});
  assert.deepEqual(saved.fourStatus,{kind:'exact',count:4});
  const after = mergeWishFile(before,paimon({pulls:[legacy('debate_club')]})).document;
  const stale = bannerSummary(account(after),'301');
  assert.deepEqual(stale.fiveStatus,{kind:'estimate',count:1});
  assert.deepEqual(stale.fourStatus,{kind:'unavailable',count:null});
});

test('5-star pity shows the recorded pull count when no 5-star is in the import', () => {
  const snapshot = count => importedAccount(Array.from({ length:count }, (_, n) => wish(n+1, '301', n % 10 === 0 ? 4 : 3)));
  const summary = bannerSummary(snapshot(50), '301');
  assert.equal(summary.pity, null);
  assert.deepEqual(summary.fiveStatus, {kind:'recorded',count:50});
  assert.deepEqual(bannerSummary(snapshot(50), '302').fiveStatus, {kind:'unavailable',count:null});
  assert.deepEqual(bannerSummary(snapshot(90), '301').fiveStatus, {kind:'inconsistent',count:null});
  const after = importedAccount([wish(1, '301', 5), ...Array.from({ length:4 }, (_, n) => wish(n+2, '301', 3))]);
  assert.deepEqual(bannerSummary(after, '301').fiveStatus, {kind:'recorded',count:4});
  const unknown = importedAccount([wish(1, '301', null), wish(2, '301', 3)]);
  assert.deepEqual(bannerSummary(unknown, '301').fiveStatus, {kind:'unavailable',count:null});
});

test('native Leyra export removes old Paimon metadata, preserving pulls, pity and matching links', () => {
  const time = '2026-12-04 10:00:00';
  const pm = 'pm:301:2026-12-04_10:00:00:weapon:debate_club:1';
  const document = {format:'leyra.wishes',version:1,accounts:[{
    uid,pulls:[{id:pm,banner:'301',rank:3,time,name:'Debate Club',legacyOrder:0}],
    coverage:[{banner:'301',first:pm,last:pm,count:1}],
    paimonCounters:{301:{first:pm,last:pm,count:1,legendary:5,rare:2}},
  }]};
  const backup = makeWishBackup(document);
  const bytes = JSON.stringify(backup);
  assert.doesNotMatch(bytes,/pm:|paimon|wish-counter-|leyra-wish-backup/i);
  assert.equal(backup.format,'leyra.wishes');
  assert.equal(account(backup).coverage.length,1);
  assert.equal(bannerSummary(account(backup),'301').importedPity,5);
  assert.equal(mergeWishFile(parseWishFile(backup),legacyDocument([legacy('debate_club')])).preview[0].added,0);
  const oldHybrid = {...document,accounts:[{uid,pulls:[{...wish(1),matchedPaimonId:pm}]}]};
  const restored = parseWishFile(makeWishBackup(oldHybrid));
  assert.equal(mergeWishFile(restored,legacyDocument([legacy('debate_club')])).preview[0].total,1);
});

test('mixed imports pair one copy per matching server-clock second, rarity and item', () => {
  const native = [
    {...wish(1), time:'2026-12-04 10:00:00'},
    {...wish(2), time:'2026-12-04 10:00:00'},
    {...wish(3), time:'2026-12-04 10:00:00', name:'Cool Steel'},
  ];
  const third = { ...legacy('debate_club'), time:'2026-12-04T10:00:00+01:00' };
  const old = legacyDocument([third,third,third]);
  const plain = data(native);
  for (const [first, second] of [[plain,old],[old,plain]]) {
    const merged = mergeWishFile(first,second);
    const rows = account(merged.document).pulls;
    assert.equal(rows.length,4); // third authentic same-second legacy copy stays
    assert.equal(rows.filter(row => row.id.startsWith('legacy:')).length,1);
    assert.equal(merged.preview[0].duplicates,2);
    const roundtrip = parseWishFile(JSON.parse(JSON.stringify(merged.document)));
    assert.equal(mergeWishFile(roundtrip,old).preview[0].total,4);
    assert.equal(mergeWishFile(roundtrip,plain).preview[0].total,4);
  }
  const differingZone = data([{...wish(1),time:'2026-12-04 10:00:00+02:00'}]);
  const ambiguous = mergeWishFile(differingZone,old);
  assert.equal(ambiguous.preview[0].duplicates,0);
  assert.equal(ambiguous.preview[0].total,4);
  assert.equal(ambiguous.preview[0].unmatchedOverlap,true);
  assert.equal(mergeWishFile(data(native,other),old).document.accounts.length,2);
});

test('114 wishes do not become pity even in recent, confirmed or imported snapshots', () => {
  for (const banner of ['301','302','200','500']) {
    const make = count => [wish(1,banner,5), ...Array.from({length:count}, (_,i) => wish(i+2,banner,(i+1)%8===0?4:3))];
    const limit = banner === '302' ? 80 : 90;
    const recent = importedAccount(make(114));
    const confirmed = importedAccount(make(114),confirm(banner));
    for (const fixture of [recent, confirmed, {...confirmed, importedCounters:{[banner]:{legendary:52}}}]) {
      const summary = bannerSummary(fixture,banner);
      assert.deepEqual(summary.fiveStatus,{kind:'inconsistent',count:null});
      assert.equal(summary.pity,null);
      assert.equal(summary.pulls.length,115);
    }
    assert.deepEqual(bannerSummary(importedAccount(make(limit-1),confirm(banner)),banner).fiveStatus,{kind:'exact',count:limit-1});
    const reset = [...make(limit-1),wish(limit+1,banner,5)];
    assert.deepEqual(bannerSummary(importedAccount(reset,confirm(banner)),banner).fiveStatus,{kind:'exact',count:0});
  }
  const rare = importedAccount([wish(1,'301',4),...Array.from({length:114},(_,i)=>wish(i+2))],confirm('301'));
  assert.deepEqual(bannerSummary(rare,'301').fourStatus,{kind:'inconsistent',count:null});
  assert.deepEqual(bannerSummary(importedAccount([wish(1,'301',5),wish(2,'301',null),wish(3)]),'301').fiveStatus,{kind:'unavailable',count:null});
});

test('a later recorded tail is available, but ambiguous same-second or empty tails remain unavailable', () => {
  const old = legacyDocument([legacy('mona','character'), { type:'unknown', time:'2026-12-05 10:00:00' }]);
  const later = parseWishFile({uid,wishes:[
    {id:id(1),gacha_type:'301',rank_type:'3',name:'Debate Club',time:'2026-12-05 10:00:00'},
    {id:id(2),gacha_type:'301',rank_type:'3',name:'Cool Steel',time:'2026-12-06 10:00:00'},
  ]});
  const merged = mergeWishFile(old,later).document;
  assert.equal(account(merged).pulls.length,4);
  assert.deepEqual(bannerSummary(account(merged),'301').fiveStatus,{kind:'partial',count:1});
  assert.deepEqual(bannerSummary(account(old),'301').fiveStatus,{kind:'unavailable',count:null});
});
