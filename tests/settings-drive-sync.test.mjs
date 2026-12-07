import test from 'node:test';
import assert from 'node:assert/strict';
import { createDriveSync, driveFingerprint, syncCooldown } from '../js/settings-drive-sync.mjs';
import { connectDriveFiles } from '../js/settings-backup-drive.mjs';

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
test('auto-sync requires opt-in and batches changes behind a two minute upload cooldown', async ()=>{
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
  h.setTime(179_999); await h.sync.tick();
  assert.equal(attempts,1);
  h.setTime(180_000); await h.sync.tick();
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
