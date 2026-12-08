import { browserCollectionKey, characterId, collectionFormat, emptyCollection, validateCollection } from './collection-data.mjs';
import { collectionScope, scopedCollectionStorageKey } from './collection-accounts.mjs?v=20261205.uid-collections';
import { maxWishFileBytes, mergeWishFile, parseWishFile } from './wish-data.mjs?v=20261208.native-wishes-compact-upcoming';
import { showcaseNamecard } from './showcase-namecard.mjs?v=20261205.showcase-namecards';
import { regions, uidRegion } from './regions.mjs';

export const backupFormat = 'leyra.backup';
export const backupMaxBytes = 48 * 1024 * 1024;
const achievementsKey = 'leyra-achievement-progress:';
const playerKey = 'leyra:player-favorites:v1';
const plannerKey = 'leyra.planner.favorite-characters.v1';
const profileId = /^p-[0-9a-f]{32}$/;
const record = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const union = (a, b) => [...new Set([...a, ...b])];
const size = value => new Blob([JSON.stringify(value)]).size;
const read = raw => raw === null ? null : JSON.parse(raw);
const invalid = () => { throw new Error('Choose a valid Leyra backup (version 1).'); };
const emptyWishes = () => ({ format:'leyra.wishes', version:1, accounts:[] });

function list(value, limit, normalize) {
  if (!Array.isArray(value) || value.length > limit) invalid();
  return value.map(value => normalize(value) ?? invalid());
}
function achievements(value) {
  return union([], list(value, 20_000, id => {
    if (typeof id === 'number' && Number.isSafeInteger(id) && id > 0) return String(id);
    return typeof id === 'string' && /^\d{1,12}$/.test(id) ? id : null;
  }));
}
function player(value) {
  if (!record(value) || typeof value.id !== 'string' || !profileId.test(value.id)) return null;
  const name = typeof value.name === 'string' ? value.name.trim().slice(0,100) : '';
  const namecard = showcaseNamecard(value.namecard);
  const avatar = typeof value.avatar === 'string' &&
    /^https:\/\/enka\.network\/ui\/UI_[a-z0-9_]+\.(?:png|jpe?g)$/i.test(value.avatar) ? value.avatar : null;
  return { id:value.id, name:name || 'Player profile', ...(namecard ? {namecard} : {}), ...(avatar ? {avatar} : {}),
    ...(typeof value.uid === 'string' && uidRegion(value.uid) ? {uid:value.uid} : {}),
    ...(typeof value.region === 'string' && Object.hasOwn(regions, value.region) ? {region:value.region} : {}),
    ...(Number.isSafeInteger(value.rank) && value.rank >= 0 ? {rank:value.rank} : {}),
    ...(Number.isSafeInteger(value.achievements) && value.achievements >= 0 ? {achievements:value.achievements} : {}),
    ...(value.verified === true ? {verified:true} : {}) };
}
const plannerFavorites = value => union([], list(value, 5_000, id =>
  typeof id === 'string' && characterId.test(id) ? id : null));
const players = value => [...new Map(list(value,5_000,player).map(row => [row.id,row])).values()];

export function parseBackup(value) {
  if (!record(value) || value.format !== backupFormat || value.version !== 1 || !record(value.data)) invalid();
  const data = value.data;
  const collection = data.collection ?? {};
  const achievementData = data.achievements ?? {};
  if (!record(collection) || !record(achievementData)) invalid();
  const seen = new Set();
  const linked = list(collection.linked ?? [], 25, row => {
    if (!record(row) || typeof row.profile !== 'string' || !profileId.test(row.profile) || seen.has(row.profile)) return null;
    seen.add(row.profile);
    return { profile:row.profile, collection:validateCollection(row.collection) };
  });
  const linkedAchievements = new Set();
  const linkedProgress = list(achievementData.linked ?? [], 25, row => {
    if (!record(row) || typeof row.profile !== 'string' || !profileId.test(row.profile) || linkedAchievements.has(row.profile)) return null;
    linkedAchievements.add(row.profile);
    return {profile:row.profile, completed:achievements(row.completed)};
  }).filter(row => row.completed.length);
  const wishes = data.wishes ?? emptyWishes();
  if (size(wishes) > maxWishFileBytes) throw new Error('The wish history exceeds the 40 MiB limit.');
  return {format:backupFormat,version:1,
    ...(typeof value.createdAt === 'string' && value.createdAt.length < 50 && Number.isFinite(Date.parse(value.createdAt)) ? {createdAt:value.createdAt} : {}),
    data:{
      wishes:parseWishFile(wishes),
      collection:{ browser:collection.browser == null ? null : validateCollection(collection.browser), linked },
      achievements:{ browser:achievements(achievementData.browser ?? []), account:achievements(achievementData.account ?? []),
        ...(linkedProgress.length ? {linked:linkedProgress} : {}) },
      showcaseFavorites:players(data.showcaseFavorites ?? []),
      calculatorFavorites:plannerFavorites(data.calculatorFavorites ?? []),
    }};
}

export function importBackupJson(value, owner) {
  if (value?.format === backupFormat) return parseBackup(value);
  let data;
  if (value?.format === collectionFormat) data = {collection:{browser:validateCollection(value)}};
  else if (value?.format === 'leyra-achievements' && value.version === 1 && Array.isArray(value.completed))
    data = {achievements:{[owner ? 'account' : 'browser']:value.completed}};
  else data = {wishes:parseWishFile(value)};
  return parseBackup({format:backupFormat,version:1,data});
}

// These reads and writes are only for profiles the current account has linked.
export async function planLinkedAchievements(rows, linkedProfiles, request, active = () => true) {
  const valid = new Set(linkedProfiles);
  const changes = [];
  let skipped = 0;
  for (const row of rows) {
    if (!valid.has(row.profile) || !request) { skipped++; continue; }
    if (!active()) throw new Error('The active settings page or account changed. Try again.');
    const saved = await request('read',{profile:row.profile});
    const completed = new Set(achievements(saved.completed));
    const add = row.completed.filter(id => !completed.has(id));
    if (add.length) changes.push({profile:row.profile,add,revision:saved.revision});
  }
  return {changes,skipped,count:changes.reduce((total,row) => total + row.add.length,0)};
}

export async function restoreLinkedAchievements(changes, request, active) {
  for (const change of changes) {
    let {revision} = change;
    for (let start=0; start<change.add.length; start+=100) {
      if (!active()) throw new Error('The active settings page or account changed.');
      const saved = await request('save',{profile:change.profile,revision,add:change.add.slice(start,start+100),remove:[]});
      revision = saved.revision;
    }
  }
}

export function makeBackup(storage, wishes, owner, linkedAchievements = []) {
  const local = key => read(storage.getItem(key));
  const prefix = owner ? scopedCollectionStorageKey(collectionScope(owner, 'p-' + '0'.repeat(32))).slice(0,-34) : '';
  const linked = [];
  if (prefix) for (let i=0; i<storage.length; i++) {
    const key = storage.key(i);
    const profile = key?.startsWith(prefix) ? key.slice(prefix.length) : '';
    if (profileId.test(profile)) linked.push({ profile, collection:local(key)?.collection });
  }
  return parseBackup({format:backupFormat,version:1,createdAt:new Date().toISOString(),data:{
    wishes,
    collection:{ browser:local(browserCollectionKey), linked },
    achievements:{browser:local(achievementsKey + 'guest')?.completed, account:owner ? local(achievementsKey + owner)?.completed : [], linked:owner ? linkedAchievements : []},
    showcaseFavorites:local(playerKey),
    calculatorFavorites:local(plannerKey),
  }});
}

export function planBackup(value, storage, wishState, { owner, linkedProfiles = [] } = {}) {
  const {data} = parseBackup(value);
  const merge = mergeWishFile(parseWishFile(wishState.document), data.wishes);
  if (size(merge.document) > maxWishFileBytes) throw new Error('The combined wish history exceeds the 40 MiB limit.');
  const summary = { wishes:merge.preview.reduce((sum,row) => sum + row.added,0),
    duplicates:merge.preview.reduce((sum,row) => sum + row.duplicates,0), collections:0, achievements:0, favorites:0, skipped:0 };
  const writes = new Map();
  function stage(key, transform) {
    const before = storage.getItem(key);
    const next = transform(read(before));
    if (next !== undefined) writes.set(key,{before,after:JSON.stringify(next)});
  }
  const combineCollection = (current, added) => {
    const before = validateCollection(current ?? emptyCollection());
    const copy = structuredClone(before);
    let count = 0;
    for (const section of ['characters','weapons']) for (const [id,row] of Object.entries(added[section])) {
      if (!Object.hasOwn(copy[section],id)) { copy[section][id] = row; count++; }
    }
    summary.collections += count;
    return count ? validateCollection(copy) : undefined;
  };
  if (data.collection.browser) stage(browserCollectionKey, current => combineCollection(current,data.collection.browser));
  for (const row of data.collection.linked) {
    if (!owner || !linkedProfiles.includes(row.profile)) { summary.skipped++; continue; }
    stage(scopedCollectionStorageKey(collectionScope(owner,row.profile)), current => {
      const updated = combineCollection(current?.collection,row.collection);
      return updated ? { collection:updated, showcase:Array.isArray(current?.showcase) ? current.showcase : [] } : undefined;
    });
  }
  function stageAchievements(key, incoming) {
    if (!incoming.length) return;
    stage(key, current => {
      const before = achievements(current?.completed ?? []);
      const completed = union(before,incoming);
      summary.achievements += completed.length - before.length;
      return completed.length > before.length ? {completed,revision:(Number.isSafeInteger(current?.revision) ? current.revision : 0) + 1} : undefined;
    });
  }
  if (owner) {
    stageAchievements(achievementsKey + owner, union(data.achievements.browser,data.achievements.account));
  } else {
    stageAchievements(achievementsKey + 'guest', union(data.achievements.browser,data.achievements.account));
  }
  if (data.showcaseFavorites.length) stage(playerKey, current => {
    const before = players(current ?? []);
    const ids = new Set(before.map(row => row.id));
    const extra = data.showcaseFavorites.filter(row => !ids.has(row.id));
    summary.favorites += extra.length;
    return extra.length ? players([...before,...extra]) : undefined;
  });
  if (data.calculatorFavorites.length) stage(plannerKey, current => {
    const before = plannerFavorites(current ?? []);
    const added = union(before,data.calculatorFavorites);
    summary.favorites += added.length - before.length;
    return added.length > before.length ? plannerFavorites(added) : undefined;
  });
  return {summary,wishPreview:merge.preview,writes,wishRevision:wishState.revision,
    // Preserve restored coverage and pity metadata even with no new pull IDs.
    wishesChanged:JSON.stringify(wishState.document) !== JSON.stringify(merge.document),
    wishes:merge.document};
}

export async function applyBackup(plan, storage, saveWishes) {
  for (const [key,{before}] of plan.writes) {
    if (storage.getItem(key) !== before) throw new Error('Data changed in another tab. Open the backup again.');
  }
  const written = [];
  try {
    for (const [key,entry] of plan.writes) {
      storage.setItem(key,entry.after);
      written.push([key,entry]);
    }
    if (plan.wishesChanged) await saveWishes(plan.wishRevision,plan.wishes);
  } catch (error) {
    // Don't overwrite a newer write from another tab during rollback.
    for (const [key,{after,before}] of written.reverse()) {
      if (storage.getItem(key) !== after) continue;
      if (before === null) storage.removeItem(key);
      else storage.setItem(key,before);
    }
    throw error;
  }
}
