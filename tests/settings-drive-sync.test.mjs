import test from 'node:test';
import assert from 'node:assert/strict';
import { createDriveSync, driveFingerprint, syncCooldown, manualSyncCooldown, driveSyncDecision, usesDriveAutoSync } from '../js/settings-drive-sync.mjs';
import { connectDriveFiles, maskDriveEmail } from '../js/settings-backup-drive.mjs';

function harness(overrides = {}) {
  let time = 0, value = 'a', remote, authenticated = true;
  const uploads = [], updates = [];
  const sync = createDriveSync({
    now:()=>time, valid:()=>authenticated, jitter:()=>0,
    readLocal:async()=>({backup:{data:value}, fingerprint:value}),
    latest:async()=>remote,
    upload:async (_, fingerprint)=>{
      uploads.push(fingerprint);
      return remote = {id:String(uploads.length),appProperties:{leyraFingerprint:fingerprint}};
    },
    publish: info => updates.push(info), ...overrides,
  });
  return {sync,uploads,updates,setTime:t=>time=t,change:v=>value=v,remote:file=>remote=file,expire:()=>authenticated=false};
}
test('auto-sync requires opt-in and batches changes behind a five minute upload cooldown', async ()=>{
  assert.equal(syncCooldown,300_000);
  const h=harness();
  await h.sync.tick();
  assert.deepEqual(h.uploads,[]);
  h.sync.start();
  await h.sync.tick();
  h.change('b');
  h.setTime(syncCooldown-1);
  await h.sync.tick();
  h.change('c');
  h.setTime(syncCooldown);
  await h.sync.tick();
  h.setTime(10*syncCooldown);
  await h.sync.tick();
  assert.deepEqual(h.uploads,['a','c']);
  h.sync.stop();
  h.change('d'); await h.sync.tick();
  assert.deepEqual(h.uploads,['a','c']);
});

test('different remote data pauses until that specific snapshot is reviewed',async ()=>{
  const h = harness();
  h.remote({id:'other',appProperties:{leyraFingerprint:'other'}});
  h.sync.start();
  await h.sync.tick();
  assert.equal(h.updates.at(-1).state,'review');
  h.sync.stop(); h.sync.start();
  assert.equal(h.updates.at(-1).state,'review');
  assert.equal(h.sync.accept('incorrect'),false);
  assert.deepEqual(h.uploads,[]);
  assert.equal(h.sync.accept('other'),true);
  await h.sync.tick();
  assert.deepEqual(h.uploads,['a']);
  h.expire();
  await h.sync.tick();
  assert.equal(h.updates.at(-1).state,'reconnect');
});

test('Drive throttle preserves local data and honours Retry-After with no immediate retry',async ()=>{
  let attempts = 0;
  const h=harness({upload:async()=>{
    if (++attempts===1) throw Object.assign(new Error(),{code:'drive-throttled',retryMs:180_000});
    return {id:'confirmed'};
  }});
  h.sync.start(); await h.sync.tick();
  assert.match(h.updates.at(-1).message,/saved in this browser/);
  h.setTime(syncCooldown-1); await h.sync.tick();
  assert.equal(attempts,1);
  h.setTime(syncCooldown); await h.sync.tick();
  assert.equal(attempts,2);
  assert.equal(h.updates.at(-1).state,'synced');
});

test('Drive distinguishes quota errors from permissions and only queries auto snapshots when requested', async ()=>{
  const session={token:'dummy',expires:Date.now()+60_000};
  const limited=connectDriveFiles(session,async()=>Response.json({}, {status:429,headers:{'Retry-After':'180'}}));
  await assert.rejects(limited.list(),{code:'drive-throttled',retryMs:180_000});
  const quota=connectDriveFiles(session,async()=>Response.json({error:{errors:[{reason:'userRateLimitExceeded'}]}},{status:403}));
  await assert.rejects(quota.list(),{code:'drive-throttled'});
  const denied=connectDriveFiles(session,async()=>Response.json({}, {status:403}));
  await assert.rejects(denied.list(),error=>!error.code);
  await connectDriveFiles(session,async url=>{
    assert.match(new URL(url).searchParams.get('q'),/key='leyraMode' and value='auto'/);
    return Response.json({files:[]});
  }).list({autoOnly:true});
});

test('identical data does not become dirty just because a backup is newer',async ()=>{
  assert.equal(await driveFingerprint({createdAt:'first',data:{a:42}}),await driveFingerprint({createdAt:'second',data:{a:42}}));
});

test('Dev does not reuse production OAuth on either origin', async ()=>{
  const previous = globalThis.location;
  try {
    globalThis.location = {origin:'https://leyra.org'};
    let {driveClientId} = await import('../js/settings-backup-drive.mjs?test=main');
    assert.equal(driveClientId,'');
    globalThis.location = {origin:'https://leyra-moe.github.io'};
    ({driveClientId} = await import('../js/settings-backup-drive.mjs?test=dev'));
    assert.equal(driveClientId,'');
  } finally { if (previous === undefined) delete globalThis.location; else globalThis.location = previous; }
});

test('idle polling waits five minutes and does not change the last successful sync time',async ()=>{
  let time=10_000, checks=0, uploaded;
  const timestamps=[];
  const sync=createDriveSync({
    now:()=>time, readLocal:async()=>({backup:{},fingerprint:'a'}),
    latest:async()=>{checks++;return uploaded;},
    upload:async()=>uploaded={id:'one',appProperties:{leyraFingerprint:'a'}},
    publish:info=>{if(Number.isFinite(info.syncedAt)) timestamps.push(info.syncedAt);},
  });
  sync.start(); await sync.tick();
  time+=syncCooldown-1; await sync.tick();
  assert.equal(checks,1);
  time++; await sync.tick();
  assert.equal(checks,2);
  assert.deepEqual(timestamps,[10_000]);
});

test('role defaults and manual cooldown leave Members and Beta users on manual sync',()=>{
  assert.equal(manualSyncCooldown,120_000);
  for (const role of ['Supporter','Developer','Owner']) assert.equal(usesDriveAutoSync(role),true);
  for (const role of ['Beta','Member',null]) assert.equal(usesDriveAutoSync(role),false);
});
test('manual decisions use local data only after explicitly selecting the currently listed backup',()=>{
  const existing={id:'old'};
  assert.equal(driveSyncDecision(existing,'local'),'review');
  assert.equal(driveSyncDecision(existing,'local','old'),'upload');
  assert.equal(driveSyncDecision({id:'new'},'local','old'),'review');
  assert.equal(driveSyncDecision({id:'new',appProperties:{leyraFingerprint:'local'}},'local','old'),'current');
  assert.equal(driveSyncDecision(null,'local'),'upload');
});
test('choosing the browser replaces no older backups and still respects the uptime cooldown',async ()=>{
  const h=harness();
  h.sync.start(); await h.sync.tick();
  h.change('b');
  h.remote({id:'different'});
  h.setTime(syncCooldown); await h.sync.tick();
  assert.equal(h.updates.at(-1).state,'review');
  assert.equal(h.sync.keepLocal('wrong'),false);
  assert.equal(h.sync.keepLocal('different'),true);
  await h.sync.tick();
  assert.deepEqual(h.uploads,['a','b']);
});
test('only the masked Google account is returned to the UI',async ()=>{
  assert.equal(maskDriveEmail('JAMES@example.com'),'J•••••ES@…');
  assert.equal(maskDriveEmail('AB@example.com'),'A•••••@…');
  assert.equal(maskDriveEmail('invalid'),'');
  assert.equal(maskDriveEmail('JAMES@GMAIL.COM'),'J•••••ES@gmail.com');
  assert.equal(maskDriveEmail('JAMES@gmail.com.example'),'J•••••ES@…');
  const account=await connectDriveFiles({token:'dummy',expires:Date.now()+60_000},async url=>{
    const target=new URL(url);
    assert.equal(target.pathname,'/drive/v3/about');
    assert.equal(target.searchParams.get('fields'),'user(emailAddress)');
    return Response.json({user:{emailAddress:'JAMES@example.com'}});
  }).maskedAccount();
  assert.equal(account,'J•••••ES@…');
});
