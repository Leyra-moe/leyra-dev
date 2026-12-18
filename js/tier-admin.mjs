// Leyra Console: edit the Character and Team Tier Lists (Dev preview, saved in this browser).
import { characters, roles, tiers, compareWithinTier } from './tier-data.mjs?v=20261205.mavuika-after-vesna';
import { teamRanking } from './team-tier-list.mjs?v=20261218.tier-editor';
import { effectiveBoard, publishedBoard, readTierOverrides, writeTierOverrides } from './tier-overrides.mjs?v=20261218.tier-editor';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { routeHref } from './routes.mjs?v=20261218.guide-hub';

const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shape = { roles, tiers };
const tierClass = tier => tier.replace('+', 'plus').toLowerCase();
const assets = new Map(characters.map(c => [c.name, c]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function connectTierAdmin(root, active = () => true) {
  const published = publishedBoard(characters, shape, compareWithinTier);
  const ranked = teamRanking();
  const saved = readTierOverrides(shape);
  let board = effectiveBoard(characters, shape, compareWithinTier, saved);
  let teams = { order: (saved?.teams ? [...saved.teams.order, ...ranked.map(t => t.title).filter(t => !saved.teams.order.includes(t))] : ranked.map(t => t.title)), hidden: saved?.teams?.hidden ?? [] };
  let view = 'characters', role = roles[0], selected = '', status = '';

  const edited = () => !same(board, published) || !same(teams.order, ranked.map(t => t.title)) || teams.hidden.length > 0;
  function save(message) {
    const characterEdit = same(board, published) ? undefined : board;
    const teamEdit = same(teams.order, ranked.map(t => t.title)) && !teams.hidden.length ? undefined : teams;
    writeTierOverrides(characterEdit || teamEdit ? { characters: characterEdit, teams: teamEdit } : null);
    status = message;
    paint();
  }

  const chip = name => {
    const c = assets.get(name);
    const art = gameImage(gameAsset('UI_AvatarIcon_' + (c?.asset ?? name)));
    return `<li class="tier-edit-chip ranking-element--${e((c?.element ?? '').toLowerCase())}" draggable="true" data-name="${e(name)}">
      <button type="button" data-select="${e(name)}" aria-pressed="${selected === name}"><img src="${e(art)}" alt="" width="44" height="44" loading="lazy" referrerpolicy="no-referrer" data-fallback><span>${e(name)}</span></button></li>`;
  };

  function characterView() {
    const where = selected ? tiers.find(tier => board[role][tier].includes(selected)) : '';
    const spot = where ? board[role][where].indexOf(selected) : -1;
    return `<div class="tier-edit-roles" role="group" aria-label="Role">${roles.map(r => `<button type="button" class="team-element-option" data-role="${e(r)}" aria-pressed="${r === role}">${e(r)}</button>`).join('')}</div>
      <p class="tier-edit-hint">Drag characters between tiers, or select one and use the buttons. Order inside a tier runs left to right.</p>
      <div class="tier-edit-board">${tiers.map(tier => `<section class="tier-edit-row tier-band-${tierClass(tier)}" data-tier="${tier}" aria-label="${tier} tier">
        <div class="tier-edit-label"><strong>${tier}</strong><small>${board[role][tier].length}</small></div>
        <ol class="tier-edit-items" data-drop="${tier}">${board[role][tier].map(chip).join('') || '<li class="tier-edit-empty">Drop here</li>'}</ol></section>`).join('')}</div>
      <div class="tier-edit-tools" ${selected ? '' : 'hidden'}>
        <strong>${e(selected)}</strong><span>${e(where)} · #${spot + 1}</span>
        <button type="button" class="button" data-move="up" ${where === tiers[0] ? 'disabled' : ''}>▲ Higher tier</button>
        <button type="button" class="button" data-move="down" ${where === tiers.at(-1) ? 'disabled' : ''}>▼ Lower tier</button>
        <button type="button" class="button" data-move="left" ${spot <= 0 ? 'disabled' : ''}>◀ Earlier</button>
        <button type="button" class="button" data-move="right" ${!where || spot >= board[role][where].length - 1 ? 'disabled' : ''}>Later ▶</button>
        <button type="button" class="button" data-select="">Done</button>
      </div>`;
  }

  function teamView() {
    const byTitle = new Map(ranked.map(team => [team.title, team]));
    const hidden = new Set(teams.hidden);
    let rank = 0;
    return `<p class="tier-edit-hint">The published order follows measured DPS. Move a team to change its rank, or hide it from the list. The DPS values stay as measured.</p>
      <ol class="tier-edit-teams">${teams.order.map((title, index) => {
        const team = byTitle.get(title), off = hidden.has(title);
        if (!off) rank += 1;
        return `<li class="tier-edit-team${off ? ' is-hidden' : ''}" draggable="true" data-team="${e(title)}">
          <span class="tier-edit-rank">${off ? '–' : '#' + rank}</span>
          <span class="tier-edit-team-name"><strong>${e(title)}</strong><small>${e(team?.members?.join(' · ') ?? '')}</small></span>
          <span class="tier-edit-dps">${e(team ? team.dps + 'k DPS' : '')}</span>
          <span class="tier-edit-team-actions">
            <button type="button" class="button" data-team-move="-1" data-index="${index}" aria-label="Move ${e(title)} up" ${index === 0 ? 'disabled' : ''}>▲</button>
            <button type="button" class="button" data-team-move="1" data-index="${index}" aria-label="Move ${e(title)} down" ${index === teams.order.length - 1 ? 'disabled' : ''}>▼</button>
            <button type="button" class="button" data-team-hide="${e(title)}">${off ? 'Show' : 'Hide'}</button>
          </span></li>`;
      }).join('')}</ol>`;
  }

  function paint() {
    if (!active()) return;
    root.innerHTML = `<div class="tier-editor">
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
      teams = { order: ranked.map(t => t.title), hidden: [] };
      selected = '';
      save('Reset to the published Tier List.');
      return;
    }
    if (target.dataset.move && selected) {
      const where = tiers.find(tier => board[role][tier].includes(selected));
      const spot = board[role][where].indexOf(selected);
      const step = { up: -1, down: 1 }[target.dataset.move];
      if (step) moveCharacter(selected, tiers[tiers.indexOf(where) + step], undefined);
      else moveCharacter(selected, where, spot + (target.dataset.move === 'left' ? -1 : 1));
      return;
    }
    if (target.dataset.teamMove) {
      const index = Number(target.dataset.index), next = index + Number(target.dataset.teamMove);
      const order = [...teams.order];
      [order[index], order[next]] = [order[next], order[index]];
      teams = { ...teams, order };
      save(`${order[next]} moved.`);
      return;
    }
    if (target.dataset.teamHide) {
      const title = target.dataset.teamHide;
      const hidden = teams.hidden.includes(title) ? teams.hidden.filter(t => t !== title) : [...teams.hidden, title];
      teams = { ...teams, hidden };
      save(`${title} ${hidden.includes(title) ? 'hidden' : 'shown again'}.`);
    }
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
      const before = event.target.closest('[data-name]');
      let index = before ? board[role][zone.dataset.drop].indexOf(before.dataset.name) : undefined;
      const from = board[role][zone.dataset.drop].indexOf(dragged.name);
      if (before && from >= 0 && from < index) index -= 1;
      if (before?.dataset.name !== dragged.name) moveCharacter(dragged.name, zone.dataset.drop, index);
    } else {
      const over = event.target.closest('[data-team]');
      if (!over || over.dataset.team === dragged.team) return;
      const order = teams.order.filter(title => title !== dragged.team);
      order.splice(order.indexOf(over.dataset.team), 0, dragged.team);
      teams = { ...teams, order };
      save(`${dragged.team} moved.`);
    }
  });

  paint();
}
