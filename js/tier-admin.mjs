// Leyra Console: edit the Character and Team Tier Lists (Dev preview, saved in this browser).
import { characters, roles, tiers, compareWithinTier } from './tier-data.mjs?v=20261223.home-tier-picks';
import { teamMemberElement, teamMemberNames, teamRanking } from './team-tier-list.mjs?v=20261225.build-comparison';
import { buildTeams, cleanTeam, effectiveBoard, publishedBoard, readTierOverrides, writeTierOverrides } from './tier-overrides.mjs?v=20261225.build-comparison';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { routeHref } from './routes.mjs?v=20261221.moe-texts';

const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shape = { roles, tiers };
const tierClass = tier => tier.replace('+', 'plus').toLowerCase();
const assets = new Map(characters.map(c => [c.name, c]));
const publishedNames = new Set(characters.map(c => c.name));
// Released characters from the local catalogue; Traveler and Miliastra avatars are left out.
async function loadCatalogue() {
  try {
    const data = await (await fetch(new URL('../assets/data/collection-catalogue.json', import.meta.url))).json();
    return (data.characters ?? []).flatMap(c => {
      const asset = /^UI_AvatarIcon_([A-Za-z0-9_]{1,60})$/.exec(c.icon ?? '')?.[1];
      return asset && c.element && !/^(Traveler|Aether|Lumine|Manekina?)$/.test(c.name) ? [{ name: c.name, element: c.element, asset }] : [];
    });
  } catch { return []; }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function connectTierAdmin(root, active = () => true) {
  const published = publishedBoard(characters, shape, compareWithinTier);
  const ranked = teamRanking();
  const saved = readTierOverrides(shape);
  let board = effectiveBoard(characters, shape, compareWithinTier, saved);
  let removed = structuredClone(saved?.removed ?? {});
  let people = { ...(saved?.people ?? {}) };
  let newcomers = [];
  const extraPool = Object.fromEntries(roles.map(r => [r, []]));
  const person = name => assets.get(name) ?? people[name] ?? newcomers.find(c => c.name === name);
  const onBoard = (r, name) => tiers.some(tier => board[r][tier].includes(name));
  const pool = r => [...new Set([...(removed[r] ?? []), ...extraPool[r], ...newcomers.map(c => c.name)])].filter(name => !onBoard(r, name));
  const publishedKeys = ranked.map(t => t.title);
  const blankTeams = () => ({ order: [...publishedKeys], hidden: [], edits: {}, added: [] });
  let teams = saved?.teams ? { ...blankTeams(), ...saved.teams } : blankTeams();
  teams.order = buildTeams(ranked, teams, teamMemberElement, { includeHidden: true }).map(team => team.key);
  const memberNames = teamMemberNames();
  const knownMember = new Set(memberNames);
  let editing = null;
  let view = 'characters', role = roles[0], selected = '', status = '';

  const teamsChanged = () => !same(teams.order, publishedKeys) || teams.hidden.length > 0 || Object.keys(teams.edits).length > 0 || teams.added.length > 0;
  const hasRemoved = () => Object.values(removed).some(list => list.length);
  const edited = () => !same(board, published) || hasRemoved() || teamsChanged();
  function save(message) {
    const characterEdit = same(board, published) ? undefined : board;
    const teamEdit = teamsChanged() ? teams : undefined;
    // Keep element and icon for every character that is not in the published data yet.
    const used = new Set([...roles.flatMap(r => tiers.flatMap(tier => board[r][tier])), ...teams.added.flatMap(t => t.members), ...Object.values(teams.edits).flatMap(t => t.members)]);
    const keep = Object.fromEntries([...used].filter(name => !publishedNames.has(name)).flatMap(name => { const p = person(name); return p ? [[name, { element: p.element, asset: p.asset }]] : []; }));
    const removedEdit = hasRemoved() ? removed : undefined;
    const peopleEdit = Object.keys(keep).length ? keep : undefined;
    writeTierOverrides(characterEdit || teamEdit || removedEdit ? { characters: characterEdit, teams: teamEdit, removed: removedEdit, people: peopleEdit } : null);
    status = message;
    paint();
  }

  const chip = name => {
    const c = person(name);
    const art = gameImage(gameAsset('UI_AvatarIcon_' + (c?.asset ?? name)));
    return `<li class="tier-edit-chip ranking-element--${e((c?.element ?? '').toLowerCase())}" draggable="true" data-name="${e(name)}">
      <button type="button" data-select="${e(name)}" aria-pressed="${selected === name}"><img src="${e(art)}" alt="" width="44" height="44" loading="lazy" referrerpolicy="no-referrer" data-fallback><span>${e(name)}</span></button></li>`;
  };

  function characterView() {
    const where = selected ? tiers.find(tier => board[role][tier].includes(selected)) : '';
    const spot = where ? board[role][where].indexOf(selected) : -1;
    const waiting = pool(role);
    const inPool = Boolean(selected) && !where;
    const fresh = name => newcomers.some(c => c.name === name) && !publishedNames.has(name);
    return `<div class="tier-edit-roles" role="group" aria-label="Role">${roles.map(r => `<button type="button" class="team-element-option" data-role="${e(r)}" aria-pressed="${r === role}">${e(r)}</button>`).join('')}</div>
      <p class="tier-edit-hint">Drag characters between tiers, or select one and use the buttons. Order inside a tier runs left to right. Drag a character to Not ranked to hide it from this role.</p>
      <div class="tier-edit-board">${tiers.map(tier => `<section class="tier-edit-row tier-band-${tierClass(tier)}" data-tier="${tier}" aria-label="${tier} tier">
        <div class="tier-edit-label"><strong>${tier}</strong><small>${board[role][tier].length}</small></div>
        <ol class="tier-edit-items" data-drop="${tier}">${board[role][tier].map(chip).join('') || '<li class="tier-edit-empty">Drop here</li>'}</ol></section>`).join('')}</div>
      <section class="tier-edit-pool" aria-labelledby="tier-pool-title">
        <div class="tier-edit-pool-head"><div><h3 id="tier-pool-title">Not ranked <small>${waiting.length}</small></h3>
          <p>New characters land here. Characters you hide from ${e(role)} wait here too and are not shown on the Tier List.</p></div>
          <form class="tier-edit-pool-add" data-pool-add><label class="sr-only" for="tier-pool-name">Add a character to Not ranked</label>
            <input id="tier-pool-name" name="name" list="tier-character-names" placeholder="Add any character…" autocomplete="off"><button type="submit" class="button">Add</button></form></div>
        <ol class="tier-edit-items tier-edit-pool-items" data-drop="pool">${waiting.map(name => chip(name).replace('</span></button>', fresh(name) ? '</span><em>New</em></button>' : '</span></button>')).join('') || '<li class="tier-edit-empty">Nothing waiting. Drop a character here to hide it from this role.</li>'}</ol>
      </section>
      <div class="tier-edit-tools" ${selected ? '' : 'hidden'}>
        <strong>${e(selected)}</strong><span>${inPool ? 'Not ranked' : e(where) + ' · #' + (spot + 1)}</span>
        ${inPool ? `<span class="tier-edit-place">Add to ${tiers.map(tier => `<button type="button" class="button" data-place="${tier}">${tier}</button>`).join('')}</span>` : `
        <button type="button" class="button" data-move="up" ${where === tiers[0] ? 'disabled' : ''}>▲ Higher tier</button>
        <button type="button" class="button" data-move="down" ${where === tiers.at(-1) ? 'disabled' : ''}>▼ Lower tier</button>
        <button type="button" class="button" data-move="left" ${spot <= 0 ? 'disabled' : ''}>◀ Earlier</button>
        <button type="button" class="button" data-move="right" ${!where || spot >= board[role][where].length - 1 ? 'disabled' : ''}>Later ▶</button>
        <button type="button" class="button" data-move="pool">Not ranked</button>`}
        <button type="button" class="button" data-select="">Done</button>
      </div>`;
  }

  function teamView() {
    const rows = buildTeams(ranked, teams, teamMemberElement, { includeHidden: true });
    let rank = 0;
    return `<div class="tier-edit-team-head"><p class="tier-edit-hint">Published teams follow measured DPS. You can add teams, edit any team, change the rank or hide a team. New and edited teams are marked on the Tier List.</p>
      <button type="button" class="button primary" data-team-new>New team</button></div>
      <ol class="tier-edit-teams">${rows.map((team, index) => {
        if (!team.hidden) rank += 1;
        const tag = team.custom ? '<em class="tier-edit-tag">New</em>' : team.edited ? '<em class="tier-edit-tag">Edited</em>' : '';
        return `<li class="tier-edit-team${team.hidden ? ' is-hidden' : ''}" draggable="true" data-team="${e(team.key)}">
          <span class="tier-edit-rank">${team.hidden ? '–' : '#' + rank}</span>
          <span class="tier-edit-team-name"><strong>${e(team.title)} ${tag}</strong><small>${e(team.members.join(' · '))}</small></span>
          <span class="tier-edit-dps">${Number.isFinite(team.dps) ? e(team.dps + 'k DPS') : 'No DPS'}</span>
          <span class="tier-edit-team-actions">
            <button type="button" class="button" data-team-move="-1" data-index="${index}" aria-label="Move ${e(team.title)} up" ${index === 0 ? 'disabled' : ''}>▲</button>
            <button type="button" class="button" data-team-move="1" data-index="${index}" aria-label="Move ${e(team.title)} down" ${index === rows.length - 1 ? 'disabled' : ''}>▼</button>
            <button type="button" class="button" data-team-edit="${e(team.key)}">Edit</button>
            <button type="button" class="button" data-team-hide="${e(team.key)}">${team.hidden ? 'Show' : 'Hide'}</button>
          </span></li>`;
      }).join('')}</ol>`;
  }

  // New or edited team in a dialog that stays outside the repainted board.
  function openTeamForm(key) {
    const team = key ? buildTeams(ranked, teams, teamMemberElement, { includeHidden: true }).find(item => item.key === key) : null;
    editing = key ?? '';
    const form = dialog.querySelector('form');
    form.reset();
    dialog.querySelector('h2').textContent = team ? 'Edit team' : 'New team';
    form.elements.title.value = team?.title ?? '';
    form.elements.reaction.value = team?.reaction ?? '';
    for (let slot = 0; slot < 4; slot += 1) form.elements['m' + slot].value = team?.members?.[slot] ?? '';
    form.elements.dps.value = Number.isFinite(team?.dps) ? team.dps : '';
    form.elements.note.value = team?.note ?? '';
    form.querySelector('[data-team-delete]').hidden = !team?.custom;
    form.querySelector('[data-team-restore]').hidden = !team?.edited;
    form.querySelector('[data-form-error]').textContent = '';
    dialog.showModal();
  }
  function submitTeamForm() {
    const form = dialog.querySelector('form');
    const error = form.querySelector('[data-form-error]');
    const draft = cleanTeam({ title: form.elements.title.value, reaction: form.elements.reaction.value,
      members: [0, 1, 2, 3].map(slot => form.elements['m' + slot].value), dps: form.elements.dps.value, note: form.elements.note.value });
    const members = [0, 1, 2, 3].map(slot => form.elements['m' + slot].value.trim());
    const unknown = members.find(member => member && !knownMember.has(member));
    if (unknown) { error.textContent = `${unknown} is not a known character. Pick a name from the list.`; return; }
    if (!draft) { error.textContent = 'Enter a team name and four different characters.'; return; }
    const clash = buildTeams(ranked, teams, teamMemberElement, { includeHidden: true }).find(team => team.key !== editing && team.title.toLowerCase() === draft.title.toLowerCase());
    if (clash) { error.textContent = 'Another team already uses this name.'; return; }
    if (editing) {
      const original = ranked.find(team => team.title === editing);
      if (original) teams = { ...teams, edits: { ...teams.edits, [editing]: draft } };
      else teams = { ...teams, added: teams.added.map(team => 'custom:' + team.id === editing ? { id: team.id, ...draft } : team) };
    } else {
      const id = Math.random().toString(36).slice(2, 10).padEnd(6, '0');
      teams = { ...teams, added: [...teams.added, { id, ...draft }], order: [...teams.order, 'custom:' + id] };
    }
    dialog.close();
    save(`${draft.title} saved.`);
  }

  root.innerHTML = `<div data-tier-editor-body></div>
    <dialog class="tier-team-dialog" aria-labelledby="tier-team-title"><form method="dialog" novalidate>
      <h2 id="tier-team-title">New team</h2>
      <label>Team name<input name="title" maxlength="60" required autocomplete="off"></label>
      <label>Reaction or archetype <small>optional</small><input name="reaction" maxlength="40" autocomplete="off"></label>
      <fieldset><legend>Members, in order</legend>${[0, 1, 2, 3].map(slot => `<label>Slot ${slot + 1}<input name="m${slot}" list="tier-team-names" required autocomplete="off"></label>`).join('')}</fieldset>
      <label>Measured DPS in thousands <small>optional, only if you measured it</small><input name="dps" type="number" min="0" max="9999" step="0.1" inputmode="decimal"></label>
      <label>Note <small>optional</small><textarea name="note" rows="3" maxlength="240"></textarea></label>
      <p class="tier-team-error" data-form-error role="alert"></p>
      <div class="tier-team-actions">
        <button type="button" class="button" data-team-delete hidden>Delete team</button>
        <button type="button" class="button" data-team-restore hidden>Restore published</button>
        <span></span>
        <button type="button" class="button" data-team-cancel>Cancel</button>
        <button type="button" class="button primary" data-team-save>Save team</button>
      </div>
    </form><datalist id="tier-team-names"></datalist></dialog><datalist id="tier-character-names"></datalist>`;
  const body = root.querySelector('[data-tier-editor-body]');
  const fillNames = () => {
    const all = [...new Set([...memberNames, ...newcomers.map(c => c.name), ...Object.keys(people)])].sort((a, b) => a.localeCompare(b));
    for (const name of all) knownMember.add(name);
    const options = all.map(name => `<option value="${e(name)}"></option>`).join('');
    root.querySelector('#tier-team-names').innerHTML = options;
    root.querySelector('#tier-character-names').innerHTML = options;
  };
  fillNames();
  const dialog = root.querySelector('.tier-team-dialog');

  function paint() {
    if (!active()) return;
    body.innerHTML = `<div class="tier-editor">
      <div class="tier-edit-head">
        <div class="tier-edit-views" role="group" aria-label="Tier List">
          <button type="button" class="team-element-option" data-view="characters" aria-pressed="${view === 'characters'}">Character Tier List</button>
          <button type="button" class="team-element-option" data-view="teams" aria-pressed="${view === 'teams'}">Team Tier List</button>
        </div>
        <div class="tier-edit-actions">
          <a class="button" href="${e(routeHref(view === 'teams' ? 'tier-list?view=teams' : 'tier-list'))}">Open Tier List</a>
          <button type="button" class="button" data-reset ${edited() ? '' : 'disabled'}>Reset to published</button>
        </div>
      </div>
      <p class="tier-edit-status" role="status">${e(status || (edited() ? 'Edited. The Tier List shows these changes right away.' : 'Showing the published Tier List.'))} <span>Dev preview · saved in this browser only</span></p>
      ${view === 'characters' ? characterView() : teamView()}
    </div>`;
  }

  function moveCharacter(name, tier, index) {
    const list = board[role];
    for (const t of tiers) list[t] = list[t].filter(entry => entry !== name);
    if (tier === 'pool') {
      if (tiers.some(t => published[role][t].includes(name))) removed = { ...removed, [role]: [...new Set([...(removed[role] ?? []), name])] };
      else if (!newcomers.some(c => c.name === name)) extraPool[role] = [...new Set([...extraPool[role], name])];
      save(`${name} is now not ranked as ${role}.`);
      return;
    }
    removed = { ...removed, [role]: (removed[role] ?? []).filter(entry => entry !== name) };
    extraPool[role] = extraPool[role].filter(entry => entry !== name);
    const target = list[tier];
    target.splice(Math.max(0, Math.min(index ?? target.length, target.length)), 0, name);
    save(`${name} moved to ${tier}.`);
  }

  root.addEventListener('click', event => {
    const target = event.target.closest('button,[data-select]');
    if (!target || target.disabled) return;
    if (target.dataset.view) { view = target.dataset.view; selected = ''; status = ''; paint(); return; }
    if (target.dataset.role) { role = target.dataset.role; selected = ''; status = ''; paint(); return; }
    if (target.hasAttribute('data-select')) { selected = selected === target.dataset.select ? '' : target.dataset.select; paint(); return; }
    if (target.hasAttribute('data-reset')) {
      board = structuredClone(published);
      removed = {};
      for (const r of roles) extraPool[r] = [];
      teams = blankTeams();
      selected = '';
      save('Reset to the published Tier List.');
      return;
    }
    if (target.dataset.place && selected) { moveCharacter(selected, target.dataset.place); return; }
    if (target.dataset.move === 'pool' && selected) { moveCharacter(selected, 'pool'); return; }
    if (target.dataset.move && selected) {
      const where = tiers.find(tier => board[role][tier].includes(selected));
      const spot = board[role][where].indexOf(selected);
      const step = { up: -1, down: 1 }[target.dataset.move];
      if (step) moveCharacter(selected, tiers[tiers.indexOf(where) + step], undefined);
      else moveCharacter(selected, where, spot + (target.dataset.move === 'left' ? -1 : 1));
      return;
    }
    if (target.dataset.teamMove) {
      const order = buildTeams(ranked, teams, teamMemberElement, { includeHidden: true }).map(team => team.key);
      const index = Number(target.dataset.index), next = index + Number(target.dataset.teamMove);
      [order[index], order[next]] = [order[next], order[index]];
      teams = { ...teams, order };
      save('Team order changed.');
      return;
    }
    if (target.dataset.teamHide) {
      const key = target.dataset.teamHide;
      const hidden = teams.hidden.includes(key) ? teams.hidden.filter(t => t !== key) : [...teams.hidden, key];
      teams = { ...teams, hidden };
      save(hidden.includes(key) ? 'Team hidden.' : 'Team shown again.');
      return;
    }
    if (target.hasAttribute('data-team-new')) { openTeamForm(null); return; }
    if (target.dataset.teamEdit) { openTeamForm(target.dataset.teamEdit); return; }
    if (target.hasAttribute('data-team-cancel')) { dialog.close(); return; }
    if (target.hasAttribute('data-team-save')) { submitTeamForm(); return; }
    if (target.hasAttribute('data-team-delete')) {
      const key = editing;
      teams = { ...teams, added: teams.added.filter(team => 'custom:' + team.id !== key), order: teams.order.filter(k => k !== key), hidden: teams.hidden.filter(k => k !== key) };
      dialog.close();
      save('Team deleted.');
      return;
    }
    if (target.hasAttribute('data-team-restore')) {
      const { [editing]: _, ...edits } = teams.edits;
      teams = { ...teams, edits };
      dialog.close();
      save('Published team restored.');
    }
  });

  dialog.querySelector('form').addEventListener('submit', event => { event.preventDefault(); submitTeamForm(); });
  root.addEventListener('submit', event => {
    const form = event.target.closest('[data-pool-add]');
    if (!form) return;
    event.preventDefault();
    const name = form.elements.name.value.trim();
    if (!knownMember.has(name) || !person(name)) { status = `${name || 'That name'} is not a known character.`; paint(); return; }
    if (onBoard(role, name)) { status = `${name} is already ranked as ${role}.`; paint(); return; }
    extraPool[role] = [...new Set([...extraPool[role], name])];
    selected = name;
    status = `${name} added to Not ranked. Pick a tier to place them.`;
    paint();
  });
  // Drag and drop on desktop; the buttons cover touch and keyboard.
  let dragged = null;
  root.addEventListener('dragstart', event => {
    const item = event.target.closest('[data-name],[data-team]');
    if (!item) return;
    dragged = item.dataset.name ? { name: item.dataset.name } : { team: item.dataset.team };
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', item.dataset.name ?? item.dataset.team);
    item.classList.add('is-dragging');
  });
  root.addEventListener('dragend', () => { dragged = null; root.querySelector('.is-dragging')?.classList.remove('is-dragging'); });
  root.addEventListener('dragover', event => {
    if (!dragged) return;
    if ((dragged.name && event.target.closest('[data-drop]')) || (dragged.team && event.target.closest('[data-team]'))) event.preventDefault();
  });
  root.addEventListener('drop', event => {
    if (!dragged) return;
    event.preventDefault();
    if (dragged.name) {
      const zone = event.target.closest('[data-drop]');
      if (!zone) return;
      if (zone.dataset.drop === 'pool') { if (onBoard(role, dragged.name)) moveCharacter(dragged.name, 'pool'); return; }
      const before = event.target.closest('[data-name]');
      let index = before ? board[role][zone.dataset.drop].indexOf(before.dataset.name) : undefined;
      const from = board[role][zone.dataset.drop].indexOf(dragged.name);
      if (before && from >= 0 && from < index) index -= 1;
      if (before?.dataset.name !== dragged.name) moveCharacter(dragged.name, zone.dataset.drop, index);
    } else {
      const over = event.target.closest('[data-team]');
      if (!over || over.dataset.team === dragged.team) return;
      const order = buildTeams(ranked, teams, teamMemberElement, { includeHidden: true }).map(team => team.key).filter(key => key !== dragged.team);
      order.splice(order.indexOf(over.dataset.team), 0, dragged.team);
      teams = { ...teams, order };
      save('Team order changed.');
    }
  });

  paint();
  loadCatalogue().then(list => {
    if (!active()) return;
    newcomers = list.filter(c => !publishedNames.has(c.name));
    for (const c of list) if (!assets.has(c.name) && !people[c.name]) people[c.name] = { element: c.element, asset: c.asset };
    fillNames();
    paint();
  });
}
