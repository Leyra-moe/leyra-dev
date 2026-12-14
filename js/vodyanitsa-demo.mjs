import { totalArtifactCV } from './cv.mjs?v=20261204.leyra-dev-total-cv-colors';
import { gameAsset } from './game.mjs?v=20261207.build-card-release';
import { scoreBuild, rankRows } from './scoring-v2.mjs?v=20261206.scoring-v2';

const name = 'Vodyanitsa', asset = 'Vodyanitsa', element = 'Hydro';
const portrait = gameAsset('UI_AvatarIcon_' + asset);
const profile = {
  role: 'Hydro Support (example)', mode: 'Preview only', main: 20,
  weights: { 'HP%': 1, ER: .85, 'Flat HP': .32, 'CRIT Rate': .2 },
  slots: { Sands: [['HP%', 1], ['ER', .85]], Goblet: [['HP%', 1]], Circlet: [['Healing Bonus', 1], ['HP%', .85]] },
};
export const demoVodyanitsa = {name, asset, element, profile, setRules:{four:[[15017,'Tenacity of the Millelith'],[15022,'Ocean-Hued Clam'],[15033,'Song of Days Past']],two:['HP%','Healing Bonus']}};
const avatars = ['Vodyanitsa','Furina','Kokomi','Mona','Barbara','Neuvillette','Yelan','Nilou','Ayato','Xingqiu'];
const first = ['Aster','Cobalt','Eidolon','Glass','Juniper','Lapis','Midnight','Nacre','Pearl','Wisteria'];
const last = ['Harbor','Highwater','Moon','Reef','Tide'];
const weapons = [
  [14524,'Hymn of the Maelstrom','Bludnye'], [14406,'Prototype Amber','Proto'],
  [14302,'Thrilling Tales of Dragon Slayers','Pulpfic'], [14401,'Favonius Codex','Zephyrus'],
  [14506,'Everlasting Moonglow','Kaleido'],
].map(([id,name,icon])=>({id,name,icon:gameAsset('UI_EquipIcon_Catalyst_'+icon)}));
const sets = [[15017,'Tenacity of the Millelith'],[15022,'Ocean-Hued Clam'],[15030,'Vourukasha’s Glow'],[15033,'Song of Days Past']];
const slots = ['Flower','Plume','Sands','Goblet','Circlet'];
const mainStats = ['HP 4,780','ATK 311','HP% 46.6%','HP% 46.6%','Healing Bonus 35.9%'];
let seed = 420759;
function random() { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32; }
const draw = values => values[Math.floor(random()*values.length)];
const round = (x,d=1) => Number(x.toFixed(d));
const fixtures = Array.from({length:50},(_,i)=>{
 const id='demo-vodyanitsa-'+(i+1), playerName = i===0 ? 'Midnight Cartographer of the Glass Harbor' : i===1 ? '水鏡 · Nacre' : first[i%10]+' '+last[Math.floor(i/10)];
 const weapon=draw(weapons), setIndex=Math.floor(random()*sets.length);
 const chosen=random()<.4 ? [sets[setIndex],sets[(setIndex+1)%sets.length]] : [sets[setIndex]];
 // Include single active pairs alongside 4pc and 2pc + 2pc builds.
 const onlyOnePair=i%5===0;
 const constellations=draw([0,0,0,1,1,2,3,4,5,6]), refinement=1+Math.floor(random()*5);
 const mainstatPoints=round(11+random()*9,2), substatPoints=round(19+random()*60,2);
 let critRate=0,critDmg=0;
 const artifacts=Object.fromEntries(slots.map((slot,j)=>{
   const [setId,setName]=onlyOnePair ? sets[(setIndex+Math.max(0,j-1))%sets.length] :
     j===4?sets[(setIndex+2)%sets.length]:chosen[Math.min(Math.floor(j/2),chosen.length-1)];
   const rate=round(2.7+random()*6.6), dmg=round(5.4+random()*23);
   critRate+=rate;critDmg+=dmg;
   return [slot,{name:setName+' · '+slot,setId,icon:gameAsset('UI_RelicIcon_'+setId+'_'+[4,2,5,1,3][j]),level:20,rarity:5,mainStat:mainStats[j],substats:[['CRIT Rate',rate+'%'],['CRIT DMG',dmg+'%'],['Energy Recharge',round(4.5+random()*12)+'%'],j<2?['HP',Math.round(250+random()*450)]:['ATK',Math.round(17+random()*40)]]}];
 }));
 const equippedCounts=Object.values(artifacts).reduce((map,{setId})=>map.set(setId,(map.get(setId)??0)+1),new Map());
 const artifactSets=sets.filter(([id])=>(equippedCounts.get(id)??0)>=2).map(([id,name])=>({
   id,name,pieces:equippedCounts.get(id)>=4?4:2,icon:gameAsset('UI_RelicIcon_'+id+'_4'),
 }));
 const setBonuses=artifactSets.map(s=>s.pieces+'-piece · '+s.name);
 const setBonusPoints=artifactSets.reduce((sum,set)=>sum+(set.pieces===4&&demoVodyanitsa.setRules.four.some(([id])=>id===set.id)?4:2),0);
 critRate=round(critRate);critDmg=round(critDmg);
 const row={id,playerName,characterName:name,characterId:'c-10000140',characterArtwork:portrait,playerAvatar:gameAsset('UI_AvatarIcon_'+draw(avatars)),weaponId:weapon.id,weaponName:weapon.name,weaponIcon:weapon.icon,weaponLevel:90,weaponRefinement:refinement,constellations,artifactSets,setBonuses,score:round(mainstatPoints+substatPoints,2)+setBonusPoints/1.15,setBonusPoints,scoreVersion:3,buildRole:profile.role,teamType:profile.mode,statWeights:profile.weights,mainstatPoints,substatPoints,mainstatMaxPoints:20,substatMaxPoints:80,critRate,critDmg,cv:round(2*critRate+critDmg)};
 const build={id,name,characterId:'c-10000140',element,portrait,playerName,weaponType:'Catalyst',level:90,constellations,weapon:{itemId:weapon.id,name:weapon.name,icon:weapon.icon,level:90,refinement},
 stats:[['HP',Math.round(30000+random()*13000)],['ATK',Math.round(900+random()*500)],['DEF',Math.round(600+random()*300)],['Elemental Mastery',Math.round(random()*160)],['CRIT Rate',round(critRate+5)+'%'],['CRIT DMG',round(critDmg+50)+'%'],['Energy Recharge',round(130+random()*80)+'%'],['Healing Bonus','35.9%']],
 talents:[['Normal Attack',10,gameAsset('Skill_A_Catalyst_MD'),0],['Elemental Skill',10,gameAsset('Skill_S_Vodyanitsa_01'),1],['Elemental Burst',10,gameAsset('Skill_E_Vodyanitsa_01'),2]],setBonuses,artifacts};
 return {row,build};
});
export const vodyanitsaRows=fixtures.map(x=>x.row).sort((a,b)=>b.score-a.score || a.id.localeCompare(b.id)).map((row,i)=>({...row,rank:i+1}));
const builds=new Map(fixtures.map(x=>[x.row.id,x.build]));
export function getVodyanitsaDemoBuild(id) { return builds.get(id)??null; }

// Scoring v2 board for the preview: the same fixtures, scored in the browser.
export const vodyanitsaBoard = {
  key: name, slug: 'vodyanitsa', character: name, mode: 'Hydro Support (preview)',
  profile: {
    weights: { 'HP%': 1, 'Energy Recharge': 0.85, HP: 0.32, 'CRIT Rate': 0.2 },
    mains: { Sands: { 'HP%': 1, 'Energy Recharge': 0.85 }, Goblet: { 'HP%': 1 }, Circlet: { 'Healing Bonus': 1, 'HP%': 0.85 } },
    erTarget: 180, critBase: 5, explainer: 'Preview board with 50 fictional players.',
  },
};
export const vodyanitsaRowsV2 = rankRows(fixtures.map(({ row, build }, i) => {
  const result = scoreBuild(build, vodyanitsaBoard.profile);
  return { ...row, stats: build.stats, region: ['EU', 'ASIA', 'NA', 'TW/HK/MO'][i % 4], score: result.score, cv: result.cv, submittedAt: new Date(Date.UTC(2026, 10, 1 + i)).toISOString() };
})).map(row => ({ ...row, cv: totalArtifactCV(builds.get(row.id)), cvIncludesMain:true }));
