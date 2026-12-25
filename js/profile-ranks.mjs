import { publicDevShowcaseEndpoint } from './dev-public-showcase.mjs?v=20261225.build-comparison';
import { gameAsset, gameImage, isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { showcasePortrait } from './personal-card.mjs?v=20261225.build-comparison';

const demoUid = '700000001';
// Example rows so the layout can be checked on the demo profile, which is on no real leaderboard.
const demoRanks = [
  ['Furina', 'Hydro DPS', 'Hydro', 'Furina', 3, 1284, 2, 'Splendor of Tranquil Waters', 'Sword_Regalis', 15032, 'Golden Troupe'],
  ['Raiden Shogun', 'Hypercarry', 'Electro', 'Shougun', 31, 1902, 0, 'Engulfing Lightning', 'Pole_Narukami', 15020, 'Emblem of Severed Fate'],
  ['Nahida', 'On-field', 'Dendro', 'Nahida', 164, 1410, 2, 'A Thousand Floating Dreams', 'Catalyst_Ayus', 15025, 'Deepwood Memories'],
  ['Mavuika', 'Melt', 'Pyro', 'Mavuika', 402, 1655, 0, 'Serpent Spine', 'Claymore_Kione', 15038, 'Obsidian Codex'],
  ['Kaedehara Kazuha', 'EM Support', 'Anemo', 'Kazuha', 873, 1590, 0, 'Freedom-Sworn', 'Sword_Widsith', 15002, 'Viridescent Venerer'],
].map(([character, mode, element, art, rank, total, constellations, weapon, weaponArt, set, setName]) => ({
  character, mode, element, rank, total, slug:'demo-' + art, portrait:gameAsset('UI_AvatarIcon_' + art),
  build:{ constellations, weapon:{ name:weapon, icon:gameAsset('UI_EquipIcon_' + weaponArt) }, artifacts:{}, sets:[{ id:set, name:setName, pieces:4 }] },
}));

async function read(options) {
  const response = await fetch(publicDevShowcaseEndpoint, {
    method:'POST', credentials:'omit', redirect:'error', signal:AbortSignal.timeout(6000),
    headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:'rankings', ...options})
  });
  if (!response.ok) throw new Error('Rankings unavailable');
  return response.json();
}

const cache = new Map();
async function cached(key, options) {
  const entry = cache.get(key);
  if (entry?.expires > Date.now()) return entry.value;
  const value = await read(options);
  if (cache.size >= 300) cache.delete(cache.keys().next().value);
  cache.set(key, {value, expires:Date.now()+60000});
  return value;
}

// Every showcased character with a placement, best percentage first. A character with several boards keeps the best one.
export async function playerRanks(player, boards, find, current) {
  const builds = new Map();
  for (const row of player.showcase ?? []) {
    const name = row.name === 'Kazuha' ? 'Kaedehara Kazuha' :
      row.element === 'Cryo' && ['c-10000005-505','c-10000007-705'].includes(row.characterId) ? 'Cryo Traveler' : row.name;
    if (name && !builds.has(name)) builds.set(name, row);
  }
  const queue = boards.filter(b => b?.slug && builds.has(b.character));
  const asked = queue.length;
  const results = [];
  let failed = 0;
  async function worker() {
    while (current() && queue.length) {
      const board = queue.shift();
      try {
        const {rank,total} = await find(board.slug, player.uid);
        const build = builds.get(board.character);
        if (Number.isSafeInteger(rank) && Number.isSafeInteger(total) && rank > 0 && rank <= total)
          results.push({...board,rank,total,portrait:build.portrait,element:build.element,constellations:build.constellations,buildId:build.id});
      } catch { failed++; /* One unavailable board should not hide the others. */ }
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  if (asked && failed === asked) throw new Error('Rankings unavailable');
  results.sort((a,b) => a.rank/a.total - b.rank/b.total || a.rank-b.rank || a.slug.localeCompare(b.slug));
  return results.filter((r,i) => results.findIndex(x => x.character === r.character) === i);
}

export async function loadPlayerRanks(player, current) {
  if (player.uid === demoUid) return demoRanks;
  const {rows} = await cached('boards',{operation:'boards'});
  if (!Array.isArray(rows)) throw new Error('Rankings unavailable');
  return playerRanks(player, rows, (slug,uid) => cached(uid + ':' + slug,{operation:'find',slug,uid}), current);
}

const symbol = path => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
export function profileViewSwitch() {
  const tab = (view, label, path, selected) => `<button type="button" role="tab" id="profile-view-${view}" data-profile-view="${view}" aria-controls="${view === 'showcase' ? 'profile-builds' : 'profile-leaderboard'}" aria-selected="${selected}"${selected ? '' : ' tabindex="-1"'}>${symbol(path)}<span>${label}</span></button>`;
  return `<div class="profile-view-switch" role="tablist" aria-label="Builds of this player">${
    tab('showcase', 'Showcase', '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="10" r="2.500"/><path d="M7.500 17a4.500 4.500 0 0 1 9 0"/>', true)}${
    tab('leaderboard', 'Leaderboard', '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v7M8.500 20h7"/>', false)}</div>`;
}

// Same tiers as the leaderboards: Top 1 % Mythic, 5 % Legendary, 20 % Epic.
export const rankTier = top => top <= 1 ? 'mythic' : top <= 5 ? 'legendary' : top <= 20 ? 'epic' : 'rare';
// Weapon, constellation and set icons as in the leaderboard table. The row itself is the button, so these only have tooltips.
function activeSets(build) {
  if (build.sets) return build.sets;
  const names = (build.setBonuses ?? []).map(bonus => String(bonus).split(' · ')[1]);
  const counts = new Map();
  for (const piece of Object.values(build.artifacts ?? {})) if (/^[1-9]\d{4}$/.test(String(piece?.setId ?? ''))) counts.set(piece.setId, (counts.get(piece.setId) ?? 0) + 1);
  const sets = [...counts].filter(([, count]) => count >= 2).slice(0, 2).map(([id, count]) => ({ id, pieces:count >= 4 ? 4 : 2 }));
  return sets.length === 1 && names.length === 1 ? [{ ...sets[0], name:names[0] }] : sets;
}
export function rankBuildIcons(build, escape) {
  const picture = source => `src="${escape(gameImage(source))}" data-fallback referrerpolicy="no-referrer"`;
  const weapon = isGameAsset(build?.weapon?.icon) ? `<img class="ranking-weapon" ${picture(build.weapon.icon)} alt="${escape(build.weapon.name ?? 'Weapon')}" title="${escape(build.weapon.name ?? 'Weapon')}">` : '';
  const cons = Number.isInteger(build?.constellations) ? `<span class="ranking-constellation">C${build.constellations}</span>` : '';
  const sets = build ? activeSets(build).map(set => {
    const label = escape(`${set.name ?? 'Artifact set'} · ${set.pieces}-piece set`);
    return `<span class="ranking-artifact-set" title="${label}"><img ${picture(gameAsset(`UI_RelicIcon_${set.id}_4`))} alt="${label}"><small aria-hidden="true">${set.pieces}</small></span>`;
  }).join('') : '';
  return weapon + cons + sets;
}
export function rankList(ranks, escape) {
  return `<ol class="profile-rank-list">${ranks.map((r, i) => {
    const top = Math.max(1, Math.ceil(100 * r.rank / r.total));
    const element = escape(String(r.element ?? '').toLowerCase());
    const inner = `<span class="profile-rank-place" aria-hidden="true">${i + 1}</span>${showcasePortrait(r.portrait, 'profile-rank-icon')}
      <span class="profile-rank-name"><strong>${escape(r.character)}</strong><small>${escape(r.mode || 'Leaderboard')}</small></span>
      <span class="profile-rank-build" data-rank-build>${rankBuildIcons(r.build ?? { constellations:r.constellations }, escape)}</span>
      <span class="profile-rank-value"><b class="profile-rank--${rankTier(top)}">Top ${top}%</b><small>#${r.rank.toLocaleString('en-US')}</small></span>`;
    return `<li data-element="${element}">${r.buildId ? `<button type="button" data-rank-open="${escape(r.buildId)}" title="Show build">${inner}</button>` : `<div>${inner}</div>`}</li>`;
  }).join('')}</ol>`;
}
const loading = '<div class="profile-rank-list" aria-hidden="true">' + '<span class="profile-rank-loading skeleton-shape"></span>'.repeat(4) + '</div>';
const message = (title, text, retry = false) => `<div class="empty-state profile-rank-message"><h3>${title}</h3><p>${text}</p>${retry ? '<button type="button" class="button" data-rank-retry>Try again</button>' : ''}</div>`;

export function connectProfileViews(root, player, { isCurrent, escape, loadBuild, initial }) {
  const tabs = [...root.querySelectorAll('[data-profile-view]')];
  const showcase = root.querySelector('#profile-builds'), panel = root.querySelector('#profile-leaderboard');
  if (tabs.length !== 2 || !showcase || !panel) return;
  const info = root.querySelector('[data-showcase-builds-info]');
  const current = () => isCurrent() && panel.isConnected;
  let state = '';
  async function load() {
    if (state) return;
    state = 'loading';
    panel.setAttribute('aria-busy', 'true');
    panel.innerHTML = loading;
    try {
      const ranks = await loadPlayerRanks(player, current);
      if (!current()) return;
      state = 'done';
      panel.innerHTML = ranks.length ? rankList(ranks, escape) + (player.uid === demoUid ? '<p class="profile-rank-note">Example data for the demo profile.</p>' : '') :
        message('Not on a leaderboard yet', 'None of the characters in this Showcase has a leaderboard placement.');
      for (const row of panel.querySelectorAll('[data-rank-open]')) {
        void loadBuild(row.dataset.rankOpen, player.id).then(build => {
          const place = row.querySelector('[data-rank-build]');
          if (build && current()) place.innerHTML = rankBuildIcons(build, escape);
        }).catch(() => {});
      }
    } catch {
      if (!current()) return;
      state = '';
      panel.innerHTML = message('Leaderboards can’t be reached', 'Please try again in a moment.', true);
    } finally { panel.removeAttribute('aria-busy'); }
  }
  function show(view, focus = false) {
    for (const tab of tabs) {
      const on = tab.dataset.profileView === view;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    }
    showcase.hidden = view !== 'showcase';
    panel.hidden = view === 'showcase';
    if (info) info.hidden = view !== 'showcase';
    if (view !== 'showcase') void load();
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => show(tab.dataset.profileView));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      show(tab.dataset.profileView === 'showcase' ? 'leaderboard' : 'showcase', true);
    });
  }
  panel.addEventListener('click', event => {
    if (event.target.closest('[data-rank-retry]')) return void load();
    const id = event.target.closest('[data-rank-open]')?.dataset.rankOpen;
    if (!id) return;
    show('showcase', true);
    showcase.querySelector(`[data-portrait-build="${CSS.escape(id)}"]`)?.click();
  });
  if (initial === 'ranking') show('leaderboard');
}
