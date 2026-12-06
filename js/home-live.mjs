// Live homepage sections: banner countdown, events ending soon, top builds and recent showcases.
import { servers, timeLeft } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { calendarEntriesForServer, calendarVisibleOnServer, readCalendarCache } from './event-calendar-feed.mjs?v=20261205.reward-event-art';
import { browserCalendarServer } from './event-calendar-server.mjs?v=20261205.events-auto-server';
import { escapeText as e } from './views.mjs?v=20261206.improvements';
import { regionLabel } from './regions.mjs';

const number = new Intl.NumberFormat('en-GB');
// Popular boards when the current banner characters have no entries yet.
const popularBoards = ['nahida','mavuika','kaedehara-kazuha','arlecchino','furina','skirk','neuvillette','raiden-shogun'];
const enkaImage = value => typeof value === 'string' && /^https:\/\/enka\.network\/ui\/[\w-]+\.png$/.test(value) ? value : '';
const remoteImage = value => typeof value === 'string' && /^https:\/\/[\w.-]+\.(?:hoyoverse|mihoyo|hoyolab)\.com\/[^\s"'<>]+$/.test(value) ? value : '';
const slugFor = name => String(name ?? '').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

export function countdown(target, now) {
  const [days, hours, minutes] = timeLeft(target, now);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

function calendarServer(storage) {
  let saved;
  try { saved = storage?.getItem('leyra.events.server'); } catch {}
  return Object.hasOwn(servers, saved) ? saved : browserCalendarServer();
}

// Banner end and the three events that end (or start) next on this server.
export function liveCalendar(remote, server, now) {
  const entries = calendarEntriesForServer(remote, server, now)
    .filter(({entry}) => calendarVisibleOnServer(entry, server));
  const wishes = entries.filter(({entry,timing}) => entry.kind === 'banner' && entry.tag === 'Character wish' && timing.target);
  const liveWish = wishes.filter(item => item.timing.state === 'live').sort((a,b) => a.timing.target - b.timing.target)[0];
  const nextWish = wishes.filter(item => item.timing.state === 'upcoming').sort((a,b) => a.timing.target - b.timing.target)[0];
  const events = entries.filter(({entry,timing}) => entry.kind === 'event' && timing.target && ['live','upcoming'].includes(timing.state));
  const ending = events.filter(item => item.timing.state === 'live').sort((a,b) => a.timing.target - b.timing.target);
  const starting = events.filter(item => item.timing.state === 'upcoming').sort((a,b) => a.timing.target - b.timing.target);
  const featured = wishes.filter(item => item.timing.state === 'live').map(({entry}) => entry.title);
  return { wish: liveWish ?? nextWish ?? null, featured, events: [...ending.slice(0,4), ...starting].slice(0,4) };
}

const eventRow = ({entry,timing}, now) => {
  const cover = remoteImage(entry.cover) || (entry.cover?.startsWith?.(location.origin) ? entry.cover : '');
  const starting = timing.state === 'upcoming';
  return `<li><a class="home-event-row" href="#events">
    <span class="home-event-cover">${cover ? `<img src="${e(cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">` : ''}</span>
    <span class="home-event-copy"><strong>${e(entry.title)}</strong><span>${e(entry.subtitle || entry.tag || 'Event')}</span></span>
    <span class="home-event-time${starting ? ' is-upcoming' : ''}"><small>${starting ? 'Starts in' : 'Ends in'}</small>${countdown(timing.target, now)}</span>
  </a></li>`;
};

function connectCalendar(root, signal) {
  let storage;
  try { storage = window.localStorage; } catch {}
  const server = calendarServer(storage);
  const timer = root.querySelector('[data-home-wish-timer]');
  const list = root.querySelector('[data-home-events]');
  const zone = root.querySelector('[data-home-events-zone]');
  if (zone) zone.textContent = `${servers[server].name} server times`;
  let featured = [];
  const render = () => {
    const now = Date.now();
    const live = liveCalendar(readCalendarCache(storage)?.entries ?? [], server, now);
    const { wish, events } = live;
    featured = live.featured;
    if (timer) {
      timer.hidden = !wish;
      if (wish) {
        timer.querySelector('[data-label]').textContent = wish.timing.state === 'live' ? 'Wishes end in' : 'Next Wishes in';
        timer.querySelector('[data-time]').textContent = countdown(wish.timing.target, now);
      }
    }
    if (list) list.innerHTML = events.length ? events.map(item => eventRow(item, now)).join('')
      : '<li class="home-empty">No timed events right now. <a href="#events">Open the calendar →</a></li>';
  };
  render();
  const tick = setInterval(render, 30_000);
  signal.addEventListener('abort', () => clearInterval(tick));
  return () => featured;
}

const buildCard = (row, board) => {
  const artwork = enkaImage(row.characterArtwork);
  const weapon = enkaImage(row.weaponIcon);
  const set = enkaImage(row.artifactSets?.[0]?.icon);
  const href = '#build-score?' + new URLSearchParams({character: board.character, highlight: '1'}).toString();
  return `<li><a class="home-build-card" href="${e(href)}">
    <span class="gi-card gi-card--5">
      <span class="gi-card-art">${artwork ? `<img src="${e(artwork)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">` : ''}
        <span class="home-build-rank" aria-hidden="true">#1</span>
        ${weapon ? `<img class="home-build-weapon" src="${e(weapon)}" alt="" loading="lazy" referrerpolicy="no-referrer" draggable="false">` : ''}</span>
      <span class="gi-card-name">${e(row.characterName ?? board.character)}</span>
    </span>
    <span class="home-build-copy">
      <span class="home-build-mode">${e(board.mode || 'Leaderboard')}</span>
      <strong>${e(row.playerName || 'Traveler')}</strong>
      <span class="home-build-stats">${Number.isFinite(row.cv) ? `<span><b>${row.cv.toFixed(1)}</b> CV</span>` : ''}${row.region ? `<span>${e(regionLabel(row.region))}</span>` : ''}${set ? `<img src="${e(set)}" alt="" title="Artifact set" referrerpolicy="no-referrer">` : ''}</span>
      <span class="home-build-of">Best of ${number.format(Number(row.total) || 1)} build${Number(row.total) === 1 ? '' : 's'}</span>
    </span>
  </a></li>`;
};

async function connectTopBuilds(root, {api, active, featured}) {
  const section = root.querySelector('.home-top-builds');
  const list = section?.querySelector('[data-home-builds]');
  if (!list) return;
  try {
    const { rows = [] } = await api('rankings', { operation: 'boards' });
    const firstBoard = new Map();
    for (const board of rows) if (board?.slug && board.character && !firstBoard.has(board.character)) firstBoard.set(board.character, board);
    const boards = [...firstBoard.values()];
    const bySlug = slug => boards.find(board => board.slug === slug);
    const ordered = [...new Set([
      ...featured().map(name => boards.find(board => board.character === name || board.slug === slugFor(name))),
      ...popularBoards.map(bySlug), ...boards,
    ].filter(Boolean))].slice(0, 7);
    const results = await Promise.all(ordered.map(board => api('rankings', { operation: 'board', slug: board.slug, offset: 0 })
      .then(result => result?.rows?.[0] ? [board, result.rows[0]] : null).catch(() => null)));
    if (!active()) return;
    const cards = results.filter(Boolean).slice(0, 3);
    if (!cards.length) { section.hidden = true; return; }
    list.innerHTML = cards.map(([board,row]) => buildCard(row, board)).join('');
  } catch {
    if (active()) section.hidden = true;
  }
}

const showcaseCard = player => {
  const avatar = enkaImage(player.avatar);
  const href = '#players/' + encodeURIComponent(player.id);
  const achievements = Number.isFinite(player.achievements) ? `<span class="home-showcase-ach"><img src="assets/icons/profile/Icon_Profile_Achievement.webp" alt="" width="16" height="16">${number.format(player.achievements)}<span class="sr-only"> achievements</span></span>` : '';
  return `<li><a class="home-showcase-card" href="${e(href)}">
    <span class="home-showcase-avatar">${avatar ? `<img src="${e(avatar)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">` : ''}</span>
    <span class="home-showcase-copy"><strong>${e(player.name || 'Traveler')}</strong>
      <span>${player.rank ? `AR ${e(player.rank)}` : ''}${player.region ? ` · ${e(regionLabel(player.region))}` : ''}</span>
      ${achievements}</span>
  </a></li>`;
};

async function connectRecent(root, {api, active, include}) {
  const section = root.querySelector('.home-recent');
  const list = section?.querySelector('[data-home-showcases]');
  const example = root.querySelector('[data-home-example]');
  if (!list) return;
  try {
    const { rows = [] } = await api('players', { query: '', sort: 'updated', offset: 0 });
    if (!active()) return;
    const players = rows.filter(row => row?.id && include(row)).slice(0, 6);
    if (!players.length) { section.hidden = true; return; }
    list.innerHTML = players.map(showcaseCard).join('');
    const sample = [...players].sort((a,b) => (b.buildCount ?? 0) - (a.buildCount ?? 0))[0];
    if (example && sample) {
      example.querySelector('a').href = '#players/' + encodeURIComponent(sample.id);
      example.hidden = false;
    }
  } catch {
    if (active()) section.hidden = true;
  }
}

export function connectHomeLive(root, {api, active, include = () => true}) {
  const controller = new AbortController();
  const isActive = () => active() && !controller.signal.aborted;
  const featured = connectCalendar(root, controller.signal);
  void connectTopBuilds(root, {api, active:isActive, featured});
  void connectRecent(root, {api, active:isActive, include});
  return () => controller.abort();
}
