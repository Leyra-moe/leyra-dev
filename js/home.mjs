import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { release } from './data.mjs?v=20261206.release-v2';
import { escapeText as e } from './views.mjs?v=20261221.moe-texts';
import { routeHref } from './routes.mjs?v=20261221.moe-texts';
import { icon } from './icons.mjs?v=20261206.release-v2';

import { connectHomeWishes } from './home-wishes.mjs?v=20261207.build-card-release';
import { connectHomeLive } from './home-live.mjs?v=20261221.moe-texts';
import { tierTeaser } from './home-tier.mjs?v=20261207.main-settings';

export const elements = ['Pyro','Hydro','Dendro','Electro','Anemo','Cryo','Geo'];
// Home header: the seven Archons with their Wish artwork in front of their softened home region.
// `face` is the horizontal position of the face in the artwork, `zoom` the artwork height in hero heights.
const scenes = [
  { id:'mondstadt', region:'Mondstadt', name:'Venti', element:'Anemo', character:'10000022', size:[1208,919], face:.36, zoom:1.24 },
  { id:'liyue', region:'Liyue', name:'Zhongli', element:'Geo', character:'10000030', size:[959,915], face:.68, zoom:1.24 },
  { id:'inazuma', region:'Inazuma', name:'Raiden Shogun', element:'Electro', character:'10000052', size:[1269,696], face:.48, zoom:1.06 },
  { id:'sumeru', region:'Sumeru', name:'Nahida', element:'Dendro', character:'10000073', size:[1057,917], face:.44, zoom:1.2 },
  { id:'fontaine', region:'Fontaine', name:'Furina', element:'Hydro', character:'10000089', size:[930,920], face:.58, zoom:1.24 },
  { id:'natlan', region:'Natlan', name:'Mavuika', element:'Pyro', character:'10000106', size:[1276,719], face:.40, zoom:1.08 },
  { id:'snezhnaya', region:'Snezhnaya', name:'Anastasya', element:'Cryo', character:'10000149', size:[741,652], face:.65, zoom:1.1 },
];
const sceneInterval = 6000;
const sceneArt = ({ id, size:[width,height], face, zoom }) => `<div class="home-scene-back"><img class="home-scene-region" src="assets/home/official-${id}-800.webp" width="800" height="450" draggable="false" alt="" decoding="async"></div>
  <img class="home-scene-character" src="assets/home/hero/${id}.webp" srcset="assets/home/hero/${id}-480.webp ${Math.round(width * 480 / height)}w, assets/home/hero/${id}.webp ${width}w" sizes="(max-width:768px) 420px, 900px" width="${width}" height="${height}" style="--face:${face};--zoom:${zoom}" draggable="false" alt="" fetchpriority="high" decoding="async">`;
// Small copies of the menu art (shown at 56px or less).
const thumb = art => art.endsWith('.webp') ? `assets/home/thumbs/${art.split('/').pop()}` : art;
const date = value => new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value));
// In-game Paimon menu: round icons with a gold ring and the name below.
const toolkit = [
  ['Showcases', 'Public profiles and builds', '#players', 'assets/database-rotation/nahida-icon.webp'],
  ['Leaderboards', 'Best artifact builds', '#build-score', 'assets/event-art/hero-crown.webp'],
  ['Tier List', 'Characters and teams', '#tier-list', 'assets/event-art/spiral-abyss-emblem.webp'],
  ['Guides', 'Builds, teams and rotations', '#guides', 'assets/home/progress/heros-wit.webp'],
  ['Characters', 'Talents and ascension', '#characters', 'assets/database-category/traveler.webp'],
  ['Weapons', 'Stats and refinements', '#weapons', 'assets/database-category/aquila-favonia.webp'],
  ['Artifacts', 'Set bonuses', '#artifacts', 'assets/database-category/harmonic-whimsy.webp'],
  ['Achievements', 'Track completion', '#achievements', 'assets/achievement-icons/UI_AchievementIcon_O001.webp'],
  ['Wish Tracker', 'Pity and history', '#tools/wish', 'assets/currency-icons/wishes/intertwined-fate.webp'],
  ['Calculator', 'Levels and materials', '#tools/calculator', 'assets/planner-materials/UI_ItemIcon_113093.webp'],
  ['Collection', 'Characters and weapons', '#my-collection', 'assets/home/progress/collection-chest.webp'],
];
const toolLink = ([title, description, href, art]) => `<li><a class="home-menu-item" href="${href}" title="${description}">
  <span class="home-menu-icon"><img src="${thumb(art)}" alt="" width="56" height="56" decoding="async" draggable="false"></span>
  <span class="home-menu-label">${title}</span>
</a></li>`;
const eyebrow = (art, text) => `<p class="home-eyebrow"><img src="${thumb(art)}" alt="" width="18" height="18" draggable="false">${text}</p>`;
const placeholders = (count, className) => Array.from({length:count}, () => `<li class="${className} skeleton-shape" aria-hidden="true"></li>`).join('');
const homeOrbit = `<svg class="home-orbit" width="420" height="300" viewBox="0 0 420 300" fill="none" aria-hidden="true">
  <g stroke="currentColor"><circle cx="238" cy="147" r="95" opacity=".25"/><circle cx="238" cy="147" r="121" stroke-dasharray="2 7" opacity=".39"/>
  <ellipse cx="238" cy="147" rx="150" ry="61" transform="rotate(-27 238 147)" opacity=".34"/>
  <path d="M238 71v152m-76-76h152m-130-54 108 108m0-108L184 201" opacity=".15"/></g>
  <path d="m238 104 11 31 32 12-32 12-11 31-12-31-31-12 31-12Z" fill="currentColor" opacity=".65"/>
  <path d="m327 62 4 11 11 4-11 4-4 11-4-11-11-4 11-4ZM132 115l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="currentColor" opacity=".63"/>
  <g fill="currentColor" opacity=".71"><circle cx="181" cy="71" r="2"/><circle cx="314" cy="192" r="3"/><circle cx="139" cy="193" r="2"/><circle cx="264" cy="224" r="2"/><circle cx="365" cy="108" r="2"/></g>
</svg>`;
const accountFeatures = [
  ['assets/achievement-icons/UI_AchievementIcon_O001.webp', 'Manage linked accounts', 'Choose a primary UID in Settings and open it directly from the account menu.', 'verification'],
  ['assets/currency-icons/core/primogem.webp', 'Link your UID', 'Connect your Genshin UID and get a verified badge.', 'verification'],
  ['assets/database-rotation/nahida-icon.webp', 'Manage your Showcase', 'Manage the Genshin Showcase that belongs to you.', 'verification'],
];

export function home({ enabled, signedIn = false }) {
  const account = signedIn ? [] : accountFeatures.filter(([, , ,flag])=>!flag||enabled(flag));
  return `<div class="leyra-home">
    <section class="home-hero" aria-labelledby="home-title" data-scene="mondstadt">
      <div class="home-landscape" aria-hidden="true"><div class="home-scene" data-landscape="mondstadt">${sceneArt(scenes[0])}</div></div>
      <div class="home-landscape-controls" role="group" aria-label="Archons of Teyvat">
        <a class="home-scene-label" href="#characters/c-${scenes[0].character}" data-scene-link><strong data-scene-name>${scenes[0].name}</strong><span data-scene-region>${scenes[0].region}</span></a>
        <div class="home-scene-dots">${scenes.map(({name,region,element},i)=>`<button class="home-scene-dot" type="button" aria-label="Show ${name}, ${region}" title="${name}" aria-pressed="${i===0}" data-scene-index="${i}"><img src="assets/home/${element.toLowerCase()}.webp" alt="" width="24" height="24" draggable="false"></button>`).join('')}</div>
        <button class="home-scene-pause" type="button" aria-label="Pause artwork" title="Pause artwork"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M5 4v8m6-8v8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"/></svg></button>
      </div>
      <div class="home-hero-copy">
        <h1 id="home-title">Beyond your <em>build.</em></h1>
        <p class="home-hero-intro">Discover, showcase and explore your Genshin Impact builds.</p>
        <form class="hero-search" id="home-search">
          <label class="input-wrap">${icon('search')}<span class="sr-only">Genshin UID</span><input name="uid" inputmode="numeric" pattern="[0-9]{9,10}" maxlength="10" autocomplete="off" placeholder="Enter your Genshin UID…" title="A Genshin UID has 9 or 10 digits" required></label>
          <button class="button primary" type="submit"><span data-nosnippet>Search</span></button>
        </form>
        <p class="home-import-status" role="status"></p>
        ${signedIn ? `<p class="home-hero-hint"><a href="#myprofile">Open my Showcase <span aria-hidden="true">→</span></a></p>`
          : `<p class="home-hero-hint" data-home-example hidden>No UID at hand? <a href="#players">View an example profile <span aria-hidden="true">→</span></a></p>`}
      </div>
    </section>
    <section data-nosnippet class="home-live" aria-labelledby="home-live-title">
      <header class="home-editorial-heading">${eyebrow('assets/currency-icons/core/primogem.webp','Live in Teyvat')}<h2 id="home-live-title">Happening now</h2></header>
      <div data-nosnippet class="home-entry-grid">
        <div class="home-featured-tile">
        <a class="home-featured-entry" href="#events" draggable="false">
          ${homeOrbit}<div class="home-wish-art" aria-hidden="true" hidden>
            <div class="home-wish-portraits"></div>
          </div><span class="home-wish-accessible sr-only"></span><div class="home-featured-copy"><span class="home-eyebrow">Teyvat Calendar</span>
            <h3>Events &amp; Banners</h3><p>See what’s running, when Event Wishes end, and what’s coming in the next patch.</p>
            <span class="home-wish-timer" data-home-wish-timer hidden><img src="assets/currency-icons/wishes/intertwined-fate.webp" alt="" width="22" height="22"><span data-label>Wishes end in</span> <strong data-time></strong></span>
            <span class="home-featured-cta">Open Events <span aria-hidden="true">→</span></span></div>
        </a>
        <button type="button" class="home-wish-pause" hidden aria-label="Pause banner rotation"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4v8m6-8v8"/></svg></button>
        </div>
        <section class="home-ending" aria-labelledby="home-ending-title">
          <header><h3 id="home-ending-title">Ending soon</h3><small data-home-events-zone></small></header>
          <ul class="home-event-list" role="list" data-home-events>${placeholders(4,'home-event-placeholder')}</ul>
          <p class="home-ending-more"><a href="#events">Full calendar <span aria-hidden="true">→</span></a></p>
        </section>
      </div>
    </section>
    ${tierTeaser()}
    <section class="home-guides" aria-labelledby="home-guides-title">
      <header class="home-directory-head"><div>${eyebrow('assets/home/progress/heros-wit.webp','Genshin Impact')}<h2 id="home-guides-title">Guides</h2></div>
        <a class="home-text-link" href="#guides">All guides <span aria-hidden="true">→</span></a></header>
      <div class="home-guide-categories">
        <a class="home-guide-category" href="#guides/characters">
          <img src="assets/home/zibai-artwork-600.webp" loading="lazy" decoding="async" alt="">
          <strong>Character Guides</strong><span>Browse characters →</span>
        </a>
        ${[['stygian-onslaught','Stygian Onslaught'],['spiral-abyss','Spiral Abyss']].map(([key,title]) => `<article class="home-guide-category">
          <img src="assets/event-art/${key}.webp" loading="lazy" decoding="async" alt="">
          <strong>${title}</strong><span>Coming soon</span>
        </article>`).join('')}
      </div>
    </section>
    <section class="home-toolkit" aria-labelledby="home-toolkit-title">
      <header class="home-editorial-heading">${eyebrow('assets/currency-icons/shop/masterless-starglitter.webp','Explore Leyra')}<h2 id="home-toolkit-title">Everything in one place</h2></header>
      <nav class="home-menu" aria-labelledby="home-toolkit-title"><ul role="list">${toolkit.map(toolLink).join('')}</ul></nav>
    </section>
    ${account.length ? `<section class="home-account-band" aria-labelledby="home-account-title">
        <div class="home-account-lead">${eyebrow('assets/leyra.svg','Leyra Accounts')}<h2 id="home-account-title">Claim your Showcase</h2><p>Browse and use the tools without an account. Sign in to link your Genshin UID.</p>
          <button class="button primary home-sign-in" type="button" data-home-sign-in>Sign in with Discord</button></div>
        <ul role="list">${account.map(([art,title,description])=>
          `<li><span class="home-account-icon" aria-hidden="true"><img src="${art}" alt="" width="30" height="30"></span><div><h3>${title}</h3><p>${description}</p></div></li>`).join('')}</ul>
      </section>` : ''}
    <section class="home-block home-updates" aria-labelledby="home-updates-title">
      <header class="home-directory-head"><div><p class="home-eyebrow">Project Notes</p><h2 id="home-updates-title">What’s New</h2></div>
        <a class="home-text-link" href="#announcements">All announcements <span aria-hidden="true">→</span></a></header>
      <div id="home-news">${announcementCard(releaseEntry)}</div>
    </section>
  </div>`;
}

const releaseEntry = {title:release.title,version:release.version,summary:release.summary,published_at:release.date};
// The newest of the built-in release note and the latest published announcement.
export function newestAnnouncement(rows) {
  const latest = rows?.[0];
  if (!latest) return releaseEntry;
  return Date.parse(latest.published_at) >= Date.parse(releaseEntry.published_at) ? latest : releaseEntry;
}

function announcementCard(entry) {
  const body = `<p class="home-news-meta"><span>v${e(entry.version)}</span><time datetime="${e(entry.published_at)}">${date(entry.published_at)}</time></p>
    <h3>${e(entry.title)}</h3><p>${e(entry.summary)}</p>`;
  return entry.id
    ? `<a class="home-news-card" href="#announcements/${encodeURIComponent(entry.id)}">${body}<span class="home-text-link">Read update →</span></a>`
    : `<a class="home-news-card" href="#announcements">${body}<span class="home-text-link">All announcements →</span></a>`;
}

export function announcementPage(entry) {
  return `<section class="panel details prose"><p class="home-news-meta">v${e(entry.version)} · ${date(entry.published_at)}</p><h1>${e(entry.title)}</h1>
    <p>${e(entry.summary)}</p><p class="announcement-body">${e(entry.body)}</p><a href="#announcements">All announcements</a></section>`;
}

export function announcementList({ rows, hasMore }, offset) {
  return `<div class="page-heading"><h1>Announcements</h1></div><div class="home-announcement-list">
    ${rows.length ? rows.map(announcementCard).join('') : '<p>No published announcements yet.</p>'}
    <nav class="actions" aria-label="Announcements pages">${offset ? `<a class="button" href="#announcements?offset=${offset-20}">Previous</a>` : ''}
    ${hasMore ? `<a class="button" href="#announcements?offset=${offset+20}">Next</a>` : ''}</nav></div>`;
}

function connectHeroArtwork(hero) {
  const panel = hero.querySelector('.home-landscape');
  const controls = hero.querySelector('.home-landscape-controls');
  const dots = [...controls.querySelectorAll('[data-scene-index]')];
  const toggle = controls.querySelector('.home-scene-pause');
  const link = controls.querySelector('[data-scene-link]');
  const motion = motionPreference;
  let current = panel.querySelector('.home-scene');
  let picked = 0, target = 0, request = 0, timer;
  let paused = false, connected = true;
  const stopped = () => paused || motion.matches;

  function updateToggle() {
    toggle.hidden = motion.matches;
    const text = stopped() ? 'Play artwork' : 'Pause artwork';
    toggle.setAttribute('aria-label',text);
    toggle.title = text;
    toggle.querySelector('path').setAttribute('d', paused ? 'm5 3.8 7 4.2-7 4.2Z' : 'M5 4v8m6-8v8');
  }
  function schedule() {
    clearTimeout(timer);
    if (!connected || stopped() || document.hidden) return;
    timer = setTimeout(() => {
      if (document.activeElement !== toggle && hero.contains(document.activeElement)) return schedule();
      void select((target + 1) % scenes.length);
    }, sceneInterval);
  }
  async function select(index, manual = false) {
    clearTimeout(timer);
    target = index;
    const token = ++request;
    if (picked === index) { schedule(); return; }
    const scene = scenes[index];
    const next = document.createElement('div');
    next.className = 'home-scene';
    next.dataset.landscape = scene.id;
    next.innerHTML = sceneArt(scene);
    try {
      await Promise.all([...next.querySelectorAll('img')].map(img => img.decode()));
      if (!connected || request !== token || (!manual && (stopped() || document.hidden))) return;
      const previous = current;
      panel.append(next);
      current = next;
      picked = index;
      hero.dataset.scene = scene.id;
      link.href = routeHref('#characters/c-' + scene.character);
      link.querySelector('[data-scene-name]').textContent = scene.name;
      link.querySelector('[data-scene-region]').textContent = scene.region;
      dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===index)));
      if (motion.matches) previous.remove();
      else {
        // The regions cross-fade; the characters take turns, so two of them are never blended together.
        const part = (scene, name) => scene.querySelector('.home-scene-' + name);
        part(previous,'character').animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'-18px 0'}],{duration:420,easing:'ease-in',fill:'forwards'});
        part(next,'character').animate([{opacity:0,translate:'26px 0'},{opacity:1,translate:'0 0'}],{duration:800,delay:360,easing:'cubic-bezier(.22,.7,.25,1)',fill:'backwards'});
        const fade = part(next,'back').animate([{opacity:0},{opacity:1}],{duration:1100,easing:'ease-in-out'});
        void fade.finished.then(()=>previous.remove(),()=>previous.remove());
      }
    } catch { /* Leave the last successful scene visible. */ }
    finally { if (connected && request === token) schedule(); }
  }
  const onDot = event => {
    const dot = event.target.closest('[data-scene-index]');
    if (dot) void select(Number(dot.dataset.sceneIndex),true);
  };
  const onToggle = () => {
    if (motion.matches) return;
    paused = !paused;
    updateToggle();
    schedule();
  };
  const onMotion = () => {
    updateToggle();
    schedule();
  };
  controls.addEventListener('click',onDot);
  toggle.addEventListener('click',onToggle);
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',onMotion);
  updateToggle();
  schedule();
  return () => {
    connected = false;
    clearTimeout(timer);
    controls.removeEventListener('click',onDot);
    toggle.removeEventListener('click',onToggle);
    document.removeEventListener('visibilitychange',schedule);
    motion.removeEventListener('change',onMotion);
  };
}

export function connectHomepage(root, {api, active, include, signIn}) {
  const disconnectArtwork = connectHeroArtwork(root.querySelector('.home-hero'));
  const disconnectWishes = connectHomeWishes(root.querySelector('.home-featured-tile'));
  const disconnectLive = connectHomeLive(root, {api, active, include});
  root.querySelector('[data-home-sign-in]')?.addEventListener('click', () => signIn?.());
  api('announcements').then(({rows})=>{
    if(active()) root.querySelector('#home-news').innerHTML = announcementCard(newestAnnouncement(rows));
  }).catch(()=>{});
  return () => { disconnectArtwork(); disconnectWishes(); disconnectLive(); };
}
