import { readGzipJSON } from './leyra-catalogue-preview.mjs?v=20261219.leyra-dev';
export const versionCompare = (a,b) => String(a??'0').localeCompare(String(b??'0'),'en',{numeric:true});
export function achievementStats(rows, completed) {
  return rows.reduce((stats,item)=>{
    stats.total++;
    stats.available+=item.reward;
    if(completed.has(item.id)){stats.completed++;stats.earned+=item.reward;}
    return stats;
  },{total:0,completed:0,available:0,earned:0});
}
export const completionPercent = stats => stats.total ? Math.round(stats.completed/stats.total*1000)/10 : 0;
const record = value => Boolean(value && typeof value==='object' && !Array.isArray(value));
export function achievementImportSources(data) {
  if(!record(data))return [];
  if(data.format==='leyra-achievements' && data.version===1 && Array.isArray(data.completed))
    return [{label:'Leyra progress',ids:data.completed}];
  return Object.entries(data).flatMap(([key,categoryMap],index)=>{
    if((key!=='achievement'&&!/^.+-achievement$/.test(key))||!record(categoryMap))return [];
    const categories=Object.values(categoryMap);
    if(!categories.length||categories.some(category=>!record(category)))return [];
    return [{label:key==='achievement'?'Paimon.moe · Main account':`Paimon.moe · Account export ${index+1}`,
      ids:categories.flatMap(category=>Object.entries(category).filter(([,checked])=>checked===true).map(([id])=>id))}];
  });
}
export function previewAchievementImport(ids, catalogue, completed) {
  const unique = new Set(ids.map(id=>typeof id==='string'||Number.isSafeInteger(id)?String(id):''));
  const matched = [...unique].filter(id=>catalogue.has(id));
  const add=matched.filter(id=>!completed.has(id));
  return { add, unmatched:unique.size-matched.length, existing:matched.length-add.length };
}

export function almostDoneCategories(groups, byGroup, completed) {
  return groups.flatMap(entry => {
    const rows = byGroup.get(entry.id) ?? [];
    const done = rows.reduce((count, item) => count + Number(completed.has(item.id)), 0);
    const remaining = rows.length - done;
    return done && remaining >= 1 && remaining <= 5 ? [{ entry, remaining, total: rows.length }] : [];
  }).sort((a,b) => a.remaining - b.remaining || b.total - a.total ||
    a.entry.name.localeCompare(b.entry.name, 'en')).slice(0, 4);
}

const localAchievementUrl=new URL('../data/achievements-en.json.gz?v=20261219.leyra-dev',import.meta.url);
let cataloguePromise;
export function loadAchievementCatalogue(){
  if(cataloguePromise)return cataloguePromise;
  const attempt=fetch(localAchievementUrl,{credentials:'omit',signal:AbortSignal.timeout(10000)})
    .then(r=>{if(!r.ok)throw Error('Achievement catalogue unavailable.');return readGzipJSON(r);})
    .then(data=>{
      if(!data?.groups?.length||!data?.achievements?.length)throw Error('Achievement catalogue unavailable.');
      const groups=new Set(data.groups.map(x=>x.id));
      const ids=new Set();
      for(const row of data.achievements){
        if(!/^\d+$/.test(row.id)||ids.has(row.id)||!groups.has(row.group))throw Error('Invalid achievement catalogue.');
        ids.add(row.id);
      }
      return data;
    });
  cataloguePromise=attempt;
  void attempt.catch(()=>{if(cataloguePromise===attempt)cataloguePromise=undefined;});
  return attempt;
}
