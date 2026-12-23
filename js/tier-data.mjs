// Patch 7.2 editorial snapshot, reviewed 2026-12-02.
// Prydwen Overall: Nov 24; Icy Veins: Nov 3.
// Game8 best-role rankings: reported by LevelRig, source updated Nov 23.
// Game8 is an overall cross-check, not an equivalent role-specific assessment.
export const sources = {
 prydwen:'https://www.prydwen.gg/genshin-impact/tier-list',
 icy:'https://www.icy-veins.com/genshin-impact/tier-list',
 game8:'https://game8.co/games/Genshin-Impact/archives/297465',
 comparison:'https://levelrig.com/guides/genshin-impact-tier-list'
};
// Game version of the published Character Tier List.
export const tierVersion='7.2';
export const roles=['Main DPS','Sub-DPS','Amplifier','Sustain'];
export const tiers=['SS','S+','S','A','B','C','D'];
const points={prydwen:{T0:100,'T0.5':90,T1:80,'T1.5':70,T2:55,T3:40,T4:25,T5:10},icy:{'S+':100,S:85,A:65,B:45,C:25,D:10},game8:{SS:100,S:85,'A+':70,A:55,B:40,C:25,D:10}};
export function evaluate(prydwen,icy,game8){
 const values=[[points.prydwen[prydwen],50],[points.icy[icy],35],[points.game8[game8],15]].filter(([v])=>Number.isFinite(v));
 if(values.length<2)return null;
 const score=Math.round(values.reduce((s,[v,w])=>s+v*w,0)/values.reduce((s,[v,w])=>s+w,0));
 return {score,tier:tiers[[95,88,78,65,48,30].findIndex(x=>score>=x)<0?6:[95,88,78,65,48,30].findIndex(x=>score>=x)],coverage:values.length};
}
// name, element, role index, Prydwen tier, Prydwen constellation, Icy Veins same-role tier (or null), Game8 best tier (or null), fallback asset
const rows=[
 ['Mavuika','Pyro',0,'T0',0,'S+','SS','Mavuika'],
 ['Mitya','Electro',0,'T0',0,'S+','SS','Mitya'],
 ['Sandrone','Cryo',0,'T0',0,'S+','SS','MarionetteNew'],
 ['Vesna','Anemo',0,'T0',0,'S+','SS','Vesna'],
 ['Wriothesley','Cryo',0,'T0',1,'S','SS','Wriothesley'],
 ['Zibai','Geo',0,'T0',0,'S+','SS','Zibai'],
 ['Yumemizuki Mizuki','Anemo',0,'T0',2,'S',null,'Mizuki'],
 ['Flins','Electro',0,'T0.5',0,'S+','SS','Flins'],
 ['Skirk','Cryo',0,'T0.5',0,'S+','S','SkirkNew_Circle'],
 ['Nefer','Dendro',0,'T0.5',0,'S+',null,'Nefer'],
 ['Cyno','Electro',0,'T0.5',1,'S',null,'Cyno'],
 ['Varka','Anemo',0,'T0.5',0,'S',null,'Varka'],
 ['Arlecchino','Pyro',0,'T1',0,'S',null,'Arlecchino'],
 ['Kinich','Dendro',0,'T1',0,'A',null,'Kinich'],
 ['Klee','Pyro',0,'T1',1,'A',null,'Klee'],
 ['Lohen','Cryo',0,'T1',0,'S',null,'Lohen'],
 ['Mualani','Hydro',0,'T1',0,'S',null,'Mualani'],
 ['Varesa','Electro',0,'T1',0,'S',null,'Varesa'],
 ['Neuvillette','Hydro',0,'T1.5',0,'S',null,'Neuvillette'],
 ['Chasca','Anemo',0,'T1.5',0,'S',null,'Chasca'],
 ['Clorinde','Electro',0,'T1.5',1,'A',null,'Clorinde'],
 ['Hu Tao','Pyro',0,'T1.5',1,'A',null,'Hutao'],
 ['Navia','Geo',0,'T1.5',1,'A',null,'Navia'],
 ['Venti','Anemo',0,'T1.5',0,'A',null,'Venti'],
 ['Xiao','Anemo',0,'T2',1,'B',null,'Xiao'],
 ['Raiden Shogun','Electro',0,'T2',0,'B',null,'Shougun'],
 ['Kamisato Ayaka','Cryo',0,'T2',1,'A',null,'Ayaka'],
 ['Alhaitham','Dendro',0,'T3',0,'B',null,'Alhatham'],
 ['Keqing','Electro',0,'T4',2,'C',null,'Keqing'],
 ['Aloy','Cryo',0,'T5',0,'D',null,'Aloy'],
 ['Columbina','Hydro',1,'T0',0,null,'SS','Columbina'],
 ['Linnea','Geo',1,'T0',0,'S+',null,'Linnea'],
 ['Odette','Cryo',1,'T0',0,null,'SS','Odette'],
 ['Yae Miko','Electro',1,'T0',1,'S+','SS','Yae'],
 ['Ineffa','Electro',1,'T0.5',0,'S+','SS','Ineffa'],
 ['Durin','Pyro',1,'T0.5',0,'S+','S','Durin'],
 ['Escoffier','Cryo',1,'T0.5',0,'S+',null,'Escoffier'],
 ['Fischl','Electro',1,'T0.5',6,'S',null,'Fischl'],
 ['Furina','Hydro',1,'T1',0,'S+','S','Furina'],
 ['Albedo','Geo',1,'T1',1,'S',null,'Albedo'],
 ['Emilie','Dendro',1,'T1',1,'A',null,'Emilie'],
 ['Ororon','Electro',1,'T1',6,'A',null,'Ororon'],
 ['Xiangling','Pyro',1,'T1.5',6,'S',null,'Xiangling'],
 ['Xingqiu','Hydro',1,'T1.5',6,'S',null,'Xingqiu'],
 ['Yelan','Hydro',1,'T1.5',0,'S',null,'Yelan'],
 ['Chiori','Geo',1,'T1.5',1,'A',null,'Chiori'],
 ['Rosaria','Cryo',1,'T2',6,'A',null,'Rosaria'],
 ['Kaeya','Cryo',1,'T3',6,'C',null,'Kaeya'],
 ['Sucrose','Anemo',2,'T0',6,'S+','SS','Sucrose'],
 ['Vodyanitsa','Hydro',2,'T0',0,'S+',null,'Vodyanitsa'],
 ['Nicole','Pyro',2,'T0.5',0,'S+','SS','Nicole'],
 ['Lauma','Dendro',2,'T0.5',0,null,'SS','Lauma'],
 ['Chevreuse','Pyro',2,'T0.5',6,'S',null,'Chevreuse'],
 ['Faruzan','Anemo',2,'T0.5',6,'A',null,'Faruzan'],
 ['Iansan','Electro',2,'T0.5',6,'S',null,'Iansan'],
 ['Mona','Hydro',2,'T0.5',2,'S',null,'Mona'],
 ['Alyosha','Electro',2,'T0.5',6,'S',null,'Alyosha'],
 ['Prune','Anemo',2,'T0.5',6,'S',null,'Prune'],
 ['Bennett','Pyro',2,'T1',6,'S','SS','Bennett'],
 ['Citlali','Cryo',2,'T1',0,'S+','SS','Citlali'],
 ['Xilonen','Geo',2,'T1',0,'S',null,'Xilonen'],
 ['Qiqi','Cryo',2,'T1',2,'S',null,'Qiqi'],
 ['Diona','Cryo',2,'T1',6,'A',null,'Diona'],
 ['Nahida','Dendro',2,'T1.5',0,'S',null,'Nahida'],
 ['Kaedehara Kazuha','Anemo',2,'T1.5',0,'S',null,'Kazuha'],
 ['Zhongli','Geo',2,'T1.5',0,'A',null,'Zhongli'],
 ['Shenhe','Cryo',2,'T1.5',1,'S',null,'Shenhe'],
 ['Kuki Shinobu','Electro',2,'T2',6,'A',null,'Shinobu'],
 ['Jean','Anemo',2,'T3',2,'A',null,'Qin'],
 ['Yaoyao','Dendro',2,'T4',6,'A',null,'Yaoyao'],
 ['Barbara','Hydro',2,'T4',6,'B',null,'Barbara'],
 ['Mika','Cryo',2,'T4',6,'B',null,'Mika'],
];
// Role-specific editorial estimates, 2026-12-02; not measured DPS or direct source tiers.
// Cross-check: Icy Veins 7.2 multi-role table and kit descriptions.
// Sustain rubric: defensive strength, reliability, current endgame meta fit, team utility, ease.
 // Editorial kit-based assessments, not measured simulations. Meta fit considers current endgame team relevance, slot competition and performance in intended teams. Editorial calibration against Icy Veins 7.2 (Nov 3), Genshin.im 7.2 (Dec 1) and KQM Ineffa guide; not usage statistics or measured simulations.
 export const sustainWeights=[25,15,35,20,5];
 export const sustainCriteria={
  "Zhongli": [
    100,
    100,
    65,
    58,
    100
  ],
  "Vodyanitsa": [
    98,
    98,
    97,
    96,
    95
  ],
  "Escoffier": [
    98,
    95,
    96,
    99,
    95
  ],
  "Ineffa": [
    88,
    96,
    99,
    100,
    95
  ],
  "Linnea": [
    90,
    86,
    92,
    96,
    88
  ],
  "Xilonen": [
    90,
    89,
    95,
    98,
    90
  ],
  "Bennett": [
    93,
    88,
    97,
    98,
    83
  ],
  "Citlali": [
    86,
    90,
    95,
    96,
    90
  ],
  "Qiqi": [
    98,
    88,
    86,
    88,
    90
  ],
  "Alyosha": [
    89,
    88,
    85,
    92,
    85
  ],
  "Diona": [
    84,
    84,
    72,
    78,
    88
  ],
  "Jean": [
    91,
    78,
    59,
    80,
    85
  ],
  "Kuki Shinobu": [
    82,
    94,
    77,
    80,
    93
  ],
  "Yaoyao": [
    84,
    80,
    62,
    70,
    80
  ],
  "Barbara": [
    84,
    70,
    48,
    48,
    85
  ],
  "Mika": [
    78,
    75,
    53,
    65,
    84
  ],
  "Chevreuse": [
    72,
    77,
    93,
    94,
    84
  ],
  "Iansan": [
    60,
    69,
    85,
    94,
    85
  ],
  "Yumemizuki Mizuki": [
    77,
    73,
    71,
    72,
    72
  ],
  "Sangonomiya Kokomi": [
    96,
    88,
    70,
    76,
    92
  ],
  "Baizhu": [
    93,
    90,
    69,
    82,
    91
  ],
  "Layla": [
    88,
    92,
    60,
    55,
    94
  ],
  "Kirara": [
    83,
    87,
    56,
    60,
    88
  ],
  "Lan Yan": [
    86,
    85,
    72,
    78,
    85
  ],
  "Charlotte": [
    88,
    73,
    55,
    65,
    81
  ],
  "Sigewinne": [
    92,
    84,
    48,
    62,
    90
  ],
  "Xianyun": [
    90,
    84,
    76,
    90,
    85
  ]
};
 export function evaluateSustain(values){
  if(!Array.isArray(values)||values.length!==5||values.some(v=>!Number.isFinite(v)||v<0||v>100))throw new Error('Invalid sustain criteria');
  return Math.round(values.reduce((sum,v,i)=>sum+v*sustainWeights[i],0)/100);
 }
 const sustainScores=Object.fromEntries(["Qiqi","Diona","Kuki Shinobu","Jean","Yaoyao","Barbara","Mika","Zhongli","Vodyanitsa"].map(name=>[name,evaluateSustain(sustainCriteria[name])]));
const secondary=[
  [
    "Furina",
    "Amplifier",
    89,
    0
  ],
  [
    "Escoffier",
    "Amplifier",
    94,
    0
  ],
  [
    "Escoffier",
    "Sustain",
    91,
    0
  ],
  [
    "Bennett",
    "Sustain",
    81,
    6
  ],
  [
    "Xilonen",
    "Sustain",
    83,
    0
  ],
  [
    "Citlali",
    "Sustain",
    82,
    0
  ],
  [
    "Zhongli",
    "Amplifier",
    69,
    0
  ],
  [
    "Diona",
    "Amplifier",
    65,
    6
  ],
  [
    "Jean",
    "Amplifier",
    64,
    2
  ],
  [
    "Mika",
    "Amplifier",
    55,
    6
  ],
  [
    "Chevreuse",
    "Sustain",
    65,
    6
  ],
  [
    "Iansan",
    "Sustain",
    62,
    6
  ],
  [
    "Yumemizuki Mizuki",
    "Sustain",
    70,
    2
  ],
  [
    "Kuki Shinobu",
    "Sub-DPS",
    73,
    6
  ],
  [
    "Nahida",
    "Sub-DPS",
    80,
    0
  ],
  [
    "Venti",
    "Sub-DPS",
    78,
    0
  ],
  [
    "Venti",
    "Amplifier",
    68,
    0
  ],
  [
    "Raiden Shogun",
    "Sub-DPS",
    66,
    0
  ],
  [
    "Raiden Shogun",
    "Amplifier",
    58,
    0
  ],
  [
    "Mavuika",
    "Sub-DPS",
    85,
    0
  ],
  [
    "Durin",
    "Amplifier",
    90,
    0
  ],
  [
    "Yelan",
    "Amplifier",
    70,
    0
  ],
  [
    "Rosaria",
    "Amplifier",
    60,
    6
  ],
  [
    "Columbina",
    "Amplifier",
    95,
    0
  ],
  [
    "Ineffa",
    "Amplifier",
    92,
    0
  ],
  [
    "Ineffa",
    "Sustain",
    85,
    0
  ],
  [
    "Linnea",
    "Amplifier",
    94,
    0
  ],
  [
    "Linnea",
    "Sustain",
    84,
    0
  ],
  [
    "Odette",
    "Amplifier",
    95,
    0
  ],
  [
    "Lauma",
    "Sub-DPS",
    89,
    0
  ],
  [
    "Alyosha",
    "Sustain",
    84,
    6
  ],
  [
    "Yumemizuki Mizuki",
    "Amplifier",
    65,
    2
  ]
];
const tierFor=score=>tiers[[95,88,78,65,48,30].findIndex(x=>score>=x)<0?6:[95,88,78,65,48,30].findIndex(x=>score>=x)];
const primary=rows.map(([name,element,role,prydwen,constellation,icy,game8,asset])=>{
 const assessment=evaluate(prydwen,icy,game8);
 const sustain=role===2&&Object.hasOwn(sustainScores,name);
 return {name,element,role:sustain?'Sustain':roles[role],constellation,asset,...assessment,
 ...(sustain?{score:sustainScores[name],tier:tierFor(sustainScores[name]),editorial:true}:{}),
 ...(role===2&&!sustain?{editorial:true}:{})};
});
const lookup=new Map(primary.map(c=>[c.name,c]));
const existing=[...primary,...secondary.map(([name,role,score,constellation])=>{
 const c=lookup.get(name);
 if(!c)throw new Error('Unknown character '+name);
 const rating=role==='Sustain'?evaluateSustain(sustainCriteria[name]):score;
 return {name,element:c.element,asset:c.asset,role,score:rating,tier:tierFor(rating),constellation,editorial:true};
})];

// Leyra editorial balance pass, 2026-12-02. Existing source observations stay intact.
// New placements are provisional; external lists use different roles and investment assumptions.
const balanceOverrides={
  "Klee|Main DPS": 82,
  "Kamisato Ayaka|Main DPS": 65,
  "Skirk|Main DPS": 93,
  "Nefer|Main DPS": 96,
  "Arlecchino|Main DPS": 89,
  "Durin|Sub-DPS": 95,
  "Furina|Sub-DPS": 94,
  "Yelan|Sub-DPS": 85,
  "Nicole|Amplifier": 95,
  "Bennett|Amplifier": 97,
  "Citlali|Amplifier": 94,
  "Lauma|Amplifier": 96,
  "Xilonen|Amplifier": 93,
  "Kaedehara Kazuha|Amplifier": 85,
  "Nahida|Amplifier": 84,
  "Ineffa|Sub-DPS": 96,
  "Alhaitham|Main DPS": 58,
  "Durin|Amplifier": 90,
  "Flins|Main DPS": 97,
  "Varka|Main DPS": 90
};
// Leyra investment assumptions can differ from the original source entries.
const constellationOverrides={
 "Kamisato Ayaka|Main DPS": 0
};
const additions=[
  [
    "Mitya",
    "Electro",
    "Amplifier",
    96,
    0,
    "Mitya"
  ],
  [
    "Mitya",
    "Electro",
    "Sub-DPS",
    93,
    0,
    "Mitya"
  ],
  [
    "Vodyanitsa",
    "Hydro",
    "Amplifier",
    92,
    0,
    "Vodyanitsa"
  ],
  [
    "Cryo Traveler",
    "Cryo",
    "Main DPS",
    92,
    4,
    "PlayerBoy"
  ],
  [
    "Gaming",
    "Pyro",
    "Main DPS",
    73,
    6,
    "Gaming"
  ],
  [
    "Lyney",
    "Pyro",
    "Main DPS",
    74,
    0,
    "Line"
  ],
  [
    "Tighnari",
    "Dendro",
    "Main DPS",
    64,
    0,
    "Tighnari"
  ],
  [
    "Wanderer",
    "Anemo",
    "Main DPS",
    69,
    0,
    "Wanderer"
  ],
  [
    "Ganyu",
    "Cryo",
    "Main DPS",
    64,
    0,
    "Ganyu"
  ],
  [
    "Kamisato Ayato",
    "Hydro",
    "Main DPS",
    61,
    0,
    "Ayato"
  ],
  [
    "Beidou",
    "Electro",
    "Sub-DPS",
    78,
    6,
    "Beidou"
  ],
  [
    "Aino",
    "Hydro",
    "Sub-DPS",
    68,
    6,
    "Aino"
  ],
  [
    "Pyro Traveler",
    "Pyro",
    "Sub-DPS",
    64,
    6,
    "PlayerBoy"
  ],
  [
    "Illuga",
    "Geo",
    "Amplifier",
    86,
    6,
    "Illuga"
  ],
  [
    "Valeriy",
    "Electro",
    "Amplifier",
    88,
    6,
    "Valeriy"
  ],
  [
    "Xianyun",
    "Anemo",
    "Amplifier",
    81,
    0,
    "Liuyun"
  ],
  [
    "Gorou",
    "Geo",
    "Amplifier",
    73,
    6,
    "Gorou"
  ],
  [
    "Kujou Sara",
    "Electro",
    "Amplifier",
    73,
    6,
    "Sara"
  ],
  [
    "Yun Jin",
    "Geo",
    "Amplifier",
    60,
    6,
    "Yunjin"
  ],
  [
    "Sangonomiya Kokomi",
    "Hydro",
    "Sustain",
    null,
    0,
    "Kokomi"
  ],
  [
    "Baizhu",
    "Dendro",
    "Sustain",
    null,
    0,
    "Baizhuer"
  ],
  [
    "Layla",
    "Cryo",
    "Sustain",
    null,
    0,
    "Layla"
  ],
  [
    "Kirara",
    "Dendro",
    "Sustain",
    null,
    0,
    "Momoka"
  ],
  [
    "Lan Yan",
    "Anemo",
    "Sustain",
    null,
    0,
    "Lanyan"
  ],
  [
    "Charlotte",
    "Cryo",
    "Sustain",
    null,
    0,
    "Charlotte"
  ],
  [
    "Sigewinne",
    "Hydro",
    "Sustain",
    null,
    0,
    "Sigewinne"
  ],
  [
    "Aino",
    "Hydro",
    "Amplifier",
    77,
    6,
    "Aino"
  ],
  [
    "Nilou",
    "Hydro",
    "Amplifier",
    80,
    0,
    "Nilou"
  ],
  [
    "Pyro Traveler",
    "Pyro",
    "Amplifier",
    76,
    6,
    "PlayerBoy"
  ],
  [
    "Xianyun",
    "Anemo",
    "Sustain",
    null,
    0,
    "Liuyun"
  ],
  [
    "Cryo Traveler",
    "Cryo",
    "Sub-DPS",
    89,
    4,
    "PlayerBoy"
  ],
  [
    "Qiqi",
    "Cryo",
    "Amplifier",
    86,
    2,
    "Qiqi"
  ],
  [
    "Ganyu",
    "Cryo",
    "Sub-DPS",
    65,
    0,
    "Ganyu"
  ]
];
// December 3 roster completion: Leyra editorial placements informed by the 7.2 Overall
// Prydwen and role-based Icy Veins tables; scores are not measured DPS.
const rosterAdditions=[
 ["Amber","Pyro","Amplifier",27,6,"Ambor"],
 ["Arataki Itto","Geo","Main DPS",57,1,"Itto"],
 ["Candace","Hydro","Amplifier",43,6,"Candace"],
 ["Chongyun","Cryo","Sub-DPS",37,6,"Chongyun"],
 ["Collei","Dendro","Sub-DPS",55,6,"Collei"],
 ["Dahlia","Hydro","Sustain",null,6,"Dahlia"],
 ["Dehya","Pyro","Sustain",null,2,"Dehya"],
 ["Diluc","Pyro","Main DPS",51,2,"Diluc"],
 ["Dori","Electro","Sustain",null,6,"Dori"],
 ["Eula","Cryo","Main DPS",35,1,"Eula"],
 ["Freminet","Cryo","Main DPS",26,6,"Freminet"],
 ["Ifa","Anemo","Sustain",null,6,"Ifa"],
 ["Jahoda","Anemo","Sustain",null,6,"Jahoda"],
 ["Kachina","Geo","Amplifier",53,6,"Kachina"],
 ["Kaveh","Dendro","Main DPS",38,6,"Kaveh"],
 ["Lisa","Electro","Amplifier",39,6,"Lisa"],
 ["Lynette","Anemo","Amplifier",58,6,"Linette"],
 ["Ningguang","Geo","Main DPS",41,6,"Ningguang"],
 ["Noelle","Geo","Main DPS",56,6,"Noel"],
 ["Razor","Electro","Main DPS",63,6,"Razor"],
 ["Sayu","Anemo","Sustain",null,6,"Sayu"],
 ["Sethos","Electro","Main DPS",44,6,"Sethos"],
 ["Shikanoin Heizou","Anemo","Main DPS",34,6,"Heizo"],
 ["Tartaglia","Hydro","Main DPS",42,0,"Tartaglia"],
 ["Thoma","Pyro","Sub-DPS",55,6,"Tohma"],
 ["Xinyan","Pyro","Sustain",null,6,"Xinyan"],
 ["Yanfei","Pyro","Main DPS",40,6,"Feiyan"],
 ["Yoimiya","Pyro","Main DPS",46,1,"Yoimiya"],
 ["Anemo Traveler","Anemo","Amplifier",41,6,"PlayerBoy"],
 ["Dendro Traveler","Dendro","Sub-DPS",56,6,"PlayerBoy"],
 ["Electro Traveler","Electro","Amplifier",32,6,"PlayerBoy"],
 ["Geo Traveler","Geo","Sub-DPS",27,6,"PlayerBoy"],
 ["Hydro Traveler","Hydro","Main DPS",17,6,"PlayerBoy"],
 ["Noelle","Geo","Sustain",null,6,"Noel"],
 ["Thoma","Pyro","Sustain",null,6,"Tohma"]
];
Object.assign(sustainCriteria,{
 "Dahlia":[56,67,25,48,80],
 "Dehya":[64,60,44,55,78],
 "Dori":[70,65,30,51,61],
 "Ifa":[75,80,54,75,77],
 "Jahoda":[77,80,62,81,80],
 "Sayu":[72,70,42,63,80],
 "Xinyan":[38,48,16,24,60],
 "Noelle":[67,53,35,48,64],
 "Thoma":[74,77,53,66,79]
});
export const characters=[...existing.map(c=>{const key=c.name+'|'+c.role;const score=balanceOverrides[key],constellation=constellationOverrides[key];return score==null&&constellation==null?c:{...c,score:score??c.score,tier:score==null?c.tier:tierFor(score),constellation:constellation??c.constellation,editorial:true};}),...[...additions,...rosterAdditions].map(([name,element,role,score,constellation,asset])=>{const rating=role==='Sustain'?evaluateSustain(sustainCriteria[name]):score;return {name,element,role,score:rating,tier:tierFor(rating),constellation,asset,editorial:true};})];

// Editorial relative ordering within each role and tier. Tier thresholds and scores remain independent.
// December 2 review: informed by the two user-provided tier-list screenshots, existing Leyra ratings,
// and prior editorial decisions. This is not a measured damage ranking or a source's exact order.
export const withinTierOrder={
  "Main DPS": {
    "SS": [
      "Sandrone",
      "Mitya",
      "Vesna",
      "Mavuika",
      "Wriothesley",
      "Zibai",
      "Nefer",
      "Flins"
    ],
    "S+": [
      "Cyno",
      "Yumemizuki Mizuki",
      "Skirk",
      "Cryo Traveler",
      "Varka",
      "Arlecchino"
    ],
    "S": [
      "Mualani",
      "Klee",
      "Varesa",
      "Lohen"
    ],
    "A": [
      "Chasca",
      "Neuvillette",
      "Kinich",
      "Navia",
      "Hu Tao",
      "Clorinde",
      "Gaming",
      "Venti",
      "Lyney",
      "Wanderer",
      "Kamisato Ayaka"
    ],
    "B": [
      "Ganyu",
      "Alhaitham",
      "Xiao",
      "Raiden Shogun",
      "Tighnari",
      "Kamisato Ayato"
    ],
    "D": [
      "Keqing",
      "Aloy"
    ]
  },
  "Sub-DPS": {
    "SS": [
      "Columbina",
      "Odette",
      "Ineffa",
      "Yae Miko",
      "Linnea",
      "Durin"
    ],
    "S+": [
      "Furina",
      "Escoffier",
      "Mitya",
      "Lauma",
      "Cryo Traveler",
      "Fischl"
    ],
    "S": [
      "Mavuika",
      "Nahida",
      "Yelan",
      "Albedo",
      "Venti",
      "Beidou"
    ],
    "A": [
      "Emilie",
      "Xiangling",
      "Xingqiu",
      "Kuki Shinobu",
      "Ororon",
      "Raiden Shogun",
      "Aino",
      "Chiori",
      "Ganyu"
    ],
    "B": [
      "Rosaria",
      "Pyro Traveler"
    ],
    "C": [
      "Kaeya"
    ]
  },
  "Amplifier": {
    "SS": [
      "Columbina",
      "Odette",
      "Mitya",
      "Lauma",
      "Nicole",
      "Sucrose",
      "Bennett"
    ],
    "S+": [
      "Citlali",
      "Ineffa",
      "Linnea",
      "Furina",
      "Vodyanitsa",
      "Xilonen",
      "Escoffier",
      "Iansan",
      "Chevreuse",
      "Durin",
      "Alyosha",
      "Valeriy",
      "Prune",
      "Mona"
    ],
    "S": [
      "Nahida",
      "Kaedehara Kazuha",
      "Faruzan",
      "Illuga",
      "Qiqi",
      "Xianyun",
      "Nilou"
    ],
    "A": [
      "Shenhe",
      "Pyro Traveler",
      "Aino",
      "Zhongli",
      "Gorou",
      "Kujou Sara",
      "Yelan",
      "Venti",
      "Diona",
      "Yumemizuki Mizuki"
    ],
    "B": [
      "Jean",
      "Rosaria",
      "Yun Jin",
      "Raiden Shogun",
      "Mika"
    ]
  },
  "Sustain": {
    "SS": [
      "Ineffa",
      "Escoffier",
      "Vodyanitsa"
    ],
    "S+": [
      "Xilonen",
      "Bennett",
      "Citlali",
      "Qiqi",
      "Linnea",
      "Alyosha"
    ],
    "S": [
      "Zhongli",
      "Kuki Shinobu",
      "Xianyun",
      "Baizhu",
      "Sangonomiya Kokomi",
      "Lan Yan",
      "Diona",
      "Chevreuse",
      "Iansan"
    ],
    "A": [
      "Jean",
      "Layla",
      "Yaoyao",
      "Kirara",
      "Charlotte",
      "Yumemizuki Mizuki",
      "Sigewinne",
      "Mika"
    ],
    "B": [
      "Barbara"
    ]
  }
};
// Keep approved within-tier positions; append new entries in score order.
for(const [name,,role] of rosterAdditions.slice().sort((a,b)=>{
 const score=([n,,,s])=>s??evaluateSustain(sustainCriteria[n]);
 return score(b)-score(a)||a[0].localeCompare(b[0]);
})){
 const {tier}=characters.find(c=>c.name===name&&c.role===role);
 (withinTierOrder[role][tier]??=[]).push(name);
}
const rankLookup=new Map(Object.entries(withinTierOrder).flatMap(([role,groups])=>Object.entries(groups).flatMap(([tier,names])=>names.map((name,index)=>[JSON.stringify([role,tier,name]),index]))));
export function compareWithinTier(a,b){
 const ar=rankLookup.get(JSON.stringify([a.role,a.tier,a.name])),br=rankLookup.get(JSON.stringify([b.role,b.tier,b.name]));
 if(ar!==undefined&&br!==undefined)return ar-br;
 if(ar!==undefined)return -1;
 if(br!==undefined)return 1;
 return b.score-a.score||a.name.localeCompare(b.name);
}
