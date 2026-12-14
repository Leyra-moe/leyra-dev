import { leaderboardFavoriteOptions as boards } from './build-score.mjs?v=20261208.leaderboard-square-portraits';

const key = 'leyra-board-favorites-v1';
const boardKey = id => 'leyra_board_' + id.toLowerCase().replace(/[^a-z0-9]+/g, '_');
const target = id => '#build-score?character=' + encodeURIComponent(id) + (id === 'Cryo Traveler' ? '&mode=dps' : '');
const valid = id => Object.hasOwn(boards, id);
const memory = new Map();
const queues = new Map();
const star = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.85 6.46.9-4.7 4.56 1.16 6.44L12 17.68l-5.72 3.07 1.16-6.44-4.7-4.56 6.46-.9L12 3z"/></svg>';

function read(scope) {
  try {
    const raw = JSON.parse(localStorage.getItem(scope) ?? 'null');
    if (Array.isArray(raw)) return new Set(raw.filter(valid));
  } catch {}
  return new Set(memory.get(scope));
}
function save(scope, ids) {
  memory.set(scope, new Set(ids));
  try { localStorage.setItem(scope, JSON.stringify([...ids])); return true; }
  catch { return false; }
}
function node(tag, className, label) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (label) el.textContent = label;
  return el;
}
function toggle(id, liked, pending) {
  const button = node('button', 'leaderboard-like');
  button.type = 'button';
  button.dataset.boardLike = id;
  updateToggle(button, liked, pending);
  button.innerHTML = star;
  return button;
}
function updateToggle(button, liked, pending) {
  const id = button.dataset.boardLike;
  button.setAttribute('aria-pressed', String(liked));
  button.setAttribute('aria-label', 'Favorite ' + boards[id].label);
  button.title = liked ? 'Remove from favorites' : 'Add to favorites';
  button.setAttribute('aria-disabled', String(pending));
}
function card(id, selected, links) {
  const board = boards[id];
  const original = links.get(board.character);
  if (!original) return null;
  const item = node('div', 'build-ranking-filter-group');
  const a = original.cloneNode(true);
  a.classList.add('leaderboard-favorite-link');
  a.href = target(id);
  a.removeAttribute('aria-current');
  if (selected === id) a.setAttribute('aria-current', 'true');
  if (id !== board.character && board.mode) {
    a.setAttribute('aria-label', board.label);
    a.title = board.label;
    a.querySelector('.build-ranking-name')?.append(node('small', 'ranking-element-label', board.mode));
  }
  item.append(a);
  return item;
}

export function connectLeaderboardFavorites(root, getAccount, selected = '') {
  const abort = new AbortController();
  const { signal } = abort;
  const pickers = [...root.querySelectorAll('[data-leaderboard-picker]')];
  const slot = root.querySelector('[data-board-like-slot]');
  const trayByPicker = pickers.map(picker => picker.querySelector('[data-leaderboard-favorites]'));
  const options = pickers.flatMap(picker => [...picker.querySelectorAll('[data-board-option]')]);
  const statuses = [...pickers, slot?.parentElement].filter(Boolean).map(container => {
    const status = node('span', 'leaderboard-favorite-status');
    status.setAttribute('role','status');
    container.append(status);
    return status;
  });
  const panels = trayByPicker.flatMap((container, index) => {
    if (!container) return [];
    const heading = node('h3', '', 'Favorites');
    const strip = node('nav', 'build-ranking-filters character-filter-grid');
    strip.setAttribute('aria-label', 'Favorite leaderboards');
    container.append(heading, strip);
    const links = new Map([...pickers[index].querySelectorAll('[data-board-option]')].map(option =>
      [option.dataset.boardOption, option.querySelector('a.build-ranking-filter')]));
    return [{container, strip, links}];
  });
  let owner, scope, sync, ids = new Set(), pending = false, revision = 0;
  const announce = message => {
    for (const status of statuses) {
      status.textContent = message;
      status.classList.toggle('has-message', message.startsWith('Could not'));
    }
  };
  function render() {
    if (signal.aborted) return;
    for (const {container, strip, links} of panels) {
      container.hidden = !ids.size;
      const order = JSON.stringify([...ids]);
      if (strip.dataset.order !== order) {
        const focusedLink = document.activeElement?.closest('.leaderboard-favorite-link');
        const restore = strip.contains(focusedLink) ? focusedLink.hash : '';
        strip.replaceChildren(...[...ids].reverse().map(id => card(id, selected, links)).filter(Boolean));
        strip.dataset.order = order;
        if (restore) {
          const link = [...strip.querySelectorAll('a')].find(item => item.hash === restore);
          (link ?? container.closest('[data-leaderboard-picker]')?.querySelector('input[type="search"]'))?.focus({preventScroll:true});
        }
      }
    }
    for (const option of options) {
      const id = option.dataset.boardOption;
      if (!valid(id)) continue;
      if (ids.has(id)) option.setAttribute('data-board-pinned', '');
      else option.removeAttribute('data-board-pinned');
    }
    if (slot && valid(slot.dataset.boardLikeSlot)) {
      const id = slot.dataset.boardLikeSlot;
      const button = slot.querySelector('[data-board-like]');
      if (button) updateToggle(button, ids.has(id), pending);
      else slot.append(toggle(id, ids.has(id), pending));
    }
  }
  async function refresh() {
    if (signal.aborted) return;
    const account = getAccount();
    const nextOwner = account?.currentUser();
    const nextScope = nextOwner ? key + ':' + nextOwner : key;
    if (scope !== nextScope) {
      scope = nextScope;
      owner = nextOwner;
      sync = Boolean(owner && account?.leaderboardSyncEnabled);
      pending = false;
      ids = read(scope);
      announce('');
      render();
    }
    if (!sync || pending) return;
    const request = ++revision;
    const expectedOwner = owner;
    try {
      await queues.get(expectedOwner)?.catch(() => {});
      const data = await account.fetchLeaderboardFavorites(expectedOwner);
      if (signal.aborted || revision !== request || getAccount()?.currentUser() !== expectedOwner) return;
      ids = new Set(Object.keys(boards).filter(id => data?.[boardKey(id)] === true));
      save(scope, ids);
      announce('');
      render();
    } catch {
      if (!signal.aborted && revision === request) announce('Could not load synced favorites. Showing this browser’s last copy.');
    }
  }
  async function modify(changes) {
    if (pending || signal.aborted) return;
    const account = getAccount();
    const expectedOwner = owner;
    if (account?.currentUser() !== expectedOwner) return void refresh();
    const currentScope = scope;
    const before = new Set(ids);
    for (const [id, on] of changes) on ? ids.add(id) : ids.delete(id);
    const isAdd = changes.some(([, on]) => on);
    if (!sync) {
      const persisted = save(scope, ids);
      render();
      announce(persisted ? (isAdd ? 'Added to favorites in this browser.' : 'Removed from favorites.') : 'Could not save to this browser. Changes last until reload.');
      return;
    }
    ++revision;
    pending = true;
    render();
    announce('Saving favorite…');
    const patch = Object.fromEntries(changes.map(([id, on]) => [boardKey(id), on]));
    const work = (queues.get(owner) ?? Promise.resolve()).catch(() => {}).then(async () => {
      if (account.currentUser() !== expectedOwner || !account.leaderboardSyncEnabled) throw new Error('Account changed');
      await account.update(patch, expectedOwner);
    });
    queues.set(owner, work);
    try {
      await work;
      if (signal.aborted || scope !== currentScope || getAccount()?.currentUser() !== expectedOwner) return;
      save(scope, ids);
      announce(isAdd ? 'Saved to your Leyra account.' : 'Removed from your Leyra account.');
    } catch {
      if (signal.aborted || scope !== currentScope) return;
      ids = before;
      announce('Could not sync favorites. Please try again.');
    } finally {
      if (queues.get(expectedOwner) === work) queues.delete(expectedOwner);
      if (!signal.aborted && scope === currentScope) {
        pending = false;
        render();
      }
    }
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-board-like]');
    if (button && slot?.contains(button) && valid(button.dataset.boardLike)) {
      const id = button.dataset.boardLike;
      void modify([[id, !ids.has(id)]]);
    }
  }, {signal});
  root.addEventListener('leyra:leaderboard-session-ready', refresh, {signal});
  window.addEventListener('storage', e => { if (!pending && (e.key === scope || e.key === key || e.key === null)) {
    ids = read(scope);
    render();
  } }, {signal});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); }, {signal});
  void refresh();
  return () => abort.abort();
}
