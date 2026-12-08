import { wishItemsById } from './wish-items.mjs?v=20261205.wish-item-ids';
import { localizedWishItemIds } from './wish-item-locales.mjs?v=20261208.wish-export-v1';
import { wishNameKey } from './wish-name-key.mjs?v=20261208.wish-export-v1';

const english = new Map();
for (const [id,[name]] of Object.entries(wishItemsById)) {
  const key = wishNameKey(name);
  if (!english.has(key)) english.set(key,[]);
  english.get(key).push(id);
}

export function knownWishItem(name, rank, type) {
  const text = typeof name === 'string' ? name.trim() : '';
  if (!text || text.length > 200) return null;
  let key = wishNameKey(text);
  if (key === 'valerie') key = 'valeriy';
  const ids = /^[1-9]\d{0,19}$/.test(text) && Object.hasOwn(wishItemsById,text) ? [text] :
    [...new Set([...(english.get(key) ?? []), ...(Object.hasOwn(localizedWishItemIds,key) ? localizedWishItemIds[key].map(String) : [])])];
  const matches = ids.filter(id => (rank == null || Number(rank) === wishItemsById[id][1]) &&
    (!type || type === (id.startsWith('1000') && id.length === 8 ? 'character' : 'weapon')));
  if (matches.length !== 1) return null;
  const [id] = matches, [canonicalName, rarity] = wishItemsById[id];
  return { id,name:canonicalName,rank:rarity };
}
