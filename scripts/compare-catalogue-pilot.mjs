import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { pilotRows } from '../js/catalogue-73-pilot.mjs';

export function comparePilot(upstream) {
  return ['characters','weapons','artifacts'].flatMap(category => {
    const rows = upstream[category]('names', { matchCategories:true, verboseCategories:true, resultLanguage:'English' });
    if (!Array.isArray(rows) || !rows.length || rows.some(row => row?.id == null))
      throw new Error('Unrecognized Genshin-DB schema for ' + category);
    const byId = new Map(rows.map(row => [String(row.id), row]));
    return pilotRows(category).map(local => {
      const row = byId.get(local.id);
      if (!row) return {category, id:local.id, name:local.name, status:'missing-upstream'};
      const fields = category === 'characters'
        ? { name:[local.name,row.name], title:[local.detail.title,row.title], rarity:[local.rarity,row.rarity], element:[local.element,row.elementText], weapon:[local.weapon,row.weaponText], region:[local.region,row.region] }
        : category === 'weapons' ? { name:[local.name,row.name], rarity:[local.rarity,row.rarity], weapon:[local.weapon,row.weaponText] }
        : { name:[local.name,row.name], rarities:[local.rarities.join(','),[...(row.rarityList ?? [])].sort().join(',')] };
      const differences = Object.entries(fields).filter(([, [leyra, source]]) =>
        String(leyra).trim().toLowerCase() !== String(source).trim().toLowerCase()
      ).map(([field,[leyra,upstream]]) => ({field,leyra,upstream}));
      const review = category === 'artifacts' ? local.detail.bonuses.map(bonus => ({
        pieces:bonus.pieces,leyra:bonus.description,upstream:row['effect'+bonus.pieces+'Pc'] ?? null,
      })) : category === 'weapons' ? [{leyra:local.detail.description,upstream:row.r1?.description ?? null}] : [];
      return {category,id:local.id,name:local.name,status:differences.length ? 'differences' : review.length ? 'review-effects' : 'matched',differences,review};
    });
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const require = createRequire(import.meta.url);
  console.log(JSON.stringify(comparePilot(require(process.argv[2] || 'genshin-db')),null,2));
}
