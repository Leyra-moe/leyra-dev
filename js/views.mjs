import { sectionSwitch } from './section-switch.mjs?v=20261205.settings-switch';
import { showcaseCardLimit } from './showcase-discovery.mjs?v=20261205.showcase-discover';
import { showcaseNamecard } from './showcase-namecard.mjs?v=20261205.showcase-namecards';
import { showcaseDemoShelves } from './showcase-demo.mjs?v=20261206.dev-review';
import { showcaseEndgame } from './showcase-endgame.mjs?v=20261205.showcase-demo-shelves';
import { isLeyraUsername } from './username.mjs';
import { personalCard, characterSelector } from './personal-card.mjs?v=20261208.showcase-archive';
import { leaderboardsEnabled } from './features.mjs';
import { characterBuildScoreLink } from './build-score.mjs?v=20261207.leaderboard-start';
import { regionLabel, regions, uidRegion } from './regions.mjs';
import { isPublicId, publicUid } from './data.mjs?v=20261205.alpha-031';
import { gameImage, isGameAsset } from './game.mjs?v=20261207.tier-icons';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeText = value => String(value ?? '—').replace(/[&<>"']/g, char => entities[char]);
const date = value => value ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value)) : '—';
const timestamp = value => value ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
const url = (section, id) => isPublicId(id) ? `#${section}/${encodeURIComponent(id)}` : `#${section}`;
const empty = (glyph, title, detail) => `<div class="empty"><span class="empty-icon">${icon(glyph)}</span><strong>${title}</strong><p>${detail}</p></div>`;
const heading = (title, detail) => `<div class="page-heading"><h1>${title}</h1><p>${detail}</p></div>`;
const search = (label, placeholder) => `<label class="input-wrap">${icon('search')}<span class="sr-only">${label}</span><input name="search" type="search" placeholder="${placeholder}" autocomplete="off" spellcheck="false"></label>`;
const select = (name, label, options) => `<label class="select-label"><span>${label}</span><select name="${name}">${Object.entries(options).sort(([a], [b]) => Number(Boolean(a)) - Number(Boolean(b))).map(([value, name]) => `<option value="${value}">${name}</option>`).join('')}</select></label>`;

function image(source, className) {
  if (className === 'avatar' && typeof source === 'string' && source.endsWith('/UI_AvatarIcon_Side_Xiao.png')) source = source.replace('UI_AvatarIcon_Side_Xiao.png', 'UI_AvatarIcon_Xiao.png');
  return isGameAsset(source)
    ? `<img class="${className}" data-fallback src="${escapeText(gameImage(source))}" alt="" loading="lazy" referrerpolicy="no-referrer">`
    : `<span class="${className} image-placeholder">${icon('star')}</span>`;
}

const verifiedBadge = verified => verified ? '<span class="uid-verified" title="Verified Genshin Account" aria-label="Verified Genshin Account"><svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path fill="#c6a9ff" d="M12 1 16 4 21 5 21 10 23 12 21 15 20 20 15 21 12 23 8 20 3 19 3 14 1 12 3 8 4 3 9 3Z"/><path d="m7 12 3 3 7-7" fill="none" stroke="#241b37" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' : '';

function serverTag(region) {
  if (!Object.hasOwn(regions, region)) return escapeText(regionLabel(region));
  return `<span class="region-tag region-tag--${escapeText(region)}">${escapeText(regionLabel(region))}</span>`;
}

const directoryAchievements = value => `<span class="showcase-stat-value"><img src="assets/icons/profile/Icon_Profile_Achievement.webp" width="18" height="18" alt="" aria-hidden="true">${escapeText(value == null ? '—' : new Intl.NumberFormat('en-GB').format(value))}</span>`;

function showcaseEndgamePlaceholder() {
  const shape = type => '<span class="skeleton-shape ' + type + '"></span>';
  return `<div class="showcase-endgame-grid" aria-hidden="true">${Array.from({ length: 3 }, () =>
    `<div class="showcase-endgame-mode"><div class="showcase-endgame-placeholder-label">${shape('showcase-sk-endgame-icon')}${shape('showcase-sk-mode')}</div>${shape('showcase-sk-value')}</div>`).join('')}</div>`;
}

export function showcaseEndgameResults(stats) {
  const modes = showcaseEndgame(stats);
  return `<dl class="showcase-endgame-grid" aria-label="Endgame">
    ${modes.map(({label,name,icon,value,badge}) => `<div class="showcase-endgame-mode" title="${name}">
      <dt><img src="${badge ?? `assets/event-art/${icon}`}" width="24" height="24" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback><span>${label}</span></dt>
      <dd>${escapeText(value || '—')}</dd>
    </div>`).join('')}
  </dl>`;
}

export function showcaseCards(players, demo = false, { recent = false } = {}) {
  return players.map(player => {
      const knownRegion = Object.hasOwn(regions, player.region) ? player.region : 'global';
      const profile = uidRegion(player.uid) ? '#players/' + player.uid : url('players', player.id);
      const avatar = demo
        ? `<img class="avatar" width="78" height="78" src="assets/database-rotation/${escapeText(player.demoAvatar)}-icon.webp" alt="" loading="lazy">`
        : image(player.avatar, 'avatar');
      const heading = `<div class="showcase-card-heading">
        ${avatar}
        <div class="showcase-card-profile"><strong>${escapeText(player.name)}</strong>${demo ? '' : verifiedBadge(player.verified)}
          ${demo ? '' : `<small class="mono">UID ${publicUid(player.uid)}</small>`}
          <div class="showcase-card-server">${serverTag(player.region)}</div>
        </div>
      </div>`;
      const body = `<div class="showcase-card-main">${heading}
        <dl class="showcase-card-stats"><div><dt title="Adventure Rank">AR</dt><dd>${escapeText(player.rank)}</dd></div>
        ${(player.achievements ?? player.stats?.achievements) == null ? '' : `<div class="showcase-card-achievements" title="Achievements"><dt><span class="sr-only">Achievements</span></dt><dd>${directoryAchievements(player.achievements ?? player.stats?.achievements)}</dd></div>`}</dl></div>`;
      const namecard = showcaseNamecard(player.namecard);
      const artwork = namecard ? `<img class="showcase-card-art" src="${escapeText(namecard)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '';
      const cls = `class="showcase-player-card${recent ? ' showcase-history-card' : ''}" data-region="${knownRegion}"`;
      const endgame = demo ? showcaseEndgameResults(player.stats) : isPublicId(player.id) ?
        `<div class="showcase-endgame" data-endgame-profile="${escapeText(player.id)}">
          <div data-endgame-result aria-busy="true">${showcaseEndgamePlaceholder()}</div></div>` : '';
      const recentKey = demo ? player.demoId : player.id;
      const remove = recent ? `<button class="showcase-recent-remove" type="button" data-recent-remove="${escapeText(recentKey)}" aria-label="Remove ${escapeText(player.name)} from recently viewed" title="Remove from recently viewed">×</button>` : '';
      return `<li><article ${cls}>${artwork}${demo ? body : `<a class="showcase-profile-link" href="${profile}">${body}</a>`}${endgame}${remove}</article></li>`;
    }).join('');
}

function playerGrid(players, demo) {
  return `<ul class="showcase-directory-grid showcase-list-limited" role="list" aria-label="Player directory">${showcaseCards(players, demo)}</ul>`;
}

function showcaseSkeletonCards(count, { demo = false, recent = false } = {}) {
  const shape = name => `<span class="skeleton-shape ${name}"></span>`;
  const header = `<div class="showcase-card-main"><div class="showcase-card-heading">${shape('avatar')}
    <div class="showcase-card-profile"><strong class="showcase-sk-text">Player 1${shape('showcase-sk-name')}</strong>
    ${demo ? '' : `<small class="mono showcase-sk-text">UID ${recent ? '—' : '•••••••••'}${shape('showcase-sk-id')}</small>`}
    <div class="showcase-card-server"><span class="region-tag showcase-sk-text">Europe${shape('showcase-sk-pill')}</span></div></div></div>
    <dl class="showcase-card-stats"><div><dt class="showcase-sk-text">AR${shape('showcase-sk-ar-label')}</dt><dd class="showcase-sk-text">60${shape('showcase-sk-ar')}</dd></div>
    <div><dt class="showcase-sk-text">Achievements${shape('showcase-sk-achievement-label')}</dt><dd><span class="showcase-stat-value">${shape('showcase-sk-medal')}<span class="showcase-sk-text">1,234${shape('showcase-sk-achievement')}</span></span></dd></div></dl></div>`;
  const endgame = `<div class="showcase-endgame">${showcaseEndgamePlaceholder()}</div>`;
  return Array.from({ length: count }, () =>
    `<li><article inert class="showcase-player-card showcase-card-skeleton${recent ? ' showcase-history-card' : ''}">${header}${endgame}</article></li>`).join('');
}

export function showcaseResultSkeleton({ demo = false, count = showcaseCardLimit } = {}) {
  return `<ul class="showcase-directory-grid showcase-list-limited" aria-hidden="true">${showcaseSkeletonCards(count, { demo })}</ul>`;
}

export function status(message, { retry = false } = {}) {
  return `<p class="feedback" role="status">${escapeText(message)}${retry ? ' <button class="button" type="button" data-retry>Try again</button>' : ''}</p>`;
}

export function errorPage(message, { retry = false } = {}) {
  return `${heading('Data unavailable', escapeText(message))}${retry ? '<button class="button primary" type="button" data-retry-route>Try again</button> ' : ''}<a class="button" href="#players">Browse showcases or import by UID</a>`;
}

function showcaseShelves(demo, { loading, favoriteCount, recentCount }) {
  const samples = demo ? showcaseDemoShelves() : null;
  const recentLoadingCount = loading ? (samples?.recent.length ?? recentCount) : 0;
  return {
    favorites: `<section class="showcase-favorites-header" ${demo || loading ? '' : 'data-player-favorites'} aria-labelledby="showcase-favorites-title">
      <h2 id="showcase-favorites-title" data-favorites-heading tabindex="-1">Favorites<span data-favorites-count hidden></span></h2>
      ${loading && (samples?.favorites.length ?? favoriteCount)
        ? `<ul class="showcase-directory-grid showcase-favorite-cards" aria-hidden="true">${showcaseSkeletonCards(samples?.favorites.length ?? favoriteCount, { demo })}</ul>`
        : demo
        ? `<ul class="showcase-directory-grid showcase-favorite-cards" role="list" aria-label="Favorite profiles">${showcaseCards(samples.favorites, true)}</ul>`
        : `<p data-favorites-empty>Favorite a player profile to see it here.</p>
          <ul class="showcase-directory-grid showcase-favorite-cards" data-favorites-list role="list" aria-label="Favorite profiles" hidden></ul>`}
    </section>`,
    recent: `<div class="showcase-recent-shell" data-showcase-history>
      <section class="panel showcase-shelf showcase-recent-section" data-showcase-recent aria-labelledby="showcase-recent-title">
        <h2 id="showcase-recent-title" data-recent-heading tabindex="-1">${icon('clock')} Recently viewed</h2>
        <p data-recent-empty${recentLoadingCount ? ' hidden' : ''}>Open a player profile to see it here.</p>
        <ul class="showcase-shelf-list showcase-recent-card-list" role="list" aria-label="Recently viewed profiles" data-showcase-recent-scroll data-showcase-shelf-scroll tabindex="0"${recentLoadingCount ? ' aria-hidden="true"' : ' hidden'}>${showcaseSkeletonCards(recentLoadingCount, { demo, recent:true })}</ul>
      </section>
      <button class="showcase-recent-clear" type="button" data-recent-clear hidden>Clear all</button>
    </div>`,
  };
}

export function players({ demo = false, demoAvailable = false, favoritesTab = false, loading = false, favoriteCount = 0, recentCount = 0, playerDirectoryEnabled = true } = {}) {
  const browseDirectory = playerDirectoryEnabled && !favoritesTab;
  const overview = demoAvailable && !demo ? '#players?view=live' : '#players';
  const favorites = demoAvailable && !demo ? '#players?view=live&amp;tab=favorites' : '#players?tab=favorites';
  const tabs = playerDirectoryEnabled ? sectionSwitch('Showcase', [
    {key:'overview', title:'Overview', to:overview},
    {key:'favorites', title:'Favorites', to:favorites},
  ], favoritesTab ? 'favorites' : 'overview') : '';
  const label = 'Search by name or UID';
  const shelves = showcaseShelves(demo, { loading, favoriteCount, recentCount });
  const resultPanel = `<div id="player-results" aria-live="polite"${browseDirectory ? '' : ' hidden'}>${browseDirectory ? showcaseResultSkeleton({ demo }) : ''}</div>`;
  return `${tabs}<div class="showcase-directory"${loading ? ' inert aria-hidden="true"' : ''}>
    <section class="showcase-directory-hero showcase-hero-v2" aria-labelledby="showcase-directory-title">
      <div class="showcase-hero-sky" aria-hidden="true"></div>
      <div class="showcase-hero-main">
        <div class="showcase-directory-intro"><span class="eyebrow">${icon('nav-portrait')} Genshin Impact</span>
        <h1 id="showcase-directory-title">Showcases</h1>
        <p>Look up any Traveler’s builds by name or UID.</p></div>
    <form class="showcase-directory-search" id="player-filters" role="search" aria-labelledby="showcase-search-heading">
      <h2 class="sr-only" id="showcase-search-heading">Find a player</h2>
      <div class="showcase-search-row">
      <div class="showcase-search-controls">
        <div class="showcase-search-entry">
          ${icon('search',22)}
          <label class="input-wrap"><span class="sr-only">${label}</span><input name="search" type="search" placeholder="${label}" autocomplete="off" spellcheck="false"></label>
        </div>
        <button class="button primary showcase-uid-submit" type="submit" hidden>Open UID <span aria-hidden="true">↵</span></button>
      </div>
          <button type="button" class="showcase-search-help-trigger" data-showcase-help-open aria-label="How Showcase works" aria-haspopup="dialog" aria-controls="showcase-help" title="How it works">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 0 1 4.9.4c0 1.8-2.5 2.1-2.5 3.8"/><path d="M12 16.4h.01"/></svg>
          </button>
      </div>
      <p class="form-status" id="player-search-status" role="status"></p>
    </form>
        <ul class="showcase-hero-points" role="list">
          <li>${icon('spark',14)}Live data from Enka.Network</li>
          <li>${icon('ranking',14)}Leaderboard placement per build</li>
          <li>${icon('share',14)}Shareable build cards</li>
        </ul>
      </div>
      <div class="showcase-hero-fan" aria-hidden="true"><span class="showcase-fan-card showcase-fan-card--1" data-element="cryo"><img class="showcase-fan-portrait" src="assets/game/UI_AvatarIcon_SkirkNew.webp" alt="" width="128" height="128" draggable="false" decoding="async"><span class="showcase-fan-name"><img src="assets/game/UI_Buff_Element_Ice.webp" alt="" width="16" height="16">Skirk</span><span class="showcase-fan-bars"><i></i><i></i><i></i></span></span><span class="showcase-fan-card showcase-fan-card--2" data-element="hydro"><img class="showcase-fan-portrait" src="assets/game/UI_AvatarIcon_Furina.webp" alt="" width="128" height="128" draggable="false" decoding="async"><span class="showcase-fan-name"><img src="assets/game/UI_Buff_Element_Water.webp" alt="" width="16" height="16">Furina</span><span class="showcase-fan-bars"><i></i><i></i><i></i></span></span><span class="showcase-fan-card showcase-fan-card--3" data-element="pyro"><img class="showcase-fan-portrait" src="assets/game/UI_AvatarIcon_Mavuika.webp" alt="" width="128" height="128" draggable="false" decoding="async"><span class="showcase-fan-name"><img src="assets/game/UI_Buff_Element_Fire.webp" alt="" width="16" height="16">Mavuika</span><span class="showcase-fan-bars"><i></i><i></i><i></i></span></span></div>
    </section>
    <dialog class="showcase-search-help" id="showcase-help" aria-labelledby="showcase-help-heading">
      <h2 id="showcase-help-heading">How Showcase works</h2>
      <p>Search by name to find profiles already listed on Leyra. If there’s no match, enter the player’s full Genshin UID and select <strong>Open UID</strong>.</p>
      <h3>Show your characters in Genshin Impact</h3>
      <ol>
        <li>Open the Paimon menu and go to <strong>Edit Profile</strong>.</li>
        <li>Add the characters you want people to see to your <strong>Character Showcase</strong>.</li>
        <li>Turn on <strong>Show Character Details</strong> so other people can see those characters’ builds.</li>
      </ol>
      <p>After saving, give the game a few minutes to update. Leyra can only show what your public Genshin profile shares.</p>
      ${demoAvailable ? '<p class="showcase-help-note">This site can open UIDs already listed on Leyra.</p>' : ''}
      <form method="dialog"><button class="button primary" autofocus>Got it</button></form>
    </dialog>
    ${browseDirectory ? '' : resultPanel}
    <div class="showcase-personal-shelves">
      ${shelves.favorites}
      ${favoritesTab && playerDirectoryEnabled ? '' : shelves.recent}
    </div>
    ${browseDirectory ? `<div class="showcase-directory-header" data-showcase-discovery><div><h2>Player directory</h2>
      <p>A rotating selection of Genshin Impact showcases.</p></div>
      <form class="showcase-directory-tools" data-directory-tools onsubmit="return false">
        <label>Server<select name="region"><option value="">All servers</option>${Object.entries(regions).filter(([key]) => key !== 'global').map(([key, label]) => `<option value="${escapeText(key)}">${escapeText(label)}</option>`).join('')}</select></label>
        <label>Sort<select name="sort"><option value="">Rotating</option><option value="achievements">Achievements</option><option value="name">Name A–Z</option></select></label>
      </form></div>
    <p class="feedback" data-directory-empty hidden>No profiles from this server in the current selection.</p>
    ` : ''}
    ${browseDirectory ? resultPanel : ''}
  </div>`;
}

function pagination(total, offset) {
  if (total <= 20 && offset === 0) return '';
  return `<div class="pager"><button class="button" data-offset="${Math.max(0, offset - 20)}" ${offset === 0 ? 'disabled' : ''}>Previous</button>
    <span>Page ${Math.floor(offset / 20) + 1}</span>
    <button class="button" data-offset="${offset + 20}" ${offset + 20 >= total ? 'disabled' : ''}>Next</button></div>`;
}

export function playerResults({ rows, hasMore }, demo = false, searching = false) {
  if (!rows.length) return empty('users', searching ? 'No matching profiles' : 'No profiles available',
    !searching ? 'Try searching for a player.' : 'Try entering the player’s full Genshin UID.');
  const shown = rows.slice(0, showcaseCardLimit);
  const hint = searching && shown.length > 3
    ? `<p class="showcase-narrow-hint" data-result-count="${shown.length}"${hasMore || rows.length > showcaseCardLimit ? ' data-more-matches' : ''}>Use a more specific name or a full UID to narrow your search.</p>` : '';
  return playerGrid(shown, demo) + hint;
}


function characterCards(characters, section) {
  return characters.map(character => `<a class="character-card" href="${url(section, character.id)}">
    ${image(character.artwork, 'character-art')}
    <div><strong>${escapeText(character.name)}</strong><small>${[character.element, character.weaponType, character.rarity && `${character.rarity}★`].filter(Boolean).map(escapeText).join(' · ')}</small></div>
  </a>`).join('');
}

export function characters() {
  return `${heading('Characters', 'Explore the character catalogue by element, weapon, or rarity.')}
    <section class="panel">
      <form id="character-filters" class="filters character-filters">
        ${search('Search character name', 'Search character name')}
        ${select('element', 'Element', { '': 'All elements', Anemo: 'Anemo', Cryo: 'Cryo', Dendro: 'Dendro', Electro: 'Electro', Geo: 'Geo', Hydro: 'Hydro', Pyro: 'Pyro' })}
        ${select('weaponType', 'Weapon type', { '': 'All weapons', Bow: 'Bow', Catalyst: 'Catalyst', Claymore: 'Claymore', Polearm: 'Polearm', Sword: 'Sword' })}
        ${select('rarity', 'Rarity', { '': 'All rarities', 4: '4 stars', 5: '5 stars' })}
      </form>
      <div id="character-results" aria-live="polite"></div>
    </section>`;
}

export function updateCharacters({ search, element, weaponType, rarity }, catalogue) {
  const matches = catalogue.filter(character =>
    character.name.toLowerCase().includes(search.trim().toLowerCase())
    && (!element || character.element === element)
    && (!weaponType || character.weaponType === weaponType)
    && (!rarity || String(character.rarity) === rarity));
  document.querySelector('#character-results').innerHTML = matches.length
    ? `<div class="character-grid">${characterCards(matches, 'characters')}</div>`
    : catalogue.length ? empty('search', 'No matching characters', 'Try a different name or filter.')
      : empty('builds', 'Character catalogue unavailable', 'Character entries will appear when game data is available.');
}

function facts(entries) {
  const rows = entries.map(([label, value]) => `<div><dt>${escapeText(label)}</dt><dd>${escapeText(value)}</dd></div>`).join('');
  return `<dl class="facts">${rows}</dl>`;
}

const stygianModes = [null, 'Normal', 'Advancing', 'Hard', 'Menacing', 'Fearless', 'Dire'];

function endgame(stats = {}) {
  const { abyss, theater, stygian } = stats;
  const valid = value => Number.isSafeInteger(value) && value > 0;
  const seconds = stygian?.seconds;
  const time = valid(seconds) ? `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s` : null;
  const difficulty = stygian?.difficulty;
  const medal = stygianModes[difficulty] ? difficulty : null;
  const star = n => valid(n) ? `${n} <span class="endgame-star" aria-label="stars">★</span>` : '';
  const cards = [
    ['Spiral Abyss', 'Icon_Profile_Spiral_Abyss', valid(abyss?.floor) ? `${abyss.floor}-${valid(abyss?.chamber) ? abyss.chamber : 1}` : null, star(abyss?.stars), 'abyss'],
    ['Imaginarium Theater', 'Icon_Profile_Imaginarium_Theater', valid(theater?.act) ? `Act ${theater.act}` : null, star(theater?.stars), 'theater'],
    ['Stygian Onslaught', 'Icon_Profile_Stygian_Onslaught', valid(difficulty) ? stygianModes[difficulty] ?? `Tier ${difficulty}` : null, time ? escapeText(time) : '', 'stygian'],
  ];
  return `<section class="endgame" aria-label="Endgame statistics">
    <div class="endgame-grid">${cards.map(([name, icon, value, sub, key]) => `<article class="endgame-card endgame-card--${key}${value ? '' : ' is-empty'}">
      <img class="endgame-icon" src="assets/icons/profile/${icon}.webp" loading="lazy" alt="" width="44" height="44" data-fallback>
      <div class="endgame-copy"><h3>${name}</h3>
        <p class="endgame-value">${key === 'stygian' && medal ? `<img class="endgame-medal" src="https://enka.network/ui/UI_LeyLineChallenge_Medal_${medal}.png" alt="" width="26" height="26" referrerpolicy="no-referrer">` : ''}${value ? escapeText(value) : 'Not cleared'}</p>
        ${sub ? `<p class="endgame-sub">${sub}</p>` : ''}</div>
    </article>`).join('')}</div>
  </section>`;
}

function profileOwnership(player, canLinkAccount) {
  if (!player) return '';
  const accountIcon = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/></svg>`;
  if (player.verified) {
    if (!isLeyraUsername(player.username)) {
      return '<span class="uid-owner-link">Linked Account</span>';
    }
    const label = escapeText(player.ownerDisplayName || player.username);
    return `<a class="uid-owner-link" href="#users/${encodeURIComponent(player.username)}" aria-label="View Leyra profile: ${label}">${accountIcon}<span class="uid-owner-name">${label}</span><span aria-hidden="true">↗</span></a>`;
  }
  if (!canLinkAccount) return '';
  const query = uidRegion(player.uid) ? `?uid=${encodeURIComponent(player.uid)}` : '';
  return `<a class="uid-owner-link" href="#settings/linked${query}"${query ? ' data-link-profile-uid aria-haspopup="dialog"' : ''}>${accountIcon}<span class="uid-owner-name">Link Account</span></a>`;
}

export function profile(player, { canLinkAccount = false } = {}) {
  const title = player ? escapeText(player.name) : 'Player profile unavailable';
  const signature = typeof player?.stats?.signature === 'string' ? player.stats.signature.trim() : '';
  return `${player ? `<div class="uid-profile-toolbar" data-profile-toolbar>
        <form class="filters uid-form" id="profile-refresh">
        <label class="input-wrap" data-legacy-uid hidden>${icon('search')}<span class="sr-only">Genshin UID</span>
          <input name="uid" inputmode="numeric" pattern="[0-9]{9,10}" maxlength="10" autocomplete="off" placeholder="Genshin UID">
        </label>
        ${Number.isFinite(Date.parse(player.updatedAt)) ? `<time class="uid-last-updated" data-updated-age datetime="${new Date(player.updatedAt).toISOString()}" title="Last updated: ${escapeText(timestamp(player.updatedAt))}">Updated</time>` : ''}
        <span class="uid-refresh-control"><button type="submit" form="profile-refresh" class="button primary" id="refresh-profile"><svg class="uid-refresh-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 5v5h-5M4 19v-5h5"/><path d="M5.5 9a7 7 0 0 1 11.6-3L20 10M4 14l2.9 4a7 7 0 0 0 11.6-3"/></svg><span class="sr-only" data-refresh-label>Refresh</span></button><span class="uid-refresh-tooltip" aria-hidden="true">Refresh</span></span>
        <span class="uid-refresh-cooldown" data-refresh-cooldown hidden></span>
        <p class="uid-refresh-status" data-refresh-status role="status" aria-atomic="true"><span class="uid-refresh-pill"><span data-refresh-indicator aria-hidden="true"></span><span data-refresh-message></span></span></p>
      </form>
      ${isPublicId(player.id) ? `<button class="button favorite-toggle" type="button" data-player-favorite aria-label="Favorite player" aria-pressed="false" title="Add to favorites"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.44 1.08 6.27L12 17.15l-5.63 2.96 1.08-6.27L2.9 9.4l6.3-.9z"/></svg></button><p class="favorite-feedback favorite-toast" data-favorite-feedback role="status" aria-atomic="true"></p>` : ''}
      </div>` : heading(title, 'This profile is unavailable in the public directory.')}
    <section class="panel details uid-v2">

      <div class="uid-banner ${player?.namecard ? 'has-namecard' : ''}">${player?.namecard ? image(player.namecard, 'uid-namecard-backdrop') + image(player.namecard, 'namecard') : ''}
      ${player ? '<div class="uid-banner-actions" data-profile-banner-actions></div>' : ''}
      <div class="uid-profile-header">
      <div class="uid-profile-identity">${image(player?.avatar, 'avatar')}<div><h1>${title}</h1><p class="uid-profile-meta"><span class="uid-chip" title="Genshin UID">UID <b>${publicUid(player?.uid)}</b></span>${serverTag(player?.region)}</p>${signature ? `<p class="uid-profile-signature">${escapeText(signature)}</p>` : ''}</div></div>
      ${profileOwnership(player, canLinkAccount)}
      </div>
      <div class="uid-profile-stats">${[['Adventure Rank',player?.rank,'AR'],['World Level',player?.stats?.worldLevel,'WL'],['Achievements',player?.stats?.achievements,'Achievement'],['Max Friendship',player?.stats?.maxFriendship,'Friendship_Level']].map(([label,value,symbol])=>`<div><span class="uid-stat-icon" aria-hidden="true">${symbol === 'AR' || symbol === 'WL' ? symbol : `<img src="assets/icons/profile/Icon_Profile_${symbol}.webp" alt="" width="24" height="24" data-fallback>`}</span><strong>${escapeText(value == null ? '—' : new Intl.NumberFormat('en-GB').format(value))}</strong><span>${label}</span></div>`).join('')}</div>
      </div>
      ${player ? endgame(player.stats) : ''}
      ${player ? `<section id="profile-character-builds" aria-labelledby="profile-character-builds-title"><div class="build-section-heading"><h2 id="profile-character-builds-title">Character Builds</h2>
        <label class="current-builds-toggle"${player.showcase?.length ? '' : ' hidden'}><input type="checkbox" data-current-builds> In-game Showcase Only</label></div>
        <div id="profile-builds"><div class="profile-character-strip">
          <nav class="character-selector" aria-label="Showcase characters">${characterSelector(player.showcase ?? [])}</nav>
        </div><p id="profile-characters-status" role="status"></p>
          <div id="profile-build-content"></div></div>
        </section>` : ''}
    </section>
    ${player ? `<section class="panel directory">
      <div class="details"><button id="request-removal" class="button">Request removal</button><p id="removal-status" role="status"></p></div>
    </section>` : ''}`;
}

export function characterDetail(character) {
  if (!character) return errorPage('This character is missing from the current Enka catalogue.');
  return `${heading(escapeText(character.name), 'Character overview')}
    <div class="detail-grid">
      <section class="panel details">${image(character.artwork, 'character-art')}
        ${facts([['Element', character.element], ['Weapon type', character.weaponType], ['Rarity', character.rarity]])}
      </section>
      ${leaderboardsEnabled ? `<section class="panel details"><h2>Artifact CV leaderboard</h2>
        <p>See how active public builds for this character rank by total artifact Crit Value.</p>
        <a class="button" href="${url('leaderboards', character.id)}">View leaderboard</a>
      </section>` : ''}
    </div>`;
}

export function build(build, settings, embedded = false) {
  if (!build) return errorPage('This character build is unavailable.');
  const leaderboard = characterBuildScoreLink(build.name, build.element, build.characterId ?? build.id);
  return `${embedded ? '' : `<h1 class="${build.savedName ? 'saved-title' : 'sr-only'}">${escapeText(build.savedName ?? build.name)}</h1>`}
    ${build.savedName ? `<p class="saved-build-caption">Saved ${date(build.savedAt)} · ${build.public ? 'Public' : 'Private'}</p>` : ''}
    ${!embedded ? `<div class="build-section-heading"><h2>${build.savedName ? 'Saved Builds' : 'Character Builds'}</h2>
      ${build.savedName ? '' : '<label class="current-builds-toggle"><input type="checkbox" data-current-builds> In-game Showcase Only</label>'}</div>` : ''}
    <div class="build-switcher">
      ${embedded ? '' : `<nav class="character-selector" id="build-characters" aria-label="${build.savedName ? 'Saved builds' : 'Showcase characters'}">${characterSelector([build], build)}</nav>`}
      <div class="build-view-switch" role="group" aria-label="Showcase view">

      </div>
    </div>
    <div id="build-card-view">${personalCard(build, settings, true)}</div>
    <div class="actions card-actions">
      <button id="display-card" class="button build-action-icon" type="button" aria-haspopup="dialog" aria-label="Edit" title="Edit">${icon('pencil')}<span class="build-action-label">Edit</span></button>
      <button id="export-card" class="button primary build-action-icon" type="button" aria-label="Download" title="Download">${icon('download')}<span class="build-action-label">Download</span></button>
      ${!build.archivePrivate && (!build.savedName || build.public) ? `<button id="share-build" class="button build-action-icon" type="button" aria-label="Share" title="Share">${icon('share')}<span class="build-action-label">Share</span></button>` : ''}
      ${!build.archivePrivate && leaderboard ? `<a class="button build-action-icon" href="${escapeText(leaderboard)}" aria-label="${escapeText(build.name)} Leaderboard" title="Leaderboard" data-build-placement="${escapeText(build.name)}">${icon('ranking')}<span class="build-action-label">Leaderboard</span></a>` : ''}
      ${embedded && build.current === false && !build.savedName ? '<span class="actions archive-build-actions" data-archive-build-actions hidden></span>' : ''}
      <span id="saved-build-actions" class="actions"></span>
      <span id="build-status" role="status"></span>
    </div>
    <details class="panel details artifact-analysis" data-artifact-analysis>
      <summary>Artifact Analyzer</summary><div data-analysis-content aria-live="polite"></div>
    </details>
    <dialog id="card-settings" aria-labelledby="card-settings-title">
      <form method="dialog" class="dialog-close"><button type="submit" class="button" aria-label="Close display settings">×</button></form>
      <h2 id="card-settings-title">Edit Build Card</h2>
      <div class="account-form">
        <label class="account-checkbox"><input type="checkbox" name="showName"${settings?.showName !== false ? ' checked' : ''}>Show player name</label>
        <label class="account-checkbox"><input type="checkbox" name="showUid"${settings?.showUid !== false ? ' checked' : ''}>Show UID</label>
        <label class="account-checkbox"><input type="checkbox" name="showCv"${settings?.showCv !== false ? ' checked' : ''}>Show CV ranking</label>
      </div>
      <p>Changes apply to this Build Card and its PNG downloads on this browser only. They don’t affect public rankings.</p>
    </dialog>`;
}


export function about() {
  return `${heading('About Leyra', 'Beyond your build.')}
    <section class="panel details prose">
      <h2>A closer look at your builds</h2>
      <p>Browse public Genshin Impact profiles and character builds, compare artifact rolls on the leaderboards, or use the Artifact Analyzer to see how a build is scored. Leyra also offers a curated Tier List, a game database, and an achievement tracker.</p>
      <h2 id="privacy-information">Public profiles and privacy</h2>
      <p>Public UID profiles can display a player’s Genshin name, full UID, and imported builds. Leyra encrypts stored UIDs. Links to public player profiles can contain the UID; build links use separate identifiers. Verified owners can save named builds and manage the visibility of their saved builds and linked accounts. Use <strong>Request removal</strong> on a UID profile to ask the Leyra team to review a showcase takedown. Deleting a Leyra account does not remove public UID profiles or their Showcase builds.</p>
      <h2>Credits &amp; Data Sources</h2>
      <ul>
        <li><a href="https://enka.network/">Enka Network</a> provides public showcase data, showcase metadata, artwork, most element and weapon filter icons, and Tooltips v2.</li>
        <li><a href="https://github.com/theBowja/genshin-db">Genshin-DB</a> (MIT) supplies the character, weapon, artifact, and achievement catalogues.</li>
        <li><a href="https://github.com/torikushiii/hoyoverse-api#event-calendar">Ennead’s HoYoverse API</a> is the community feed for automatic event, banner, and patch news updates.</li>
        <li><a href="https://github.com/DEViantUA/EnkaCardData/tree/3590da1c15c7026fd1abd3f0533807ef52cad2c1/assets/stats_icon">EnkaCardData</a> is the source of the stat icons on Build Cards and their PNG exports.</li>
      </ul>
      <p>Leyra is an independent, unofficial, non-commercial fan project and is not affiliated with <a href="https://www.hoyoverse.com/">HoYoverse</a>. Genshin Impact, its artwork, and game icons belong to HoYoverse.</p>
    </section>`;
}

export function leaderboards(characters) {
  return `${heading('Leaderboards', 'Choose a character to see active public builds ranked by total artifact Crit Value.')}
    <section class="panel"><div class="character-grid">${characterCards(characters, 'leaderboards')}</div></section>`;
}

export function leaderboard(character) {
  return `${heading(`${escapeText(character.name)} leaderboard`, 'Ranking uses the combined Crit Value of five equipped artifacts. Tied scores share the same rank.')}
    <section class="panel">
      <form class="filters" id="leaderboard-filters">${search('Search ranked players', 'Player name or last four UID digits')}${select('region', 'Server', regions)}<button class="button">Search</button></form>
      <div id="leaderboard-results" aria-live="polite"></div>
    </section>`;
}

export function rankedResults({ rows, total }, offset, character) {
  if (!rows.length) return empty('builds', 'No matching builds', 'Only complete, active public builds appear here.') + pagination(total, offset);
  return `<div class="table-wrap" role="region" aria-label="Leaderboard results" tabindex="0">
    <table><thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">UID</th><th scope="col">Server</th><th scope="col">Total CV</th><th scope="col">Top</th></tr></thead>
    <tbody>${rows.map(row => `<tr><td>${row.rank}</td><td><a class="identity" href="${url('builds', row.id)}">${image(character.artwork, 'avatar')}${escapeText(row.playerName)}</a></td>
      <td class="mono">${publicUid(row.uid)}</td><td>${regionLabel(row.region)}</td><td>${row.totalCv.toFixed(1)}</td><td>${row.topPercent}%</td></tr>`).join('')}</tbody></table>
  </div>${pagination(total, offset)}`;
}

export function personalRankRow(row, rank) {
 const b = row.build;
 return `<a class="personal-rank-row" href="#${row.saved?'saved':'builds'}/${encodeURIComponent(b.id)}"><span class="cv-rank-number">#${rank}</span>${image(b.portrait ?? b.artwork,'avatar')}<span class="cv-rank-name"><strong>${escapeText(b.name)}</strong><small>${escapeText(row.saved ? b.savedName : row.current ? 'Current Build' : 'Character Build')}</small></span><strong class="cv-rank-value">${row.cv.toFixed(1)} CV</strong></a>`;
}
