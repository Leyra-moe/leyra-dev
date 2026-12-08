import { wishItemsById } from './wish-items.mjs?v=20261205.wish-item-ids';
import { knownWishItem } from './wish-item-identity.mjs?v=20261208.wish-export-v1';
import { wishNameKey } from './wish-name-key.mjs?v=20261208.wish-export-v1';

export const maxWishFileBytes = 40 * 1024 * 1024;
export const banners = {
  '301': 'Character Event',
  '302': 'Weapon Event',
  '200': 'Standard',
  '500': 'Chronicled',
  '100': 'Beginner',
};
export const bannerOrder = ['301', '302', '200', '500', '100'];
export const fiveStarGuarantee = banner => banner === '302' ? 80 : 90;
const empty = () => ({ format: 'leyra.wishes', version: 1, accounts: [] });
export const uidPattern = /^[1-9]\d{8,9}$/;
const wishId = /^[1-9]\d{0,19}$/;
const legacyId = /^legacy:[a-z0-9_:.-]{1,200}$/;
// Older Leyra backups used source-specific synthetic IDs. Normalize those on read.
const normalizeWishId = value => typeof value === 'string' && value.startsWith('pm:') ?
  'legacy:' + value.slice(3) : value;
const normalizeSpanIds = span => ({...span, first:normalizeWishId(span.first), last:normalizeWishId(span.last)});
const isWishId = value => wishId.test(value) || legacyId.test(value);
const timePattern = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})?$/;
const numericIdOrder = (a, b) => a.id.length - b.id.length || (a.id < b.id ? -1 : Number(a.id > b.id));
function byId(a,b) {
  const leftLegacy = legacyId.test(a.id), rightLegacy = legacyId.test(b.id);
  return a.time.localeCompare(b.time) || Number(leftLegacy) - Number(rightLegacy) ||
    (leftLegacy ? (a.legacyOrder ?? 0) - (b.legacyOrder ?? 0) || a.id.localeCompare(b.id) : numericIdOrder(a,b));
}
const bannerKey = value => String(value) === '400' ? '301' : String(value);

function withKnownItem(row) {
  if (row.itemId || /^legacy:.*:(?:unknown|unknown_3_star):/.test(row.id)) return row;
  const item = knownWishItem(row.name,row.rank);
  return item ? {...row,itemId:item.id} : row;
}

function validPull(row, allowLegacy = false) {
  const { time } = row ?? {};
  const id = allowLegacy ? normalizeWishId(row?.id) : row?.id;
  const banner = bannerKey(row?.banner);
  const rank = row?.rank == null || row.rank === '' ? null : Number(row.rank);
  const itemId = row?.itemId == null || row.itemId === '' ? null : String(row.itemId);
  const name = row?.name == null || row.name === '' ? null : row.name;
  if (typeof id !== 'string' || !(allowLegacy ? isWishId(id) : wishId.test(id)) || !Object.hasOwn(banners, banner) ||
      (rank !== null && ![3, 4, 5].includes(rank)) ||
      (itemId !== null && !wishId.test(itemId)) || (name !== null && (typeof name !== 'string' || name.length > 200)) ||
      typeof time !== 'string' || !timePattern.test(time) || !Number.isFinite(Date.parse(time.replace(' ', 'T')))) {
    throw new Error('A wish has an invalid ID, banner, item, rarity or timestamp.');
  }
  const legacyOrder = row.legacyOrder;
  const matchId = normalizeWishId(row.sourceMatchId ?? row.matchedPaimonId);
  const sourceMatchId = allowLegacy && !legacyId.test(id) &&
    typeof matchId === 'string' && legacyId.test(matchId)
    ? matchId : null;
  if (legacyId.test(id) && (!Number.isSafeInteger(legacyOrder) || legacyOrder < 0 || legacyOrder >= 60_000)) {
    throw new Error('A Paimon.moe wish has an invalid import position.');
  }
  // The original numeric ID wins; a missing ID can be filled from the catalogue.
  return withKnownItem({ id, banner, rank, time: time.replace('T', ' '), itemId, name,
    ...(legacyId.test(id) ? { legacyOrder } : {}),
    ...(sourceMatchId ? { sourceMatchId } : {}) });
}

// Paimon backups lack original IDs. Use one match per identical banner, game
// timestamp, known item and rarity. Persist the pairing so partial reimports
// and multiple identical drops in a ten-pull cannot consume extra entries.
function crossSourceKey(row) {
  if (row.rank == null || /^legacy:.*:(?:unknown|unknown_3_star):/.test(row.id)) return null;
  const item = row.itemId ? 'item:'+row.itemId : '';
  const fallback = wishNameKey(row.name);
  return item || fallback ? JSON.stringify([row.banner,row.time.slice(0,19),row.rank,item || 'name:'+fallback]) : null;
}

// Official history often gives the server wall clock without a zone. Match it
// with a zone-qualified listing of the same wall-clock second, but do not guess
// when both sources explicitly disagree on the zone.
const wishOffset = row => {
  const zone = row.time.slice(19);
  return ['Z','+00:00','-00:00'].includes(zone) ? 'Z' : zone;
};
const compatibleClocks = (a,b) => !wishOffset(a) || !wishOffset(b) || wishOffset(a) === wishOffset(b);

function localizedLegacyIdentity(id, rank) {
  const m = /^legacy:(\d+):(\d{4}-\d{2}-\d{2}_\d{2}:\d{2}:\d{2}(?:z|[p-]\d{2}:\d{2})?):(character|weapon):([a-z0-9_-]+):(\d+)$/.exec(id ?? '');
  if (!m || rank == null) return null;
  const [,banner,clock,type,token,occurrence] = m;
  const item = knownWishItem(token.startsWith('localized-') ? token.slice(10) : token,rank,type);
  return item ? {itemId:item.id, token, key:JSON.stringify([bannerKey(banner),clock,item.id,rank,occurrence])} : null;
}

function reconcilePaimon(records) {
  const claimed = new Map(), pending = new Map(), replacements = new Map();
  const original = [], legacy = [];
  for (const row of records.values()) (legacyId.test(row.id) ? legacy : original).push(row);
  if (!legacy.length || !original.length) return replacements;
  const localized = new Map();
  for (const row of legacy) {
    const identity = localizedLegacyIdentity(row.id,row.rank);
    if (identity?.itemId !== row.itemId) continue;
    localized.set(identity.key,localized.has(identity.key) ? null : row);
  }
  // Reverse numeric order gives a stable one-to-one match without rescanning
  // the same second or collapsing multiple identical items in a ten-pull.
  original.sort((a,b) => numericIdOrder(b,a));
  for (const row of original) {
    const key = crossSourceKey(row);
    if (!key) continue;
    const alias = row.sourceMatchId;
    const pointer = localizedLegacyIdentity(alias,row.rank);
    const localizedMatch = pointer?.itemId === row.itemId ? localized.get(pointer.key) : null;
    const legacyMatch = records.get(alias) ?? localizedMatch;
    const claimId = legacyMatch?.id ?? alias;
    if (alias && !claimed.has(claimId) && (!legacyMatch ||
        (crossSourceKey(legacyMatch) === key && compatibleClocks(row,legacyMatch)))) {
      claimed.set(claimId,row.id);
    } else {
      if (alias) {
        const {sourceMatchId, ...withoutAlias} = row;
        records.set(row.id,withoutAlias);
      }
      const bucket = pending.get(key) ?? { all:new Set(), zones:new Map() };
      const zone = wishOffset(row);
      if (!bucket.zones.has(zone)) bucket.zones.set(zone,new Set());
      bucket.zones.get(zone).add(row.id);
      bucket.all.add(row.id);
      pending.set(key,bucket);
    }
  }
  for (const row of legacy.sort(byId).reverse()) {
    const key = crossSourceKey(row);
    if (!key) continue;
    let exactId = claimed.get(row.id);
    if (!exactId) {
      const bucket = pending.get(key), zone = wishOffset(row);
      if (!bucket) continue;
      exactId = zone
        ? bucket.zones.get(zone)?.values().next().value ?? bucket.zones.get('')?.values().next().value
        : bucket.all.values().next().value;
      if (!exactId) continue;
      bucket.all.delete(exactId);
      bucket.zones.get(wishOffset(records.get(exactId)))?.delete(exactId);
    }
    records.set(exactId, {...records.get(exactId), sourceMatchId:row.id});
    records.delete(row.id);
    replacements.set(row.id,exactId);
  }
  return replacements;
}

// Older language-specific backup keys had no stable item ID. Distinct slots
// in the same source must be preserved (e.g. two identical items in one ten-pull).
// Only align known equivalent legacy entries at the same ordinal, exact timestamp,
// item and occurrence, and only when their original item tokens differ.
function reconcileLocalizedLegacy(records) {
  const groups = new Map(), replaced = new Map();
  for (const row of records.values()) {
    const identity = localizedLegacyIdentity(row.id,row.rank);
    if (!identity || identity.itemId !== row.itemId) continue;
    const key = JSON.stringify([row.banner,row.time,row.legacyOrder,identity.key]);
    const group = groups.get(key) ?? [];
    group.push({row,token:identity.token});
    groups.set(key,group);
  }
  for(const rows of groups.values()) {
    if (rows.length !== 2 || rows[0].token === rows[1].token) continue;
    const first = rows[0].row, second = rows[1].row;
    records.delete(second.id);
    replaced.set(second.id,first.id);
  }
  return replaced;
}

function hasUnmatchedOverlap(pulls) {
  const ranges = new Map();
  for (const row of pulls) {
    if (legacyId.test(row.id)) continue;
    const second = row.time.slice(0,19);
    const [first, last] = ranges.get(row.banner) ?? [second,second];
    ranges.set(row.banner,[second < first ? second : first, second > last ? second : last]);
  }
  return pulls.some(row => {
    if (!legacyId.test(row.id)) return false;
    const range = ranges.get(row.banner), second = row.time.slice(0,19);
    return range && second >= range[0] && second <= range[1];
  });
}

function mergePulls(before, incoming) {
  const records = new Map(before.map(row => [row.id, withKnownItem(row)]));
  let added = 0, duplicates = 0, repaired = 0;
  for (const row of incoming) {
    const known = records.get(row.id);
    if (!known) {
      records.set(row.id, row);
      added++;
      continue;
    }
    const conflicts = ['banner', 'rank', 'itemId'].some(key =>
      known[key] !== null && row[key] !== null && known[key] !== row[key]);
    if (conflicts) throw new Error('Two records for the same UID and Wish ID disagree on banner, rarity or item.');
    records.set(row.id, { ...known, name: known.name ?? row.name,
      itemId: known.itemId ?? row.itemId, rank: known.rank ?? row.rank,
      ...((known.sourceMatchId ?? row.sourceMatchId)
        ? { sourceMatchId:known.sourceMatchId ?? row.sourceMatchId } : {}) });
    duplicates++;
  }
  const originalIds = new Set(before.map(row => row.id));
  const localized = reconcileLocalizedLegacy(records);
  for (const row of records.values()) {
    const alias = localized.get(row.sourceMatchId);
    if (alias) records.set(row.id,{...row,sourceMatchId:alias});
  }
  const replacements = reconcilePaimon(records);
  for (const [from,to] of localized) replacements.set(from,replacements.get(to) ?? to);
  for (const [legacy, exact] of replacements) {
    if (!(originalIds.has(legacy) && originalIds.has(exact))) {
      added--;
      duplicates++;
    } else repaired++;
  }
  const unique = [...records.values()];
  if (unique.length > 60_000) throw new Error('Each UID supports up to 60,000 saved wishes.');
  return { pulls: unique.sort([...records.keys()].some(key => legacyId.test(key)) ? byId : numericIdOrder), added, duplicates, repaired, replacements };
}

function coverageWithin(pulls, spans) {
  const byBanner = new Map(Object.keys(banners).map(banner => [banner, new Map()]));
  for (const row of pulls) {
    const index = byBanner.get(row.banner);
    index.set(row.id, index.size);
  }
  const unique = new Map();
  for (const span of spans) {
    const index = byBanner.get(span.banner);
    const first = index?.get(span.first), last = index?.get(span.last);
    if (first === undefined || last === undefined || last - first + 1 !== span.count) continue;
    const { banner, first: firstId, last: lastId, count } = span;
    unique.set(banner + ':' + firstId + ':' + lastId, { banner, first: firstId, last: lastId, count });
  }
  return [...unique.values()];
}

// Keep imported counters only while they match the stored banner snapshot.
export function validPaimonCounters(value, banner) {
  const valid = (n, limit) => Number.isSafeInteger(n) && n >= 0 && n <= limit;
  const legendary = valid(value?.legendary, fiveStarGuarantee(banner) - 1) ? value.legendary : null;
  const rare = valid(value?.rare, 10) ? value.rare : null;
  return legendary !== null || rare !== null ? { legendary, rare } : null;
}

function importedCountersWithin(pulls, groups) {
  const bannersByKey = new Map();
  for (const { banner, id } of pulls) {
    const span = bannersByKey.get(banner);
    if (span) { span.last = id; span.count++; }
    else bannersByKey.set(banner, { first:id, last:id, count:1 });
  }
  const snapshots = {};
  for (const [banner, span] of bannersByKey) {
    for (const group of groups) {
      const row = group?.[banner];
      if (!row || row.first !== span.first || row.last !== span.last || row.count !== span.count) continue;
      const stats = validPaimonCounters(row, banner);
      if (stats) { snapshots[banner] = { ...span, ...stats }; break; }
    }
  }
  return Object.keys(snapshots).length ? { importedCounters:snapshots } : {};
}

export function parseWishFile(value) {
  const own = value?.format === 'leyra.wishes' && value.version === 1;
  const history = !own && value !== null && typeof value === 'object' &&
    Object.hasOwn(value, 'uid') && Array.isArray(value.wishes);
  if (!own && !history) {
    throw new Error('Choose a Leyra Wish History JSON, a Leyra backup, or a Paimon.moe Settings export.');
  }
  const source = own ? value.accounts : [{ uid: value.uid, list: value.wishes }];
  if (!Array.isArray(source) || source.length > 100) throw new Error('Invalid account list.');
  const seen = new Set();
  return { ...empty(), accounts: source.map(account => {
    const uid = String(account?.uid ?? '');
    const rows = own ? account?.pulls : account?.list;
    if (!uidPattern.test(uid) || seen.has(uid) || !Array.isArray(rows) || rows.length > 60_000) {
      throw new Error('Each account must have a unique Genshin UID and a valid wish list.');
    }
    seen.add(uid);
    const normalized = rows.map(row => {
      if (row?.uid != null && String(row.uid) !== uid) throw new Error('A wish UID does not match its account.');
      if (own) return validPull(row, true);
      const type = wishNameKey(row?.item_type);
      const itemId = row?.item_id || knownWishItem(row?.name,row?.rank_type || null,
        /^(character|figur|charakter)$/.test(type) ? 'character' : /^(weapon|waffe)$/.test(type) ? 'weapon' : undefined)?.id;
      const item = Object.hasOwn(wishItemsById, String(itemId)) ? wishItemsById[String(itemId)] : null;
      const provided = (value, fallback) => value == null || value === '' ? fallback : value;
      return validPull({
        id: row?.id, banner: row?.gacha_type,
        rank: provided(row?.rank_type, item?.[1]), time: row?.time, itemId,
        name: provided(row?.name, item?.[0]),
      });
    });
    const { pulls, duplicates, replacements } = mergePulls([], normalized);
    const ranges = own ? account.coverage ?? [] : [];
    const coverage = Array.isArray(ranges) ? ranges.map(span => span && normalizeSpanIds(span)) : ranges;
    if (!Array.isArray(coverage) || coverage.length > rows.length ||
        !coverage.every(span => span && Object.hasOwn(banners, span.banner) &&
          typeof span.first === 'string' && typeof span.last === 'string' &&
          isWishId(span.first) && isWishId(span.last) && Number.isSafeInteger(span.count) && span.count > 0)) {
      throw new Error('Invalid coverage range.');
    }
    return { uid, pulls, coverage: coverageWithin(pulls, coverage.map(span => remapSpan(span,replacements))), duplicates,
      ...importedCountersWithin(pulls, own ? [remapCounters(account.importedCounters ?? account.paimonCounters,replacements)] : []) };
  }) };
}

const remapSpan = (span, ids) => ({...span, first:ids.get(span.first) ?? span.first, last:ids.get(span.last) ?? span.last});
const remapCounters = (counters, ids) => Object.fromEntries(Object.entries(counters ?? {})
  .filter(([, span]) => span && typeof span === 'object')
  .map(([banner,span]) => [banner,remapSpan(normalizeSpanIds(span),ids)]));

export function needsWishFormatMigration(document) {
  return document.accounts.some(account => Object.hasOwn(account,'paimonCounters') ||
    account.pulls.some(row => row.id.startsWith('pm:') || Object.hasOwn(row,'matchedPaimonId')));
}

export function makeWishBackup(document) {
  const validated = parseWishFile(document);
  return {...validated, accounts:validated.accounts.map(({duplicates, ...account}) => account)};
}

export function mergeWishFile(existing, incoming, complete = new Set()) {
  const accounts = new Map(existing.accounts.map(account => [account.uid, account]));
  const preview = [];
  for (const account of incoming.accounts) {
    const before = accounts.get(account.uid);
    const { pulls, added, duplicates, repaired, replacements } = mergePulls(before?.pulls ?? [], account.pulls);
    const spans = [...account.coverage, ...(before?.coverage ?? [])];
    for (const banner of Object.keys(banners)) {
      if (!complete.has(account.uid + ':' + banner)) continue;
      const rows = account.pulls.filter(row => row.banner === banner);
      if (rows.length) spans.push({ banner, first: rows[0].id, last: rows.at(-1).id, count: rows.length });
    }
    const coverage = coverageWithin(pulls, spans.map(span => remapSpan(span,replacements)));
    accounts.set(account.uid, { uid: account.uid, pulls, coverage,
      ...importedCountersWithin(pulls, [remapCounters(account.importedCounters,replacements), remapCounters(before?.importedCounters,replacements)]) });
    preview.push({ uid: account.uid, added, duplicates: duplicates + (account.duplicates ?? 0),
      previous: before?.pulls.length ?? 0, total: pulls.length,
      ...(repaired > 0 ? { repaired } : {}),
      ...(hasUnmatchedOverlap(pulls) ? { unmatchedOverlap:true } : {}) });
  }
  if (accounts.size > 100) throw new Error('Up to 100 UIDs can be saved.');
  return { document: { ...empty(), accounts: [...accounts.values()] }, preview };
}

// Compare banner-local game clock fields, not page time or browser locale.
function beforeSixMonthWindow(anchor, latest) {
  const localClock = value => new Date(value.slice(0, 19).replace(' ', 'T') + 'Z');
  const end = localClock(latest), previous = localClock(anchor);
  const day = end.getUTCDate();
  const boundary = new Date(end);
  boundary.setUTCDate(1);
  boundary.setUTCMonth(boundary.getUTCMonth() - 6);
  const monthEnd = new Date(boundary);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
  boundary.setUTCDate(Math.min(day, monthEnd.getUTCDate()));
  return previous < boundary;
}
function counterStatus({ exact, recorded, anchor, latest, hardPity = Infinity }) {
  if (exact !== null) return { kind: 'exact', count: exact };
  if (recorded === null || !anchor || !latest) return { kind: 'unavailable', count: null };
  if (!recorded || !beforeSixMonthWindow(anchor.time, latest.time)) {
    return { kind: 'recorded', count: recorded };
  }
  return recorded < hardPity ? { kind: 'estimate', count: recorded } : { kind: 'unavailable', count: null };
}

export function bannerSummary(account, banner) {
  const pulls = account.pulls.filter(row => row.banner === banner);
  const index = new Map(pulls.map((row, i) => [row.id, i]));
  const lastFive = pulls.findLastIndex(row => row.rank === 5);
  const spans = account.coverage.filter(span => span.banner === banner)
    .map(span => [index.get(span.first), index.get(span.last)])
    .sort((a, b) => b[1] - a[1]);
  const latest = pulls.length - 1;
  let start = latest + 1;
  for (const [first, last] of spans) {
    if (last >= latest || (start <= latest && last >= start)) start = Math.min(start, first);
  }
  const lastUnknown = pulls.findLastIndex(row => row.rank == null);
  const recordedSince = index => index >= 0 && index > lastUnknown ? latest - index : null;
  const lastFour = pulls.findLastIndex(row => row.rank === 4);
  const recordedSinceFive = recordedSince(lastFive);
  const recordedSinceFour = recordedSince(lastFour);
  // Even a confirmed or recent snapshot can contain mismatched or missing pulls.
  // The guaranteed pull itself would have reset the active counter to zero.
  const hardPity = fiveStarGuarantee(banner);
  const inconsistentFive = latest - Math.max(lastFive,lastUnknown) >= hardPity;
  const pity = !inconsistentFive && lastFive >= start ? recordedSinceFive : null;
  const inconsistentFour = latest - Math.max(lastFour,lastFive,lastUnknown) >= 10;
  const fourUnclear = recordedSinceFour !== null && recordedSinceFour > 10;
  const sinceFour = !inconsistentFour && !fourUnclear && lastFour >= start ? recordedSinceFour : null;
  const importedFive = account.importedCounters?.[banner]?.legendary ?? null;
  const importedPity = !inconsistentFive && Number.isSafeInteger(importedFive) && importedFive >= 0 && importedFive < hardPity
    ? importedFive : null;
  const importedRare = account.importedCounters?.[banner]?.rare ?? null;
  const importedFour = !inconsistentFour && Number.isSafeInteger(importedRare) && importedRare >= 0 && importedRare <= 10
    ? importedRare : null;
  // No recorded reset: a known-rarity history below hard pity can be shown as
  // a recorded count, but never as exact pity without the missing reset.
  const recordedWithoutFive = lastFive < 0 && lastUnknown < 0 && pulls.length > 0 && pulls.length < hardPity;
  const fiveStatus = inconsistentFive || (importedFive !== null && importedPity === null)
    ? { kind: 'inconsistent', count: null }
    : importedPity === null && recordedWithoutFive
      ? { kind: 'recorded', count: pulls.length }
      : importedPity === null && lastUnknown > lastFive && latest > lastUnknown &&
          pulls[lastUnknown].time.slice(0,19) !== pulls[latest].time.slice(0,19)
        ? { kind: 'partial', count: pulls.filter((row,i) => i > lastUnknown &&
            row.time.slice(0,19) > pulls[lastUnknown].time.slice(0,19)).length }
        : counterStatus({ exact: importedPity ?? pity, recorded: recordedSinceFive,
          anchor: pulls[lastFive], latest: pulls[latest], hardPity });

  return {
    pulls, lastFive: pulls[lastFive] ?? null,
    pity, sinceFour, recordedSinceFive, recordedSinceFour, importedPity, importedFour,
    fiveStatus,
    fourStatus: inconsistentFour || (importedRare !== null && importedFour === null)
      ? { kind: 'inconsistent', count: null }
      : counterStatus({ exact: importedFour ?? sinceFour, recorded: fourUnclear ? null : recordedSinceFour,
        anchor: pulls[lastFour], latest: pulls[latest] }),
  };
}
