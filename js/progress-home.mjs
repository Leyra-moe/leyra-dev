import { collectionCharacterProgress, collectionRosterIds } from './collection-roster.mjs?v=20261220.collection-roster';
import { loadAchievementCatalogue } from './achievement-data.mjs?v=20261219.leyra-dev';
import { achievementStorageKey, initializeLinkedAchievements, readAchievementProgress } from './achievement-storage.mjs';
import { databaseCategoryHero } from './database-category-hero.mjs?v=20261215.one-version';
import { sectionSwitch } from './section-switch.mjs?v=20261205.settings-switch';

const cards = [
  { key:'achievements', title:'Achievement Tracker', to:'#achievements',
    text:'Mark achievements as completed and see what’s left by category.',
    art:'assets/achievement-icons/UI_AchievementIcon_O001.webp' },
  { key:'wish', title:'Wish Counter', to:'#tools/wish',
    text:'Import your wish history, check pity and back up your pulls as JSON.',
    art:'assets/event-art/hero-fate.webp' },
  { key:'calculator', title:'Upgrade Calculator', to:'#tools/calculator',
    text:'Work out the XP books, Mora and materials needed for ascensions and talents.',
    art:'assets/home/progress/heros-wit.webp' },
  { key:'collection', title:'My Collection', to:'#my-collection',
    text:'Keep track of the characters and weapons you own.',
    art:'assets/home/progress/collection-chest.webp' },
];
const arrow='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>';
const number = new Intl.NumberFormat('en-GB');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);

export function progressSwitch(current, detail = false, loading = false) {
  const titles = { collection:'Collection', calculator:'Calculator', wish:'Wish Counter', achievements:'Achievements' };
  const tabs = [{key:'progress',title:'Overview',to:'#tools'}, ...cards.map(({key,to}) => ({key,title:titles[key],to}))];
  return sectionSwitch('Tools',tabs,current,detail,loading);
}

const liveSkeleton = '<span class="progress-live-skeleton"><span class="skeleton-shape"></span><span class="skeleton-shape"></span></span>';

export function progressHome(loading = false) {
  return `<div class="progress-hub progress-hub-v2${loading ? ' progress-hub-loading skeleton-shell' : ''}"${loading ? ' aria-hidden="true" inert' : ''}>
    ${databaseCategoryHero('progress')}
    <div class="progress-hub-grid">${cards.map(({key,title,to,art})=>`
      <${loading ? 'div' : 'a'} class="progress-hub-card progress-hub-${key}"${loading ? '' : ` href="${to}"`}>
        ${key === 'collection' ? `<span class="progress-hub-roster" aria-hidden="true">${['furina-icon','raiden-icon','nahida-icon'].map(name => `<img src="assets/database-rotation/${name}.webp" alt="" width="120" height="120" decoding="async" draggable="false">`).join('')}</span>`
          : `<img class="progress-hub-game-icon" src="${art}" alt="" width="365" height="365" decoding="async" draggable="false" aria-hidden="true">`}
        <div class="progress-live-head"><h2>${title}</h2><span class="progress-live-badge" data-live-badge="${key}" hidden></span></div>
        <div class="progress-live" data-live="${key}" aria-live="polite">${liveSkeleton}</div>
        <div class="progress-hub-foot">${loading ? '<span class="skeleton-shape" style="width:7rem;height:1em"></span><span class="skeleton-shape" style="width:20px;height:20px"></span>' : `Open ${title} ${arrow}`}</div>
      </${loading ? 'div' : 'a'}>`).join('')}</div>
  </div>`;
}

// ---- Live summaries: each one reads only data the tool already keeps, and fails quietly. ----
const big = (value, unit = '') => `<span class="progress-live-big">${value}${unit ? `<small>${unit}</small>` : ''}</span>`;
const bar = (value, max, tone = '') => {
  const pct = max ? Math.max(0, Math.min(100, value / max * 100)) : 0;
  return `<span class="progress-live-bar${tone ? ' is-' + tone : ''}"><i style="width:${pct.toFixed(1)}%"></i></span>`;
};
const empty = (text, cta) => `<p class="progress-live-empty">${esc(text)}</p><span class="progress-live-cta">${esc(cta)}</span>`;

export async function achievementsLive({ api, userId, active = () => true,
  storage = globalThis.localStorage, selectionStorage = globalThis.sessionStorage }) {
  const [catalogue, state] = await Promise.all([
    loadAchievementCatalogue(),
    userId ? api('account', { operation:'state' }).catch(() => null) : null,
  ]);
  const rows = Array.isArray(catalogue?.achievements) ? catalogue.achievements : [];
  if (!rows.length) throw new Error('No achievements');
  const owned = (Array.isArray(state?.owned) ? state.owned : [])
    .filter(entry => !entry.banned && !entry.removed);
  let remembered = null;
  try { remembered = selectionStorage?.getItem('leyra-achievement-account'); } catch {}
  const account = remembered === 'local' ? null :
    (owned.find(entry => entry.id === remembered) ?? owned.find(entry => entry.primary) ?? owned[0]);
  const profile = account?.id ?? 'local';
  // Same browser-scoped progress and one-time legacy migration as the tracker.
  // Never fall back to stale server progress after a local save (even an empty one).
  if (account) {
    await initializeLinkedAchievements(storage, userId, profile,
      id => api('achievements', { operation:'read', profile:id }), active);
  }
  const { completed } = readAchievementProgress(storage, achievementStorageKey(userId, profile));
  const source = account ? (account.name || 'Linked account') : 'This browser';
  const done = new Set(completed);
  const total = rows.length;
  const count = rows.filter(item => done.has(item.id)).length;
  const groups = new Map((catalogue.groups ?? []).map(group => [group.id, { name:group.name, total:0, done:0 }]));
  for (const item of rows) {
    const group = groups.get(item.group);
    if (!group) continue;
    group.total++;
    if (done.has(item.id)) group.done++;
  }
  const close = [...groups.values()].filter(group => group.total && group.done < group.total)
    .sort((a, b) => (b.done / b.total) - (a.done / a.total))[0];
  if (!count) return { badge: source, html: `${big('0', ` / ${number.format(total)}`)}${empty('No achievements marked yet.', 'Start tracking')}` };
  const pct = Math.round(count / total * 1000) / 10;
  return {
    badge: source,
    html: `${big(number.format(count), ` / ${number.format(total)}`)}
      ${bar(count, total, 'pink')}
      <span class="progress-live-row"><b>${pct}%</b> complete${close && count ? ` · Closest: <b>${esc(close.name)}</b> ${close.done}/${close.total}` : ''}</span>`,
  };
}

async function wishLive() {
  const [{ loadWishes }, { bannerSummary }] = await Promise.all([
    import('./wish-storage.mjs?v=20261208.wish-names'), import('./wish-data.mjs?v=20261208.wish-names')]);
  const { document } = await loadWishes();
  const account = document?.accounts?.find(entry => entry.pulls?.length);
  if (!account) return { html: empty('No wish history yet.', 'Import your wishes') };
  const row = (banner, label, hard) => {
    const summary = bannerSummary(account, banner);
    const status = summary.fiveStatus;
    const pity = Number.isFinite(status?.count) ? status.count : null;
    const prefix = ['estimate','partial'].includes(status?.kind) ? '~' : '';
    return `<span class="progress-live-pity"><span>${label}</span>
      ${bar(pity ?? 0, hard, pity != null && pity >= hard * .8 ? 'hot' : 'gold')}
      <b>${pity == null ? '—' : prefix + pity}<small>/${hard}</small></b></span>`;
  };
  const fives = account.pulls.filter(pull => pull.rank === 5).length;
  return {
    badge: account.uid ? 'UID ' + account.uid : '',
    html: `${big(number.format(account.pulls.length), ' wishes')}
      ${row('301', 'Character', 90)}${row('302', 'Weapon', 80)}
      <span class="progress-live-row"><b>${fives}</b> five-star ${fives === 1 ? 'pull' : 'pulls'} recorded</span>`,
  };
}

async function calculatorLive() {
  const { restorePlanner } = await import('./material-plan.mjs?v=20261204.planner-merged-traveler');
  const state = restorePlanner();
  const plans = [...state.plans.values()];
  if (!plans.length) return { html: empty('No upgrade plans yet.', 'Plan a character') };
  const stock = [...state.stock.values()].filter(Boolean).length;
  let faces = '';
  try {
    const [{ publishedCatalogue }, { gameAsset }] = await Promise.all([
      import('./collection-catalogue.mjs?v=20261219.leyra-dev'), import('./game.mjs?v=20261207.build-card-release')]);
    const byId = new Map((await publishedCatalogue('characters')).map(item => ['c-' + item.id, item]));
    faces = [...state.plans.keys()].map(id => byId.get(id)).filter(Boolean).slice(0, 7)
      .map(item => `<img src="${esc(gameAsset(item.icon))}" alt="${esc(item.name)}" title="${esc(item.name)}" width="44" height="44" loading="lazy" referrerpolicy="no-referrer">`).join('');
  } catch {}
  return {
    html: `${big(plans.length, plans.length === 1 ? ' character planned' : ' characters planned')}
      ${faces ? `<span class="progress-live-faces">${faces}${plans.length > 7 ? `<span>+${plans.length - 7}</span>` : ''}</span>` : ''}
      <span class="progress-live-row"><b>${stock}</b> ${stock === 1 ? 'material' : 'materials'} in your inventory list</span>
`,
  };
}

async function collectionLive({ userId }) {
  const [{ loadScopedCollection, collectionScope }, { publishedCatalogue }] = await Promise.all([
    import('./collection-accounts.mjs?v=20261205.uid-collections'), import('./collection-catalogue.mjs?v=20261219.leyra-dev')]);
  let scope = '';
  if (userId) {
    try {
      let selected = localStorage.getItem('leyra.collection.active.v1:' + userId);
      if (selected == null) {
        const prefix = 'leyra.collection.v1:' + userId + '/';
        const key = Object.keys(localStorage).find(name => name.startsWith(prefix));
        selected = key ? key.slice(prefix.length) : '';
      }
      scope = selected ? collectionScope(userId, selected) : '';
    } catch { scope = ''; }
  }
  const data = loadScopedCollection(scope);
  const progress = collectionCharacterProgress(data.collection.characters, data.showcase);
  const weapons = Object.keys(data.collection.weapons ?? {}).length;
  let roster = null;
  try { roster = collectionRosterIds(await publishedCatalogue('characters')); } catch {}
  const owned = [...(roster ?? progress.knownIds)].filter(progress.owned);
  const total = roster?.size ?? 0;
  if (!owned.length && !weapons) return { html: empty('Nothing marked yet.', 'Start your collection') };
  const levelled = owned.filter(id => progress.level(id) >= 90).length;
  return {
    html: `${big(owned.length, total ? ` / ${total} characters` : ' characters')}
      ${total ? bar(owned.length, total, 'mint') : ''}
      <span class="progress-live-row"><b>${levelled}</b> at level 90 · <b>${weapons}</b> ${weapons === 1 ? 'weapon' : 'weapons'} tracked</span>`,
  };
}

export function connectProgressHub(root, { api, userId, active }) {
  const loaders = { achievements:achievementsLive, wish:wishLive, calculator:calculatorLive, collection:collectionLive };
  const fallback = Object.fromEntries(cards.map(card => [card.key, card.text]));
  for (const [key, load] of Object.entries(loaders)) {
    const slot = root.querySelector(`[data-live="${key}"]`);
    const badge = root.querySelector(`[data-live-badge="${key}"]`);
    if (!slot) continue;
    Promise.resolve().then(() => load({ api, userId, active })).then(result => {
      if (!active() || !slot.isConnected) return;
      slot.innerHTML = result.html;
      if (badge && result.badge) { badge.textContent = result.badge; badge.hidden = false; }
    }, () => {
      if (!active() || !slot.isConnected) return;
      slot.innerHTML = `<p class="progress-live-empty">${esc(fallback[key])}</p>`;
    });
  }
}
