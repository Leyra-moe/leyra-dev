import { eventHeroArtwork } from './event-calendar-hero.mjs?v=20261205.teyvat-relic-hero';
import { endgameMode, endgameSchedule } from './event-endgame.mjs?v=20261205.reward-event-art';
import { connectEventWishPreview } from './event-wish-preview.mjs?v=20261206.directory-achievements';
import { calendarVerified, servers, timeLeft } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { calendarVisibleOnServer, calendarEntriesForServer, fetchCalendar, readCalendarCache, refreshMs } from './event-calendar-feed.mjs?v=20261205.reward-event-art';
import { buildArchives, compareVersions } from './event-calendar-archive.mjs?v=20261205.wish-roster';
import { fetchPatchNews, groupNews, patchNewsTtl, readPatchNews } from './event-patch-news.mjs?v=20261205.wish-roster';
import { browserCalendarServer } from './event-calendar-server.mjs?v=20261205.events-auto-server';
import { patchNewsSkeleton } from './event-calendar-skeleton.mjs?v=20261205.teyvat-relic-hero';
const key = 'leyra.events.server';
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const localDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });
const shortDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });
const sections = [
  { title: 'Event Wishes', kind: 'banner', state: 'live', empty: 'No active banners in the verified schedule.' },
  { title: 'Ongoing events', kind: 'event', state: 'live', empty: 'No ongoing events in the verified schedule.' },
  { title: 'Coming up', state: 'upcoming', empty: 'No upcoming dates confirmed in this calendar.' },
];
const sortByTarget = (a, b) => (a.timing.target ?? Infinity) - (b.timing.target ?? Infinity);
const timerHTML = (entry, { state, target, deadline = target, label }) => {
  if (state === 'archived') return `<div class="calendar-deadline calendar-archived-date"><span>Event period</span><strong>${esc(entry.dates)}</strong></div>`;
  if (state === 'waiting') return '<p class="calendar-window">Waiting for the next round<small>New dates are not confirmed for this server yet.</small></p>';
  if (target === null) return `<p class="calendar-window">${esc(entry.window)}<small>See the official notice for details.</small></p>`;
  return `<div class="calendar-deadline"><span>${label ?? (state === 'live' ? 'Ends in' : 'Starts in')}</span>
      <span class="calendar-countdown" data-calendar-target="${target}">${timerParts(target)}</span>
      <time datetime="${new Date(deadline).toISOString()}">${esc(localDate.format(deadline))}</time></div>`;
};
function timerParts(target, now = Date.now()) {
  const values = timeLeft(target, now);
  const words = ['days','hours','minutes','seconds'];
  return values.map((value, i) => `<span><b data-calendar-unit="${i}">${String(value).padStart(2, '0')}</b><small aria-label="${words[i]}">${words[i][0]}</small></span>`).join('');
}
function eventMedia(entry) {
  if (entry.kind !== 'event' && !entry.cover) return '';
  return `<div class="calendar-event-media" aria-hidden="true">
    <span>✦</span>${entry.cover ? `<img src="${esc(entry.cover)}" alt="" width="800" height="320"
      loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">` : ''}
    ${entry.patchArt ? '<span class="calendar-media-note">Patch artwork</span>' : ''}
  </div>`;
}
export function wishRosterHTML(roster, weapons = false, rarityLabel = '') {
  return `<ul class="calendar-wish-roster ${weapons ? 'calendar-wish-weapons' : 'calendar-wish-characters'}" data-wish-count="${roster.length}" aria-label="${rarityLabel || (weapons ? 'Featured weapons' : 'Featured characters')}">${roster.map(({id,name,rarity,icon})=>{
    const hasId = /^\d{1,10}(?:-\d{1,10})?$/.test(id ?? '');
    const tag = hasId ? 'a' : 'span';
    const href = hasId ? ` href="#${weapons ? 'weapons/' : 'characters/c-'}${esc(id)}" data-event-wish-id="${esc(id)}" data-event-wish-category="${weapons ? 'weapons' : 'characters'}" aria-label="Open ${esc(name)} in Database${rarity ? ', ' + rarity + ' stars' : ''}"` : '';
    return `<li><${tag} class="calendar-wish-character" data-rarity="${rarity}" ${hasId ? '' : `title="${esc(name)}"`}${href}>
      <span class="calendar-wish-portrait" aria-hidden="true"><span class="calendar-wish-initial">${esc(name.slice(0,1))}</span>
        ${icon ? `<img src="${esc(icon)}" width="64" height="64" loading="lazy" decoding="async" alt="" referrerpolicy="no-referrer" draggable="false">` : ''}
        ${rarity ? `<span class="calendar-wish-rarity">${rarity}★</span>` : ''}</span>
      <span class="calendar-wish-name">${esc(name)}</span>
    </${tag}></li>`;
  }).join('')}</ul>`;
}
function bannerRosterHTML(entry) {
  const weapons = entry.tag === 'Weapon wish';
  const roster = weapons ? entry.weapons : entry.characters;
  if (entry.tag === 'Character wish' || weapons) {
    const kind = weapons ? 'weapons' : 'characters';
    const featured = roster?.filter(member => member.rarity === 5);
    const supporting = roster?.filter(member => member.rarity !== 5);
    if (featured?.length && supporting?.length) {
      return `<div class="calendar-wish-tiered">
        <div class="calendar-wish-tier calendar-wish-tier--featured">${wishRosterHTML(featured, weapons, 'Featured 5-star ' + kind)}</div>
        <div class="calendar-wish-tier calendar-wish-tier--supporting">${wishRosterHTML(supporting, weapons, 'Other featured ' + kind)}</div>
      </div>`;
    }
  }
  return (entry.characters?.length ? wishRosterHTML(entry.characters) : '') +
    (entry.weapons?.length ? wishRosterHTML(entry.weapons, true) : '');
}
function card(entry, timing) {
  const heading = timing.state === 'archived' ? 'h4' : 'h3';
  const roster = bannerRosterHTML(entry);
  const chronicled = entry.kind === 'banner' && entry.tag === 'Chronicled Wish';
  return `<article class="calendar-card calendar-${esc(entry.tone)}${entry.artwork && !entry.cover ? ' calendar-card-with-art' : ''}${entry.kind === 'event' || entry.cover ? ' calendar-event-card' : ''}${entry.kind === 'banner' ? ' calendar-wish-card' : ''}${chronicled ? ' calendar-wish-chronicled' : ''}">
    ${eventMedia(entry)}
    ${entry.artwork && !entry.cover ? `<img class="calendar-card-art" src="${esc(entry.artwork)}" alt="" width="96" height="96" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">` : ''}
    <div class="calendar-card-copy"><div class="calendar-kicker">${esc(entry.tag)}${entry.version ? ` <span>· ${esc(entry.version)} ${esc(entry.phase)}</span>` : ''}${entry.asiaOnly ? ' <span>· Asia schedule</span>' : ''}</div>
    <${heading}>${esc(entry.title)}</${heading}>
    ${entry.subtitle ? `<p>${esc(entry.subtitle)}</p>` : entry.tag === 'Weapon wish' && entry.weapons?.length ? '<p>Featured weapons</p>' : ''}
    ${roster || (entry.featured ? `<ul aria-label="Featured" class="calendar-featured">${entry.featured.map(name => `<li>${esc(name)}</li>`).join('')}</ul>` : '')}
    </div><span class="calendar-card-mark" aria-hidden="true">${esc(entry.mark ?? '✧')}</span>
    <div class="calendar-card-foot">${timerHTML(entry, timing)}
    <a class="calendar-source" href="${esc(entry.source)}" target="_blank" rel="noopener noreferrer" aria-label="${entry.asiaOnly ? 'Genshin notices' : 'Official notice'}: ${esc(entry.title)}">${entry.asiaOnly ? 'Genshin notices' : 'Official notice'} <span aria-hidden="true">↗</span></a></div>
  </article>`;
}

const endgameCovers = {
  abyss: ['spiral-abyss',640,360],
  theater: ['imaginarium-theater',960,540],
  stygian: ['stygian-onslaught',960,540],
};
function endgameCover(id) {
  const [file,width,height] = endgameCovers[id];
  return `<img src="assets/event-art/${file}.webp" width="${width}" height="${height}" alt="" draggable="false" decoding="async">`;
}
function endgameHTML(modes) {
  return `<section class="calendar-section" aria-labelledby="calendar-endgame-title">
    <h2 id="calendar-endgame-title">Endgame</h2>
    <div class="calendar-grid calendar-endgame-grid">${modes.map(({id,title,tone,summary,fallback,entry,timing}) =>
      `<article class="calendar-card calendar-${tone} calendar-endgame-card" data-endgame="${id}">
        <div class="calendar-endgame-top">
        <div class="calendar-endgame-media" aria-hidden="true">${endgameCover(id)}</div>
        <div class="calendar-endgame-copy">
          <span class="calendar-endgame-icon" aria-hidden="true"><img src="assets/event-art/${endgameCovers[id][0]}-emblem.webp" width="128" height="128" alt="" draggable="false" decoding="async"></span>
          <div><span class="calendar-endgame-eyebrow">${id === 'stygian' ? 'Limited rotation' : 'Monthly reset'}</span><h3>${title}</h3><p>${summary}${entry?.asiaOnly ? ' <small>· Asia schedule</small>' : ''}</p></div>
        </div>
        </div>
        <div class="calendar-card-foot">
          ${timing ? timerHTML(entry ?? {},timing) : `<div class="calendar-deadline"><span>${fallback.label}</span></div>`}
        </div>
      </article>`).join('')}</div>
  </section>`;
}

function newsCard(entry, featured = false) {
  return `<article class="calendar-news-card${featured ? ' calendar-news-featured' : ''}">
    <a class="calendar-news-link" href="${esc(entry.url)}" target="_blank" rel="noopener noreferrer">
      <div class="calendar-event-media calendar-news-media" aria-hidden="true">
        <span>✦</span>${entry.cover ? `<img src="${esc(entry.cover)}" alt="" width="800" height="450"
          loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">` : ''}
      </div>
      <div class="calendar-news-copy">
        <span class="calendar-kicker">${esc(entry.kind)}</span>
        <h4>${esc(entry.name.replace(/\s*\|\s*Genshin Impact$/i,''))}</h4>
        <div class="calendar-news-meta"><time datetime="${new Date(entry.date).toISOString()}">${esc(shortDate.format(entry.date))}</time>
          <span class="calendar-news-open">Official post <span aria-hidden="true">↗</span></span></div>
      </div>
    </a>
  </article>`;
}
function newsGroup(group,index) {
  const available = group.entries;
  const preferred = index === 0 ? 'Patch notes' : 'Trailer';
  const lead = available.find(entry=>entry.kind===preferred && entry.cover) ??
    available.find(entry=>entry.cover) ?? available[0];
  const rest = available.filter(entry=>entry !== lead);
  return `<section class="calendar-news-group${index ? ' calendar-news-next' : ''}" aria-labelledby="patch-news-group-${index}">
    <header class="calendar-news-group-title"><h3 id="patch-news-group-${index}">${group.title}</h3>
      <span class="calendar-kicker">${group.version ? 'VERSION ' + esc(group.version) : 'NOT ANNOUNCED'}</span></header>
    ${lead ? newsCard(lead,true) + (rest.length ? `<div class="calendar-news-grid">${rest.map(entry=>newsCard(entry)).join('')}</div>` : '') :
     '<p class="calendar-empty">No official posts in this feed yet.</p>'}
  </section>`;
}

export function showEventCalendar(root, isCurrent) {
  if (!isCurrent()) return;
  const detectedServer = browserCalendarServer();
  let serverChoice = 'auto';
  let server = detectedServer;
  let storage;
  try {
    storage = window.localStorage;
    const saved = storage.getItem(key);
    if (Object.hasOwn(servers, saved)) { serverChoice = saved; server = saved; }
  } catch { /* The calendar works without storage. */ }
  root.innerHTML = `<div class="calendar-page">
  <div class="calendar-switch" role="group" aria-label="Calendar view">
    <button type="button" aria-pressed="true" data-calendar-view="current">Current events</button>
    <button type="button" aria-pressed="false" data-calendar-view="archive">Archive</button>
    <button type="button" aria-pressed="false" data-calendar-view="news">Patch news</button>
  </div>
  <header class="calendar-hero">
      ${eventHeroArtwork}
    <div><p class="calendar-kicker">TEYVAT CALENDAR</p><h1>Events &amp; Banners</h1>
    <p>See what’s running, what’s next, and how long you have left.</p></div>
    <label class="calendar-server">Game server <select>
     <option value="auto"${serverChoice === 'auto' ? ' selected' : ''}>Automatic · ${esc(servers[detectedServer].name)}</option>
     ${Object.entries(servers).map(([id, region]) => `<option value="${id}"${serverChoice === id ? ' selected' : ''}>${esc(region.name)} · ${region.zone}</option>`).join('')}
    </select></label>
  </header>
  <div data-calendar-list></div><footer class="calendar-note">
    <p data-calendar-sync role="status">Checking for updates…</p>
  </footer></div>`;
  const page = root.querySelector('.calendar-page');
  const list = page.querySelector('[data-calendar-list]');
  const syncStatus = page.querySelector('[data-calendar-sync]');
  const disconnectWishPreview = connectEventWishPreview(page);
  let feed = readCalendarCache(storage);
  list.addEventListener('load', event => {
    if (event.target.matches?.('.calendar-event-media img, .calendar-wish-portrait img')) event.target.classList.add('is-loaded');
  }, true);
  let view = 'current';
  let archiveVersion = '';
  let news = readPatchNews(storage);
  let newsSettled = Boolean(news);
  let newsRequest;
  let nextNewsRefresh = news ? news.savedAt + patchNewsTtl : 0;
  let request;
  let nextRefreshAt = feed ? feed.cachedAt + refreshMs : 0;
  let next = Infinity;
  function paint(now) {
    const entries = calendarEntriesForServer(feed?.entries ?? [], server, now);
    next = Infinity;
    for (const {entry, timing} of entries) {
      if (timing.state === 'upcoming' || timing.state === 'live' && timing.target !== null) next = Math.min(next, timing.target);
      if (entry.window && timing.state === 'live') {
        const phase = entries.find(item => item.entry.id === 'zibai');
        if (phase?.timing.state === 'live') next = Math.min(next, phase.timing.target);
      }
    }
    const version = entries.filter(({entry,timing}) => entry.kind === 'banner' && entry.version && timing.state === 'live')
      .map(({entry})=>entry.version).sort(compareVersions).at(-1) ?? '7.2';
    if (view === 'archive') {
      const archive = buildArchives(version,now,server,stamp=>shortDate.format(stamp));
      const group = archive.find(item=>item.version === archiveVersion) ?? archive[0];
      archiveVersion = group?.version ?? '';
      const patchCover = {
        '7.0':'https://upload-os-bbs.hoyolab.com/upload/2026/08/11/0/bce0963941ee2f288f37d8153053d04c_6055301608089306545.jpeg',
        '7.1':'https://upload-os-bbs.hoyolab.com/upload/2026/09/22/0/769afb257533e1e3fc075b3262ba0623_8479938435863502783.jpeg',
        '7.2':'https://upload-os-bbs.hoyolab.com/upload/2026/11/03/0/4fb6643771f39afd98e992be24db7c2a_1890517915922016676.jpeg',
      }[archiveVersion];
      list.innerHTML = `<section class="calendar-section" aria-labelledby="calendar-archive-title">
        <h2 id="calendar-archive-title">Event archive</h2>
        <p class="calendar-intro">Selected events from the previous two patches.</p>
        ${group ? `<div class="calendar-archive-versions" role="group" aria-label="Archived version">
          ${archive.map(item=>`<button type="button" aria-pressed="${item === group}" data-archive-version="${esc(item.version)}">${esc(item.version)}</button>`).join('')}
        </div><section class="calendar-archive-patch" aria-labelledby="archive-version-${esc(group.version)}">
          <div class="calendar-archive-heading"><span class="calendar-kicker">VERSION ${esc(group.version)}</span>
            <h3 id="archive-version-${esc(group.version)}">${esc(group.title)}</h3></div>
          ${group.entries.length ? `<div class="calendar-grid">${group.entries.map(([title,dates,url,subtitle,cover], index) =>
            card({ kind:'event', tag:'Ended', title, dates, source:url, subtitle,
              cover:cover || patchCover, patchArt:!cover && Boolean(patchCover),
              tone:['gold','mint','blue','rose'][index%4] },{ state:'archived' })).join('')}</div>` :
            '<p class="calendar-empty">No archived events for this patch yet.</p>'}
        </section>` : '<p class="calendar-empty">No archived events for the previous two patches yet.</p>'}</section>`;
      return;
    }
    if (view === 'news') {
      list.innerHTML = `<section class="calendar-section" aria-labelledby="calendar-news-title">
        <h2 id="calendar-news-title">Patch news</h2>
        <p class="calendar-intro">Official previews, trailers and update notes. New posts appear as the feed updates.</p>
        ${newsSettled ? `<div class="calendar-news-columns">${groupNews(news?.rows,version,now).map(newsGroup).join('')}</div>` : patchNewsSkeleton()}</section>`;
      return;
    }
    const endgame = endgameSchedule(entries, server, now);
    for (const mode of endgame) if (mode.timing) next = Math.min(next,mode.timing.target);
    list.innerHTML = endgameHTML(endgame) + sections.map((section, i) => {
      const shown = entries.filter(({entry, timing}) => !endgameMode(entry) && calendarVisibleOnServer(entry, server) && (timing.state === section.state || section.title === 'Ongoing events' && timing.state === 'waiting') && (!section.kind || section.kind === entry.kind))
        .sort(sortByTarget);
      return `<section class="calendar-section" aria-labelledby="calendar-section-${i}">
        <h2 id="calendar-section-${i}">${section.title}</h2>
         ${shown.length ? `<div class="calendar-grid${section.kind === 'banner' ? ' calendar-wish-grid' : ''}"${section.kind === 'banner' ? ` data-banner-count="${shown.length}"` : ''}>${shown.map(({entry,timing}) => card(entry,timing)).join('')}</div>` :
          `<p class="calendar-empty">${section.empty}</p>`}</section>`;
    }).join('');
  }
  page.querySelector('select').addEventListener('change', event => {
    const value = event.currentTarget.value;
    if (value !== 'auto' && !Object.hasOwn(servers, value)) return;
    serverChoice = value;
    server = value === 'auto' ? detectedServer : value;
    try { if (value === 'auto') storage?.removeItem(key); else storage?.setItem(key, value); } catch { /* Storage is optional. */ }
    paint(Date.now());
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('button[data-archive-version]');
    if (!button || view !== 'archive' || archiveVersion === button.dataset.archiveVersion) return;
    archiveVersion = button.dataset.archiveVersion;
    paint(Date.now());
    list.querySelector('[data-archive-version][aria-pressed="true"]')?.focus({preventScroll:true});
  });
  page.querySelector('.calendar-switch').addEventListener('click', event => {
    const button = event.target.closest('button[data-calendar-view]');
    if (!button || button.dataset.calendarView === view) return;
    view = button.dataset.calendarView;
    for (const other of page.querySelectorAll('button[data-calendar-view]'))
      other.setAttribute('aria-pressed',String(other === button));
    paint(Date.now());
    if (view === 'news' && Date.now() >= nextNewsRefresh) void refreshNews();
  });
  const cleanUp = () => {
    clearInterval(clock);
    disconnectWishPreview();
    request?.abort();
    newsRequest?.abort();
    window.removeEventListener('leyra:routechange', cleanUp);
    document.removeEventListener('visibilitychange', tick);
  };
  function tick() {
    if (!isCurrent() || !page.isConnected) return cleanUp();
    if (document.hidden) return;
    const now = Date.now();
    if (now >= next) paint(now);
    if (now >= nextRefreshAt) void refresh();
    if (view === 'news' && now >= nextNewsRefresh) void refreshNews();
    for (const timer of list.querySelectorAll('[data-calendar-target]')) {
      const values = timeLeft(Number(timer.dataset.calendarTarget), now);
      for (const unit of timer.querySelectorAll('[data-calendar-unit]')) {
        const value = String(values[Number(unit.dataset.calendarUnit)]).padStart(2, '0');
        if (unit.textContent !== value) unit.textContent = value;
      }
    }
  }
  function setStatus(state) {
    syncStatus.textContent = state === 'live' ? `Calendar synced · ${localDate.format(feed.cachedAt)}` :
      feed ? `Feed unavailable · showing last sync from ${localDate.format(feed.cachedAt)}` :
      `Feed unavailable · showing official dates checked ${calendarVerified}`;
  }
  async function refresh() {
    if (request || !isCurrent()) return;
    const controller = new AbortController();
    request = controller;
    nextRefreshAt = Date.now() + refreshMs;
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const updated = await fetchCalendar(storage, controller.signal);
      if (!isCurrent() || !page.isConnected) return;
      feed = updated;
      setStatus('live');
      paint(Date.now());
    } catch {
      if (isCurrent() && page.isConnected) setStatus('fallback');
    } finally { clearTimeout(timeout); request = undefined; }
  }
  async function refreshNews() {
    if (newsRequest || !isCurrent()) return;
    const controller = new AbortController();
    newsRequest = controller;
    nextNewsRefresh = Date.now() + patchNewsTtl;
    const timeout = setTimeout(()=>controller.abort(),9000);
    try {
      const updated = await fetchPatchNews(storage, controller.signal, news);
      if (!isCurrent() || !page.isConnected) return;
      news = updated;
    } catch { /* Last known official notices remain visible. */ }
    finally {
      clearTimeout(timeout);
      newsRequest = undefined;
      if (isCurrent() && page.isConnected) {
        newsSettled = true;
        if (view === 'news') paint(Date.now());
      }
    }
  }
  paint(Date.now());
  if (nextRefreshAt <= Date.now()) void refresh();
  else setStatus('live');
  const clock = setInterval(tick, 1000);
  window.addEventListener('leyra:routechange', cleanUp);
  document.addEventListener('visibilitychange', tick);
}
