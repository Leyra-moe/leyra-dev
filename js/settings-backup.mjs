import { icon } from './icons.mjs?v=20261205.achievement-checklist';
import { applyBackup, backupMaxBytes, makeBackup, parseBackup, planBackup } from './settings-backup-data.mjs?v=20261206.backup';
import { authorizeDrive, connectDriveFiles, driveClientId, loadDriveSignIn } from './settings-backup-drive.mjs?v=20261207.drive-folder';
import { loadWishes, saveWishes } from './wish-storage.mjs?v=20261206.dev-review';

export function backupSettings() {
  return `<div class="settings-data-grid"><section class="settings-card settings-backup-card" data-leyra-backup aria-labelledby="leyra-backup-heading">
    <div class="settings-card-heading"><span class="settings-card-icon">${icon('download',20)}</span>
      <div><h3 id="leyra-backup-heading">Data backup</h3><p>Export one file or review a backup before restoring it.</p></div>
      <span class="settings-state">JSON</span>
    </div>
    <div class="actions settings-backup-actions">
      <button type="button" class="button primary" data-leyra-export>${icon('download',17)} Export JSON</button>
      <button type="button" class="button" data-leyra-import>${icon('share',17)} Import JSON</button>
      <input type="file" accept=".json,application/json" hidden data-leyra-file>
    </div>
    ${driveClientId ? `<details data-drive-backup><summary>Google Drive</summary>
      <p>Save and restore Leyra backup files in your own Drive. Nothing is uploaded automatically.</p>
      <div class="actions">
        <button type="button" class="button" data-drive-connect>Connect Google Drive</button>
        <button type="button" class="button" data-drive-save hidden>Save to Drive</button>
        <button type="button" class="button" data-drive-disconnect hidden>Disconnect</button>
      </div>
      <label data-drive-files hidden>Drive backup <select data-drive-choices></select></label>
      <button type="button" class="button" data-drive-restore hidden>Review Drive backup</button>
    </details>` : ''}
    <p role="status" data-leyra-backup-status></p>
    <dialog class="collection-dialog" aria-labelledby="leyra-restore-heading" data-leyra-restore>
      <h2 id="leyra-restore-heading">Review backup</h2>
      <p>New data is added. Existing collection entries stay unchanged, and wish duplicates are skipped.</p>
      <ul data-leyra-backup-preview></ul>
      <p role="status" data-leyra-restore-status></p>
      <div class="actions">
        <button type="button" class="button" data-leyra-cancel>Cancel</button>
        <button type="button" class="button primary" data-leyra-apply>Restore data</button>
      </div>
    </dialog>
  </section>
  <section class="settings-card settings-backup-scope" aria-labelledby="leyra-backup-scope-title">
    <div class="settings-card-heading"><span class="settings-card-icon">${icon('shield',20)}</span>
      <div><h3 id="leyra-backup-scope-title">What’s in the file?</h3><p>Progress saved in this browser.</p></div>
    </div>
    <ul class="settings-backup-items">
      <li>${icon('star',16)} Wish Counter</li><li>${icon('builds',16)} My Collection</li>
      <li>${icon('nav-medal',16)} Achievements</li><li>${icon('bookmark',16)} Showcase and Calculator favorites</li>
    </ul>
    <p>Keep this file private: it may contain Genshin UIDs. It doesn’t include logins or data stored only on Leyra’s servers. Restoring linked collections requires signing in to the account that owns those links.</p>
  </section></div>`;
}
const filename = backup => 'Leyra-Backup-' + backup.createdAt.replace(/[:.]/g,'-') + '.json';
function download(backup) {
  const blob = new Blob([JSON.stringify(backup)],{type:'application/json'});
  if (blob.size > backupMaxBytes) throw new Error('This backup exceeds 48 MiB.');
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {href:url,download:filename(backup)});
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url),60_000);
}
const getPlanLines = s => [
  `${s.wishes} new wishes · ${s.duplicates} duplicates skipped`,
  `${s.collections} new collection entries`,
  `${s.achievements} new achievement completions`,
  `${s.favorites} new favorites`,
  ...(s.skipped ? [`${s.skipped} linked collections skipped. Sign in with the Leyra account that links those profiles to restore them.`] : []),
];

export function connectBackupSettings(root, { getOwner = () => undefined, linkedAccounts = async () => [] } = {}) {
  const panel = root.querySelector('[data-leyra-backup]');
  if (!panel) return;
  const get = selector => panel.querySelector(selector);
  const status = get('[data-leyra-backup-status]');
  const file = get('[data-leyra-file]');
  const dialog = get('[data-leyra-restore]');
  const apply = get('[data-leyra-apply]');
  const cancel = get('[data-leyra-cancel]');
  const restoreStatus = get('[data-leyra-restore-status]');
  let plan, planOwner, restoring = false, busy = false;
  const active = () => panel.isConnected;
  const message = (node,error) => { if (active()) node.textContent = error?.message || 'Something went wrong. Try again.'; };
  async function run(button, work) {
    if (busy) return;
    busy = button.disabled = true;
    status.textContent = '';
    try { await work(); }
    catch (error) { message(status,error); }
    finally { busy = button.disabled = false; }
  }
  async function snapshot() {
    const owner = getOwner();
    const {document} = await loadWishes();
    if (!active() || getOwner() !== owner) throw new Error('The active settings page or account changed. Try again.');
    return makeBackup(localStorage,document,owner);
  }
  async function preview(value) {
    const backup = parseBackup(value);
    const owner = getOwner();
    const wishes = await loadWishes();
    let links = [];
    if (owner && backup.data.collection.linked.length) {
      links = await linkedAccounts(active) ?? [];
    }
    if (!active() || getOwner() !== owner) return;
    plan = planBackup(backup,localStorage,wishes,{owner,linkedProfiles:links.map(link => link.id)});
    planOwner = owner;
    const rows = getPlanLines(plan.summary).map(label => {
      const row = document.createElement('li');
      row.textContent = label;
      return row;
    });
    get('[data-leyra-backup-preview]').replaceChildren(...rows);
    restoreStatus.textContent = '';
    apply.disabled = !plan.writes.size && !plan.wishesChanged;
    if (apply.disabled) restoreStatus.textContent = 'There is nothing new to restore.';
    if (!dialog.open) dialog.showModal();
    cancel.focus();
  }
  const exportButton = get('[data-leyra-export]');
  exportButton.onclick = () => void run(exportButton,async () => {
    download(await snapshot());
    status.textContent = 'Backup download started.';
  });
  const importButton = get('[data-leyra-import]');
  importButton.onclick = () => file.click();
  file.onchange = () => {
    const selected = file.files[0]; file.value = '';
    if (!selected) return;
    void run(importButton,async () => {
      if (selected.size > backupMaxBytes) throw new Error('Choose a JSON backup up to 48 MiB.');
      let backup;
      try { backup = JSON.parse((await selected.text()).replace(/^\uFEFF/,'')); }
      catch { throw new Error('This is not a valid JSON file.'); }
      await preview(backup);
    });
  };
  cancel.onclick = () => dialog.close();
  dialog.addEventListener('cancel',event => { if (restoring) event.preventDefault(); });
  dialog.addEventListener('close',() => { plan = undefined; });
  apply.onclick = async () => {
    if (!plan || restoring) return;
    if (getOwner() !== planOwner) { restoreStatus.textContent = 'The active account changed. Open the backup again.'; apply.disabled = true; return; }
    restoring = apply.disabled = cancel.disabled = true;
    restoreStatus.textContent = 'Restoring…';
    try {
      await applyBackup(plan,localStorage,saveWishes);
      dialog.close();
      status.textContent = 'Backup restored on this browser.';
    } catch (error) {
      message(restoreStatus,error);
    } finally { restoring = cancel.disabled = false; }
  };

  const drive = get('[data-drive-backup]');
  if (!drive) return;
  const connect = get('[data-drive-connect]');
  const disconnect = get('[data-drive-disconnect]');
  const save = get('[data-drive-save]');
  const restore = get('[data-drive-restore]');
  const choices = get('[data-drive-choices]');
  const fileLabel = get('[data-drive-files]');
  let oauth, session, driveFiles = [];
  function paintDrive() {
    connect.hidden = Boolean(session);
    disconnect.hidden = save.hidden = !session;
    restore.hidden = fileLabel.hidden = !session || !driveFiles.length;
  }
  async function refreshList() {
    driveFiles = await connectDriveFiles(session).list();
    const options = driveFiles.map(file => new Option(file.name,file.id));
    choices.replaceChildren(...options);
    paintDrive();
  }
  async function prepare() {
    if (!drive.open || oauth) return;
    connect.disabled = true;
    try { oauth = await loadDriveSignIn(); }
    catch (error) { message(status,error); }
    finally { connect.disabled = false; }
  }
  drive.addEventListener('toggle',() => void prepare());
  connect.onclick = () => {
    if (!oauth) { void prepare(); return; }
    void run(connect,async () => {
      session = await authorizeDrive(oauth);
      paintDrive();
      await refreshList();
      status.textContent = driveFiles.length ? 'Google Drive connected.' : 'Google Drive connected. No Leyra backups yet.';
    });
  };
  disconnect.onclick = () => {
    if (busy) return;
    const token = session?.token;
    session = undefined; driveFiles = []; choices.replaceChildren();
    paintDrive();
    if (token) oauth?.revoke(token,() => {});
    status.textContent = 'Google Drive disconnected. Existing backups were not deleted.';
  };
  save.onclick = () => void run(save,async () => {
    const backup = await snapshot();
    if (new Blob([JSON.stringify(backup)]).size > backupMaxBytes) throw new Error('This backup exceeds 48 MiB.');
    await connectDriveFiles(session).save(backup, filename(backup));
    status.textContent = 'Backup saved to My Drive → leyra.org → Backups.';
    try { await refreshList(); } catch { /* The upload still succeeded. */ }
  });
  restore.onclick = () => void run(restore,async () => {
    const selected = driveFiles.find(f => f.id === choices.value);
    await preview(await connectDriveFiles(session).download(selected,backupMaxBytes));
  });
}
