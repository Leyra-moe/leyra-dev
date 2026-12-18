// Live homepage sections: banner countdown, events ending soon, top builds and recent showcases.
import { servers, timeLeft } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { calendarEntriesForServer, calendarVisibleOnServer, readCalendarCache } from './event-calendar-feed.mjs?v=20261205.reward-event-art';
import { browserCalendarServer } from './event-calendar-server.mjs?v=20261205.events-auto-server';
import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';

const remoteImage = value => typeof value === 'string' && /^https:\/\/[\w.-]+\.(?:hoyoverse|mihoyo|hoyolab)\.com\/[^\s"'<>]+$/.test(value) ? value : '';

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

// Event covers are large remote banners shown tiny; fetch them only after the
// page has loaded so they don't compete with the hero image and stylesheets.
let pageLoaded = document.readyState === 'complete';
if (!pageLoaded) addEventListener('load', () => setTimeout(() => {
  pageLoaded = true;
  document.querySelectorAll('img[data-defer-src]').forEach(img => { img.src = img.dataset.deferSrc; img.removeAttribute('data-defer-src'); });
}, 300), { once:true });

// Small local copies of HoYoverse event banners, made by the event-covers workflow.
// A cover without a local copy yet falls back to the original banner.
const missingCovers = new Set();
const localCover = url => {
  const match = /^https:\/\/sdk\.hoyoverse\.com\/upload\/ann\/[\w/.-]*?([\w.-]+)\.(?:png|webp|jpe?g)$/i.exec(url || '');
  const local = match && new URL(`../assets/event-covers/${match[1]}.webp`, import.meta.url).href;
  return local && !missingCovers.has(local) ? local : '';
};
window.leyraCoverFallback = img => {
  img.onerror = null;
  missingCovers.add(img.src);
  const remote = img.dataset.coverSrc;
  img.removeAttribute('data-cover-src');
  if (pageLoaded) img.src = remote;
  else { img.removeAttribute('src'); img.dataset.deferSrc = remote; }
};
const coverImage = cover => {
  const local = localCover(cover);
  const source = local ? `src="${e(local)}" data-cover-src="${e(cover)}" onerror="leyraCoverFallback(this)"`
    : `${pageLoaded ? 'src' : 'data-defer-src'}="${e(cover)}"`;
  return `<img ${source} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">`;
};

const eventRow = ({entry,timing}, now) => {
  const cover = remoteImage(entry.cover) || (entry.cover?.startsWith?.(location.origin) ? entry.cover : '');
  const starting = timing.state === 'upcoming';
  return `<li><a class="home-event-row" href="#events">
    <span class="home-event-cover">${cover ? coverImage(cover) : ''}</span>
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

// Example profile for guests: the most complete recently updated showcase.
async function connectExample(root, {api, active, include}) {
  const example = root.querySelector('[data-home-example]');
  if (!example) return;
  try {
    const { rows = [] } = await api('players', { query: '', sort: 'updated', offset: 0 });
    if (!active()) return;
    const sample = rows.filter(row => row?.id && include(row)).sort((a,b) => (b.buildCount ?? 0) - (a.buildCount ?? 0))[0];
    if (!sample) return;
    example.querySelector('a').href = '#players/' + encodeURIComponent(sample.id);
    example.hidden = false;
  } catch { /* The hint stays hidden. */ }
}

export function connectHomeLive(root, {api, active, include = () => true}) {
  const controller = new AbortController();
  const isActive = () => active() && !controller.signal.aborted;
  connectCalendar(root, controller.signal);
  void connectExample(root, {api, active:isActive, include});
  return () => controller.abort();
}
