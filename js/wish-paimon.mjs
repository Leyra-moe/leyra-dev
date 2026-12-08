import { parseWishFile, uidPattern, validPaimonCounters } from './wish-data.mjs?v=20261208.wish-import-icons';

import { wishItemsById } from './wish-items.mjs?v=20261205.wish-item-ids';

const keyPattern = /^(?:([a-z0-9_-]{1,80})-)?wish-counter-(character-event|weapon-event|standard|chronicled|beginners)$/i;
const pools = { 'character-event':'301', 'weapon-event':'302', standard:'200', chronicled:'500', beginners:'100' };
const labelOf = id => id.replace(/[_-]+/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase());
const itemKey = id => id.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
const gameItemIds = new Map();
for (const [id, [name, rank]] of Object.entries(wishItemsById)) {
  const key = [id.length === 8 ? 'character' : 'weapon', itemKey(name), rank].join(':');
  gameItemIds.set(key, gameItemIds.has(key) ? null : id);
}


// Settings backups are a flat storage-key dump, not a UIGF file. Only read wish keys.
export function readPaimonExport(value, itemCatalogue = {}) {
  if (!value || Array.isArray(value) || typeof value !== 'object') return null;
  const accounts = new Map();
  for (const [key, counter] of Object.entries(value)) {
    const match = keyPattern.exec(key);
    if (!match) continue;
    const [, prefix = '', pool] = match;
    if (!counter || typeof counter !== 'object' || (counter.pulls != null && !Array.isArray(counter.pulls))) {
      throw new Error('A Paimon.moe banner in this export has an invalid wish list.');
    }
    if (!counter.pulls?.length) continue;
    if (counter.pulls.length > 60_000) throw new Error('A Paimon.moe banner contains too many wishes.');
    const declared = value[(prefix ? prefix + '-' : '') + 'wish-uid'];
    const uid = declared == null || declared === '' ? '' : String(declared);
    if (uid && !uidPattern.test(uid)) throw new Error('A Paimon.moe account has an invalid Genshin UID.');
    if (!accounts.has(prefix)) accounts.set(prefix, { uid, pulls: [], counters: {} });
    const target = accounts.get(prefix);
    const banner = pools[pool];
    const stats = validPaimonCounters(counter, banner);
    if (stats) target.counters[banner] = stats;
    const occurrences = new Map();
    for (const [legacyOrder, row] of counter.pulls.entries()) {
      if (row?.uid != null && String(row.uid) !== uid) throw new Error('A Paimon.moe wish disagrees with its account UID.');
      const type = row?.type;
      const item = row?.id == null && (type === 'unknown' || type === 'unknown_3_star') ? type : row?.id;
      if (typeof item !== 'string' || !/^[a-z0-9_-]{1,100}$/i.test(item) ||
          !['character','weapon','unknown','unknown_3_star'].includes(type) || typeof row.time !== 'string') {
        throw new Error('A Paimon.moe wish has an invalid item or timestamp.');
      }
      const time = row.time.replace('T',' ');
      const signature = [banner, time.toLowerCase().replace(' ', '_').replace('+', 'p'), type, item.toLowerCase()].join(':');
      const occurrence = (occurrences.get(signature) ?? 0) + 1;
      occurrences.set(signature, occurrence);
      const slug = itemKey(item);
      const knownKey = type + ':' + (type === 'character' && slug === 'valerie' ? 'valeriy' : slug);
      const known = Object.hasOwn(itemCatalogue, knownKey) ? itemCatalogue[knownKey] :
        type === 'character' && /^traveler_(anemo|geo|electro|dendro|hydro|pyro|cryo)$/.test(item)
          ? [labelOf(item), 5] : null;
      const rank = known?.[1] ?? (type === 'unknown_3_star' ? 3 : row.rank == null ? null : Number(row.rank));
      target.pulls.push({ id: 'legacy:' + signature + ':' + occurrence, banner, rank, time,
        name: known?.[0] ?? (type === 'unknown_3_star' ? 'Unknown 3★ item' : labelOf(item)),
        itemId: known ? gameItemIds.get([type, itemKey(known[0]), rank].join(':')) ?? null : null, legacyOrder });
    }
  }
  if (!accounts.size) return null;
  return [...accounts.entries()].map(([prefix, row], index) => ({
    ...row,
    label: prefix ? 'Paimon.moe account ' + (index + 1) : 'Paimon.moe main account',
  }));
}

export function assignPaimonUids(accounts, assigned) {
  const document = parseWishFile({ format:'leyra.wishes', version:1,
    accounts:accounts.map(({ uid, pulls }, index) => ({ uid: uid || assigned[index], pulls })),
  });
  document.accounts.forEach((account, index) => {
    const snapshots = {};
    for (const [banner, stats] of Object.entries(accounts[index].counters ?? {})) {
      const rows = account.pulls.filter(wish => wish.banner === banner);
      if (rows.length) snapshots[banner] = {
        first: rows[0].id, last: rows.at(-1).id, count: rows.length, ...stats
      };
    }
    if (Object.keys(snapshots).length) account.importedCounters = snapshots;
  });
  return document;
}
