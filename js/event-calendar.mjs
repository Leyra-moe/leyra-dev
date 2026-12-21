import { databaseCategoryHero } from './database-category-hero.mjs?v=20261221.dev-wish-tracker';
import { eventHeroArtwork } from './event-calendar-hero.mjs?v=20261205.teyvat-relic-hero';
import { endgameMode, endgameSchedule } from './event-endgame.mjs?v=20261205.reward-event-art';
import { connectEventWishPreview } from './event-wish-preview.mjs?v=20261219.leyra-dev';
import { calendarVerified, servers, timeLeft } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { calendarVisibleOnServer, calendarEntriesForServer, fetchCalendar, readCalendarCache, refreshMs } from './event-calendar-feed.mjs?v=20261205.reward-event-art';
import { archiveCoverPath, archivePatchCovers, buildArchives, compareVersions, fetchArchiveHistory } from './event-calendar-archive.mjs?v=20261220.moe-host';
import { fetchPatchNews, groupNews, patchNewsTtl, readPatchNews } from './event-patch-news.mjs?v=20261208.public-skeleton-parity';
import { browserCalendarServer } from './event-calendar-server.mjs?v=20261205.events-auto-server';
import { patchNewsSkeleton } from './event-calendar-skeleton.mjs?v=20261208.public-skeleton-parity';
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
const doneKey = 'leyra.events.done';
const dayMs = 86400000;
// Checked-off events stay in this browser only.
function readDone(storage) {
  try {
    const saved = JSON.parse(storage?.getItem(doneKey) ?? '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}
function writeDone(storage, done, now = Date.now()) {
  // Forget entries a week after the event ended.
  for (const [id, until] of Object.entries(done)) if (!Number.isFinite(until) || until + 7 * dayMs < now) delete done[id];
  try { storage?.setItem(doneKey, JSON.stringify(done)); } catch { /* Optional. */ }
}
const icsStamp = time => new Date(time).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsText = value => String(value ?? '').replace(/[\\;,]/g, char => '\\' + char).replace(/\n/g, '\\n');
export function eventIcs(entry, timing, now = Date.now()) {
  const start = timing.state === 'upcoming' ? timing.target : (timing.deadline ?? timing.target) - 3600000;
  const end = timing.state === 'upcoming' ? timing.target + 3600000 : timing.deadline ?? timing.target;
  const title = (timing.state === 'upcoming' ? 'Starts: ' : 'Ends: ') + entry.title;
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Leyra//Teyvat Calendar//EN','BEGIN:VEVENT',
    `UID:${icsText(entry.id ?? entry.title)}-${end}@leyra`,`DTSTAMP:${icsStamp(now)}`,`DTSTART:${icsStamp(start)}`,`DTEND:${icsStamp(end)}`,
    `SUMMARY:${icsText('Genshin · ' + title)}`,`DESCRIPTION:${icsText(entry.subtitle ?? entry.tag ?? '')}`,
    ...(entry.source ? [`URL:${icsText(entry.source)}`] : []),
    'BEGIN:VALARM','TRIGGER:-PT12H','ACTION:DISPLAY',`DESCRIPTION:${icsText(title)}`,'END:VALARM',
    'END:VEVENT','END:VCALENDAR'].join('\r\n');
}
// Daily reset is 04:00 server time; the weekly reset is Monday 04:00.
export function resetTimes(server, now = Date.now()) {
  const offset = (servers[server] ?? servers.europe).offset * 3600000;
  const local = new Date(now + offset);
  let daily = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 4) - offset;
  if (daily <= now) daily += dayMs;
  const dayIndex = (new Date(daily + offset).getUTCDay() + 6) % 7;
  const weekly = daily + ((7 - dayIndex) % 7) * dayMs;
  return { daily, weekly };
}
const compactLeft = (target, now) => {
  const [d, h, m] = timeLeft(target, now);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
};
const timerHTML = (entry, { state, target, deadline = target, label }) => {
  if (state === 'archived') return `<div class="calendar-deadline calendar-archived-date"><span>Event period</span><strong>${esc(entry.dates)}</strong></div>`;
  if (state === 'waiting') return '<p class="calendar-window">Waiting for the next round<small>New dates are not confirmed for this server yet.</small></p>';
  if (target === null) return `<p class="calendar-window">${esc(entry.window)}<small>See the official notice for details.</small></p>`;
  return `<div class="calendar-deadline"><span>${label ?? (state === 'live' ? 'Ends in' : 'Starts in')}</span>
      <span class="calendar-countdown" data-calendar-target="${target}">${timerParts(target)}</span>
      <time datetime="${new Date(deadline).toISOString()}">${esc(localDate.format(deadline))}</time></div>`;
};
function timerParts(target, now = Date.now()) {
  const values = timeLeft(target, now).slice(0, 3);
  const words = ['days','hours','minutes'];
  return values.map((value, i) => `<span><b data-calendar-unit="${i}">${String(value).padStart(2, '0')}</b><small aria-label="${words[i]}">${words[i][0]}</small></span>`).join('');
}
// Events page cards use the 720 px local copy made by the asset sync; the original banner is the fallback.
const coverPattern = /^https:\/\/sdk\.hoyoverse\.com\/upload\/ann\/[\w/.-]*?([\w.-]+)\.(?:png|webp|jpe?g)$/i;
function coverSource(url, archiveVersion) {
  const archivePath = archiveCoverPath(archiveVersion, url);
  if (archivePath) {
    const local = new URL('../' + archivePath, import.meta.url);
    // Scheduled commits can reach GitHub before GitHub Pages republishes.
    const raw = ['leyra-moe.github.io', 'leyra-org.github.io'].includes(local.hostname) ?
      'https://raw.githubusercontent.com/Leyra-moe/leyra-dev/main/' + archivePath : '';
    return `src="${esc(local.href)}" data-archive-raw="${esc(raw)}" data-cover-src="${esc(url)}"
      onerror="if(this.dataset.archiveRaw){this.src=this.dataset.archiveRaw;this.dataset.archiveRaw=''}else{this.onerror=null;this.src=this.dataset.coverSrc}"`;
  }
  const name = coverPattern.exec(url ?? '')?.[1];
  if (!name) return `src="${esc(url)}"`;
  const local = new URL(`../assets/event-covers/${name}-720.webp`, import.meta.url).href;
  return `src="${esc(local)}" data-cover-src="${esc(url)}" onerror="this.onerror=null;this.src=this.dataset.coverSrc"`;
}
function eventMedia(entry, featured = '') {
  if (entry.kind !== 'event' && !entry.cover && !featured) return '';
  return `<div class="calendar-event-media"${featured ? '' : ' aria-hidden="true"'}>
    <span aria-hidden="true">✦</span>${entry.cover ? `<img ${coverSource(entry.cover, entry.archiveVersion)} alt="" width="800" height="320"
      loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">` : ''}
    ${entry.patchArt ? '<span class="calendar-media-note">Patch artwork</span>' : ''}
    ${featured}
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
const isLimitedWish = entry => entry.tag === 'Character wish' || entry.tag === 'Weapon wish';
const featuredWishItems = entry => (entry.tag === 'Weapon wish' ? entry.weapons : entry.characters) ?? [];

function featuredWishLinks(entry) {
  if (!isLimitedWish(entry)) return '';
  const weapons = entry.tag === 'Weapon wish';
  const category = weapons ? 'weapons' : 'characters';
  const featured = featuredWishItems(entry).filter(member => member.rarity === 5);
  if (!featured.length) return '';
  return `<div class="calendar-wish-featured-links" role="group" aria-label="Featured 5-star ${category}">${featured.map(({id,name})=>{
    const hasId = /^\d{1,10}(?:-\d{1,10})?$/.test(id ?? '');
    const tag = hasId ? 'a' : 'div';
    const link = hasId ? ` href="#${weapons ? 'weapons/' : 'characters/c-'}${esc(id)}" data-event-wish-id="${esc(id)}" data-event-wish-category="${category}" aria-label="Open ${esc(name)} in Database, 5 stars"` : '';
    return `<${tag} class="calendar-wish-featured-link" data-rarity="5"${link}><i aria-hidden="true">5★</i><span class="calendar-wish-name">${esc(name)}</span>${hasId ? '<i aria-hidden="true">↗</i>' : ''}</${tag}>`;
  }).join('')}</div>`;
}

function bannerRosterHTML(entry) {
  if (isLimitedWish(entry)) {
    const weapons = entry.tag === 'Weapon wish';
    const supporting = featuredWishItems(entry).filter(member => member.rarity === 4);
    return supporting.length ? `<div class="calendar-wish-tiered"><div class="calendar-wish-tier calendar-wish-tier--supporting">${wishRosterHTML(supporting, weapons, 'Featured 4-star ' + (weapons ? 'weapons' : 'characters'))}</div></div>` : '';
  }
  return (entry.characters?.length ? wishRosterHTML(entry.characters) : '') +
    (entry.weapons?.length ? wishRosterHTML(entry.weapons, true) : '');
}
export function eventCardHTML(entry, timing, { done = false, now = Date.now() } = {}) {
  const heading = timing.state === 'archived' ? 'h4' : 'h3';
  const timed = ['live','upcoming'].includes(timing.state) && timing.target;
  const urgent = timing.state === 'live' && timing.target && timing.target - now < dayMs;
  const checkable = entry.kind === 'event' && timing.state === 'live' && entry.id;
  const roster = bannerRosterHTML(entry);
  const chronicled = entry.kind === 'banner' && entry.tag === 'Chronicled Wish';
  return `<article class="calendar-card calendar-${esc(entry.tone)}${urgent ? ' calendar-card--urgent' : ''}${done ? ' calendar-card--done' : ''}${entry.artwork && !entry.cover ? ' calendar-card-with-art' : ''}${entry.kind === 'event' || entry.cover ? ' calendar-event-card' : ''}${entry.kind === 'banner' ? ' calendar-wish-card' : ''}${chronicled ? ' calendar-wish-chronicled' : ''}"${timed ? ` data-calendar-ends="${timing.target}" data-calendar-state="${timing.state}"` : ''}>
    ${eventMedia(entry, featuredWishLinks(entry))}
    ${entry.artwork && !entry.cover ? `<img class="calendar-card-art" src="${esc(entry.artwork)}" alt="" width="96" height="96" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">` : ''}
    <div class="calendar-card-copy"><div class="calendar-kicker">${urgent ? '<b class="calendar-urgent-badge">Ends today</b> ' : ''}${done ? '<b class="calendar-done-badge">✓ Done</b> ' : ''}${esc(entry.tag)}${entry.version ? ` <span>· ${esc(entry.version)} ${esc(entry.phase)}</span>` : ''}${entry.asiaOnly ? ' <span>· Asia schedule</span>' : ''}</div>
    <${heading}>${esc(entry.title)}</${heading}>
    ${entry.subtitle ? `<p>${esc(entry.subtitle)}</p>` : entry.tag === 'Weapon wish' && entry.weapons?.length ? '<p>Featured weapons</p>' : ''}
    ${roster || (!isLimitedWish(entry) && entry.featured ? `<ul aria-label="Featured" class="calendar-featured">${entry.featured.map(name => `<li>${esc(name)}</li>`).join('')}</ul>` : '')}
    </div><span class="calendar-card-mark" aria-hidden="true">${esc(entry.mark ?? '✧')}</span>
    <div class="calendar-card-foot">${timerHTML(entry, timing)}
    <div class="calendar-card-actions">
      ${checkable ? `<button type="button" class="calendar-action" data-calendar-done="${esc(entry.id)}" data-calendar-until="${timing.target ?? ''}" aria-pressed="${done}">${done ? '✓ Done' : 'Mark done'}</button>` : ''}
      ${timed ? `<button type="button" class="calendar-action" data-calendar-ics="${esc(entry.id ?? entry.title)}" aria-label="Add ${esc(entry.title)} to your calendar">+ Calendar</button>` : ''}
      <a class="calendar-source" href="${esc(entry.source)}" target="_blank" rel="noopener noreferrer" aria-label="${entry.asiaOnly ? 'Genshin notices' : 'Official notice'}: ${esc(entry.title)}">${entry.asiaOnly ? 'Genshin notices' : 'Official notice'} <span aria-hidden="true">↗</span></a></div></div>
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
  const stories = rest.length ? `<div class="calendar-news-grid" aria-label="More official posts">${rest.map(entry=>newsCard(entry)).join('')}</div>` : '';
  return `<section class="calendar-news-group${index ? ' calendar-news-next' : ''}" aria-labelledby="patch-news-group-${index}">
    <header class="calendar-news-group-title"><h3 id="patch-news-group-${index}">${group.title}</h3>
      <span class="calendar-kicker">${group.version ? 'VERSION ' + esc(group.version) : 'NOT ANNOUNCED'}</span></header>
    ${lead ? (index ? `<div class="calendar-upcoming-layout${rest.length ? ' has-stories' : ''}">${newsCard(lead,true)}${stories}</div>` : newsCard(lead,true) + stories) :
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
    <button type="button" aria-pressed="true" data-calendar-view="current">Current</button>
    <button type="button" aria-pressed="false" data-calendar-view="upcoming">Upcoming</button>
    <button type="button" aria-pressed="false" data-calendar-view="archive">Archive</button>
    <button type="button" aria-pressed="false" data-calendar-view="news">Patch news</button>
  </div>
  ${databaseCategoryHero('events', { extra:`<div class="calendar-hero-meta"><ul class="calendar-summary" data-calendar-summary aria-live="polite"></ul><label class="calendar-server calendar-server--inline"><span>Game server</span> <select>
     <option value="auto"${serverChoice === 'auto' ? ' selected' : ''}>Automatic · ${esc(servers[detectedServer].name)}</option>
     ${Object.entries(servers).map(([id, region]) => `<option value="${id}"${serverChoice === id ? ' selected' : ''}>${esc(region.name)} · ${region.zone}</option>`).join('')}
    </select></label></div>` })}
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
  let archiveVersion = '', history = [], archiveRequest, archiveLoaded = false, archiveError = false;
  let done = readDone(storage);
  let eventFilter = 'all';
  let rendered = new Map();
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
      const archive = buildArchives(version,now,server,stamp=>shortDate.format(stamp),history,feed?.entries ?? []);
      const group = archive.find(item=>item.version === archiveVersion) ?? archive[0];
      archiveVersion = group?.version ?? '';
      const patchCover = archivePatchCovers[archiveVersion];
      list.innerHTML = `<section class="calendar-section" aria-labelledby="calendar-archive-title">
        <h2 id="calendar-archive-title">Event archive</h2>
        <p class="calendar-intro">Finished events and Event Wishes, grouped by version. Older entries are kept as new versions arrive.</p>
        ${!archiveLoaded ? `<p class="calendar-intro" role="status">${archiveError ? 'The saved archive could not be reached. Showing available entries.' : 'Loading saved history…'}</p>` : ''}
        ${group ? `<div class="calendar-archive-versions" role="group" aria-label="Archived version">
          ${archive.map(item=>`<button type="button" aria-pressed="${item === group}" data-archive-version="${esc(item.version)}">${item.version === 'other' ? 'Other' : esc(item.version)}</button>`).join('')}
        </div><section class="calendar-archive-patch" aria-labelledby="archive-version-${esc(group.version)}">
          <div class="calendar-archive-heading"><span class="calendar-kicker">${group.version === 'other' ? 'ARCHIVE' : 'VERSION ' + esc(group.version)}</span>
            <h3 id="archive-version-${esc(group.version)}">${esc(group.title)}</h3></div>
          ${group.entries.length ? `<div class="calendar-grid">${group.entries.map(([title,dates,url,subtitle,cover,tag], index) =>
            eventCardHTML({ kind:'event', tag:tag || 'Ended', title, dates, source:url, subtitle,
              cover:cover || patchCover, archiveVersion:group.version, patchArt:!cover && Boolean(patchCover),
              tone:['gold','mint','blue','rose'][index%4] },{ state:'archived' })).join('')}</div>` :
            '<p class="calendar-empty">No archived events for this patch yet.</p>'}
        </section>` : '<p class="calendar-empty">No finished events have been recorded yet.</p>'}</section>`;
      return;
    }
    if (view === 'news' || view === 'upcoming') {
      const upcoming = view === 'upcoming';
      const index = upcoming ? 1 : 0;
      const title = upcoming ? 'Upcoming' : 'Patch news';
      const group = groupNews(news?.rows,version,now)[index];
      const intro = 'Official news and update notes for the current version.';
      list.innerHTML = `<section class="calendar-section" aria-labelledby="calendar-news-title">
        <h2 id="calendar-news-title"${upcoming ? ' class="sr-only"' : ''}>${title}</h2>${upcoming ? '' : `<p class="calendar-intro">${intro}</p>`}
        ${!newsSettled ? patchNewsSkeleton([group.title], { upcoming }) : upcoming && !group.version
          ? '<h3>Upcoming patch</h3><p class="calendar-empty">No next-version details confirmed yet. Check back after the Special Program.</p>'
          : `<div class="calendar-news-columns calendar-news-single">${newsGroup(group,index)}</div>`}</section>`;
      return;
    }
    const endgame = endgameSchedule(entries, server, now);
    for (const mode of endgame) if (mode.timing) next = Math.min(next,mode.timing.target);
    const resets = resetTimes(server, now);
    next = Math.min(next, resets.daily);
    rendered = new Map();
    const liveWishes = entries.filter(({entry,timing}) => entry.kind === 'banner' && timing.state === 'live' && timing.target && calendarVisibleOnServer(entry, server));
    const wishEnd = Math.min(...liveWishes.map(({timing}) => timing.target));
    const isWeb = entry => /web/i.test(entry.tag ?? '');
    list.innerHTML = resetsHTML(resets, wishEnd, now) + endgameHTML(endgame) + sections.map((section, i) => {
      let shown = entries.filter(({entry, timing}) => !endgameMode(entry) && calendarVisibleOnServer(entry, server) && (timing.state === section.state || section.title === 'Ongoing events' && timing.state === 'waiting') && (!section.kind || section.kind === entry.kind))
        .sort(sortByTarget);
      const ongoing = section.title === 'Ongoing events';
      if (ongoing && eventFilter !== 'all') shown = shown.filter(({entry}) => eventFilter === 'web' ? isWeb(entry) : !isWeb(entry));
      // Checked-off events move to the end.
      if (ongoing) shown.sort((a, b) => Number(Boolean(done[a.entry.id])) - Number(Boolean(done[b.entry.id])));
      for (const item of shown) rendered.set(String(item.entry.id ?? item.entry.title), item);
      const filter = ongoing ? `<div class="calendar-filter" role="group" aria-label="Event type">${[['all','All'],['game','In-game'],['web','Web events']].map(([id,label]) =>
        `<button type="button" data-calendar-filter="${id}" aria-pressed="${eventFilter === id}">${label}</button>`).join('')}</div>` : '';
      return `<section class="calendar-section" aria-labelledby="calendar-section-${i}">
        <div class="calendar-section-head"><h2 id="calendar-section-${i}">${section.title}</h2>${filter}</div>
         ${shown.length ? `<div class="calendar-grid${section.kind === 'banner' ? ' calendar-wish-grid' : ''}${section.state === 'upcoming' ? ' calendar-upcoming-grid' : ''}"${section.kind === 'banner' ? ` data-banner-count="${shown.length}"` : ''}>${shown.map(({entry,timing}) => eventCardHTML(entry,timing,{done:Boolean(done[entry.id]),now})).join('')}</div>` :
          `<p class="calendar-empty">${section.empty}</p>`}</section>`;
    }).join('');
    updateSummary(entries, now, wishEnd);
  }
  function resetsHTML({daily, weekly}, wishEnd, now) {
    const items = [
      ['Daily reset', daily, 'Commissions and daily resin goals', 'assets/currency-icons/resin/original-resin.webp'],
      ['Weekly reset', weekly, 'Weekly bosses and reputation', 'assets/currency-icons/resin/condensed-resin.webp'],
      ...(Number.isFinite(wishEnd) ? [['Next Event Wishes', wishEnd, 'Current banners end, new ones begin', 'assets/currency-icons/wishes/intertwined-fate.webp']] : []),
    ];
    return `<section class="calendar-resets" aria-label="Resets">${items.map(([title, target, text, art]) =>
      `<div class="calendar-reset"><img src="${art}" alt="" width="36" height="36" draggable="false">
        <div><span>${title}</span><strong data-calendar-compact="${target}">${compactLeft(target, now)}</strong><small>${text}</small></div></div>`).join('')}</section>`;
  }
  function updateSummary(entries, now, wishEnd) {
    const summary = page.querySelector('[data-calendar-summary]');
    if (!summary) return;
    const endingToday = entries.filter(({entry,timing}) => entry.kind === 'event' && timing.state === 'live' && timing.target && timing.target - now < dayMs && calendarVisibleOnServer(entry, server) && !done[entry.id]).length;
    const running = entries.filter(({entry,timing}) => entry.kind === 'event' && timing.state === 'live' && !endgameMode(entry) && calendarVisibleOnServer(entry, server)).length;
    summary.innerHTML = [
      endingToday ? `<li class="is-urgent">${endingToday} event${endingToday === 1 ? '' : 's'} end${endingToday === 1 ? 's' : ''} today</li>` : '',
      `<li>${running} events running</li>`,
      Number.isFinite(wishEnd) ? `<li>Wishes end in ${compactLeft(wishEnd, now)}</li>` : '',
    ].join('');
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
    const doneButton = event.target.closest('button[data-calendar-done]');
    if (doneButton) {
      const id = doneButton.dataset.calendarDone;
      if (done[id]) delete done[id]; else done[id] = Number(doneButton.dataset.calendarUntil) || Date.now();
      writeDone(storage, done);
      paint(Date.now());
      list.querySelector(`button[data-calendar-done="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
      return;
    }
    const icsButton = event.target.closest('button[data-calendar-ics]');
    if (icsButton) {
      const item = rendered.get(icsButton.dataset.calendarIcs);
      if (!item) return;
      const url = URL.createObjectURL(new Blob([eventIcs(item.entry, item.timing)], {type:'text/calendar'}));
      const link = Object.assign(document.createElement('a'), {href:url, download:`${item.entry.title.replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase() || 'genshin-event'}.ics`});
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    const filterButton = event.target.closest('button[data-calendar-filter]');
    if (filterButton) {
      eventFilter = filterButton.dataset.calendarFilter;
      paint(Date.now());
      list.querySelector(`button[data-calendar-filter="${eventFilter}"]`)?.focus({preventScroll:true});
      return;
    }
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
    if (view === 'archive' && !archiveLoaded) void loadArchive();
    if ((view === 'news' || view === 'upcoming') && Date.now() >= nextNewsRefresh) void refreshNews();
  });
  const cleanUp = () => {
    clearInterval(clock);
    disconnectWishPreview();
    request?.abort();
    newsRequest?.abort();
    archiveRequest?.abort();
    window.removeEventListener('leyra:routechange', cleanUp);
    document.removeEventListener('visibilitychange', tick);
  };
  function tick() {
    if (!isCurrent() || !page.isConnected) return cleanUp();
    if (document.hidden) return;
    const now = Date.now();
    if (now >= next) paint(now);
    if (now >= nextRefreshAt) void refresh();
    if ((view === 'news' || view === 'upcoming') && now >= nextNewsRefresh) void refreshNews();
    for (const compact of list.querySelectorAll('[data-calendar-compact]')) {
      const text = compactLeft(Number(compact.dataset.calendarCompact), now);
      if (compact.textContent !== text) compact.textContent = text;
    }
    for (const live of list.querySelectorAll('[data-calendar-state="live"]:not(.calendar-card--urgent)')) {
      if (Number(live.dataset.calendarEnds) - now < dayMs) { paint(now); break; }
    }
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
  async function loadArchive() {
    if (archiveRequest || !isCurrent()) return;
    const controller = new AbortController();
    archiveRequest = controller;
    const timeout = setTimeout(()=>controller.abort(),9000);
    try {
      history = await fetchArchiveHistory(controller.signal);
      archiveLoaded = true;
      archiveError = false;
    } catch { archiveError = true; }
    finally {
      clearTimeout(timeout);
      archiveRequest = undefined;
      if (isCurrent() && page.isConnected && view === 'archive') paint(Date.now());
    }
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
        if (view === 'news' || view === 'upcoming') paint(Date.now());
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
