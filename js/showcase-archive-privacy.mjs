export function connectArchivePrivacy(anchor, status, build, { request,currentUser,active,updated }) {
  const owner = currentUser();
  if (!owner || build.canManageArchive !== true || build.current !== false ||
      !/^b-[a-f0-9]{32}$/.test(build.id ?? '') || !/^p-[a-f0-9]{32}$/.test(build.playerId ?? '')) return;
  const doc = anchor.ownerDocument;
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'button build-action-icon';
  button.setAttribute('aria-haspopup','dialog');
  const label = build.archivePrivate === true ? 'Make public' : 'Make private';
  const next = build.archivePrivate !== true;
  button.textContent = label;
  button.title = label;
  anchor.append(button);
  button.onclick = () => {
    if (!active() || currentUser() !== owner || button.disabled) return;
    const dialog = doc.createElement('dialog');
    dialog.className = 'saved-build-dialog';
    dialog.setAttribute('aria-label',label);
    const form = doc.createElement('form');
    form.className = 'account-form';
    const title = doc.createElement('h2');
    title.textContent = label;
    const detail = doc.createElement('p');
    detail.textContent = next
      ? 'Only you will see this saved build on Leyra. It will be hidden from your public Showcase, direct links and leaderboards.'
      : 'Anyone can see this saved build again, including in your Showcase and eligible leaderboards.';
    const feedback = doc.createElement('p');
    feedback.setAttribute('role','status');
    const actions = doc.createElement('div');
    actions.className = 'actions';
    const submit = doc.createElement('button');
    submit.type = 'submit';
    submit.className = 'button primary';
    submit.textContent = label;
    const cancel = doc.createElement('button');
    cancel.type = 'button';
    cancel.className = 'button';
    cancel.textContent = 'Cancel';
    cancel.onclick = () => dialog.close();
    actions.append(submit,cancel);
    form.append(title,detail,feedback,actions);
    dialog.append(form);
    anchor.closest('.card-actions').after(dialog);
    dialog.addEventListener('close',() => {
      dialog.remove();
      if (button.isConnected) button.focus();
    },{once:true});
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled || !active() || currentUser() !== owner) return;
      submit.disabled = true;
      cancel.disabled = true;
      feedback.textContent = 'Updating visibility…';
      try {
        const result = await request('archive-visibility',{id:build.playerId,build:build.id,private:next},owner);
        if (result?.private !== next) throw new Error('Leyra could not confirm the change. Try again.');
        if (!active() || currentUser() !== owner) return;
        dialog.close();
        button.disabled = true;
        if (status) status.textContent = next ? 'Build is now private.' : 'Build is now public.';
        updated();
      } catch (error) {
        if (!dialog.isConnected) return;
        feedback.textContent = error.message || 'Could not change visibility. Try again.';
      } finally {
        submit.disabled = false;
        cancel.disabled = false;
      }
    };
    dialog.showModal();
  };
}
