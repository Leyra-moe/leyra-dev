import { icon } from './icons.mjs?v=20261205.achievement-checklist';

const buildId = /^b-[0-9a-f]{32}$/;

export function connectArchiveBuildControls(container, build, { request, active = () => true, onChanged } = {}) {
  if (!container || build?.current !== false || !buildId.test(build.id ?? '') ||
      typeof request !== 'function' || !active()) return;

  const doc = container.ownerDocument;
  const visibility = doc.createElement('button');
  const remove = doc.createElement('button');
  const status = doc.createElement('span');
  let isPrivate = build.archivePrivate === true;
  let busy = false;
  const alive = () => active() && container.isConnected;

  visibility.type = remove.type = 'button';
  visibility.className = 'button build-action-icon';
  remove.className = 'button build-action-icon danger';
  const labelButton = (button, glyph, label) => {
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = icon(glyph, 18) + '<span class="build-action-label">' + label + '</span>';
  };
  labelButton(remove, 'trash', 'Delete build');
  status.className = 'archived-build-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-atomic', 'true');
  const paint = () => {
    labelButton(visibility, 'eye', isPrivate ? 'Make public' : 'Make private');
    status.textContent = isPrivate ? 'Private · Only you can see this build.' : '';
  };
  paint();
  container.replaceChildren(visibility, remove, status);

  async function change(operation) {
    if (!alive() || busy) return;
    const nextPrivate = !isPrivate;
    const isDelete = operation === 'delete';
    const detail = isDelete
      ? 'Permanently delete this archived build from Leyra? This cannot be undone. If you add the character back to your in-game Showcase and refresh, Leyra can import a new build.'
      : (nextPrivate
        ? 'Make this archived build private? Only you will be able to see it on Leyra. If you add the character back to your public in-game Showcase and refresh, the build can become public again.'
        : 'Make this archived build public? Other people will be able to see it in your Leyra Showcase.');
    if (!doc.defaultView.confirm(detail)) return;

    busy = true;
    visibility.disabled = remove.disabled = true;
    status.textContent = isDelete ? 'Deleting build…' : 'Saving visibility…';
    let result;
    try {
      result = await request(operation, { build: build.id, ...(isDelete ? {} : { private: nextPrivate }) });
    } catch {
      if (alive()) {
        status.textContent = isDelete ? 'Could not delete the build. Refresh the profile and try again.' :
          'Could not change visibility. Refresh the profile and try again.';
        visibility.disabled = remove.disabled = false;
      }
      busy = false;
      return;
    }
    if (!alive()) return;
    if (isDelete) {
      visibility.remove();
      remove.remove();
      status.textContent = 'Archived build deleted.';
    } else {
      isPrivate = nextPrivate;
      paint();
      if (!isPrivate) status.textContent = 'This archived build is now public.';
      visibility.disabled = remove.disabled = false;
    }
    busy = false;
    try {
      await onChanged?.(operation, result);
    } catch {
      if (alive()) status.textContent = 'Change saved. Refresh the profile to see the latest version.';
    }
  }

  visibility.addEventListener('click', () => change('visibility'));
  remove.addEventListener('click', () => change('delete'));
}
