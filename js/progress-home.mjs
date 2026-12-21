import { collectionCharacterProgress, collectionRosterIds } from './collection-roster.mjs?v=20261220.collection-roster';
import { loadAchievementCatalogue } from './achievement-data.mjs?v=20261219.leyra-dev';
import { achievementStorageKey, initializeLinkedAchievements, readAchievementProgress } from './achievement-storage.mjs';
import { sectionSwitch } from './section-switch.mjs?v=20261205.settings-switch';

const cards = {
  wish: { key:'wish', title:'Wish Tracker', to:'#tools/wish',
    text:'Track your wishes and pity.', art:'assets/event-art/hero-fate.webp' },
  collection: { key:'collection', title:'My Collection', to:'#my-collection',
    text:'Track the characters and weapons you own.', art:'assets/database-rotation/furina-icon.webp' },
  calculator: { key:'calculator', title:'Upgrade Calculator', to:'#tools/calculator',
    text:'Plan materials and Mora for your next upgrade.', art:'assets/home/progress/heros-wit.webp' },
  achievements: { key:'achievements', title:'Achievement Tracker', to:'#achievements',
    text:'Check off achievements as you complete them.', art:'assets/achievement-icons/UI_AchievementIcon_O001.webp' },
};
const overviewCards = [cards.wish, cards.collection, cards.achievements, cards.calculator];
const arrow='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>';
const number = new Intl.NumberFormat('en-GB');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);

export function progressSwitch(current, detail = false, loading = false) {
  const titles = { collection:'Collection', calculator:'Calculator', wish:'Wish Tracker', achievements:'Achievements' };
  const tabs = [{key:'progress',title:'Overview',to:'#tools'}, ...[cards.achievements, cards.wish, cards.calculator, cards.collection].map(({key,to}) => ({key,title:titles[key],to}))];
  return sectionSwitch('Tools',tabs,current,detail,loading);
}

const liveSkeleton = '<span class="progress-live-skeleton"><span class="skeleton-shape"></span><span class="skeleton-shape"></span></span>';

// The Wish Tracker leads the page: game pity rules and the three import steps sit beside its live summary.
const wishSteps = ['Open the Wish History in Genshin', 'Run the export command in PowerShell', 'Import the file from Downloads into Leyra'];
const wishRules = ['★★★★★ pity at 90', '★★★★ every 10', 'Weapon banner at 80'];
function wishFeature() {
  return `<div class="progress-hub-feature-extra">
    <ul class="progress-hub-rules" aria-label="Pity rules">${wishRules.map(rule => `<li>${rule}</li>`).join('')}</ul>
    <ol class="progress-hub-steps">${wishSteps.map(step => `<li>${step}</li>`).join('')}</ol>
  </div>`;
}

function overviewCard({key,title,to,art}, loading) {
  const tag = loading ? 'div' : 'a';
  const feature = key === 'wish';
  return `<${tag} class="progress-hub-card progress-hub-${key} progress-hub-summary${feature ? ' progress-hub-feature' : ''}"${loading ? '' : ` href="${to}"`}>
    <img class="progress-hub-game-icon" src="${art}" alt="" width="120" height="120" decoding="async" draggable="false">
    <div class="progress-live-head"><h2>${title}</h2><span class="progress-live-badge" data-live-badge="${key}" hidden></span></div>
    <div class="progress-live" data-live="${key}" aria-live="polite">${liveSkeleton}</div>
    ${feature ? wishFeature() : ''}
    <span class="progress-hub-foot" aria-hidden="true">${arrow}</span>
  </${tag}>`;
}

export function progressHome(loading = false) {
  return `<div class="progress-hub progress-hub-v3${loading ? ' progress-hub-loading skeleton-shell' : ''}"${loading ? ' aria-hidden="true" inert' : ''}>
    <header class="progress-hub-heading"><p class="progress-hub-kicker">Your progress</p><h1>Tools</h1>
      <p>Track wishes, check off achievements, manage your collection, and plan upgrades.</p></header>
    <div class="progress-hub-grid">${overviewCards.map(card=>overviewCard(card, loading)).join('')}</div>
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

export async function wishLive({ loadHistory, summarizeBanner } = {}) {
  const [{ loadWishes }, { bannerSummary }] = await Promise.all([
    import('./wish-storage.mjs?v=20261208.wish-names'), import('./wish-data.mjs?v=20261208.wish-names')]);
  const { document } = await (loadHistory ?? loadWishes)();
  const account = document?.accounts?.find(entry => entry.pulls?.length);
  if (!account) return { html: empty('No wish history yet.', 'Import wishes') };
  const row = (banner, label, hard) => {
    const summary = (summarizeBanner ?? bannerSummary)(account, banner);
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
  return {
    html: `${big(plans.length, plans.length === 1 ? ' character planned' : ' characters planned')}
      <span class="progress-live-row"><b>${stock}</b> ${stock === 1 ? 'material' : 'materials'} in your inventory list</span>
`,
  };
}

export async function collectionLive({ userId, loadLinked, active = () => true,
  storage = globalThis.localStorage, loadCatalogue } = {}) {
  const [{ loadScopedCollection, collectionScope, getSelectedCollectionProfile, readCollectionAccounts }, { publishedCatalogue }] = await Promise.all([
    import('./collection-accounts.mjs?v=20261205.uid-collections'), import('./collection-catalogue.mjs?v=20261219.leyra-dev')]);
  const [accounts, roster] = await Promise.all([
    userId ? Promise.resolve().then(() => loadLinked?.(readCollectionAccounts)).catch(() => null) : null,
    Promise.resolve().then(() => (loadCatalogue ?? publishedCatalogue)('characters')).then(collectionRosterIds).catch(() => null),
  ]);
  if (!active()) return {html:''};
  const links = Array.isArray(accounts) ? accounts : [];
  const selected = getSelectedCollectionProfile(userId, links, storage);
  const account = links.find(entry => entry.id === selected);
  const data = loadScopedCollection(collectionScope(userId, selected), storage);
  const progress = collectionCharacterProgress(data.collection.characters, data.showcase);
  const weapons = Object.keys(data.collection.weapons ?? {}).length;
  const owned = [...(roster ?? progress.knownIds)].filter(progress.owned);
  const total = roster?.size ?? 0;
  const badge = account ? (account.uid ? 'UID ' + account.uid :
    (account.lastFour ? 'UID ••••' + account.lastFour : account.name || 'Linked collection')) : 'Browser collection';
  if (!owned.length && !weapons) return { badge, html: empty('Nothing marked yet.', 'Start your collection') };
  const levelled = owned.filter(id => progress.level(id) >= 90).length;
  return {
    badge,
    html: `${big(owned.length, total ? ` / ${total} characters` : ' characters')}
      ${total ? bar(owned.length, total, 'mint') : ''}
      <span class="progress-live-row"><b>${levelled}</b> at level 90 · <b>${weapons}</b> ${weapons === 1 ? 'weapon' : 'weapons'} tracked</span>`,
  };
}

export function connectProgressHub(root, { api, userId, active, loadLinked }) {
  const loaders = { achievements:achievementsLive, wish:wishLive, calculator:calculatorLive, collection:collectionLive };
  const fallback = Object.fromEntries(Object.values(cards).map(card => [card.key, card.text]));
  for (const [key, load] of Object.entries(loaders)) {
    const slot = root.querySelector(`[data-live="${key}"]`);
    const badge = root.querySelector(`[data-live-badge="${key}"]`);
    if (!slot) continue;
    Promise.resolve().then(() => load({ api, userId, active, loadLinked })).then(result => {
      if (!active() || !slot.isConnected) return;
      slot.innerHTML = result.html;
      if (badge && result.badge) { badge.textContent = result.badge; badge.hidden = false; }
    }, () => {
      if (!active() || !slot.isConnected) return;
      slot.innerHTML = `<p class="progress-live-empty">${esc(fallback[key])}</p>`;
    });
  }
}
