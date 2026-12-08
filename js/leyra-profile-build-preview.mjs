import { personalCard } from './personal-card.mjs?v=20261208.showcase-archive';
import { paintLocalSplash } from './card-local-splash.mjs?v=20261208.custom-art-fades';

import { buildCardSkeleton } from './skeleton.mjs?v=20261208.leyra-profile-loading';

const choiceSelector = 'a[data-profile-build-choice]';
const previewSelector = '[data-profile-build-preview]';
const buildId = /^b-[0-9a-f]{32}$/;
const isVisible = build => (build?.current === true || build?.current === false) && build.archivePrivate !== true;

export function connectLeyraProfileBuildPreview(root, player, api, active = () => true) {
  const preview = root?.querySelector(previewSelector);
  if (!preview || !player?.id || typeof api !== 'function') return;
  const allowed = new Set((Array.isArray(player.showcase) ? player.showcase : [])
    .filter(build => isVisible(build) && buildId.test(build.id ?? ''))
    .map(build => build.id));
  if (!allowed.size) return;

  const doc = root.ownerDocument;
  let revision = 0;
  let selected = null;
  let state = '';
  const isLive = () => active() && root.isConnected && root.querySelector(previewSelector) === preview;
  const makeStatus = text => {
    const status = doc.createElement('p');
    status.className = 'leyra-profile-build-preview-status';
    status.setAttribute('role', 'status');
    status.textContent = text;
    return status;
  };

  const select = async id => {
    if (!isLive() || !allowed.has(id)) return;
    for (const link of root.querySelectorAll(choiceSelector)) {
      if (link.dataset.profileBuildChoice === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    if (selected === id && (state === 'loading' || state === 'loaded')) return;
    selected = id;
    state = 'loading';
    const version = ++revision;
    const isLatest = () => isLive() && revision === version;

    preview.setAttribute('aria-busy', 'true');
    const status = makeStatus('Loading build…');
    status.className = 'sr-only';
    const loading = doc.createElement('div');
    loading.className = 'leyra-profile-inline-build skeleton-shell';
    loading.innerHTML = buildCardSkeleton();
    preview.replaceChildren(status, loading);
    try {
      const build = await api('build', {id});
      if (!isLatest()) return;
      // A current or archived build must still be public on this exact profile;
      // another device may have hidden it while we load.
      if (build?.id !== id || build.playerId !== player.id || !isVisible(build)) {
        throw new Error('Build no longer public');
      }
      const card = doc.createElement('div');
      card.className = 'leyra-profile-inline-build';
      card.innerHTML = personalCard(build, { showName:false, showUid:false }, false, 'leyra-profile-inline-card-title');
      status.className = 'sr-only';
      status.textContent = 'Build loaded.';
      preview.replaceChildren(status, card);
      if (typeof card.querySelector === 'function') void paintLocalSplash(card, build).catch(() => {});
      state = 'loaded';
    } catch {
      if (isLatest()) {
        state = 'error';
        status.className = 'leyra-profile-build-preview-status';
        status.textContent = 'Could not load this build. Select it again to retry.';
        preview.replaceChildren(status);
      }
    } finally {
      if (isLatest()) preview.removeAttribute('aria-busy');
    }
  };
  const click = event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey || !isLive()) return;
    const choice = event.target?.closest?.(choiceSelector);
    if (!choice || !root.contains(choice)) return;
    const id = choice.dataset.profileBuildChoice;
    if (!allowed.has(id)) return;
    event.preventDefault();
    return select(id);
  };
  root.addEventListener('click', click);
  const clear = () => {
    revision++;
    selected = null;
    state = '';
    preview.replaceChildren();
    preview.removeAttribute('aria-busy');
    for (const link of root.querySelectorAll(choiceSelector)) link.removeAttribute('aria-current');
  };
  return { select, clear, disconnect() {
    clear();
    root.removeEventListener('click', click);
  } };
}
