import { collectionCharacterIdentity, collectionCharacterProgress, collectionRosterIds } from './collection-roster.mjs?v=20261220.collection-roster';
import { collectionGridSkeleton } from './skeleton.mjs?v=20261221.dev-wish-tracker';
import { collectionScope, getSelectedCollectionProfile, loadScopedCollection, readCollectionAccounts,
  saveScopedCollection, setSelectedCollectionProfile, syncLinkedCollection } from './collection-accounts.mjs?v=20261205.uid-collections';
import { createTravelerDraft, travelerDraftChanges } from './collection-editor.mjs?v=20261208.public-skeleton-parity';
import { travelerBase, travelerBases, travelerCollectionLevel, travelerElement, travelerElements, travelerForm, travelerId, travelerPortraitFiles, travelerSearch } from './traveler-planning.mjs?v=20261204.planner-merged-traveler';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';
import { publishedCatalogue } from './collection-catalogue.mjs?v=20261219.leyra-dev';
import { applyCollectionChanges, browserCollection, CollectionConflict, hasCollectionEntries,
  previewCollection } from './collection-data.mjs';

// Preserve already loaded nodes between Collection renders and SPA navigation.
const collectionIcons = new Map();
const maxRetainedIcons = 96;
function mountCollectionIcons(grid) {
  const icons = [...grid.querySelectorAll('img[data-collection-icon]')];
  for (const [index, placeholder] of icons.entries()) {
    const src = placeholder.dataset.collectionIcon;
    const key = src + '|' + placeholder.className + '|' + placeholder.getAttribute('width');
    const previous = collectionIcons.get(key);
    if (previous && !previous.isConnected) {
      placeholder.replaceWith(previous);
      collectionIcons.delete(key);
      collectionIcons.set(key, previous);
      continue;
    }
    placeholder.loading = index < 14 ? 'eager' : 'lazy';
    placeholder.addEventListener('load', () => {
      collectionIcons.delete(key);
      collectionIcons.set(key, placeholder);
      if (collectionIcons.size > maxRetainedIcons) collectionIcons.delete(collectionIcons.keys().next().value);
    }, { once:true });
    placeholder.src = src;
  }
  for (const item of collectionIcons.values()) if (!item.isConnected && item.parentNode) item.remove();
}

function groupBy(values, key) {
  const groups = new Map();
  for (const value of values) {
    const id = key(value);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(value);
  }
  return groups;
}

const talentLabels = { normal: 'Normal attack', skill: 'Elemental skill', burst: 'Elemental burst' };
const number = (label, name, value, max, min = 1) =>
  `<label class="game-filter"><span>${label}</span><input name="${name}" type="number" min="${min}" max="${max}" step="1" value="${value ?? ''}" placeholder="Unknown"></label>`;
const select = (label, name, value, min, max, prefix) =>
  `<label class="game-filter"><span>${label}</span><select name="${name}" aria-label="${label}"><option value="">Unknown</option>${
    Array.from({ length: max - min + 1 }, (_, index) => {
      const option = min + index;
      return `<option value="${option}"${option === value ? ' selected' : ''}>${prefix}${option}</option>`;
    }).join('')
  }</select></label>`;
const filterOptions = {
  element: ['Pyro', 'Hydro', 'Dendro', 'Electro', 'Anemo', 'Cryo', 'Geo'],
  weapon: ['Sword', 'Claymore', 'Polearm', 'Bow', 'Catalyst'],
  rarity: ['5', '4', '3', '2', '1'],
};
const elementIcons = { Pyro:'Fire',Hydro:'Water',Dendro:'Grass',Electro:'Electric',Anemo:'Wind',Cryo:'Ice',Geo:'Rock' };
function weaponFilterGroup(key, label, allLabel) {
  return `<div class="collection-weapon-facet collection-weapon-facet--${key}" role="group" aria-label="${label}">
    <button type="button" class="team-element-option" data-weapon-dimension="${key}" data-weapon-value="" aria-label="${allLabel}" aria-pressed="true">All</button>
    ${filterOptions[key].map(value => {
      const isType = key === 'weapon';
      const name = isType ? value : value + ' stars';
      const artwork = isType
        ? `<img draggable="false" src="https://gi.yatta.moe/assets/UI/UI_GachaTypeIcon_${value === 'Polearm' ? 'Pole' : value}.png" alt="" width="24" height="24" referrerpolicy="no-referrer"><span aria-hidden="true">${value.slice(0,2)}</span>`
        : value + '★';
      return `<button type="button" class="team-element-option${isType ? '' : ' collection-rarity-' + value}" data-weapon-dimension="${key}" data-weapon-value="${value}" aria-label="${name}" title="${name}" aria-pressed="false">${artwork}</button>`;
    }).join('')}
  </div>`;
}
const activeFilters = filters => Object.entries(filters).filter(([, value]) => value !== '');
function matchesFilters(item, filters) {
  return activeFilters(filters).every(([key, value]) => key === 'rarity'
    ? [item.rarity, ...(item.rarities ?? [])].some(rarity => String(rarity) === value)
    : key === 'element' && item.id === travelerId ? travelerElements.some(([name]) => name === value)
    : String(item[key] ?? '') === value);
}
const show = (value, prefix = '') => value == null ? 'Unknown' : prefix + value;
const progression = row => [
  `Level ${show(row.level)}`,
  ...('owned' in row || 'constellation' in row ? [show(row.constellation, 'C')] : []),
  ...('weaponId' in row || 'refinement' in row ? [show(row.refinement, 'R')] : []),
].join(' · ');
const editDescription = row => {
  if (!row) return 'No entry';
  const base = progression(row);
  return 'owned' in row ? `${row.owned ? 'Owned' : 'Not owned'} · ${base} · ${Object.entries(talentLabels)
    .map(([key, label]) => `${label} ${show(row.talents?.[key])}`).join(' · ')}` : base;
};

const elementColors = { Pyro:'#ff9d6b', Hydro:'#6cc4ff', Dendro:'#9ad16b', Electro:'#c59bff', Anemo:'#7fe0c2', Cryo:'#a6e4ff', Geo:'#f2c76b' };
function characterHead(item, isTraveler, observed) {
  const icon = isTraveler ? gameAsset(travelerPortraitFiles[0]) : gameAsset(item?.icon);
  const rarity = Number([item?.rarity, ...(item?.rarities ?? [])].find(value => Number(value) >= 4)) || 0;
  const meta = [item?.element, item?.weapon].filter(Boolean).join(' · ');
  const source = observed ? `From Showcase${Number.isFinite(Date.parse(observed.observedAt)) ? ' · ' + new Date(observed.observedAt).toLocaleDateString() : ''}` : 'Saved manually';
  return `<header class="cdlg-head" data-rarity="${rarity}" style="--cdlg-element:${elementColors[item?.element] ?? '#cdb6ff'}">
    <span class="cdlg-portrait">${icon ? `<img draggable="false" src="${icon}" alt="" width="96" height="96">` : ''}</span>
    <span class="cdlg-title"><h2 id="collection-dialog-title">${e(item?.name ?? 'Character')}</h2>
      <span class="cdlg-meta">${rarity ? `<span class="cdlg-stars">${'★'.repeat(rarity)}</span>` : ''}${meta ? e(meta) : ''}</span>
      <span class="cdlg-source${observed ? ' is-showcase' : ''}">${e(source)}</span></span>
    <button type="button" class="cdlg-close" data-cancel aria-label="Close">×</button>
  </header>`;
}
function characterStats(row, showDetails) {
  const value = (v, prefix = '') => v == null ? '<span class="cdlg-unknown">—</span>' : e(prefix + v);
  const cons = row.constellation;
  return `<div class="cdlg-stats">
    <div class="cdlg-stat"><span class="cdlg-label">Level</span><strong>${value(row.level)}</strong></div>
    ${showDetails ? `<div class="cdlg-stat"><span class="cdlg-label">Constellation</span><strong>${value(cons, 'C')}</strong>
      <span class="cdlg-pips" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i${cons != null && i < cons ? ' class="on"' : ''}></i>`).join('')}</span></div>
    <div class="cdlg-stat cdlg-stat--talents"><span class="cdlg-label">Talents</span><strong>${['normal', 'skill', 'burst'].map(key => value(row.talents?.[key])).join('<span class="cdlg-sep">/</span>')}</strong>
      <span class="cdlg-sub">Normal · Skill · Burst</span></div>` : ''}
  </div>`;
}

function buildMarkup(build) {
  const values = pairs => `<dl class="collection-stats">${pairs.map(([label, value]) =>
    `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>`;
  const weapon = build.weapon;
  return `<details class="collection-build"><summary>Equipped build · ${e(Number.isFinite(Date.parse(build.observedAt)) ? new Date(build.observedAt).toLocaleString() : 'Current showcase')}</summary>
    <p>${e(progression(build))}${build.constellation === undefined ? ' · Constellation unknown' : ''}</p>
    ${build.talents ? values(Object.entries(build.talents).map(([key, value]) => [talentLabels[key], value])) : ''}
    ${weapon ? `<p><strong>Equipped weapon</strong> · ${e(weapon.name)} · ${e(progression({ ...weapon, weaponId: weapon.itemId }))}</p>` : ''}
    ${build.stats ? `<h4>Character stats</h4>${values(Object.entries(build.stats))}` : ''}
    ${build.artifacts ? `<h4>Equipped artifacts</h4><ul>${Object.entries(build.artifacts).map(([slot, artifact]) =>
      `<li><strong>${e(slot)}</strong> · ${e(artifact.name)}${artifact.level == null ? '' : ` +${artifact.level}`}
       ${artifact.rarity ? ` · ${artifact.rarity}★` : ''}${artifact.mainStat ? `<div>${e(artifact.mainStat)}</div>` : ''}${artifact.substats?.length ? values(artifact.substats) : ''}</li>`).join('')}</ul>` : ''}
    </details>`;
}

export async function showCollection(root, { active, loadLinked, collectionOwner = () => null }) {
  root.innerHTML = `<section class="collection-toolbar" aria-label="Collection controls">
    <div class="collection-heading">
      <div><h1>My Collection</h1><p class="collection-location">Mark what you own. Saved in this browser.</p></div>
      <div class="collection-hero-art" aria-hidden="true">${filterOptions.element.map(element =>
        `<img draggable="false" src="${element === 'Cryo' ? 'assets/icons/cryo-fallback.svg' : gameImage(gameAsset('UI_Buff_Element_' + elementIcons[element]))}" alt="" width="30" height="30" data-element="${element}">`).join('')}</div>
      <div class="collection-heading-actions">
      <button type="button" class="collection-edit-toggle" data-edit-mode aria-pressed="false" disabled>Edit</button>
      <details class="collection-options">
        <summary class="collection-options-toggle" aria-label="Collection options">···</summary>
        <div class="panel collection-options-panel">
          <a href="#settings/data?action=import">Import JSON</a>
          <a href="#settings/data?action=export">Export JSON</a>
          <button type="button" data-browser hidden>Review browser collection</button>
        </div>
      </details>
      </div>
    </div>
    <section class="collection-sync" aria-label="Genshin account and Showcase sync" hidden>
      <div class="collection-sync-actions">
        <label class="collection-account-picker" data-account-picker hidden>
          <span>Genshin UID</span><select data-sync-account aria-label="Genshin UID for this collection"></select>
        </label>
        <button class="collection-filter-toggle" type="button" data-sync hidden disabled>Sync Showcase</button>
        <a href="#settings/linked" data-link-uid hidden>Manage linked UIDs</a>
      </div>
      <p data-sync-help></p>
      <p class="collection-feedback" role="status" data-sync-status></p>
    </section>
    <div class="collection-nav">
      <div class="collection-tabs" role="group" aria-label="Collection sections">
        <button type="button" data-section="characters" aria-pressed="true"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>Characters</button>
        <button type="button" data-section="weapons" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m14 15 6-7 1-5-5 1-7 6M8 9l7 7M10 12l-6 6a1.4 1.4 0 0 0 2 2l6-6"/></svg>Weapons</button>
      </div>
      <p class="collection-count" data-count aria-live="polite"></p>
    </div>
    <div class="collection-stats" data-collection-stats hidden></div>
    <div class="collection-controls">
      <div class="collection-search-tools">
        <input type="search" class="collection-search" data-search aria-label="Search collection" placeholder="Search characters…">
        <button type="button" class="collection-filter-toggle" data-filter-toggle aria-expanded="false" aria-controls="collection-advanced-filters">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7z" stroke-linejoin="round"/></svg> Filter<span data-filter-count></span>
        </button>
      </div>
      <div class="collection-character-facets" data-character-facets>
      <div class="collection-element-filters team-element-switch" role="group" aria-label="Filter by element">
        <button type="button" class="team-element-option" data-collection-element="" aria-pressed="true" aria-label="All elements">All</button>
        ${filterOptions.element.map(element => `<button type="button" class="team-element-option collection-element-button"
          data-collection-element="${element}" title="${element}" aria-label="${element}" aria-pressed="false">
          <img draggable="false" src="${element === 'Cryo' ? 'assets/icons/cryo-fallback.svg' : gameImage(gameAsset('UI_Buff_Element_' + elementIcons[element]))}" alt="" width="24" height="24">
          <span aria-hidden="true">${element.slice(0,2)}</span>
        </button>`).join('')}
      </div>
      <div class="collection-rarity-filters" role="group" aria-label="Filter by rarity">
        <button type="button" class="team-element-option" data-collection-rarity="" aria-pressed="true" aria-label="All rarities">All</button>
        <button type="button" class="team-element-option collection-rarity-5" data-collection-rarity="5" aria-pressed="false" aria-label="5 stars">5★</button>
        <button type="button" class="team-element-option collection-rarity-4" data-collection-rarity="4" aria-pressed="false" aria-label="4 stars">4★</button>
      </div>
      </div>
      <div class="collection-weapon-filters" role="group" aria-label="Weapon filters" hidden>
        ${weaponFilterGroup('weapon','Weapon type','All types')}
        ${weaponFilterGroup('rarity','Weapon rarity','All rarities')}
      </div>
      <div class="collection-filters" aria-label="Filter by ownership">
        <button type="button" data-filter="all" aria-pressed="true">All</button>
        <button type="button" data-filter="owned" aria-pressed="false">Owned</button>
        <button type="button" data-filter="missing" aria-pressed="false">Missing</button>
      </div>
    </div>
    <div id="collection-advanced-filters" class="collection-advanced-filters panel" hidden>
      <div class="collection-filter-fields" data-filter-fields></div>
      <button class="collection-filter-reset" type="button" data-filter-reset>Reset filters</button>
    </div>
    <p class="collection-feedback" role="status" data-status>Loading collection…</p>
  </section>
  <p class="collection-feedback" role="status" data-catalogue-status></p>
    <div class="collection-grid"></div>
    <dialog class="collection-dialog" aria-labelledby="collection-dialog-title"></dialog>`;
  const page = root.querySelector('.collection-toolbar');
  const get = selector => root.querySelector(selector);
  const dialog = get('dialog.collection-dialog');
  const grid = get('.collection-grid');
  const status = get('[data-status]');
  const catalogueStatus = get('[data-catalogue-status]');
  const blockImageAction = event => {
    if (event.target instanceof HTMLImageElement) event.preventDefault();
  };
  for (const surface of [page, grid, dialog]) {
    surface.addEventListener('dragstart', blockImageAction);
    surface.addEventListener('contextmenu', blockImageAction);
  }
  let owner, ownerReady = false;
  const isCurrent = () => active() && page.isConnected && (!ownerReady || collectionOwner() === owner);
  const scope = () => collectionScope(owner, selectedProfile);
  const load = () => loadScopedCollection(scope());
  const catalogues = {};
  const cataloguePending = new Set();
  let section = 'characters';
  const filters = { characters: 'all', weapons: 'all' };
  const advanced = { characters: {}, weapons: {} };
  const selectedElements = new Set();
  let selectedRarity = '';
  const characterFacets = get('[data-character-facets]');
  const rarityFilters = get('.collection-rarity-filters');
  rarityFilters.addEventListener('click', event => {
    const button = event.target.closest('[data-collection-rarity]');
    if (!button || section !== 'characters') return;
    const value = button.dataset.collectionRarity;
    selectedRarity = selectedRarity === value ? '' : value;
    if (event.detail && document.activeElement === button) button.blur();
    render();
  });
  const elementFilters = get('.collection-element-filters');
  elementFilters.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) event.target.remove();
  }, true);
  elementFilters.addEventListener('click', event => {
    const button = event.target.closest('[data-collection-element]');
    if (!button || section !== 'characters') return;
    const value = button.dataset.collectionElement;
    if (!value) selectedElements.clear();
    else if (!selectedElements.delete(value)) selectedElements.add(value);
    if (event.detail && document.activeElement === button) button.blur();
    render();
  });
  const filterToggle = get('[data-filter-toggle]');
  const filterPanel = get('#collection-advanced-filters');
  const filterFields = get('[data-filter-fields]');
  const weaponFilters = get('.collection-weapon-filters');
  function setFilterPanel(open) {
    filterPanel.hidden = !open;
    filterToggle.setAttribute('aria-expanded', String(open));
  }
  function paintWeaponFilters() {
    for (const button of weaponFilters.querySelectorAll('[data-weapon-dimension]')) {
      const { weaponDimension, weaponValue } = button.dataset;
      button.setAttribute('aria-pressed', String((advanced.weapons[weaponDimension] ?? '') === weaponValue));
    }
  }
  function paintFilterFields() {
    const weapons = section === 'weapons';
    characterFacets.hidden = weapons;
    filterToggle.hidden = weapons;
    weaponFilters.hidden = !weapons;
    if (weapons) {
      setFilterPanel(false);
      filterFields.replaceChildren();
      paintWeaponFilters();
      return;
    }
    filterFields.innerHTML = `<label class="game-filter"><span>Weapon type</span>
      <select data-dimension="weapon" aria-label="Weapon type"><option value="">All</option>
       ${filterOptions.weapon.map(value => `<option value="${value}"${advanced.characters.weapon === value ? ' selected' : ''}>${value}</option>`).join('')}
      </select>
    </label>`;
  }
  weaponFilters.addEventListener('click', event => {
    const button = event.target.closest('button[data-weapon-dimension]');
    if (!button || section !== 'weapons') return;
    const { weaponDimension, weaponValue } = button.dataset;
    advanced.weapons[weaponDimension] = advanced.weapons[weaponDimension] === weaponValue ? '' : weaponValue;
    if (event.detail && document.activeElement === button) button.blur();
    paintWeaponFilters();
    render();
  });
  weaponFilters.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    image.remove();
  }, true);
  function updateFilterCount() {
    const count = activeFilters(advanced[section]).length;
    get('[data-filter-count]').textContent = count ? String(count) : '';
    get('[data-filter-reset]').disabled = !count;
  }
  paintFilterFields();
  updateFilterCount();
  filterToggle.addEventListener('click', () => setFilterPanel(filterPanel.hidden));
  page.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !filterPanel.hidden && filterPanel.contains(document.activeElement)) {
      setFilterPanel(false);
      filterToggle.focus();
    }
  });
  const changeFilter = event => {
    const field = event.target.closest('select[data-dimension]');
    if (!field) return;
    advanced[section][field.dataset.dimension] = field.value;
    updateFilterCount();
    render();
  };
  filterFields.addEventListener('change', changeFilter);
  get('[data-filter-reset]').addEventListener('click', () => {
    advanced[section] = {};
    paintFilterFields();
    updateFilterCount();
    render();
    filterFields.querySelector('select')?.focus();
  });
  let data;
  let saving = false;
  let editing = false;
  let syncVersion = null;
  let linkedAccounts = [];
  let selectedProfile = '';
  let scopeVersion = 0;
  const editToggle = get('[data-edit-mode]');
  const syncButton = get('[data-sync]');
  const syncSelect = get('[data-sync-account]');
  const syncStatus = get('[data-sync-status]');
  const syncHelp = get('[data-sync-help]');
  const picker = get('[data-account-picker]');
  const syncPanel = get('.collection-sync');
  const manage = get('[data-link-uid]');
  const isSyncing = () => syncVersion === scopeVersion;
  const canSync = link => Boolean(link?.published && !link.banned && !link.removed);
  editToggle.addEventListener('click', () => {
    if (!data || saving || !isCurrent()) return;
    editing = !editing;
    editToggle.textContent = editing ? 'Done' : 'Edit';
    editToggle.setAttribute('aria-pressed', String(editing));
    render();
  });
  function updateActions() {
    const ready = Boolean(data);
    const busy = saving || isSyncing();
    const entry = linkedAccounts.find(account => account.id === selectedProfile);
    editToggle.disabled = !ready || busy;
    get('[data-browser]').disabled = !ready || busy;
    syncSelect.disabled = saving || !linkedAccounts.length;
    syncButton.hidden = !canSync(entry);
    syncButton.disabled = !ready || busy || syncButton.hidden;
    if (isSyncing()) syncButton.setAttribute('aria-busy', 'true');
    else syncButton.removeAttribute('aria-busy');
  }
  async function loadScope(profile) {
    selectedProfile = profile;
    const version = ++scopeVersion;
    data = undefined;
    editing = false;
    editToggle.textContent = 'Edit';
    editToggle.setAttribute('aria-pressed', 'false');
    if (dialog.open) dialog.close();
    get('.collection-options').open = false;
    get('[data-browser]').hidden = true;
    grid.dataset.collectionSection = section;
    grid.setAttribute('aria-busy','true');
    if (grid.dataset.loadingSkeleton !== section || !grid.firstElementChild) {
      grid.dataset.loadingSkeleton = section;
      grid.innerHTML = collectionGridSkeleton(section);
    }
    get('[data-count]').textContent = '';
    syncStatus.textContent = '';
    status.textContent = 'Loading collection…';
    const entry = linkedAccounts.find(account => account.id === profile);
    syncHelp.textContent = entry ? canSync(entry)
      ? 'Only characters shown in this public Showcase are imported. Other characters can be marked manually.'
      : 'This Showcase is not public. You can still edit this collection manually.'
      : 'Collection changes are saved in this browser.';
    updateActions();
    const activeRead = () => isCurrent() && version === scopeVersion;
    try {
      const result = await load();
      if (!activeRead()) return;
      data = result;
      status.textContent = '';
      if (profile) {
        try {
          get('[data-browser]').hidden = !hasCollectionEntries(browserCollection().collection);
        } catch { /* Scoped storage is independent of the original browser collection. */ }
      }
      render();
    } catch (error) {
      if (activeRead()) {
        status.textContent = error.message;
        grid.removeAttribute('aria-busy');
        grid.replaceChildren();
        delete grid.dataset.loadingSkeleton;
      }
    } finally {
      if (activeRead()) updateActions();
    }
    if (activeRead() && data && canSync(entry)) await syncCollection(entry, version);
  }

  async function loadSyncAccounts() {
    try {
      const result = await loadLinked?.(readCollectionAccounts);
      if (!isCurrent()) return;
      owner = collectionOwner();
      ownerReady = true;
      linkedAccounts = owner && Array.isArray(result) ? result : [];
      manage.hidden = !owner;
      syncPanel.hidden = !owner;
      if (linkedAccounts.length) {
        picker.hidden = false;
        syncSelect.innerHTML = '<option value="">Browser collection (no UID)</option>' + linkedAccounts.map((entry, i) => {
          const name = entry.name || ('Genshin account ' + (i + 1));
          const ending = String(entry.lastFour ?? entry.uidLastFour ?? '').match(/\d{4}$/)?.[0];
          const uid = /^\d{9,10}$/.test(String(entry.uid ?? '')) ? 'UID ' + entry.uid : ending ? 'UID ••••' + ending : '';
          return `<option value="${e(entry.id)}">${e([name, uid, entry.primary ? 'Primary' : ''].filter(Boolean).join(' · '))}</option>`;
        }).join('');
        syncSelect.value = getSelectedCollectionProfile(owner, linkedAccounts);
      }
      await loadScope(syncSelect.value);
    } catch {
      if (!isCurrent()) return;
      owner = collectionOwner();
      ownerReady = true;
      manage.hidden = !owner;
      syncPanel.hidden = false;
      await loadScope('');
      if (isCurrent()) syncStatus.textContent = 'Linked UIDs could not be loaded. Your browser collection is still available.';
    }
  }

  syncSelect.addEventListener('change', () => {
    const next = syncSelect.value;
    if (!isCurrent() || saving || (next && !linkedAccounts.some(entry => entry.id === next))) {
      syncSelect.value = selectedProfile;
      return;
    }
    setSelectedCollectionProfile(owner, next);
    void loadScope(next);
  });

  async function syncCollection(entry, version) {
    const activeRead = () => isCurrent() && version === scopeVersion;
    if (!data || !activeRead() || isSyncing() || saving || !canSync(entry)) return;
    const scopeForRequest = scope();
    syncVersion = version;
    updateActions();
    syncStatus.textContent = 'Importing Showcase characters…';
    try {
      const result = await loadLinked((request, activeLinked) =>
        syncLinkedCollection(request, () => activeLinked() && activeRead(), entry, scopeForRequest));
      if (!activeRead() || !result) return;
      data = result;
      render();
      if (result.imported) {
        syncStatus.textContent = result.failed
          ? `${result.imported} Showcase characters checked. Some builds could not be loaded.`
          : `${result.imported} Showcase ${result.imported === 1 ? 'character' : 'characters'} checked for this UID.`;
      } else {
        syncStatus.textContent = result.failed
          ? 'Showcase builds could not be loaded. Your collection was kept.'
          : 'No public characters in this Showcase yet. Your collection was kept.';
      }
    } catch (error) {
      if (activeRead()) syncStatus.textContent = error.message || 'The Showcase could not be imported. Your saved collection was kept.';
    } finally {
      if (activeRead()) {
        syncVersion = null;
        updateActions();
      }
    }
  }
  syncButton.addEventListener('click', () => {
    const entry = linkedAccounts.find(account => account.id === selectedProfile);
    if (entry) void syncCollection(entry, scopeVersion);
  });


  function index() {
    const copies = groupBy(Object.entries(data.collection.weapons), ([, copy]) => copy.weaponId);
    const observations = data.showcase ?? [];
    const builds = groupBy(observations.filter(build => section === 'characters' ? build.characterId : build.weapon?.itemId),
      build => section === 'characters' ? collectionCharacterIdentity(build.characterId) : String(build.weapon.itemId));
    const fallbackIds = section === 'characters' ? Object.keys(data.collection.characters).map(collectionCharacterIdentity) : [...copies.keys()];
    const items = new Map([...new Set([...fallbackIds, ...builds.keys()])].map(id => {
      const entry = builds.get(id)?.[0];
      return [id, { id, name: (section === 'characters' ? entry?.name : entry?.weapon?.name) ?? id }];
    }));
    for (const item of catalogues[section] ?? []) {
      if (section === 'characters' && travelerBase(item.id)) {
        items.set(travelerId, { id:travelerId, name:'Traveler', rarity:5, weapon:'Sword' });
      } else items.set(item.id, item);
    }
    if (section === 'characters') {
      items.set(travelerId, { id:travelerId, name:'Traveler', rarity:5, weapon:'Sword' });
    }
    return { items, copies, builds };
  }

  function render() {
    if (!isCurrent() || !data) return;
    const { items, builds, copies } = index();
    const progress = collectionCharacterProgress(data.collection.characters, data.showcase);
    const owned = (item, copies, builds) => section === 'characters' ? progress.owned(item.id) : Boolean(copies.length || builds.length);
    const search = get('[data-search]').value.trim().toLowerCase();
    const filter = filters[section];
    grid.dataset.collectionSection = section;
    for (const button of rarityFilters.querySelectorAll('[data-collection-rarity]')) {
      button.setAttribute('aria-pressed',String(button.dataset.collectionRarity === selectedRarity));
    }
    for (const button of elementFilters.querySelectorAll('[data-collection-element]')) {
      const element = button.dataset.collectionElement;
      button.setAttribute('aria-pressed',String(element ? selectedElements.has(element) : !selectedElements.size));
    }
    root.querySelectorAll('[data-filter]').forEach(button =>
      button.setAttribute('aria-pressed', button.dataset.filter === filter));
    const catalogue = catalogues[section];
    const waiting = !catalogue && cataloguePending.has(section);
    if (grid.getAttribute('aria-busy') !== String(waiting)) grid.setAttribute('aria-busy',String(waiting));
    if (waiting) {
      get('[data-count]').textContent = '';
      if (grid.dataset.loadingSkeleton !== section || !grid.firstElementChild) {
        grid.dataset.loadingSkeleton = section;
        grid.innerHTML = collectionGridSkeleton(section);
      }
      return;
    }
    delete grid.dataset.loadingSkeleton;
    const catalogueIds = catalogue && Array.from(section === 'characters' ? collectionRosterIds(catalogue) : new Set(catalogue.map(item => item.id)));
    const ownedIds = catalogueIds ? catalogueIds.filter(id => owned(items.get(id), copies.get(id) ?? [], builds.get(id) ?? [])) : [];
    get('[data-count]').textContent = catalogueIds ? `${ownedIds.length} / ${catalogueIds.length} owned` : '';
    const stats = get('[data-collection-stats]');
    stats.hidden = !catalogueIds;
    if (catalogueIds) {
      const ownedSet = new Set(ownedIds);
      const stat = (label, ids, tone) => {
        const have = ids.filter(id => ownedSet.has(id)).length;
        const share = ids.length ? Math.round(have / ids.length * 100) : 0;
        return `<div class="collection-stat collection-stat--${tone}"><span>${label}<small>${share}%</small></span>
          <strong>${have}<small> / ${ids.length}</small></strong><i style="--share:${Math.max(share, have ? 2 : 0)}%"></i></div>`;
      };
      const ofRarity = rarity => catalogueIds.filter(id => Number(items.get(id)?.rarity) === rarity);
      stats.innerHTML = stat(section === 'characters' ? 'Characters owned' : 'Weapons owned', catalogueIds, 'all') +
        stat('5★', ofRarity(5), 'gold') + stat('4★', ofRarity(4), 'purple');
    }
    const releaseOrder = new Map((catalogue ?? []).map((item, index) =>
      [section === 'characters' ? collectionCharacterIdentity(item.id) : item.id, index]));
    const rows = [];
    for (const item of [...items.values()].sort((a,b) =>
      Number(a.id === travelerId) - Number(b.id === travelerId) ||
      (releaseOrder.get(a.id) ?? Infinity) - (releaseOrder.get(b.id) ?? Infinity) || a.name.localeCompare(b.name, 'en'))) {
      const observations = builds.get(item.id) ?? [];
      const weaponCopies = copies.get(item.id) ?? [];
      const isOwned = owned(item, weaponCopies, observations);
      if (!(item.name.toLowerCase().includes(search) || item.id.includes(search) ||
          (section === 'characters' && item.id === travelerId && travelerSearch.includes(search))) ||
          (filter === 'owned' && !isOwned) || (filter === 'missing' && isOwned) ||
          (section === 'characters' && selectedElements.size && item.id !== travelerId && !selectedElements.has(item.element)) ||
          (section === 'characters' && selectedRarity && !matchesFilters(item, { rarity:selectedRarity })) ||
          !matchesFilters(item, advanced[section])) continue;
      const row = data.collection.characters[item.id];
      const image = gameAsset(item.icon);
      if (section === 'characters') {
        const observed = observations[0];
        const isTraveler = item.id === travelerId;
        const knownTravelerForms = new Map();
        if (isTraveler) {
          for (const build of observations) {
            const element = travelerElement(build.characterId) || build.element;
            if (element && Number.isInteger(build.constellation)) knownTravelerForms.set(element,build.constellation);
          }
          for (const [id,form] of Object.entries(data.collection.characters)) {
            const element = travelerElement(id);
            if (element && Number.isInteger(form.constellation)) knownTravelerForms.set(element,form.constellation);
          }
        }
        const selectedTravelerElement = selectedElements.size === 1 ? [...selectedElements][0] : '';
        const shown = isTraveler ? { level:travelerCollectionLevel(data.collection.characters) ?? observed?.level,
          constellation:selectedTravelerElement ? knownTravelerForms.get(selectedTravelerElement) :
            knownTravelerForms.size === 1 ? knownTravelerForms.values().next().value : undefined } : { ...observed, ...row, level: row?.level ?? observed?.level ?? progress.level(item.id) };
        const portrait = isTraveler ? travelerPortraitFiles.map((file, i) =>
          `<img draggable="false" class="collection-traveler-half collection-traveler-half--${i}" data-collection-icon="${gameAsset(file)}" alt="" loading="lazy" width="128" height="128">`).join('') :
          image ? `<img draggable="false" data-collection-icon="${image}" alt="" loading="lazy" width="128" height="128">` : '';
        const levelLabel = shown.level == null ? '' : 'Lv. ' + shown.level;
        const progressionText = shown.constellation == null ? '' : 'C' + shown.constellation;
        const detailTag = editing || isOwned ? 'button' : 'div';
        const rarity = [item.rarity, ...(item.rarities ?? [])].map(String).find(value => value === '5' || value === '4') ?? '';
        rows.push(`<article class="collection-character${isOwned ? '' : ' collection-missing'}" data-character-rarity="${rarity}">
          <${detailTag}${detailTag === 'button' ? ' type="button" data-edit="' + e(item.id) + '" aria-label="' + (editing ? 'Edit ' : 'View ') + e([item.name,levelLabel,progressionText].filter(Boolean).join(', ')) + '"' : ''} class="collection-card-detail">
            <span class="collection-portrait${isTraveler ? ' collection-traveler-portrait' : ''}" aria-hidden="true">${portrait}${levelLabel ? `<span class="collection-portrait-level">${e(levelLabel)}</span>` : ''}${progressionText ? `<span class="collection-portrait-level collection-portrait-constellation" title="Constellation ${shown.constellation}">${e(progressionText)}</span>` : ''}</span>
            <strong>${e(item.name)}</strong>
          </${detailTag}>
          ${editing && !isTraveler ? `<label class="collection-check"><input type="checkbox" data-check="${e(item.id)}" aria-label="Own ${e(item.name)}"${isOwned ? ' checked' : ''}></label>` : ''}
        </article>`);
        continue;
      }
      const weaponRarity = [item.rarity, ...(item.rarities ?? [])].map(String).find(value => /^[1-5]$/.test(value)) ?? '';
      rows.push(`<article class="collection-character collection-weapon${isOwned ? '' : ' collection-missing'}" data-weapon-rarity="${weaponRarity}">
        <div class="collection-card-detail">
          <span class="collection-portrait collection-weapon-portrait" aria-hidden="true">${image ? `<img draggable="false" data-collection-icon="${image}" alt="" loading="lazy" width="128" height="128">` : ''}</span>
          <strong>${e(item.name)}</strong>
          <span class="collection-progression">${weaponCopies.length} manual ${weaponCopies.length === 1 ? 'copy' : 'copies'}</span>
        </div>
        <div class="collection-weapon-details">
        ${weaponCopies.map(([id, copy], i) => editing ? `<button type="button" class="button collection-copy"
            data-edit="${e(item.id)}" data-copy="${id}">Copy ${i + 1} · ${e(progression(copy))}</button>` :
            `<p>Copy ${i + 1} · ${e(progression(copy))}</p>`).join('')}
            ${editing ? `<button type="button" class="button" data-edit="${e(item.id)}" aria-label="Add ${e(item.name)} copy">Add copy</button>` : ''}
            ${observations.length ? `<p>Enka equipped on ${e([...new Set(observations.map(build => build.name ?? build.characterId))].join(', '))}</p>` : ''}
            ${observations.map(build => `<p>${e(build.name ?? build.characterId)} · ${e(progression({ ...build.weapon, weaponId: item.id }))} ·
              ${e(new Date(build.observedAt).toLocaleDateString())}</p>`).join('')}
        </div>
      </article>`);
    }
    grid.innerHTML = rows.join('') || '<p>No matching entries.</p>';
    mountCollectionIcons(grid);
  }

  async function loadCatalogue(category) {
    if (catalogues[category]) {
      delete catalogueStatus.dataset.loading;
      catalogueStatus.textContent = '';
      return;
    }
    cataloguePending.add(category);
    catalogueStatus.dataset.loading = 'true';
    catalogueStatus.textContent = 'Loading game catalogue…';
    if (category === section) render();
    try {
      catalogues[category] = (await publishedCatalogue(category))
        .filter(item => category !== 'characters' || !/^1000011[78]-/.test(String(item.id)))
        .map(item => ({
          ...item, id: (category === 'characters' ? 'c-' : '') + item.id,
        }));
      if (isCurrent() && category === section) catalogueStatus.textContent = '';
    } catch (error) {
      if (isCurrent() && category === section) catalogueStatus.textContent = error.message;
    }
    cataloguePending.delete(category);
    if (isCurrent() && category === section) {
      delete catalogueStatus.dataset.loading;
      render();
    }
  }

  function open(markup) {
    if (!isCurrent()) return;
    dialog.innerHTML = markup;
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector('button').focus();
  }

  function preview(changes, title, note = '') {
    open(`<form data-preview>
      <h2 id="collection-dialog-title">${e(title)}</h2>
      ${note ? `<p>${e(note)}</p>` : ''}
      ${changes.length ? `<p>Choose the changes to apply. Confirm the values shown below.</p>
        <ul class="collection-preview">${changes.map(({ section: category, id, before, after }, index) => {
          const ref = category === 'characters' ? id : (after ?? before).weaponId;
          const name = catalogues[category]?.find(item => item.id === ref)?.name ?? ref;
          return `<li><label><input type="checkbox" name="change" value="${index}" checked>
            <span><strong>${e(name)}</strong> · ${e(id)}
            <small>Current: ${e(editDescription(before))}</small>
            <small>Proposed: ${e(editDescription(after))}</small></span></label></li>`;
        }).join('')}</ul>` : '<p>No changes to apply.</p>'}
      <p role="status" data-dialog-status></p>
      <div class="collection-actions">
        ${changes.length ? '<button class="button primary" type="submit">Apply selected changes</button>' : ''}
        <button class="button" type="button" data-cancel>Close</button>
      </div>
    </form>`);
    dialog.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      const selected = new FormData(event.currentTarget).getAll('change').map(index => changes[Number(index)]);
      if (selected.length) void save(selected);
    });
  }

  async function save(changes, anchor) {
    if (!data || !isCurrent() || saving || isSyncing()) return;
    saving = true;
    updateActions();
    const feedback = dialog.open ? dialog.querySelector('[data-dialog-status]') ?? status : status;
    const controls = [...(anchor ? grid.querySelectorAll('[data-check]') : dialog.querySelectorAll('button,input,select'))];
    const enabled = controls.filter(control => !control.disabled);
    enabled.forEach(control => { control.disabled = true; });
    feedback.textContent = 'Saving…';
    try {
      const collection = applyCollectionChanges(data.collection, changes);
      const result = await saveScopedCollection(scope(), data.revision, collection);
      if (!isCurrent()) return;
      data = result;
      if (dialog.open) dialog.close();
      status.textContent = 'Collection saved.';
      render();
      if (anchor) focusCheck(anchor);
    } catch (error) {
      if (!isCurrent()) return;
      if (anchor) { render(); focusCheck(anchor); }
      if (error instanceof CollectionConflict || error.code === 'collection_conflict') {
        try {
          const latest = await load();
          if (!isCurrent()) return;
          data = latest;
          render();
          const review = changes.map(change => ({ ...change, before: data.collection[change.section][change.id] }))
            .filter(change => change.before !== undefined || change.after !== undefined);
          preview(review, 'Review concurrent changes', 'Another save changed your collection. Compare the latest values with your pending edits.');
        } catch (loadError) {
          feedback.textContent = loadError.message;
        }
      } else {
        feedback.textContent = error.message;
      }
    } finally {
      saving = false;
      enabled.forEach(control => { control.disabled = false; });
      if (isCurrent()) updateActions();
    }
  }

  function editor(id, copy, travelerChoice, editNow = false, draft = null) {
    const category = section;
    const edit = editing || editNow;
    const item = index().items.get(id);
    const isCharacter = category === 'characters';
    const isTraveler = isCharacter && id === travelerId;
    const allObserved = isCharacter ? (data.showcase ?? []).filter(build =>
      isTraveler ? travelerBase(build.characterId) : build.characterId === id) : [];
    const element = isTraveler ? travelerChoice ?? (selectedElements.size === 1 ? [...selectedElements][0] :
      allObserved[0]?.element ?? '') : '';
    const observations = isTraveler && element ? allObserved.filter(build =>
      travelerElement(build.characterId) === element || build.element === element) : allObserved;
    const candidates = isTraveler && element ? travelerBases.map(base => travelerForm(base, element)).filter(Boolean) : [];
    const savedForm = candidate => {
      const row = data.collection.characters[candidate];
      return row?.constellation != null || Object.keys(row?.talents ?? {}).length > 0;
    };
    const key = isTraveler ? draft?.forms.get(element)?.id ?? candidates.find(savedForm) ??
      candidates.find(candidate => observations.some(build => build.characterId === candidate)) ??
      candidates.find(candidate => data.collection.characters[candidate]) ?? candidates[0] ?? travelerId :
      isCharacter ? id : copy ?? crypto.randomUUID();
    const row = data.collection[category][key];
    const observed = observations[0];
    const sharedLevel = travelerCollectionLevel(data.collection.characters) ?? allObserved[0]?.level;
    if (edit && isTraveler && !draft) draft = createTravelerDraft(sharedLevel);
    const displayed = draft?.forms.get(element)?.values ??
      (isCharacter ? { ...observed, ...row, talents:{ ...observed?.talents, ...row?.talents } } : row);
    const level = isTraveler ? (draft ? draft.level : sharedLevel) : displayed?.level;
    const ownedByDefault = isTraveler || (row?.owned ?? Boolean(observations.length));
    const elementChoice = isTraveler ? `<label class="game-filter"><span>Traveler element</span>
      <select aria-label="Traveler element" data-collection-traveler-element>
        <option value="">General</option>${travelerElements.map(([name]) =>
          `<option value="${name}"${name === element ? ' selected' : ''}>${name}</option>`).join('')}
      </select></label>` : '';
    const collectTravelerDraft = (form, includeForm = false) => {
      const values = new FormData(form);
      draft.capture(element,key,values,includeForm || form.dataset.travelerFormDirty === 'true');
    };
    const connectElement = () => dialog.querySelector('[data-collection-traveler-element]')?.addEventListener('change', event => {
      if (edit) {
        const form = dialog.querySelector('form');
        if (!form.reportValidity()) { event.target.value = element; return; }
        collectTravelerDraft(form);
      }
      editor(id, copy, event.target.value, edit, draft);
      dialog.querySelector('[data-collection-traveler-element]')?.focus();
    });
    const head = isCharacter ? characterHead(item, isTraveler, observations[0]) : '';
    if (!edit) {
      if (!isCharacter || !ownedByDefault) return;
      const snapshot = observations[0];
      const summary = { ...snapshot, ...row, ...(isTraveler ? {level} : {}), talents: { ...snapshot?.talents, ...row?.talents } };
      open(`<div class="cdlg">${head}
        ${elementChoice}
        ${characterStats(summary, !isTraveler || element)}
        ${observations.length ? `<div class="cdlg-builds">${observations.map(buildMarkup).join('')}</div>` : ''}
        <div class="collection-actions cdlg-actions">
          <button type="button" class="button primary" data-dialog-edit autofocus>Edit</button>
          <button type="button" class="button" data-cancel>Close</button>
        </div></div>`);
      dialog.querySelector('[data-dialog-edit]').addEventListener('click', () => {
        editor(id, copy, element || travelerChoice, true);
        dialog.querySelector('input[name="level"]')?.focus();
      });
      connectElement();
      return;
    }
    if (isCharacter) {
      const showDetails = !isTraveler || element;
      open(`<form class="cdlg">${head}
        <p class="cdlg-hint">${observations.length ? 'Values come from your Showcase. Change anything that is different.' : 'Set what you have in game.'}</p>
        <div class="cdlg-fields">
          ${elementChoice}
          ${!isTraveler ? `<label class="cdlg-owned"><input name="owned" type="checkbox" ${ownedByDefault ? 'checked' : ''}><span>Owned</span></label>` : ''}
          <div class="cdlg-field cdlg-level"><span class="cdlg-label">Level</span>
            <div class="cdlg-level-row"><input name="level" type="number" min="1" max="100" step="1" value="${level ?? ''}" placeholder="—" aria-label="Level">
            ${[70, 80, 90, 100].map(value => `<button type="button" class="cdlg-quick" data-level-quick="${value}">${value}</button>`).join('')}</div></div>
          ${showDetails ? `<fieldset class="cdlg-field cdlg-cons"><legend class="cdlg-label">Constellation</legend><div class="cdlg-cons-row">
            ${Array.from({ length: 7 }, (_, value) => `<label><input type="radio" name="constellation" value="${value}"${displayed?.constellation === value ? ' checked' : ''}><span>C${value}</span></label>`).join('')}
            <label class="cdlg-cons-unknown"><input type="radio" name="constellation" value=""${displayed?.constellation == null ? ' checked' : ''}><span>?</span></label>
          </div></fieldset>
          <div class="cdlg-field"><span class="cdlg-label">Talents</span><div class="cdlg-talents">
            ${Object.entries(talentLabels).map(([field, label]) => `<label><span>${({ normal:'Normal', skill:'Skill', burst:'Burst' })[field]}</span>
              <input name="${field}" type="number" min="1" max="20" step="1" value="${displayed?.talents?.[field] ?? ''}" placeholder="—" aria-label="${label}"></label>`).join('')}
          </div></div>` : ''}
        </div>
        ${observations.length ? `<div class="cdlg-builds">${observations.map(buildMarkup).join('')}</div>` : ''}
        <p role="status" data-dialog-status></p>
        <div class="collection-actions cdlg-actions">
          <button type="submit" class="button primary">Save</button>
          <button type="button" class="button" data-cancel>Cancel</button>
        </div>
      </form>`);
      dialog.querySelector('.cdlg-level-row')?.addEventListener('click', event => {
        const quick = event.target.closest('[data-level-quick]');
        if (!quick) return;
        const input = dialog.querySelector('input[name="level"]');
        input.value = quick.dataset.levelQuick;
        input.dispatchEvent(new Event('input', { bubbles:true }));
      });
    } else open(`<form>
      <h2 id="collection-dialog-title">${e(item.name)} · Weapon copy</h2>
      <div class="collection-edit-fields">
        ${number('Level', 'level', level, 100)}
        ${select('Refinement', 'refinement', row?.refinement, 1, 5, 'R')}
      </div>
      <p role="status" data-dialog-status></p>
      <div class="collection-actions">
        <button type="submit" class="button primary">Save</button>
        ${copy ? '<button type="button" class="button" data-remove>Remove copy</button>' : ''}
        <button type="button" class="button" data-cancel>Cancel</button>
      </div>
    </form>`);
    dialog.querySelector('[data-remove]')?.addEventListener('click', () =>
      preview([{ section: category, id: key, before: row }], 'Remove weapon copy'));
    connectElement();
    dialog.querySelector('form').addEventListener('input', event => {
      if (isTraveler && ['constellation', ...Object.keys(talentLabels)].includes(event.target.name))
        event.currentTarget.dataset.travelerFormDirty = 'true';
    });
    dialog.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const numbers = fields => Object.fromEntries(fields.flatMap(field =>
        values.get(field) == null || values.get(field) === '' ? [] : [[field, Number(values.get(field))]]));
      if (isTraveler) {
        collectTravelerDraft(event.currentTarget,true);
        void save(travelerDraftChanges(data.collection.characters,draft));
        return;
      }
      const after = isCharacter ? { owned: values.has('owned'), ...numbers(['level', 'constellation']),
        talents: numbers(Object.keys(talentLabels)) } : { weaponId: id, ...numbers(['level', 'refinement']) };
      void save([{ section: category, id: key, before: row, after }]);
    });
  }

  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-cancel]')) dialog.close();
  });
  dialog.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
  grid.addEventListener('click', event => {
    const button = event.target.closest('[data-edit]');
    if (button && isCurrent()) editor(button.dataset.edit, button.dataset.copy);
  });
  get('[data-search]').addEventListener('input', render);
  function focusCheck(id) {
    const next = [...grid.querySelectorAll('[data-check]')].find(input => input.dataset.check === id);
    (next ?? get('[data-filter="' + filters[section] + '"]'))?.focus({ preventScroll: true });
  }
  grid.addEventListener('change', event => {
    const check = event.target.closest('[data-check]');
    if (!check || check.dataset.check === travelerId || !data || !editing || !isCurrent()) return;
    if (saving || isSyncing()) { check.checked = !check.checked; return; }
    const id = check.dataset.check;
    const before = data.collection.characters[id];
    const changes = [{ section:'characters', id, before, after:{ ...before, owned:check.checked } }];
    void save(changes, id);
  });
  root.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    filters[section] = button.dataset.filter;
    render();
  }));
  root.querySelectorAll('[data-section]').forEach(button => button.addEventListener('click', () => {
    section = button.dataset.section;
    paintFilterFields();
    updateFilterCount();
    get('[data-search]').placeholder = section === 'characters' ? 'Search characters…' : 'Search weapons…';
    root.querySelectorAll('[data-section]').forEach(tab => tab.setAttribute('aria-pressed', tab === button));
    render();
    void loadCatalogue(section);
  }));
  function reviewImport(incoming, title) {
    const changes = previewCollection(data.collection, incoming);
    status.textContent = '';
    preview(changes, title, 'Review manual entries before applying them to this collection.');
  }
  const options = get('.collection-options');
  options.addEventListener('keydown', event => {
    if (event.key === 'Escape' && options.open) {
      options.open = false;
      options.querySelector('summary').focus();
    }
  });
  get('[data-browser]').addEventListener('click', () => {
    options.open = false;
    try {
      reviewImport(browserCollection().collection, 'Review browser collection');
    } catch (error) { status.textContent = error.message; }
  });

  grid.dataset.collectionSection = section;
  grid.dataset.loadingSkeleton = section;
  grid.setAttribute('aria-busy','true');
  grid.innerHTML = collectionGridSkeleton(section);
  void loadCatalogue(section);
  updateActions();
  await loadSyncAccounts();
}

