/*
 * Output compact static gameplay data from genshin-db's labels/icons and the
 * raw Weapon/WeaponPromote/WeaponLevel Excel files from the same game build.
 * node scripts/prepare-weapon-calculator.mjs <npm-workspace> <weapons.json> <promote.json> <exp.json> <output.json> <source-commit>
 */
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile, writeFile} from 'node:fs/promises';

const [npmWorkspace, weaponsPath, promotePath, xpPath, output, rawSourceCommit] = process.argv.slice(2);
if (!output || !/^[a-f0-9]{40}$/.test(rawSourceCommit ?? '')) throw new Error('Supply paths and the exact raw game data commit.');
const require = createRequire(resolve(npmWorkspace,'package.json'));
const lib = require('genshin-db');
const {version} = require('genshin-db/package.json');
const read = async path => JSON.parse(await readFile(path,'utf8'));
const [rawWeapons, rawPromotes, levels] = await Promise.all([weaponsPath,promotePath,xpPath].map(read));
const opts = {matchCategories:true,verboseCategories:true,resultLanguage:'English'};
const names = new Map(lib.weapons('names',opts).map(w=>[Number(w.id),w]));
const materialNames = new Map(lib.materials('names',opts).map(m=>[Number(m.id),m]));
const rows = [];
const materials = {};
const xp = Array.from({length:89},(_,i)=>{
  const value=levels.find(x=>x.level===i+1)?.requiredExps;
  if(!Array.isArray(value)||value.length!==5||value.some(n=>!Number.isSafeInteger(n)||n<=0)) throw new Error('Invalid weapon XP level '+(i+1));
  return value;
});
const maxForRarity = {1:70,2:70,3:90,4:90,5:90};
const weapons = {WEAPON_SWORD_ONE_HAND:'Sword',WEAPON_CLAYMORE:'Claymore',WEAPON_POLE:'Polearm',WEAPON_CATALYST:'Catalyst',WEAPON_BOW:'Bow'};
let incomplete=[];
for (const record of rawWeapons) {
  const row=names.get(record.id);
  if (!row?.name || !weapons[record.weaponType] || !maxForRarity[record.rankLevel]) continue;
  const costsById = new Map(Object.values(row.costs ?? {}).flat().map(item=>[Number(item.id),item]));
  const material = id => materialNames.get(id) ?? costsById.get(id);
  const stages=rawPromotes.filter(p=>p.weaponPromoteId===record.weaponPromoteId)
    .sort((a,b)=>(a.promoteLevel??0)-(b.promoteLevel??0)).map(({promoteLevel=0,unlockMaxLevel,coinCost=0,costItems=[]})=>({
      stage:promoteLevel, max:unlockMaxLevel, mora:coinCost,
      mats:costItems.filter(x=>x.id>0).map(({id,count})=>[id,count]),
    }));
  if (!stages.length || stages[0].max!==20 || stages.at(-1).max!==maxForRarity[record.rankLevel] ||
      stages.some((stage,i)=>stage.stage!==i||!Number.isInteger(stage.mora)||stage.mora<0||i&&(
        stage.max<=stages[i-1].max || !stage.mats.length || stage.mats.some(([id,count])=>!material(id)?.name||!Number.isSafeInteger(count)||count<1)))) {
    incomplete.push(row.name); continue;
  }
  for (const stage of stages) for (const [id] of stage.mats) {
    const item=material(id);
    materials[id]=[item.name,item.images?.filename_icon??'UI_ItemIcon_'+id];
  }
  rows.push({id:record.id,name:row.name,type:weapons[record.weaponType],rarity:record.rankLevel,icon:record.icon,stages});
}
rows.sort((a,b)=>a.name.localeCompare(b.name,'en'));
if (!rows.length) throw new Error('No complete weapon records.');
await writeFile(output, JSON.stringify({version:1,source:{labels:'genshin-db '+version,rawSourceCommit},xp,materials,weapons:rows})+'\n');
console.log(rows.length+' complete weapons; excluded incomplete: '+incomplete.join(', '));
