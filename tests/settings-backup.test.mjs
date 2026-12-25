import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBackup, backupFormat, importBackupJson, makeBackup, parseBackup, planBackup } from '../js/settings-backup-data.mjs';
import { achievementStorageKey } from '../js/achievement-storage.mjs';
import { browserCollectionKey, emptyCollection } from '../js/collection-data.mjs';
import { connectDriveFiles } from '../js/settings-backup-drive.mjs';
import { backupSettings } from '../js/settings-backup.mjs';

const profile = 'p-' + 'e'.repeat(32);
const uid = '742227144';
const owner = 'demo-owner';
const collection = (rows = {}) => ({...emptyCollection(),characters:rows});
const wishRows = (...ids) => ({format:'leyra.wishes',version:1,accounts:ids.length ? [{uid,coverage:[],pulls:ids.map(id =>
  ({id,banner:'301',rank:4,time:'2026-12-01 11:22:33',name:'Test item',itemId:null}))}] : []});
const backup = data => ({format:backupFormat,version:1,data});
function storage(entries={}) {
  const values = new Map(Object.entries(entries).map(([k,v])=>[k,JSON.stringify(v)]));
  return {get length() { return values.size; },key:i=>[...values.keys()][i] ?? null,getItem:k=>values.get(k)??null,
    setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
}
const sourceKey = browserCollectionKey + ':' + owner + '/' + profile;

test('export takes only selected browser keys and collections of the active Leyra account', () => {
  const local = storage({[sourceKey]:{collection:collection({'c-1':{owned:true}}),showcase:[{private:true}]},
    [sourceKey.replace(owner,'other')]:{collection:collection({'c-3':{owned:true}})},'sb-session':{token:'private-token'},
    'leyra-achievement-progress:other':{completed:['900']}});
  const file = makeBackup(local,wishRows('11'),owner);
  const output = JSON.stringify(file);
  assert.deepEqual(file.data.collection.linked.map(x=>x.profile),[profile]);
  assert.doesNotMatch(output,/private-token|showcase":|c-3|"900"|demo-owner/);
  assert.equal(file.data.wishes.accounts[0].pulls.length,1);
});

test('preview is read-only and apply keeps existing collection rows and merges wishes and progress', async () => {
  const local = storage({[browserCollectionKey]:collection({'c-1':{owned:true,level:90}})});
  const plan = planBackup(backup({wishes:wishRows('11','12'),collection:{browser:collection({'c-1':{owned:false},'c-2':{owned:true}})},
    achievements:{browser:['80001']},calculatorFavorites:['c-1']}),local,{revision:2,document:wishRows('11')});
  assert.deepEqual(plan.summary,{wishes:1,duplicates:1,collections:1,achievements:1,favorites:1,skipped:0});
  assert.equal(local.getItem('leyra-achievement-progress:guest'),null);
  let saved;
  await applyBackup(plan,local,async (revision,wishes)=>{assert.equal(revision,2);saved=wishes;});
  assert.equal(saved.accounts[0].pulls.length,2);
  assert.equal(JSON.parse(local.getItem(browserCollectionKey)).characters['c-1'].level,90);
  assert.deepEqual(JSON.parse(local.getItem('leyra-achievement-progress:guest')).completed,['80001']);
});

test('linked collection is skipped while signed out or not linked; valid links retain their cached Showcase', async () => {
  const local = storage({[sourceKey]:{collection:collection(),showcase:[{id:'cached'}]}});
  const file = backup({collection:{linked:[{profile,collection:collection({'c-4':{owned:true}})}]}});
  const current = {revision:null,document:wishRows()};
  assert.equal(planBackup(file,local,current).summary.skipped,1);
  assert.equal(planBackup(file,local,current,{owner}).summary.skipped,1);
  const plan = planBackup(file,local,current,{owner,linkedProfiles:[profile]});
  await applyBackup(plan,local,()=>assert.fail('should not write wishes'));
  assert.deepEqual(JSON.parse(local.getItem(sourceKey)),{collection:collection({'c-4':{owned:true}}),showcase:[{id:'cached'}]});
});

test('restore rejects invalid entries, checks for concurrent edits and rolls back if wish storage rejects', async () => {
  assert.throws(()=>parseBackup(backup({calculatorFavorites:['__proto__']})),/valid Leyra backup/);
  assert.throws(()=>parseBackup({...backup({}),version:2}),/valid Leyra backup/);
  const local = storage();
  const file = backup({calculatorFavorites:['c-1'],wishes:wishRows('11')});
  const state = {revision:1,document:wishRows()};
  const plan = planBackup(file,local,state);
  await assert.rejects(applyBackup(plan,local,()=>Promise.reject(new Error('conflict'))),/conflict/);
  assert.equal(local.getItem('leyra.planner.favorite-characters.v1'),null);
  local.setItem('leyra.planner.favorite-characters.v1','["c-2"]');
  await assert.rejects(applyBackup(plan,local,()=>assert.fail('should not save')),/another tab/);
});

test('Drive HTTP actions stay scoped to the app’s files and refuse a foreign upload destination', async () => {
  const session={token:'dummy',expires:Date.now()+60_000};
  const calls=[];
  const files=connectDriveFiles(session,async (url,options)=>{
    calls.push([url,options]);
    if (url.includes('uploadType')) return new Response(null,{status:200,headers:{Location:'https://example.com/upload/drive/v3/files'}});
    return Response.json({files:[{id:'ok',name:'Leyra-Backup.json'}]});
  });
  assert.match((await files.list())[0].name,/Leyra-Backup/);
  assert.match(new URL(calls[0][0]).searchParams.get('q'),/appProperties.*leyra-backup-v1/);
  await assert.rejects(files.save(backup({}),'backup.json'),/valid upload address/);
  assert.equal(calls.length,4);
  assert.equal(calls.at(-1)[1].headers.Authorization,'Bearer dummy');
  assert.equal(calls.at(-1)[1].redirect,'error');
  assert.match(backupSettings(),/Export JSON/);
});

test('Drive creates its own nested folders on first save, then reuses them without overwriting files', async () => {
  const session={token:'dummy',expires:Date.now()+60_000};
  const folders=[];
  const uploads=[];
  const files=connectDriveFiles(session,async (url,options)=>{
    const target=new URL(url);
    if (target.searchParams.has('uploadType')) {
      uploads.push(JSON.parse(options.body));
      return new Response(null,{headers:{Location:'https://www.googleapis.com/upload/drive/v3/files?upload_id=test'}});
    }
    if (options.method === 'PUT') return Response.json({id:'uploaded'});
    if (options.method === 'POST') {
      const entry={...JSON.parse(options.body),id:'folder-'+folders.length};
      folders.push(entry);
      return Response.json({id:entry.id});
    }
    const q=target.searchParams.get('q');
    if (q.includes("key='leyraType'")) return Response.json({files:[{id:'legacy',name:'Old backup.json'}]});
    assert.match(q,/trashed = false and mimeType = 'application\/vnd.google-apps.folder'/);
    const matches=folders.filter(e=>q.includes("'" + e.parents[0] + "' in parents") && q.includes("value='" + e.appProperties.leyraFolder + "'"));
    return Response.json({files:matches});
  });
  assert.equal((await files.list())[0].id,'legacy');
  assert.equal(folders.length,0);
  await files.save(backup({}),'backup-one.json');
  await files.save(backup({}),'backup-two.json');
  assert.deepEqual(folders.map(f=>[f.name,f.parents]),[['leyra.org',['root']],['Backups',['folder-0']]]);
  assert.deepEqual(uploads.map(f=>[f.name,f.parents]),[['backup-one.json',['folder-1']],['backup-two.json',['folder-1']]]);
});

test('Data import supports the previous separate Leyra files', async () => {
  const local = storage();
  const rawWish = {uid,wishes:[{id:'12',gacha_type:'301',rank_type:'4',time:'2026-12-01 11:22:33',name:'Test item'}]};
  assert.equal(importBackupJson(rawWish).data.wishes.accounts[0].pulls[0].id,'12');
  const character = collection({'c-1':{owned:true}});
  assert.deepEqual(importBackupJson(character).data.collection.browser,character);
  const old = {format:'leyra-achievements',version:1,completed:['10001','10001']};
  const source = importBackupJson(old,owner);
  const state = {revision:0,document:wishRows()};
  await applyBackup(planBackup(source,local,state,{owner}),local,()=>assert.fail('should not write wishes'));
  assert.deepEqual(JSON.parse(local.getItem('leyra-achievement-progress:' + owner)).completed,['10001']);
  assert.equal(planBackup(source,local,state,{owner}).summary.achievements,0);
});

test('one file contains checks, marked characters and wishes; linked checks only restore to linked profiles', async () => {
  const otherProfile = 'p-' + 'f'.repeat(32);
  const local = storage({
    [achievementStorageKey(owner)]:{completed:['20001']},
    [achievementStorageKey(owner, profile)]:{completed:['20002','20003']},
    [achievementStorageKey(owner, otherProfile)]:{completed:['20004']},
    [browserCollectionKey]:collection({'c-1':{owned:true}}),
  });
  const file = makeBackup(local,wishRows('11'),owner);
  assert.deepEqual(file.data.achievements.account,['20001']);
  assert.deepEqual(file.data.achievements.linked.map(row => row.profile).sort(),[profile,otherProfile].sort());
  assert.equal(file.data.collection.browser.characters['c-1'].owned,true);
  assert.equal(file.data.wishes.accounts[0].pulls.length,1);
  assert.deepEqual(makeBackup(local,wishRows(),undefined).data.achievements.linked ?? [],[]);
  const without = makeBackup(local,wishRows(),owner,{includeAchievements:false}).data.achievements;
  assert.deepEqual([without.account ?? [], without.browser ?? [], without.linked ?? []],[[],[],[]]);
  // Restoring into another browser only writes progress for profiles linked to this account.
  const target = storage();
  const plan = planBackup(file, target, {document:wishRows(),revision:0}, { owner, linkedProfiles:[profile] });
  assert.equal(plan.summary.skipped >= 1, true);
  await applyBackup(plan, target, async () => {});
  assert.deepEqual(JSON.parse(target.getItem(achievementStorageKey(owner, profile))).completed.sort(),['20002','20003']);
  assert.equal(target.getItem(achievementStorageKey(owner, otherProfile)),null);
});
