import { connectPrivacy, pendingVerificationFor } from './account-privacy.mjs?v=20261209.inline-showcase-save';

import { readVerification } from './uid-verification.mjs?v=20261203.uid-resume1';

export function connectProfileLink(root, uid, authReady, getAccount, onLinked, profileName) {
  uid = String(uid ?? '');
  const trigger = root.querySelector('[data-link-profile-uid]');
  if (!trigger || !/^[0-9]{9,10}$/.test(uid)) return;
  trigger.addEventListener('click', async event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
    event.preventDefault();
    if (root.querySelector('.uid-link-dialog')) return;
    const modal = document.createElement('dialog');
    modal.className = 'uid-link-dialog';
    modal.setAttribute('aria-labelledby', 'uid-link-dialog-title');
    modal.innerHTML = '<header class="uid-link-dialog-header"><div class="uid-link-dialog-title"><h2 id="uid-link-dialog-title">Link your UID</h2></div><form method="dialog"><button class="button" type="submit" aria-label="Close UID linking">×</button></form></header><div data-uid-link-body aria-busy="true"><p role="status">Loading…</p></div>';
    const body = modal.querySelector('[data-uid-link-body]');
    let linked = false;
    modal.addEventListener('close', () => {
      modal.remove();
      if (linked) onLinked();
      else if (trigger.isConnected) trigger.focus({ preventScroll: true });
    }, { once: true });
    root.append(modal);
    modal.showModal();
    await authReady.catch(() => {});
    if (!modal.open || !modal.isConnected) return;
    body.removeAttribute('aria-busy');
    const account = getAccount();
    if (!account?.currentUser()) {
      body.innerHTML = '<p>Sign in with Discord to verify your Genshin UID.</p><button class="button primary" type="button">Sign in with Discord</button><p role="status"></p>';
      body.querySelector('button').addEventListener('click', async event => {
        const button = event.currentTarget;
        button.disabled = true;
        await account?.reauthenticate();
        button.disabled = false;
        body.querySelector('[role="status"]').textContent = document.querySelector('#auth-status')?.textContent || '';
      });
      return;
    }
    const owner = account.currentUser();
    const pending = pendingVerificationFor(owner);
    const resumingPending = pending?.uid === uid;
    if (pending) {
      body.setAttribute('aria-busy', 'true');
      body.querySelector('[role="status"]').textContent = 'Getting verification code…';
      await pending.done;
      if (!modal.open || !modal.isConnected || account.currentUser() !== owner) return;
      body.removeAttribute('aria-busy');
    }
    const saved = readVerification(owner);
    body.replaceChildren(document.querySelector('#account-settings-panels').content.cloneNode(true));
    const linkPanel = body.querySelector('[data-account-panel="link"]');
    linkPanel.hidden = false;
    const count = linkPanel.querySelector('#ownership-count');
    modal.querySelector('.uid-link-dialog-title').append(count);
    count.hidden = true;
    const proof = linkPanel.querySelector('#ownership-proof');
    const actions = linkPanel.querySelector('.privacy-actions');
    const bar = document.createElement('div');
    bar.className = 'uid-link-verification-bar';
    proof.before(bar);
    bar.append(proof, actions);
    const privacy = connectPrivacy(modal, account, { uid, onCancelled: () => { if (modal.open) modal.close(); }, onVerified() {
      if (!modal.open) { onLinked(); return; }
      linked = true;
      count.remove();
      body.innerHTML = '<p role="status"><strong>UID linked.</strong> You can remove the code from your Genshin signature now.</p><form method="dialog"><button class="button primary" type="submit">Done</button></form>';
      body.querySelector('button').focus();
    } });
    if (resumingPending || saved?.uid === uid) {
      void privacy.loadOwnership().then(() => {
        if (resumingPending && saved?.uid !== uid && modal.open) {
          const status = linkPanel.querySelector('#ownership-status');
          if (!status.textContent) status.textContent = 'No code was received. Select Get verification code to try again.';
        }
      });
      return;
    }

    const form = linkPanel.querySelector('#ownership-form');
    const start = form.querySelector('[value="challenge"]');
    const title = modal.querySelector('#uid-link-dialog-title');
    const prompt = document.createElement('section');
    prompt.className = 'uid-link-confirm-stage';
    prompt.innerHTML = '<p data-profile-question></p><p>Linking can make your Leyra profile accessible from this Showcase.</p><p data-replace-note hidden></p><div class="privacy-actions"><button type="button" class="button" data-not-now>Not now</button><button type="button" class="button primary" data-start-link disabled>Link profile</button></div>';
    const name = typeof profileName === 'string' ? profileName.trim() : '';
    prompt.querySelector('[data-profile-question]').textContent = name
      ? 'Link ' + name + ' to your Leyra account?'
      : 'Link this Genshin profile to your Leyra account?';
    const replaceNote = prompt.querySelector('[data-replace-note]');
    if (saved && saved.uid !== uid) {
      replaceNote.hidden = false;
      replaceNote.textContent = 'A new code will replace your verification code for the other profile.';
    }
    const yes = prompt.querySelector('[data-start-link]');
    const no = prompt.querySelector('[data-not-now]');
    const showForm = () => {
      prompt.remove();
      delete modal.dataset.stage;
      title.textContent = 'Link your UID';
      body.hidden = false;
    };
    body.hidden = true;
    modal.dataset.stage = 'confirm';
    title.textContent = 'Link this profile?';
    modal.append(prompt);
    no.addEventListener('click', () => modal.close());
    no.focus();
    yes.addEventListener('click', () => {
      if (yes.disabled || start.disabled || !modal.open || account.currentUser() !== owner) return;
      showForm();
      form.requestSubmit(start);
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }, { once: true });
    await privacy.loadOwnership();
    if (!modal.open || !modal.isConnected) return;
    if (start.disabled) showForm(); // Display the real limit message instead of offering a request.
    else yes.disabled = false;
  });
}

