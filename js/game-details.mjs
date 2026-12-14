// Bundled game-only data. Load a single shard, not the entire catalogue.
const buckets = {characters:16,weapons:8,artifacts:4};
const revision = '5.2.15';
const root = new URL('../assets/data/game-details/'+revision+'/', import.meta.url);
const cache = new Map();

async function fetchShard(path) {
  const response = await fetch(new URL(path, root), {signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('Game detail data unavailable.');
  let bytes = await response.arrayBuffer();
  const header = new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));
  if (header[0] === 31 && header[1] === 139) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = await new Response(stream).arrayBuffer();
  }
  const payload = JSON.parse(new TextDecoder().decode(bytes));
  if (payload?.version !== revision || !payload.items || typeof payload.items !== 'object')
    throw new Error('Unrecognized game detail data.');
  return payload;
}

export async function publishedGameDetail(category, id) {
  if (!Object.hasOwn(buckets, category) || !/^\d{1,10}(?:-\d{1,10})?$/.test(id)) return null;
  const path = category+'/'+(Number(String(id).split('-')[0]) % buckets[category])+'.json.gz';
  let pending = cache.get(path);
  if (!pending) {
    if (cache.size >= 8) cache.delete(cache.keys().next().value);
    pending = fetchShard(path);
    cache.set(path,pending);
    void pending.catch(() => { if (cache.get(path) === pending) cache.delete(path); });
  }
  const {items,gameVersion,version} = await pending;
  if (Object.hasOwn(items,id)) return {item:items[id],version:gameVersion ?? version,local:true};
  return null;
}
