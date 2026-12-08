import { maxWishFileBytes, needsWishFormatMigration, parseWishFile } from './wish-data.mjs?v=20261208.native-wishes-compact-upcoming';

export const wishKey = 'leyra.wish-counter.v1';
const dbName = 'leyra-wish-history';
const storeName = 'saved';
const key = 'wish-counter';
const empty = () => ({ format: 'leyra.wishes', version: 1, accounts: [] });

function openDatabase(factory) {
  if (!factory) return Promise.reject(new Error('Browser storage is not available.'));
  return new Promise((resolve, reject) => {
    const request = factory.open(dbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Browser storage could not open.'));
    request.onblocked = () => reject(new Error('Close other Leyra tabs and try again.'));
  });
}

// Read, compare and write within one transaction to avoid lost updates between tabs.
async function update(factory, transform) {
  const db = await openDatabase(factory);
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      let result, failure;
      const request = store.get(key);
      request.onsuccess = () => {
        try {
          const outcome = transform(request.result);
          result = outcome.result;
          if (outcome.next) store.put(outcome.next, key);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('Browser storage could not save this import.'));
    });
  } finally { db.close(); }
}

function legacyStorage() {
  try { return globalThis.localStorage; } catch { return undefined; }
}

export async function loadWishes(factory = globalThis.indexedDB, storage = legacyStorage()) {
  let migrated = null;
  const result = await update(factory, saved => {
    if (saved) return { result: needsWishFormatMigration(saved.document) ?
      {...saved, document:parseWishFile(saved.document)} : saved };
    const original = storage?.getItem(wishKey) ?? null;
    if (original === null) return { result: { revision: null, document: empty() } };
    const document = parseWishFile(JSON.parse(original));
    const next = { revision: 1, document };
    migrated = original;
    return { result: next, next };
  });
  // Keep the old copy if parsing or committing failed. Do not remove a changed value.
  if (migrated !== null) {
    try { if (storage?.getItem(wishKey) === migrated) storage.removeItem(wishKey); } catch { /* IndexedDB is committed. */ }
  }
  return result;
}

export async function saveWishes(revision, document, factory = globalThis.indexedDB) {
  const validated = parseWishFile(document);
  if (new Blob([JSON.stringify(validated)]).size > maxWishFileBytes) {
    throw new Error('This collection would exceed the 40 MiB backup limit.');
  }
  const next = { revision: (revision ?? 0) + 1, document: validated };
  return update(factory, saved => {
    if ((saved?.revision ?? null) !== revision) {
      throw new Error('Wish data changed in another tab. Reopen the import to review the latest data.');
    }
    return { result: next.revision, next };
  });
}
