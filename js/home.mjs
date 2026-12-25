import { motionPreference, userReducedMotion } from './motion-preference.mjs?v=20261205.reduce-motion';
import { release } from './data.mjs?v=20261206.release-v2';
import { escapeText as e } from './views.mjs?v=20261225.build-comparison';
import { icon } from './icons.mjs?v=20261224.standard-color';

import { connectHomeWishes } from './home-wishes.mjs?v=20261207.build-card-release';
import { connectHomeLive } from './home-live.mjs?v=20261225.build-comparison';
import { tierTeaser } from './home-tier.mjs?v=20261225.build-comparison';

export const elements = ['Pyro','Hydro','Dendro','Electro','Anemo','Cryo','Geo'];
// Home header: Wish artwork in front of a soft backdrop: the Archons with their home region,
// further characters with their own in-game namecard.
// `face` is the horizontal position of the face in the artwork, `zoom` the artwork height in hero heights.
const scenes = [
  { id:'mondstadt', size:[1208,919], face:.36, zoom:1.24 },
  { id:'liyue', size:[959,915], face:.68, zoom:1.24 },
  { id:'inazuma', size:[1269,696], face:.48, zoom:1.06 },
  { id:'sumeru', size:[1057,917], face:.44, zoom:1.2 },
  { id:'fontaine', size:[930,920], face:.58, zoom:1.24 },
  { id:'natlan', size:[1276,719], face:.40, zoom:1.08 },
  { id:'snezhnaya', size:[741,652], face:.65, zoom:1.1 },
  { id:'hu-tao', namecard:true, size:[1280,880], face:.27, zoom:1.2 },
  { id:'neuvillette', namecard:true, size:[1163,920], face:.42, zoom:1.22 },
  { id:'kazuha', namecard:true, size:[1269,907], face:.35, zoom:1.2 },
  { id:'yae-miko', namecard:true, size:[1275,659], face:.57, zoom:1.08 },
  { id:'skirk', namecard:true, size:[1280,836], face:.27, zoom:1.18 },
  { id:'lauma', namecard:true, size:[1280,830], face:.5, zoom:1.16 },
  { id:'navia', namecard:true, size:[876,920], face:.38, zoom:1.22 },
  { id:'columbina', namecard:true, size:[1266,662], face:.42, zoom:1.34 },
];
const sceneInterval = 6000;
const sceneArt = ({ id, namecard, size:[width,height], face, zoom }) => `<div class="home-scene-back"><img class="home-scene-region${namecard ? ' home-scene-namecard' : ''}" src="assets/home/${namecard ? 'namecards/' + id : 'official-' + id + '-800'}.webp" width="${namecard ? 840 : 800}" height="${namecard ? 400 : 450}" draggable="false" alt="" decoding="async"></div>
  <img class="home-scene-character" src="assets/home/hero/${id}.webp" srcset="assets/home/hero/${id}-480.webp ${Math.round(width * 480 / height)}w, assets/home/hero/${id}.webp ${width}w" sizes="(max-width:768px) 420px, 900px" width="${width}" height="${height}" style="--face:${face};--zoom:${zoom}" draggable="false" alt="" fetchpriority="high" decoding="async">`;
// Small copies of the menu art (shown at 56px or less).
const thumb = art => art.endsWith('.webp') ? `assets/home/thumbs/${art.split('/').pop()}` : art;
const date = value => new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value));
// Explore: one lead tile with artwork, then the tools grouped by purpose.
// Showcases (UID search in the hero), Tier List and Guides already have their own place on Home.
// Leaderboards tile: Anastasya in front of Snezhnaya. The button link covers the whole tile.
const leaderboardTile = () => `<section class="home-boards" aria-labelledby="home-boards-title">
    <img class="home-boards-scene" src="assets/home/official-snezhnaya-800.webp" alt="" loading="lazy" decoding="async" draggable="false">
    <img class="home-boards-art" src="assets/home/hero/snezhnaya.webp" srcset="assets/home/hero/snezhnaya-480.webp 546w, assets/home/hero/snezhnaya.webp 741w" sizes="(max-width:600px) 330px, 620px" width="741" height="652" alt="" loading="lazy" decoding="async" draggable="false">
    <h3 id="home-boards-title">Leaderboards</h3>
    <p>See who has the best artifacts for each character.</p>
    <a class="home-boards-cta" href="#build-score">View all Leaderboards <span aria-hidden="true">→</span></a>
  </section>`;
const exploreGroups = [
  ['Database', 'database', [
    ['Characters', 'Talents and ascension', '#characters', 'assets/database-category/traveler.webp'],
    ['Weapons', 'Stats and refinements', '#weapons', 'assets/database-category/aquila-favonia.webp'],
    ['Artifacts', 'Set bonuses', '#artifacts', 'assets/database-category/harmonic-whimsy.webp'],
  ]],
  ['Your progress', 'progress', [
    ['Wish Tracker', 'Pity and history', '#tools/wish', 'assets/currency-icons/wishes/intertwined-fate.webp'],
    ['Calculator', 'Levels and materials', '#tools/calculator', 'assets/planner-materials/UI_ItemIcon_113093.webp'],
    ['Achievements', 'Track completion', '#achievements', 'assets/achievement-icons/UI_AchievementIcon_O001.webp'],
    ['Collection', 'What you own', '#my-collection', 'assets/database-rotation/nahida-icon.webp', 'assets/database-rotation/furina-icon.webp', 'assets/database-rotation/mavuika-icon.webp'],
  ]],
];
const exploreIcon = art => `<img src="${thumb(art)}" alt="" width="44" height="44" loading="lazy" decoding="async" draggable="false">`;
// Several pictures are shown as a small overlapping group.
const exploreItem = ([title, description, href, ...arts]) => `<li><a class="home-explore-item" href="${href}">
  ${arts.length > 1 ? `<span class="home-explore-group-art">${arts.map(exploreIcon).join('')}</span>` : exploreIcon(arts[0])}
  <span><strong>${title}</strong><small>${description}</small></span>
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
      <header class="home-editorial-heading"><p class="home-eyebrow gold-label">Explore Leyra</p><h2 id="home-toolkit-title">Everything in one place</h2></header>
      <nav class="home-explore" aria-labelledby="home-toolkit-title">
        ${leaderboardTile()}
        ${exploreGroups.map(([title, key, items]) => `<div class="home-explore-group home-explore-${key}"><h3>${title}</h3><ul role="list">${items.map(exploreItem).join('')}</ul></div>`).join('')}
      </nav>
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
  const motion = motionPreference;
  let current = panel.querySelector('.home-scene');
  // The first scene is part of the page template; the others come in a new order on every visit.
  const order = scenes.slice(1);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.unshift(scenes[0]);
  let picked = 0, request = 0, timer;
  let connected = true;
  // Leyra's own Reduce motion setting stops the artwork. With only the device setting on,
  // the scenes still change, as a plain fade without movement.
  const stopped = () => userReducedMotion();

  function schedule() {
    clearTimeout(timer);
    if (!connected || stopped() || document.hidden) return;
    timer = setTimeout(() => {
      // Keep still while someone types their UID.
      if (document.activeElement?.matches('input') && hero.contains(document.activeElement)) return schedule();
      void select((picked + 1) % order.length);
    }, sceneInterval);
  }
  async function select(index) {
    clearTimeout(timer);
    const token = ++request;
    const scene = order[index];
    const next = document.createElement('div');
    next.className = 'home-scene';
    next.dataset.landscape = scene.id;
    next.innerHTML = sceneArt(scene);
    try {
      await Promise.all([...next.querySelectorAll('img')].map(img => img.decode()));
      if (!connected || request !== token || stopped() || document.hidden) return;
      const previous = current;
      panel.append(next);
      current = next;
      picked = index;
      hero.dataset.scene = scene.id;
      // The regions cross-fade; the characters take turns, so two of them are never blended together.
      const shift = motion.matches ? 0 : 1;
      const part = (scene, name) => scene.querySelector('.home-scene-' + name);
      part(previous,'character').animate([{opacity:1,translate:'0 0'},{opacity:0,translate:`${-18 * shift}px 0`}],{duration:420,easing:'ease-in',fill:'forwards'});
      part(next,'character').animate([{opacity:0,translate:`${26 * shift}px 0`},{opacity:1,translate:'0 0'}],{duration:800,delay:360,easing:'cubic-bezier(.22,.7,.25,1)',fill:'backwards'});
      const fade = part(next,'back').animate([{opacity:0},{opacity:1}],{duration:1100,easing:'ease-in-out'});
      void fade.finished.then(()=>previous.remove(),()=>previous.remove());
    } catch { /* Leave the last successful scene visible. */ }
    finally { if (connected && request === token) schedule(); }
  }
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',schedule);
  schedule();
  return () => {
    connected = false;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange',schedule);
    motion.removeEventListener('change',schedule);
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
