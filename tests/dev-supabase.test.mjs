import test from 'node:test';
import assert from 'node:assert/strict';
import { devSite,isDevWriteLocation } from '../js/dev-supabase.mjs';
import { createDemoApi,demoOwner,demoUid } from '../js/demo-owner.mjs';

test('demo is scoped to the exact Dev project path',()=>{
  assert.equal(isDevWriteLocation(new URL(devSite)),true);
  assert.equal(isDevWriteLocation(new URL('./showcase',devSite)),true);
  assert.equal(isDevWriteLocation(new URL('https://leyra.org/leyra-dev/')),false);
  assert.equal(isDevWriteLocation(new URL('https://leyra-org.github.io/leyra-dev-other/')),false);
});

test('owner simulation never sends traffic and does not issue access tokens',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',()=>{throw new Error('No external network in owner demo');});
  const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  let active=false;const opts={storage,isActive:()=>active};
  const {api}=createDemoApi(opts);
  assert.equal((await api('availability')).role,null);
  await assert.rejects(api('admin',{operation:'read',section:'users'}),/Start the local demo/);
  active=true;assert.equal((await api('availability')).role,'Owner');
  const {rows}=await api('admin',{operation:'read',section:'users'});
  const member=rows.find(x=>x.role==='Member');
  await api('admin',{operation:'change',change:'role',id:member.id,value:'Developer'});
  await assert.rejects(api('admin',{operation:'change',change:'delete-account',id:demoOwner.id}),/protected/);
  await assert.rejects(api('admin',{operation:'webhook-save',section:'discord',url:'https://example.com/'}),/disabled/);
  const added=await api('support',{operation:'create',subject:'Fake ticket',message:'Sample only'});
  assert.equal((await api('support',{operation:'get',id:added.id})).subject,'Fake ticket');
  await assert.rejects(api('import',{uid:'742227144'}),/Only fictional demo UID/);
  const sample=await api('import',{uid:demoUid});
  assert.equal((await api('profile',{id:sample.id})).uid,demoUid);
  const fresh=createDemoApi(opts);
  assert.equal((await fresh.api('admin',{operation:'read',section:'users'})).rows.find(x=>x.id===member.id).role,'Developer');
  fresh.reset();
  assert.equal((await fresh.api('admin',{operation:'read',section:'users'})).rows.find(x=>x.id===member.id).role,'Member');
  assert.equal(fetch.mock.callCount(),0);
});

test('the Dev site automatically uses Akame without session storage or a network call',async t=>{
  const loc=Object.getOwnPropertyDescriptor(globalThis,'location');
  t.after(()=>loc?Object.defineProperty(globalThis,'location',loc):delete globalThis.location);
  Object.defineProperty(globalThis,'location',{configurable:true,value:new URL(devSite)});
  const spy=t.mock.method(globalThis,'fetch',()=>{throw new Error('No external network in owner demo');});
  const {api}=await import('../js/api.mjs');
  assert.equal((await api('availability')).role,'Owner');
  assert.equal((await api('user',{operation:'me'})).profile.displayName,'Akame');
  Object.defineProperty(globalThis,'location',{configurable:true,value:new URL('https://leyra.org/')});
  await assert.rejects(api('admin',{operation:'read',section:'users'}),/only available on the Leyra Dev site/);
  assert.equal(spy.mock.callCount(),0);
});
