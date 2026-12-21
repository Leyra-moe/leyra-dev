import { localPlannerMaterialIcon, localPlannerPortraitIcon, plannerPortraitName } from './material-planner-art.mjs?v=20261221.calc-redesign';
import { connectWeaponCalculator } from './weapon-calculator.mjs?v=20261221.calc-redesign';
import { travelerBases, travelerElement as elementOf, travelerForm, travelerId, travelerIdentity, travelerPortraitFiles, travelerSearch } from './traveler-planning.mjs?v=20261204.planner-merged-traveler';
import { calculateTalentPlan, mergePlannerMaterials, talentAscensionNote, talentSlots } from './material-planner-talents.mjs?v=20261204.planner-talents';
import { collectionPlannerProgression, markedPlannerCollection, plannerCharacterBase, plannerCharacterMatches, plannerScopeStorage, plannerSearchKey, plannerTravelerOptions, readPlannerFavorites, writePlannerFavorites } from './material-planner-characters.mjs?v=20261208.beta-main';
import { collectionScope, getSelectedCollectionProfile, loadScopedCollection, readCollectionAccounts } from './collection-accounts.mjs?v=20261205.uid-collections';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';
import { availableStages, calculatePlan, estimateHerosWit, persistPlanner, planXpBooks, remaining, restorePlanner, xpBooks } from './material-plan.mjs?v=20261204.planner-merged-traveler';

const format = new Intl.NumberFormat('en-GB');
const amount = (value, partial = false) => value === null ? 'Unknown' : (partial ? '≥ ' : '') + format.format(value);
const talentUrl = new URL('../assets/data/material-planner-talents.json?v=20261208.calc-roster', import.meta.url);
const catalogueUrl = new URL('../assets/data/material-planner.json?v=20261208.calc-roster', import.meta.url);

const imageArt = (name, lazy = false) => {
  const remote = gameAsset(name);
  if (!remote) return '';
  const src = localPlannerPortraitIcon(name) ?? localPlannerMaterialIcon(name) ?? gameImage(remote);
  const fallback = src !== remote ? remote : name.endsWith('_HD') ? gameAsset(name.slice(0, -3)) : null;
  return '<img src="' + e(src) + '" alt="" width="44" height="44" decoding="async" referrerpolicy="no-referrer"' +
    (fallback ? ' data-planner-icon-fallback="' + e(fallback) + '"' : '') + (lazy ? ' loading="lazy"' : '') + '>';
};
const portraitArt = (name, lazy = false) => '✦' + imageArt(name, lazy);
const travelerArt = lazy => '✦' + travelerPortraitFiles.map((name, i) =>
  '<span class="planner-traveler-half planner-traveler-half--' + i + '">' + imageArt(name, lazy) + '</span>').join('');
function plannerArt(key, name) {
  const [type, fallback, fixed] = key === 'mora' ? ['mora', '◉', 'UI_ItemIcon_202'] :
    key.startsWith('book-') ? ['exp', '▤', 'UI_ItemIcon_' + key.slice(5)] : ['material', '✦', name];
  return '<span class="planner-art planner-art--' + type + '" aria-hidden="true">' +
    fallback + imageArt(fixed) + '</span>';
}

export async function showMaterialPlanner(root, active, loadLinked = async () => null, { collectionOwner = () => null } = {}) {
  const heroIcon = name => `<img src="${e(localPlannerMaterialIcon(name))}" alt="" width="120" height="120" decoding="async">`;
  root.innerHTML = `<header class="page-heading game-heading planner-page-heading planner-hero">
      <div class="planner-hero-copy"><h1>Upgrade Calculator</h1><p>Pick a character or weapon and see exactly what to farm.</p>
        <div class="planner-mode" role="tablist" aria-label="Calculator">
          <button type="button" role="tab" aria-selected="true" data-planner-mode="character">Character</button>
          <button type="button" role="tab" aria-selected="false" data-planner-mode="weapon">Weapon</button>
        </div></div>
      <div class="planner-hero-art" aria-hidden="true">${heroIcon('UI_ItemIcon_104003')}${heroIcon('UI_ItemIcon_104013')}${heroIcon('UI_ItemIcon_202')}</div>
    </header>
    <div class="planner-layout">
      <form class="panel planner-inputs" aria-label="Character progression">
        <div class="planner-choice">
          <button type="button" class="planner-portrait-trigger" id="planner-character" aria-label="Choose a character" aria-haspopup="dialog" aria-controls="planner-picker" disabled>
            <span class="planner-portrait" data-portrait aria-hidden="true">✦</span>
            <span class="planner-swap" aria-hidden="true">⇄</span>
          </button>
          <div class="planner-character-summary">
            <span class="planner-character-caption">Character</span>
            <div class="planner-character-name-row">
              <strong class="planner-character-name" data-current-character>Choose a character</strong>
            <button type="button" class="planner-star" data-planner-favorite aria-label="Favorite character" aria-pressed="false" disabled hidden>☆</button>
            </div>
            <p class="planner-character-hint">Select the portrait to switch.</p>
            <label class="planner-element-choice" data-traveler-element hidden>
              <span>Traveler element</span>
              <select name="travelerElement" aria-label="Traveler element" disabled></select>
            </label>
            <p data-catalogue-status role="status">Loading character data…</p>
            <p data-favorite-status role="status" hidden></p>
          </div>
        </div>
        <div class="planner-progression">
          <div>
            <label for="planner-from">Current level</label>
            <input id="planner-from" name="from" type="number" min="1" max="90" step="1" inputmode="numeric">
            <label data-stage hidden><span class="planner-sr">Current ascension</span><select name="fromStage" aria-label="Current ascension"></select></label>
            <p data-suggestion></p>
          </div>
          <span class="planner-arrow" aria-hidden="true">→</span>
          <div>
            <label for="planner-to">Target level</label>
            <input id="planner-to" name="to" type="number" min="1" max="90" step="1" inputmode="numeric">
            <label data-stage hidden><span class="planner-sr">Target ascension</span><select name="toStage" aria-label="Target ascension"></select></label>
          </div>
          <div class="planner-presets" aria-label="Quick target levels">
            <button type="button" data-target="70">70</button>
            <button type="button" data-target="80">80</button>
            <button type="button" data-target="90">90</button>
          </div>
        </div>
        <section class="planner-talent-plan" data-talent-plan aria-labelledby="planner-talents-title">
          <h2 id="planner-talents-title">Talents</h2>
          <p class="planner-talent-intro" data-talent-status role="status">Choose a character to plan talents.</p>
          <div class="planner-talent-grid" data-talent-grid hidden>
            ${talentSlots.map((name, index) => `<fieldset class="planner-talent-slot">
              <legend><span class="planner-art" data-talent-icon="${index}" aria-hidden="true">✦</span>${name}</legend>
              <div><label>Current<input type="number" min="1" max="10" inputmode="numeric" name="talentFrom${index}" value="1" data-talent-field disabled></label>
              <span aria-hidden="true">→</span>
              <label>Target<input type="number" min="1" max="10" inputmode="numeric" name="talentTo${index}" value="6" data-talent-field disabled></label></div>
            </fieldset>`).join('')}
          </div>
          <p class="planner-note" data-talent-warning role="status" hidden></p>
        </section>
        <p role="status" data-storage-status></p>
      </form>
      <section class="panel planner-result" aria-label="Materials needed">
        <div class="planner-result-heading">
          <h2>Materials needed</h2>
          <p class="planner-range-chip" data-planner-range hidden></p>
        </div>
        <div data-plan-results><p class="planner-empty planner-result-empty">Choose a character to see what you need.</p></div>
      </section>
      <dialog id="planner-picker" class="planner-picker" aria-labelledby="planner-picker-heading">
        <div class="planner-picker-head">
          <h2 id="planner-picker-heading">Choose a character</h2>
          <button type="button" class="planner-picker-close" aria-label="Close character picker" data-close-picker>×</button>
        </div>
        <input type="search" class="planner-search" aria-label="Search characters" placeholder="Search characters…" autofocus>
        <div data-character-grid></div>
        <p class="planner-empty" data-picker-empty hidden>No matching characters.</p>
      </dialog>
    </div>`;
  // Keep the decorative fallback if a catalogue icon is not available on the CDN.
  const layout = root.querySelector('.planner-layout');
  const weaponReady = connectWeaponCalculator(root, active);
  const modeTabs = [...root.querySelectorAll('[data-planner-mode]')];
  const showMode = mode => {
    for (const tab of modeTabs) tab.setAttribute('aria-selected', String(tab.dataset.plannerMode === mode));
    layout.hidden = mode !== 'character';
    const weapon = root.querySelector('.weapon-calculator');
    if (weapon) weapon.hidden = mode !== 'weapon';
  };
  for (const tab of modeTabs) tab.onclick = () => showMode(tab.dataset.plannerMode);
  void Promise.resolve(weaponReady).finally(() => { if (root.querySelector('[data-planner-mode="character"]')?.getAttribute('aria-selected') === 'true') showMode('character'); });
  showMode('character');
  layout.addEventListener('error', event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.closest('.planner-art, .planner-portrait')) return;
    if (img.dataset.plannerIconFallback) {
      const backup = img.dataset.plannerIconFallback;
      delete img.dataset.plannerIconFallback;
      img.src = backup;
    } else img.remove();
  }, true);
  const form = root.querySelector('form');
  const picker = root.querySelector('#planner-picker');
  const pickerButton = root.querySelector('#planner-character');
  const pickerSearch = picker.querySelector('input');
  const pickerGrid = picker.querySelector('[data-character-grid]');
  const pickerEmpty = picker.querySelector('[data-picker-empty]');
  const results = root.querySelector('[data-plan-results]');
  const range = root.querySelector('[data-planner-range]');
  const catalogueStatus = root.querySelector('[data-catalogue-status]');
  const storageStatus = root.querySelector('[data-storage-status]');
  const suggestion = root.querySelector('[data-suggestion]');
  const talentPanel = form.querySelector('[data-talent-plan]');
  const talentGrid = talentPanel.querySelector('[data-talent-grid]');
  const talentStatus = talentPanel.querySelector('[data-talent-status]');
  const talentWarning = talentPanel.querySelector('[data-talent-warning]');
  const talentRequest = fetch(talentUrl, { signal: AbortSignal.timeout(8000) })
    .then(r => r.ok ? r.json() : null).catch(() => null);
  let talentData, materialFilter = 'all';
  const linkedRequest = Promise.resolve().then(() => loadLinked(readCollectionAccounts))
    .then(links => ({ links })).catch(() => ({ failed: true }));

  let catalogue;
  try {
    const response = await fetch(catalogueUrl, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Catalogue unavailable');
    catalogue = await response.json();
    if (!Array.isArray(catalogue?.characters)) throw new Error('Catalogue unavailable');
    if (active()) catalogueStatus.textContent = 'Loading My Collection…';
  } catch {
    catalogue = null;
    if (active()) catalogueStatus.textContent = 'Character catalogue unavailable. Saved plans can still be edited.';
  }
  if (!active()) return;
  const { links, failed } = await linkedRequest;
  if (!active()) return;
  if (catalogue) catalogueStatus.textContent = '';
  const owner = collectionOwner();
  let scope = '', scopeReady = false;
  let ownedRows = {}, collectionUnavailable = false;
  try {
    if (owner && (failed || !Array.isArray(links))) throw new Error('Links unavailable');
    const selectedProfile = owner ? getSelectedCollectionProfile(owner, links) : '';
    scope = collectionScope(owner, selectedProfile);
    scopeReady = true;
    ownedRows = markedPlannerCollection(loadScopedCollection(scope).collection);
  } catch { collectionUnavailable = true; }

  // Keep the old browser-only plan available in the Browser Collection scope.
  // Never reuse a linked UID’s automatically suggested stats on another UID.
  let plannerStorage;
  let state = { selected: '', plans: new Map(), stock: new Map() };
  try {
    if (!scopeReady) throw new Error('Scope unavailable');
    plannerStorage = plannerScopeStorage(scope);
    state = restorePlanner(plannerStorage);
  } catch { storageStatus.textContent = 'Saved plans could not be read.'; }

  const characters = new Map((catalogue?.characters ?? []).map(row => [row.id, row]));
  for (const id of new Set([state.selected, ...state.plans.keys()])) {
    if (id && !characters.has(id)) characters.set(id, { id, name: id + ' (catalogue unavailable)' });
  }
  const fields = form.elements;
  pickerButton.disabled = characters.size === 0;
  if (!characters.has(state.selected)) state.selected = '';
  const restoredForms = state.travelerForms;
  const previousBase = plannerCharacterBase(state.selected);
  if (travelerBases.includes(previousBase)) state.travelerBase = previousBase;
  state.travelerForms = Object.fromEntries(['c-10000005', 'c-10000007'].flatMap(base => {
    const id = restoredForms?.[base];
    return plannerTravelerOptions(characters, base).some(option => option.id === id) ? [[base,id]] : [];
  }));
  const travelerElement = fields.travelerElement;
  const travelerLabel = travelerElement.closest('[data-traveler-element]');
  function setTravelerElement() {
    const options = plannerTravelerOptions(characters, state.selected);
    travelerLabel.hidden = travelerElement.disabled = !options.length;
    travelerElement.replaceChildren(new Option('Choose an element', ''));
    for (const { id, element } of options) travelerElement.add(new Option(element, id));
    travelerElement.value = options.some(option => option.id === state.selected) ? state.selected : '';
  }

  let favorites = new Set();
  try { favorites = new Set([...readPlannerFavorites()].map(travelerIdentity)); } catch { /* Continue without stored favorites. */ }
  const owned = new Set(Object.keys(ownedRows).map(travelerIdentity));
  const favoriteNotice = form.querySelector('[data-favorite-status]');
  const favoriteButton = form.querySelector('[data-planner-favorite]');

  function updateFavoriteButton() {
    const character = characters.get(state.selected);
    const starred = Boolean(character && favorites.has(travelerIdentity(character.id)));
    const name = travelerIdentity(character?.id) === travelerId ? 'Traveler' : character?.name;
    favoriteButton.disabled = favoriteButton.hidden = !character;
    favoriteButton.textContent = starred ? '★' : '☆';
    favoriteButton.setAttribute('aria-pressed', String(starred));
    favoriteButton.setAttribute('aria-label', character ? 'Favorite ' + name : 'Favorite character');
    favoriteButton.title = starred ? 'Remove favorite' : 'Add favorite';
  }

  favoriteButton.addEventListener('click', () => {
    const id = travelerIdentity(state.selected);
    if (!characters.has(state.selected)) return;
    const next = new Set(favorites);
    if (!next.delete(id)) next.add(id);
    try {
      writePlannerFavorites(next);
      favorites = next;
      favoriteNotice.hidden = true;
      updateFavoriteButton();
    } catch {
      favoriteNotice.textContent = 'This browser could not save your favorite.';
      favoriteNotice.hidden = false;
    }
  });

  function renderPicker() {
    const focusId = picker.contains(document.activeElement) ? document.activeElement?.dataset?.characterId : null;
    const query = plannerSearchKey(pickerSearch.value);
    const ordinary = [...characters.values()].filter(character =>
      travelerIdentity(character.id) === character.id && character.id !== travelerId &&
      plannerCharacterMatches(character, query));
    const hasTraveler = [...characters.keys()].some(id => travelerIdentity(id) === travelerId);
    const matches = [...ordinary, ...(hasTraveler && travelerSearch.includes(query) ?
      [{id:travelerId, name:'Traveler'}] : [])].sort((a,b) => a.name.localeCompare(b.name, 'en'));
    const mine = matches.filter(character => owned.has(character.id));
    mine.sort((a,b) => Number(favorites.has(b.id)) - Number(favorites.has(a.id)));
    const pinned = matches.filter(character => favorites.has(character.id) && !owned.has(character.id));
    const rest = matches.filter(character => !favorites.has(character.id) && !owned.has(character.id));
    const card = character => `<button type="button" class="planner-character-option" data-character-id="${e(character.id)}"
      aria-pressed="${character.id === travelerIdentity(state.selected)}">
      <span class="planner-portrait" aria-hidden="true">${character.id === travelerId ? travelerArt(true) : portraitArt(plannerPortraitName(character), true)}</span>
      <span>${e(character.name)}</span>
    </button>`;
    const group = (title, items, note = '') => items.length || note ? `<section class="planner-picker-group" aria-label="${title}">
      <h3>${title}</h3>${note ? `<p class="planner-empty" role="status">${note}</p>` : ''}
      ${items.length ? `<div class="planner-character-grid">${items.map(card).join('')}</div>` : ''}
    </section>` : '';
    const note = collectionUnavailable ? 'My Collection could not be loaded.' :
      'Mark characters as owned in My Collection to see them here.';
    pickerGrid.innerHTML = group('My Characters', mine, !query && !mine.length ? note : '') +
      group('Favorites', pinned) + group('All Characters', rest);
    pickerEmpty.hidden = matches.length > 0;
    if (focusId && picker.open) {
      [...pickerGrid.querySelectorAll('[data-character-id]')]
        .find(node => node.dataset.characterId === focusId)
        ?.focus({ preventScroll: true });
    }
  }

  function save() {
    try {
      if (!plannerStorage) throw new Error('Scope unavailable');
      persistPlanner(state, plannerStorage);
    } catch { storageStatus.textContent = 'This browser could not save the plan.'; }
  }

  function stages(field, level, value) {
    const choices = availableStages(level);
    field.replaceChildren();
    if (choices.length !== 1) field.add(new Option(choices.length ? 'Choose ascension' : '—', ''));
    choices.forEach((stage, index) => field.add(new Option(choices.length === 2 ?
      (index === 0 ? 'Before ascension' : 'Already ascended') : 'Stage ' + stage, stage)));
    field.value = choices.length === 1 ? choices[0] : choices.includes(value) ? value : '';
    field.disabled = choices.length < 2;
    field.closest('[data-stage]').hidden = field.disabled;
  }

  function stepBooks(step) {
    const plan = planXpBooks([step]);
    if (!plan) return '';
    const label = bookTags(plan);
    return label ? '<br><small>' + label + '</small>' : '';
  }

  function bookTags(plan) {
    return xpBooks.flatMap((book, index) => plan.counts[index] ?
      [plan.counts[index] + '× ' + e(book.name)] : []).join(' · ');
  }

  function setTalentControls(plan) {
    const entry = talentData?.byCharacter?.[state.selected];
    talentGrid.hidden = !entry;
    talentStatus.textContent = entry ? 'Use base talent levels 1–10, before constellation bonuses.' :
      !state.selected ? 'Choose a character to plan talents.' :
      /^c-1000000[57]$/.test(state.selected) ? 'Choose the Traveler’s element above to plan talents.' :
      talentData === undefined ? 'Loading talent materials…' : 'Talent materials are unavailable for this character.';
    talentSlots.forEach((name, index) => {
      const current = fields['talentFrom' + index], target = fields['talentTo' + index];
      current.value = plan?.talents?.[index]?.from ?? 1;
      const savedTarget = plan?.talents?.[index]?.to ?? 6;
      target.value = Math.max(Number(current.value), savedTarget);
      current.disabled = target.disabled = !entry;
      current.setAttribute('aria-label', name + ' current level');
      target.setAttribute('aria-label', name + ' target level');
      talentGrid.querySelector('[data-talent-icon="' + index + '"]').innerHTML = portraitArt(entry?.[index + 1]);
    });
  }

  function requirements() {
    const plan = state.plans.get(state.selected);
    range.hidden = true;
    talentWarning.hidden = true;
    if (!plan) {
      results.innerHTML = '<p class="planner-empty planner-result-empty">Choose a character to see what you need.</p>';
      return;
    }
    const result = calculatePlan(plan, characters.get(state.selected), catalogue?.exp);
    if (result.error) {
      results.innerHTML = `<p role="status">${e(result.error)}</p>`;
      return;
    }
    range.innerHTML = `<span>Lv. ${plan.from}</span><span aria-hidden="true">→</span><span class="planner-sr">to</span><span>${plan.to}</span>`;
    range.hidden = false;
    const books = planXpBooks(result.steps);
    const purple = xpBooks[0];
    const estimatedBooks = estimateHerosWit(result.exp);
    const talent = calculateTalentPlan(plan.talents, talentData, state.selected);
    const needsAscension = !talent.error && talent.minStage > plan.toStage;
    if (talent.error || needsAscension) {
      talentWarning.hidden = false;
      talentWarning.textContent = talent.error ?? ('The talent target requires ascending at Lv. ' +
        talentAscensionNote(talent.minStage) + '. Raise your character target or select Already ascended at that cap.');
    }
    const materialOrder = id => id.startsWith('1041') ? 0 : id.startsWith('100') ? 1 :
      id.startsWith('113') && result.materials.has(id) ? 2 : id.startsWith('112') ? 3 :
      id === '104319' ? 7 : id.startsWith('1043') ? 4 : id.startsWith('113') ? 5 : 6;
    const items = (map, partial) => [...map]
      .sort(([a],[b]) => materialOrder(a) - materialOrder(b) || Number(a) - Number(b))
      .map(([id, value]) => [
        'item-' + id, catalogue?.materials?.[id] ?? talentData?.materials?.[id] ?? 'Material #' + id, value, partial,
      ]);
    const talentCosts = talent.error ? new Map() : talent.materials;
    const partial = result.missingCosts || talent.missing || Boolean(talent.error);
    const [bookRow, moraRow] = [
      ['book-' + purple.id, purple.name, estimatedBooks, false],
      ['mora', 'Mora', result.mora === null ? null : result.mora + (talent.error ? 0 : talent.mora), partial],
    ];
    const combined = mergePlannerMaterials(result.materials, talentCosts);
    const rows = [bookRow, moraRow, ...items(combined, partial)];
    const materialRows = materialFilter === 'ascension' ? items(result.materials, result.missingCosts) :
      materialFilter === 'talents' ? items(talentCosts, talent.missing || Boolean(talent.error)) :
      items(combined, partial);
    const card = ([key, name, required, partial]) => `<li data-material-kind="${key === 'mora' ? 'mora' : key.startsWith('book-') ? 'exp' : 'ascension'}">
      ${plannerArt(key, catalogue?.icons?.[key.slice(5)] ?? talentData?.icons?.[key.slice(5)])}
      <div><strong>${e(amount(required, partial))}</strong><small>${e(name)}</small></div>
    </li>`;
    const stockOpen = results.querySelector('[data-stock-panel]')?.open ?? false;
    const stepsOpen = results.querySelector('.planner-steps')?.open ?? false;
    results.innerHTML = `${partial || result.exp === null ?
      '<p class="planner-unknown" role="status">Some catalogue data is missing. Unknown totals or known minimums (≥) are shown below.</p>' : ''}
      <div class="planner-material-groups">
        <section class="planner-budget" aria-labelledby="planner-budget-title">
          <h3 id="planner-budget-title">XP &amp; Mora</h3>
          <ul class="planner-materials planner-materials--priority">${[bookRow, moraRow].filter(row => row[2] !== 0 || row === moraRow).map(card).join('')}</ul>
        </section>
        <section class="planner-ascension" aria-labelledby="planner-ascension-title">
          <div class="planner-material-toolbar">
            <h3 id="planner-ascension-title">Materials</h3>
            <div class="planner-material-filters" role="group" aria-label="Filter materials">
              ${[['all','All'],['ascension','Ascension'],['talents','Talents']].map(([key,label]) =>
                `<button type="button" data-material-filter="${key}" aria-pressed="${materialFilter === key}">${label}</button>`).join('')}
            </div>
          </div>
          ${materialRows.length ? `<ul class="planner-materials">${materialRows.map(card).join('')}</ul>` :
            `<p class="planner-empty planner-filter-empty">${materialFilter === 'talents' && !talent.requested && !talent.error ?
              'Set a higher target in Talents to see its materials.' : 'No materials to show for this filter.'}</p>`}
        </section>
      </div>
      <details class="planner-details" data-stock-panel ${stockOpen ? 'open' : ''}><summary>Track my stock <small>Optional</small></summary>
      <p class="planner-note">Enter how many purple books and materials you own. The book count rounds up; Mora includes exact XP, ascensions and planned talent upgrades.</p>
      <ul class="planner-stock">
        ${rows.map(([key, name, required, partial]) => `<li data-stock-row>
          <strong>${e(name)}</strong>
          <span><small>Required</small>${e(amount(required, partial))}</span>
          <label><small>Stock</small><input type="number" min="0" step="1" max="9007199254740991"
            aria-label="${e(name)} stock" data-stock="${e(key)}" data-required="${required ?? ''}" data-partial="${partial}"
            value="${state.stock.get(key) ?? ''}"></label>
          <span><small>Missing</small><output>${e(amount(required === null ? null : remaining(required, state.stock.get(key)), partial))}</output></span>
        </li>`).join('')}
      </ul>
      </details>
      <details class="planner-details planner-steps" ${stepsOpen ? 'open' : ''}><summary>Level and ascension steps</summary>
        <p class="planner-note">${e(amount(result.exp))} total character EXP. The main estimate rounds up to Hero’s Wit (20,000 XP per book). Using only purple books at each ascension cap may take a few more. Excess XP from books is not included in the Mora total.</p>
        ${books && estimatedBooks > 0 ? `<p><strong>Lower-waste mix:</strong> ${bookTags(books)}</p>` : ''}
        ${result.steps.length ? `<ol>${result.steps.map(step => step.type === 'level'
          ? `<li>Level ${step.from} → ${step.to} · ${e(amount(step.exp))} EXP${stepBooks(step)}</li>`
          : `<li>Ascend to stage ${step.stage} at level ${step.level}${step.complete ? '' : ' · Materials unknown'}</li>`).join('')}</ol>`
          : '<p>You have already reached this target.</p>'}
      </details>`;
  }

  function loadCharacter() {
    const selected = state.selected;
    const base = plannerCharacterBase(selected);
    let plan = state.plans.get(selected);
    const character = characters.get(selected);
    const isTraveler = travelerIdentity(selected) === travelerId;
    if (isTraveler) {
      state.travelerBase = base;
      const other = travelerBases.find(id => id !== base);
      const comparableId = elementOf(selected) ? travelerForm(other, elementOf(selected)) : other;
      const legacy = state.plans.get(comparableId);
      if (legacy && !plan) { plan = { ...legacy }; state.plans.set(selected, plan); }
    }
    setTravelerElement();
    if (base !== selected) {
      state.travelerForms[base] = selected;
      const shared = state.plans.get(base);
      if (shared) {
        const { from, fromStage, to, toStage } = shared;
        plan = { ...plan, from, fromStage, to, toStage };
        state.plans.set(selected, plan);
      }
    }
    root.querySelector('[data-portrait]').innerHTML = isTraveler ? travelerArt(false) : portraitArt(plannerPortraitName(character));
    const name = isTraveler ? 'Traveler' : character?.name;
    root.querySelector('[data-current-character]').textContent = name ?? 'Choose a character';
    pickerButton.setAttribute('aria-label', name ? 'Change character: ' + name : 'Choose a character');
    favoriteNotice.hidden = true;
    updateFavoriteButton();
    suggestion.textContent = '';
    if (selected && !plan) {
      const { level, talents } = collectionPlannerProgression(ownedRows, selected);
      if (availableStages(level).length) suggestion.textContent = 'Level suggested from My Collection.';
      else if (level > 90) suggestion.textContent = 'The level in My Collection is outside this planner’s range.';
      plan = { from: availableStages(level).length ? level : level > 90 ? null : 1, to: 90 };
      if (talents.some(rank => rank !== undefined)) {
        plan.talents = talents.map(rank => ({ from: rank ?? 1, to: Math.max(6, rank ?? 1) }));
      }
      state.plans.set(selected, plan);
    }
    fields.from.value = plan?.from ?? '';
    fields.to.value = plan?.to ?? '';
    fields.from.disabled = fields.to.disabled = !plan;
    stages(fields.fromStage, plan?.from, plan?.fromStage);
    stages(fields.toStage, plan?.to, plan?.toStage);
    setTalentControls(plan);
    update();
  }

  function update() {
    for (const button of form.querySelectorAll('[data-target]')) {
      button.disabled = !state.selected || Number(button.dataset.target) < Number(fields.from.value);
      button.setAttribute('aria-pressed', String(button.dataset.target === fields.to.value));
    }
    if (state.selected) {
      const fieldValue = field => field.value === '' ? null : Number(field.value);
      const before = state.plans.get(state.selected);
      const levels = Object.fromEntries(['from', 'fromStage', 'to', 'toStage'].map(key => [key, fieldValue(fields[key])]));
      const talents = talentGrid.hidden ? before?.talents : talentSlots.map((_, index) => ({
        from: fieldValue(fields['talentFrom' + index]), to: fieldValue(fields['talentTo' + index]),
      }));
      state.plans.set(state.selected, { ...levels, ...(talents ? { talents } : {}) });
      const base = plannerCharacterBase(state.selected);
      if (base !== state.selected) state.plans.set(base, { ...state.plans.get(base), ...levels });
    }
    requirements();
  }

  form.addEventListener('submit', event => event.preventDefault());
  pickerButton.addEventListener('click', () => {
    if (picker.open) return;
    pickerSearch.value = '';
    renderPicker();
    picker.showModal();
    picker.scrollTop = 0;
    pickerSearch.focus();
  });
  picker.querySelector('[data-close-picker]').addEventListener('click', () => picker.close());
  pickerSearch.addEventListener('input', renderPicker);
  pickerGrid.addEventListener('click', event => {
    const option = event.target.closest('[data-character-id]');
    if (!option) return;
    const id = option.dataset.characterId;
    if (id === travelerId) {
      const ownedForm = Object.keys(ownedRows).filter(form => travelerIdentity(form) === travelerId && characters.has(form))
        .find(form => elementOf(form));
      const preferred = [state.travelerBase, plannerCharacterBase(ownedForm),
        ...travelerBases.filter(base => state.travelerForms[base]), ...travelerBases]
        .find(base => travelerBases.includes(base) && characters.has(base));
      const selection = state.travelerForms[preferred] ??
        (!state.travelerBase && plannerCharacterBase(ownedForm) === preferred ? ownedForm : null) ?? preferred;
      if (!selection || !characters.has(selection)) return;
      state.selected = selection;
    } else {
      if (!characters.has(id)) return;
      state.selected = id;
    }
    loadCharacter();
    save();
    picker.close();
  });
  picker.addEventListener('close', () => { if (active() && pickerButton.isConnected) pickerButton.focus(); });
  travelerElement.addEventListener('change', () => {
    const base = plannerCharacterBase(state.selected);
    const id = travelerElement.value;
    if (id && !plannerTravelerOptions(characters, base).some(option => option.id === id)) return;
    if (!id) delete state.travelerForms[base];
    state.selected = id || base;
    loadCharacter();
    save();
  });
  for (const key of ['from', 'to']) {
    fields[key].addEventListener('input', () => {
      stages(fields[key + 'Stage'], Number(fields[key].value));
      if (key === 'from') suggestion.textContent = '';
      update();
      save();
    });
    fields[key + 'Stage'].addEventListener('change', () => {
      update();
      save();
    });
  }
  form.addEventListener('click', event => {
    const button = event.target.closest('[data-target]');
    if (!button || button.disabled) return;
    fields.to.value = button.dataset.target;
    const choices = availableStages(Number(fields.to.value));
    stages(fields.toStage, Number(fields.to.value), choices[0]);
    update();
    save();
  });
  function keepTalentTargetAtCurrent(index) {
    const current = fields['talentFrom' + index].valueAsNumber;
    const target = fields['talentTo' + index];
    if (Number.isInteger(current) && current >= 1 && current <= 10 &&
        Number.isFinite(target.valueAsNumber) && current > target.valueAsNumber) {
      target.value = current;
    }
  }

  talentGrid.addEventListener('input', event => {
    if (!event.target.matches('[data-talent-field]')) return;
    const changedCurrent = /^talentFrom([0-2])$/.exec(event.target.name);
    if (changedCurrent) keepTalentTargetAtCurrent(changedCurrent[1]);
    update();
    save();
  });
  talentGrid.addEventListener('change', event => {
    const changedTarget = /^talentTo([0-2])$/.exec(event.target.name);
    if (!changedTarget) return;
    keepTalentTargetAtCurrent(changedTarget[1]);
    update();
    save();
  });
  results.addEventListener('click', event => {
    const filter = event.target.closest('[data-material-filter]');
    if (!filter || filter.dataset.materialFilter === materialFilter) return;
    materialFilter = filter.dataset.materialFilter;
    requirements();
    results.querySelector('[data-material-filter="' + materialFilter + '"]')?.focus({ preventScroll:true });
  });
  results.addEventListener('input', event => {
    const input = event.target.closest('[data-stock]');
    if (!input || !input.validity.valid) return;
    const { stock, required, partial } = input.dataset;
    if (input.value === '') state.stock.delete(stock);
    else state.stock.set(stock, Number(input.value));
    input.closest('[data-stock-row]').querySelector('output').value =
      amount(required === '' ? null : remaining(Number(required), state.stock.get(stock)), partial === 'true');
    save();
  });

  loadCharacter();
  void talentRequest.then(data => {
    if (!active()) return;
    talentData = data;
    setTalentControls(state.plans.get(state.selected));
    requirements();
  });
}
