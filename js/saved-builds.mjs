import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';
import { characterSelector, cardText, portraitConstellationBadgesEnabled } from './personal-card.mjs?v=20261208.showcase-archive';
import { isGameAsset } from './game.mjs?v=20261207.tier-icons';

const preferenceKey = 'leyra.current-builds';
let currentOnly = false;
try { currentOnly = localStorage.getItem(preferenceKey) === 'true'; } catch {}

export function connectSelector(nav) {
  let drag = null;
  let suppressClick = false;
  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (drag.started) {
      // The click produced by this mouse release must not open another character.
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
    }
    drag = null;
    delete nav.dataset.dragging;
  }
  nav.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        nav.scrollWidth <= nav.clientWidth) return;
    const rect = nav.getBoundingClientRect();
    if (event.clientY >= rect.top + nav.clientTop + nav.clientHeight) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: nav.scrollLeft, started: false };
  });
  nav.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (!(event.buttons & 1)) { finishDrag(event); return; }
    const distance = event.clientX - drag.x;
    if (!drag.started) {
      if (Math.abs(distance) < 6 || Math.abs(distance) < Math.abs(event.clientY - drag.y)) return;
      drag.started = true;
      nav.dataset.dragging = '';
      nav.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    nav.scrollTo({ left: drag.left - distance, behavior: 'instant' });
  });
  nav.addEventListener('pointerleave', event => {
    if (drag?.id === event.pointerId && !drag.started) drag = null;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) nav.addEventListener(type, finishDrag);
  nav.addEventListener('dragstart', event => {
    if (drag) event.preventDefault();
  });
  nav.addEventListener('click', event => {
    if (!suppressClick || !event.detail) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    suppressClick = false;
  }, true);
  nav.addEventListener('wheel', event => {
    if (event.ctrlKey || event.deltaX || !event.deltaY) return;
    const distance = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? nav.clientWidth : 1);
    const previous = nav.scrollLeft;
    nav.scrollLeft += distance;
    if (previous !== nav.scrollLeft) event.preventDefault();
  }, { passive: false });
}

export function connectPortraitConstellations(nav, fetchBuild, active) {
  if (!portraitConstellationBadgesEnabled) return () => {};
  // Profile summaries from older versions do not include constellations.
  // Read only portraits that come into view and reuse the showcase's build cache.
  const queue = new Set(), reads = new Map();
  let stopped = false, running = 0;
  const valid = () => !stopped && active() && nav.isConnected;
  function paint(link, level) {
    if (!valid() || !nav.contains(link) || !Number.isInteger(level) || level < 0 || level > 6) return;
    const badge = link.querySelector('.portrait-constellation');
    if (!badge?.hidden) return;
    badge.textContent = 'C' + level;
    badge.hidden = false;
    const text = link.dataset.portraitLabel + ' · C' + level;
    link.title = text;
    link.setAttribute('aria-label', text);
  }
  function drain() {
    while (running < 2 && queue.size && valid()) {
      const link = queue.values().next().value;
      queue.delete(link);
      if (!nav.contains(link)) continue;
      const id = link.dataset.portraitBuild;
      if (!id) continue;
      let read = reads.get(id);
      if (!read) {
        running++;
        read = Promise.resolve().then(() => valid() ? fetchBuild(id) : null)
          .then(build => build?.constellations ?? null).catch(() => null);
        reads.set(id, read);
        void read.finally(() => { running--; drain(); });
      }
      void read.then(level => paint(link, level));
    }
  }
  const visible = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) if (isIntersecting) {
      visible.unobserve(target);
      queue.add(target);
    }
    drain();
  }, { rootMargin: '120px 0px' });
  function observe() {
    visible.disconnect();
    queue.clear();
    for (const link of nav.querySelectorAll('a[data-portrait-build]')) {
      if (link.querySelector('.portrait-constellation')?.hidden) visible.observe(link);
    }
  }
  const changes = new MutationObserver(observe);
  changes.observe(nav, { childList: true });
  observe();
  return () => { stopped = true; queue.clear(); visible.disconnect(); changes.disconnect(); };
}

export function currentFilter(toggle, render) {
  toggle.checked = currentOnly;
  toggle.addEventListener('change', () => {
    currentOnly = toggle.checked;
    try { localStorage.setItem(preferenceKey, String(currentOnly)); } catch {}
    render();
  });
}

export function revealMobileSelection(nav, smooth=false) {
  if (!matchMedia('(max-width: 890px)').matches) return;
  const selected=nav.querySelector('[aria-current="true"]');
  if (!selected) return;
  const item=selected.getBoundingClientRect();
  const viewport=nav.getBoundingClientRect();
  const movement=item.left<viewport.left ? item.left-viewport.left : item.right>viewport.right ? item.right-viewport.right : 0;
  if (movement) nav.scrollBy({
    left:movement,
    behavior:smooth && !motionPreference.matches ? 'smooth' : 'instant',
  });
}

// Only a confirmed flag from the last successful Genshin showcase refresh counts.
export function showcaseBuilds(builds, onlyCurrent = false) {
  return onlyCurrent ? builds.filter(build => build.current === true) : builds;
}

export function paintCharacters(nav, builds, selected, status) {
  const items = showcaseBuilds(builds, currentOnly);
  nav.innerHTML = characterSelector(items, selected);
  const focus = nav.querySelector('[aria-current]');
  if (matchMedia('(max-width: 890px)').matches) revealMobileSelection(nav);
  else if (focus && focus.offsetLeft + focus.offsetWidth > nav.clientWidth) nav.scrollLeft = focus.offsetLeft - nav.clientWidth / 2;
  const message = currentOnly ? 'No builds in the latest in-game showcase.' : 'No character builds are available.';
  if (status) status.textContent = items.length ? '' : message;
  else if (!items.length) nav.textContent = message;
  return items;
}

export function savedBuildShowcaseRoute(build) {
  const player = build?.playerId;
  return typeof player === 'string' && /^p-[0-9a-f]{32}$/.test(player)
    ? '#players/' + player + '?tab=characters'
    : '#players';
}

export function paintSaved(nav, builds, selected) {
  nav.innerHTML = characterSelector(builds, selected);
  if (!builds.length) nav.textContent = 'No saved builds to display.';
  else revealMobileSelection(nav);
}

export function connectSavedActions(container, build, request, onUpdated) {
  const isSaved = Boolean(build.savedName);
  const actionButton = (operation, label, glyph) => `<button class="button build-action-icon${operation === 'delete' ? ' danger' : ''}" type="button" data-operation="${operation}" aria-label="${label}" title="${label}">${icon(glyph)}<span class="build-action-label">${label}</span></button>`;
  container.innerHTML = isSaved
    ? actionButton('rename', 'Rename', 'pencil') + actionButton('visibility', 'Change visibility', 'eye') + actionButton('delete', 'Delete saved build', 'trash')
    : actionButton('create', 'Save Build', 'bookmark');
  const labels = { create: 'Save Build', rename: 'Rename Build', visibility: 'Change Visibility', delete: 'Delete Saved Build' };
  const nav = container.closest('.card-actions');
  container.addEventListener('click', event => {
    const trigger = event.target.closest('button[data-operation]');
    if (!trigger) return;
    const action = trigger.dataset.operation;
    const dialog = document.createElement('dialog');
    const nameField = action === 'rename' || action === 'create';
    const visibilityField = action === 'visibility' || action === 'create';
    const portrait = build.portrait ?? build.artwork;
    dialog.setAttribute('aria-label', labels[action]);
    dialog.className = 'saved-build-dialog';
    dialog.innerHTML = `<form class="account-form">
      <h2>${labels[action]}</h2>
      <p class="saved-dialog-character">${isGameAsset(portrait) ? `<img class="selector-image" src="${cardText(portrait)}" alt="">` : ''}${cardText(build.name)}</p>
      ${nameField ? `<label>Build name<input name="name" maxlength="60" required value="${cardText(build.savedName ?? '')}" placeholder="${cardText(build.name)} — Main DPS"></label>` : ''}
      ${visibilityField ? `<label>Visibility<select name="visibility"><option value="private">Private</option><option value="public"${build.public ? ' selected' : ''}>Public</option></select></label>` : ''}
      ${action === 'delete' ? `<p>Delete “${cardText(build.savedName)}”? This permanently deletes the saved snapshot.</p>` : ''}
      <p role="status"></p>
      <div class="actions"><button type="submit" class="button ${action === 'delete' ? 'danger' : 'primary'}">${labels[action]}</button>
        <button type="button" class="button" data-cancel>Cancel</button></div>
    </form>`;
    nav.after(dialog);
    dialog.addEventListener('close', () => { dialog.remove(); if (trigger.isConnected) trigger.focus(); }, { once: true });
    const form = dialog.querySelector('form');
    form.querySelector('[data-cancel]').onclick = () => dialog.close();
    form.onsubmit = async event => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      const fields = new FormData(form);
      try {
        const response = await request(action, { id: build.playerId, build: build.id,
          name: fields.get('name'), public: fields.get('visibility') === 'public', updatedAt: build.updatedAt });
        if (dialog.isConnected) { dialog.close(); onUpdated(action, response); }
      } catch (error) {
        form.querySelector('[role=status]').textContent = error.message;
      } finally {
        submit.disabled = false;
      }
    };
    dialog.showModal();
  });
}
