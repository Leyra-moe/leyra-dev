import { wishItemDetails } from './wish-item-identity.mjs?v=20261208.wish-names';
import { databaseCategoryHero } from './database-category-hero.mjs?v=20261221.dev-wish-tracker';
import { wishBreakdown, wishGapTone } from './wish-breakdown.mjs?v=20261208.wish-names';
import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';
import { icon } from './icons.mjs?v=20261206.release-v2';
import { api } from './api.mjs?v=20261215.one-version';
import { isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { regionLabel, uidRegion } from './regions.mjs';
import { resolveIndexedUid } from './uid-profile-route.mjs?v=20261204.leyra-dev-showcase-path';
import { bannerOrder, banners, bannerSummary, fiveStarGuarantee, makeWishBackup, maxWishFileBytes, mergeWishFile, parseWishFile } from './wish-data.mjs?v=20261208.wish-names';
import { loadWishes, saveWishes } from './wish-storage.mjs?v=20261208.wish-names';
import { assignPaimonUids, readPaimonExport } from './wish-paimon.mjs?v=20261208.wish-names';
import { readLeyraWishSnapshot } from './wish-paimon-export.mjs?v=20261205.leyra-wish-export';
import { wishItems } from './wish-items.mjs?v=20261205.wish-item-ids';
import { collectWishActivity, emptyWishActivity, wishActivityPeriod } from './wish-activity.mjs?v=20261205.wish-four-weeks';
import { wishAccountSkeleton, wishDashboardSkeleton } from './wish-skeleton.mjs?v=20261221.dev-wish-tracker';
import { wishItemPortrait } from './wish-item-portraits.mjs?v=20261208.beta-main';
import { wishItemPosition, wishIconColumns, wishIconRows } from './wish-item-icons.mjs?v=20261205.wish-activity-ranges';
import { fiftyFiftyBanner, fiftyFiftyResults, fiftyFiftySummary } from './wish-fifty.mjs?v=20261221.wish-fifty';

function downloadWishJson(snapshot, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot)], { type:'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const identityKey = uid => 'leyra.wish-showcase.v1.' + uid;
const maxIdentityAge = 7 * 86400_000;
function publicIdentity(profile) {
  const avatar = isGameAsset(profile?.avatar) ? profile.avatar.replace(/UI_AvatarIcon_Side_Xiao\.png$/, 'UI_AvatarIcon_Xiao.png') : '';
  return { name: typeof profile?.name === 'string' ? profile.name.trim().slice(0, 80) : '',
    avatar, namecard: isGameAsset(profile?.namecard) ? profile.namecard : '' };
}
function cachedIdentity(uid) {
  try {
    const cached = JSON.parse(localStorage.getItem(identityKey(uid)));
    const age = Date.now() - cached?.at;
    if (Number.isFinite(age) && age >= 0 && age < maxIdentityAge && Object.hasOwn(cached, 'namecard')) {
      const identity = publicIdentity(cached);
      if (identity.name || identity.avatar || identity.namecard) return identity;
    }
  } catch { /* Optional display metadata must never block local wishes. */ }
  return null;
}
const wishTransferIcon = up => `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="${up ? 'M12 14V3m-4 4 4-4 4 4' : 'M12 3v11m-4-4 4 4 4-4'} M4 16v4h16v-4"/>
</svg>`;
// Copied into PowerShell; pinned to a reviewed commit of Leyra-moe/LeyraWishExport.
const wishExportCommand = 'iex (irm "https://raw.githubusercontent.com/Leyra-moe/LeyraWishExport/b9f1e95948bd5c684287cba95d652347f2edf4c5/LeyraWishExport.ps1")';
const pageSize = 25;
const statsBanners = bannerOrder.filter(key => key !== '100');
const bannerIcons = { '301': 'users', '302': 'sword', '200': 'star', '500': 'clock', '100': 'spark' };
const bannerLabel = key => key === '200' ? 'Standard Wish' : banners[key];
const bannerFates = {
  '301': new URL('../assets/currency-icons/wishes/intertwined-fate.webp', import.meta.url).href,
  '302': new URL('../assets/currency-icons/wishes/intertwined-fate.webp', import.meta.url).href,
  '500': new URL('../assets/currency-icons/wishes/intertwined-fate.webp', import.meta.url).href,
  '200': new URL('../assets/currency-icons/wishes/acquaint-fate.webp', import.meta.url).href,
};
const bannerTileIcon = key => bannerFates[key]
  ? `<img class="wish-banner-fate" src="${e(bannerFates[key])}" alt="" width="18" height="18" draggable="false">`
  : icon(bannerIcons[key], 18);
const itemName = wish => wishItemDetails(wish)?.name ?? wish?.name ?? (wish?.itemId ? 'Item #' + wish.itemId : 'Unknown item');
const displayName = wish => wish ? itemName(wish) : '—';
const wishCount = (status, imported, empty) => {
  if (empty && imported === null) return 0;
  if (imported !== null) return `<span title="Paimon.moe backup value">${imported}<span class="sr-only"> from Paimon.moe backup</span></span>`;
  return status.kind === 'partial' ? `~${status.count}` : status.count ?? '—';
};
const estimateLabel = status => status.kind === 'estimate' ?
  '<span class="wish-estimate">Estimated</span>' : '';
function pityMetric(rank, banner, status, imported, empty) {
  const cap=rank===5 ? fiveStarGuarantee(banner) : 10;
  const source=empty ? 'No history' : imported!==null ? 'Imported' :
    status.kind==='partial' ? 'Incomplete history' : status.kind==='recorded' ? 'Recorded only' : status.kind==='inconsistent' ? 'Check imported history' :
      status.kind==='unavailable' ? 'Not enough data' :
      rank===4 && status.kind==='exact' ? 'Since last 4★' : '';
  return `<span class="wish-pity-metric"><span class="wish-pity-copy">
    <small class="wish-pity-label">${rank}★ Pity</small>
    <small class="wish-pity-caption">Guaranteed at ${cap}${rank===4 ? ' (4★ or higher)' : ''}</small>
    ${source ? `<small class="wish-pity-source">${source}</small>` : estimateLabel(status)}
  </span><strong class="wish-metric-${rank===5?'gold':'purple'}">${wishCount(status, imported, empty)}</strong></span>`;
}


const countFormat = new Intl.NumberFormat('en-GB');
function itemIcon(wish) {
  const item = wishItemDetails(wish);
  const iconWish = item ? { ...wish, itemId:item.id, name:item.name } : wish;
  const portrait = wishItemPortrait(iconWish);
  if (portrait) return `<img class="wish-item-icon wish-item-portrait" data-rarity="${wish.rank ?? ''}" src="${e(portrait)}" alt="" width="32" height="32" loading="lazy" decoding="async" draggable="false">`;
  const match = wishItemPosition(iconWish);
  if (match === null) return '';
  const column = match % wishIconColumns;
  const row = Math.floor(match / wishIconColumns);
  return `<span class="wish-item-icon" data-rarity="${wish.rank ?? ''}" aria-hidden="true"
     style="--wish-icon-x:${100 * column / (wishIconColumns - 1)}%;--wish-icon-y:${100 * row / (wishIconRows - 1)}%;--wish-icon-columns:${100 * wishIconColumns}%;--wish-icon-rows:${100 * wishIconRows}%"></span>`;
}

const formatMetric = new Intl.NumberFormat('en-GB',{maximumFractionDigits:2});
function wishGapBadge(gap, rank, banner, inconsistent = false) {
  const label = inconsistent ? 'Gap exceeds the 5★ guarantee. Check imported history.' : rank!==4&&rank!==5 ? 'Recorded gaps are shown for 4★ and 5★ only' : gap==null?'No previous recorded drop to compare':`${gap} wishes since the previous recorded ${rank}★`;
  return `<span class="wish-gap-badge" data-gap-tone="${wishGapTone(gap,rank,banner)}" title="${label}">${gap ?? '—'}</span>`;
}

const fiftyLabels = { won:'Won', lost:'Lost', guaranteed:'Guaranteed' };
const fiftyTitles = {
  won:'Won the 50:50: the featured character dropped.',
  lost:'Lost the 50:50: a standard 5★ dropped. The next 5★ on this banner is the featured character.',
  guaranteed:'Guaranteed: the previous 5★ lost the 50:50.',
};
const fiftyBadge = result => result ? `<span class="wish-fifty-badge" data-fifty="${result}" title="${fiftyTitles[result]}">
  <span class="wish-fifty-tag">50:50</span><span class="wish-fifty-result">${fiftyLabels[result]}</span></span>` : '';
const itemKind = wish => {
  const id = String(wishItemDetails(wish)?.id ?? '');
  return !id ? null : id.startsWith('1000') && id.length === 8 ? 'character' : 'weapon';
};
const typeIcons = {
  character:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>',
  weapon:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 3H21v6.5L9 21.5 2.5 15z"/><path d="m5 13 6 6"/></svg>',
};
// Page buttons: first, last and the pages around the current one, with gaps between.
function pageNumbers(current, count) {
  const keep = new Set([0, count - 1, current - 1, current, current + 1].filter(n => n >= 0 && n < count));
  const list = [...keep].sort((a, b) => a - b);
  return list.flatMap((n, i) => i && n - list[i - 1] > 1 ? [null, n] : [n]);
}

function recentDropList(drops, key, invalidFiveGaps) {
  return `<ul class="wish-breakdown-drops">${drops.map(({pull,gap})=>`<li>${itemIcon(pull)}
    <span>${e(itemName(pull))}</span>${wishGapBadge(gap,5,key,invalidFiveGaps.has(pull.id))}</li>`).join('')}</ul>`;
}

function breakdownMarkup(breakdowns, selected = statsBanners[0]) {
  const key = statsBanners.includes(selected) ? selected : statsBanners[0];
  const row = breakdowns.get(key);
  const metrics = [['5★',row.five,'gold'], ['4★',row.four,'purple'], ['3★',row.three,'blue']];
  return `<section class="wish-breakdown" aria-labelledby="wish-breakdown-title">
    <div class="wish-breakdown-heading">
      <div><h2 id="wish-breakdown-title">Banner breakdown</h2>
      <p>Drop rates and all recorded 5★ wishes for this account.</p></div>
      <div class="wish-breakdown-tabs" role="tablist" aria-label="Banner">
        ${statsBanners.map(tab => `<button type="button" role="tab" id="wish-breakdown-tab-${tab}" data-breakdown-tab="${tab}"
          aria-selected="${tab === key}" aria-controls="wish-breakdown-panel" tabindex="${tab === key ? 0 : -1}">${bannerTileIcon(tab)} ${bannerLabel(tab)}</button>`).join('')}
      </div>
    </div>
    <article class="panel wish-breakdown-card wish-breakdown-panel" id="wish-breakdown-panel" role="tabpanel"
      aria-labelledby="wish-breakdown-tab-${key}" data-analysis-banner="${key}">
      <div class="wish-breakdown-rates">
        <table aria-label="${bannerLabel(key)} rarity breakdown"><thead><tr>
          <th scope="col">Rarity</th><th scope="col">Total</th><th scope="col">Rate</th><th scope="col">Avg. pity</th>
        </tr></thead><tbody>${metrics.map(([label,entry,tone])=>`<tr data-analysis-tone="${tone}">
          <th scope="row">${label}</th><td>${countFormat.format(entry.count)}</td>
          <td>${formatMetric.format(entry.share)}%</td><td>${entry.average==null?'—':formatMetric.format(entry.average)}</td>
        </tr>`).join('')}</tbody></table>
        ${row.unknown||row.unknownFour?`<p class="wish-breakdown-note">${row.unknown ? `${countFormat.format(row.unknown)} without rarity. ` : ''}
          ${row.unknownFour ? `${countFormat.format(row.unknownFour)} 4★ without known item type.` : ''}</p>`:''}
      </div>
      <div class="wish-breakdown-recent">
        <header><h3>5★ pulls</h3>
          <button type="button" class="button wish-breakdown-open" data-banner="${key}">View pulls</button>
        </header>
        ${row.latest.length ? `<div class="wish-breakdown-scroll"${row.latest.length > 8 ? ` tabindex="0" role="region" aria-label="${bannerLabel(key)} 5-star pulls"` : ''}>${recentDropList(row.latest, key, row.invalidFiveGaps)}</div>` : '<p>No 5★ wishes recorded.</p>'}
        <div class="wish-gap-legend" aria-label="Pity colour scale"><span class="wish-gap-legend-label">Pity</span>
          <span data-gap-tone="early">Early</span><span data-gap-tone="middle">Mid</span>
          <span data-gap-tone="late">Late</span><span data-gap-tone="high">High</span>
        </div>
      </div>
    </article>
    <p class="wish-breakdown-foot">Pity counts the wishes from one recorded drop of a rarity up to and including the next. Missing history can affect the count. Rates describe your imported pulls, not banner odds.</p>
  </section>`;
}
function activityMarkup(activity, chosen) {
  const view = wishActivityPeriod(activity, chosen);
  if (!view) return '';
  const { range, buckets, total } = view;
  const peak = Math.max(1, ...buckets.map(bucket => bucket.total));
  const chartLabel = "Pulls from " + buckets[0].dates.split(" – ")[0] + " to " + buckets.at(-1).dates.split(" – ").at(-1);
  return `<section class="panel wish-activity"><div class="wish-activity-heading"><div>
    <h2>Wish activity</h2><p aria-live="polite">${countFormat.format(total)} recorded ${total === 1 ? 'wish' : 'wishes'} · ${activity.empty ? 'Import a file to see your activity' : 'Through your latest recorded pull'}</p>
    </div><div class="wish-range-group" role="group" aria-label="Time range">
    ${activity.ranges.map(({ id,label }) => `<button type="button" data-wish-range value="${id}" aria-pressed="${range.id === id}"${activity.empty ? ' disabled' : ''}>${label}</button>`).join('')}
    </div></div>
    <div class="wish-chart-scroll" tabindex="0" role="region" aria-label="Wish activity chart">
      <ol class="wish-chart"${range.months ? ' data-monthly' : ''} aria-label="${chartLabel}" style="--wish-buckets:${buckets.length}">
      ${buckets.map(({ dates,label,total }) => `<li aria-label="${dates}: ${total} pulls" title="${dates}: ${total} pulls">
        <span class="wish-chart-count" aria-hidden="true">${countFormat.format(total)}</span>
        <span class="wish-chart-track" aria-hidden="true"><span style="--wish-bar:${total ? Math.max(2, Math.round(total/peak*100)) : 0}%"></span></span>
        <span class="wish-chart-label" aria-hidden="true">${label}</span>
      </li>`).join('')}</ol>
    </div></section>`;
}

export function showWishCounter(root, active) {
  const emptyAccount = { pulls: [], coverage: [] };
  root.innerHTML = `${databaseCategoryHero('wish')}
    <section class="wish-account-section wish-account-toolbar" aria-label="Wish accounts and file actions">
      <div class="wish-account-strip" data-wish-account-host role="group" aria-label="Wish accounts" aria-busy="true">${wishAccountSkeleton()}</div>
      <div class="wish-actions wish-account-actions" role="group" aria-label="Wish file actions">
        <button class="button primary" type="button" data-import-wishes aria-label="Import wishes" title="Import wishes" disabled>${wishTransferIcon(true)}<span>Import</span></button>
        <a class="button" href="#settings/data?action=export" data-export-wishes aria-label="Export JSON backup in Settings" title="Export JSON backup in Settings">${wishTransferIcon(false)}<span>Export</span></a>
        <button class="button wish-danger wish-delete-trigger" type="button" data-delete-wishes aria-label="Delete history" title="Delete history" disabled>${icon('trash', 29)}<span>Delete</span></button>
        <button class="button" type="button" data-wish-help aria-label="Wish Tracker help" title="Wish Tracker help" aria-haspopup="dialog">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 4.2 1.8c-1 .9-1.7 1.1-1.7 2.7m0 2.5h.01"/>
          </svg><span>Help</span>
        </button>
        <input type="file" accept=".json,application/json" hidden data-wish-file>
      </div>
    </section>
    <p role="status" data-wish-status></p>
    <div data-wish-dashboard aria-busy="true">${wishDashboardSkeleton()}</div>
    <section class="wish-notices" aria-label="About your wish history">
      <div><strong>Not updated automatically</strong><p>Import again after new wishes. Wishes you already have are skipped.</p></div>
      <div><strong>Only recent history</strong><p>The game keeps only a limited period of wish history, so older wishes can be missing. Import regularly to keep them.</p></div>
      <div><strong>Saved in this browser</strong><p>Clearing site data deletes it. <a href="#settings/data?action=export">Back up in Settings</a> to keep a copy.</p></div>
    </section>
    <dialog class="wish-dialog" data-wish-import-dialog aria-labelledby="wish-import-title"></dialog>
    <dialog class="wish-dialog wish-history-dialog" id="wish-banner-history" aria-labelledby="wish-history-title"></dialog>`;
  const dashboard = root.querySelector('[data-wish-dashboard]');
  const dialog = root.querySelector('[data-wish-import-dialog]');
  const historyDialog = root.querySelector('#wish-banner-history');
  const status = root.querySelector('[data-wish-status]');
  const fileInput = root.querySelector('[data-wish-file]');
  const importButton = root.querySelector('[data-import-wishes]');
  const deleteButton = root.querySelector('[data-delete-wishes]');
  const accountHost = root.querySelector('[data-wish-account-host]');
  let accountsObserver;
  let saved;
  let selected, banner, page = 0, historyTrigger;
  let summaries = new Map(), breakdowns = new Map();
  const historyRarities = new Set([5,4]);
  let historyType = 'all', historyFifty = 'all', historySearch = '';
  let breakdownTab = statsBanners[0];
  let chartAccount, activity;
  const rangesByUid = new Map();
  let importRequest = 0;
  const identities = new Map(), pendingIdentities = new Map(), attemptedIdentities = new Set();
  const identityFor = uid => {
    if (!uid) return null;
    if (!identities.has(uid)) identities.set(uid, cachedIdentity(uid));
    return identities.get(uid);
  };

  function accountIdentityMarkup(uid) {
    const id = identityFor(uid);
    const name = id?.name || 'Genshin account';
    const region = uid ? uidRegion(uid) : null;
    return `${id?.namecard ? `<img class="wish-account-namecard" src="${e(id.namecard)}" alt="" referrerpolicy="no-referrer" draggable="false">` : ''}
      <span class="wish-account-identity">
        <span class="wish-account-portrait" aria-hidden="true">${icon('users', 34)}${id?.avatar ?
          `<img src="${e(id.avatar)}" alt="" referrerpolicy="no-referrer" draggable="false">` : ''}</span>
        <span class="wish-account-copy"><span class="wish-account-kicker">Wish history</span>
          <strong class="wish-account-name">${e(name)}</strong>
          <span class="wish-identity-meta"><span class="wish-uid-chip">UID ${uid}</span>${region ?
            `<span class="region-tag region-tag--${e(region)}">${e(regionLabel(region))}</span>` : ''}</span>
        </span>
      </span>`;
  }

  function paintAccountIdentity(card, uid) {
    card.innerHTML = accountIdentityMarkup(uid);
    for (const img of card.querySelectorAll('img')) {
      img.addEventListener('error', () => img.remove(), { once:true });
    }
  }

  function mobileAccountLabel(uid) {
    const name = identityFor(uid)?.name;
    return name ? `${name} · UID ${uid}` : `UID ${uid}`;
  }

  function paintMobileAccount(uid) {
    const identity = accountHost.querySelector('[data-wish-mobile-identity]');
    if (uid && identity) paintAccountIdentity(identity, uid);
    const picker = accountHost.querySelector('[data-wish-mobile-picker]');
    if (uid && picker) picker.value = uid;
  }

  function showSelectedAccount(reveal = false) {
    for (const card of accountHost.querySelectorAll('[data-wish-uid]')) {
      const current = card.dataset.wishUid === selected;
      card.setAttribute('aria-pressed', String(current));
      if (current && reveal && card.getClientRects().length) {
        const frame = accountHost.getBoundingClientRect();
        const item = card.getBoundingClientRect();
        if (item.left < frame.left) accountHost.scrollLeft += item.left - frame.left;
        else if (item.right > frame.right) accountHost.scrollLeft += item.right - frame.right;
      }
    }
  }

  function renderAccounts(accounts) {
    accountsObserver?.disconnect();
    accountHost.removeAttribute('aria-busy');
    const cards = accounts.map(({uid}) => {
      const card = document.createElement('button');
      card.className = 'wish-account-card wish-account-option';
      card.type = 'button';
      card.dataset.wishUid = uid;
      paintAccountIdentity(card, uid);
      return card;
    });
    const emptySlots = Array.from({length:Math.max(0, 3 - cards.length)}, (_, index) => {
      const slot = document.createElement('div');
      // With no history yet, the first slot looks like a real account card with empty values.
      if (!cards.length && index === 0) {
        slot.className = 'wish-account-card wish-account-placeholder';
        slot.innerHTML = `<span class="wish-account-identity">
          <span class="wish-account-portrait" aria-hidden="true">${icon('users', 34)}</span>
          <span class="wish-account-copy"><span class="wish-account-kicker">Wish history</span>
            <strong class="wish-account-name">Genshin account</strong>
            <span class="wish-identity-meta"><span class="wish-uid-chip">UID —</span></span>
          </span>
        </span>`;
        return slot;
      }
      slot.className = 'wish-account-card wish-account-empty';
      slot.innerHTML = `<span class="wish-account-identity">
        <span class="wish-account-portrait" aria-hidden="true">${icon('users', 34)}</span>
        <strong class="wish-account-name">No account imported</strong>
      </span>`;
      return slot;
    });
    const mobile = document.createElement('div');
    mobile.className = 'wish-account-card wish-account-mobile';
    if (!accounts.length) {
      mobile.classList.add('wish-account-placeholder');
      mobile.innerHTML = emptySlots[0].innerHTML;
    } else {
      mobile.innerHTML = '<div data-wish-mobile-identity></div>';
      if (accounts.length > 1) {
        mobile.classList.add('wish-account-mobile-switch');
        mobile.insertAdjacentHTML('beforeend', `<span class="wish-account-mobile-chevron" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </span><select data-wish-mobile-picker aria-label="Switch Wish account"></select>`);
        const picker = mobile.querySelector('select');
        for (const {uid} of accounts) picker.add(new Option(mobileAccountLabel(uid), uid));
      }
    }
    accountHost.replaceChildren(...cards, ...emptySlots, mobile);
    showSelectedAccount(true);
    paintMobileAccount(selected);
    if (typeof IntersectionObserver === 'function') {
      accountsObserver = new IntersectionObserver((entries, observer) => {
        if (!active()) { observer.disconnect(); return; }
        for (const entry of entries) if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          void loadIdentity(entry.target.dataset.wishUid);
        }
      }, { root:accountHost, threshold:.5 });
      cards.forEach(card => accountsObserver.observe(card));
    }
    void loadIdentity(selected);
  }

  async function loadIdentity(uid) {
    if (!uid || !uidRegion(uid) || attemptedIdentities.has(uid) || identityFor(uid)) return;
    attemptedIdentities.add(uid);
    const requested = Symbol('showcase');
    pendingIdentities.set(uid, requested);
    try {
      // Only visible account cards query public profile metadata. Pulls never leave the browser.
      // Use Leyra's active session: closed beta rejects unauthenticated profile reads.
      const profile = await resolveIndexedUid(api, uid);
      if (!active() || pendingIdentities.get(uid) !== requested) return;
      const identity = publicIdentity(profile);
      if (!identity.avatar && !identity.name && !identity.namecard) return;
      identities.set(uid, identity);
      try { localStorage.setItem(identityKey(uid), JSON.stringify({ ...identity, at: Date.now() })); } catch {}
      const card = [...accountHost.querySelectorAll('[data-wish-uid]')].find(item => item.dataset.wishUid === uid);
      if (card) paintAccountIdentity(card, uid);
      const picker = accountHost.querySelector('[data-wish-mobile-picker]');
      const option = picker && [...picker.options].find(item => item.value === uid);
      if (option) option.textContent = mobileAccountLabel(uid);
      if (uid === selected) paintMobileAccount(uid);
    } catch { /* Leave the UID and region available if the directory cannot be reached. */ }
    finally { if (pendingIdentities.get(uid) === requested) pendingIdentities.delete(uid); }
  }

  async function refreshStorage() {
    try {
      const snapshot = await loadWishes();
      if (!active()) return false;
      saved = snapshot;
      selected = saved.document.accounts.some(account => account.uid === selected) ?
        selected : saved.document.accounts[0]?.uid;
      return true;
    } catch {
      status.textContent = 'Saved wishes could not be read. Browser data has been preserved.';
      if (!saved) { dashboard.replaceChildren(); dashboard.removeAttribute('aria-busy'); }
      return false;
    }
  }

  function render() {
    const accounts = saved.document.accounts;
    dashboard.removeAttribute('aria-busy');
    deleteButton.disabled = !accounts.length;
    renderAccounts(accounts);
    dashboard.innerHTML = '<div class="wish-banners" aria-label="Banner overview"></div><div data-wish-breakdown></div><div data-wish-activity></div>';
    renderOverview();
  }

  function renderOverview() {
    const account = saved.document.accounts.find(account => account.uid === selected) ?? emptyAccount;
    if (chartAccount !== account) {
      chartAccount = account;
      activity = collectWishActivity(account.pulls) ?? emptyWishActivity();
    }
    summaries = new Map(statsBanners.map(key => [key, bannerSummary(account, key)]));
    breakdowns = new Map(statsBanners.map(key => [key, wishBreakdown(summaries.get(key).pulls,key)]));
    dashboard.querySelector('[data-wish-breakdown]').innerHTML = breakdownMarkup(breakdowns, breakdownTab);
    dashboard.querySelector('.wish-banners').innerHTML = statsBanners.map(key => {
      const row = summaries.get(key);
      return `<button class="panel wish-banner" type="button" data-banner="${key}" aria-haspopup="dialog" aria-controls="wish-banner-history">
        <span class="wish-banner-name">${bannerTileIcon(key)} ${bannerLabel(key)}
          <svg class="wish-banner-open-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </span>
        <span class="wish-metrics">
          <span><small>Recorded pulls</small><strong>${row.pulls.length.toLocaleString('en-GB')}</strong></span>
          ${pityMetric(5, key, row.fiveStatus, row.importedPity, !row.pulls.length)}
          ${pityMetric(4, key, row.fourStatus, row.importedFour, !row.pulls.length)}
        </span>
        <span class="wish-last"><small>Latest 5★</small><span class="wish-last-item">${itemIcon(row.lastFive)}<strong>${e(displayName(row.lastFive))}</strong></span></span>
      </button>`;
    }).join('');
    dashboard.querySelector('[data-wish-activity]').innerHTML = activityMarkup(activity, rangesByUid.get(selected));
  }

  function renderHistory({ step, rarity, focus } = {}) {
    const summary = summaries.get(banner);
    if (!summary) return;
    const { pulls, fiveStatus, fourStatus, importedPity, importedFour } = summary;
    const { gaps, invalidFiveGaps } = breakdowns.get(banner);
    const statuses = [fiveStatus.kind, fourStatus.kind];
    const filters = pulls.some(wish => wish.rank == null) ? [5,4,3,null] : [5,4,3];
    const fifty = banner === fiftyFiftyBanner ? fiftyFiftyResults(pulls) : null;
    const fiftyStats = fifty && fiftyFiftySummary(fifty);
    const query = historySearch.trim().toLocaleLowerCase('en');
    const visible = pulls.filter(wish => historyRarities.has(wish.rank ?? null) &&
      (historyType === 'all' || itemKind(wish) === historyType) &&
      (!fifty || historyFifty === 'all' || fifty.get(wish.id) === historyFifty) &&
      (!query || itemName(wish).toLocaleLowerCase('en').includes(query)));
    const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
    page = Math.min(page, pageCount - 1);
    const list = visible.slice().reverse().slice(page * pageSize, (page + 1) * pageSize);
    const notes = [
      'Gap is the distance between pulls of the same rarity, not your current pity.',
      statuses.includes('estimate') && 'Estimated: the last recorded drop is more than six months before the latest wish in this banner history. Missing wishes can change the true count.',
      statuses.includes('partial') && 'Incomplete history: only wishes recorded after the last unknown drop are counted here. This is not exact pity.',
      statuses.includes('recorded') && 'Recorded only: missing pulls or a missing 5★ can change the true pity.',
      (importedPity !== null || importedFour !== null) && 'Imported pity values are from your Paimon.moe backup.',
      (statuses.includes('inconsistent') || invalidFiveGaps.size > 0) && 'Some recorded counts exceed the banner guarantee. Check for missing high-rarity drops or duplicate imports. Your wishes were kept; unreliable counts are hidden.',
      pulls.length && statuses.includes('unavailable') && '— means there is not enough reliable history to show this count.',
      banner === fiftyFiftyBanner && pulls.some(wish => wish.rank === 5) && '50:50: a standard 5★ (Jean, Diluc, Mona, Keqing, Qiqi; Tighnari from 3.1, Dehya from 3.6, Yumemizuki Mizuki from 5.5) is a lost 50:50, and the next 5★ is guaranteed. The first recorded 5★ is counted as a 50:50; if older wishes are missing, it may have been guaranteed.',
    ].filter(Boolean);
    const notesOpen = historyDialog.querySelector('.wish-history-notes')?.open;
    historyDialog.dataset.bannerPool = banner;
    historyDialog.innerHTML = `<header class="wish-history-top">
      <div class="wish-history-heading">
        <span class="wish-history-emblem" aria-hidden="true">${bannerTileIcon(banner)}</span>
        <div class="wish-history-title-block">
          <h2 id="wish-history-title">${banners[banner]} Wish</h2>
          <p aria-live="polite">Showing ${countFormat.format(visible.length)} of ${countFormat.format(pulls.length)} recorded ${pulls.length === 1 ? 'wish' : 'wishes'}</p>
          <p>Current 5★ pity: <strong>${wishCount(fiveStatus,importedPity,!pulls.length)}</strong> / ${fiveStarGuarantee(banner)}</p>
          ${fiftyStats?.played ? `<p class="wish-fifty-rate">50:50 won: <strong>${fiftyStats.won} / ${fiftyStats.played}</strong>
            <span>· ${Math.round(100 * fiftyStats.won / fiftyStats.played)}%</span></p>` : ''}
        </div>
        <button class="button wish-history-close" type="button" data-close-banner-history autofocus aria-label="Close" title="Close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <div class="wish-history-toolbar">
        <label class="wish-history-search"><span class="sr-only">Search pulls</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" data-wish-search placeholder="Search name…" value="${e(historySearch)}" autocomplete="off" spellcheck="false">
        </label>
        <div class="wish-history-filter wish-history-segment" role="group" aria-label="Filter pulls by type">
          ${['all','character','weapon'].map(type => `<button class="button" type="button" data-wish-type="${type}" aria-pressed="${historyType === type}">
            ${typeIcons[type] ?? ''}${type === 'all' ? 'All' : type === 'character' ? 'Characters' : 'Weapons'}</button>`).join('')}
        </div>
        ${fifty ? `<div class="wish-history-filter wish-history-segment" role="group" aria-label="Filter 5★ pulls by 50:50 result">
          ${['all','won','lost','guaranteed'].map(value => `<button class="button" type="button" data-wish-fifty="${value}" aria-pressed="${historyFifty === value}">
            ${value === 'all' ? 'All 50:50' : fiftyLabels[value]}</button>`).join('')}
        </div>` : ''}
        <div class="wish-history-filter" role="group" aria-label="Filter pulls by rarity">
          <span class="wish-history-filter-label" aria-hidden="true">Rarity</span>
          ${filters.map(rank => `<button class="button wish-star-filter" type="button" data-wish-rarity="${rank ?? 'unknown'}"
            aria-pressed="${historyRarities.has(rank)}">${rank ? rank + '★' : 'Unknown'}</button>`).join('')}
        </div>
      </div>
    </header>
    <div class="wish-history-scroll" ${list.length ? 'role="region" aria-label="Recorded pulls" tabindex="0"' : ''}>
      ${list.length ? `<div class="wish-history-columns" aria-hidden="true"><span>Item</span><span>Rarity</span><span>Gap</span><span>Time</span></div><ul class="wish-pulls wish-pulls-with-gap">${list.map(wish => `<li data-pull-rarity="${wish.rank ?? ''}">
        <span class="wish-pull-item">${itemIcon(wish)}<strong>${e(itemName(wish))}</strong>${fiftyBadge(fifty?.get(wish.id))}</span>
        <span class="wish-rarity" data-rarity="${wish.rank ?? ''}">${wish.rank ? wish.rank + '★' : 'Unknown'}</span>
        <span class="wish-history-gap">${wishGapBadge(gaps.get(wish.id),wish.rank,banner,invalidFiveGaps.has(wish.id))}</span>
        <time>${e(wish.time)}</time>
      </li>`).join('')}</ul>` : `<p class="wish-history-empty">${pulls.length ? 'No pulls match these filters.' : 'No wishes for this banner.'}</p>`}
    </div>
    ${pageCount > 1 ? `<nav class="wish-pagination" aria-label="History pages">
      <span class="wish-page-range" aria-live="polite">${countFormat.format(page * pageSize + 1)}–${countFormat.format(Math.min(visible.length, (page + 1) * pageSize))} of ${countFormat.format(visible.length)}</span>
      <div class="wish-page-buttons">
        <button class="button" type="button" data-page-step="-1" aria-label="Previous page" title="Previous page" ${page === 0 ? 'disabled' : ''}><span aria-hidden="true">‹</span></button>
        ${pageNumbers(page, pageCount).map(n => n === null ? '<span class="wish-page-gap" aria-hidden="true">…</span>' :
          `<button class="button wish-page-number" type="button" data-page-go="${n}" ${n === page ? 'aria-current="page"' : ''} aria-label="Page ${n + 1}">${n + 1}</button>`).join('')}
        <button class="button" type="button" data-page-step="1" aria-label="Next page" title="Next page" ${page + 1 === pageCount ? 'disabled' : ''}><span aria-hidden="true">›</span></button>
        <label class="wish-page-jump">Go to <input type="number" data-page-jump min="1" max="${pageCount}" value="${page + 1}" inputmode="numeric"> of ${pageCount}</label>
      </div>
    </nav>` : ''}
    ${notes.length ? `<details class="wish-history-notes" ${notesOpen ? 'open' : ''}><summary>About these counts</summary>${notes.map(note => `<p>${note}</p>`).join('')}</details>` : ''}`;
    if (rarity !== undefined) {
      historyDialog.querySelector(`[data-wish-rarity="${rarity}"]`)?.focus({ preventScroll:true });
    }
    if (focus) {
      const target = historyDialog.querySelector(focus);
      target?.focus({ preventScroll:true });
      if (target?.matches('[data-wish-search]')) target.setSelectionRange(target.value.length, target.value.length);
    }
    if (step) {
      (historyDialog.querySelector(`[data-page-step="${step}"]:not(:disabled)`) ??
        historyDialog.querySelector('[data-page-step]:not(:disabled)') ??
        historyDialog.querySelector('[data-close-banner-history]'))?.focus({ preventScroll:true });
      historyDialog.querySelector('.wish-history-scroll').scrollTop = 0;
    }
  }

  const showBreakdownTab = (key, focus) => {
    if (!breakdowns?.has(key)) return;
    breakdownTab = key;
    dashboard.querySelector('[data-wish-breakdown]').innerHTML = breakdownMarkup(breakdowns, key);
    if (focus) dashboard.querySelector(`[data-breakdown-tab="${key}"]`)?.focus({ preventScroll:true });
  };
  dashboard.addEventListener('click', event => {
    const tab = event.target.closest('[data-breakdown-tab]');
    if (tab) showBreakdownTab(tab.dataset.breakdownTab, true);
  });
  dashboard.addEventListener('keydown', event => {
    const tab = event.target.closest('[data-breakdown-tab]');
    const move = { ArrowRight:1, ArrowLeft:-1, Home:-Infinity, End:Infinity }[event.key];
    if (!tab || move === undefined) return;
    event.preventDefault();
    const index = statsBanners.indexOf(tab.dataset.breakdownTab);
    const next = Number.isFinite(move) ? (index + move + statsBanners.length) % statsBanners.length : move < 0 ? 0 : statsBanners.length - 1;
    showBreakdownTab(statsBanners[next], true);
  });
  dashboard.addEventListener('click', event => {
    const rangeButton = event.target.closest('button[data-wish-range]');
    if (!rangeButton || rangeButton.disabled) return;
    for (const option of rangeButton.parentElement.querySelectorAll('[data-wish-range]'))
      option.setAttribute('aria-pressed', String(option === rangeButton));
    rangeButton.dispatchEvent(new Event('change', { bubbles:true }));
  });
  dashboard.addEventListener('change', event => {
    if (event.target.matches('[data-wish-range]')) {
      const current = event.target.closest('.wish-activity');
      const replacement = document.createElement('template');
      rangesByUid.set(selected, event.target.value);
      replacement.innerHTML = activityMarkup(activity, event.target.value);
      const next = replacement.content.firstElementChild;
      current.querySelector('.wish-activity-heading p').textContent = next.querySelector('.wish-activity-heading p').textContent;
      current.querySelector('.wish-chart').replaceWith(next.querySelector('.wish-chart'));
      current.querySelector('.wish-chart-scroll').scrollLeft = 0;
      return;
    }
  });
  function switchAccount(uid) {
    if (!uid || uid === selected || historyDialog.open || dialog.open || !saved?.document.accounts.some(account => account.uid === uid)) return;
    selected = uid;
    page = 0;
    showSelectedAccount(true);
    paintMobileAccount(uid);
    void loadIdentity(uid);
    renderOverview();
  }

  accountHost.addEventListener('click', event => switchAccount(event.target.closest('[data-wish-uid]')?.dataset.wishUid));
  accountHost.addEventListener('change', event => {
    if (event.target.matches('[data-wish-mobile-picker]')) switchAccount(event.target.value);
  });
  deleteButton.onclick = () => void confirmDelete();
  dashboard.addEventListener('click', event => {
    const bannerButton = event.target.closest('[data-banner]');
    if (!bannerButton || historyDialog.open || dialog.open || !summaries.has(bannerButton.dataset.banner)) return;
    banner = bannerButton.dataset.banner;
    historyTrigger = bannerButton;
    page = 0;
    historyType = 'all'; historyFifty = 'all'; historySearch = '';
    renderHistory();
    historyDialog.showModal();
  });
  historyDialog.addEventListener('click', event => {
    if (event.target.closest('[data-close-banner-history]')) {
      historyDialog.close();
      return;
    }
    const filter = event.target.closest('[data-wish-rarity]');
    if (filter && historyDialog.open) {
      const rarity = filter.dataset.wishRarity;
      const rank = rarity === 'unknown' ? null : Number(rarity);
      if (historyRarities.has(rank)) historyRarities.delete(rank);
      else historyRarities.add(rank);
      page = 0;
      renderHistory({ rarity });
      return;
    }
    const type = event.target.closest('[data-wish-type]');
    if (type && historyDialog.open) {
      historyType = type.dataset.wishType;
      page = 0;
      renderHistory({ focus:`[data-wish-type="${historyType}"]` });
      return;
    }
    const fiftyFilter = event.target.closest('[data-wish-fifty]');
    if (fiftyFilter && historyDialog.open) {
      historyFifty = fiftyFilter.dataset.wishFifty;
      // 50:50 results only exist on 5★ pulls.
      if (historyFifty !== 'all') historyRarities.add(5);
      page = 0;
      renderHistory({ focus:`[data-wish-fifty="${historyFifty}"]` });
      return;
    }
    const go = event.target.closest('[data-page-go]');
    if (go && historyDialog.open) {
      page = Number(go.dataset.pageGo);
      renderHistory({ focus:`[data-page-go="${page}"]` });
      historyDialog.querySelector('.wish-history-scroll').scrollTop = 0;
      return;
    }
    const button = event.target.closest('[data-page-step]:not(:disabled)');
    if (!button || !historyDialog.open) return;
    const step = Number(button.dataset.pageStep);
    page += step;
    renderHistory({ step });
  });
  historyDialog.addEventListener('input', event => {
    if (!event.target.matches('[data-wish-search]') || !historyDialog.open) return;
    historySearch = event.target.value;
    page = 0;
    renderHistory({ focus:'[data-wish-search]' });
  });
  historyDialog.addEventListener('change', event => {
    if (!event.target.matches('[data-page-jump]') || !historyDialog.open) return;
    const max = Number(event.target.max) || 1;
    const wanted = Math.round(Number(event.target.value));
    page = Math.min(max, Math.max(1, Number.isFinite(wanted) ? wanted : 1)) - 1;
    renderHistory({ focus:'[data-page-jump]' });
    historyDialog.querySelector('.wish-history-scroll').scrollTop = 0;
  });
  historyDialog.addEventListener('close', () => {
    if (active() && historyTrigger?.isConnected) historyTrigger.focus({ preventScroll:true });
    historyTrigger = null;
  });

  async function confirmDelete() {
    const uid = selected;
    if (!uid || dialog.open || !await refreshStorage() || dialog.open) return;
    const snapshot = saved;
    const account = snapshot.document.accounts.find(account => account.uid === uid);
    if (!account || selected !== uid) {
      status.textContent = 'This account is no longer selected or saved. Nothing was deleted.';
      render();
      return;
    }
    dialog.innerHTML = `<form>
      <h2 id="wish-import-title">Delete wish history for UID ${uid}?</h2>
      <p class="wish-delete-warning"><strong>This is permanent.</strong> All ${account.pulls.length.toLocaleString('en-GB')} saved wishes and their stats for this UID will be removed from this browser. Other UIDs will not be affected.</p>
      <p>Save a JSON backup somewhere safe before deleting. You can only restore this history by importing a backup or your original wish data.</p>
      <label class="wish-coverage"><input type="checkbox" name="confirm-delete" required> I understand that this history will be permanently deleted.</label>
      <p role="status" data-preview-status></p>
      <div class="wish-actions">
        <button class="button" type="button" data-cancel autofocus>Cancel</button>
        <button class="button" type="button" data-backup>Download JSON backup</button>
        <button class="button wish-danger" type="submit" disabled>Delete UID ${uid} history</button>
      </div>
    </form>`;
    const form = dialog.querySelector('form');
    const cancel = form.querySelector('[data-cancel]');
    const backup = form.querySelector('[data-backup]');
    const confirm = form.elements.namedItem('confirm-delete');
    const apply = form.querySelector('[type=submit]');
    cancel.onclick = () => dialog.close();
    backup.onclick = async () => {
      backup.disabled = true;
      try {
        const document = makeWishBackup(snapshot.document);
        downloadWishJson(document, 'Leyra-wish.json');
      } catch {
        if (backup.isConnected) backup.textContent = 'Backup failed. Try again.';
      } finally { backup.disabled = false; }
    };
    confirm.onchange = () => { apply.disabled = !confirm.checked; };
    dialog.oncancel = event => { if (cancel.disabled) event.preventDefault(); };
    form.onsubmit = async event => {
      event.preventDefault();
      if (!active() || apply.disabled || !confirm.checked) return;
      apply.disabled = cancel.disabled = backup.disabled = confirm.disabled = true;
      try {
        const document = { ...snapshot.document,
          accounts: snapshot.document.accounts.filter(account => account.uid !== uid) };
        const revision = await saveWishes(snapshot.revision, document);
        if (!active()) return;
        saved = { revision, document };
        identities.delete(uid);
        pendingIdentities.delete(uid);
        attemptedIdentities.delete(uid);
        try { localStorage.removeItem(identityKey(uid)); } catch {}
        selected = document.accounts[0]?.uid;
        page = 0;
        dialog.close();
        status.textContent = 'Wish history deleted for UID ' + uid + '.';
        render();
        (Array.from(accountHost.querySelectorAll('[aria-pressed="true"], [data-wish-mobile-picker]'))
          .find(control => control.getClientRects().length) ?? importButton).focus();
      } catch {
        if (active()) form.querySelector('[data-preview-status]').textContent =
          'Nothing was deleted. Close this dialog and reopen it to review the latest saved data.';
      } finally {
        cancel.disabled = false;
      }
    };
    dialog.showModal();
  }

  function confirmPaimonUids(accounts) {
    dialog.innerHTML = `<form>
      <h2 id="wish-import-title">Assign Paimon.moe accounts</h2>
      <p>These wishes stay in this browser. Check the UID for each account before continuing.</p>
      <ul class="wish-preview-accounts">${accounts.map((account, index) => `<li><strong>${e(account.label)}</strong>
        <p>${account.pulls.length.toLocaleString('en-GB')} wishes</p>
        ${account.uid ? `<p>UID ${account.uid} (from the export)</p>` :
          `<label class="game-filter" for="wish-paimon-uid-${index}">Genshin UID</label>
           <input id="wish-paimon-uid-${index}" name="uid-${index}" type="text" inputmode="numeric"
            pattern="[1-9][0-9]{8,9}" maxlength="10" required autocomplete="off">`}</li>`).join('')}</ul>
      <p role="status" data-preview-status></p>
      <div class="wish-actions">
        <button class="button" type="button" data-cancel>Cancel</button>
        <button class="button primary" type="submit">Review import</button>
      </div>
    </form>`;
    const form = dialog.querySelector('form');
    form.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.oncancel = null;
    form.onsubmit = event => {
      event.preventDefault();
      try {
        const input = new FormData(form);
        const incoming = assignPaimonUids(accounts, accounts.map((_, index) =>
          String(input.get('uid-' + index) ?? '').trim()));
        previewImport(incoming, true);
      } catch (error) {
        form.querySelector('[data-preview-status]').textContent = error.message;
      }
    };
    dialog.showModal();
  }

  function importBannerCounts(pulls) {
    const idsByBanner = new Map(bannerOrder.map(key => [key, new Set()]));
    for (const wish of pulls) idsByBanner.get(wish.banner)?.add(wish.id);
    const entries = statsBanners.filter(key => idsByBanner.get(key).size);
    const hasBeginner = idsByBanner.get('100').size > 0;
    if (!entries.length && !hasBeginner) return '';
    return `
      ${entries.length ? `<p class="wish-import-count-caption">Pulls in this file</p>
        <dl class="wish-import-banner-counts">${entries.map(key => `<div>
          <dt>${bannerLabel(key)}</dt>
          <dd>${countFormat.format(idsByBanner.get(key).size)}</dd>
        </div>`).join('')}</dl>` : ''}
      ${hasBeginner ? '<p>Beginner Wishes are imported but not shown in the banner breakdown.</p>' : ''}
    `;
  }

  function previewImport(incoming, paimon = false) {
    const { preview } = mergeWishFile(saved.document, incoming);
    const needsTargetConfirmation = Boolean(selected && preview.some(row => row.uid !== selected));
    const pullsByUid = new Map(incoming.accounts.map(account => [account.uid, account.pulls]));
    dialog.innerHTML = `<form>
      <h2 id="wish-import-title">Review wish import</h2>
      ${paimon ? '<p>Your wishes will be saved in Leyra format in this browser. Matching wishes are counted once.</p>' : ''}
      ${preview.some(row => row.unmatchedOverlap) ? '<p>Some overlapping Paimon.moe wishes could not be matched reliably. They are kept rather than deleted, so totals may include duplicates.</p>' : ''}
      <ul class="wish-preview-accounts">${preview.map(row => `<li><strong>UID ${row.uid}</strong>
        <p>${row.added} new · ${row.duplicates} duplicate · ${row.previous} previously saved · ${row.total} after import</p>
        ${row.repaired ? `<p>${row.repaired} matching copies already in this history will be merged.</p>` : ''}
        ${importBannerCounts(pullsByUid.get(row.uid) ?? [])}
      </li>`).join('')}</ul>
      ${needsTargetConfirmation ? `<label class="wish-coverage"><input type="checkbox" name="confirm-targets" required>
        I checked the listed destination UIDs. My currently displayed UID is ${selected}.</label>` : ''}
      <p role="status" data-preview-status></p>
      <div class="wish-actions">
        <button class="button" type="button" data-cancel autofocus>Cancel</button>
        <button class="button primary" type="submit">Apply import</button>
      </div>
    </form>`;
    const form = dialog.querySelector('form');
    const cancel = form.querySelector('[data-cancel]');
    const apply = form.querySelector('[type=submit]');
    cancel.onclick = () => dialog.close();
    dialog.oncancel = event => { if (cancel.disabled) event.preventDefault(); };
    form.onsubmit = async event => {
      event.preventDefault();
      if (!active() || apply.disabled) return;
      apply.disabled = cancel.disabled = true;
      try {
        const { document } = mergeWishFile(saved.document, incoming);
        const revision = await saveWishes(saved.revision, document);
        if (!active()) return;
        saved = { revision, document };
        selected = incoming.accounts[0]?.uid ?? selected;
        page = 0;
        dialog.close();
        status.textContent = 'Wish history saved in this browser.';
        render();
      } catch (error) {
        if (active()) form.querySelector('[data-preview-status]').textContent = error.message;
      } finally {
        apply.disabled = cancel.disabled = false;
      }
    };
    if (!dialog.open) dialog.showModal();
    else cancel.focus();
  }

  function bindWishLinkCopy() {
    const linkMarker = dialog.querySelector('[data-wish-help-marker]');
    const copyMarker = dialog.querySelector('[data-copy-wish-help-marker]');
    const toast = dialog.querySelector('[data-wish-help-copy-toast]');
    const toastIcon = dialog.querySelector('[data-wish-help-toast-icon]');
    const copyStatus = dialog.querySelector('[data-wish-help-copy-status]');
    let toastTimer;
    const showCopyToast = (state, message) => {
      if (!dialog.open || !toast.isConnected) return;
      clearTimeout(toastTimer);
      toastIcon.textContent = state === 'success' ? '✓' : '!';
      toast.dataset.state = state;
      copyStatus.textContent = message;
      toastTimer = setTimeout(() => {
        delete toast.dataset.state;
        copyStatus.textContent = '';
      }, state === 'success' ? 2400 : 4800);
    };
    // The command is only copied with the button; it shows "Copied" on the button and in a toast.
    const copyText = async text => {
      try { await navigator.clipboard.writeText(text); return true; } catch {}
      const field = document.createElement('textarea');
      field.value = text; field.setAttribute('readonly', ''); field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      dialog.append(field); field.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      field.remove();
      return copied;
    };
    let labelTimer;
    copyMarker.onclick = async () => {
      const copied = await copyText(linkMarker.dataset.copy || linkMarker.textContent);
      if (!dialog.open) return;
      clearTimeout(labelTimer);
      copyMarker.textContent = copied ? 'Copied ✓' : 'Copy failed';
      copyMarker.classList.toggle('is-copied', copied);
      labelTimer = setTimeout(() => { copyMarker.textContent = 'Copy'; copyMarker.classList.remove('is-copied'); }, 2000);
      showCopyToast(copied ? 'success' : 'error', copied ? 'Copied' : 'Could not copy. Allow clipboard access and try again.');
    };
  }

  root.querySelector('[data-wish-help]').onclick = () => {
    if (dialog.open || historyDialog.open || !active()) return;
    dialog.innerHTML = `<form method="dialog" class="wish-help">
      <h2 id="wish-import-title">How Wish Tracker works</h2>
      <h3>Import a Leyra Wish Export file</h3>
      <div class="wish-help-link-marker">
        <span><small>PowerShell command</small><br><code data-wish-help-marker data-copy="${e(wishExportCommand)}" title="Copy copies the full command">${e(wishExportCommand)}</code></span>
        <button class="button" type="button" data-copy-wish-help-marker>Copy</button>
      </div>
      <div class="wish-help-copy-toast" data-wish-help-copy-toast>
        <span class="wish-help-toast-icon" data-wish-help-toast-icon aria-hidden="true">✓</span>
        <span role="status" aria-atomic="true" data-wish-help-copy-status></span>
      </div>
      <p>Run the command above in PowerShell. Your export is saved as <strong>Leyra-Wish-History_UID_date.json</strong> in <strong>Downloads → Leyra</strong>.</p>
      <ol>
        <li>Click <strong>Import</strong> and select the JSON file.</li>
        <li>Check your UID and the number of pulls for each banner.</li>
        <li>Click <strong>Apply import</strong>. Wishes you’ve already imported will be skipped.</li>
      </ol>
      <p>You can also import a JSON backup from <strong>Paimon.moe Settings</strong>.</p>
      <p>Leyra reads only the file you choose. Never share private history links or access keys.</p>
      <h3>Read your stats</h3>
      <p>Click a banner to see its pulls and filter by stars. Missing wishes can affect the pity count.</p>
      <h3>Back up or delete</h3>
      <p>Wishes stay in this browser. <strong>Export</strong> opens Settings → Data so you can download a JSON backup together with your other Leyra data. <strong>Delete</strong> removes only the selected UID, after you confirm.</p>
      <div class="wish-actions"><button class="button primary" type="submit" autofocus>Close</button></div>
    </form>`;
    dialog.oncancel = null;
    bindWishLinkCopy();
    dialog.showModal();
  };

  importButton.onclick = () => {
    if (dialog.open || historyDialog.open || !active()) return;
    dialog.innerHTML = `<form method="dialog" class="wish-import-dialog">
      <h2 id="wish-import-title">Import wishes</h2>
      <section class="wish-import-route" aria-label="Export your wish history">
        <h3>Export your wish history</h3>
      <div class="wish-help-link-marker">
        <span><small>PowerShell command</small><br><code data-wish-help-marker data-copy="${e(wishExportCommand)}" title="Copy copies the full command">${e(wishExportCommand)}</code></span>
        <button class="button" type="button" data-copy-wish-help-marker>Copy</button>
      </div>
      <div class="wish-help-copy-toast" data-wish-help-copy-toast>
        <span class="wish-help-toast-icon" data-wish-help-toast-icon aria-hidden="true">✓</span>
        <span role="status" aria-atomic="true" data-wish-help-copy-status></span>
      </div>
        <ol>
          <li>Start Genshin Impact on your PC, open <strong>Wish → History</strong> and wait until the page has loaded.</li>
          <li>Press the <strong>Windows key</strong>, type <strong>PowerShell</strong> and open it. Click <strong>Copy</strong> above, paste the command with a <strong>right-click</strong> and press <strong>Enter</strong>.</li>
          <li>When <strong>EXPORT COMPLETE</strong> appears, the file is saved in <strong>Downloads → Leyra</strong> and the folder opens. Import it below.</li>
        </ol>
        <p class="wish-import-note">The script only reads your game cache and talks to HoYoverse. Nothing is sent to Leyra. Never share the file or your wish history link.</p>
      </section>
      <section class="wish-import-route" aria-label="Import a JSON file">
        <h3>Import your JSON file</h3>
        <ol>
          <li>Click <strong>Import JSON</strong> and select your <strong>Leyra-Wish-History</strong> file from <strong>Downloads → Leyra</strong>. A Leyra or Paimon.moe JSON backup works too.</li>
          <li>Check your UID and the pull counts by banner, then click <strong>Apply import</strong>.</li>
        </ol>
        <div class="wish-import-destinations">
          <div class="wish-import-destination">
            <button class="button primary" type="button" aria-describedby="wish-local-import-note" data-choose-wish-json autofocus>Import JSON</button>
            <p id="wish-local-import-note">Wishes are imported into this browser. You can back them up with Google Drive in Settings → Data.</p>
          </div>
        </div>
      </section>
      <div class="wish-actions">
        <button class="button" type="submit">Close</button>
      </div>
    </form>`;
    dialog.oncancel = null;
    bindWishLinkCopy();
    dialog.querySelector('[data-choose-wish-json]').onclick = () => {
      if (!active()) return;
      dialog.close();
      fileInput.click();
    };
    dialog.showModal();
  };
  fileInput.onchange = async () => {
    const [file] = fileInput.files;
    fileInput.value = '';
    if (!file) return;
    const request = ++importRequest;
    try {
      if (file.size > maxWishFileBytes) throw new Error('Choose a JSON file up to 40 MiB.');
      const contents = (await file.text()).replace(/^\uFEFF/, '');
      const raw = JSON.parse(contents);
      const snapshot = await readLeyraWishSnapshot(raw);
      const paimon = snapshot ? null : readPaimonExport(raw, wishItems);
      const incoming = paimon ? null : parseWishFile(snapshot ?? raw);
      if (!active() || request !== importRequest) return;
      if (!paimon && !incoming.accounts.some(account => account.pulls.length)) throw new Error('This file contains no Genshin wishes.');
      if (!await refreshStorage() || request !== importRequest) return;
      status.textContent = '';
      render();
      if (paimon?.some(account => !account.uid)) confirmPaimonUids(paimon);
      else if (paimon) previewImport(assignPaimonUids(paimon, []), true);
      else previewImport(incoming);
    } catch (error) {
      if (active() && request === importRequest) status.textContent = error instanceof SyntaxError ?
        'This file does not contain valid JSON.' : error.message;
    }
  };
  void refreshStorage().then(ready => {
    if (!ready) return;
    importButton.disabled = false;
    render();
  });
}

