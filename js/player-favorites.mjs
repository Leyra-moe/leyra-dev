import { isPublicId } from './data.mjs?v=20261205.alpha-031';
import { showcaseNamecard } from './showcase-namecard.mjs?v=20261205.showcase-namecards';
import { regions, uidRegion } from './regions.mjs';

const storageKey = 'leyra:player-favorites:v1';
const fallbackName = 'Player profile';

function record(player) {
  const id = player?.id;
  if (!isPublicId(id) || id.length > 128) return null;
  const name = typeof player.name === 'string' ? player.name.trim().slice(0, 100) : '';
  const avatar = typeof player.avatar === 'string' && /^https:\/\/enka\.network\/ui\/UI_[a-z0-9_]+\.(?:png|jpe?g)$/i.test(player.avatar) ? player.avatar : null;
  const namecard = showcaseNamecard(player.namecard);
  const achievements = player.achievements ?? player.stats?.achievements;
  return { id, name: name || fallbackName, ...(avatar ? { avatar } : {}), ...(namecard ? { namecard } : {}),
    ...(uidRegion(player.uid) ? { uid: player.uid } : {}),
    ...(Object.hasOwn(regions, player.region) ? { region: player.region } : {}),
    ...(Number.isSafeInteger(player.rank) && player.rank >= 0 ? { rank: player.rank } : {}),
    ...(Number.isSafeInteger(achievements) && achievements >= 0 ? { achievements } : {}),
    ...(player.verified === true ? { verified: true } : {}),
  };
}

export function readPlayerFavorites() {
  let raw;
  try { raw = JSON.parse(localStorage.getItem(storageKey) ?? '[]'); } catch { return []; }
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.map(record).filter(item => item && !seen.has(item.id) && seen.add(item.id));
}

function write(items) { localStorage.setItem(storageKey, JSON.stringify(items)); }

function observe(change) {
  const listener = event => {
    if (event.key === storageKey || event.key === null) change();
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}

export function connectProfileFavorite(root, player) {
  const button = root.querySelector('[data-player-favorite]');
  const item = record(player);
  if (!button || !item) return;
  {
    try {
      const current = readPlayerFavorites();
      if (current.some(entry => entry.id === item.id && JSON.stringify(entry) !== JSON.stringify({...entry, ...item}))) {
        write(current.map(entry => entry.id === item.id ? {...entry, ...item} : entry));
      }
    } catch { /* Older favorites can keep the placeholder if storage is blocked. */ }
  }
  const feedback = root.querySelector('[data-favorite-feedback]');
  function paint() {
    const saved = readPlayerFavorites().some(entry => entry.id === item.id);
    button.setAttribute('aria-pressed', String(saved));
    button.title = saved ? 'Remove from favorites' : 'Add to favorites';
  }
  paint();
  let toastTimer;
  function showToast(message, tone = 'success') {
    if (!feedback) return;
    clearTimeout(toastTimer);
    feedback.textContent = message;
    feedback.dataset.tone = tone;
    feedback.dataset.visible = '';
    toastTimer = setTimeout(() => { delete feedback.dataset.visible; }, 2450);
  }
  button.addEventListener('click', () => {
    const items = readPlayerFavorites().filter(include);
    const saved = items.some(entry => entry.id === item.id);
    try {
      write(saved ? items.filter(entry => entry.id !== item.id) : [item, ...items]);
      paint();
      showToast(saved ? 'Removed from favorites' : 'Added to favorites');
    } catch { showToast('Could not update favorites', 'error'); }
  });
  const unobserve = observe(paint);
  return () => { unobserve(); clearTimeout(toastTimer); };
}

export function connectPlayerFavorites(root, renderCards, { include = () => true } = {}) {
  const section = root.querySelector('[data-player-favorites]');
  if (!section) return;
  const heading = section.querySelector('[data-favorites-heading]') ?? section.querySelector('summary');
  const list = section.querySelector('[data-favorites-list]');
  const empty = section.querySelector('[data-favorites-empty]');
  function paint() {
    const items = readPlayerFavorites().filter(include);
    const focused = document.activeElement;
    const activeId = list.contains(focused) ? focused.closest('li')?.dataset.favoriteId : undefined;
    const activeIndex = activeId ? [...list.children].findIndex(row => row.dataset.favoriteId === activeId) : -1;
    section.hidden = !empty && !items.length;
    if (empty) { empty.hidden = Boolean(items.length); list.hidden = !items.length; }
    section.querySelector('[data-favorites-count]').textContent = items.length ? String(items.length) : '';
    list.innerHTML = renderCards(items);
    items.forEach((item, index) => {
      if (list.children[index]) list.children[index].dataset.favoriteId = item.id;
    });
    if (activeId) {
      const replacement = [...list.children].find(row => row.dataset.favoriteId === activeId) ??
        list.children[Math.min(activeIndex, list.children.length - 1)];
      (replacement?.querySelector('a') ??
        (section.hidden ? root.querySelector('#player-filters input') : heading))?.focus();
    }
  }
  paint();
  return observe(paint);
}
