import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { servers } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { calendarEntriesForServer, calendarVisibleOnServer, fetchCalendar, readCalendarCache, refreshMs } from './event-calendar-feed.mjs?v=20261205.reward-event-art';
import { browserCalendarServer } from './event-calendar-server.mjs?v=20261205.events-auto-server';

const interval = 5000;
// Official Genshin character-site artwork. Other banners retain their feed portrait.
const localArt = new Map([
  ['10000126','zibai'],
  ['10000130','linnea'],
]);
function wishArtwork(lead) {
  const name = localArt.get(lead.id);
  return name ? new URL(`../assets/home/${name}-artwork.webp`,import.meta.url).href : '';
}

export function currentWishLeads(remote, server, now) {
  const seen = new Set();
  return calendarEntriesForServer(remote, server, now).flatMap(({entry,timing}) => {
    if (timing.state !== 'live' || entry.kind !== 'banner' ||
        entry.tag !== 'Character wish' || !calendarVisibleOnServer(entry,server)) return [];
    const lead = entry.characters?.find(character => character.rarity === 5 && character.icon);
    const key = lead?.id || lead?.name;
    if (!key || seen.has(key)) return [];
    seen.add(key);
    return [lead];
  }).slice(0,2);
}

export function connectHomeWishes(tile) {
  let storage, savedServer;
  try {
    storage = window.localStorage;
    savedServer = storage.getItem('leyra.events.server');
  } catch {}
  const server = Object.hasOwn(servers,savedServer) ? savedServer : browserCalendarServer();
  const art = tile.querySelector('.home-wish-art');
  const toggle = tile.querySelector('.home-wish-pause');
  const assistive = tile.querySelector('.home-wish-accessible');
  const motion = motionPreference;
  const signal = new AbortController();
  const decoded = new Map();
  let feed = readCalendarCache(storage);
  let live = [], key = null, selection = 0, renderId = 0;
  let rotation, refresh, request;
  let paused = false, visible = !('IntersectionObserver' in window);

  function pauseState() {
    toggle.hidden = motion.matches || art.hidden || live.length < 2;
    toggle.querySelector('path').setAttribute('d', paused ? 'm5 3.8 7 4.2-7 4.2Z' : 'M5 4v8m6-8v8');
    toggle.title = paused ? 'Play banner rotation' : 'Pause banner rotation';
    toggle.setAttribute('aria-label',toggle.title);
  }
  function schedule() {
    clearInterval(rotation);
    if (!paused && !motion.matches && visible && !document.hidden && live.length === 2) {
      rotation = setInterval(() => display(1-selection,true), interval);
    }
  }
  function display(index, animate = false) {
    selection = index;
    art.classList.toggle('home-wish-crossfade',animate && !motion.matches);
    const portraits = art.querySelector('.home-wish-portraits').children;
    for (let i=0; i<portraits.length; i++) {
      portraits[i].classList.toggle('is-current',i===index);
    }
  }
  function loadImage(src, official) {
    if (!decoded.has(src)) {
      const image = new Image();
      image.alt = '';
      image.draggable = false;
      image.decoding = 'async';
      image.referrerPolicy = 'no-referrer';
      if (official) {
        image.dataset.official = official;
        // 600px copy for phones and normal screens; the 1000px original for sharp displays.
        image.sizes = '(max-width: 760px) 55vw, 540px';
        image.srcset = `${src.replace('-artwork.webp','-artwork-600.webp')} 600w, ${src} 1000w`;
      }
      image.src = src;
      decoded.set(src,image.decode().then(() => image).catch(() => {
        decoded.delete(src);
        return null;
      }));
    }
    return decoded.get(src);
  }
  async function render() {
    const leads = currentWishLeads(feed?.entries ?? [],server,Date.now());
    const nextKey = JSON.stringify(leads.map(({name,icon}) => [name,icon]));
    if (nextKey === key) return;
    key = nextKey;
    const token = ++renderId;
    live = [];
    schedule();
    art.hidden = toggle.hidden = true;
    assistive.textContent = '';
    if (!leads.length || !visible) {
      if (!visible) key = null;
      return;
    }
    const ready = await Promise.all(leads.map(async lead => {
      const official = wishArtwork(lead);
      const artwork = official && await loadImage(official,localArt.get(lead.id));
      return {lead,image:artwork || await loadImage(lead.icon)};
    }));
    if (signal.signal.aborted || token !== renderId) return;
    const available = ready.filter(item => item.image);
    if (available.length < leads.length) key = null;
    if (!available.length) return;
    live = available.map(item=>item.lead);
    art.querySelector('.home-wish-portraits').replaceChildren(...available.map(item=>item.image));
    assistive.textContent = 'Current featured characters: ' + live.map(item=>item.name).join(', ') + '.';
    art.hidden = false;
    display(0);
    pauseState();
    schedule();
  }
  let nextFetch = feed ? feed.cachedAt + refreshMs : 0;
  function refreshCalendar() {
    if (!visible || document.hidden) return;
    void render();
    if (request || Date.now() < nextFetch) return;
    nextFetch = Date.now() + refreshMs;
    request = fetchCalendar(storage,signal.signal).then(result => {
      if (signal.signal.aborted) return;
      feed = result;
      void render();
    }).catch(()=>{}).finally(()=>{ request = null; });
  }
  const observer = visible ? null : new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
    refreshCalendar();
  });
  observer?.observe(tile);
  toggle.addEventListener('click',() => {
    if (motion.matches) return;
    paused = !paused;
    pauseState();
    schedule();
  },{signal:signal.signal});
  motion.addEventListener('change',() => {
    if (motion.matches) art.classList.remove('home-wish-crossfade');
    pauseState();
    schedule();
  },{signal:signal.signal});
  document.addEventListener('visibilitychange',() => {
    schedule();
    refreshCalendar();
  },{signal:signal.signal});
  refreshCalendar();
  refresh = setInterval(refreshCalendar,60_000);
  return () => {
    signal.abort();
    observer?.disconnect();
    clearInterval(rotation);
    clearInterval(refresh);
  };
}
