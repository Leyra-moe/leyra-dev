import { wishItemsById } from './wish-items.mjs?v=20261205.wish-item-ids';
import { localizedWishItemIds } from './wish-item-locales.mjs?v=20261208.wish-names';
import { wishNameKey } from './wish-name-key.mjs?v=20261208.wish-names';

const english = new Map();
for (const [id,[name]] of Object.entries(wishItemsById)) {
  const key = wishNameKey(name);
  if (!english.has(key)) english.set(key,[]);
  english.get(key).push(id);
}

function matchWishItem(text, rank, type) {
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

const utf8 = new TextDecoder('utf-8', { fatal:true });
const windows = new TextDecoder('windows-1252');
const legacyBytes = new Map(Array.from({ length:32 }, (_,i) => [
  windows.decode(Uint8Array.of(128+i)),128+i,
]));

// Some older imports decoded UTF-8 bytes as Windows-1252/Latin-1. Only accept
// the repaired spelling if it resolves to an unambiguous real item.
function decodeOlderName(text) {
  if (!/[^\x00-\x7f]/.test(text)) return null;
  const bytes = [];
  for (const char of text) {
    const point = char.codePointAt(0);
    const byte = legacyBytes.get(char) ?? (point <= 255 ? point : undefined);
    if (byte === undefined) return null;
    bytes.push(byte);
  }
  try {
    const decoded = utf8.decode(Uint8Array.from(bytes));
    return decoded !== text ? decoded : null;
  } catch { return null; }
}

export function knownWishItem(name, rank, type) {
  const text = typeof name === 'string' ? name.trim() : '';
  if (!text || text.length > 200) return null;
  const original = matchWishItem(text,rank,type);
  if (original) return original;
  const corrected = decodeOlderName(text);
  return corrected ? matchWishItem(corrected,rank,type) : null;
}

// Resolve existing browser records at display time without rewriting them.
export function wishItemDetails(wish) {
  if (!wish) return null;
  const id = wish.itemId == null ? null : String(wish.itemId);
  if (id) {
    const known = Object.hasOwn(wishItemsById,id) ? wishItemsById[id] : null;
    return known ? {id,name:known[0],rank:known[1]} : null;
  }
  return knownWishItem(wish.name,wish.rank);
}
