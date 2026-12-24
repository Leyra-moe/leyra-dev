import { publicDevShowcaseEndpoint } from './dev-public-showcase.mjs?v=20261224.dev-enka';
import { showcasePortrait } from './personal-card.mjs?v=20261224.builds-labels';

const demoUid = '700000001';
// Example rows so the layout can be checked on the demo profile, which is on no real leaderboard.
const demoRanks = [
  ['Furina', 'Hydro DPS', 'Hydro', 'Furina', 3, 1284, 'C2 · Splendor of Tranquil Waters', '4-piece · Golden Troupe'],
  ['Raiden Shogun', 'Hypercarry', 'Electro', 'Shougun', 31, 1902, 'C0 · Engulfing Lightning', '4-piece · Emblem of Severed Fate'],
  ['Nahida', 'On-field', 'Dendro', 'Nahida', 164, 1410, 'C2 · A Thousand Floating Dreams', '4-piece · Deepwood Memories'],
  ['Mavuika', 'Melt', 'Pyro', 'Mavuika', 402, 1655, 'C0 · A Thousand Blazing Suns', '4-piece · Obsidian Codex'],
  ['Kaedehara Kazuha', 'EM Support', 'Anemo', 'Kazuha', 873, 1590, 'C0 · Freedom-Sworn', '4-piece · Viridescent Venerer'],
].map(([character, mode, element, art, rank, total, weapon, set]) => ({ character, mode, element, rank, total, weapon, set,
  slug:'demo-' + art, portrait:`https://enka.network/ui/UI_AvatarIcon_${art}.png` }));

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
    tab('leaderboard', 'Leaderboard', '<path d="M5 20v-7h4v7M10 20V5h4v15M15 20v-10h4v10"/>', false)}</div>`;
}

// Same tiers as the leaderboards: Top 1 % Mythic, 5 % Legendary, 20 % Epic.
export const rankTier = top => top <= 1 ? 'mythic' : top <= 5 ? 'legendary' : top <= 20 ? 'epic' : 'rare';
export function rankList(ranks, escape) {
  return `<ol class="profile-rank-list">${ranks.map((r, i) => {
    const top = Math.max(1, Math.ceil(100 * r.rank / r.total));
    const element = escape(String(r.element ?? '').toLowerCase());
    const inner = `<span class="profile-rank-place" aria-hidden="true">${i + 1}</span>${showcasePortrait(r.portrait, 'profile-rank-icon')}
      <span class="profile-rank-name"><strong>${escape(r.character)}</strong><small>${escape(r.mode || 'Leaderboard')}</small></span>
      <span class="profile-rank-build" data-rank-build><span>${escape(r.weapon ?? (Number.isInteger(r.constellations) ? 'C' + r.constellations : ''))}</span><small>${escape(r.set ?? '')}</small></span>
      <span class="profile-rank-value"><b class="profile-rank--${rankTier(top)}">Top ${top}%</b><small>#${r.rank.toLocaleString('en-US')} / ${r.total.toLocaleString('en-US')}</small></span>`;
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
          if (!build?.weapon?.name || !current()) return;
          place.innerHTML = `<span>C${Number(build.constellations) || 0} · ${escape(build.weapon.name)}</span><small>${escape(build.setBonuses?.[0] ?? '')}</small>`;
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
