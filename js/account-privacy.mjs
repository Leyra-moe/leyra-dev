import { notifySignatureRefresh, sameVerification, signatureCheckPlan } from './signature-refresh.mjs?v=20261204.uid-auto-signature1';
import { publicUid } from './data.mjs?v=20261206.release-v2';
import { api } from './api.mjs?v=20261225.build-comparison';
import { gameImage, isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { forgetVerification, readVerification, saveVerification } from './uid-verification.mjs?v=20261203.uid-resume1';
import { createRetentionSetting } from './showcase-retention.mjs?v=20261209.inline-showcase-save';
const challengeRequests = new Map();

export function pendingVerificationFor(owner) {
  return challengeRequests.get(owner);
}

export function verificationTimeLeft(deadline, now = Date.now()) {
  const total = Math.max(0, Math.ceil((deadline - now) / 1000));
  return { seconds: total, text: Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0') };
}

// Start the clipboard operation in the click gesture; Safari and other
// browsers may reject a clipboard write begun only after the network request.
export function prepareVerificationCopy(clipboard = globalThis.navigator?.clipboard, Item = globalThis.ClipboardItem) {
  let finish;
  let writing;
  if (clipboard?.write && typeof Item === 'function') {
    const value = new Promise(resolve => { finish = resolve; });
    const data = value.then(code => {
      if (code === null) throw new Error('No verification code to copy.');
      return new Blob([code], { type: 'text/plain' });
    });
    void data.catch(() => {});
    try {
      writing = Promise.resolve(clipboard.write([new Item({ 'text/plain': data })])).then(() => true, () => false);
    } catch { /* A read-only or unsupported clipboard may still allow writeText. */ }
  }
  return {
    cancel: () => finish?.(null),
    async write(code, isCurrent) {
      if (!isCurrent()) return false;
      finish?.(code);
      if (await writing) return true;
      if (!isCurrent()) return false;
      try {
        await clipboard.writeText(code);
        return true;
      } catch {
        return false;
      }
    },
  };
}

function isSignaturePending(error) {
  return error.code === 'signature_not_found'
    || /^Enka has not reported the verification code in your public signature yet\./.test(error.message);
}

export function connectPrivacy(dialog, { privacyRequest, reauthenticate, accountDeleted, currentUser }, { uid: fixedUid, onVerified, onCancelled } = {}) {
  const verification = dialog.querySelector('#ownership-form');
  const proof = dialog.querySelector('#ownership-proof');
  const verificationBar = dialog.querySelector('.uid-link-verification-bar');
  const codeText = dialog.querySelector('#ownership-code');
  const timer = dialog.querySelector('#ownership-timer');
  const copy = dialog.querySelector('#ownership-copy');
  const copyNote = dialog.querySelector('#ownership-copy-note');
  const guide = dialog.querySelector('#ownership-guide');
  const visualGuide = dialog.querySelector('#ownership-visual-guide');
  const viewer = dialog.querySelector('.ownership-visual-viewer');
  if (viewer?.showModal) {
    const fullImage = viewer.querySelector('img');
    let opener;
    visualGuide?.addEventListener('click', event => {
      const button = event.target.closest('[data-enlarge-guide]');
      const preview = button?.querySelector('img');
      if (!preview || viewer.open) return;
      opener = button;
      fullImage.src = preview.currentSrc || preview.src;
      fullImage.alt = preview.alt;
      viewer.showModal();
    });
    viewer.querySelector('button').addEventListener('click', () => viewer.close());
    viewer.addEventListener('close', () => {
      fullImage.removeAttribute('src');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
    viewer.addEventListener('click', event => {
      if (event.target !== viewer) return;
      const bounds = viewer.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
    });
  }
  const uidField = verification.elements.uid;
  const cancelCode = dialog.querySelector('#ownership-cancel-code');
  const cancelConfirmation = dialog.querySelector('.ownership-cancel-confirm');
  const verify = verification.querySelector('[value="verify"]');
  const list = dialog.querySelector('#verified-accounts');
  const ownershipStatus = dialog.querySelector('#ownership-status');
  const autoTimer = dialog.querySelector('#ownership-auto-timer');
  const autoResult = dialog.querySelector('#ownership-auto-result');
  const restore = verification.querySelector('[value="restore"]');
  const start = verification.querySelector('[value="challenge"]');
  const uidRow = verification.querySelector('.ownership-uid-row');
  const cancel = dialog.querySelector('#cancel-restore');
  const instructions = dialog.querySelector('#ownership-instructions');
  const counter = dialog.querySelector('#ownership-count');
  const empty = dialog.querySelector('#ownership-empty');
  const deletion = dialog.querySelector('#account-deletion');
  const deletionForm = dialog.querySelector('#account-deletion-form');
  const deletionStatus = dialog.querySelector('#account-deletion-status');
  const reauth = dialog.querySelector('#account-reauth');
  let restoreId;
  let atLimit = false;
  let busy = false;
  let generation = 0;
  let attempt;
  let countdown;
  let copyNoteTimeout;

  async function run(status, control, operation) {
    const owner = currentUser();
    if (!owner || busy) return;
    const version = generation;
    const active = () => currentUser() === owner && version === generation && verification.isConnected && (!fixedUid || dialog.open !== false);
    const request = (action, options) => privacyRequest(action, options, owner);
    busy = true;
    renderForm();
    if (control) control.disabled = true;
    delete status.dataset.tone;
    status.textContent = '';
    try {
      await operation(request, active);
    } catch (error) {
      if (active()) {
        // Older cached API modules did not attach the response's error code.
        if (isSignaturePending(error)) {
          const retry = error.message.match(/ Try again in about \d+ (?:seconds|min)\.$/)?.[0] ?? '';
          status.dataset.tone = 'warning';
          status.textContent = 'Leyra hasn’t found the verification code in your public signature yet.' + retry;
        } else {
          status.textContent = error.code === 'account_limit' ? 'You can link up to three Genshin UIDs.' : error.message;
        }
      }
    } finally {
      busy = false;
      if (control) control.disabled = false;
      renderForm();
    }
  }

  function action(label, callback, destructive = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = destructive ? 'button destructive' : 'button';
    button.textContent = label;
    button.addEventListener('click', () => void callback(button));
    return button;
  }

  function displayCode(code) {
    const parts = /^(LEYRA)([0-9]{6})$/.exec(code);
    if (!parts) {
      codeText.textContent = code;
      return;
    }
    const label = document.createElement('span');
    label.className = 'ownership-code-prefix';
    label.textContent = parts[1];
    const digits = document.createElement('span');
    digits.className = 'ownership-code-digits';
    digits.textContent = parts[2];
    codeText.replaceChildren(label, digits);
  }

  function clearProof() {
    clearTimeout(countdown);
    countdown = undefined;
    if (attempt) {
      forgetVerification(attempt);
      notifySignatureRefresh();
    }
    attempt = undefined;
    codeText.textContent = '';
    timer.textContent = '';
    clearTimeout(copyNoteTimeout);
    if (copyNote) copyNote.textContent = '';
  }

  function tick() {
    clearTimeout(countdown);
    if (!attempt) return;
    if (!verification.isConnected) return;
    if (currentUser() !== attempt.owner) {
      clearProof();
      renderForm();
      return;
    }
    const left = verificationTimeLeft(attempt.deadline);
    if (!left.seconds) {
      clearProof();
      renderForm();
      if (!busy) {
        delete ownershipStatus.dataset.tone;
        ownershipStatus.textContent = 'Code expired. Get a new code and replace the old one in Genshin.';
      }
      return;
    }
    timer.textContent = left.text;
    renderAutomaticCheck();
    renderVerify();
    countdown = setTimeout(tick, 1000);
  }

  function renderAutomaticCheck() {
    if (!autoTimer || !autoResult) return;
    const showingAttempt = !proof.hidden && attempt;
    const saved = showingAttempt ? readVerification(attempt.owner) : undefined;
    const current = showingAttempt ? (sameVerification(saved, attempt) ? saved : attempt) : undefined;
    const next = signatureCheckPlan(current);
    autoTimer.hidden = !next;
    if (next) autoTimer.querySelector('[role="timer"]').textContent = verificationTimeLeft(next.at).text;
    const text = {
      checking: 'Automatically checking your signature…',
      detected: 'Code found in your signature. Select Verify signature.',
      missing: 'Your code hasn’t appeared in the signature yet.',
      failed: 'The automatic check couldn’t update your signature. You can try Verify signature manually.',
    }[current?.checkResult] ?? '';
    if (autoResult.textContent !== text) autoResult.textContent = text;
    autoResult.hidden = !text;
    if (current?.checkResult === 'detected') autoResult.dataset.tone = 'success';
    else delete autoResult.dataset.tone;
  }

  function retrySeconds() {
    return attempt?.retryAfter ? verificationTimeLeft(attempt.retryAfter).seconds : 0;
  }

  function renderVerify() {
    const seconds = retrySeconds();
    verify.disabled = busy || verify.hidden || seconds > 0;
    verify.textContent = seconds ? 'Verify signature (' + seconds + 's)' : 'Verify signature';
  }

  function renderForm() {
    start.hidden = Boolean(restoreId || attempt);
    if (uidRow) uidRow.hidden = Boolean(fixedUid && start.hidden);
    restore.hidden = !restoreId;
    cancel.hidden = !restoreId;
    const guideUnavailable = Boolean(restoreId) || atLimit;
    guide.hidden = Boolean(fixedUid) || guideUnavailable;
    if (visualGuide) visualGuide.hidden = guideUnavailable;
    proof.hidden = !attempt || Boolean(restoreId) || atLimit;
    verify.hidden = proof.hidden;
    uidField.readOnly = Boolean(fixedUid || attempt);
    uidField.disabled = busy || (atLimit && !restoreId);
    cancelCode.hidden = Boolean(restoreId || !attempt);
    if (verificationBar) verificationBar.hidden = proof.hidden && cancelCode.hidden;
    cancelCode.disabled = busy;
    start.disabled = busy || atLimit || Boolean(restoreId);
    renderVerify();
    copy.disabled = busy || proof.hidden;
    renderAutomaticCheck();
    instructions.hidden = Boolean(fixedUid && !restoreId && !atLimit);
    instructions.textContent = restoreId
      ? 'Enter the matching UID to restore this public showcase with a fresh import.'
      : atLimit ? 'You can link up to three Genshin UIDs. Unlink an account to add another.'
        : fixedUid ? ''
          : 'Connect your Genshin account by confirming its in-game signature.';
  }

  uidField.addEventListener('input', () => {
    if (!attempt || uidField.value.trim() === attempt.uid) return;
    clearProof();
    renderForm();
    ownershipStatus.textContent = 'UID changed. Get a new code for this account.';
  });

  function cancelAttempt() {
    if (busy || !attempt || currentUser() !== attempt.owner) return;
    const pending = attempt;
    void run(ownershipStatus, cancelCode, async (request, active) => {
      await request('cancel-challenge', { uid: pending.uid, code: pending.code });
      forgetVerification(pending);
      if (!active()) return;
      clearProof();
      ownershipStatus.textContent = 'Verification cancelled. The old code is no longer valid.';
      onCancelled?.();
    }).then(() => {
      const next = fixedUid ? start : uidField;
      if (!attempt && verification.isConnected && (!fixedUid || dialog.open !== false) && !next.hidden && !next.disabled) next.focus({ preventScroll: true });
    });
  }

  cancelCode.addEventListener('click', () => {
    if (busy || !attempt || currentUser() !== attempt.owner) return;
    if (cancelConfirmation?.showModal) {
      if (cancelConfirmation.open) return;
      cancelConfirmation.returnValue = '';
      cancelConfirmation.showModal();
    } else if (window.confirm('Cancel verification? Your current code will stop working.')) {
      cancelAttempt();
    }
  });
  cancelConfirmation?.addEventListener('close', () => {
    if (cancelConfirmation.returnValue === 'cancel-verification') cancelAttempt();
  });

  function showCopied() {
    if (!copyNote) return;
    clearTimeout(copyNoteTimeout);
    copyNote.textContent = 'Copied to clipboard';
    copyNoteTimeout = setTimeout(() => { copyNote.textContent = ''; }, 3500);
  }

  copy.addEventListener('click', async () => {
    const current = attempt;
    if (!current || !verificationTimeLeft(current.deadline).seconds) { tick(); return; }
    try {
      await navigator.clipboard.writeText(current.code);
      if (attempt === current && verification.isConnected) showCopied();
    } catch {
      if (attempt !== current) return;
      const selection = document.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(codeText);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      delete ownershipStatus.dataset.tone;
      ownershipStatus.textContent = 'Automatic copy was unavailable. Select or copy the code manually.';
    }
  });

  function render({ owned: entries, maxAccounts = 3 }) {
    counter.textContent = `${entries.length}/${maxAccounts}`;
    counter.hidden = false;
    empty.hidden = entries.length > 0;
    atLimit = entries.length >= maxAccounts;
    if (attempt && entries.some(entry => String(entry.uid) === attempt.uid)) clearProof();
    renderForm();
    list.replaceChildren();
    if (fixedUid) return;
    for (const entry of entries) {
      const row = document.createElement('li');
      const published = entry.published && !entry.banned && !entry.removed;
      const name = document.createElement(published ? 'a' : 'strong');
      if (published) {
        name.href = `#players/${entry.id}`;
      }
      const fullUid = publicUid(entry.uid);
      const suffix = String(entry.uidLastFour ?? '');
      name.textContent = `${entry.name || 'Genshin account'} · ${fullUid === '—' && /^\d{4}$/.test(suffix) ? 'UID ending in ' + suffix : fullUid}`;
      const state = document.createElement('small');
      state.textContent = entry.banned ? 'UID banned' : entry.removed ? 'Showcase removed' : entry.published ? 'Public showcase' : 'No public showcase';
      const badges = document.createElement('div');
      badges.className = 'privacy-badges';
      for (const label of entry.primary ? ['Verified', 'Primary'] : ['Verified']) {
        const badge = document.createElement('span');
        badge.className = 'privacy-badge';
        badge.textContent = label;
        badges.append(badge);
      }
      const buttons = document.createElement('div');
      buttons.className = 'privacy-actions';
      if (!entry.primary) buttons.append(action('Make primary', button =>
        mutate(button, entry, 'primary', null, 'Primary account updated.')));
      buttons.append(action('Unlink', button => mutate(button, entry, 'unlink',
        'Unlink this Genshin account? This permanently deletes its Leyra achievement progress. Its public showcase will remain available.', 'Genshin account unlinked.'), true));
      if (published) {
        const open = document.createElement('a');
        open.className = 'button';
        open.href = name.getAttribute('href');
        open.textContent = 'Open showcase';
        buttons.prepend(open);
      }
      if (!published && !entry.removed && !entry.banned) {
        const importLink = document.createElement('a');
        importLink.className = 'button';
        importLink.href = '#players';
        importLink.textContent = 'Import UID in Showcase';
        buttons.prepend(importLink);
      }
      if (entry.removed && !entry.banned) buttons.append(action('Restore showcase', () => {
        restoreId = entry.id;
        clearProof();
        verification.reset();
        renderForm();
        verification.elements.uid.focus();
      }));
      const identity = document.createElement('div');
      identity.className = 'linked-account-identity';
      const avatar = document.createElement('span');
      avatar.className = 'linked-account-avatar';
      avatar.textContent = (entry.name || 'G').slice(0,1).toUpperCase();
      const details = document.createElement('div');
      details.append(name, badges, state);
      identity.append(avatar, details);
      row.append(identity, buttons);
      const retention = createRetentionSetting(entry, (select, mode) =>
        mutate(select, entry, 'retention-mode', null, 'Showcase build retention updated.', { mode }));
      if (retention) row.append(retention);
      const showAvatar = source => {
        if (!isGameAsset(source) || !row.isConnected) return;
        const img = new Image(48,48);
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.onload = () => { if (row.isConnected) avatar.replaceChildren(img); };
        const square = source.replace('/ui/UI_AvatarIcon_Side_', '/ui/UI_AvatarIcon_');
        const local = gameImage(square);
        if (local !== square) img.onerror = () => { img.onerror = null; img.src = square; };
        img.src = local;
      };
      if (published) {
        void api('profile',{id:entry.id}).then(profile => showAvatar(profile?.avatar)).catch(() => {});
      }
      list.append(row);
    }
  }

  async function mutate(button, entry, operation, confirmation, success, extra = {}) {
    if (confirmation && !window.confirm(confirmation)) return;
    await run(ownershipStatus, button, async (request, active) => {
      const response = await request(operation, { id: entry.id, confirm: true, ...extra });
      if (operation === 'retention-mode') {
        if (response?.mode !== extra.mode) throw new Error('Retention setting could not be confirmed. Reload Settings and try again.');
        window.dispatchEvent(new Event('leyra:showcase-retention'));
      }
      const state = await request('state');
      if (active()) {
        const keepFocus = document.activeElement === button;
        render(state);
        if (keepFocus && operation === 'retention-mode') {
          [...list.querySelectorAll('[data-retention-profile]')]
            .find(select => select.dataset.retentionProfile === entry.id)?.focus();
        }
        ownershipStatus.textContent = success;
      }
    });
  }

  verification.addEventListener('submit', event => {
    event.preventDefault();
    const operation = restoreId ? 'restore' : event.submitter?.value;
    const requestOwner = currentUser();
    if (!operation || busy || !requestOwner || (operation === 'challenge' && challengeRequests.has(requestOwner))) return;
    const uid = fixedUid || uidField.value.trim();
    if (operation === 'verify' && (!attempt || attempt.uid !== uid || !verificationTimeLeft(attempt.deadline).seconds || retrySeconds() > 0)) {
      tick();
      return;
    }
    const requestedAt = Date.now();
    const requestGeneration = generation;
    const autoCopy = operation === 'challenge' ? prepareVerificationCopy() : null;
    const submittedAttempt = attempt;
    const done = run(ownershipStatus, event.submitter, async (request, active) => {
      if (operation === 'challenge') ownershipStatus.textContent = 'Getting verification code…';
      let result;
      try {
        result = await request(operation, operation === 'restore' ? { uid, id: restoreId, confirm: true } : operation === 'verify' ? { uid, code: submittedAttempt?.code } : { uid });
      } catch (error) {
        if (operation === 'verify' && isSignaturePending(error) && currentUser() === requestOwner && generation === requestGeneration) {
          const saved = readVerification(requestOwner);
          if (saved && submittedAttempt && saved.uid === submittedAttempt.uid && saved.code === submittedAttempt.code && saved.deadline === submittedAttempt.deadline) {
            const coolingDown = { ...saved, retryAfter: Date.now() + 10000 };
            saveVerification(coolingDown);
            if (active()) {
              attempt = coolingDown;
              tick();
            }
          }
        }
        if (operation === 'verify' && error.code === 'proof_not_found') {
          forgetVerification(submittedAttempt);
          if (active()) clearProof();
          throw new Error('This code is no longer valid. Get a new code and replace it in Genshin.');
        }
        throw error;
      }
      if (operation === 'verify') forgetVerification(submittedAttempt);
      if (operation === 'challenge') {
        if (typeof result.code !== 'string' || !result.code || !Number.isFinite(result.expiresIn) || result.expiresIn <= 0) {
          throw new Error('No verification code was received. Try again.');
        }
        if (currentUser() !== requestOwner || generation !== requestGeneration) return;
        const issued = { uid, owner: requestOwner, code: result.code, createdAt: Date.now(), deadline: requestedAt + result.expiresIn * 1000 };
        if (active()) clearProof();
        if (!verificationTimeLeft(issued.deadline).seconds) throw new Error('Code expired. Get a new code and replace the old one in Genshin.');
        saveVerification(issued);
        notifySignatureRefresh();
        if (!active()) return;
        attempt = issued;
        displayCode(issued.code);
        tick();
        ownershipStatus.dataset.tone = 'success';
        ownershipStatus.textContent = 'Code ready. Paste it into your Genshin signature and save. Leyra may take up to 5 minutes to see the change after you save in-game. Then select Verify signature.';
        if (issued && autoCopy) {
          const canCopy = () => active() && attempt === issued && Boolean(verificationTimeLeft(issued.deadline).seconds);
          void autoCopy.write(issued.code, canCopy).then(copied => { if (copied && canCopy()) showCopied(); });
        }
      } else {
        if (!active()) return;
        clearProof();
        restoreId = undefined;
        verification.reset();
        if (operation === 'verify' && onVerified) {
          onVerified();
          return;
        }
        const state = await request('state');
        if (active()) {
          render(state);
          ownershipStatus.textContent = operation === 'restore' ? 'Public showcase restored.'
            : 'Ownership verified. You can remove the code from your signature.';
        }
      }
    }).finally(() => {
      autoCopy?.cancel();
      if (challengeRequests.get(requestOwner)?.done === done) challengeRequests.delete(requestOwner);
    });
    if (operation === 'challenge') challengeRequests.set(requestOwner, { uid, done });
  });

  cancel.addEventListener('click', () => {
    restoreId = undefined;
    verification.reset();
    renderForm();
  });

  dialog.querySelector('#open-account-deletion').addEventListener('click', event => {
    const button = event.currentTarget;
    deletion.hidden = false;
    void run(deletionStatus, button, async (request, active) => {
      const state = await request('state');
      if (!active()) return;
      deletionForm.hidden = !state.recent;
      reauth.hidden = state.recent;
      dialog.querySelector('#account-deletion-auth').textContent = state.deletionPending
        ? 'Deletion is pending. Sign in again if required and confirm to finish.'
        : state.recent ? 'Your public UID profiles and Showcase builds stay available. Confirm to delete only your Leyra account.'
          : 'Sign in again with Discord, then reopen Settings to confirm deletion.';
      if (state.recent) deletionForm.elements.confirm.focus();
    });
  });
  reauth.addEventListener('click', () => void reauthenticate());
  deletionForm.addEventListener('submit', event => {
    event.preventDefault();
    const activeAccount = currentUser();
    void run(deletionStatus, event.submitter, async request => {
      await request('delete', {
        confirm: deletionForm.elements.confirm.value,
      });
      if (currentUser() === activeAccount) await accountDeleted();
    });
  });

  function reset() {
    generation++;
    verification.reset();
    clearProof();
    list.replaceChildren();
    restoreId = undefined;
    atLimit = false;
    counter.textContent = '0/3';
    empty.hidden = false;
    renderForm();
    deletionForm.reset();
    deletionForm.hidden = true;
    deletion.hidden = true;
    reauth.hidden = true;
    delete ownershipStatus.dataset.tone;
    ownershipStatus.textContent = '';
    deletionStatus.textContent = '';
  }

  if (fixedUid) {
    const uidLabel = uidField.closest('label');
    uidField.type = 'hidden';
    uidField.value = fixedUid;
    uidLabel.replaceWith(uidField);
    guide.start = 1;
  }
  renderForm();
  const saved = readVerification(currentUser());
  if (saved && (!fixedUid || saved.uid === fixedUid)) {
    attempt = saved;
    uidField.value = saved.uid;
    displayCode(saved.code);
    tick();
    renderForm();
  }

  return {
    reset,
    loadOwnership: () => run(ownershipStatus, null, async (request, active) => {
      const state = await request('state');
      if (active()) render(state);
    }),
  };
}

