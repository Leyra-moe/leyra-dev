// Console › Leaderboards: create and tune scoring v2 profiles with a live preview.
// Live: api('admin', {section:'rankings', …}) as described in docs/rankings-server.md.
// Dev preview: writes are disabled, so saves become browser drafts and JSON exports.
import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';
import { scoreBuild, rankRows, validateProfile, normalizeProfile, referencePoints, substatNames, mainSlots, mainStatOptions, pieceSlots, defaults } from './scoring-v2.mjs?v=20261206.scoring-v2';
import { publishedCatalogue } from './collection-catalogue.mjs?v=20261215.one-version';
import { defaultRankingProfiles } from './ranking-profiles-v2.mjs?v=20261206.reviewed';
const reviewSlugs = new Set(defaultRankingProfiles.filter(entry => entry.review).map(entry => entry.slug));

const draftKey = 'leyra:ranking-profile-drafts';
const statusLabels = { active: 'Active', draft: 'Draft', hidden: 'Hidden' };
const round = (value, digits = 1) => Number.isFinite(value) ? Number(value.toFixed(digits)) : value;
const time = value => value ? new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const slugify = text => String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const clone = value => JSON.parse(JSON.stringify(value));

// Browser drafts for the Dev preview. Storage may be missing or full; the editor still works in memory.
function readDrafts() {
  try { return JSON.parse(localStorage.getItem(draftKey) ?? '{}') ?? {}; } catch { return {}; }
}
function writeDrafts(drafts) {
  try { localStorage.setItem(draftKey, JSON.stringify(drafts)); return true; } catch { return false; }
}

// Fictional builds for the preview: deterministic per slug, varied enough to show ranking shifts.
const fixedMain = { Flower: ['HP', 4780], Plume: ['ATK', 311] };
const mainValues = { 'ATK%': 46.6, 'HP%': 46.6, 'DEF%': 58.3, 'Elemental Mastery': 186.5, 'Energy Recharge': 51.8, 'CRIT Rate': 31.1, 'CRIT DMG': 62.2, 'Healing Bonus': 35.9 };
const rollRange = { 'CRIT Rate': [2.72, 3.89], 'CRIT DMG': [5.44, 7.77], 'ATK%': [4.08, 5.83], 'HP%': [4.08, 5.83], 'DEF%': [5.1, 7.29], 'Elemental Mastery': [16.32, 23.31], 'Energy Recharge': [4.53, 6.48], ATK: [13.62, 19.45], HP: [209.13, 298.75], DEF: [16.2, 23.15] };
const names = ['Aster', 'Cobalt', 'Eidolon', 'Glass', 'Juniper', 'Lapis', 'Midnight', 'Nacre', 'Pearl', 'Wisteria'];
const places = ['Harbor', 'Reef', 'Tide', 'Moon'];
export function sampleBuilds(entry, count = 30) {
  let seed = [...entry.slug].reduce((sum, ch) => Math.imul(sum ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const pick = list => list[Math.floor(random() * list.length)];
  const profile = normalizeProfile(entry.profile);
  const useful = substatNames.filter(stat => (profile.weights[stat] ?? 0) > 0);
  return Array.from({ length: count }, (_, i) => {
    const skill = 0.35 + random() * 0.6;
    const artifacts = Object.fromEntries(pieceSlots.map(slot => {
      const options = Object.keys(profile.mains[slot] ?? {});
      const main = fixedMain[slot]?.[0] ?? (random() < 0.88 && options.length ? pick(options) : pick(mainStatOptions[slot]));
      const value = fixedMain[slot]?.[1] ?? mainValues[main] ?? 46.6;
      const pool = substatNames.filter(stat => stat !== main);
      const subs = [];
      while (subs.length < 4) {
        const stat = random() < skill && useful.some(s => s !== main && !subs.includes(s)) ? pick(useful.filter(s => s !== main && !subs.includes(s))) : pick(pool.filter(s => !subs.includes(s)));
        subs.push(stat);
      }
      const rolls = subs.map(() => 1);
      for (let n = 0; n < 4 + Math.round(random()); n++) {
        const good = subs.map((s, k) => (profile.weights[s] ?? 0) > 0 ? k : -1).filter(k => k >= 0);
        rolls[random() < skill && good.length ? pick(good) : Math.floor(random() * 4)]++;
      }
      const substats = subs.map((stat, k) => {
        const [low, high] = rollRange[stat];
        let total = 0;
        for (let r = 0; r < rolls[k]; r++) total += low + (high - low) * Math.floor(random() * 4) / 3;
        const flat = ['ATK', 'HP', 'DEF', 'Elemental Mastery'].includes(stat);
        return [stat.replace('%', ''), flat ? String(Math.round(total)) : total.toFixed(1) + '%'];
      });
      return [slot, { mainStat: `${main.replace('%', '')} ${value}${fixedMain[slot] || main === 'Elemental Mastery' ? '' : '%'}`, substats }];
    }));
    return { id: `${entry.slug}-${i + 1}`, playerName: `${pick(names)} ${pick(places)}`, submittedAt: new Date(Date.UTC(2026, 9, 1 + i)).toISOString(), artifacts };
  });
}

function rankBuilds(builds, profile) {
  return rankRows(builds.map(build => {
    const result = scoreBuild(build, profile);
    return { id: build.id, playerName: build.playerName, submittedAt: build.submittedAt, score: result.score, cv: result.cv, result };
  }));
}

// ——— views ———
const listFilters = [
  ['all', 'All', () => true],
  ['review', 'Needs review', entry => entry.review],
  ['draft', 'Drafts', entry => entry.status === 'draft'],
  ['hidden', 'Hidden', entry => entry.status === 'hidden'],
];
function rankingBuildCount(value) {
  const count = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

export function sortRankingEntriesByBuildCount(entries, direction) {
  if (direction !== 'descending' && direction !== 'ascending') return entries;
  const factor = direction === 'descending' ? -1 : 1;
  return [...entries].sort((a,b) => {
    const left = rankingBuildCount(a.builds), right = rankingBuildCount(b.builds);
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    return factor * (left - right);
  });
}

function listView(entries, visible, { preview, notice, filter, buildDirection }) {
  const nextDirection = buildDirection === 'descending' ? 'ascending' : 'descending';
  const arrow = buildDirection === 'descending' ? '↓' : buildDirection === 'ascending' ? '↑' : '↕';
  const rows = visible.map(entry => `<tr>
      <td><strong>${e(entry.character)}</strong><span class="lb-admin-sub">${e(entry.mode)}</span></td>
      <td>${entry.status !== 'active' ? `<span class="lb-admin-status lb-admin-status-${e(entry.status)}">${e(statusLabels[entry.status] ?? entry.status)}</span>` : ''}${entry.review ? '<span class="lb-admin-review" title="Values were not checked by hand yet">Review</span>' : ''}${entry.local ? '<span class="lb-admin-review">Browser draft</span>' : ''}${entry.status === 'active' && !entry.review && !entry.local ? '<span class="lb-admin-sub">Live</span>' : ''}</td>
      <td>v${e(entry.version ?? 1)}</td>
      <td>${rankingBuildCount(entry.builds) ?? '—'}</td>
      <td><button type="button" class="button" data-lb-edit="${e(entry.slug)}">Edit</button></td>
    </tr>`).join('');
  const chips = listFilters.map(([key, label, test]) => `<label><input type="radio" name="lb-filter" value="${key}" data-lb-filter${filter === key ? ' checked' : ''}><span>${label} <b>${entries.filter(test).length}</b></span></label>`).join('');
  return `${notice ? `<p class="feedback lb-admin-notice" role="status">${notice}</p>` : ''}
    <section class="panel details admin-card lb-admin-list">
      <div class="lb-admin-toolbar"><div><h3>Rankings</h3><p>${entries.length} rankings · scoring ${e(defaults.upgradeRolls)} upgrade rolls per reference piece</p></div>
        <label class="lb-admin-search">Search <input type="search" data-lb-search placeholder="Character or mode"></label>
        <button type="button" class="button primary" data-lb-add>Add character</button></div>
      <fieldset class="admin-status-filter lb-admin-filter"><legend>Show</legend><div>${chips}</div></fieldset>
      <div class="lb-admin-table-wrap"><table class="lb-admin-table"><thead><tr><th>Character · mode</th><th>Status</th><th>Version</th><th scope="col" aria-sort="${buildDirection}"><button type="button" class="lb-admin-sort" data-lb-build-sort aria-label="Builds: sort ${nextDirection}" title="Sort builds ${nextDirection}">Builds <span aria-hidden="true">${arrow}</span></button></th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="5">${entries.length ? 'No rankings match.' : 'No rankings yet.'}</td></tr>`}</tbody></table></div>
      ${preview ? '<p class="lb-admin-sub">Dev preview: saving keeps a draft in this browser. Use Export JSON to move a profile to production.</p>' : ''}
    </section>`;
}

export function rankingCharacterNames(entries, catalogue = []) {
  const names = new Map();
  const add = name => {
    const clean = typeof name === 'string' ? name.trim() : '';
    if (clean && !names.has(clean.toLowerCase())) names.set(clean.toLowerCase(), clean);
  };
  for (const row of catalogue) {
    // The rankings identify the Traveler by element, not by twin or the generic name.
    if (row?.name === 'Traveler') {
      if (/^(Anemo|Geo|Electro|Dendro|Hydro|Pyro|Cryo)$/.test(row.element ?? '')) add(row.element + ' Traveler');
    } else add(row?.name);
  }
  for (const entry of entries) add(entry?.character);
  return [...names.values()].sort((a,b) => a.localeCompare(b,'en',{sensitivity:'base'}));
}

function addDialog(entries, catalogue) {
  const characters = rankingCharacterNames(entries, catalogue);
  return `<dialog class="lb-admin-dialog" aria-labelledby="lb-add-title"><form method="dialog" data-lb-add-form>
    <h3 id="lb-add-title">Add character</h3>
    <label>Character <input name="character" required maxlength="60" list="lb-characters" placeholder="Name as in the Database"></label>
    <datalist id="lb-characters">${characters.map(c => `<option value="${e(c)}">`).join('')}</datalist>
    <p class="lb-admin-sub" data-lb-catalogue-status role="status" hidden></p>
    <label>Mode <input name="mode" required maxlength="60" placeholder="e.g. Vaporize, Support"></label>
    <label>Start from <select name="template"><option value="">Empty profile</option>${entries.map(x => `<option value="${e(x.slug)}">${e(x.character)} · ${e(x.mode)}</option>`).join('')}</select></label>
    <p class="lb-admin-error" data-lb-add-error role="alert"></p>
    <div class="actions"><button class="button" value="cancel" formnovalidate>Cancel</button><button class="button primary" value="create">Create draft</button></div>
  </form></dialog>`;
}

function weightRow(stat, value) {
  const id = 'lb-w-' + slugify(stat);
  return `<div class="lb-admin-weight"><label for="${id}">${e(stat)}</label>
    <input id="${id}" type="range" min="0" max="1" step="0.05" value="${value}" data-lb-weight="${e(stat)}">
    <output for="${id}">${Number(value).toFixed(2)}</output></div>`;
}

function mainSlotEditor(slot, chosen) {
  return `<fieldset class="lb-admin-mains"><legend>${slot}</legend>${mainStatOptions[slot].map(stat => {
    const on = chosen[stat] !== undefined;
    return `<label class="lb-admin-main"><input type="checkbox" data-lb-main="${slot}" value="${e(stat)}"${on ? ' checked' : ''}>
      <span>${e(stat)}</span><input type="number" min="0.05" max="1" step="0.05" aria-label="${e(stat)} factor" data-lb-main-factor="${slot}|${e(stat)}" value="${on ? chosen[stat] : 1}"${on ? '' : ' disabled'}></label>`;
  }).join('')}</fieldset>`;
}

function editorView(entry, { preview }) {
  const p = normalizeProfile(entry.profile);
  const number = (key, label, min, max, step, hint) => `<label>${label}<input type="number" data-lb-field="${key}" min="${min}" max="${max}" step="${step}" value="${p[key]}"><small>${hint}</small></label>`;
  return `<div class="lb-admin-editor" data-lb-editor="${e(entry.slug)}">
    <div class="lb-admin-toolbar"><button type="button" class="button" data-lb-back>← All rankings</button>
      <div><h3>${e(entry.character)} · ${e(entry.mode)}</h3><p>${e(entry.role || '')} v${e(entry.version ?? 1)}${entry.updatedAt ? ' · saved ' + e(time(entry.updatedAt)) : ''}</p></div>
      <label>Status <select data-lb-status>${Object.entries(statusLabels).map(([key, label]) => `<option value="${key}"${entry.status === key ? ' selected' : ''}>${label}</option>`).join('')}</select></label></div>
    ${entry.review ? '<p class="feedback lb-admin-notice">These values were converted automatically. Check the ER target and base CRIT Rate before activating.</p>' : ''}
    <div class="lb-admin-grid">
      <form class="lb-admin-form" data-lb-form onsubmit="return false">
        <section class="panel details admin-card"><h4>Substat weights</h4><p class="lb-admin-sub">1 = main scaling stat · 0 = does not count</p>
          ${substatNames.map(stat => weightRow(stat, p.weights[stat] ?? 0)).join('')}</section>
        <section class="panel details admin-card"><h4>Main stats</h4><p class="lb-admin-sub">Ticked stats count with their factor. Anything else uses the off-list factor.</p>
          ${mainSlots.map(slot => mainSlotEditor(slot, p.mains[slot])).join('')}</section>
        <section class="panel details admin-card lb-admin-numbers"><h4>Limits</h4>
          ${number('erTarget', 'ER target %', 100, 400, 5, 'Including the 100 % base')}
          ${number('critBase', 'Base CRIT Rate %', 0, 100, 0.1, '5 % plus ascension or passives')}
          ${number('critCap', 'CRIT Rate cap %', 50, 150, 1, 'Above this, rolls count 20 %')}
          ${number('offMainFactor', 'Off-list main stat factor', 0, 1, 0.05, 'Default 0.6')}</section>
        <section class="panel details admin-card"><h4>Explainer</h4>
          <label>Shown in “How scoring works”<textarea data-lb-field="explainer" rows="3" maxlength="400">${e(p.explainer)}</textarea></label></section>
      </form>
      <aside class="lb-admin-side">
        <section class="panel details admin-card"><h4>Live preview</h4><p class="lb-admin-sub" data-lb-reference></p>
          <ul class="lb-admin-problems" data-lb-problems role="alert"></ul>
          <div class="lb-admin-table-wrap"><table class="lb-admin-table lb-admin-preview"><thead><tr><th>#</th><th>Build</th><th>Score</th><th>Change</th><th>CV</th></tr></thead><tbody data-lb-preview></tbody></table></div>
          <p class="lb-admin-sub">${preview ? 'Fictional example builds.' : 'Latest 20 builds of this ranking.'} Nothing is saved while you adjust values.</p></section>
        <section class="panel details admin-card"><h4>Save</h4>
          <label>Change note<input data-lb-note maxlength="160" placeholder="e.g. Lowered ER target to 160"></label>
          <div class="actions"><button type="button" class="button primary" data-lb-save>Save${preview ? ' draft' : ' and recalculate'}</button>
            <button type="button" class="button" data-lb-reset>Discard changes</button>
            <button type="button" class="button" data-lb-export>Export JSON</button></div>
          <p class="lb-admin-sub" data-lb-save-status role="status"></p></section>
        <section class="panel details admin-card"><h4>Versions</h4><ol class="lb-admin-versions" data-lb-versions></ol></section>
      </aside>
    </div></div>`;
}

// ——— controller ———
export function connectLeaderboardAdmin(root, { api, active = () => true, preview = false,
  loadCharacters = () => publishedCatalogue('characters') } = {}) {
  const request = (operation, data = {}) => api('admin', { section: 'rankings', operation, ...data });
  let entries = [], notice = '', serverReady = !preview, query = '', filter = 'all', buildDirection = 'none';
  let characterCatalogue;
  let catalogueRequest;
  function showAddCharacter() {
    const dialog = root.querySelector('.lb-admin-dialog');
    dialog.showModal();
    const suggestions = dialog.querySelector('#lb-characters');
    const status = dialog.querySelector('[data-lb-catalogue-status]');
    const showSuggestions = rows => {
      if (!active() || !root.contains(dialog)) return;
      suggestions.replaceChildren(...rankingCharacterNames(entries, rows).map(name => {
        const option = document.createElement('option');
        option.value = name;
        return option;
      }));
      status.textContent = '';
      status.hidden = true;
    };
    if (characterCatalogue) {
      showSuggestions(characterCatalogue);
      return;
    }
    status.hidden = false;
    status.textContent = 'Loading characters…';
    catalogueRequest ??= Promise.resolve().then(loadCharacters).then(rows => {
      if (!Array.isArray(rows) || !rows.length) throw new Error('Empty catalogue');
      characterCatalogue = rows;
      return rows;
    }).finally(() => { catalogueRequest = undefined; });
    void catalogueRequest.then(showSuggestions).catch(() => {
      if (active() && root.contains(dialog)) status.textContent = 'Character suggestions could not load. You can still enter the name.';
    });
  }

  async function loadList() {
    root.innerHTML = '<p class="feedback" role="status">Loading rankings…</p>';
    let list = clone(defaultRankingProfiles).map(x => ({ ...x, version: 1 }));
    if (!preview) {
      try {
        const data = await request('list');
        if (!active()) return;
        // Server rows carry no review flag: a built-in profile that was never re-saved still needs its check.
        list = data.rows.map(row => ({ ...row, review: row.review ?? (reviewSlugs.has(row.slug) && Number(row.version ?? 1) <= 1) }));
      } catch (error) {
        if (!active()) return;
        serverReady = false;
        notice = 'The rankings endpoint is not available yet (' + e(error.message) + '). Showing the built-in starting profiles read-only. See docs/rankings-server.md.';
      }
    }
    if (preview || !serverReady) {
      const drafts = readDrafts();
      for (const [slug, draft] of Object.entries(drafts)) {
        const latest = draft.versions.at(-1);
        const base = list.find(x => x.slug === slug);
        const merged = { ...(base ?? { slug, character: draft.character, mode: draft.mode, role: '' }), profile: latest.profile, status: latest.status, version: latest.version, updatedAt: latest.at, local: true, review: false };
        if (base) Object.assign(base, merged); else list.push(merged);
      }
    }
    entries = list.sort((a, b) => a.character.localeCompare(b.character) || a.mode.localeCompare(b.mode));
    renderList();
  }

  function renderList() {
    const test = listFilters.find(([key]) => key === filter)?.[2] ?? (() => true);
    const term = query.trim().toLowerCase();
    const visible = sortRankingEntriesByBuildCount(entries.filter(x => test(x) && (!term || (x.character + ' ' + x.mode).toLowerCase().includes(term))), buildDirection);
    root.innerHTML = listView(entries, visible, { preview: preview || !serverReady, notice, filter, buildDirection }) + addDialog(entries, characterCatalogue);
    root.querySelector('[data-lb-build-sort]').addEventListener('click', () => {
      buildDirection = buildDirection === 'descending' ? 'ascending' : 'descending';
      renderList();
      root.querySelector('[data-lb-build-sort]')?.focus();
    });
    for (const chip of root.querySelectorAll('[data-lb-filter]')) chip.addEventListener('change', () => { filter = chip.value; renderList(); root.querySelector(`[data-lb-filter][value="${filter}"]`)?.focus(); });
    const search = root.querySelector('[data-lb-search]');
    search.value = query;
    search.addEventListener('input', () => {
      query = search.value;
      const pos = search.selectionStart;
      renderList();
      const next = root.querySelector('[data-lb-search]');
      next.focus(); next.setSelectionRange(pos, pos);
    });
    root.querySelector('[data-lb-add]').addEventListener('click', showAddCharacter);
    const form = root.querySelector('[data-lb-add-form]');
    form.addEventListener('submit', event => {
      if (event.submitter?.value !== 'create') return;
      const data = Object.fromEntries(new FormData(form));
      const typedName = data.character.trim();
      const character = rankingCharacterNames(entries, characterCatalogue)
        .find(name => name.toLowerCase() === typedName.toLowerCase()) ?? typedName;
      const mode = data.mode.trim();
      if (!character || !mode) {
        event.preventDefault();
        form.querySelector('[data-lb-add-error]').textContent = 'Enter a character and mode.';
        return;
      }
      const slug = slugify(character + ' ' + mode);
      if (entries.some(x => x.slug === slug)) {
        event.preventDefault();
        form.querySelector('[data-lb-add-error]').textContent = 'This character already has a ranking with that mode.';
        return;
      }
      const template = entries.find(x => x.slug === data.template);
      const entry = { slug, character, mode, role: template?.role ?? '', status: 'draft', version: 0, isNew: true,
        profile: template ? clone(template.profile) : { weights: { 'CRIT Rate': 1, 'CRIT DMG': 1 }, mains: { Sands: { 'ATK%': 1 }, Goblet: { 'ATK%': 1 }, Circlet: { 'CRIT Rate': 1, 'CRIT DMG': 1 } }, erTarget: 130, critBase: 5 } };
      openEditor(entry);
    });
    for (const button of root.querySelectorAll('[data-lb-edit]')) button.addEventListener('click', () => openEditor(entries.find(x => x.slug === button.dataset.lbEdit)));
  }

  async function openEditor(entry) {
    let builds, versions = [];
    if (preview || !serverReady || entry.isNew) {
      builds = sampleBuilds(entry);
      versions = (readDrafts()[entry.slug]?.versions ?? []).slice().reverse();
    } else {
      root.innerHTML = '<p class="feedback" role="status">Loading ranking…</p>';
      try {
        const data = await request('get', { slug: entry.slug });
        if (!active()) return;
        entry = { ...entry, ...data.ranking };
        builds = data.builds;
        versions = (await request('versions', { slug: entry.slug })).rows ?? [];
        if (!active()) return;
      } catch (error) {
        if (!active()) return;
        root.innerHTML = `<p class="feedback" role="status">${e(error.message)} <button type="button" class="button" data-lb-back>Back</button></p>`;
        root.querySelector('[data-lb-back]').onclick = renderList;
        return;
      }
    }
    const saved = clone(entry.profile);
    let profile = clone(entry.profile), status = entry.status;
    const savedRanks = new Map(rankBuilds(builds, saved).map(r => [r.id, r.score]));
    root.innerHTML = editorView(entry, { preview: preview || !serverReady });
    const form = root.querySelector('[data-lb-form]');
    const previewBody = root.querySelector('[data-lb-preview]');

    function readForm() {
      const next = { ...profile, weights: {}, mains: { Sands: {}, Goblet: {}, Circlet: {} } };
      for (const input of form.querySelectorAll('[data-lb-weight]')) {
        const value = Number(input.value);
        input.nextElementSibling.textContent = value.toFixed(2);
        if (value > 0) next.weights[input.dataset.lbWeight] = value;
      }
      for (const box of form.querySelectorAll('[data-lb-main]')) {
        const factor = form.querySelector(`[data-lb-main-factor="${box.dataset.lbMain}|${CSS.escape(box.value)}"]`);
        factor.disabled = !box.checked;
        if (box.checked) next.mains[box.dataset.lbMain][box.value] = Number(factor.value) || 1;
      }
      for (const field of form.querySelectorAll('[data-lb-field]')) next[field.dataset.lbField] = field.type === 'number' ? Number(field.value) : field.value;
      return next;
    }

    function renderPreview() {
      profile = readForm();
      const problems = validateProfile(profile);
      root.querySelector('[data-lb-problems]').innerHTML = problems.map(x => `<li>${e(x)}</li>`).join('');
      root.querySelector('[data-lb-reference]').textContent = `Reference (score 100): ${round(referencePoints(profile), 2)} weighted rolls`;
      const ranked = rankBuilds(builds, profile).slice(0, 20);
      previewBody.innerHTML = ranked.map(row => {
        const before = savedRanks.get(row.id), change = before === undefined ? null : round(row.score - before);
        return `<tr><td>${row.rank}</td><td>${e(row.playerName)}</td><td><strong>${row.score.toFixed(1)}</strong></td>
          <td class="${change > 0 ? 'lb-up' : change < 0 ? 'lb-down' : ''}">${change === null ? 'new' : change === 0 ? '—' : (change > 0 ? '+' : '') + change.toFixed(1)}</td><td>${row.cv}</td></tr>`;
      }).join('');
    }

    function renderVersions() {
      root.querySelector('[data-lb-versions]').innerHTML = versions.length ? versions.map(v => `<li><strong>v${e(v.version)}</strong> · ${e(statusLabels[v.status] ?? v.status)} · ${e(time(v.at ?? v.created_at))}${v.note ? ' — ' + e(v.note) : ''}
        <button type="button" class="button" data-lb-restore="${e(v.version)}">Restore</button></li>`).join('') : '<li>No saved versions yet.</li>';
    }

    form.addEventListener('input', renderPreview);
    form.addEventListener('change', renderPreview);
    root.querySelector('[data-lb-status]').addEventListener('change', event => { status = event.target.value; });
    root.querySelector('[data-lb-back]').addEventListener('click', () => void loadList());
    root.querySelector('[data-lb-reset]').addEventListener('click', () => openEditor({ ...entry, profile: saved }));
    root.querySelector('[data-lb-export]').addEventListener('click', () => {
      const data = { slug: entry.slug, character: entry.character, mode: entry.mode, status, profile: normalizeProfile(profile) };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = Object.assign(document.createElement('a'), { href: url, download: entry.slug + '.json' });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    const saveStatus = root.querySelector('[data-lb-save-status]');
    root.querySelector('[data-lb-save]').addEventListener('click', async event => {
      const problems = validateProfile(profile);
      if (problems.length) { saveStatus.textContent = 'Fix the problems in the preview first.'; return; }
      const note = root.querySelector('[data-lb-note]').value.trim();
      const clean = normalizeProfile(profile);
      if (preview || !serverReady) {
        const drafts = readDrafts();
        const draft = drafts[entry.slug] ?? { character: entry.character, mode: entry.mode, versions: [] };
        const version = Math.max(entry.version ?? 0, draft.versions.at(-1)?.version ?? 0) + 1;
        draft.versions.push({ version, profile: clean, status, note, at: new Date().toISOString() });
        drafts[entry.slug] = draft;
        if (!writeDrafts(drafts)) { saveStatus.textContent = 'This browser does not allow saving drafts. Use Export JSON instead.'; return; }
        saveStatus.textContent = `Saved as browser draft v${version}.`;
        entry = { ...entry, version, profile: clean, status, isNew: false };
        versions = draft.versions.slice().reverse();
        renderVersions();
        return;
      }
      event.target.disabled = true;
      saveStatus.textContent = 'Saving and recalculating…';
      try {
        const result = await request('save', { slug: entry.slug, character: entry.character, mode: entry.mode, status, profile: clean, note, baseVersion: entry.isNew ? 0 : entry.version });
        if (!active()) return;
        saveStatus.textContent = `Saved v${result.version} · ${result.recalculated ?? 0} builds recalculated.`;
        entry = { ...entry, version: result.version, profile: clean, status, isNew: false };
        versions = (await request('versions', { slug: entry.slug })).rows ?? versions;
        if (active()) renderVersions();
      } catch (error) {
        saveStatus.textContent = error.message;
      } finally { event.target.disabled = false; }
    });
    root.querySelector('[data-lb-versions]').addEventListener('click', async event => {
      const button = event.target.closest('[data-lb-restore]');
      if (!button) return;
      const version = versions.find(v => String(v.version) === button.dataset.lbRestore);
      if (!version) return;
      if (preview || !serverReady) { openEditor({ ...entry, profile: version.profile, status: version.status }); return; }
      button.disabled = true;
      try {
        await request('restore', { slug: entry.slug, version: version.version });
        if (active()) openEditor(entry);
      } catch (error) { saveStatus.textContent = error.message; button.disabled = false; }
    });
    renderPreview();
    renderVersions();
  }

  void loadList();
}
