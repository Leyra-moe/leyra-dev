import { characterReleaseOrder } from './character-release-order.mjs?v=20261215.guide-release-order';
import { guideArtPosition } from './guide-art-framing.mjs?v=20261215.guide-art-framing';
import { officialCharacterVisuals } from './official-character-art.mjs?v=20261214.website-artwork-guides';
import { connectRankingDetails, databasePreviewHref, gameArchiveHeader } from './game-database.mjs?v=20261215.guide-release-order';
import { publishedGameDetail } from './game-details.mjs';
import { buildEditorContext, catalogPicker, catalogueImage, connectGuideFields, listView, readBuildFields, readCatalogField, readList, statsView } from './guide-editor-fields.mjs?v=20261214.guide-stat-ties';
import { escapeText as e } from './views.mjs?v=20261210.archive-privacy';
import { icon } from './icons.mjs?v=20261206.release-v2';
import { navigate, routeHref } from './routes.mjs?v=20261214.guides';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { publishedCatalogue } from './collection-catalogue.mjs?v=20261214.website-artwork-guides';
import { characters as tierCharacters, roles as tierRoles } from './tier-data.mjs?v=20261205.mavuika-after-vesna';
import { servers, timeLeft } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { fetchCalendar, readCalendarCache, refreshMs } from './event-calendar-feed.mjs?v=20261205.reward-event-art';
import { guideBanners } from './guide-banners.mjs?v=20261214.guides';
import { browserCalendarServer } from './event-calendar-server.mjs?v=20261205.events-auto-server';
import { demoActive, demoAvailable } from './api.mjs?v=20261214.dev-signout';
import { demoOwner } from './demo-owner.mjs?v=20261214.dev-owner-auto';
import { publishedGuides } from './guide-data.mjs?v=20261214.guides-no-citations';
import { can, createGuideStore, guideProblems, roleLabels, slugify } from './guide-store.mjs?v=20261214.guide-no-sources';

const elements = ['Pyro', 'Hydro', 'Anemo', 'Electro', 'Dendro', 'Cryo', 'Geo'];
const guideFilterElements = { Anemo:'Wind', Geo:'Rock', Electro:'Electric', Dendro:'Grass', Hydro:'Water', Pyro:'Fire', Cryo:'Ice' };
const guideFilterWeapons = { Sword:'Sword', Claymore:'Claymore', Polearm:'Pole', Bow:'Bow', Catalyst:'Catalyst' };
const guideWeaponIcon = weapon => guideFilterWeapons[weapon] ? new URL('../assets/guide-icons/' + guideFilterWeapons[weapon] + '.webp', import.meta.url).href : '';
function guideFacet(name, label, entries) {
  return `<fieldset class="game-chip-group game-facet-${name}">
    <legend class="sr-only">${e(label)}</legend>
    <div class="game-chip-row team-element-switch" style="--game-facet-count:${entries.length + 1}">
      <label class="game-chip"><input type="radio" name="${name}" value="" aria-label="All ${e(label.toLowerCase())}" checked><span class="team-element-option">All</span></label>
      ${entries.map(([value, src, mark = value.slice(0, 2)]) => `<label class="game-chip${name === 'element' ? ' rank-element-' + value.toLowerCase() : ''}" title="${e(value)}"><input type="radio" name="${name}" value="${e(value)}" aria-label="${e(mark.endsWith('★') ? value + ' stars' : value)}"><span class="team-element-option">${src ? `<img class="game-filter-icon" src="${e(src)}" width="24" height="24" alt="" referrerpolicy="no-referrer">` : ''}<span class="game-filter-initial" aria-hidden="true">${e(mark)}</span></span></label>`).join('')}
    </div>
  </fieldset>`;
}
const localArt = { Zibai: 'zibai', Linnea: 'linnea' };
const storage = name => { try { return globalThis[name]; } catch { return undefined; } };
const store = createGuideStore({ storage: demoAvailable() ? storage('localStorage') : undefined, seed: publishedGuides });
const route = (path, params) => '#guides' + (path ? '/' + path : '') + (params && String(params) ? '?' + params : '');

// The existing local Dev demo supplies the only editing identity.
const guideReader = { id: null, role: 'reader', name: 'Guest' };
const guideOwner = { id: demoOwner.id, role: 'owner', name: demoOwner.name };
export function currentActor() {
  return demoAvailable() && demoActive() ? guideOwner : guideReader;
}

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
    links.push(`<a class="button" href="${route('studio')}">${icon('notes', 16)}<span>Guide Studio</span>${queue ? `<span class="guide-count" aria-label="${queue} waiting for review">${queue}</span>` : ''}</a>`);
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
function characterCard(character, actor, index) {
  const state = guideState(character.slug, actor);
  const source = officialCharacterVisuals(character.id).art;
  const localArt = source?.startsWith(guideArtworkDirectory) ? source : '';
  return `<li><a class="guide-card" data-rarity="${Number(character.rarity) || 0}" data-guide-state="${state}" href="${route(character.slug)}">
    <span class="guide-card-art${localArt ? '' : ' is-portrait'}"${localArt ? guideArtPosition(character.id) : ''} aria-hidden="true">${localArt ? `<img class="guide-card-artwork" src="${e(localArt)}" data-portrait="${e(character.image || '')}" alt="" draggable="false" loading="${index < 8 ? 'eager' : 'lazy'}"${index < 2 ? ' fetchpriority="high"' : ''} decoding="async">` : portrait(character, 76)}</span>
    ${state !== 'missing' && state !== 'published' ? `<span class="guide-card-state">${e(stateLabel[state])}</span>` : ''}
    <span class="guide-card-text">
      <strong>${e(character.name)}</strong>
      <span class="guide-card-meta">
          ${cardAttributeIcon(character.element, guideFilterElements[character.element] && gameImage(gameAsset('UI_Buff_Element_' + guideFilterElements[character.element])))}
          ${cardAttributeIcon(character.weapon, guideWeaponIcon(character.weapon))}
      </span>
      ${character.roles.length ? `<small class="guide-card-roles">${character.roles.map(role => `<span class="guide-card-role">${e(role)}</span>`).join('')}</small>` : ''}
    </span>
  </a></li>`;
}

// Match the first viewport from the bundled catalogue. Reuse its art URLs before the roster request settles.
const guideSkeletonFeatured = [["10000149",5],["10000147",5],["10000137",4],["10000136",5],["10000143",5],["10000140",5],["10000150",5],["10000148",4]];
const guideRosterSkeleton = (preview, publishedCount) => Array.from({length:preview ? 14 : Math.min(publishedCount, 8)}, (_,index) => {
  const [id,rarity] = (preview && guideSkeletonFeatured[index]) || [];
  const art = id && officialCharacterVisuals(id).art;
  return `<li class="guide-card guide-card-skeleton" data-rarity="${rarity || ''}" aria-hidden="true">
    ${art?.startsWith(guideArtworkDirectory) ? `<span class="guide-card-art"${guideArtPosition(id)}><img src="${e(art)}" alt="" draggable="false" loading="eager"${index < 2 ? ' fetchpriority="high"' : ''} decoding="async"></span>` : ''}
    <span class="guide-card-text"><span class="guide-skeleton-shape"></span>
      <span class="guide-card-meta"><span class="guide-card-attribute"></span><span class="guide-card-attribute"></span></span>
      <span class="guide-skeleton-shape"></span>
    </span>
  </li>`;
}).join('');
const guideBannerSkeleton = () => `<span class="sr-only">Loading current banners…</span><h2 class="guide-banner-title" aria-hidden="true">On the banner now</h2><div class="guide-banner-row" aria-hidden="true">${'<div class="guide-banner-card guide-banner-skeleton"><div class="guide-banner-art"></div><div class="guide-banner-copy"><span class="guide-skeleton-shape"></span><span class="guide-skeleton-shape"></span><span class="guide-skeleton-shape"></span></div></div>'.repeat(2)}</div>`;
export async function showGuidesHome(content, { params, isCurrent }) {
  const actor = currentActor();
  const clock = bannerClock(params);
  const server = bannerServer();
  // Dev keeps unfinished entries for artwork/editor QA. This opt-in shows the launch roster.
  const previewRoster = demoAvailable() && params.get('published') !== '1';
  const publishedCount = store.allPublished().length;
  content.innerHTML = `<div class="guides-page">
    <section class="guides-hero" aria-labelledby="guides-title">
      <div class="guides-hero-head">
        <div><p class="guide-eyebrow">Genshin Impact</p><h1 id="guides-title">Guides</h1>
        <p>Builds, teams and rotations for your characters.</p></div>
        ${studioLinks(actor)}
      </div>
      <div class="guides-banners" data-guide-banners aria-live="polite" aria-busy="true">${guideBannerSkeleton()}</div>

    </section>
    <section class="guides-section" aria-labelledby="guides-all">
      <div class="guides-section-head"><h2 id="guides-all">Character Guides</h2>
      <p class="guide-result-count" data-guide-count role="status">Loading characters…</p></div>
      <form class="guide-filters db-toolbar" role="search" data-guide-filters>
        <div class="db-toolbar-top">
          <label class="db-search"><span class="sr-only">Search characters</span>${icon('search', 18)}<input type="search" name="q" placeholder="Search characters…" maxlength="80" autocomplete="off"></label>
          <button type="reset" class="button db-reset">Reset</button>
        </div>
        <details class="guide-filter-options">
          <summary>Filters<span data-guide-filter-count aria-hidden="true"></span></summary>
          <div class="guide-filter-body">
          <label class="game-filter"><span>Role</span><select name="role"><option value="">All roles</option>${tierRoles.map(role => `<option>${e(role)}</option>`).join('')}</select></label>
          <div class="db-toolbar-facets">
          ${guideFacet('element','Elements',Object.entries(guideFilterElements).map(([element, asset]) => [element,gameImage(gameAsset('UI_Buff_Element_' + asset))]))}
          ${guideFacet('weapon','Weapon types',Object.keys(guideFilterWeapons).map(weapon => [weapon,guideWeaponIcon(weapon)]))}
          ${guideFacet('rarity','Rarities',[['5','','5★'],['4','','4★']])}
          </div></div>
        </details>
      </form>
      <ul class="guide-grid" id="guides-results" data-guide-all aria-busy="true">${guideRosterSkeleton(previewRoster, publishedCount)}</ul>
    </section>
  </div>`;
  const page = content.querySelector('.guides-page');
  const protectedImage = '.guide-card-art, .guide-card-attribute, .guide-filters .game-filter-icon, .guide-banner-art';
  page.addEventListener('contextmenu', event => { if (event.target.closest?.(protectedImage)) event.preventDefault(); });
  page.addEventListener('dragstart', event => { if (event.target.matches?.('img') && event.target.closest(protectedImage)) event.preventDefault(); });
  let characters = [];
  let rosterFailed = false;
  try { characters = await roster(); } catch { rosterFailed = true; }
  if (!isCurrent()) return;
  const byName = new Map(characters.map(character => [character.name, character]));

  // All Guides: newest characters first, with search and filters.
  const filters = content.querySelector('[data-guide-filters]');
  const list = content.querySelector('[data-guide-all]');
  const count = content.querySelector('[data-guide-count]');
  const filterCount = content.querySelector('[data-guide-filter-count]');
  list.addEventListener('error', event => {
    const image = event.target;
    if (image.matches?.('img.guide-card-attribute-icon')) image.replaceWith(image.alt);
    else if (image.matches?.('.guide-card-art img')) {
      const fallback = image.dataset.portrait;
      image.removeAttribute('data-portrait');
      image.parentElement.classList.add('is-portrait');
      if (fallback) image.src = fallback;
      else image.remove();
    }
  }, true);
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
    const rows = characters.filter(character => (previewRoster || store.published(character.slug)) && (!query || character.name.toLowerCase().includes(query)) &&
      (!element || character.element === element) && (!weapon || character.weapon === weapon) &&
      (!rarity || Number(character.rarity) === Number(rarity)) && (!role || character.roles.includes(role)));
    list.innerHTML = rows.length ? rows.map((character,index) => characterCard(character, actor,index)).join('')
      : `<li class="guide-empty">${!previewRoster && !publishedCount ? 'No guides have been published yet.' : 'No characters match these filters.'}</li>`;
    count.textContent = `${rows.length} ${rows.length === 1 ? 'character' : 'characters'}`;
  };
  filters.addEventListener('input', paint);
  filters.addEventListener('submit', event => event.preventDefault());
  filters.addEventListener('reset', () => requestAnimationFrame(paint));
  filters.addEventListener('error', event => {
    if (event.target.matches?.('img.game-filter-icon')) event.target.remove();
  }, true);
  for (const image of filters.querySelectorAll('img.game-filter-icon')) if (image.complete && !image.naturalWidth) image.remove();
  paint();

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
function quickBuild(guide, style, catalogue) {
  const weapon = guide.weapons[0];
  const set = style.artifacts?.sets?.[0];
  const main = style.artifacts?.main ?? {};
  const er = style.er?.find(row => /every rotation/i.test(row.label)) ?? style.er?.[0];
  const order = style.talents?.order?.list ?? [];
  const cheap = guide.weapons.find(item => (item.rarity ?? catalogue.weaponRarity(item.name)) <= 4);
  const tile = (label, value, extra = '') => value ? `<div><dt>${e(label)}</dt><dd>${value}${extra}</dd></div>` : '';
  return `<section class="guide-quick" aria-labelledby="guide-quick-title"><h2 id="guide-quick-title">Quick Build</h2><dl>
    ${tile('Weapon', weapon ? guideDatabaseLink(guideItem(catalogue, 'weapons', weapon.name), 'weapons', weapon.name, e(weapon.name)) : '', cheap && cheap !== weapon ? `<small>Budget: ${guideDatabaseLink(guideItem(catalogue, 'weapons', cheap.name), 'weapons', cheap.name, e(cheap.name))}</small>` : '')}
    ${tile('Artifacts', set ? guideDatabaseLink(guideItem(catalogue, 'artifacts', set.name), 'artifacts', set.name, `${set.pieces ? e(set.pieces) + 'pc ' : ''}${e(set.name)}`) : '')}
    ${tile('Main stats', [main.sands, main.goblet, main.circlet].some(Boolean) ? e([main.sands, main.goblet, main.circlet].filter(Boolean).join(' / ')) : '')}
    ${tile('Energy Recharge', er ? e(er.value) : '', er ? `<small>${e(er.label)}</small>` : '')}
    ${tile('Talents', order.length ? e(order.join(' > ')) : '')}
  </dl></section>`;
}

function guideSections(guide, style, catalogue) {
  const member = name => {
    const character = catalogue.byName.get(name);
    return `<li>${portrait(character, 44)}<span>${e(name)}</span></li>`;
  };
  const section = (id, title, body) => body ? `<section class="guide-block" id="${id}" aria-labelledby="${id}-title"><h2 id="${id}-title">${e(title)}</h2>${body}</section>` : '';
  const teams = (style.teams ?? []).map(team => `<article class="guide-team"><h3>${e(team.name)}</h3>
    <ul class="guide-team-members">${(team.members ?? []).map(member).join('')}</ul>
    ${team.alternatives?.length ? `<ul class="guide-team-members guide-team-alternatives" aria-label="Alternative characters">${team.alternatives.map(member).join('')}</ul>` : ''}
    ${team.alt ? `<p><strong>Alternative:</strong> ${e(team.alt)}</p>` : ''}${team.note ? `<p>${e(team.note)}</p>` : ''}</article>`).join('');
  const weapons = guide.weapons.map(weapon => {
    const value = Number(weapon.rarity ?? catalogue.weaponRarity(weapon.name));
    const rarity = Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
    const item = guideItem(catalogue, 'weapons', weapon.name);
    const image = guideItemImage(item, 48);
    const attrs = guideDatabaseAttrs(item, 'weapons', weapon.name);
    const tag = attrs ? 'a' : 'div';
    return `<li><${tag} class="guide-weapon-card${attrs ? ' guide-db-link' : ''}" data-rarity="${rarity ?? 'unknown'}"${attrs}>
      ${image ? `<span class="guide-weapon-icon">${image}</span>` : ''}
      <div class="guide-weapon-info">
        <h3>${e(weapon.name)}</h3>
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
  const artifactBody = `${(artifacts.sets ?? []).map(set => {
    const item = guideItem(catalogue, 'artifacts', set.name);
    const heading = `${guideItemImage(item)}<strong>${set.pieces ? e(set.pieces) + 'pc ' : ''}${e(set.name)}</strong>`;
    return `<p class="guide-set"><span class="guide-rank" data-rank="${e(String(set.rank ?? '').toLowerCase())}">${e(set.rank ?? '')}</span>
      <span>${guideDatabaseLink(item, 'artifacts', set.name, heading)} ${e(set.note ?? '')}</span></p>`;
  }).join('')}
    ${[main.sands, main.goblet, main.circlet].some(Boolean) ? `<dl class="guide-mainstats">
      <div><dt>Sands</dt><dd>${e(main.sands ?? '—')}</dd></div><div><dt>Goblet</dt><dd>${e(main.goblet ?? '—')}</dd></div><div><dt>Circlet</dt><dd>${e(main.circlet ?? '—')}</dd></div>
    </dl>${artifacts.mainNote?.text ? `<p class="guide-note">${e(artifacts.mainNote.text)}</p>` : ''}` : ''}
    ${artifacts.subs?.list?.length ? `<p><strong>Substats:</strong> ${e(artifacts.subs.list.join(' > '))}</p>` : ''}`;
  const talents = style.talents ?? {};
  const talentBody = `${talents.order?.list?.length ? `<p class="guide-order">${talents.order.list.map(item => `<span>${e(item)}</span>`).join('<span aria-hidden="true">›</span>')}</p>` : ''}
    ${talents.targets?.length ? `<table class="guide-table"><thead><tr><th scope="col">Talent</th><th scope="col">Target</th><th scope="col">Why</th></tr></thead><tbody>
      ${talents.targets.map(row => `<tr><th scope="row">${e(row.talent)}</th><td>${e(row.level)}</td><td>${e(row.note ?? '')}</td></tr>`).join('')}</tbody></table>` : ''}`;
  const er = (style.er ?? []).length ? `<table class="guide-table"><tbody>${style.er.map(row => `<tr><th scope="row">${e(row.label)}</th><td>${e(row.value)}</td></tr>`).join('')}</tbody></table>` : '';
  const cons = (guide.constellations ?? []).map(row => `<li><strong>${e(row.level)}</strong><span>${row.rank ? `<span class="guide-rank" data-rank="${e(row.rank.toLowerCase())}">${e(row.rank)}</span> ` : ''}${e(row.note ?? '')}</span></li>`).join('');
  const rotation = (style.rotation ?? []).map(step => `<li>${e(step.text)}</li>`).join('');
  const why = (style.why ?? []).map(step => `<li>${e(step.text)}</li>`).join('');
  return [
    section('guide-teams', 'Recommended teams', teams ? `<div class="guide-teams">${teams}</div>` : ''),
    section('guide-weapons', 'Weapons', weapons ? `<ol class="guide-weapons">${weapons}</ol>` : ''),
    section('guide-artifacts', 'Artifacts and stats', artifactBody.trim()),
    section('guide-talents', 'Talent priority', talentBody.trim()),
    section('guide-er', 'Energy Recharge', er),
    section('guide-constellations', 'Constellations', cons ? `<ol class="guide-cons">${cons}</ol>` : ''),
    section('guide-rotation', 'Rotation', rotation ? `<ol class="guide-steps">${rotation}</ol>` : ''),
    section('guide-why', 'Why it works', why ? `<ul class="guide-why">${why}</ul>` : ''),
  ].join('');
}

async function catalogueHelpers() {
  const [characters, weapons, artifacts] = await Promise.all([roster(), publishedCatalogue('weapons').catch(() => []), publishedCatalogue('artifacts').catch(() => [])]);
  const weaponMap = new Map(weapons.map(row => [itemKey(row.name), row]));
  return { byName: new Map(characters.map(row => [row.name,row])), weapons:weaponMap, artifacts:new Map(artifacts.map(row => [itemKey(row.name), row])), weaponRarity: name => weaponMap.get(itemKey(name))?.rarity ?? 0 };
}

function emptyGuideBody() {
  const quick = ['Weapon', 'Artifacts', 'Main stats', 'Energy Recharge', 'Talents'];
  const sections = [['teams','Recommended teams'], ['weapons','Weapons'], ['artifacts','Artifacts and stats'],
    ['talents','Talent priority'], ['er','Energy Recharge'], ['constellations','Constellations'], ['rotation','Rotation'], ['why','Why it works']];
  return `<section class="guide-quick" aria-labelledby="guide-quick-title"><h2 id="guide-quick-title">Quick Build</h2><dl>
    ${quick.map(label => `<div><dt>${label}</dt><dd class="guide-empty">–</dd></div>`).join('')}
  </dl></section>${sections.map(([key,label]) => `<section class="guide-block" id="guide-${key}" aria-labelledby="guide-${key}-title">
    <h2 id="guide-${key}-title">${label}</h2><p class="guide-empty">–</p></section>`).join('')}`;
}

async function guideArchiveCharacter(catalogue, name) {
  const character = catalogue.byName.get(name);
  if (!character) return { name };
  try {
    const data = await publishedGameDetail('characters', character.id);
    return data?.item ? { ...character, ...data.item } : character;
  } catch { return character; }
}
function renderGuide(content, guide, { params, catalogue, archiveCharacter, banner = '', actions = '', empty = false, preview = {} }) {
  preview.disconnect?.();
  preview.disconnect = undefined;
  const styles = guide.playstyles ?? [];
  const styleId = styles.some(style => style.id === params.get('style')) ? params.get('style') : styles[0]?.id;
  const style = styles.find(item => item.id === styleId) ?? styles[0] ?? {};
  const meta = [guide.patch && `For Version ${e(guide.patch)}`, guide.updatedAt && `Updated ${e(guide.updatedAt)}`, guide.revision && `Revision ${e(guide.revision)}`].filter(Boolean).join(' · ');
  content.innerHTML = `<article class="guide-page" data-guide="${e(guide.slug ?? '')}">
    <nav class="character-detail-nav" aria-label="Character navigation">
      <a class="back" href="#guides"><span aria-hidden="true">←</span> Guides</a>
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
    <div data-guide-body>${empty ? emptyGuideBody() : quickBuild(guide, style, catalogue) + guideSections(guide, style, catalogue)}</div>
  </article>`;
  if (content.querySelector('[data-ranking-link]')) preview.disconnect = connectRankingDetails(content);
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
      <section class="empty-state"><h1>Character guide not found</h1><a class="button" href="#guides">Browse all guides</a></section></div>`;
    document.title = 'Leyra | Guide not found';
    return;
  }
  const guide = published ?? { character: known.name, slug, tagline: 'No guide has been published for this character yet.' };
  const mine = store.drafts(actor).find(draft => draft.slug === slug && draft.authorId === actor.id);
  const actions = can.create(actor) ? `<p class="guide-actions">${mine
    ? can.edit(actor, mine)
      ? `<a class="button" href="${route('studio', 'edit=' + mine.id)}">${icon('pencil', 14)} Continue your draft</a>`
      : `<a class="button" href="${route(slug, 'draft=' + mine.id)}">View your draft</a>`
    : `<a class="button" href="${route('studio', 'new=1&character=' + encodeURIComponent(guide.character))}">${icon('pencil', 14)} ${published ? 'Suggest a revision' : 'Write this guide'}</a>`}</p>` : '';
  const archiveCharacter = await guideArchiveCharacter(catalogue, guide.character);
  if (!isCurrent()) return;
  const disconnect = renderGuide(content, guide, { params, catalogue, archiveCharacter, actions, empty: !published });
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
function styleEditor(style, index, ctx) {
  const a = style.artifacts ?? {};
  const t = style.talents ?? {};
  return `<fieldset class="guide-style-editor" data-style-index="${index}" data-style-base="${e(JSON.stringify(style))}">
    <legend>Playstyle ${index + 1}</legend>
    <input type="hidden" name="id" value="${e(style.id ?? 'style-' + (index + 1))}">
    <label class="guide-field"><span>Name</span><input name="name" value="${e(style.name ?? '')}" maxlength="60"></label>
    <label class="guide-field"><span>Summary</span><textarea name="summary" rows="2">${e(style.summary ?? '')}</textarea></label>
    ${listView('teams', style.teams, ctx)}
    ${listView('sets', a.sets, ctx)}
    ${statsView(a,t,ctx)}
    ${listView('er', style.er, ctx)}
    ${listView('rotation', style.rotation, ctx)}
    ${listView('why', style.why, ctx)}
    <button type="button" class="button guide-remove-style" data-remove-style>Remove this playstyle</button>
  </fieldset>`;
}

function readEditor(form, draft, ctx) {
  const playstyles = [...form.querySelectorAll('[data-style-index]')].map(set => {
    const value = name => set.querySelector(':scope > [name="' + name + '"], :scope > label > [name="' + name + '"]').value;
    const {main,subs,order} = readBuildFields(set,ctx);
    const base=JSON.parse(set.dataset.styleBase || '{}');
    return clean({
      ...base, id: base.id || slugify(value('name')) || value('id'), name: value('name').trim(), summary: value('summary').trim(),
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

function editorView(draft, ctx) {
  const c = draft.content;
  const problems = guideProblems(c);
  return `<form class="guide-editor" data-editor="${e(draft.id)}" novalidate>
    <header class="guide-editor-head">
      <div><p class="guide-eyebrow">${e(statusText(draft.status))}${draft.baseRevision ? ` · revising published revision ${e(draft.baseRevision)}` : ''}</p>
      <h1>${e(c.character)} Guide</h1>
      <p>Pick items from the game catalogue and add your reasoning in the notes.</p></div>
    </header>
    ${draft.status === 'changes_requested' && draft.feedback ? `<aside class="guide-feedback" role="note"><strong>Feedback from ${e(draft.reviewerName ?? 'a reviewer')}</strong><p>${e(draft.feedback)}</p></aside>` : ''}
    <label class="guide-field"><span>Summary</span><input name="tagline" value="${e(c.tagline ?? '').replace(/^—$/, '')}" maxlength="160"></label>
    <label class="guide-field"><span>Game version</span><small>The patch this guide is written for.</small><input name="patch" value="${e(c.patch ?? '').replace(/^—$/, '')}" maxlength="12"></label>
    ${listView('weapons', c.weapons, ctx)}
    ${listView('constellations', c.constellations, ctx)}
    <div data-styles>${(c.playstyles ?? []).map((style,index)=>styleEditor(style,index,ctx)).join('')}</div>
    <button type="button" class="button" data-add-style>${icon('spark', 14)} Add playstyle</button>
    <div class="guide-editor-foot">
      ${problems.length ? `<ul class="guide-problems" aria-label="Before you can submit">${problems.map(problem => `<li>${e(problem)}</li>`).join('')}</ul>` : '<p class="guide-ready">Ready to submit for review.</p>'}
      <p class="guide-form-error" role="alert"></p>
      <div class="guide-editor-actions">
        <button class="button" type="submit" data-action="save">Save draft</button>
        <button class="button" type="submit" data-action="preview">Save and preview</button>
        <button class="button primary" type="submit" data-action="submit">Submit for review</button>
        <button class="button guide-danger" type="button" data-discard>Discard draft</button>
      </div>
    </div>
  </form>`;
}

function draftRow(draft, actor, mode) {
  const preview = route(draft.slug, 'draft=' + draft.id);
  return `<li class="guide-draft-row" data-draft-status="${e(draft.status)}">
    <div><strong>${e(draft.content.character)}</strong>
      <small>${e(statusText(draft.status))}${draft.baseRevision ? ' · revision' : ' · new guide'} · ${mode === 'review' ? `by ${e(draft.authorName)} · ` : ''}updated ${e(draft.updatedAt.slice(0, 16).replace('T', ' '))}</small>
      ${draft.status === 'changes_requested' && draft.feedback ? `<p class="guide-feedback-inline">${e(draft.feedback)}</p>` : ''}</div>
    <div class="guide-row-actions">
      <a class="button" href="${preview}">${icon('eye', 14)} ${mode === 'review' ? 'Review' : 'Preview'}</a>
      ${can.edit(actor, draft) ? `<a class="button" href="${route('studio', 'edit=' + draft.id)}">${icon('pencil', 14)} Edit</a>` : ''}
    </div></li>`;
}

export function renderConsoleGuides(root) {
  const actor = currentActor();
  if (actor.role !== 'owner' || !can.create(actor) || !can.review(actor)) return;
  const mine = store.drafts(actor).filter(draft => draft.authorId === actor.id && draft.status !== 'in_review');
  const queue = store.reviewQueue(actor);
  const published = store.allPublished().sort((a,b)=>a.character.localeCompare(b.character,'en'));
  const box = (title, items, empty) => `<section class="guides-section"><h2>${title}</h2>${items.length ? `<ul class="guide-drafts">${items.join('')}</ul>` : `<p class="guide-empty">${empty}</p>`}</section>`;
  root.innerHTML = `<div class="guide-studio guide-page">
    ${studioLinks(actor)}
    ${box('Published guides',published.map(guide=>`<li class="guide-draft-row"><div><strong>${e(guide.character)}</strong>${guide.patch ? `<small>Version ${e(guide.patch)}</small>` : ''}</div>
      <div class="guide-row-actions"><a class="button" href="${route(guide.slug)}">View Guide</a>
      <a class="button" href="${e(route('studio',new URLSearchParams({new:'1',character:guide.character})))}">Create revision</a></div></li>`),'No published guides yet.')}
    ${box('Your drafts',mine.map(draft=>draftRow(draft,actor,'own')),'No drafts yet.')}
    ${box('Waiting for review',queue.map(draft=>draftRow(draft,actor,'review')),'Nothing to review.')}
  </div>`;
}

export async function showStudio(content, { params, isCurrent, rerender }) {
  const actor = currentActor();
  const back = `<a class="back" href="#guides">${icon('spark', 14)} Guides</a>`;
  if (!can.create(actor) && !can.review(actor)) {
    content.innerHTML = `<div class="guide-page">${back}<section class="empty-state"><h1>Guide Studio</h1>
      <p>Guide Studio is available in the active Dev demo. Published guides stay open to everyone.</p>
      </section></div>`;
    return;
  }
  // New guide: pick a character, then open the editor.
  if (params.get('new')) {
    if (!can.create(actor)) { content.innerHTML = `<div class="guide-page">${back}<section class="empty-state"><h1>Not allowed</h1><p>Only Guide Creators can create guides.</p></section></div>`; return; }
    const characters = await roster().catch(() => []);
    if (!isCurrent()) return;
    const preset = params.get('character');
    if (preset && characters.some(character => character.name === preset)) {
      const draft = store.createDraft(actor, { character: preset });
      navigate(route('studio', 'edit=' + draft.id), { replace: true });
      return;
    }
    content.innerHTML = `<div class="guide-page">${back}<form class="guide-new" data-new-guide>
      <h1>Create Guide</h1><p>Choose the character. If a guide is already published, you start a revision; the current version stays live until a reviewer approves yours.</p>
      ${catalogPicker('characters','character','Character','',{characters})}
      <p class="guide-form-error" role="alert"></p>
      <button class="button primary" type="submit">Start draft</button></form></div>`;
    const newForm = content.querySelector('[data-new-guide]');
    connectGuideFields(newForm, buildEditorContext({characters}));
    newForm.addEventListener('submit', event => {
      event.preventDefault();
      const character=readCatalogField(newForm,'character');
      if(!characters.some(row=>row.name===character)){
        newForm.querySelector('.guide-form-error').textContent='Choose a character first.';
        return;
      }
      const draft = store.createDraft(actor, { character });
      navigate(route('studio', 'edit=' + draft.id));
    });
    return;
  }
  // Editor.
  if (params.get('edit')) {
    let draft;
    try { draft = store.draft(actor, params.get('edit')); } catch (error) { draft = null; }
    if (!draft || !can.edit(actor, draft)) {
      content.innerHTML = `<div class="guide-page">${back}<section class="empty-state"><h1>This draft cannot be edited</h1>
        <p>${draft ? 'It is waiting for review or belongs to someone else.' : 'It does not exist or you cannot open it.'}</p><a class="button" href="${route('studio')}">Open Studio</a></section></div>`;
      return;
    }
    const [characters,weapons,artifacts] = await Promise.all(['characters','weapons','artifacts'].map(category=>publishedCatalogue(category).catch(()=>[])));
    if (!isCurrent()) return;
    const ctx = buildEditorContext({characters,weapons,artifacts});
    content.innerHTML = `<div class="guide-page">${back}${editorView(draft,ctx)}</div>`;
    const form = content.querySelector('[data-editor]');
    const error = form.querySelector('.guide-form-error');
    const stylesRoot = form.querySelector('[data-styles]');
    connectGuideFields(form,ctx);
    let styleSerial = stylesRoot.children.length;
    form.querySelector('[data-add-style]').addEventListener('click', () => {
      stylesRoot.insertAdjacentHTML('beforeend', styleEditor({ name: '', id: 'style-' + Date.now() + '-' + styleSerial }, styleSerial++, ctx));
    });
    stylesRoot.addEventListener('click', event => {
      if (!event.target.closest('[data-remove-style]')) return;
      if (stylesRoot.children.length < 2) { error.textContent = 'A guide needs at least one playstyle.'; return; }
      event.target.closest('[data-style-index]').remove();
    });
    form.querySelector('[data-discard]').addEventListener('click', () => {
      if (!confirm('Discard this draft? This cannot be undone.')) return;
      try { store.discard(actor, draft.id); navigate(route('studio')); } catch (problem) { error.textContent = problem.message; }
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const action = event.submitter?.dataset.action ?? 'save';
      try {
        const saved = store.updateDraft(actor, draft.id, readEditor(form, draft, ctx));
        if (action === 'submit') { store.submit(actor, saved.id); navigate(route('studio')); }
        else if (action === 'preview') navigate(route(saved.slug, 'draft=' + saved.id));
        else { error.textContent = ''; rerender(); }
      } catch (problem) { error.textContent = problem.message; }
    });
    return;
  }
  // Overview.
  const mine = store.drafts(actor).filter(draft => draft.authorId === actor.id);
  const queue = store.reviewQueue(actor);
  content.innerHTML = `<div class="guide-page guide-studio">${back}
    <header class="guide-editor-head"><div><p class="guide-eyebrow">${e(roleLabels[actor.role])} · ${e(actor.name)}</p><h1>Guide Studio</h1></div>
      ${can.create(actor) ? `<a class="button primary" href="${route('studio', 'new=1')}">${icon('pencil', 16)} Create Guide</a>` : ''}</header>
    ${can.create(actor) ? `<section class="guides-section"><h2>Your drafts</h2>${mine.length ? `<ul class="guide-drafts">${mine.map(draft => draftRow(draft, actor, 'own')).join('')}</ul>` : '<p class="guide-empty">No drafts yet.</p>'}</section>` : ''}
    ${can.review(actor) ? `<section class="guides-section"><h2>Waiting for review</h2>${queue.length ? `<ul class="guide-drafts">${queue.map(draft => draftRow(draft, actor, 'review')).join('')}</ul>` : '<p class="guide-empty">Nothing to review.</p>'}</section>` : ''}
  </div>`;
}

export async function showGuides(content, rawId, options) {
  if (!rawId) return showGuidesHome(content, options);
  if (rawId === 'studio') return showStudio(content, options);
  return showGuide(content, rawId, options);
}
