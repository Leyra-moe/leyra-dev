// Public metadata snapshot on the same origin; no Supabase or account required.
const snapshotUrl = new URL('../assets/data/collection-catalogue.json?v=20261214.character-artwork-header', import.meta.url);
const categories = new Set(['characters','weapons','artifacts']);
let pending;
export async function publishedCatalogue(category) {
  if (!categories.has(category)) throw new Error('Unsupported collection category.');
  if (!pending) {
    const current = (async () => {
      const response = await fetch(snapshotUrl,{signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw new Error('Game catalogue unavailable. Try reloading this page.');
      const data = await response.json();
      for (const key of categories) {
        if (!Array.isArray(data?.[key]) || !data[key].length ||
          data[key].some(row => !/^\d+(?:-\d+)?$/.test(row?.id ?? '') || typeof row.name !== 'string')) {
          throw new Error('The local game catalogue could not be loaded in full.');
        }
      }
      return data;
    })();
    pending = current;
    void current.catch(() => { if(pending === current) pending = undefined; });
  }
  return (await pending)[category];
}
