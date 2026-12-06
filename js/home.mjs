import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { release } from './data.mjs?v=20261205.alpha-031';
import { escapeText as e } from './views.mjs?v=20261206.directory-achievements-live';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';

import { connectHomeWishes } from './home-wishes.mjs?v=20261205.reduce-motion';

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
const exploreLinks = [
  ['nav-portrait', 'Showcases', 'Browse public player profiles and character builds.', '#players', 'mint'],
  ['nav-tiers', 'Tier List', 'Explore character and team rankings by role.', '#tier-list', 'rose'],
  ['nav-podium', 'Leaderboards', 'Compare artifact builds for individual characters.', '#build-score', 'gold'],
];
const databaseLinks = [
  ['users', 'Characters', 'Talents, constellations and ascension', '#characters', 'iris', 'assets/database-category/traveler.webp'],
  ['sword', 'Weapons', 'Stats, passives and refinement', '#weapons', 'iris', 'assets/database-category/aquila-favonia.webp'],
  ['builds', 'Artifacts', 'Set bonuses and piece details', '#artifacts', 'iris', 'assets/database-category/harmonic-whimsy.webp'],
];
const progressLinks = [
  ['nav-checklist', 'Achievement Tracker', 'Mark achievements and track completion', '#achievements', 'iris', 'assets/achievement-icons/UI_AchievementIcon_O001.webp'],
  ['spark', 'Wish Counter', 'Import and review your wish history', '#tools/wish', 'iris', 'assets/event-art/hero-fate.webp'],
  ['notes', 'Upgrade Calculator', 'Plan levels, talents and materials', '#tools/calculator', 'iris', 'assets/home/progress/heros-wit.webp'],
  ['bookmark', 'My Collection', 'Organize your characters and weapons', '#my-collection', 'iris', 'assets/home/progress/collection-chest.webp'],
];
const homeOrbit = `<svg class="home-orbit" width="420" height="300" viewBox="0 0 420 300" fill="none" aria-hidden="true">
  <g stroke="currentColor"><circle cx="238" cy="147" r="95" opacity=".25"/><circle cx="238" cy="147" r="121" stroke-dasharray="2 7" opacity=".39"/>
  <ellipse cx="238" cy="147" rx="150" ry="61" transform="rotate(-27 238 147)" opacity=".34"/>
  <path d="M238 71v152m-76-76h152m-130-54 108 108m0-108L184 201" opacity=".15"/></g>
  <path d="m238 104 11 31 32 12-32 12-11 31-12-31-31-12 31-12Z" fill="currentColor" opacity=".65"/>
  <path d="m327 62 4 11 11 4-11 4-4 11-4-11-11-4 11-4ZM132 115l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="currentColor" opacity=".63"/>
  <g fill="currentColor" opacity=".71"><circle cx="181" cy="71" r="2"/><circle cx="314" cy="192" r="3"/><circle cx="139" cy="193" r="2"/><circle cx="264" cy="224" r="2"/><circle cx="365" cy="108" r="2"/></g>
</svg>`;
const homeRow = ([glyph,title,description,href,tone='iris',art]) => `<li><a class="home-row-link home-accent-${tone}" href="${href}">
  <span class="home-tile-icon" aria-hidden="true">${art ? `<img src="${art}" width="24" height="24" alt="" decoding="async" draggable="false" style="object-fit:contain">` : icon(glyph, 20)}</span>
  <span class="home-row-copy"><strong>${title}</strong><span>${description}</span></span><svg class="home-row-arrow" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>
</a></li>`;
const directoryPanel = (key, title, caption, href, links) => `<section class="home-directory home-directory-${key}" aria-labelledby="home-${key}-title">
  <header class="home-directory-head"><div><p class="home-eyebrow">${caption}</p><h2 id="home-${key}-title">${title}</h2></div>
    <a class="home-text-link" href="${href}" aria-label="Open ${title}">View all <span aria-hidden="true">→</span></a></header>
  <ul class="home-directory-items" role="list">${links.map(homeRow).join('')}</ul>
</section>`;
const accountFeatures = [
  ['nav-checklist', 'Track Achievements', 'Mark achievements as complete and keep track of your progress.', null],
  ['notes', 'Save Builds', 'Keep snapshots of your favorite character builds.', 'saved'],
  ['shield', 'Link your UID', 'Connect your Genshin UID to your Leyra profile.', 'verification'],
  ['users', 'Customize your profile', 'Pick the builds you want to show on your profile.', 'profiles'],
];

export function home({ enabled }) {
  const artwork = new URLSearchParams(location.search).get('hero') === 'illustrated' ? 'illustrated' : 'official';
  const scenes = landscapesFor(artwork);
  const [imageWidth, imageHeight] = artwork === 'official' ? [1440,810] : [1200,620];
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
          <label class="input-wrap">${icon('search')}<span class="sr-only">Genshin UID</span><input name="uid" inputmode="numeric" pattern="[0-9]{9,10}" maxlength="10" autocomplete="off" placeholder="Enter your Genshin UID…" required></label>
          <button class="button primary" type="submit">Search</button>
        </form>
        <p class="home-import-status" role="status"></p>
      </div>
    </section>
    <section class="home-dispatch" aria-labelledby="home-explore-title">
      <header class="home-editorial-heading"><div><p class="home-eyebrow">Explore Leyra</p><h2 id="home-explore-title">Your next stop in Teyvat</h2></div></header>
      <div class="home-entry-grid">
        <div class="home-featured-tile">
        <a class="home-featured-entry" href="#events" draggable="false">
          ${homeOrbit}<div class="home-wish-art" aria-hidden="true" hidden>
            <div class="home-wish-portraits"></div>
          </div><span class="home-wish-accessible sr-only"></span><div class="home-featured-copy"><span class="home-eyebrow">Teyvat Calendar</span>
            <h3>Events &amp; Banners</h3><p>See what’s running, when Event Wishes end, and what’s coming in the next patch.</p>
            <span class="home-featured-cta">Open Events <span aria-hidden="true">→</span></span></div>
        </a>
        <button type="button" class="home-wish-pause" hidden aria-label="Pause banner rotation"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4v8m6-8v8"/></svg></button>
        </div>
        <ul class="home-route-stack" role="list">${exploreLinks.map(homeRow).join('')}</ul>
      </div>
    </section>
    <div class="home-directory-grid">
      ${directoryPanel('database', 'Database', 'Game Reference', '#database', databaseLinks)}
      ${directoryPanel('progress', 'Progress', 'Your Toolkit', '#tools', progressLinks)}
    </div>
    ${(() => {
      const account = accountFeatures.filter(([, , ,flag])=>!flag||enabled(flag));
      return account.length ? `<section class="home-account-band" aria-labelledby="home-account-title">
        <div class="home-account-lead"><p class="home-eyebrow">Leyra Accounts</p><h2 id="home-account-title">Make Leyra yours</h2></div>
        <ul role="list">${account.map(([glyph,title,description])=>
          `<li><span class="home-tile-icon" aria-hidden="true">${icon(glyph, 17)}</span><div><h3>${title}</h3><p>${description}</p></div></li>`).join('')}</ul>
      </section>` : '';
    })()}
    <section class="home-block home-updates" aria-labelledby="home-updates-title">
      <header class="home-directory-head"><div><p class="home-eyebrow">Project Notes</p><h2 id="home-updates-title">What’s New</h2></div>
        <a class="home-text-link" href="#announcements">All announcements <span aria-hidden="true">→</span></a></header>
      <div id="home-news">${announcementCard({title:release.title,version:release.version,summary:release.summary,published_at:release.date})}</div>
    </section>
  </div>`;
}

function announcementCard(entry) {
  const body = `<p class="home-news-meta"><span>v${e(entry.version)}</span><time datetime="${e(entry.published_at)}">${date(entry.published_at)}</time></p>
    <h3>${e(entry.title)}</h3><p>${e(entry.summary)}</p>`;
  return entry.id
    ? `<a class="home-news-card" href="#announcements/${encodeURIComponent(entry.id)}">${body}<span class="home-text-link">Read update →</span></a>`
    : `<article class="home-news-card">${body}</article>`;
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

export function connectHomepage(root, {api, active}) {
  const disconnectArtwork = connectHeroArtwork(root.querySelector('.home-hero'));
  const disconnectWishes = connectHomeWishes(root.querySelector('.home-featured-tile'));
  api('announcements').then(({rows})=>{
    if(active() && rows.length) root.querySelector('#home-news').innerHTML = announcementCard(rows[0]);
  }).catch(()=>{});
  return () => { disconnectArtwork(); disconnectWishes(); };
}
