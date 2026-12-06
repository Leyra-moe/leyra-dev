import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { release } from './data.mjs?v=20261205.alpha-031';
import { escapeText as e } from './views.mjs?v=20261206.improvements';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';

import { connectHomeWishes } from './home-wishes.mjs?v=20261205.reduce-motion';
import { connectHomeLive } from './home-live.mjs?v=20261206.home-live';

export const elements = ['Pyro','Hydro','Dendro','Electro','Anemo','Cryo','Geo'];
const landscapes = [
  { id:'mondstadt', name:'Mondstadt' },
  { id:'liyue', name:'Liyue' },
  { id:'inazuma', name:'Inazuma' },
  { id:'sumeru', name:'Sumeru' },
  { id:'fontaine', name:'Fontaine' },
  { id:'natlan', name:'Natlan' },
  { id:'snezhnaya', name:'Snezhnaya' },
];
const landscapesFor = artwork => artwork === 'illustrated' ? landscapes.slice(0,3) : landscapes;
const landscapeInterval = 3000;
const landscapeSrc = (scene, style) => style === 'illustrated'
  ? `assets/home/leyra-${scene.id}.svg` : `assets/home/official-${scene.id}.webp`;
const date = value => new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value));
// Genshin-style item cards: rarity background, game art, cream name strip.
const toolkit = [
  ['Showcases', 'Public profiles and builds', '#players', 5, 'assets/database-rotation/nahida-icon.webp'],
  ['Leaderboards', 'Best artifact builds', '#build-score', 5, 'assets/event-art/hero-crown.webp'],
  ['Tier List', 'Characters and teams', '#tier-list', 4, 'assets/event-art/spiral-abyss-emblem.webp'],
  ['Characters', 'Talents and ascension', '#characters', 5, 'assets/database-category/traveler.webp'],
  ['Weapons', 'Stats and refinements', '#weapons', 5, 'assets/database-category/aquila-favonia.webp'],
  ['Artifacts', 'Set bonuses', '#artifacts', 4, 'assets/database-category/harmonic-whimsy.webp'],
  ['Achievements', 'Track completion', '#achievements', 4, 'assets/achievement-icons/UI_AchievementIcon_O001.webp'],
  ['Wish Counter', 'Pity and history', '#tools/wish', 5, 'assets/currency-icons/wishes/intertwined-fate.webp'],
  ['Calculator', 'Levels and materials', '#tools/calculator', 4, 'assets/home/progress/heros-wit.webp'],
  ['Collection', 'Characters and weapons', '#my-collection', 3, 'assets/home/progress/collection-chest.webp'],
];
const toolCard = ([title, description, href, rarity, art]) => `<li><a class="home-tool" href="${href}">
  <span class="gi-card gi-card--${rarity}"><span class="gi-card-art"><img src="${art}" alt="" width="64" height="64" decoding="async" draggable="false"></span><span class="gi-card-name">${title}</span></span>
  <span class="home-tool-copy"><strong>${title}</strong><span>${description}</span></span>
</a></li>`;
const eyebrow = (art, text) => `<p class="home-eyebrow"><img src="${art}" alt="" width="18" height="18" draggable="false">${text}</p>`;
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
  ['assets/achievement-icons/UI_AchievementIcon_O001.webp', 'Track Achievements', 'Mark achievements as complete and keep track of your progress.', null],
  ['assets/currency-icons/core/primogem.webp', 'Link your UID', 'Connect your Genshin UID and get a verified badge.', 'verification'],
  ['assets/database-rotation/nahida-icon.webp', 'Customize your profile', 'Pick the builds you want to show on your profile.', 'profiles'],
];

export function home({ enabled, signedIn = false }) {
  const artwork = new URLSearchParams(location.search).get('hero') === 'illustrated' ? 'illustrated' : 'official';
  const scenes = landscapesFor(artwork);
  const [imageWidth, imageHeight] = artwork === 'official' ? [1440,810] : [1200,620];
  const account = signedIn ? [] : accountFeatures.filter(([, , ,flag])=>!flag||enabled(flag));
  return `<div class="leyra-home">
    <section class="home-hero" aria-labelledby="home-title" data-scene="mondstadt" data-artwork="${artwork}">
      <div class="home-landscape" aria-hidden="true">
        <img src="${landscapeSrc(landscapes[0],artwork)}" width="${imageWidth}" height="${imageHeight}" data-landscape="mondstadt" draggable="false" alt="" fetchpriority="high" decoding="async">
      </div>
      <div class="home-landscape-controls" role="group" aria-label="Teyvat landscapes">
        <span class="home-landscape-location" aria-hidden="true"><span>TEYVAT</span><strong data-scene-name>Mondstadt</strong></span>
        <div class="home-scene-dots">${scenes.map(({name},i)=>`<button class="home-scene-dot" type="button" aria-label="Show ${name}" aria-pressed="${i===0}" data-scene-index="${i}"></button>`).join('')}</div>
        <button class="home-scene-pause" type="button" aria-label="Pause artwork" title="Pause artwork"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M5 4v8m6-8v8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"/></svg></button>
      </div>
      <div class="home-hero-copy">
        <h1 id="home-title">Beyond your <em>build.</em></h1>
        <p class="home-hero-intro">Discover, showcase and explore your Genshin Impact builds.</p>
        <form class="hero-search" id="home-search">
          <label class="input-wrap">${icon('search')}<span class="sr-only">Genshin UID</span><input name="uid" inputmode="numeric" pattern="[0-9]{9,10}" maxlength="10" autocomplete="off" placeholder="Enter your Genshin UID…" title="A Genshin UID has 9 or 10 digits" required></label>
          <button class="button primary" type="submit">Search</button>
        </form>
        <p class="home-import-status" role="status"></p>
        ${signedIn ? `<p class="home-hero-hint"><a href="#myprofile">Open my profile <span aria-hidden="true">→</span></a></p>`
          : `<p class="home-hero-hint" data-home-example hidden>No UID at hand? <a href="#players">View an example profile <span aria-hidden="true">→</span></a></p>`}
      </div>
    </section>
    <section class="home-live" aria-labelledby="home-live-title">
      <header class="home-editorial-heading">${eyebrow('assets/currency-icons/core/primogem.webp','Live in Teyvat')}<h2 id="home-live-title">Happening now</h2></header>
      <div class="home-entry-grid">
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
    <section class="home-top-builds" aria-labelledby="home-builds-title">
      <header class="home-directory-head"><div>${eyebrow('assets/event-art/hero-crown.webp','Leaderboards')}<h2 id="home-builds-title">Top builds</h2></div>
        <a class="home-text-link" href="#build-score">All leaderboards <span aria-hidden="true">→</span></a></header>
      <ul class="home-build-list" role="list" data-home-builds>${placeholders(3,'home-build-placeholder')}</ul>
    </section>
    <section class="home-recent" aria-labelledby="home-recent-title">
      <header class="home-directory-head"><div>${eyebrow('assets/icons/profile/Icon_Profile_Achievement.webp','Showcases')}<h2 id="home-recent-title">Recently updated</h2></div>
        <a class="home-text-link" href="#players">Browse showcases <span aria-hidden="true">→</span></a></header>
      <ul class="home-showcase-list" role="list" data-home-showcases>${placeholders(6,'home-showcase-placeholder')}</ul>
    </section>
    <section class="home-toolkit" aria-labelledby="home-toolkit-title">
      <header class="home-editorial-heading">${eyebrow('assets/currency-icons/shop/masterless-starglitter.webp','Explore Leyra')}<h2 id="home-toolkit-title">Everything in one place</h2></header>
      <ul class="home-tool-grid" role="list">${toolkit.map(toolCard).join('')}</ul>
    </section>
    ${account.length ? `<section class="home-account-band" aria-labelledby="home-account-title">
        <div class="home-account-lead">${eyebrow('assets/leyra.svg','Leyra Accounts')}<h2 id="home-account-title">Make Leyra yours</h2>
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
  const scenes = landscapesFor(hero.dataset.artwork);
  const panel = hero.querySelector('.home-landscape');
  const controls = hero.querySelector('.home-landscape-controls');
  const dots = [...controls.querySelectorAll('[data-scene-index]')];
  const toggle = controls.querySelector('.home-scene-pause');
  const label = controls.querySelector('[data-scene-name]');
  const motion = motionPreference;
  let current = panel.querySelector('img');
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
    }, landscapeInterval);
  }
  async function select(index, manual = false) {
    clearTimeout(timer);
    target = index;
    const token = ++request;
    if (picked === index) { schedule(); return; }
    const scene = scenes[index];
    const next = new Image();
    next.dataset.landscape = scene.id;
    next.alt = '';
    next.draggable = false;
    next.decoding = 'async';
    next.src = landscapeSrc(scene,hero.dataset.artwork);
    try {
      await next.decode();
      if (!connected || request !== token || (!manual && (stopped() || document.hidden))) return;
      const previous = current;
      panel.append(next);
      current = next;
      picked = index;
      hero.dataset.scene = scene.id;
      label.textContent = scene.name;
      dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===index)));
      if (motion.matches) previous.remove();
      else {
        const fade = next.animate([{opacity:0},{opacity:1}],{duration:540,easing:'ease-in-out'});
        void fade.finished.then(()=>previous.remove(),()=>previous.remove());
      }
    } catch { /* Leave the last successful landscape visible. */ }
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
