import { icon } from './icons.mjs?v=20261205.achievement-checklist';

const buildId = /^b-[0-9a-f]{32}$/;

function confirmArchiveChange(doc, trigger, build, operation, nextPrivate) {
  const remove = operation === 'delete';
  const character = typeof build.name === 'string' && build.name.trim() ? build.name.trim() : 'This character';
  const dialog = doc.createElement('dialog');
  dialog.className = 'archive-confirm-dialog';
  dialog.setAttribute('aria-labelledby', 'archive-confirm-title');
  dialog.setAttribute('aria-describedby', 'archive-confirm-description archive-confirm-note');
  dialog.innerHTML = `<span class="archive-confirm-icon${remove ? ' is-danger' : ''}" aria-hidden="true">${icon(remove ? 'trash' : 'eye', 22)}</span>
    <h2 id="archive-confirm-title"></h2>
    <p id="archive-confirm-description"></p>
    <p class="archive-confirm-note" id="archive-confirm-note"></p>
    <form method="dialog" class="archive-confirm-actions">
      <button class="button" type="submit" value="cancel" autofocus>Cancel</button>
      <button class="button primary${remove ? ' archive-confirm-danger' : ''}" type="submit" value="confirm"></button>
    </form>`;
  const title = remove ? 'Delete archived build?' : nextPrivate ? 'Make build private?' : 'Make build public?';
  const description = remove ? `Permanently delete the archived build for ${character} from Leyra? This cannot be undone.`
    : nextPrivate ? 'Only you will be able to see this build in your Leyra Showcase.'
    : 'Anyone can see this build in your Leyra Showcase.';
  const note = remove ? 'This does not change anything in Genshin Impact. Adding the character back to your in-game Showcase and refreshing can import a new build.'
    : nextPrivate ? 'If you add the character back to your public in-game Showcase and refresh, the build becomes public again.' : '';
  dialog.querySelector('#archive-confirm-title').textContent = title;
  dialog.querySelector('#archive-confirm-description').textContent = description;
  const noteEl = dialog.querySelector('#archive-confirm-note');
  noteEl.textContent = note;
  noteEl.hidden = !note;
  dialog.querySelector('button[value="confirm"]').textContent = remove ? 'Delete build' : nextPrivate ? 'Make private' : 'Make public';
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      const confirmed = dialog.returnValue === 'confirm';
      dialog.remove();
      if (trigger.isConnected) trigger.focus({ preventScroll:true });
      resolve(confirmed);
    }, { once:true });
    doc.body.append(dialog);
    try { dialog.showModal(); }
    catch {
      dialog.remove();
      resolve(false);
    }
  });
}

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
    busy = true;
    const confirmed = await confirmArchiveChange(doc, isDelete ? remove : visibility, build, operation, nextPrivate);
    if (!confirmed || !alive()) { busy = false; return; }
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
