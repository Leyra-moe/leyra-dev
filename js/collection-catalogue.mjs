import { functionUrl } from './config.mjs?v=20261206.dev-config';
// The preview reads the existing published game catalogue. It never writes account data.
const endpoint = functionUrl('leyra-game');
const categories = new Set(['characters','weapons']);
const cache = new Map();
async function request(params={}) {
  const url = new URL(endpoint);
  for (const [k,v] of Object.entries(params)) url.searchParams.set(k, v);
  const response = await fetch(url,{signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error('Game catalogue unavailable. Try reloading this page.');
  return response.json();
}
export async function publishedCatalogue(category) {
  if (!categories.has(category)) throw new Error('Unsupported collection category.');
  const cached=cache.get(category);
  if (cached?.until>Date.now()) return cached.promise;
  const entry={until:Date.now()+300_000,promise:(async()=>{
    const {release}=await request();
    if (!release) throw new Error('Game catalogue unavailable.');
    const rows=[];
    for (let offset=0;offset<=10000;offset+=24) {
      const page=await request({category,revision:release,sort:'release',offset});
      if(!Array.isArray(page.rows)) throw new Error('Game catalogue unavailable.');
      rows.push(...page.rows);
      if(!page.hasMore) return rows;
    }
    throw new Error('The game catalogue could not be loaded in full.');
  })()};
  cache.set(category,entry);
  try{return await entry.promise;}
  catch(e){if(cache.get(category)===entry)cache.delete(category);throw e;}
}
