import { totalCVRating } from './cv.mjs?v=20261204.leyra-dev-total-cv-colors';
import { compareRankingRelease } from './ranking-release-order.mjs?v=20261224.leaderboard-landing';
import { genshinStatIcon } from './genshin-stat-icons.mjs?v=20261224.standard-color';
import { normalizeProfile, referencePoints, mainSlots } from './scoring-v2.mjs?v=20261206.scoring-v2';
import { defaultRankingProfiles } from './ranking-profiles-v2.mjs?v=20261206.reviewed';
import { rankingSetRules } from './ranking-set-rules.mjs?v=20261224.board-header';
import { icon } from './icons.mjs?v=20261224.standard-color';
import { gameAsset, gameImage, isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { showcasePortrait } from './personal-card.mjs?v=20261224.board-header';
// Scores are calculated by the server with scoring v2 (js/scoring-v2.mjs).
const builtInPreviews = [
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
const ventiSupport = 'Venti Support';
const wrioMelt = 'Wriothesley Reverse Melt';
const yaeStellar = 'Yae Miko Stellar-Conduct';
const nahidaOff = 'Nahida Off-field';
const characterModes = {
  'Cryo Traveler': [['Cryo Traveler','DPS'],['Cryo Traveler Support','Support']],
  Columbina: [['Columbina','Sub-DPS / Support'],['Columbina DPS','DPS']],
  Venti: [['Venti','Hexerei DPS'],[ventiSupport,'Support']],
  Wriothesley: [['Wriothesley','Stellar-Conduct'],[wrioMelt,'Reverse Melt']],
  'Yae Miko': [['Yae Miko','Aggravate'],[yaeStellar,'Stellar-Conduct']],
  Nahida: [['Nahida','On-field Spread'],[nahidaOff,'Off-field']],
};
// Boards: the built-in list until the server reports the active ones (Console › Leaderboards).
const builtInBoards = defaultRankingProfiles.map(({ key, slug, character, mode, profile }) => ({ key, slug, character, mode, profile }));
let activeBoards = null, extraPreviews = [], extraModes = {};
const allModes = () => ({ ...characterModes, ...extraModes });
function currentPreviews() {
  if (!activeBoards) return builtInPreviews;
  const keys = new Set(activeBoards.map(board => board.key));
  const modes = allModes();
  return [...builtInPreviews.filter(([name]) => (modes[name] ?? [[name]]).some(([key]) => keys.has(key))), ...extraPreviews];
}
export const rankingBoards = () => activeBoards ?? builtInBoards;
export const firstModeKey = name => (allModes()[name] ?? [])[0]?.[0] ?? name;
export const boardForKey = key => rankingBoards().find(board => board.key === key) ?? null;
// list: [{slug, character, mode}] from the server; records: game catalogue entries for new characters.
export function setRankingBoards(list, records = []) {
  const known = new Map(builtInBoards.map(board => [board.slug, board]));
  const tiles = new Set(builtInPreviews.map(([name]) => name));
  const byCharacter = new Map();
  for (const entry of list) byCharacter.set(entry.character, [...(byCharacter.get(entry.character) ?? []), entry]);
  activeBoards = list.map(entry => {
    const builtIn = known.get(entry.slug);
    const alone = byCharacter.get(entry.character).length === 1 && !tiles.has(entry.character);
    return { ...entry, key: builtIn?.key ?? (alone ? entry.character : entry.slug), profile: entry.profile ?? builtIn?.profile };
  });
  extraPreviews = []; extraModes = {};
  for (const [character, entries] of byCharacter) {
    const boards = activeBoards.filter(board => board.character === character);
    if (tiles.has(character)) {
      const builtInModes = characterModes[character] ?? [[character, builtInBoards.find(board => board.key === character)?.mode ?? character]];
      const added = boards.filter(board => !known.has(board.slug));
      if (added.length) extraModes[character] = [...builtInModes, ...added.map(board => [board.key, board.mode])];
      continue;
    }
    const record = records.find(item => item.name === character);
    const asset = record?.portrait?.match(/UI_AvatarIcon_([A-Za-z0-9]+)\.png$/)?.[1] ?? '';
    extraPreviews.push([character, asset, record?.element ?? 'Anemo', '', { id:record?.id, introduced:record?.introduced }]);
    if (entries.length > 1) extraModes[character] = boards.map(board => [board.key, board.mode]);
  }
}
const rankingCharacter = id => Object.entries(allModes()).find(([, modes]) => modes.some(([mode]) => mode === id))?.[0] ?? id;
export const isBuildScoreCharacter = name => Boolean(boardForKey(name)) || currentPreviews().some(([character]) => character === rankingCharacter(name));
export function rankingTitle(name, element, characterId) {
  const cryoTraveler = element === 'Cryo' && ['c-10000005-505','c-10000007-705'].includes(characterId);
  return cryoTraveler ? 'Cryo Traveler' : name === 'Cryo Traveler' ? '' : name === 'Kazuha' ? 'Kaedehara Kazuha' : name;
}
export function characterBuildScoreLink(name, element, characterId) {
  const title = rankingTitle(name, element, characterId);
  return isBuildScoreCharacter(title) ? '#build-score?character=' + encodeURIComponent(title) : '';
}
export const leaderboardFavoriteOptions = Object.freeze(Object.fromEntries(builtInPreviews.flatMap(([name]) =>
  (characterModes[name] ?? [[name, '']]).map(([id, mode]) => [id, {
    label: mode ? name + ' · ' + mode : name,
    character: name,
    mode,
  }])
)));
// Render only public server-ranked rows.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function rankingAvatar(source) {
  return isGameAsset(source)
    ? showcasePortrait(source, 'avatar', { lazy: true })
    : `<span class="avatar image-placeholder">${icon('star')}</span>`;
}
const pointFormat = new Intl.NumberFormat('en-GB', {maximumFractionDigits: 2});
function formatPoints(value) {
  return value == null || !Number.isFinite(Number(value)) ? '—' : pointFormat.format(Number(value));
}
const scoreTiers = ['mythic','legendary','epic','rare','uncommon','common','basic'];
function critValueBadge(value) {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  const rating = totalCVRating(Number(value));
  const title = { ruby:'Ruby', 'bright-gold':'Bright gold', gold:'Gold', purple:'Purple', blue:'Blue', unrated:'Unrated' }[rating];
  const points = formatPoints(value);
  return '<span class="ranking-score ranking-total-cv" data-total-cv-rating="'+rating+'" title="'+title+'" aria-label="'+points+', '+title+'">'+points+'</span>';
}
function localDetail(category,content,attributes,label) {
  return '<button type="button" class="ranking-detail-trigger ranking-metric-trigger" data-ranking-category="'+category+'" '+attributes+' aria-label="'+escapeHtml(label)+'" aria-expanded="false">'+content+'</button>';
}
// Scoring v2: tier by placement on this board (Top 1 % Mythic, 5 % Legendary, 20 % Epic).
function placementLabel(row) {
  const top = Number(row.top);
  if (!Number.isFinite(top) || top <= 0 || top > 100) return '—';
  const tier = String(row.tier ?? 'Rare').toLowerCase();
  const color = scoreTiers.includes(tier) ? tier : 'rare';
  const label = color[0].toUpperCase() + color.slice(1);
  const position = 'Top ' + formatPoints(top) + '%';
  return '<span class="ranking-score ranking-score--' + color + ' ranking-quality--rv" title="' + escapeHtml(label) + '" aria-label="' + escapeHtml(position + ', ' + label) + '">' + escapeHtml(position) + '</span>';
}
function critLabel(row) {
  if (row.cvIncludesMain) return localDetail('cv',critValueBadge(row.cv),
    'data-cv-includes-main="true" data-value="'+escapeHtml(row.cv??'')+'"','Crit Value details');
  return localDetail('cv',critValueBadge(row.cv),'data-value="'+escapeHtml(row.cv??'')+'" data-crit-rate="'+escapeHtml(row.critRate??'')+'" data-crit-dmg="'+escapeHtml(row.critDmg??'')+'"','Crit Value details');
}
function rankStyle(rank) {
  return ({1:'gold',2:'silver',3:'bronze'})[Number(rank)] ?? 'standard';
}
function constellationLabel(row) {
  return row.constellations != null && /^[0-6]$/.test(String(row.constellations)) ? '<button type="button" class="ranking-constellation ranking-detail-trigger" data-ranking-category="constellations" data-ranking-id="'+escapeHtml(String(row.characterId??'').replace(/^c-/,''))+'" data-constellation="'+row.constellations+'" aria-label="Constellation '+row.constellations+' details" aria-expanded="false">C'+row.constellations+'</button>' : '—';
}
function weaponLabel(row) {
  const name=escapeHtml(row.weaponName ?? 'Equipped weapon');
  const picture=isGameAsset(row.weaponIcon) ? '<img class="ranking-weapon" src="'+escapeHtml(gameImage(row.weaponIcon))+'" alt="" loading="lazy" data-fallback referrerpolicy="no-referrer">' : '<span class="ranking-weapon ranking-weapon-empty">—</span>';
  if (!/^\d{1,10}$/.test(String(row.weaponId??''))) return '<span title="'+name+'">'+picture+'</span>';
  return '<button type="button" class="ranking-detail-trigger" title="'+name+'" data-ranking-category="weapons" data-ranking-id="'+Number(row.weaponId)+'" data-level="'+escapeHtml(row.weaponLevel??'')+'" data-refinement="'+escapeHtml(row.weaponRefinement??'')+'" data-promote="'+escapeHtml(row.weaponPromote??'')+'" aria-label="'+name+' details" aria-expanded="false">'+picture+'</button>';
}
// Fallback for set names: the saved build lists active bonuses as "4-piece · Golden Troupe".
export function setBonusNames(bonuses) {
  const names = { 2: [], 4: [] };
  for (const entry of Array.isArray(bonuses) ? bonuses : []) {
    const match = String(entry?.name ?? entry ?? '').match(/^\s*([24])\s*-?\s*(?:piece|pc|×)\s*[·:-]?\s*(.+?)\s*$/i);
    if (match) names[match[1]].push(match[2]);
  }
  return names;
}
function artifactSetLabel(row) {
  const sets = Array.isArray(row.artifactSets) ? row.artifactSets.filter(set =>
    /^[1-9]\d{4}$/.test(String(set?.id ?? '')) && [2, 4].includes(Number(set.pieces))
  ) : [];
  if (!sets.length) return '<span title="No active artifact set bonus" aria-label="No active artifact set bonus">—</span>';
  const bonusNames = setBonusNames(row.setBonuses);
  return '<span class="ranking-artifact-sets">'+sets.slice(0,2).map(set=>{
    if (!set.name) set = { ...set, name: bonusNames[Number(set.pieces)]?.shift() };
    const pieces=Number(set.pieces), id=Number(set.id);
    const context=pieces+'-piece set equipped';
    const label=escapeHtml(set.name ? set.name+' · '+context : 'Artifact set · '+context);
    const src=isGameAsset(set.icon)?set.icon:gameAsset('UI_RelicIcon_'+id+'_4');
    return '<button type="button" class="ranking-artifact-set ranking-detail-trigger" data-ranking-category="artifacts" data-ranking-id="'+id+'" data-ranking-set-context="'+context+'" aria-label="'+label+'" aria-expanded="false"><img src="'+escapeHtml(gameImage(src))+'" alt="" data-fallback loading="lazy" referrerpolicy="no-referrer"><small aria-hidden="true">'+pieces+'</small></button>';
  }).join('')+'</span>';
}
// Character stats shown beside each build, as on Akasha: the ranking's element bonus, HP, ATK,
// DEF and EM where the ranking uses them, and ER. Values are the character's totals.
const statLabels = { 'Elemental Mastery': 'EM', 'Energy Recharge': 'ER' };
export function rankingStatColumns(profile) {
  if (!profile) return [];
  const p = normalizeProfile(profile);
  const counts = stat => (p.weights[stat] ?? 0) > 0 || (p.weights[stat + '%'] ?? 0) > 0 ||
    mainSlots.some(slot => (p.mains[slot]?.[stat] ?? p.mains[slot]?.[stat + '%'] ?? 0) > 0);
  const bonus = Object.entries(p.mains.Goblet ?? {}).filter(([stat, factor]) => / DMG Bonus$/.test(stat) && factor >= 0.5)
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  return [bonus, 'HP', 'ATK', counts('DEF') && 'DEF', counts('Elemental Mastery') && 'Elemental Mastery', 'Energy Recharge'].filter(Boolean);
}
// Enka labels such as "Max HP" or "Hydro DMG Bonus" match the column names "HP" and "Hydro DMG".
const statKey = name => String(name).trim().toLowerCase().replace(/^max\s+/, '').replace(/\s+bonus$/, '');
// stats: {"HP": 18042, "Pyro DMG Bonus": "46.6%", …} or [["HP", 18042], …]
function rowStat(row, stat) {
  const stats = Array.isArray(row.stats) ? Object.fromEntries(row.stats.filter(Array.isArray)) : row.stats;
  if (!stats || typeof stats !== 'object') return null;
  const key = Object.keys(stats).find(name => statKey(name) === statKey(stat));
  const value = key === undefined ? null : Number(String(stats[key]).replace(/[%,\s]/g, ''));
  return Number.isFinite(value) ? value : null;
}
const percentStat = stat => /DMG Bonus$|Energy Recharge|CRIT|Healing/.test(stat);
function statCell(row, stat) {
  const value = rowStat(row, stat);
  const text = value === null ? '—' : percentStat(stat) ? value.toFixed(1) + '%' : Math.round(value).toLocaleString('en-GB');
  const png = genshinStatIcon(stat);
  const glyph = png ? `<img width="16" height="16" alt="" aria-hidden="true" src="data:image/png;base64,${png}">` : '';
  return `<td class="ranking-stat-cell"><span class="ranking-stat-value" title="${escapeHtml(stat)}">${glyph}<span>${escapeHtml(text)}</span></span></td>`;
}
function critRatio(row) {
  const rate = rowStat(row, 'CRIT Rate'), dmg = rowStat(row, 'CRIT DMG');
  if (rate === null || dmg === null) return '';
  const glyph = stat => { const png = genshinStatIcon(stat); return png ? `<img width="14" height="14" alt="" aria-hidden="true" src="data:image/png;base64,${png}">` : ''; };
  return `<span class="ranking-crit-ratio" title="CRIT Rate : CRIT DMG (character total)">${glyph('CRIT Rate')}${rate.toFixed(1)}<span aria-hidden="true">:</span>${glyph('CRIT DMG')}${dmg.toFixed(1)}</span>`;
}
// Server badge in a fixed-width slot before the avatar, so every avatar lines up.
// Accepts the profile region keys (europe, tw-hk-mo, …) as well as short labels (EU, NA, …).
const regionBadges = {
  europe: ['EU', 'eu', 'Europe'], eu: ['EU', 'eu', 'Europe'],
  america: ['NA', 'na', 'America'], na: ['NA', 'na', 'America'],
  asia: ['ASIA', 'asia', 'Asia'],
  'tw-hk-mo': ['TW/HK/MO', 'twhkmo', 'TW/HK/MO'], 'tw/hk/mo': ['TW/HK/MO', 'twhkmo', 'TW/HK/MO'], twhkmo: ['TW/HK/MO', 'twhkmo', 'TW/HK/MO'],
  china: ['CN', 'cn', 'China · Official'], cn: ['CN', 'cn', 'China · Official'],
  'china-bilibili': ['CN · B', 'cn', 'China · Bilibili'],
};
export const rankingRegion = region => typeof region === 'string' ? regionBadges[region.trim().toLowerCase()] ?? null : null;
const validRegion = region => rankingRegion(region) !== null;
const regionBadge = row => {
  const badge = rankingRegion(row.region);
  if (!badge) return '<span class="ranking-region ranking-region--none" aria-hidden="true"></span>';
  const [label, tone, title] = badge;
  return `<span class="ranking-region ranking-region--${tone}" title="Server: ${escapeHtml(title)}">${escapeHtml(label)}</span>`;
};

export function buildScoreRows(rows = [], columns = []) {
  const showRegions = rows.some(row => validRegion(row.region));
  return rows.map(row => {
    const player = `${showRegions ? regionBadge(row) : ''}${rankingAvatar(row.playerAvatar ?? row.avatar)}<span class="ranking-player-name">${escapeHtml(row.playerName)}</span>`;
    const playerCell = /^p-[a-f0-9]{32}$/.test(row.playerId ?? '')
      ? `<a class="identity ranking-player-link" href="#players/${encodeURIComponent(row.playerId)}">${player}</a>`
      : `<span class="identity">${player}</span>`;
    return `<tr class="ranking-build-row ranking-rank--${rankStyle(row.rank)}" data-build-id="${escapeHtml(row.id)}" data-rank="${Number(row.rank) || ''}">
      <td class="ranking-rank-cell"><button class="ranking-open-build" type="button" aria-label="Open ${escapeHtml(row.characterName)} build for ${escapeHtml(row.playerName)}" aria-haspopup="dialog">${escapeHtml(row.rank)}</button></td>
      <td class="ranking-player-cell">${playerCell}</td>
      <td class="ranking-weapon-cell"><span class="ranking-loadout"><span class="ranking-character-icons">${weaponLabel(row)}</span></span></td>
      <td class="ranking-constellation-cell">${constellationLabel(row)}</td>
      <td class="ranking-artifact-cell">${artifactSetLabel(row)}</td>
      <td class="ranking-score-cell ranking-rv-cell">${placementLabel(row)}</td>
      <td class="ranking-score-cell ranking-cv-cell">${critRatio(row)}${critLabel(row)}</td>${columns.map(stat => statCell(row, stat)).join('')}
    </tr>`;
  }).join('');
}
const pickerElements = { Pyro:'Fire', Hydro:'Water', Anemo:'Wind', Electro:'Electric', Dendro:'Grass', Cryo:'Ice', Geo:'Rock' };
function pickerElementButtons() {
  return '<button type="button" class="picker-element" data-picker-element="" aria-pressed="true">'+icon('globe')+'<span>All</span></button>'+Object.entries(pickerElements).map(([element,asset])=>`<button type="button" class="picker-element ranking-element--${element.toLowerCase()}" data-picker-element="${element.toLowerCase()}" aria-pressed="false" aria-label="${element}" title="${element}"><img src="${element==='Cryo'?'https://gi.yatta.moe/assets/UI/UI_Buff_Element_Ice.png':gameAsset('UI_Buff_Element_'+asset)}" alt="" width="24" height="24" data-fallback ${element==='Cryo'?'data-game-icon-fallback="assets/icons/cryo-fallback.svg"':''} referrerpolicy="no-referrer"><span>${element}</span></button>`).join('');
}
export function matchesPickerCharacter(name, element, query = '', selectedElement = '') {
  query = query.trim().toLowerCase();
  return (!selectedElement || element === selectedElement) && (name.includes(query) || element.includes(query));
}
const pageSize = 20;
function rankingEmptySlots(filled, offset, columns = []) {
  const hiddenCell = classes => `<td class="${classes}"><span aria-hidden="true">—</span></td>`;
  // Only an empty board gets a placeholder row; partly filled pages end after the last build.
  return Array.from({length:filled === 0 ? 1 : 0}, (_,i) => {
    const firstOnEmptyBoard = filled===0 && i===0;
    return `<tr class="ranking-empty-slot"${firstOnEmptyBoard?'':' aria-hidden="true"'}>
      <td class="ranking-rank-cell"><span aria-hidden="true">${offset+filled+i+1}</span></td>
      <td class="ranking-player-cell"><span class="ranking-empty-player">${firstOnEmptyBoard?'No ranked builds yet.':'<span aria-hidden="true">—</span>'}</span></td>
      ${hiddenCell('ranking-weapon-cell')}${hiddenCell('ranking-constellation-cell')}${hiddenCell('ranking-artifact-cell')}
      ${hiddenCell('ranking-score-cell ranking-rv-cell')}${hiddenCell('ranking-score-cell ranking-cv-cell')}${columns.map(() => hiddenCell('ranking-stat-cell')).join('')}
    </tr>`;
  }).join('');
}
// "Find my build": a player name or Genshin UID jumps to that player's row.
function rankingFindForm(slug) {
  return `<form class="ranking-find" data-ranking-find="${escapeHtml(slug)}" role="search">
    <label><span>Find a player</span><input name="query" type="search" maxlength="40" autocomplete="off" placeholder="Player name or UID"></label>
    <button class="button" type="submit">Find</button><p class="ranking-find-status" role="status"></p></form>`;
}
export function rankingPageFor(rank, size = pageSize) { return Math.max(0, Math.floor((Number(rank) - 1) / size) * size); }
function rankingPager(url, total, offset) {
  const pageCount = Math.max(1, Math.ceil(Number(total) / pageSize) || 1);
  if (pageCount <= 1 && offset === 0) return '';
  const currentPage = Math.min(pageCount, Math.floor(offset / pageSize) + 1);
  const arrow = direction => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${direction === 'previous' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'}"/></svg>`;
  const step = (direction, label, href) => {
    const content = direction === 'previous'
      ? `${arrow(direction)}<span>${label}</span>`
      : `<span>${label}</span>${arrow(direction)}`;
    const className = "button ranking-page-action ranking-page-action--" + direction;
    return href
      ? `<a class="${className}" href="${href}" rel="${direction === 'previous' ? 'prev' : 'next'}" aria-label="${label} page">${content}</a>`
      : `<button class="${className}" type="button" disabled aria-label="${label} page">${content}</button>`;
  };
  return `<nav class="ranking-pagination" aria-label="Leaderboard pages">
    ${step('previous', 'Previous', offset > 0 ? url(Math.max(0, offset - pageSize)) : null)}
    <span class="ranking-page-number" aria-current="page">Page <strong>${currentPage}</strong></span>
    ${step('next', 'Next', offset + pageSize < total ? url(offset + pageSize) : null)}
  </nav>`;
}

function substatGlyph(stat, context = '') {
  const full = { EM:'Elemental Mastery', ER:'Energy Recharge', 'Flat ATK':'Flat ATK','Flat DEF':'Flat DEF','Flat HP':'Flat HP' };
  const title = Object.hasOwn(full, stat) ? full[stat] : stat;
  const tip = context ? title + ' · ' + context : title;
  const png = genshinStatIcon(title.replace(/^Flat /, ''));
  const glyph = png ? `<img width="21" height="21" alt="" aria-hidden="true" src="data:image/png;base64,${png}">` : `<span aria-hidden="true">${escapeHtml(stat)}</span>`;
  const qualifier = stat.endsWith('%') ? '%' : stat.startsWith('Flat ') ? '+' : '';
  return `<li><button type="button" class="ranking-stat-button" aria-label="${escapeHtml(tip)}" aria-expanded="false" data-ranking-stat="${escapeHtml(tip)}">${glyph}${qualifier ? `<small aria-hidden="true">${qualifier}</small>` : ''}</button></li>`;
}

const statShort = { 'Elemental Mastery': 'EM', 'Energy Recharge': 'ER', HP: 'Flat HP', ATK: 'Flat ATK', DEF: 'Flat DEF' };
const shortStat = stat => Object.hasOwn(statShort, stat) ? statShort[stat] : stat;
// Artifact sets of a board: the server's own list first, else the curated one for that mode.
const setNames = new Map(Object.values(rankingSetRules).flatMap(rule => rule.four));
export function boardSets(board) {
  const { setRules, sets } = board?.profile ?? {};
  const own = [...(Array.isArray(setRules) ? setRules.flatMap(rule => rule?.ids ?? []) : []), ...(Array.isArray(sets) ? sets : [])];
  const ids = own.length ? own : (rankingSetRules[board?.key]?.four ?? []).map(([id]) => id);
  return [...new Set(ids.map(Number))].filter(id => /^[1-9]\d{4}$/.test(String(id))).map(id => ({ id, name: setNames.get(id) ?? '' }));
}
function scoringFocus(board) {
  if (!board?.profile) return '';
  const profile = normalizeProfile(board.profile);
  const weights = Object.entries(profile.weights).sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en'));
  const best = slot => {
    const entries = Object.entries(profile.mains[slot] ?? {}).sort((a, b) => b[1] - a[1]);
    return entries.filter(([, factor]) => factor === entries[0]?.[1]).map(([stat]) => stat);
  };
  const compact = new Map();
  for (const slot of mainSlots) for (const stat of best(slot)) {
    if (!compact.has(stat)) compact.set(stat, { slots: [], substat: false });
    compact.get(stat).slots.push(slot);
  }
  for (const [stat] of weights) {
    if (!compact.has(stat)) compact.set(stat, { slots: [], substat: false });
    compact.get(stat).substat = true;
  }
  const setIcons = boardSets(board).map(({ id, name }) => `<li><button type="button" class="ranking-stat-button ranking-set-requirement ranking-detail-trigger" data-ranking-category="artifacts" data-ranking-id="${id}" data-ranking-set-context="Counts for this leaderboard" title="${escapeHtml(name || 'Artifact set')}" aria-label="${escapeHtml(name || 'Artifact set')} set details" aria-expanded="false"><img width="21" height="21" src="${escapeHtml(gameAsset('UI_RelicIcon_' + id + '_4'))}" alt="" data-fallback referrerpolicy="no-referrer"></button></li>`).join('');
  const row = (title, items) => `<div class="ranking-stat-focus-row" data-ranking-stat-row><strong>${title}</strong><div class="ranking-stat-group"><ul>${items}</ul><span class="ranking-stat-tooltip" data-ranking-stat-tooltip aria-hidden="true" hidden></span></div></div>`;
  const pct = factor => Math.round(factor * 100) + '%';
  return `<div class="ranking-stat-focus" aria-label="Leaderboard stats"><div class="ranking-recommended">
  <div class="ranking-stat-group ranking-compact-stats" data-ranking-stat-row>
    <ul>${[...compact].map(([stat, { slots, substat }]) => substatGlyph(shortStat(stat), [slots.length ? 'Main: ' + slots.join(', ') : '', substat ? 'Substat' : ''].filter(Boolean).join(' · '))).join('')}${setIcons ? `<li class="ranking-compact-sets"><ul aria-label="Artifact sets">${setIcons}</ul></li>` : ''}</ul>
    <span class="ranking-stat-tooltip" data-ranking-stat-tooltip aria-hidden="true" hidden></span>
  </div>
  <div class="ranking-desktop-stats"><div class="ranking-recommended-mains"><h4>Main stats</h4>
    <div class="ranking-recommended-slots">${mainSlots.map(slot => `<div class="ranking-recommended-slot ranking-stat-focus-row" data-ranking-stat-row><strong>${slot}</strong><div class="ranking-stat-group"><ul>${best(slot).map(stat => substatGlyph(shortStat(stat))).join('')}</ul><span class="ranking-stat-tooltip" data-ranking-stat-tooltip aria-hidden="true" hidden></span></div></div>`).join('')}</div>
  </div>
  ${row('Substats', weights.map(([stat]) => substatGlyph(shortStat(stat))).join(''))}
  ${setIcons ? `<div class="ranking-stat-focus-row ranking-board-sets"><strong>Artifact sets</strong><div class="ranking-stat-group"><ul aria-label="Artifact sets">${setIcons}</ul></div></div>` : ''}
  </div></div>
  <dialog id="ranking-scoring-dialog" class="ranking-scoring-explainer ranking-notes" aria-labelledby="ranking-scoring-heading">
    <div class="ranking-scoring-header">
      <h2 id="ranking-scoring-heading">How scoring works</h2>
      <form method="dialog"><button class="ranking-scoring-close" type="submit" aria-label="Close scoring guide" autofocus><span aria-hidden="true">×</span></button></form>
    </div>
    <div class="ranking-notes-body">
      <div class="ranking-note-card">
        <h3>How placements are calculated</h3>
        <p>Builds are ordered by their internal artifact score. The board shows each build’s rank and top percentage, not its raw score. Weapons, constellations, talents and set effects do not change the ranking score.</p>
        <p>Each substat is converted into rolls (value ÷ highest single roll) and multiplied by its weight. Main stats multiply their piece: listed stats count with their percentage, anything else with ${pct(profile.offMainFactor)}.</p>
        <p>Energy Recharge above ${formatPoints(profile.erTarget)} % and CRIT Rate above ${formatPoints(profile.critCap)} % (counting ${formatPoints(profile.critBase)} % base) count only 20 %.</p>
        <p>Colours follow the placement on this board: Top 1 % Mythic, Top 5 % Legendary, Top 20 % Epic.</p>
        ${profile.explainer ? `<p>${escapeHtml(profile.explainer)}</p>` : ''}
      </div>
      <div class="ranking-note-card ranking-scoring-profile">
        <h3>${escapeHtml(board.mode || 'Score breakdown')}</h3>
        <p class="ranking-notes-mode">Reference: ${formatPoints(Math.round(referencePoints(profile) * 100) / 100)} weighted rolls = 100</p>
        <h4>Main stats by slot</h4>
        <div class="ranking-notes-mainstats">${mainSlots.map(slot => `<div class="ranking-notes-slot"><strong>${slot}</strong><ul>${Object.entries(profile.mains[slot] ?? {}).sort((a, b) => b[1] - a[1]).map(([stat, factor]) => `<li><span>${escapeHtml(stat)}</span><strong aria-label="${pct(factor)} of the piece's points">${pct(factor)}</strong></li>`).join('')}</ul></div>`).join('')}</div>
        <h4>Substat weights</h4><ul class="ranking-note-weights">${weights.map(([stat, weight]) => `<li><span>${escapeHtml(stat)}</span><strong>×${formatPoints(weight)}</strong></li>`).join('')}</ul><p>Unlisted stats do not count.</p>
      </div>
    </div>
  </dialog></div>`;
}

export function buildScorePage(rows = [], selected = '', total = rows.length, offset = 0, preview, includePreview = false, board = boardForKey(selected)) {
  const isPreviewName = name => (includePreview || preview) && name === 'Vodyanitsa';
  const url = (name, start = 0, explicitMode = false) => name ? '#build-score?' + new URLSearchParams({character:name,...(explicitMode && name === 'Cryo Traveler' ? {mode:'dps'} : {}),...(isPreviewName(name) ? {demo:'vodyanitsa'} : {}),offset:String(start)}).toString() : '#build-score';
  const selectedCharacter = rankingCharacter(selected);
  // Stat columns appear once the board's rows carry character stats.
  // An element DMG column only shows when at least one listed build actually has that bonus.
  const statColumns = rows.some(row => row.stats) ? rankingStatColumns(board?.profile)
    .filter(stat => !/DMG Bonus$/.test(stat) || rows.some(row => rowStat(row, stat))) : [];
  const pickerOptions = includePreview || preview ? [...currentPreviews(), ['Vodyanitsa','Vodyanitsa','Hydro']] : currentPreviews();
  const [, selectedAsset, selectedElement] = pickerOptions.find(([name]) => name === selectedCharacter) ?? [];
  const selectedSplash = selectedAsset && gameAsset('UI_Gacha_AvatarImg_' + selectedAsset);
  const characterPortrait = (name, asset, fromRows = true) => {
    // Skirk's circular profile badge isn't her portrait.
    if (name === 'Skirk') return gameAsset('UI_AvatarIcon_SkirkNew');
    // Build rows carry side icons and costumes, so headers use the catalogue portrait.
    if (!fromRows && asset) return gameAsset('UI_AvatarIcon_' + asset);
    return rows.find(row => row.characterName === name && isGameAsset(row.characterArtwork))?.characterArtwork
      ?? (asset ? gameAsset('UI_AvatarIcon_' + asset) : '');
  };
  const portraitMarkup = (name, asset, size, className = '', lazy = false, fromRows = true) => {
    const img = (src, css = '') => `<img${css ? ' class="' + css + '"' : ''}
      src="${escapeHtml(gameImage(src) ?? '')}" alt="" width="${size}" height="${size}"${lazy ? ' loading="lazy"' : ''} data-fallback referrerpolicy="no-referrer">`;
    if (name === 'Cryo Traveler') {
      return `<span class="ranking-split-portrait${className ? ' ' + className : ''}" aria-hidden="true">
        ${img(gameAsset('UI_AvatarIcon_PlayerBoy'), 'ranking-traveler-half ranking-traveler-half--left')}
        ${img(gameAsset('UI_AvatarIcon_PlayerGirl'), 'ranking-traveler-half ranking-traveler-half--right')}
      </span>`;
    }
    const source = characterPortrait(name, asset, fromRows);
    return source ? img(source, className) : '';
  };
  const modeList = (allModes()[selectedCharacter] ?? []).filter(([id]) => !activeBoards || boardForKey(id));
  const modes = modeList.length > 1 ? modeList : null;
  const modeTabs = modes ? `<nav class="ranking-mode-tabs" aria-label="${escapeHtml(selectedCharacter)} leaderboard mode">
    ${modes.map(([id,label]) => `<a class="button" href="${url(id, 0, true)}" ${selected === id ? 'aria-current="page"' : ''}>${escapeHtml(label)}</a>`).join('')}
  </nav>` : '';
  const renderPicker = picker => {
    const count = `<span class="picker-count" role="status">${pickerOptions.length} characters</span>`;
    const pickerId = picker === 'dialog' ? 'character-filter-dialog' : 'character-filter-' + picker;
    return `<${picker} class="character-filter-dialog${picker === 'dialog' ? '' : picker === 'aside' ? ' panel ranking-desktop-picker' : ' character-leaderboard-picker'}" id="${pickerId}" data-leaderboard-picker aria-labelledby="${pickerId}-title">
    <div class="character-filter-controls"><div class="character-filter-header"><div class="picker-title"><h2 id="${pickerId}-title" tabindex="-1">Choose a character</h2>${picker === 'section' ? count : ''}</div>${picker === 'dialog' ? '<form method="dialog"><button class="button character-filter-close" aria-label="Close character filter" type="submit"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></form>' : ''}</div>
    <label class="character-filter-search">${icon('search')}<input type="search" placeholder="Search characters…" aria-label="Search characters" autocomplete="off"></label>
    <div class="picker-elements" role="group" aria-label="Filter by element">${pickerElementButtons()}</div>
    ${picker === 'section' ? '' : `<div class="picker-list-heading"><span>Available rankings</span>${count}</div>`}</div>
    <div class="picker-scroll"><div data-leaderboard-favorites hidden></div><nav class="build-ranking-filters character-filter-grid" aria-label="Leaderboard categories">
  ${[...pickerOptions].sort(compareRankingRelease).map(([name,asset,element])=>`<div class="build-ranking-filter-group" data-board-option="${escapeHtml(name)}" data-character-option="${escapeHtml(name.toLowerCase())}"${name === 'Cryo Traveler' ? ' data-character-aliases="aether lumine"' : ''} data-element="${escapeHtml(element.toLowerCase())}"><a class="build-ranking-filter ranking-element--${element.toLowerCase()}" href="${url(name)}" aria-label="${name}${isPreviewName(name) ? ' (Preview)' : ''}" title="${name}${isPreviewName(name) ? ' (Preview)' : ''}" ${selectedCharacter===name?'aria-current="true"':''}><span class="picker-portrait">${portraitMarkup(name, asset, 44, '', true, false)}</span><span class="build-ranking-name">${escapeHtml(name)}${isPreviewName(name) ? ' <small class="picker-preview-tag" aria-hidden="true">Preview</small>' : ''}</span><span class="picker-selected-mark" aria-hidden="true">✓</span></a></div>`).join('')}
  </nav>
    <div class="character-filter-empty" hidden><span>${icon('search')}</span><strong>No matching characters</strong><p>Try a different name or element.</p><button class="button" type="button" data-picker-reset>Clear filters</button></div></div>
  </${picker}>`;
  };
  const newest = [...pickerOptions].filter(([name]) => !isPreviewName(name)).sort(compareRankingRelease).slice(0, 4);
  const newestRow = `<section class="ranking-newest" aria-labelledby="ranking-newest-title"><div class="ranking-section-heading"><h2 id="ranking-newest-title">Newest leaderboards</h2><span class="ranking-section-note">Current #1</span></div><ul role="list">${newest.map(([name, asset, element]) => `<li><a class="ranking-newest-card ranking-element--${escapeHtml(element.toLowerCase())}" href="${url(name)}"><span class="ranking-newest-portrait">${portraitMarkup(name, asset, 56, '', false, false)}</span><span class="ranking-newest-copy"><strong>${escapeHtml(name)}</strong><small title="${escapeHtml(element)}"><img src="${escapeHtml(gameImage(gameAsset('UI_Buff_Element_' + pickerElements[element])))}" alt="${escapeHtml(element)}" width="15" height="15" data-fallback referrerpolicy="no-referrer"><span>${escapeHtml((allModes()[name] ?? [[name, boardForKey(name)?.mode ?? 'Leaderboard']]).map(([, label]) => label).join(' · '))}</span></small></span><span class="ranking-newest-leader" data-ranking-leader="${escapeHtml(name)}"><span class="ranking-leader-place" aria-hidden="true">1</span><span class="ranking-leader-text"><span class="skeleton-shape ranking-leader-loading"></span></span></span></a></li>`).join('')}</ul></section>`;
  const rankingGuide = `<section class="ranking-guide" aria-labelledby="ranking-guide-title"><h2 class="sr-only" id="ranking-guide-title">How to get on a leaderboard</h2><ol role="list">
    <li><span class="ranking-guide-step">1</span><div><strong>Show your characters</strong><p>Put them in your in-game Character Showcase.</p></div></li>
    <li><span class="ranking-guide-step">2</span><div><strong>Import your UID</strong><p>Search your UID in Showcase.</p></div></li>
    <li><span class="ranking-guide-step">3</span><div><strong>Get your placement</strong><p>Every ranked build gets a Top %.</p></div></li>
  </ol><a class="button primary ranking-guide-action" href="#players">${icon('search',16)}Find my UID</a></section>`;
  const elementIcon = element => element === 'Cryo' ? 'https://gi.yatta.moe/assets/UI/UI_Buff_Element_Ice.png' : gameAsset('UI_Buff_Element_' + pickerElements[element]);
  const boardIdentity = `<div class="ranking-board-id">
    <span class="ranking-board-portrait">${portraitMarkup(selectedCharacter, selectedAsset, 80, '', false, false)}</span>
    <div class="ranking-board-copy"><p class="eyebrow">Leaderboard</p>
      <div class="leaderboard-title-line"><h1 class="ranking-board-title">${escapeHtml(selectedCharacter)}</h1>${preview ? '' : `<span data-board-like-slot="${escapeHtml(selected)}"></span>`}</div>
      <ul class="ranking-board-chips" role="list">
        ${selectedElement ? `<li><img src="${escapeHtml(gameImage(elementIcon(selectedElement)))}" alt="" width="16" height="16" referrerpolicy="no-referrer">${escapeHtml(selectedElement)}</li>` : ''}
        ${board?.mode && !modes ? `<li>${escapeHtml(board.mode)}</li>` : ''}
      </ul></div></div>`;
  const boardBar = `<div class="ranking-board-bar">${total > 0 ? rankingFindForm(board?.slug ?? selected) : ''}<div class="ranking-filter-actions"><button type="button" class="button character-filter-trigger" aria-haspopup="dialog" aria-controls="character-filter-dialog" aria-label="Change character, currently ${escapeHtml(selectedCharacter)}">${portraitMarkup(selectedCharacter, selectedAsset, 22, 'ranking-switch-portrait', false, false)}<span class="ranking-switch-label">Change character</span></button>${board?.profile ? `<button type="button" class="button ranking-notes-trigger" data-open-scoring-notes aria-haspopup="dialog" aria-controls="ranking-scoring-dialog"><span class="ranking-notes-icon" aria-hidden="true">i</span><span class="ranking-notes-label">How scoring works</span></button>` : ''}</div></div>`;
  return `${selected ? '' : '<h1 class="sr-only">Character Leaderboards</h1>'}${preview ? '<p class="eyebrow"><strong>Preview only · 50 fictional players</strong> · Not a real leaderboard</p>' : ''}${selected || !newest.length ? '' : newestRow}
  <div class="build-ranking-layout${selected ? ' character-rankings-selected' : ''}">
  ${selected ? renderPicker('aside') + renderPicker('dialog') : renderPicker('section')}
  ${selected ? `<section class="panel details build-ranking-results ranking-board ranking-element--${escapeHtml((selectedElement ?? '').toLowerCase())}" data-element="${escapeHtml(selectedElement ?? '')}"><div class="ranking-toolbar ranking-character-header"${selectedSplash ? ` style="--ranking-artwork:url('${escapeHtml(selectedSplash)}')"` : ''}><div><div class="ranking-character-meta">${boardIdentity}${modeTabs}${selected === ventiSupport ? '<p>Requires 4-piece Viridescent Venerer.</p>' : ''}</div>${scoringFocus(board)}</div></div>${boardBar}<div class="table-wrap"><table class="ranking-table${statColumns.length ? ' ranking-table--stats' : ''}"><colgroup><col class="ranking-col-rank"><col class="ranking-col-player"><col class="ranking-col-character ranking-col-weapon"><col class="ranking-col-cons"><col class="ranking-col-artifact"><col class="ranking-col-value ranking-col-rv"><col class="ranking-col-value ranking-col-cv">${statColumns.map(() => '<col class="ranking-col-stat">').join('')}</colgroup><thead><tr><th scope="col" class="ranking-rank-cell">Rank</th><th scope="col" class="ranking-player-cell">Player</th><th scope="col" class="ranking-weapon-cell">Weapon</th><th scope="col" class="ranking-constellation-cell" title="Constellation">Cons.</th><th scope="col" class="ranking-artifact-cell" title="Active 2-piece or 4-piece artifact sets"><span class="ranking-set-heading-full">Artifact Set</span><span class="ranking-set-heading-short">Sets</span></th><th scope="col" class="ranking-score-cell ranking-rv-cell" title="Placement percentile on this leaderboard">Top %</th><th scope="col" class="ranking-score-cell ranking-cv-cell" title="CRIT Rate : CRIT DMG of the character, and artifact Crit Value">${statColumns.length ? 'Crit · CV' : 'Crit Value'}</th>${statColumns.map(stat => `<th scope="col" class="ranking-stat-cell" title="${escapeHtml(stat)} (character total)">${escapeHtml(Object.hasOwn(statLabels, stat) ? statLabels[stat] : stat.replace(' DMG Bonus', ' DMG'))}</th>`).join('')}</tr></thead><tbody>${buildScoreRows(rows, statColumns)}${rankingEmptySlots(rows.length, offset, statColumns)}</tbody></table></div>${rankingPager(start => url(selected, start, true), total, offset)}</section>` : ''}</div>${selected ? '' : rankingGuide}`;
}

const connectedCharacterPickers = new WeakSet();

export function replaceRankingResults(root, markup) {
  const panel = root.querySelector('.build-ranking-results');
  const picker = root.querySelector('.ranking-desktop-picker');
  const mobile = root.querySelector('#character-filter-dialog');
  if (!panel || !picker || !mobile) return false;
  const draft = document.createElement('template');
  draft.innerHTML = markup;
  const nextPanel = draft.content.querySelector('.build-ranking-results');
  const nextMobile = draft.content.querySelector('#character-filter-dialog');
  const nextPicker = draft.content.querySelector('.ranking-desktop-picker');
  if (!nextPanel || !nextMobile || !nextPicker) return false;
  const key = link => link.closest('[data-character-option]').dataset.characterOption;
  const previousLinks = [...picker.querySelectorAll('a.build-ranking-filter')];
  const nextLinks = [...nextPicker.querySelectorAll('a.build-ranking-filter')];
  if (previousLinks.length !== nextLinks.length || previousLinks.some((link,i) => key(link) !== key(nextLinks[i]))) return false;
  const focused = document.activeElement;
  const restoreChangeButton = panel.contains(focused) && focused.matches('.character-filter-trigger');
  const scrollY = window.scrollY;
  for (const [i,link] of previousLinks.entries()) {
    if (nextLinks[i].hasAttribute('aria-current')) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  root.querySelector('#ranking-card-dialog')?.remove();
  nextPanel.classList.add('ranking-swap-in');
  panel.replaceWith(nextPanel);
  mobile.replaceWith(nextMobile);
  if (restoreChangeButton) nextPanel.querySelector('.character-filter-trigger')?.focus({preventScroll:true});
  if (window.scrollY !== scrollY) window.scrollTo({top:scrollY, behavior:'instant'});
  return true;
}

export function connectCharacterFilter(root) {
  connectRankingStatTips(root);
  const scoringDialog = root.querySelector('#ranking-scoring-dialog');
  const scoringTrigger = root.querySelector('[data-open-scoring-notes]');
  if (scoringDialog && scoringTrigger) {
    scoringTrigger.addEventListener('click', () => {
      if (!scoringDialog.open) {
        scoringDialog.showModal();
        scoringDialog.querySelector('.ranking-notes-body').scrollTop = 0;
      }
    });
    let pressedOutside = false;
    const outsideDialog = event => {
      const { left, right, top, bottom } = scoringDialog.getBoundingClientRect();
      return event.target === scoringDialog &&
        (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom);
    };
    scoringDialog.addEventListener('pointerdown', event => { pressedOutside = outsideDialog(event); });
    scoringDialog.addEventListener('click', event => {
      if (pressedOutside && outsideDialog(event)) scoringDialog.close();
      pressedOutside = false;
    });
  }
  for (const picker of root.querySelectorAll('[data-leaderboard-picker]')) {
    if (connectedCharacterPickers.has(picker)) continue;
    connectedCharacterPickers.add(picker);
    connectPicker(picker, picker.matches('dialog') ? root.querySelector('.character-filter-trigger') : null);
  }
}

function connectRankingStatTips(root) {
  for (const row of root.querySelectorAll('[data-ranking-stat-row]')) {
    const tip = row.querySelector('[data-ranking-stat-tooltip]');
    let active = null, pinned = null;
    const show = button => {
      active?.setAttribute('aria-expanded', 'false');
      active = button;
      tip.hidden = !button;
      if (!button) return;
      button.setAttribute('aria-expanded', 'true');
      tip.textContent = button.dataset.rankingStat;
      const group = tip.parentElement.getBoundingClientRect();
      const bounds = button.getBoundingClientRect();
      const right = Math.max(0, Math.min(group.width, document.documentElement.clientWidth - group.left - 8) - tip.offsetWidth);
      const left = Math.max(0, Math.min(right, bounds.left - group.left + (bounds.width - tip.offsetWidth) / 2));
      tip.style.left = left + 'px';
    };
    if (row.classList.contains('ranking-compact-stats')) {
      row.querySelector('ul').addEventListener('scroll', () => { pinned = null; show(null); }, { passive: true });
    }
    for (const button of row.querySelectorAll('[data-ranking-stat]')) {
      button.addEventListener('pointerenter', event => { if (!pinned && event.pointerType === 'mouse') show(button); });
      button.addEventListener('pointerleave', event => { if (!pinned && event.pointerType === 'mouse' && active === button) show(null); });
      button.addEventListener('focus', () => { if (!pinned && button.matches(':focus-visible')) show(button); });
      button.addEventListener('blur', () => { if (pinned === button) pinned = null; if (active === button) show(null); });
      button.addEventListener('click', () => { pinned = pinned === button ? null : button; show(pinned); });
      button.addEventListener('keydown', event => { if (event.key === 'Escape') { pinned = null; show(null); } });
    }
  }
}

function connectPicker(dialog, trigger) {
  const search = dialog.querySelector('input[type="search"]');
  const options = [...dialog.querySelectorAll('[data-character-option]')];
  const empty = dialog.querySelector('.character-filter-empty');
  const elements = [...dialog.querySelectorAll('[data-picker-element]')];
  const count = dialog.querySelector('.picker-count');
  const scroller = dialog.querySelector('.picker-scroll');
  let selectedElement = '';
  const filter = () => {
    let matches = 0;
    for (const option of options) {
      const names = [option.dataset.characterOption, ...(option.dataset.characterAliases?.split(' ') ?? [])];
      option.hidden = !names.some(name => matchesPickerCharacter(name, option.dataset.element, search.value, selectedElement));
      if (!option.hidden) matches++;
    }
    for (const button of elements) button.setAttribute('aria-pressed', String(button.dataset.pickerElement === selectedElement));
    count.textContent = matches + (matches === 1 ? ' character' : ' characters');
    empty.hidden = matches > 0;
    dialog.toggleAttribute('data-picker-filtered', Boolean(selectedElement || search.value.trim()));
    scroller.scrollTop = 0;
  };
  const reset = () => { search.value = ''; selectedElement = ''; filter(); };
  trigger?.addEventListener('click', () => {
    reset();
    dialog.showModal();
    dialog.querySelector("h2").focus({preventScroll:true});
    const current = dialog.querySelector('[aria-current="true"]');
    current?.scrollIntoView({block:"nearest", inline:"nearest"});
  });
  for (const button of elements) button.addEventListener('click', () => {
    selectedElement = selectedElement === button.dataset.pickerElement ? "" : button.dataset.pickerElement;
    filter();
  });
  dialog.querySelector('[data-picker-reset]').addEventListener('click', () => { reset(); search.focus(); });
  search.addEventListener('input', filter);
  if (!trigger) return; // The landing picker stays inline and needs no dialog behavior.
  dialog.addEventListener('close', () => { if (trigger.isConnected) trigger.focus({preventScroll:true}); });
  dialog.addEventListener('click', event => {
    if (event.target.closest('a.build-ranking-filter')) dialog.close();
    else if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    }
  });
}

// Fills the "Newest leaderboards" cards with each board's current #1 build.
export async function connectRankingLeaders(root, readBoard, isCurrent = () => true) {
  const slots = [...root.querySelectorAll('[data-ranking-leader]')];
  await Promise.all(slots.map(async slot => {
    const name = slot.dataset.rankingLeader;
    const board = boardForKey(name) ?? boardForKey(firstModeKey(name));
    const text = slot.querySelector('.ranking-leader-text');
    let row = null;
    try { row = board ? (await readBoard(board.slug))?.rows?.[0] ?? null : null; } catch {}
    if (!isCurrent() || !slot.isConnected) return;
    if (!row) { text.textContent = 'No ranked builds yet'; slot.classList.add('is-empty'); return; }
    const cv = Number.isFinite(row.cv) ? `<span class="ranking-leader-cv" title="Crit Value">${row.cv.toFixed(1)}</span>` : '';
    text.innerHTML = `<span class="ranking-leader-name">${escapeHtml(row.playerName ?? 'Unknown player')}</span>${cv}`;
  }));
}
