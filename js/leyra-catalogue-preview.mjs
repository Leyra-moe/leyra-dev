const location = new URL('../assets/data/leyra-catalogue-preview.json?v=20261219.leyra-dev', import.meta.url);
const buckets={characters:16,weapons:8,artifacts:4};
const TYPES = new Set(Object.keys(buckets));
const detailRoot=new URL('../assets/data/leyra-catalogue-details/',import.meta.url);
const detailCache=new Map();
let loading;
export function normalizeLeyraSnapshot(payload) {
  if(typeof payload?.version!=='string' || !/^\d+(?:\.\d+){1,2}$/.test(payload.version) || !payload.groups)
    throw Error('Unrecognized Leyra catalogue snapshot.');
  const groups={}, ids={};
  for(const kind of TYPES){
    const rows=payload.groups[kind];
    if(!Array.isArray(rows)||!rows.length||rows.length>10000) throw Error('Invalid Leyra catalogue: '+kind);
    const entries=new Map();
    for(const row of rows){
      const id=String(row?.id??'');
      if(!/^\d{1,10}(?:-\d{1,10})?$/.test(id)||typeof row?.name!=='string'||!row.name.trim()||entries.has(id))
        throw Error('Invalid or duplicate Leyra catalogue row: '+kind+' '+id);
      entries.set(id,{...row,id});
    }
    groups[kind]=[...entries.values()];
    ids[kind]=entries;
  }
  return {version:payload.version,groups,ids};
}
async function load(){
  const response=await fetch(location,{signal:AbortSignal.timeout(10000),credentials:'omit'});
  if(!response.ok) throw Error('The local Leyra catalogue could not be loaded. Please reload.');
  return normalizeLeyraSnapshot(await response.json());
}
export async function leyraCatalogue(){
  if(!loading){
    const pending=load();
    loading=pending;
    void pending.catch(()=>{if(loading===pending)loading=undefined;});
  }
  return loading;
}
export async function leyraRows(category){
  if(!TYPES.has(category)) return [];
  return (await leyraCatalogue()).groups[category];
}
export async function leyraIndexItem(category,id){
  return TYPES.has(category) ? (await leyraCatalogue()).ids[category].get(String(id)) ?? null : null;
}
export async function readGzipJSON(response) {
  let bytes=await response.arrayBuffer();
  const header=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));
  if(header[0]===31&&header[1]===139){
    if(typeof DecompressionStream!=='function')throw Error('Compressed details unsupported in this browser.');
    bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function loadDetail(category,bucket,version){
  const href=new URL(category+'/'+bucket+'.json.gz?v=20261219.leyra-dev',detailRoot);
  const response=await fetch(href,{signal:AbortSignal.timeout(10000),credentials:'omit'});
  if(!response.ok) throw Error('Detailed data unavailable for this entry.');
  const result=await readGzipJSON(response);
  if(result?.version!==version||!result.items||typeof result.items!=='object'||Array.isArray(result.items))
    throw Error('Unrecognized Leyra detail shard.');
  return result.items;
}
export async function leyraGameDetail(category,id) {
  id=String(id);
  if(!TYPES.has(category) || !/^\d{1,10}(?:-\d{1,10})?$/.test(id)) return null;
  const {version,ids}=await leyraCatalogue();
  const summary=ids[category].get(id);
  if(!summary)return null;
  const bucket=Number(id.split('-')[0])%buckets[category];
  const key=category+'/'+bucket;
  let pending=detailCache.get(key);
  if(!pending){
    if(detailCache.size>=12)detailCache.delete(detailCache.keys().next().value);
    pending=loadDetail(category,bucket,version);
    detailCache.set(key,pending);
    void pending.catch(()=>{if(detailCache.get(key)===pending)detailCache.delete(key);});
  }
  try{
    const items=await pending;
    const item=Object.hasOwn(items,id)?items[id]:null;
    if(item && String(item.id)!==id)throw Error('Incorrect catalogue detail ID.');
    return {item:item ? {...summary,...item,id} : summary,version,local:true,staticUnavailable:!item};
  }catch{return {item:summary,version,local:true,staticUnavailable:true};}
}
export function lookupKey(value){
  return String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
}
export function matchesLeyraRow(item,base={},groups=[]){
  if(item.groupedTraveler)return true;
  const needle=lookupKey(base.query?.trim());
  const effect=lookupKey(base.effect?.trim());
  const bonuses=Array.isArray(item.bonusSearch)?item.bonusSearch:[item.bonusSearch];
  const bonus=[item.bonus,...bonuses].filter(Boolean);
  return (!needle||lookupKey(item.name).includes(needle)||String(item.id)===needle) &&
    (!base.region||lookupKey(item.region)===lookupKey(base.region)) &&
    (!base.secondary||lookupKey(item.secondary)===lookupKey(base.secondary)) &&
    (!effect||bonus.some(x=>lookupKey(x).includes(effect))) &&
    groups.every(([key,selected])=>!selected.length||(key==='rarity'
      ? (item.rarities??[item.rarity]).some(value=>selected.includes(String(value)))
      : selected.includes(item[key])));
}
