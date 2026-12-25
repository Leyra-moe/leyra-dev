import { api } from './api.mjs?v=20261225.build-comparison';
import { demoUid } from './demo-owner.mjs?v=20261225.build-comparison';
import { loadEnkaUid, openedEnkaBuild, openedEnkaProfile } from './dev-enka.mjs?v=20261224.player-cards-b';

export const publicDevShowcaseEndpoint = 'https://api.leyra.moe/functions/v1/leyra';
export const isDemoShowcaseUid = uid => uid === demoUid;
const profileId = /^p-[0-9a-f]{32}$/;
const buildId = /^b-[0-9a-f]{32}$/;
const demoProfileId = 'p-00000000000000000000000000000001';
const privateItem = row => row?.archivePrivate === true || row?.private === true || row?.public === false
  || ['private','hidden','unlisted','removed'].includes(String(row?.visibility ?? '').toLowerCase());

export async function readPublicDevShowcase(action, options = {}, fetcher = globalThis.fetch) {
  let body;
  if (action === 'players') {
    const query = typeof options.query === 'string' ? options.query.trim().slice(0,80) : '';
    if (query.length < 2) return {rows:[],hasMore:false};
    body = {action,query,offset:Number.isSafeInteger(options.offset) ? Math.min(380,Math.max(0,options.offset)) : 0};
  } else if (action === 'profile' && profileId.test(options.id ?? '') && options.id !== demoProfileId
    || action === 'build' && buildId.test(options.id ?? '')) {
    body = {action,id:options.id};
  } else {
    throw new Error('Unsupported public Showcase read.');
  }
  let response;
  try {
    response = await fetcher(publicDevShowcaseEndpoint,{
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body),
      credentials:'omit', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(10000),
    });
  } catch {
    throw new Error('Public Showcase search is unavailable on Dev right now. Try leyra.moe.');
  }
  if (response.status === 404 && action !== 'players') return null;
  if (response.status === 429) throw new Error('Public Showcase search is busy. Please try again in a minute.');
  if (!response.ok) throw new Error('Public Showcase search is unavailable on Dev right now. Try leyra.moe.');
  const result = await response.json();
  if (action === 'players') {
    return {rows:Array.isArray(result?.rows) ? result.rows : [],hasMore:result?.hasMore === true};
  }
  if (!result || result.id !== options.id || privateItem(result)) return null;
  if (action === 'profile') {
    const showcase = Array.isArray(result.showcase)
      ? result.showcase.filter(row => buildId.test(row?.id ?? '') && !privateItem(row)) : [];
    return {...result,showcase,initialShowcaseBuild:null,devPublicReadOnly:true};
  }
  return {...result,devPublicReadOnly:true};
}

export function readDevShowcaseProfile(id) {
  const opened = openedEnkaProfile(id);
  if (opened) return Promise.resolve(opened);
  return id === demoProfileId ? api('profile',{id,includePrivate:true}) : readPublicDevShowcase('profile',{id});
}

export function loadDevShowcaseUid(uid) {
  if (isDemoShowcaseUid(uid)) return readDevShowcaseProfile(demoProfileId);
  return loadEnkaUid(uid);
}

export function readDevShowcaseBuild(id) {
  const opened = openedEnkaBuild(id);
  if (opened) return Promise.resolve(opened);
  return buildId.test(id) ? readPublicDevShowcase('build',{id}) : api('build',{id,includePrivate:true});
}
