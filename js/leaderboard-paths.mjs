export const previews = [
  ['Yelan','Yelan','Hydro','CRIT Rate · CRIT DMG · HP% · Flat HP · ER'],
  ["Raiden Shogun","Shougun","Electro","CRIT Rate · CRIT DMG · ER · ATK% · Flat ATK"],
  ["Furina","Furina","Hydro","CRIT Rate · CRIT DMG · HP% · Flat HP · ER"],
  ["Escoffier","Escoffier","Cryo","CRIT Rate · CRIT DMG · ATK% · Flat ATK · ER"],
  ["Hu Tao","Hutao","Pyro","CRIT Rate · CRIT DMG · HP% · Flat HP · EM · ATK%"],
  ['Cryo Traveler','PlayerBoy','Cryo','CRIT Rate · CRIT DMG · ATK · EM · ER'],
  ['Cyno','Cyno','Electro','CRIT Rate · CRIT DMG · ATK · EM · ER'],
  ['Neuvillette','Neuvillette','Hydro','HP · CRIT Rate · CRIT DMG · ER'],
  ['Kamisato Ayaka','Ayaka','Cryo','CRIT DMG · ATK · CRIT Rate · ER'],
  ['Zibai','Zibai','Geo','CRIT Rate · CRIT DMG · DEF · EM · ER'],
  ['Columbina','Columbina','Hydro','HP · CRIT Rate · CRIT DMG · EM · ER'],
  ['Arlecchino','Arlecchino','Pyro','ATK · CRIT Rate · CRIT DMG · EM'],
  ['Kaedehara Kazuha','Kazuha','Anemo','EM · ER'],
  ['Flins','Flins','Electro','ATK · CRIT Rate · CRIT DMG · EM · ER'],
  ['Skirk','SkirkNew','Cryo','ATK · CRIT Rate · CRIT DMG'],
  ['Nefer','Nefer','Dendro','EM · CRIT Rate · CRIT DMG'],
  ['Nahida','Nahida','Dendro','EM · CRIT Rate · CRIT DMG · ATK'],
  ['Mavuika','Mavuika','Pyro','ATK · CRIT Rate · CRIT DMG · EM'],
  ['Sandrone','MarionetteNew','Cryo','ATK · CRIT Rate · CRIT DMG · EM'],
  ['Mitya','Mitya','Electro','CRIT Rate · CRIT DMG · EM · ER'],
  ["Vesna","Vesna","Anemo","CRIT Rate · CRIT DMG · ATK · EM · ER"],
  ["Wriothesley","Wriothesley","Cryo","CRIT Rate · CRIT DMG · ATK · EM"],
  ["Yumemizuki Mizuki","Mizuki","Anemo","CRIT Rate · CRIT DMG · EM · ER"],
  ["Varka","Varka","Anemo","CRIT Rate · CRIT DMG · ATK"],
  ["Klee","Klee","Pyro","CRIT Rate · CRIT DMG · ATK · ER"],
  ["Lohen","Lohen","Cryo","CRIT Rate · CRIT DMG · ATK · EM · ER"],
  ["Mualani","Mualani","Hydro","CRIT Rate · CRIT DMG · HP · EM"],
  ["Varesa","Varesa","Electro","CRIT Rate · CRIT DMG · ATK · ER"],
  ["Ineffa","Ineffa","Electro","CRIT Rate · CRIT DMG · ATK · EM · ER"],
  ["Durin","Durin","Pyro","CRIT Rate · CRIT DMG · ATK · ER"],
  ["Yae Miko","Yae","Electro","CRIT Rate · CRIT DMG · ATK · EM · ER"],
  ["Odette","Odette","Cryo","CRIT Rate · CRIT DMG · ATK · EM"],
  ["Linnea","Linnea","Geo","CRIT Rate · CRIT DMG · DEF · EM · ER"],
  ['Venti','Venti','Anemo','ATK · CRIT Rate · CRIT DMG'],
];
export const ventiSupport = 'Venti Support';
export const wrioMelt = 'Wriothesley Reverse Melt';
export const yaeStellar = 'Yae Miko Stellar-Conduct';
export const nahidaOff = 'Nahida Off-field';
export const characterModes = {
  'Cryo Traveler': [['Cryo Traveler','DPS'],['Cryo Traveler Support','Support']],
  Columbina: [['Columbina','Sub-DPS / Support'],['Columbina DPS','DPS']],
  Venti: [['Venti','Hexerei DPS'],[ventiSupport,'Support']],
  Wriothesley: [['Wriothesley','Stellar-Conduct'],[wrioMelt,'Reverse Melt']],
  'Yae Miko': [['Yae Miko','Aggravate'],[yaeStellar,'Stellar-Conduct']],
  Nahida: [['Nahida','On-field Spread'],[nahidaOff,'Off-field']],
};
export const rankingCharacter = id => Object.entries(characterModes).find(([, modes]) => modes.some(([mode]) => mode === id))?.[0] ?? id;

const slug = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const roleSlug = label => label === 'Sub-DPS / Support' ? 'sub-dps' : slug(label);
const boardPaths = new Map(), routeNames = new Map(), boardDefaults = new Map();

for (const [name] of previews) {
  const nameSlug = slug(name);
  if (!Object.hasOwn(characterModes,name)) {
    boardPaths.set(name,nameSlug);
    routeNames.set(nameSlug,name);
    continue;
  }
  for (const [id,label] of characterModes[name]) {
    const path = nameSlug + '/' + roleSlug(label);
    boardPaths.set(id,path);
    routeNames.set(path,id);
  }
  boardDefaults.set(nameSlug,characterModes[name][0][0]);
}

const withQuery = (part,params) => {
  const query = params.toString();
  return query ? part + '?' + query : part;
};

// The app keeps using its existing query-based state internally.
export function leaderboardRouteKey(part) {
  const [path,query = ''] = part.split(/\?(.*)/s,2);
  if (path === 'leaderboard' || path === 'leaderboards') return withQuery('build-score',new URLSearchParams(query));
  if (!path.startsWith('leaderboard/')) return part;
  const name = path.slice('leaderboard/'.length);
  const selected = routeNames.get(name) ?? boardDefaults.get(name);
  if (!selected) return part;
  const params = new URLSearchParams(query);
  params.delete('character');
  params.delete('mode');
  params.delete('demo');
  params.set('character',selected);
  return withQuery('build-score',params);
}

export function leaderboardPublicPath(part) {
  const [path,query = ''] = part.split(/\?(.*)/s,2);
  if (path !== 'build-score') return null;
  const params = new URLSearchParams(query);
  const selected = params.get('character');
  const board = boardPaths.get(selected === 'Arlecchino Vaporize' ? 'Arlecchino' : selected);
  if (board) {
    params.delete('character');
    params.delete('mode');
    if (params.get('offset') === '0') params.delete('offset');
  }
  return withQuery(board ? 'leaderboard/' + board : 'leaderboard',params);
}

export function isLeaderboardPath(path) {
  if (path === 'leaderboard' || path === 'leaderboards') return true;
  return path.startsWith('leaderboard/') && leaderboardRouteKey(path) !== path;
}
