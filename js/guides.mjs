import { showAbyss } from './guide-abyss.mjs?v=20261225.compare-color';
import { connectOnslaught, onslaughtPage } from './guide-onslaught.mjs?v=20261225.compare-color';
import { teamSwapLists } from './guide-team-swaps.mjs?v=20261218.slot-alternatives';
import { compareForm, connectInsights } from './guide-insights.mjs?v=20261225.compare-color';
import { characterReleaseOrder } from './character-release-order.mjs?v=20261215.guide-release-order';
import { guideArtPosition } from './guide-art-framing.mjs?v=20261215.guide-art-framing';
import { officialCharacterVisuals } from './official-character-art.mjs?v=20261214.website-artwork-guides';
import { connectRankingDetails, databasePreviewHref, gameArchiveHeader } from './game-database.mjs?v=20261225.compare-color';
import { publishedGameDetail } from './game-details.mjs?v=20261219.leyra-dev';
import { constellationInfo, localTalentIconName, talentIconName } from './guide-talent-icons.mjs?v=20261224.standard-color';
import { localGameIcons } from './local-game-icons.mjs?v=20261224.standard-color';
import { buildEditorContext, catalogPicker, catalogueImage, connectGuideFields, listView, readBuildFields, readCatalogField, readList, statsView, talentView } from './guide-editor-fields.mjs?v=20261225.compare-color';
import { escapeText as e } from './views.mjs?v=20261225.compare-color';
import { icon } from './icons.mjs?v=20261224.standard-color';
import { navigate, routeHref } from './routes.mjs?v=20261221.moe-texts';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { publishedCatalogue } from './collection-catalogue.mjs?v=20261219.leyra-dev';
import { characters as tierCharacters, roles as tierRoles } from './tier-data.mjs?v=20261223.home-tier-picks';
import { servers, timeLeft } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { fetchCalendar, readCalendarCache, refreshMs } from './event-calendar-feed.mjs?v=20261205.reward-event-art';
import { guideBanners } from './guide-banners.mjs?v=20261214.guides';
import { browserCalendarServer } from './event-calendar-server.mjs?v=20261205.events-auto-server';
import { demoAvailable } from './api.mjs?v=20261225.build-comparison';
import { canOpenGuideStudio, currentGuideActor, guideReader } from './guide-access.mjs?v=20261225.build-comparison';
import { publishedGuides } from './guide-data.mjs?v=20261218.reader';
import { can, createGuideStore, guideProblems, roleLabels, slugify } from './guide-store.mjs?v=20261218.studio-draft-import';
import { maxGuideDraftBytes, parseGuideDraft } from './guide-draft-import.mjs?v=20261218.slot-alternatives';

const elements = ['Pyro', 'Hydro', 'Anemo', 'Electro', 'Dendro', 'Cryo', 'Geo'];
const guideFilterElements = { Anemo:'Wind', Geo:'Rock', Electro:'Electric', Dendro:'Grass', Hydro:'Water', Pyro:'Fire', Cryo:'Ice' };
const guideFilterWeapons = { Sword:'Sword', Claymore:'Claymore', Polearm:'Pole', Bow:'Bow', Catalyst:'Catalyst' };
const guideElementIcon = element => guideFilterElements[element] && gameImage(gameAsset('UI_Buff_Element_' + guideFilterElements[element]));
const guideWeaponIcon = weapon => guideFilterWeapons[weapon] ? new URL('../assets/guide-icons/' + guideFilterWeapons[weapon] + '.webp', import.meta.url).href : '';
// A second click on a chosen option clears it, so the groups need no "All".
function guideFacet(name, label, entries) {
  return `<fieldset class="guide-facet guide-facet-${name}" style="--guide-facet-count:${entries.length}">
    <legend>${e(label)}</legend>
    ${entries.map(([value, src, mark = value]) => `<label class="guide-chip" title="${e(value)}"><input type="radio" name="${name}" value="${e(value)}" aria-label="${e(mark.endsWith('★') ? value + ' stars' : value)}"><span class="guide-chip-face">${src ? `<img class="game-filter-icon" src="${e(src)}" width="28" height="28" alt="" referrerpolicy="no-referrer">` : ''}<span class="guide-chip-name" aria-hidden="true">${e(mark)}</span></span></label>`).join('')}
  </fieldset>`;
}
const localArt = { Zibai: 'zibai', Linnea: 'linnea' };
const storage = name => { try { return globalThis[name]; } catch { return undefined; } };
const store = createGuideStore({ storage: demoAvailable() ? storage('localStorage') : undefined, seed: publishedGuides });
const route = (path, params) => (path === 'studio' ? '#guide-studio' : '#guides' + (path ? '/' + path : '')) + (params && String(params) ? '?' + params : '');
export const currentActor = currentGuideActor;

// ---------- Banner data shared with Events ----------
function bannerServer() {
  let saved;
  try { saved = storage('localStorage')?.getItem('leyra.events.server'); } catch {}
  return Object.hasOwn(servers, saved) ? saved : browserCalendarServer();
}

// A Dev-only clock override lets testers preview the next banner change.
function bannerClock(params) {
  const value = demoAvailable() ? Date.parse(params.get('bannerTime') ?? '') : NaN;
  const offset = Number.isFinite(value) ? value - Date.now() : 0;
  return () => Date.now() + offset;
}

// ---------- Character metadata ----------
let rosterPromise;
function roster() {
  rosterPromise ??= publishedCatalogue('characters').then(rows => {
    const seen = new Set();
    const roleMap = new Map();
    for (const row of tierCharacters) {
      if (!roleMap.has(row.name)) roleMap.set(row.name, new Set());
      roleMap.get(row.name).add(row.role);
    }
    return rows.filter(row => {
      if (seen.has(row.name) || /^(?:Manekina|Manekin|Traveler)$/.test(row.name) || !elements.includes(row.element)) return false;
      seen.add(row.name);
      return true;
    }).sort((a, b) => characterReleaseOrder(b.id) - characterReleaseOrder(a.id)).map((row, index) => ({
      ...row, order: index, slug: slugify(row.name),
      image: officialCharacterVisuals(row.id).portrait || gameImage(gameAsset(row.icon)) || '',
      roles: tierRoles.filter(role => roleMap.get(row.name)?.has(role)),
    }));
  }).catch(error => { rosterPromise = undefined; throw error; });
  return rosterPromise;
}
const art = name => localArt[name] ? new URL(`../assets/home/${localArt[name]}-artwork-600.webp`, import.meta.url).href : '';

function guideState(slug, actor) {
  if (store.published(slug)) return 'published';
  const mine = store.drafts(actor).find(draft => draft.slug === slug && draft.authorId === actor.id);
  return mine ? mine.status : 'missing';
}
const stateLabel = { published: 'Guide', missing: 'Guide coming soon', draft: 'Your draft', in_review: 'In review', changes_requested: 'Changes requested' };

// ---------- Shared bits ----------
const portrait = (character, size = 56) => character?.image
  ? `<img src="${e(character.image)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
  : `<span class="guide-portrait-fallback" aria-hidden="true">${e((character?.name ?? '?').slice(0, 1))}</span>`;
const guideItemImage = (row, size = 25) => {
  const src=catalogueImage(row);
  return src ? `<img class="guide-item-icon" src="${e(src)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '';
};
const elementBadge = element => element ? `<span class="guide-element" data-element="${e(element.toLowerCase())}">${e(element)}</span>` : '';

function studioLinks(actor) {
  const links = [];
  if (can.create(actor)) links.push(`<a class="button primary" href="${route('studio', 'new=1')}">${icon('pencil', 16)}<span>Create Guide</span></a>`);
  if (can.create(actor) || can.review(actor)) {
    const queue = store.reviewQueue(actor).length;
    links.push(`<a class="button" href="${route('studio')}">${icon('notes', 16)}<span>Studio Guides</span>${queue ? `<span class="guide-count" aria-label="${queue} waiting for review">${queue}</span>` : ''}</a>`);
  }
  return links.length ? `<div class="guide-studio-links">${links.join('')}</div>` : '';
}

// ---------- Guides home ----------
function bannerCard(lead, character, actor, now) {
  const slug = slugify(lead.name);
  const state = guideState(slug, actor);
  const bannerArtwork = officialCharacterVisuals(character?.id).art || art(lead.name);
  const image = bannerArtwork || character?.image || lead.icon || '';
  const [d, h, m] = lead.target ? timeLeft(lead.target, now) : [];
  const timing = lead.target ? (d ? `${d}d ${h}h` : `${h}h ${m}m`) : '';
  const card = `<div class="guide-banner-art">${image ? `<img src="${e(image)}" alt="" loading="eager" decoding="async" referrerpolicy="no-referrer"${bannerArtwork ? '' : ' class="is-icon"'}>` : ''}</div>
    <div class="guide-banner-copy">
      <h3>${e(lead.name)}</h3>
      ${timing ? `<p class="guide-timer">${icon('clock', 12)}<span>Ends in ${e(timing)}</span></p>` : ''}
      <span class="guide-banner-cta">${character || state === 'published' ? 'View Guide <span aria-hidden="true">→</span>' : 'Guide coming soon'}</span>
    </div>`;
  const attrs = `class="guide-banner-card" data-guide-banner="${e(slug)}"${guideArtPosition(character?.id)}`;
  return character || state === 'published'
    ? `<a ${attrs} href="${route(slug)}" aria-label="View ${e(lead.name)} Guide">${card}</a>`
    : `<article ${attrs}>${card}</article>`;
}

function cardAttributeIcon(label, src) {
  if (!label) return '';
  return `<span class="guide-card-attribute" title="${e(label)}">${src ? `<img class="guide-card-attribute-icon" src="${e(src)}" width="24" height="24" alt="${e(label)}" draggable="false" decoding="sync">` : e(label)}</span>`;
}
const guideArtworkDirectory = new URL('../assets/character-art/', import.meta.url).href;
const thumbnail = id => new URL('../assets/guide-cards/v1/' + id + '.webp', import.meta.url).href;
let previousGrid;
function characterCard(character, state, index) {
  const source = officialCharacterVisuals(character.id).art;
  const localArt = source?.startsWith(guideArtworkDirectory) ? source : '';
  return `<li><a class="guide-card" data-rarity="${Number(character.rarity) || 0}" data-guide-state="${state}" href="${route(character.slug)}">
    <span class="guide-card-art${localArt ? '' : ' is-portrait'}"${localArt ? guideArtPosition(character.id) : ''} aria-hidden="true">${localArt ? `<img class="guide-card-artwork" data-src="${e(thumbnail(character.id))}" data-original="${e(localArt)}" data-portrait="${e(character.image || '')}" alt="" draggable="false" width="324" height="432"${index < 2 ? ' fetchpriority="high"' : ''} decoding="async">` : portrait(character, 76)}</span>
    ${state !== 'missing' && state !== 'published' ? `<span class="guide-card-state">${e(stateLabel[state])}</span>` : ''}
    <span class="guide-card-text">
      <strong>${e(character.name)}</strong>
      <span class="guide-card-meta">
          ${cardAttributeIcon(character.element, guideElementIcon(character.element))}
          ${cardAttributeIcon(character.weapon, guideWeaponIcon(character.weapon))}
      </span>
    </span>
  </a></li>`;
}

// Match the first viewport from the bundled catalogue. Reuse its art URLs before the roster request settles.
const guideSkeletonFeatured = [["10000149",5],["10000147",5],["10000137",4],["10000136",5],["10000143",5],["10000140",5],["10000150",5],["10000148",4]];
const guideRosterSkeleton = (preview, publishedCount) => Array.from({length:preview ? 14 : Math.min(publishedCount, 8)}, (_,index) => {
  const [id,rarity] = (preview && guideSkeletonFeatured[index]) || [];
  const art = id && officialCharacterVisuals(id).art;
  return `<li class="guide-card guide-card-skeleton" data-rarity="${rarity || ''}" aria-hidden="true">
    ${art?.startsWith(guideArtworkDirectory) ? `<span class="guide-card-art"${guideArtPosition(id)}><img src="${e(thumbnail(id))}" alt="" draggable="false" loading="eager"${index < 2 ? ' fetchpriority="high"' : ''} decoding="async"></span>` : ''}
    <span class="guide-card-text"><span class="guide-skeleton-shape"></span>
      <span class="guide-card-meta"><span class="guide-card-attribute"></span><span class="guide-card-attribute"></span></span>
    </span>
  </li>`;
}).join('');
const guideBannerSkeleton = () => `<span class="sr-only">Loading current banners…</span><h2 class="guide-banner-title" aria-hidden="true">On the banner now</h2><div class="guide-banner-row" aria-hidden="true">${'<div class="guide-banner-card guide-banner-skeleton"><div class="guide-banner-art"></div><div class="guide-banner-copy"><span class="guide-skeleton-shape"></span><span class="guide-skeleton-shape"></span><span class="guide-skeleton-shape"></span></div></div>'.repeat(2)}</div>`;
export async function showGuidesHome(content, { params, isCurrent }) {
  const actor = guideReader;
  const clock = bannerClock(params);
  const server = bannerServer();
  const previewRoster = demoAvailable() && params.get('published') !== '1';
  const characterPath = route('characters', params);
  // One line style for all three motifs, so the cards read as a set.
  const motif = {
    characters: '<path d="M12 6.4C10.2 5 7.6 4.6 4.5 5v12.6c3.1-.4 5.7 0 7.5 1.4 1.8-1.4 4.4-1.8 7.5-1.4V5c-3.1-.4-5.7 0-7.5 1.4Z"/><path d="M12 6.4V19"/><path d="M7 8.6c1.1-.1 2.1.1 3 .5M7 11.4c1.1-.1 2.1.1 3 .5M14 9.1c.9-.4 1.9-.6 3-.5M14 11.9c.9-.4 1.9-.6 3-.5"/>',
    onslaught: '<path d="M8.6 7.4C7.1 6.4 6.3 4.9 6.4 3.3c1 .9 2.3 1.6 3.6 1.9M15.4 7.4c1.5-1 2.3-2.5 2.2-4.1-1 .9-2.3 1.6-3.6 1.9"/><path d="M9.1 7.3c.6-.9 1.7-1.5 2.9-1.5s2.3.6 2.9 1.5c.5.8.6 1.8.3 2.7l-.9 2.9H9.7l-.9-2.9c-.3-.9-.2-1.9.3-2.7Z"/><path d="M10.6 9.5h.9M12.5 9.5h.9"/><path d="M4.8 20.5c.4-3.2 2.4-5.5 5-6.4M19.2 20.5c-.4-3.2-2.4-5.5-5-6.4M9.9 13.6 12 15.8l2.1-2.2"/>',
    abyss: '<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="4.4" stroke-opacity=".6"/><path d="M12 8.6 12.9 11.1 15.4 12 12.9 12.9 12 15.4 11.1 12.9 8.6 12 11.1 11.1Z"/>',
  };
  // Genshin event-menu cards: official artwork and the mode emblem.
  const asset = path => new URL('../assets/' + path, import.meta.url).href;
  const art = { characters: 'home/zibai-artwork.webp', onslaught: 'event-art/stygian-onslaught.webp', abyss: 'event-art/spiral-abyss.webp' };
  const emblem = { onslaught: 'event-art/stygian-onslaught-emblem.webp', abyss: 'event-art/spiral-abyss-emblem.webp' };
  const category = (kind, title, copy, href) => {
    const svg = size => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${motif[kind]}</svg>`;
    const badge = emblem[kind] ? `<img src="${e(asset(emblem[kind]))}" alt="" width="40" height="40" draggable="false" decoding="async">` : svg(36);
    const body = `<span class="guide-category-art" aria-hidden="true"><img src="${e(asset(art[kind]))}" alt="" draggable="false" decoding="async"${kind === 'characters' ? ' fetchpriority="high"' : ''}></span>
      <span class="guide-category-icon" aria-hidden="true">${badge}</span>
      <span class="guide-category-text">${kind === 'onslaught' ? `<span class="guide-category-heading">${title}</span><span class="guide-category-copy">${copy}</span>` : `<h2>${title}</h2><p>${copy}</p>`}</span>
      <span class="guide-category-action">${kind !== 'characters' ? 'View rotation <span aria-hidden="true">→</span>' : 'Browse characters <span aria-hidden="true">→</span>'}</span>`;
    return href ? `<a class="guide-category" data-category="${kind}" href="${e(href)}">${body}</a>`
      : `<article class="guide-category" data-category="${kind}" aria-disabled="true">${body}</article>`;
  };
  content.innerHTML = `<div class="guides-page guide-hub">
    <section class="guides-hero guide-hub-hero" aria-labelledby="guides-title">
      <div class="guides-hero-head"><div><p class="guide-eyebrow">Genshin Impact</p><h1 id="guides-title">Guides</h1>
        <p>Find a character build or get ready for your next challenge.</p>
        </div></div>
    </section>
    <section class="guide-category-grid" aria-label="Guide categories">
      ${category('characters', 'Character Guides', 'Weapons, artifacts, teams and rotations for each character.', characterPath)}
      ${category('onslaught', 'Stygian Onslaught', 'Check the rotation, enemy mechanics and combat advantages.', route('stygian-onslaught', params))}
      ${category('abyss', 'Spiral Abyss', 'Floor strategies and tips for chamber clears.', route('spiral-abyss', params))}
    </section>
    <section class="guide-hub-banners" data-guide-banners aria-label="Current banners" aria-live="polite" aria-busy="true">${guideBannerSkeleton()}</section>
    <section class="guide-hub-latest" data-guide-latest aria-labelledby="guide-latest-title" hidden>
      <div class="guide-banner-head"><h2 class="guide-banner-title" id="guide-latest-title">Latest Character Guides</h2><a href="${e(characterPath)}" class="guide-banner-calendar">View all <span aria-hidden="true">→</span></a></div>
      <ul class="guide-grid guide-latest-row" data-guide-latest-list></ul>
    </section>
  </div>`;
  const page = content.querySelector('.guide-hub');
  for (const image of page.querySelectorAll('.guide-category img')) image.addEventListener('error', () => image.remove(), { once: true });
  page.addEventListener('contextmenu', event => { if (event.target.closest?.('.guide-banner-art')) event.preventDefault(); });
  page.addEventListener('dragstart', event => { if (event.target.matches?.('.guide-banner-art img')) event.preventDefault(); });
  const characters = await roster().catch(() => []);
  if (!isCurrent()) return;
  const byName = new Map(characters.map(character => [character.name, character]));
  // A short shelf of the newest guides, so the hub has something to open right away.
  const available = characters.filter(character => previewRoster || store.published(character.slug));
  const latest = available.slice(0, 6);
  const latestRoot = content.querySelector('[data-guide-latest]');
  if (latest.length) {
    const list = latestRoot.querySelector('[data-guide-latest-list]');
    list.innerHTML = latest.map((character, index) => characterCard(character, guideState(character.slug, actor), index)).join('');
    list.addEventListener('error', event => {
      const image = event.target;
      if (image.matches?.('img.guide-card-attribute-icon')) image.replaceWith(image.alt);
      else if (image.matches?.('.guide-card-art img')) {
        const fallback = image.dataset.original || image.dataset.portrait;
        delete image.dataset.original;
        if (fallback && image.src !== fallback) { image.src = fallback; return; }
        image.parentElement.classList.add('is-portrait');
        image.remove();
      }
    }, true);
    for (const image of list.querySelectorAll('img[data-src]')) { image.src = image.dataset.src; delete image.dataset.src; }
    latestRoot.hidden = false;
  }
  // Banners follow the Events calendar and refresh on their own.
  const bannerRoot = content.querySelector('[data-guide-banners]');
  let feed = readCalendarCache(storage('localStorage'));
  let key;
  let feedReady = Boolean(feed?.entries?.length);
  const paintBanners = () => {
    if (!isCurrent() || !feedReady) return;
    const now = clock();
    const { state, leads: banners } = guideBanners(feed?.entries ?? [], server, now);
    const leads = state === 'live' ? banners.filter(lead => previewRoster || store.published(slugify(lead.name))) : [];
    const nextKey = state + JSON.stringify(leads.map(lead => [lead.name, lead.target, lead.icon]));
    if (nextKey === key) {
      // Update the countdown without replacing a link the reader may be focused on.
      for (const [index, timer] of [...bannerRoot.querySelectorAll('.guide-timer span')].entries()) {
        const [days, hours, minutes] = timeLeft(leads.filter(lead => lead.target)[index].target, now);
        const text = 'Ends in ' + (days ? `${days}d ${hours}h` : `${hours}h ${minutes}m`);
        if (timer.textContent !== text) timer.textContent = text;
      }
      return;
    }
    key = nextKey;
    bannerRoot.hidden = leads.length === 0;
    bannerRoot.dataset.state = state;
    bannerRoot.setAttribute('aria-busy','false');
    bannerRoot.innerHTML = leads.length
      ? `<div class="guide-banner-head"><h2 class="guide-banner-title">On the banner now</h2><a href="#events" class="guide-banner-calendar" title="Banner times: ${e(servers[server].name)}">Events <span aria-hidden="true">↗</span></a></div>
         <div class="guide-banner-row">${leads.map(lead => bannerCard(lead, byName.get(lead.name), actor, now)).join('')}</div>`
      : '';
  };
  paintBanners();
  const controller = new AbortController();
  let nextFetch = feed ? feed.cachedAt + refreshMs : 0;
  const refresh = () => {
    if (!isCurrent()) { clearInterval(timer); controller.abort(); return; }
    paintBanners();
    if (Date.now() < nextFetch) return;
    nextFetch = Date.now() + refreshMs;
    fetchCalendar(storage('localStorage'), controller.signal).then(result => { feed = result; }).catch(() => {}).finally(() => { feedReady = true; paintBanners(); });
  };
  const timer = setInterval(refresh, 30_000);
  refresh();
  return () => { clearInterval(timer); controller.abort(); };
}

async function showCharacterGuides(content, { params, isCurrent }) {
  const actor = guideReader;
  // Dev keeps unfinished entries for artwork/editor QA. This opt-in shows the launch roster.
  const previewRoster = demoAvailable() && params.get('published') !== '1';
  const publishedCount = store.allPublished().length;
  const initialQuery = (params.get('q') || '').slice(0, 80);
  const gridKey = JSON.stringify([actor.id, actor.role, previewRoster, initialQuery]);
  const cached = previousGrid?.key === gridKey ? previousGrid : null;
  previousGrid = null;
  content.innerHTML = `<div class="guides-page">
    <a class="back guide-category-back" href="#guides"><span aria-hidden="true">←</span> Guides</a>
    <section class="guides-section" aria-labelledby="guides-all">
      <div class="guides-section-head"><h1 id="guides-all">Character Guides</h1>
      <p class="guide-result-count" data-guide-count role="status">Loading characters…</p></div>
      <form class="guide-filters" role="search" data-guide-filters>
        <label class="guide-filter-search"><span class="sr-only">Search characters</span>${icon('search', 18)}<input type="search" name="q" placeholder="Search characters…" maxlength="80" autocomplete="off"></label>
        <details class="guide-filter-options">
          <summary>Filters<span data-guide-filter-count aria-hidden="true"></span></summary>
          <div class="guide-filter-body">
            ${guideFacet('element','Element',Object.entries(guideFilterElements).map(([element, asset]) => [element,gameImage(gameAsset('UI_Buff_Element_' + asset))]))}
            <details class="guide-weapon-menu" data-guide-weapons>
              <summary><span data-guide-weapon-label>Weapon</span></summary>
              ${guideFacet('weapon','Weapon',Object.keys(guideFilterWeapons).map(weapon => [weapon,guideWeaponIcon(weapon)]))}
            </details>
            ${guideFacet('rarity','Rarity',[['5','','5★'],['4','','4★']])}
            ${guideFacet('role','Role',tierRoles.map(role => [role,'',role]))}
          </div>
        </details>
        <button type="reset" class="guide-filter-clear" hidden><span aria-hidden="true">×</span> Clear</button>
      </form>
      <ul class="guide-grid" id="guides-results" data-guide-all aria-busy="true">${cached ? "" : guideRosterSkeleton(previewRoster, publishedCount)}</ul>
    </section>
  </div>`;
  const page = content.querySelector('.guides-page');
  // Desktop always shows the filters, with the weapons in a menu. Phones fold all of them together.
  const filterPanel = content.querySelector('.guide-filter-options');
  const weaponMenu = content.querySelector('[data-guide-weapons]');
  const wide = globalThis.matchMedia?.('(min-width: 681px)');
  const syncFilterPanel = () => { if (wide?.matches) filterPanel.open = true; weaponMenu.open = !wide?.matches; };
  syncFilterPanel();
  wide?.addEventListener?.('change', syncFilterPanel);
  const protectedImage = '.guide-card-art, .guide-card-attribute, .guide-filters .game-filter-icon, .guide-banner-art';
  page.addEventListener('contextmenu', event => { if (event.target.closest?.(protectedImage)) event.preventDefault(); });
  page.addEventListener('dragstart', event => { if (event.target.matches?.('img') && event.target.closest(protectedImage)) event.preventDefault(); });
  let characters = [];
  let rosterFailed = false;
  try { characters = await roster(); } catch { rosterFailed = true; }
  if (!isCurrent()) { wide?.removeEventListener?.('change', syncFilterPanel); return; }

  // All Guides: newest characters first, with search and filters.
  const filters = content.querySelector('[data-guide-filters]');
  const list = content.querySelector('[data-guide-all]');
  const count = content.querySelector('[data-guide-count]');
  const filterCount = content.querySelector('[data-guide-filter-count]');
  const cards = cached?.cards ?? new Map();
  filters.elements.namedItem('q').value = initialQuery;
  if (cached?.values) {
    for (const [name, value] of cached.values) filters.elements.namedItem(name).value = value;
  }
  const clear = filters.querySelector('.guide-filter-clear');
  const weaponLabel = filters.querySelector('[data-guide-weapon-label]');
  const chosen = name => filters.elements.namedItem(name).value;
  const reveal = image => {
    if (!image.dataset.src) return;
    image.src = image.dataset.src;
    delete image.dataset.src;
  };
  // Load about two rows ahead, including after a jump back down the list.
  const observer = typeof IntersectionObserver === 'undefined' ? null :
    new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !isCurrent() || !list.contains(target)) continue;
        observer.unobserve(target);
        reveal(target);
      }
    }, { rootMargin: '460px 0px' });
  list.addEventListener('error', event => {
    const image = event.target;
    if (image.matches?.('img.guide-card-attribute-icon')) image.replaceWith(image.alt);
    else if (image.matches?.('.guide-card-art img')) {
      if (image.dataset.original) {
        image.src = image.dataset.original;
        delete image.dataset.original;
        return;
      }
      const fallback = image.dataset.portrait;
      image.removeAttribute('data-portrait');
      image.parentElement.classList.add('is-portrait');
      if (fallback) image.src = fallback;
      else image.remove();
    }
  }, true);
  // Reuse nodes across filters and visits. Refresh status when a guide changes.
  const fragment = document.createDocumentFragment();
  for (const [index, character] of characters.entries()) {
    if (!previewRoster && !store.published(character.slug)) {
      cards.delete(character);
      continue;
    }
    const state = guideState(character.slug, actor);
    let card = cards.get(character);
    if (!card || card.firstElementChild.dataset.guideState !== state) {
      const template = document.createElement('template');
      template.innerHTML = characterCard(character, state, index);
      card = template.content.firstElementChild;
      cards.set(character, card);
    }
    fragment.append(card);
  }
  const empty = document.createElement('li');
  empty.className = 'guide-empty';
  empty.textContent = !previewRoster && !publishedCount ? 'No guides have been published yet.' : 'No characters match these filters.';
  list.replaceChildren(fragment, empty);
  const facets = ['element', 'weapon', 'rarity', 'role'], active = new Map();
  const paint = () => {
    list.setAttribute('aria-busy','false');
    if (rosterFailed) {
      count.textContent='';
      list.innerHTML = '<li class="guide-empty">The character list could not be loaded. Try reloading.</li>';
      return;
    }
    const query = filters.elements.namedItem('q').value.trim().toLowerCase();
    const role = filters.elements.namedItem('role').value;
    const element = filters.elements.namedItem('element').value;
    const weapon = filters.elements.namedItem('weapon').value;
    const rarity = filters.elements.namedItem('rarity').value;
    const enabledFilters = [role, element, weapon, rarity].filter(Boolean).length;
    filterCount.textContent = enabledFilters ? ` · ${enabledFilters}` : '';
    clear.hidden = !enabledFilters && !query;
    weaponLabel.textContent = weapon || 'Weapon';
    weaponMenu.toggleAttribute('data-chosen', Boolean(weapon));
    for (const name of facets) active.set(name, chosen(name));
    const rows = characters.filter(character => (previewRoster || store.published(character.slug)) && (!query || character.name.toLowerCase().includes(query)) &&
      (!element || character.element === element) && (!weapon || character.weapon === weapon) &&
      (!rarity || Number(character.rarity) === Number(rarity)) && (!role || character.roles.includes(role)));
    const visible = new Set(rows);
    for (const [character, card] of cards) {
      const show = visible.has(character);
      card.style.display = show ? '' : 'none';
      if (!show) continue;
      const image = card.querySelector('img[data-src]');
      if (image && observer) observer.observe(image);
      else if (image) reveal(image);
    }
    empty.style.display = rows.length ? 'none' : '';
    count.textContent = `${rows.length} ${rows.length === 1 ? 'character' : 'characters'}`;
  };
  filters.addEventListener('input', paint);
  filters.addEventListener('click', event => {
    const input = event.target;
    if (!input.matches?.('input[type="radio"]')) return;
    if (active.get(input.name) === input.value) { input.checked = false; paint(); }
    if (input.name === 'weapon' && wide?.matches && event.detail) weaponMenu.open = false;
  });
  // Browsers ignore Space on a chosen radio button; here it clears the option like a second click.
  filters.addEventListener('keydown', event => {
    const input = event.target;
    if (event.key !== ' ' || event.repeat || !input.matches?.('input[type="radio"]') || !input.checked) return;
    event.preventDefault();
    input.checked = false;
    paint();
  });
  const closeWeapons = event => {
    if (!wide?.matches || !weaponMenu.open) return;
    if (event.type === 'keydown') {
      if (event.key !== 'Escape') return;
      weaponMenu.querySelector('summary').focus();
    } else if (weaponMenu.contains(event.target)) return;
    weaponMenu.open = false;
  };
  document.addEventListener('pointerdown', closeWeapons);
  document.addEventListener('keydown', closeWeapons);
  filters.addEventListener('submit', event => event.preventDefault());
  filters.addEventListener('reset', () => requestAnimationFrame(paint));
  filters.addEventListener('error', event => {
    if (event.target.matches?.('img.game-filter-icon')) event.target.remove();
  }, true);
  for (const image of filters.querySelectorAll('img.game-filter-icon')) if (image.complete && !image.naturalWidth) image.remove();
  paint();

  if (cached?.scrollY) requestAnimationFrame(() => {
    if (isCurrent()) window.scrollTo({top: cached.scrollY, behavior:'instant'});
  });
  return () => {
    observer?.disconnect();
    wide?.removeEventListener?.('change', syncFilterPanel);
    document.removeEventListener('pointerdown', closeWeapons);
    document.removeEventListener('keydown', closeWeapons);
    if (rosterFailed) return;
    const values = [...new FormData(filters)];
    previousGrid = {key: gridKey, cards, values, scrollY: window.scrollY};
    // Release the former page, including its listeners.
    list.replaceChildren();
  };
}

// ---------- Guide page ----------
const itemKey = name => String(name ?? '').normalize('NFKC').replace(/[‘’]/g, "'").trim().toLowerCase();
const guideItem = (catalogue, category, name) => catalogue[category]?.get(itemKey(name));
function guideDatabaseAttrs(item, category, label) {
  const id = String(item?.id ?? '');
  if (!/^\d{1,10}$/.test(id) || Number(id) === 0) return '';
  const href = databasePreviewHref(category, id);
  return ` href="${e(href)}" data-ranking-link data-ranking-category="${category}" data-ranking-id="${id}" aria-label="${e(label + ' in LeyraDatabase')}"`;
}
function guideDatabaseLink(item, category, label, content) {
  const attrs = guideDatabaseAttrs(item, category, label);
  return attrs ? `<a class="guide-db-link"${attrs}>${content}</a>` : content;
}
const talentOrder = style => (style.talents?.order?.list ?? []).filter(item => String(item).trim().toLowerCase() !== 'character level 90');
const buildSections = new Set(['guide-weapons','guide-artifacts']);
function guideSectionBlock([id, title, glyph, body]) {
  const level = buildSections.has(id) ? 'h3' : 'h2';
  return `<section class="guide-block" id="${id}" aria-labelledby="${id}-title"><${level} id="${id}-title" tabindex="-1"><span class="guide-section-icon">${icon(glyph, 17)}</span>${e(title)}</${level}>${body}</section>`;
}
function guideBuildBlocks(blocks) {
  const gear=blocks.filter(([id])=>buildSections.has(id));
  const other=blocks.filter(([id])=>!buildSections.has(id));
  return (gear.length ? `<section class="guide-build-panel" aria-labelledby="guide-build-title"><h2 id="guide-build-title">Build</h2>${gear.map(guideSectionBlock).join('')}</section>` : '') + other.map(guideSectionBlock).join('');
}

// The same local icon represents each slot regardless of the recommended set.
const guideSlotIcons = {
  sands: new URL('../assets/guide-icons/artifact-sands.png', import.meta.url).href,
  goblet: new URL('../assets/guide-icons/artifact-goblet.png', import.meta.url).href,
  circlet: new URL('../assets/guide-icons/artifact-circlet.png', import.meta.url).href,
};
function guideStatSlot(key, label, value) {
  const symbol = `<img src="${e(guideSlotIcons[key])}" alt="" width="20" height="20" decoding="async">`;
  return `<div class="guide-stat-slot" data-slot="${key}"><dt><span class="guide-stat-art" aria-hidden="true">${symbol}</span>${label}</dt><dd>${e(value || '—')}</dd></div>`;
}

function guideStatTargets(goals) {
  const clean = value => typeof value === 'string' ? value.trim() : '';
  const rows = Array.isArray(goals?.rows)
    ? goals.rows.filter(row => clean(row?.stat) && clean(row?.value))
    : [];
  if (!rows.length) return '';
  const note = clean(goals.note);
  return `<details class="guide-stat-targets" open><summary>Stat targets</summary><div class="guide-stat-targets-content">
    ${note ? `<p>${e(note)}</p>` : ''}
    <table aria-label="Stat targets"><thead><tr><th scope="col">Stat</th><th scope="col">Target</th></tr></thead><tbody>
      ${rows.map(row => `<tr><th scope="row">${e(clean(row.stat))}</th><td>${e(clean(row.value))}${clean(row.note) ? `<small>${e(clean(row.note))}</small>` : ''}</td></tr>`).join('')}
    </tbody></table>
  </div></details>`;
}

function performance(row, peers) {
  if (!row.basis?.trim()) return '';
  const meters = ['teamDps','personal'].map(key=>{
    const value = Number(row[key]);
    if (!Number.isFinite(value) || value<=0) return '';
    const max = Math.max(100,...peers.filter(item=>item.basis && Number.isFinite(Number(item[key]))).map(item=>Number(item[key])));
    const label = key==='personal' ? 'Personal DPS' : 'Team DPS';
    return `<span class="gi-bar" data-damage="${key}"><span>${label}</span><b>${value}%</b><meter max="${max}" value="${value}" aria-label="${label}"></meter></span>`;
  }).join('');
  return meters ? `<span class="gi-metrics">${meters}<small>${e(row.basis)}</small></span>` : '';
}

function guideSections(guide, style, catalogue, archiveCharacter) {
  const member = name => {
    const character = catalogue.byName.get(name);
    const role = character?.roles?.[0] || character?.element || '';
    const element = character?.element;
    const mark = guideElementIcon(element);
    return `<li data-element="${e(element || '')}">
      <span class="gi-portrait">${portrait(character,108)}${mark ? `<img class="gi-element" alt="${e(element)}" src="${e(mark)}" width="24" height="24">` : ''}</span>
      <strong>${e(name)}</strong><small>${e(role)}</small></li>`;
  };
  const swaps = team => {
    const {bySlot,suggestions} = teamSwapLists(team);
    const groups = Object.entries(bySlot).map(([slot, alternatives])=>{
      const index = Number(slot)-1;
      const original = team.members[index];
      return `<div class="gi-filter" data-slot-index="${index}" role="group" aria-label="Replace ${e(original)}"><span>Replace ${e(original)}</span>${[original,...alternatives].map((name,i)=>
        `<button type="button" aria-pressed="${i===0}" data-swap>${e(name)}</button><template>${member(name)}</template>`).join('')}</div>`;
    }).join('');
    return groups+(suggestions.length?`<ul class="guide-team-members guide-team-alternatives" aria-label="Alternative characters">${suggestions.map(member).join('')}</ul>`:'');
  };
  const teams = (style.teams ?? []).map(team => `<article class="guide-team"><h3>${e(team.name)} ${team.difficulty ? `<small> · ${e(team.difficulty)}</small>` : ''}</h3>
    <ul class="guide-team-members">${(team.members ?? []).map(member).join('')}</ul>
    ${swaps(team)}</article>`).join('');
  const weapons = guide.weapons.map((weapon, index) => {
    const value = Number(weapon.rarity ?? catalogue.weaponRarity(weapon.name));
    const rarity = Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
    const item = guideItem(catalogue, 'weapons', weapon.name);
    const image = guideItemImage(item, 48);
    const attrs = guideDatabaseAttrs(item, 'weapons', weapon.name);
    const tag = attrs ? 'a' : 'div';
    return `<li data-budget="${weapon.rank === 'Budget'}"><${tag} class="guide-weapon-card${attrs ? ' guide-db-link' : ''}" data-rarity="${rarity ?? 'unknown'}"${attrs}>
      ${image ? `<span class="guide-weapon-icon">${image}</span>` : ''}
      <div class="guide-weapon-info">
        <h3><span class="gi-number">#${index+1}</span> ${e(weapon.name)} ${e(weapon.refinement || '')}</h3>
        ${performance(weapon,guide.weapons)}
        ${rarity || weapon.rank ? `<div class="guide-weapon-tags">
          ${rarity ? `<span class="guide-weapon-rarity"><span aria-hidden="true">${rarity} ★</span><span class="sr-only">${rarity}-star weapon</span></span>` : ''}
          ${weapon.rank ? `<span class="guide-rank" data-rank="${e(String(weapon.rank).toLowerCase())}">${e(weapon.rank)}</span>` : ''}
        </div>` : ''}
        ${weapon.note ? `<p>${e(weapon.note)}</p>` : ''}
      </div>
    </${tag}></li>`;
  }).join('');
  const artifacts = style.artifacts ?? {};
  const main = artifacts.main ?? {};
  const setCards=(artifacts.sets ?? []).map((set,index) => {
    const item = guideItem(catalogue, 'artifacts', set.name);
    const heading = `<span class="gi-number">#${index+1}</span>${guideItemImage(item, 40)}<strong>${set.pieces ? e(set.pieces) + 'pc ' : ''}${e(set.name)}</strong>`;
    return `<div class="guide-set guide-set-media"><div class="guide-set-title">${guideDatabaseLink(item, 'artifacts', set.name, heading)}${set.rank ? `<span class="guide-rank" data-rank="${e(String(set.rank).toLowerCase())}">${e(set.rank)}</span>` : ''}</div>${set.note ? `<p>${e(set.note)}</p>` : ''}</div>`;
  }).join('');
  const artifactBody = `${setCards ? `<div class="guide-set-grid">${setCards}</div>` : ''}
    ${[main.sands, main.goblet, main.circlet].some(Boolean) ? `<dl class="guide-mainstats">
      ${guideStatSlot('sands','Sands',main.sands)}${guideStatSlot('goblet','Goblet',main.goblet)}${guideStatSlot('circlet','Circlet',main.circlet)}
    </dl>${artifacts.mainNote?.text ? `<p class="guide-note">${e(artifacts.mainNote.text)}</p>` : ''}` : ''}
    ${artifacts.subs?.list?.length ? `<p><strong>Substats:</strong> ${artifacts.subs.list.map(value=>`<span class="gi-sub">${e(value)}</span>`).join(' › ')}</p>` : ''}
    ${guideStatTargets(style.statTargets)}`;
  const order = talentOrder(style);
  const talentStep = item => {
    const src = gameImage(gameAsset(localTalentIconName(talentIconName(archiveCharacter, item), name => localGameIcons.has(name))));
    return `<li class="guide-talent${src ? '' : ' is-plain'}">${src ? `<span class="guide-talent-icon"><img src="${e(src)}" alt="" width="40" height="40" decoding="async" loading="lazy" referrerpolicy="no-referrer" data-talent-icon></span>` : ''}<span class="guide-talent-label">${e(item)}</span></li>`;
  };
  const talentArrow = '<li class="guide-talent-arrow" aria-hidden="true"><svg viewBox="0 0 24 12" width="22" height="11"><path d="M1 6h19M15 1.5 20.5 6 15 10.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></li>';
  const levels = (style.talents?.targets ?? []).map(target=>`<li><strong>${e(target.talent)}</strong> · ${/^\d+$/.test(target.level)?'Lv. ':''}${e(target.level)}<small>${e(target.note ?? '')}</small></li>`).join('');
  const talentBody = order.length ? `<ol class="guide-talent-order" aria-label="Talent priority, highest first">${order.map(talentStep).join(talentArrow)}</ol>` : '';
  const er = (style.er ?? []).length ? `<table class="guide-table"><tbody>${style.er.map(row => `<tr><th scope="row">${e(row.label)}</th><td>${e(row.value)}</td></tr>`).join('')}</tbody></table>` : '';
  const cons = [...(guide.constellations ?? [])].sort((a,b)=>a.level.localeCompare(b.level)).map(row => {
    const info = constellationInfo(archiveCharacter, row.level);
    const src = info.icon ? gameImage(gameAsset(info.icon)) : '';
    return `<li class="guide-cons-row">${row.stop ? '<strong class="gi-stop">Recommended stopping point</strong>' : ''}
      <span class="guide-cons-badge">${src ? `<span class="guide-cons-icon"><img src="${e(src)}" alt="" width="40" height="40" decoding="async" loading="lazy" referrerpolicy="no-referrer" data-cons-icon></span>` : ''}<strong>${e(row.level)}</strong></span>
      <span class="guide-cons-copy">${info.name || row.rank ? `<span class="guide-cons-head">${row.rank ? `<span class="guide-rank" data-rank="${e(row.rank.toLowerCase())}">${e(row.rank)}</span>` : ''}${info.name ? `<span class="guide-cons-name">${e(info.name)}</span>` : ''}</span>` : ''}${performance(row,guide.constellations)}<span class="guide-cons-note">${e(row.note ?? '')}</span></span>
    </li>`;
  }).join('');
  // Rotation shorthand (N4, E, Q) as small keys, with a legend of this character's own talent icons.
  const rotationToken = /(^|[^A-Za-z0-9])(N[1-9]?|[th]?E|Q)(?![A-Za-z0-9])/g;
  const keyLabels = { N: 'Normal Attack', E: 'Elemental Skill', Q: 'Elemental Burst' };
  const usedKeys = new Set();
  const keycap = token => {
    const key = token.endsWith('E') ? 'E' : token[0];
    const action = token==='hE' ? 'Hold ' : token==='tE' ? 'Tap ' : '';
    const hits = key==='N' && token.length>1 ? ' × '+token[1] : '';
    const label = action+keyLabels[key]+hits;
    usedKeys.add(key);
    return `<kbd class="guide-key" data-action-key="${key}" aria-label="${label}" title="${label}">${token}</kbd>`;
  };
  const names = new Set((style.teams ?? []).flatMap(team=>team.members ?? []));
  const rotation = (style.rotation ?? []).map(step => {
    const text = e(step.text).replace(rotationToken, (_,lead,token)=>lead+keycap(token));
    const sequence = text.split('→').map(part=>{
      const name = [...names].find(name=>part.trim().startsWith(e(name)+' ') || part.includes(': '+e(name)+' '));
      if (!name) return part;
      const start = part.indexOf(e(name));
      return part.slice(0,start)+`<span class="gi-move"><span class="gi-actor">${portrait(catalogue.byName.get(name),28)}${e(name)}</span>${part.slice(start+e(name).length).trim()}</span>`;
    }).join(' → ');
    return `<li><span class="guide-step-text">${sequence}</span></li>`;
  }).join('');
  const rotationLegend = usedKeys.size ? `<ul class="guide-key-legend" aria-label="Rotation shorthand">${['N','E','Q'].filter(key => usedKeys.has(key)).map(key => {
    const src = gameImage(gameAsset(localTalentIconName(talentIconName(archiveCharacter, keyLabels[key]), name => localGameIcons.has(name))));
    return `<li><span class="guide-key-icon">${src ? `<img src="${e(src)}" alt="" width="28" height="28" decoding="async" loading="lazy" referrerpolicy="no-referrer" data-key-icon>` : ''}</span>${keycap(key)}<span>${keyLabels[key]}</span></li>`;
  }).join('')}</ul>` : '';
  const why = (style.why ?? []).map(step => `<li>${e(step.text)}</li>`).join('');
  const budget = guide.weapons.some(row=>row.rank==='Budget');
  const filter = budget ? `<div class="gi-filter"><button type="button" aria-pressed="true" data-filter="all">All weapons</button><button type="button" aria-pressed="false" data-filter="budget">Budget</button></div>` : '';
  const measures = guide.weapons.some(row=>row.basis && Number(row.personal)>0 && Number(row.teamDps)>0)
    ? '<div class="gi-filter"><button type="button" aria-pressed="true" data-metric="teamDps">Team DPS</button><button type="button" aria-pressed="false" data-metric="personal">Personal DPS</button></div>' : '';
  const gear = [
    ['guide-weapons','Weapon ranking','sword',weapons ? filter+measures+`<ol class="guide-weapons">${weapons}</ol>` : ''],
    ['guide-artifacts','Artifacts and stats','builds',artifactBody.trim()],
    ['guide-talents','Talent priority','spark',talentBody.trim()+(levels ? `<ul class="gi-levels">${levels}</ul>` : '')],
    ['guide-er','Energy Recharge','energy',er],
  ].filter(row=>row[3]);
  const section = (id,title,glyph,html) => html ? guideSectionBlock([id,title,glyph,html]) : '';
  const citations = (guide.sources ?? []).filter(source=>/^https:\/\//.test(source.url));
  const sources = citations.length ? `<details class="gi-sources"><summary>Sources &amp; versions</summary>${citations.map(source=>
    `<p><a target="_blank" rel="noopener noreferrer" href="${e(source.url)}">${e(source.label)} ↗</a> · ${e(source.version)}</p>`).join('')}</details>` : '';
  const overview = section('guide-why','Why it works','notes',why && `<ul class="guide-why">${why}</ul>`);
  const teamView = section('guide-teams','Recommended teams','users',teams && `<div class="guide-teams">${teams}</div>`) +
    section('guide-rotation','Rotation','target',rotation && `${rotationLegend}<ol class="guide-steps">${rotation}</ol>`);
  const pages = [
    ['build','Build',guideBuildBlocks(gear)],
    ['teams','Teams & rotation',teamView],
    ['constellations','Constellations',section('guide-constellations','Constellations','star',cons && `<ol class="guide-cons">${cons}</ol>`)],
    ['notes','Guide notes',overview+sources],
    ['statistics','Statistics',section('guide-statistics','Public build statistics','builds','<div data-usage></div>')],
    ['compare','Compare my build',section('guide-compare','Compare my build','target',compareForm)],
  ].filter(row=>row[2]);
  return readerPanels(pages,true);
}

function readerPanels(pages, includeOverview = false) {
  const tabs = pages.filter(([id])=>id!=='notes' && id!=='build');
  if (includeOverview) tabs.unshift(['overview','Overview']);
  const allIds = pages.map(([id])=>'gi-'+id).join(' ');
  return `<nav class="gi-nav" aria-label="Guide sections">${tabs.map(([id,label])=>
    `<button type="button" data-panel="${id}" aria-controls="${id==='overview' ? allIds : 'gi-'+id}">${label}</button>`).join('')}</nav>
    ${pages.map(([id,label,html])=>`<section class="guide-reading-content" aria-label="${label}" id="gi-${id}" hidden>${html}</section>`).join('')}`;
}

// Use the same reviewed local equipment supplement as Database. No remote API is required.
const guideEquipmentCatalogue = category => publishedCatalogue(category).catch(() => []);

async function catalogueHelpers() {
  const [characters, weapons, artifacts] = await Promise.all([roster(), guideEquipmentCatalogue('weapons'), guideEquipmentCatalogue('artifacts')]);
  const weaponMap = new Map(weapons.map(row => [itemKey(row.name), row]));
  return { byName: new Map(characters.map(row => [row.name,row])), weapons:weaponMap, artifacts:new Map(artifacts.map(row => [itemKey(row.name), row])), weaponRarity: name => weaponMap.get(itemKey(name))?.rarity ?? 0 };
}

function emptyGuideBody() {
  return readerPanels([['statistics','Statistics',guideSectionBlock(['guide-statistics','Public build statistics','builds',
    '<button type="button" class="button" data-load-usage>Load statistics</button><div data-usage></div>'])]]);
}

async function guideArchiveCharacter(catalogue, name) {
  const character = catalogue.byName.get(name);
  if (!character) return { name };
  try {
    const data = await publishedGameDetail('characters', character.id);
    return data?.item ? { ...character, ...data.item } : character;
  } catch { return character; }
}
function connectReader(content, guide, style, params, preview) {
  const tabs = [...content.querySelectorAll('.gi-nav button')];
  if (!tabs.length) return;
  const stats = connectInsights(content,guide,style,preview);
  content.querySelector('[data-load-usage]')?.addEventListener('click',event=>{event.currentTarget.remove();stats();});
  const panels = content.querySelectorAll('[data-guide-body] > .guide-reading-content');
  const usage = content.querySelector('[data-usage]');
  const observer = usage && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(entries=>{
    if (entries.some(entry=>entry.isIntersecting)) {
      observer.disconnect();
      stats();
    }
  },{rootMargin:'320px'}) : null;
  const show = (button,user) => {
    const key = button.dataset.panel;
    for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab===button));
    for (const panel of panels) panel.hidden = key!=='overview' && panel.id!=='gi-'+key;
    observer?.disconnect();
    if (key==='overview' && observer) observer.observe(usage);
    else if ((key==='statistics' || key==='overview') && !content.querySelector('[data-load-usage]')) stats();
    if (user) {
      params.set('section',key);
      history.replaceState(history.state,'',routeHref(route(guide.slug,params)));
      const nav = button.parentElement;
      const body = nav.parentElement;
      const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0;
      if (body.getBoundingClientRect().top < header || body.getBoundingClientRect().top > innerHeight*.55) body.scrollIntoView({block:'start'});
    }
    const track=button.parentElement;
    if (button.offsetLeft < track.scrollLeft || button.offsetLeft+button.offsetWidth > track.scrollLeft+track.clientWidth)
      track.scrollLeft = button.offsetLeft - (track.clientWidth - button.offsetWidth)/2;
  };
  for (const tab of tabs) tab.addEventListener('click',()=>show(tab,true));
  show(tabs.find(tab=>tab.dataset.panel===params.get('section')) ?? tabs[0],false);
  for (const swap of content.querySelectorAll('[data-swap]')) swap.addEventListener('click',()=>{
    const choices=swap.parentElement;
    const roster=choices.closest('.guide-team')?.querySelector(':scope > .guide-team-members');
    const index=Number(choices.dataset.slotIndex);
    const target=roster?.children[index];
    if (!target || [...roster.children].some((slot,i)=>i!==index && slot.querySelector('strong')?.textContent === swap.textContent)) return;
    for (const button of choices.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button===swap));
    target.replaceWith(swap.nextElementSibling.content.cloneNode(true));
  });
  const metrics = content.querySelectorAll('[data-metric]');
  for (const button of metrics) button.addEventListener('click',()=>{
    for (const other of metrics) other.setAttribute('aria-pressed',String(other===button));
    for (const bar of content.querySelectorAll('.guide-weapons [data-damage]')) bar.hidden = bar.dataset.damage!==button.dataset.metric;
  });
  metrics[0]?.click();
  for (const button of content.querySelectorAll('[data-filter]')) button.addEventListener('click',()=>{
    for (const other of button.parentElement.children) other.setAttribute('aria-pressed',String(other===button));
    for (const row of content.querySelectorAll('[data-budget]')) row.hidden = button.dataset.filter==='budget' && row.dataset.budget!=='true';
  });
  return () => observer?.disconnect();
}

function renderGuide(content, guide, { params, catalogue, archiveCharacter, banner = '', actions = '', empty = false, preview = {} }) {
  preview.disconnect?.();
  preview.disconnect = undefined;
  const styles = guide.playstyles ?? [];
  const styleId = styles.some(style => style.id === params.get('style')) ? params.get('style') : styles[0]?.id;
  const style = styles.find(item => item.id === styleId) ?? styles[0] ?? {};
  const selected = {...guide, weapons:style.weapons?.length ? style.weapons : guide.weapons ?? []};
  const meta = [guide.patch && `For Version ${e(guide.patch)}`, guide.updatedAt && `Updated ${e(guide.updatedAt)}`, guide.revision && `Revision ${e(guide.revision)}`].filter(Boolean).join(' · ');
  content.innerHTML = `<article class="guide-page guide-character-detail guide-editorial" data-guide="${e(guide.slug ?? '')}" data-guide-element="${e(String(archiveCharacter.element ?? '').toLowerCase())}">
    <nav class="character-detail-nav" aria-label="Character navigation">
      <a class="back" href="#guides/characters"><span aria-hidden="true">←</span> Characters</a>
      ${/^\d{1,10}$/.test(String(archiveCharacter.id ?? '')) ? `<a class="back" href="${e(routeHref('#characters/c-' + archiveCharacter.id))}">View Profile</a>` : ''}
    </nav>
    ${banner}
    ${gameArchiveHeader(archiveCharacter, 'characters', {
      kicker: 'Character Guide',
      heading: guide.character,
      compactFallback: true,
      extra: `<div class="guide-archive-extra">
        ${guide.tagline ? `<p class="guide-tagline">${e(guide.tagline)}</p>` : ''}
        ${meta ? `<p class="guide-meta">${meta}</p>` : ''}
        ${actions}
      </div>`,
    })}
    ${styles.length > 1 ? `<div class="guide-styles" role="group" aria-label="Playstyle"><p>Playstyle</p><div role="group">${styles.map(item =>
      `<button type="button" class="guide-style" data-style="${e(item.id)}" aria-pressed="${item.id === style.id}">${e(item.name)}</button>`).join('')}</div>
      <p class="guide-style-summary">${e(style.summary ?? '')}</p></div>` : style.summary ? `<p class="guide-style-summary">${e(style.summary)}</p>` : ''}
    <div data-guide-body>${empty ? emptyGuideBody() : guideSections(selected, style, catalogue, archiveCharacter)}</div>
  </article>`;
  // Keep the shared database header intact. Only decorate the two guide facts.
  for (const value of content.querySelectorAll('.game-banner .game-facts dd')) {
    const label = value.previousElementSibling?.textContent;
    const src = label === 'Element' ? guideElementIcon(value.textContent)
      : label === 'Weapon type' ? guideWeaponIcon(value.textContent) : '';
    if (!src) continue;
    const img = new Image(22,22);
    img.alt = '';
    img.className = 'gi-fact-icon';
    img.addEventListener('error',()=>img.remove(),{once:true});
    img.src = src;
    value.prepend(img);
  }
  // A talent icon that does not load leaves just its label: no broken image, no stand-in from another character.
  for (const image of content.querySelectorAll('img[data-talent-icon]')) {
    const drop = () => { image.closest('.guide-talent')?.classList.add('is-plain'); image.parentElement?.remove(); };
    if (image.complete && !image.naturalWidth) drop();
    else image.addEventListener('error', drop, { once: true });
  }
  for (const image of content.querySelectorAll('img[data-cons-icon], img[data-key-icon]')) {
    const drop = () => image.parentElement?.remove();
    if (image.complete && !image.naturalWidth) drop();
    else image.addEventListener('error', drop, { once: true });
  }
  const disconnectRanking = content.querySelector('[data-ranking-link]') ? connectRankingDetails(content) : null;
  const disconnectReader = connectReader(content, selected, style, params, preview);
  preview.disconnect=()=>{disconnectReader?.();disconnectRanking?.();};
  for (const button of content.querySelectorAll('[data-style]')) {
    button.addEventListener('click', () => {
      const next = new URLSearchParams(params);
      next.set('style', button.dataset.style);
      const scroll = window.scrollY;
      renderGuide(content, guide, { params: next, catalogue, archiveCharacter, banner, actions, empty, preview });
      connectReviewActions(content, currentActor());
      history.replaceState(history.state, '', routeHref(route(guide.slug, next)));
      window.scrollTo(0, scroll);
      content.querySelector(`[data-style="${CSS.escape(button.dataset.style)}"]`)?.focus();
    });
  }
  return () => { preview.disconnect?.(); preview.disconnect = undefined; };
}

export async function showGuide(content, slug, { params, isCurrent, rerender }) {
  const actor = currentActor();
  const catalogue = await catalogueHelpers().catch(() => ({ byName: new Map(), weaponRarity: () => 0 }));
  if (!isCurrent()) return;
  const draftId = params.get('draft');
  if (draftId) {
    let draft;
    try { draft = store.draft(actor, draftId); } catch (error) {
      content.innerHTML = `<div class="empty-state"><h1>Draft not available</h1><p>${e(error.message)}</p><a class="button" href="#guides">Back to Guides</a></div>`;
      return;
    }
    if (!draft) { content.innerHTML = '<div class="empty-state"><h1>Draft not found</h1><a class="button" href="#guides">Back to Guides</a></div>'; return; }
    const guide = { ...draft.content, slug: draft.slug, title: `${draft.content.character} Guide` };
    const banner = `<p class="guide-draft-banner" role="status">${icon('eye', 16)} Draft preview · ${e(statusText(draft.status))}. Readers still see ${store.published(draft.slug) ? 'the published version' : 'Guide coming soon'}.</p>`;
    const archiveCharacter = await guideArchiveCharacter(catalogue, guide.character);
    if (!isCurrent()) return;
    const disconnect = renderGuide(content, guide, { params, catalogue, archiveCharacter, banner, actions: reviewActions(actor, draft) });
    connectReviewActions(content, actor);
    return disconnect;
  }
  const published = store.published(slug);
  const known = published ? null : [...catalogue.byName.values()].find(character => character.slug === slug);
  if (!published && !known) {
    content.innerHTML = `<div class="guide-page guide-missing"><a class="back" href="#guides">${icon('spark', 14)} Guides</a>
      <section class="empty-state"><h1>Character guide not found</h1><a class="button" href="#guides/characters">Browse character guides</a></section></div>`;
    document.title = 'Leyra | Guide not found';
    return;
  }
  const guide = published ?? { character: known.name, slug, tagline: 'No guide has been published for this character yet.' };
  const archiveCharacter = await guideArchiveCharacter(catalogue, guide.character);
  if (!isCurrent()) return;
  const disconnect = renderGuide(content, guide, { params, catalogue, archiveCharacter, empty: !published });
  document.title = `Leyra | ${guide.character} Guide`;
  return disconnect;
}

// ---------- Studio: drafts, review and editor ----------
const statusText = status => ({ draft: 'Draft', in_review: 'Waiting for review', changes_requested: 'Changes requested' })[status] ?? status;

function reviewActions(actor, draft) {
  if (can.decide(actor, draft)) {
    return `<form class="guide-review" data-review="${e(draft.id)}">
      <p><strong>Review</strong> Check the recommendations and game version before publishing.</p>
      <label>Feedback for the creator<textarea name="feedback" rows="3" maxlength="2000" placeholder="What needs to change?"></textarea></label>
      <div class="guide-review-actions">
        ${can.edit(actor, draft) ? `<a class="button" href="${route('studio', 'edit=' + draft.id)}">${icon('pencil', 14)} Edit draft</a>` : ''}
        <button class="button primary" type="button" data-decision="publish">${icon('spark', 14)} Publish</button>
        <button class="button" type="button" data-decision="return">Return with feedback</button>
      </div><p class="guide-form-error" role="alert"></p></form>`;
  }
  if (can.edit(actor, draft)) return `<p class="guide-actions"><a class="button" href="${route('studio', 'edit=' + draft.id)}">${icon('pencil', 14)} Edit draft</a></p>`;
  return '';
}
function connectReviewActions(root, actor) {
  for (const form of root.querySelectorAll('[data-review]')) {
    const error = form.querySelector('.guide-form-error');
    for (const button of form.querySelectorAll('[data-decision]')) {
      button.addEventListener('click', () => {
        try {
          if (button.dataset.decision === 'publish') {
            const guide = store.publish(actor, form.dataset.review);
            navigate(route(guide.slug));
          } else {
            store.requestChanges(actor, form.dataset.review, form.feedback.value);
            navigate(route('studio'));
          }
        } catch (problem) { error.textContent = problem.message; }
      });
    }
  }
}

// Preserve existing metadata when readers edit recommendations.
const clean = object => Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined && value !== ''));
function styleEditor(style, index, ctx, active = index === 0) {
  const a = style.artifacts ?? {};
  const t = style.talents ?? {};
  const group = (id, title, hint, body) => `<section class="studio-group" data-studio-group="${id}" hidden><header><h3 tabindex="-1">${e(title)}</h3>${hint ? `<p>${e(hint)}</p>` : ''}</header>${body}</section>`;
  return `<fieldset class="guide-style-editor studio-style" data-style-index="${index}" data-style-base="${e(JSON.stringify(style))}" role="tabpanel"${active ? '' : ' hidden'}>
    <legend class="sr-only">Playstyle ${index + 1}</legend>
    <input type="hidden" name="id" value="${e(style.id ?? 'style-' + (index + 1))}">
    <div class="studio-style-basics" data-studio-group="studio-playstyles" hidden>
      <label class="guide-field"><span>Playstyle name</span><input name="name" value="${e(style.name ?? '')}" maxlength="60" placeholder="e.g. Triple Geo" data-style-name></label>
      <label class="guide-field"><span>When to play it</span><textarea name="summary" rows="2" placeholder="One or two sentences on when this setup is the right pick.">${e(style.summary ?? '')}</textarea></label>
    </div>
    ${group('studio-playstyles','Weapon overrides','Optional. Leave empty to use the shared weapon list.',listView('weapons',style.weapons ?? [],ctx))}
    ${group('studio-artifacts','Artifacts', 'Pick sets, then add stat priorities for each slot.', listView('sets', a.sets, ctx) + statsView(a, t, ctx, false) + listView('goals',style.statTargets?.rows,ctx))}
    ${group('studio-teams','Teams', 'Build your recommended teams with four character portraits.', listView('teams', style.teams, ctx))}
    ${group('studio-talents','Talents', 'Set upgrade priorities and recommended levels.', talentView(t, ctx))}
    ${group('studio-rotation','Rotation', 'List the inputs in order.', listView('rotation', style.rotation, ctx))}
    ${group('studio-notes','Energy & notes', '', listView('er', style.er, ctx) + listView('why', style.why, ctx))}
    <div class="studio-style-foot" data-studio-group="studio-playstyles" hidden><button type="button" class="button guide-danger" data-remove-style>${icon('trash', 14)} Remove this playstyle</button></div>
  </fieldset>`;
}

function readEditor(form, draft, ctx) {
  const playstyles = [...form.querySelectorAll('[data-style-index]')].map(set => {
    const value = name => set.querySelector(':scope > [name="' + name + '"], :scope > label > [name="' + name + '"], :scope > .studio-style-basics [name="' + name + '"]').value;
    const {main,subs,order} = readBuildFields(set,ctx);
    const base=JSON.parse(set.dataset.styleBase || '{}');
    return clean({
      ...base, id: base.id || slugify(value('name')) || value('id'), name: value('name').trim(), summary: value('summary').trim(),
      weapons: readList(set,'weapons',ctx),
      statTargets: {...base.statTargets,rows:readList(set,'goals',ctx)},
      teams: readList(set,'teams',ctx),
      artifacts: {...base.artifacts, sets:readList(set,'sets',ctx), main:clean({src:base.artifacts?.main?.src, ...main}), subs:{...base.artifacts?.subs,...subs}},
      talents: {...base.talents, order:{...base.talents?.order,...order}, targets:readList(set,'targets',ctx)},
      er: readList(set,'er',ctx),
      rotation: readList(set,'rotation',ctx),
      why: readList(set,'why',ctx),
    });
  });
  return {
    ...draft.content,
    character: draft.content.character,
    tagline: form.elements.namedItem('tagline').value.trim(),
    patch: form.elements.namedItem('patch').value.trim(),
    weapons: readList(form,'weapons',ctx),
    constellations: readList(form,'constellations',ctx),
    playstyles,
  };
}

// Steps the creator works through; each one maps to the submit checks.
const studioSteps = [
  { id: 'studio-basics', label: 'Basics', done: c => Boolean(c.tagline?.trim() && c.patch?.trim()) },
  { id: 'studio-weapons', label: 'Weapons', done: c => Boolean(c.weapons?.length) },
  { id: 'studio-constellations', label: 'Constellations', optional: true, done: c => Boolean(c.constellations?.length) },
  { id: 'studio-playstyles', label: 'Playstyles', done: c => Boolean(c.playstyles?.length && c.playstyles.every(style => style.name?.trim()) && c.playstyles.some(style => style.teams?.length)
    && c.playstyles.every(style => (style.teams ?? []).every(team => new Set(team.members ?? []).size === 4))) },
];
const problemStep = problem => /team|playstyle/i.test(problem) ? 'studio-playstyles' : /summary|character/i.test(problem) ? 'studio-basics' : /weapon/i.test(problem) ? 'studio-weapons' : 'studio-playstyles';
function draftProgress(content) {
  const required = studioSteps.filter(step => !step.optional);
  return { done: required.filter(step => step.done(content ?? {})).length, total: required.length };
}
function studioChecklist(content) {
  const problems = guideProblems(content);
  if (!problems.length) return `<p class="studio-ready">${icon('spark', 14)} Ready to submit for review.</p>`;
  return `<ul class="studio-problems">${problems.map(problem => `<li><a href="#${problemStep(problem)}" data-step-link="${problemStep(problem)}">${e(problem)}</a></li>`).join('')}</ul>`;
}
const studioSections = [
  ['studio-basics','Overview','nav-book'], ['studio-weapons','Weapons','sword'], ['studio-playstyles','Playstyles','spark'],
  ['studio-artifacts','Artifacts','builds'], ['studio-teams','Teams','users'], ['studio-talents','Talents','spark'],
  ['studio-rotation','Rotation','refresh'], ['studio-notes','Energy & notes','notes'], ['studio-constellations','Constellations','spark'],
];
const styleSections = new Set(studioSections.slice(2,8).map(([id])=>id));
function studioStepNav(content) {
  return studioSections.map(([id,label,glyph]) => {
    const step = studioSteps.find(item=>item.id===id);
    return `<a href="#${id}" class="studio-step" data-step-link="${id}" data-done="${step?.done(content) === true}">
      <span class="studio-section-glyph" aria-hidden="true">${icon(glyph,16)}</span><span>${e(label)}</span><span class="studio-step-mark" aria-hidden="true"></span>
    </a>`;
  }).join('');
}
function styleTabs(styles) {
  return styles.map((style, index) => `<button type="button" role="tab" class="studio-tab" data-style-tab="${index}" aria-selected="${index === 0}">${e(style.name?.trim() || 'Playstyle ' + (index + 1))}</button>`).join('');
}

function editorView(draft, ctx, character, actor) {
  const c = draft.content;
  const progress = draftProgress(c);
  const image = character?.image || '';
  return `<form class="guide-editor studio-editor studio-editor-next" data-editor="${e(draft.id)}" data-studio-element="${e(character?.element?.toLowerCase() || '')}" novalidate>
    <header class="studio-head studio-editor-head">
      <div class="studio-avatar">${image ? `<img src="${e(image)}" alt="" decoding="async" referrerpolicy="no-referrer">` : ''}</div>
      <div class="studio-head-copy">
        <p class="studio-status" data-status="${e(draft.status)}">${e(statusText(draft.status))}${draft.baseRevision ? ` · revising revision ${e(draft.baseRevision)}` : ' · new guide'}</p>
        <h1>${e(c.character)} Guide</h1>
        ${draft.authorId !== actor.id ? `<p class="studio-status">Editing ${e(draft.authorName)}’s draft as Owner</p>` : ''}
        <div class="studio-progress" data-progress><span style="--value:${progress.done / progress.total}"></span><small>${progress.done} of ${progress.total} required sections done</small></div>
      </div>
      <label class="guide-field studio-version"><span>Game version</span><input name="patch" value="${e(c.patch ?? '').replace(/^—$/, '')}" maxlength="12" placeholder="7.3" inputmode="decimal"></label>
    </header>
    ${draft.status === 'changes_requested' && draft.feedback ? `<aside class="guide-feedback studio-feedback" role="note"><strong>Feedback from ${e(draft.reviewerName ?? 'a reviewer')}</strong><p>${e(draft.feedback)}</p></aside>` : ''}
    <div class="studio-layout">
      <aside class="studio-side">
        <nav class="studio-steps" aria-label="Guide sections" data-steps>${studioStepNav(c)}</nav>
        <details class="studio-check"><summary>Review checklist</summary><div data-checklist>${studioChecklist(c)}</div></details>
      </aside>
      <div class="studio-main">
        <section class="studio-card" id="studio-basics" data-studio-view="studio-basics" aria-labelledby="studio-basics-title">
          <header><h2 id="studio-basics-title" tabindex="-1">Overview</h2><p>Write the one-line summary readers see below the character name.</p></header>
          <label class="guide-field"><span>Summary</span><input name="tagline" value="${e(c.tagline ?? '').replace(/^—$/, '')}" maxlength="160" placeholder="e.g. On-field Geo DPS who turns Hydro teammates into Lunar-Crystallize damage." data-count="160"><small class="studio-count" data-count-for="tagline"></small></label>
        </section>
        <section class="studio-card" id="studio-weapons" data-studio-view="studio-weapons" aria-labelledby="studio-weapons-title" hidden>
          <header><h2 id="studio-weapons-title">Weapons</h2><p>Best first. Mark cheap options as Budget so free-to-play readers find them.</p></header>
          ${listView('weapons', c.weapons, ctx)}
        </section>
        <section class="studio-card" id="studio-constellations" data-studio-view="studio-constellations" aria-labelledby="studio-constellations-title" hidden>
          <header><h2 id="studio-constellations-title">Constellations <small>Optional</small></h2><p>Only the ones worth pulling for, with a short reason.</p></header>
          ${listView('constellations', c.constellations, ctx)}
        </section>
        <section class="studio-card" id="studio-playstyles" data-studio-view="style" aria-labelledby="studio-playstyles-title" hidden>
          <header><h2 id="studio-playstyles-title" tabindex="-1">Playstyles</h2></header>
          <div class="studio-tabs"><div role="tablist" aria-label="Playstyles" data-style-tabs>${styleTabs(c.playstyles ?? [])}</div>
            <button type="button" class="button studio-add-style" data-add-style>${icon('spark', 14)} Add playstyle</button></div>
          <div data-styles>${(c.playstyles ?? []).map((style, index) => styleEditor(style, index, ctx)).join('')}</div>
        </section>
        ${can.discard(actor, draft) ? `<section class="studio-card studio-danger-zone" data-studio-view="studio-basics">
          <header><h2>Discard draft</h2><p>Deletes this draft from this browser. ${draft.baseRevision ? 'The published guide stays as it is.' : ''}</p></header>
          <button class="button guide-danger" type="button" data-discard>${icon('trash', 14)} Discard draft</button>
        </section>` : ''}
      </div>
    </div>
    <div class="studio-bar" role="region" aria-label="Draft actions">
      <p class="studio-save" data-save-state role="status">All changes saved</p>
      <p class="guide-form-error" role="alert"></p>
      <div class="studio-bar-actions">
        <button class="button" type="submit" data-action="preview">${icon('eye', 14)} <span>Preview</span></button>
        ${can.submit(actor, draft) ? '<button class="button primary" type="submit" data-action="submit">Submit for review</button>'
          : `<button class="button primary" type="submit" data-action="done">Save &amp; close</button>`}
      </div>
    </div>
  </form>`;
}

function draftRow(draft, actor, mode) {
  const preview = route(draft.slug, 'draft=' + draft.id);
  return `<li class="guide-draft-row" data-draft-status="${e(draft.status)}">
    <div><strong>${e(draft.content.character)}</strong>
      <small>${e(statusText(draft.status))}${draft.baseRevision ? ' · revision' : ' · new guide'} · ${mode !== 'own' ? `by ${e(draft.authorName)} · ` : ''}updated ${e(draft.updatedAt.slice(0, 16).replace('T', ' '))}</small>
      ${draft.status === 'changes_requested' && draft.feedback ? `<p class="guide-feedback-inline">${e(draft.feedback)}</p>` : ''}</div>
    <div class="guide-row-actions">
      <a class="button" href="${preview}">${icon('eye', 14)} ${mode === 'review' ? 'Review' : 'Preview'}</a>
      ${can.edit(actor, draft) ? `<a class="button" href="${route('studio', 'edit=' + draft.id)}">${icon('pencil', 14)} Edit</a>` : ''}
    </div></li>`;
}

export function renderConsoleGuides(root) {
  const actor = currentActor();
  if (actor.role !== 'owner' || !can.create(actor) || !can.review(actor)) return;
  const open = store.drafts(actor).filter(draft => draft.status !== 'in_review');
  const mine = open.filter(draft => draft.authorId === actor.id);
  const others = open.filter(draft => draft.authorId !== actor.id);
  const queue = store.reviewQueue(actor);
  const published = store.allPublished().sort((a,b)=>a.character.localeCompare(b.character,'en'));
  const box = (title, items, empty) => `<section class="guides-section"><h2>${title}</h2>${items.length ? `<ul class="guide-drafts">${items.join('')}</ul>` : `<p class="guide-empty">${empty}</p>`}</section>`;
  root.innerHTML = `<div class="guide-studio guide-page">
    ${studioLinks(actor)}
    ${box('Published guides',published.map(guide=>`<li class="guide-draft-row"><div><strong>${e(guide.character)}</strong>${guide.patch ? `<small>Version ${e(guide.patch)}</small>` : ''}</div>
      <div class="guide-row-actions"><a class="button" href="${route(guide.slug)}">View Guide</a>
      <a class="button" href="${e(route('studio',new URLSearchParams({new:'1',character:guide.character})))}">Create revision</a></div></li>`),'No published guides yet.')}
    ${box('Your drafts',mine.map(draft=>draftRow(draft,actor,'own')),'No drafts yet.')}
    ${box('Creator drafts',others.map(draft=>draftRow(draft,actor,'creator')),'No other drafts yet.')}
    ${box('Waiting for review',queue.map(draft=>draftRow(draft,actor,'review')),'Nothing to review.')}
  </div>`;
}

const relativeTime = iso => {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (!Number.isFinite(minutes)) return '';
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

function draftCard(draft, actor, character, mode) {
  const progress = draftProgress(draft.content);
  const preview = route(draft.slug, 'draft=' + draft.id);
  const editable = can.edit(actor, draft);
  return `<li class="studio-draft" data-draft-status="${e(draft.status)}">
    <a class="studio-draft-art" href="${editable && mode !== 'review' ? route('studio', 'edit=' + draft.id) : preview}" tabindex="-1" aria-hidden="true">${character?.image ? `<img src="${e(character.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</a>
    <div class="studio-draft-body">
      <p class="studio-status" data-status="${e(draft.status)}">${e(statusText(draft.status))}</p>
      <h3>${e(draft.content.character)}</h3>
      <p class="studio-draft-meta">${draft.baseRevision ? 'Revision' : 'New guide'}${mode !== 'own' ? ` · by ${e(draft.authorName)}` : ''} · ${e(relativeTime(draft.updatedAt))}</p>
      ${mode !== 'review' ? `<div class="studio-progress"><span style="--value:${progress.done / progress.total}"></span><small>${progress.done}/${progress.total} sections</small></div>` : ''}
      ${draft.status === 'changes_requested' && draft.feedback ? `<p class="studio-draft-feedback">${e(draft.feedback)}</p>` : ''}
      <div class="studio-draft-actions">
        ${mode === 'review' ? `<a class="button primary" href="${preview}">${icon('eye', 14)} Review</a>${editable ? `<a class="button" href="${route('studio','edit=' + draft.id)}">${icon('pencil',14)} Edit draft</a>` : ''}`
          : editable ? `<a class="button primary" href="${route('studio', 'edit=' + draft.id)}">${icon('pencil', 14)} ${mode === 'creator' ? 'Edit draft' : draft.status === 'changes_requested' ? 'Fix and resubmit' : 'Continue'}</a><a class="button" href="${preview}">${icon('eye', 14)} Preview</a>`
          : `<a class="button" href="${preview}">${icon('eye', 14)} Preview</a>`}
      </div>
    </div>
  </li>`;
}

function pickerTile(character, actor) {
  const state = guideState(character.slug, actor);
  const label = { published: 'Published · revise', draft: 'Your draft', changes_requested: 'Changes requested', in_review: 'In review', missing: 'No guide yet' }[state] ?? '';
  return `<li><button type="button" class="studio-pick" data-pick-character="${e(character.name)}" data-state="${e(state)}" data-element="${e(character.element)}">
    <span class="studio-pick-art">${character.image ? `<img src="${e(character.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</span>
    <span class="studio-pick-name">${e(character.name)}</span>
    <span class="studio-pick-state">${e(label)}</span>
  </button></li>`;
}

function openDraftFor(actor, name) {
  const draft = store.createDraft(actor, { character: name });
  navigate(can.edit(actor, draft) ? route('studio', 'edit=' + draft.id) : route(draft.slug, 'draft=' + draft.id));
}

function connectEditor(content, form, draft, ctx, actor) {
  const error = form.querySelector('.guide-form-error');
  const saveState = form.querySelector('[data-save-state]');
  const stylesRoot = form.querySelector('[data-styles]');
  const tabs = form.querySelector('[data-style-tabs]');
  let timer, dirty = false, styleSerial = stylesRoot.children.length;
  let section = 'studio-basics';
  connectGuideFields(form, ctx);

  const refresh = saved => {
    const c = saved?.content ?? readEditor(form, draft, ctx);
    for (const step of studioSteps) {
      form.querySelector('[data-steps] [data-step-link="' + step.id + '"]').dataset.done = String(step.done(c));
    }
    form.querySelector('[data-checklist]').innerHTML = studioChecklist(c);
    const progress = draftProgress(c);
    const bar = form.querySelector('[data-progress]');
    bar.querySelector('span').style.setProperty('--value', progress.done / progress.total);
    bar.querySelector('small').textContent = `${progress.done} of ${progress.total} required sections done`;
    const count = form.querySelector('[data-count-for="tagline"]');
    count.textContent = `${form.elements.namedItem('tagline').value.length}/160`;
  };
  const save = () => {
    clearTimeout(timer);
    if (!dirty) return store.draft(actor, draft.id);
    try {
      const saved = store.updateDraft(actor, draft.id, readEditor(form, draft, ctx));
      dirty = false;
      draft.content = saved.content;
      saveState.textContent = `Saved ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
      saveState.dataset.state = 'saved';
      error.textContent = '';
      refresh(saved);
      return saved;
    } catch (problem) {
      saveState.textContent = 'Not saved';
      saveState.dataset.state = 'error';
      error.textContent = problem.message;
      return null;
    }
  };
  const schedule = () => {
    dirty = true;
    saveState.textContent = 'Saving…';
    saveState.dataset.state = 'pending';
    clearTimeout(timer);
    timer = setTimeout(save, 700);
  };
  form.addEventListener('input', event => { if (!event.target.matches('[data-catalog-search]')) schedule(); });
  form.addEventListener('change', event => { if (!event.target.matches('[data-catalog-search]')) schedule(); });
  form.addEventListener('click', event => {
    const add = event.target.closest('[data-row-add]');
    if (add && !['weapons','sets','alternatives'].includes(add.closest('[data-edit-list]')?.dataset.editList)) setTimeout(schedule);
  });

  // Playstyle tabs.
  const panels = () => [...stylesRoot.children];
  const select = index => {
    panels().forEach((panel, i) => { panel.hidden = i !== index; });
    [...tabs.children].forEach((tab, i) => { tab.setAttribute('aria-selected', String(i === index)); tab.tabIndex = i === index ? 0 : -1; });
  };
  const renumber = () => {
    panels().forEach((panel, i) => { panel.dataset.styleIndex = i; });
    tabs.innerHTML = panels().map((panel, i) => `<button type="button" role="tab" class="studio-tab" data-style-tab="${i}" aria-selected="${!panel.hidden}" tabindex="${panel.hidden ? -1 : 0}">${e(panel.querySelector('[data-style-name]').value.trim() || 'Playstyle ' + (i + 1))}</button>`).join('');
  };
  tabs.addEventListener('click', event => {
    const tab = event.target.closest('[data-style-tab]');
    if (tab) select(Number(tab.dataset.styleTab));
  });
  tabs.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const current = [...tabs.children].findIndex(tab => tab.getAttribute('aria-selected') === 'true');
    const next = (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.children.length) % tabs.children.length;
    select(next);
    tabs.children[next].focus();
  });
  stylesRoot.addEventListener('input', event => {
    if (!event.target.matches('[data-style-name]')) return;
    const index = panels().indexOf(event.target.closest('[data-style-index]'));
    if (tabs.children[index]) tabs.children[index].textContent = event.target.value.trim() || 'Playstyle ' + (index + 1);
  });
  form.querySelector('[data-add-style]').addEventListener('click', () => {
    stylesRoot.insertAdjacentHTML('beforeend', styleEditor({ name: '', id: 'style-' + Date.now() + '-' + styleSerial }, styleSerial++, ctx, false));
    renumber();
    select(panels().length - 1);
    showSection('studio-playstyles', false);
    panels().at(-1).querySelector('[data-style-name]').focus();
    schedule();
  });
  stylesRoot.addEventListener('click', event => {
    if (!event.target.closest('[data-remove-style]')) return;
    if (panels().length < 2) { error.textContent = 'A guide needs at least one playstyle.'; return; }
    const panel = event.target.closest('[data-style-index]');
    const name = panel.querySelector('[data-style-name]').value.trim() || 'this playstyle';
    if (!confirm(`Remove ${name}? Its teams, artifacts and rotation are deleted from the draft.`)) return;
    const index = panels().indexOf(panel);
    panel.remove();
    renumber();
    select(Math.max(0, index - 1));
    schedule();
  });

  function showSection(id, focus = true) {
    const entry = studioSections.find(([key])=>key===id);
    if (!entry) return;
    section = id;
    const isStyle = styleSections.has(id);
    for(const panel of form.querySelectorAll('[data-studio-view]')) {
      panel.hidden = panel.dataset.studioView !== (isStyle ? 'style' : id);
    }
    for(const group of form.querySelectorAll('[data-studio-group]')) group.hidden = group.dataset.studioGroup !== id;
    for(const link of form.querySelectorAll('[data-steps] [data-step-link]')) {
      if(link.dataset.stepLink===id) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    form.querySelector('#studio-playstyles-title').textContent = entry[1];
    if(focus){
      const target = form.querySelector('[data-studio-view="' + (isStyle ? 'style' : id) + '"]');
      const heading = target?.querySelector('h2');
      if(heading){ heading.tabIndex = -1; heading.focus({preventScroll:true}); }
      target?.scrollIntoView({block:'start'});
    }
  }
  form.addEventListener('click', event => {
    const link = event.target.closest('[data-step-link]');
    if (!link) return;
    event.preventDefault();
    showSection(link.dataset.stepLink);
  });

  form.querySelector('[data-discard]')?.addEventListener('click', () => {
    if (!confirm('Discard this draft? This cannot be undone.')) return;
    try { clearTimeout(timer); store.discard(actor, draft.id); navigate(route('studio')); } catch (problem) { error.textContent = problem.message; }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    dirty = true;
    const saved = save();
    if (!saved) return;
    try {
      if (event.submitter?.dataset.action === 'submit') {
        const problems = guideProblems(saved.content);
        if (problems.length) {
          error.textContent = 'Finish these first: ' + problems.join(' ');
          form.querySelector('.studio-check').open = true;
          showSection(problemStep(problems[0]));
          return;
        }
        store.submit(actor, saved.id);
        navigate(route('studio', 'submitted=' + saved.id));
      } else if (event.submitter?.dataset.action === 'done') navigate(route('studio'));
      else navigate(route(saved.slug, 'draft=' + saved.id));
    } catch (problem) { error.textContent = problem.message; }
  });
  // Keep work when the reader leaves mid-edit.
  const flush = () => { if (dirty) save(); };
  const listeners = new AbortController();
  addEventListener('pagehide', flush, { signal: listeners.signal });
  addEventListener('leyra:routechange', () => { flush(); listeners.abort(); }, { signal: listeners.signal });
  showSection(section, false);
  refresh();
}

export function showStudioHome(content) {
  const actor = currentActor();
  const allowed = canOpenGuideStudio(actor);
  content.innerHTML = `<div class="guide-page studio studio-hub">
    <header class="studio-hub-heading"><h1>Studio</h1>
      <p>${allowed ? 'Your workspace for creating and managing Leyra content.' : 'This workspace requires a Studio role.'}</p>
    </header>
    ${allowed ? `<ul class="studio-hub-tools" aria-label="Studio tools">
      <li><a class="studio-hub-tool" href="${routeHref(route('studio'))}">
        <span class="studio-hub-icon" aria-hidden="true">${icon('nav-book', 23)}</span>
        <span class="studio-hub-tool-copy"><strong>Guides</strong><span>Drafts &amp; reviews</span></span>
        <svg class="studio-hub-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
      </a></li>
    </ul>` : '<p><a class="button" href="#guides">Browse public Guides</a></p>'}
  </div>`;
}


export async function showStudio(content, { params, isCurrent }) {
  const actor = currentActor();
  const back = `<a class="back" href="#studio">${icon('spark', 14)} Studio</a>`;
  if (!canOpenGuideStudio(actor)) {
    content.innerHTML = `<div class="guide-page">${back}<section class="empty-state"><h1>Studio</h1>
      <p>This workspace is only available to Guide Creators, Reviewers and the Owner. Published guides stay open to everyone.</p>
      </section></div>`;
    return;
  }
  const characters = await roster().catch(() => []);
  if (!isCurrent()) return;
  const byName = new Map(characters.map(character => [character.name, character]));

  // New guide: a searchable portrait grid; one tap opens the editor.
  if (params.get('new')) {
    if (!can.create(actor)) { content.innerHTML = `<div class="guide-page">${back}<section class="empty-state"><h1>Not allowed</h1><p>Only Guide Creators can create guides.</p></section></div>`; return; }
    const preset = params.get('character');
    if (preset && byName.has(preset)) { openDraftFor(actor, preset); return; }
    content.innerHTML = `<div class="guide-page studio">${back}
      <header class="studio-head"><div class="studio-head-copy"><p class="studio-eyebrow">Studio</p><h1>Create Guide</h1>
        <p>Pick a character. If a guide is already published you start a revision, and the current version stays live until it is approved.</p></div></header>
      <div class="studio-pick-tools">
        <label class="guide-search">${icon('search', 16)}<span class="sr-only">Search characters</span><input type="search" data-pick-search placeholder="Search characters" autocomplete="off"></label>
        <div class="studio-chips" role="group" aria-label="Element">
          <button type="button" class="guide-chip" data-pick-element="" aria-pressed="true">All</button>
          ${elements.map(element => `<button type="button" class="guide-chip" data-pick-element="${element}" aria-pressed="false">${element}</button>`).join('')}
        </div>
        <label class="guide-toggle"><input type="checkbox" data-pick-missing> Without a guide</label>
      </div>
      <p class="guide-result-count" data-pick-count role="status"></p>
      <ul class="studio-pick-grid" data-pick-grid></ul>
    </div>`;
    const grid = content.querySelector('[data-pick-grid]');
    const search = content.querySelector('[data-pick-search]');
    const missing = content.querySelector('[data-pick-missing]');
    let element = '';
    const paint = () => {
      const query = search.value.trim().toLowerCase();
      const rows = characters.filter(character => (!query || character.name.toLowerCase().includes(query)) && (!element || character.element === element)
        && (!missing.checked || guideState(character.slug, actor) === 'missing'));
      grid.innerHTML = rows.length ? rows.map(character => pickerTile(character, actor)).join('') : '<li class="guide-empty">No characters match.</li>';
      content.querySelector('[data-pick-count]').textContent = `${rows.length} ${rows.length === 1 ? 'character' : 'characters'}`;
    };
    search.addEventListener('input', paint);
    missing.addEventListener('change', paint);
    for (const chip of content.querySelectorAll('[data-pick-element]')) chip.addEventListener('click', () => {
      element = chip.dataset.pickElement;
      for (const other of content.querySelectorAll('[data-pick-element]')) other.setAttribute('aria-pressed', String(other === chip));
      paint();
    });
    grid.addEventListener('click', event => {
      const tile = event.target.closest('[data-pick-character]');
      if (tile) openDraftFor(actor, tile.dataset.pickCharacter);
    });
    paint();
    search.focus({ preventScroll: true });
    return;
  }

  // Editor.
  if (params.get('edit')) {
    let draft;
    try { draft = store.draft(actor, params.get('edit')); } catch { draft = null; }
    if (!draft || !can.edit(actor, draft)) {
      content.innerHTML = `<div class="guide-page">${back}<section class="empty-state"><h1>This draft cannot be edited</h1>
        <p>${draft ? 'It is waiting for review or belongs to someone else.' : 'It does not exist or you cannot open it.'}</p><a class="button" href="${route('studio')}">Open Studio</a></section></div>`;
      return;
    }
    const [weapons, artifacts] = await Promise.all(['weapons', 'artifacts'].map(guideEquipmentCatalogue));
    if (!isCurrent()) return;
    const character = byName.get(draft.content.character);
    const ctx = { ...buildEditorContext({ characters, weapons, artifacts }), weaponType: character?.weapon };
    content.innerHTML = `<div class="guide-page studio studio-editor-page">${back}${editorView(draft, ctx, character, actor)}</div>`;
    connectEditor(content, content.querySelector('[data-editor]'), draft, ctx, actor);
    return;
  }

  // Overview.
  const drafts = store.drafts(actor);
  const mine = drafts.filter(draft => draft.authorId === actor.id);
  const others = actor.role === 'owner' ? drafts.filter(draft => draft.authorId !== actor.id && draft.status !== 'in_review') : [];
  const writing = mine.filter(draft => draft.status !== 'in_review');
  const waiting = mine.filter(draft => draft.status === 'in_review');
  const queue = store.reviewQueue(actor);
  const submitted = params.get('submitted');
  const list = (items, mode, empty) => items.length
    ? `<ul class="studio-drafts">${items.map(draft => draftCard(draft, actor, byName.get(draft.content.character), mode)).join('')}</ul>`
    : `<p class="studio-empty">${empty}</p>`;
  content.innerHTML = `<div class="guide-page studio">${back}
    <header class="studio-head studio-home-head">
      <div class="studio-head-copy"><p class="studio-eyebrow">${e(roleLabels[actor.role])} · ${e(actor.name)}</p><h1>Guides</h1>
        <p>Write guides, send them for review and publish them. Drafts stay in this browser on Dev.</p></div>
      ${can.create(actor) ? `<div class="studio-draft-actions"><a class="button primary studio-cta" href="${route('studio', 'new=1')}">${icon('pencil', 16)} Create Guide</a>
        <button type="button" class="button" data-import-draft>Import draft</button><input type="file" accept=".json,application/json" data-import-draft-file hidden>
      </div>` : ''}
    </header>
    <p class="guide-form-error" data-draft-import-status role="status" hidden></p>
    ${submitted ? `<p class="studio-toast" role="status">${icon('spark', 14)} Sent for review. It appears under Waiting for review.</p>` : ''}
    <dl class="studio-stats">
      <div><dt>Drafts</dt><dd>${writing.length}</dd></div>
      <div><dt>Waiting for review</dt><dd>${can.review(actor) ? queue.length : waiting.length}</dd></div>
      <div><dt>Published guides</dt><dd>${store.allPublished().length}</dd></div>
    </dl>
    ${can.create(actor) ? `<section class="studio-section"><h2>Continue writing</h2>${list(writing, 'own', `No drafts yet. <a href="${route('studio', 'new=1')}">Create your first guide</a>.`)}</section>` : ''}
    ${others.length ? `<section class="studio-section"><h2>Creator drafts</h2>${list(others, 'creator', '')}</section>` : ''}
    ${can.review(actor) ? `<section class="studio-section"><h2>Waiting for review</h2>${list(queue, 'review', 'Nothing to review right now.')}</section>`
      : waiting.length ? `<section class="studio-section"><h2>Sent for review</h2>${list(waiting, 'own', '')}</section>` : ''}
  </div>`;
  if (can.create(actor)) {
    const button = content.querySelector('[data-import-draft]');
    const input = content.querySelector('[data-import-draft-file]');
    const status = content.querySelector('[data-draft-import-status]');
    button.addEventListener('click',()=>input.click());
    input.addEventListener('change',async()=>{
      const file = input.files?.[0];
      input.value = '';
      if (!file) return;
      button.disabled = true;
      status.hidden = true;
      status.textContent = '';
      try {
        if (file.size > maxGuideDraftBytes) throw new Error('Choose a draft under 64 KB.');
        const importedContent = parseGuideDraft(await file.text());
        if (!isCurrent()) return;
        const character = byName.get(importedContent.character);
        if (!character) throw new Error('This character is not available in Studio.');
        const draft = store.createDraft(currentActor(),{character:character.name, importedContent});
        navigate(route('studio', 'edit=' + draft.id));
      } catch(error) {
        if (isCurrent()) { status.hidden = false; status.textContent = error.message; }
      } finally {
        if (isCurrent()) button.disabled = false;
      }
    });
  }
}

export async function showGuides(content, rawId, options) {
  if (!rawId) return showGuidesHome(content, options);
  if (rawId === 'characters') return showCharacterGuides(content, options);
  if (rawId === 'stygian-onslaught') {
    const server = bannerServer();
    document.title = 'Leyra | Stygian Onslaught';
    content.innerHTML = onslaughtPage(server, route('', options.params));
    return connectOnslaught(content, { server, now: bannerClock(options.params) });
  }
  if (rawId === 'spiral-abyss') {
    document.title = 'Leyra | Spiral Abyss';
    return showAbyss(content, { back: route('', options.params), server: bannerServer(), now: bannerClock(options.params) });
  }
  return showGuide(content, rawId, options);
}
