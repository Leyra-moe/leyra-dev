import { icon } from './icons.mjs?v=20261205.achievement-checklist';
import { applyBackup, backupMaxBytes, makeBackup, parseBackup, planBackup } from './settings-backup-data.mjs?v=20261206.backup';
import { authorizeDrive, connectDriveFiles, driveClientId, loadDriveSignIn } from './settings-backup-drive.mjs?v=20261207.drive-sync-review';
import { createDriveSync, driveFingerprint } from './settings-drive-sync.mjs?v=20261207.drive-sync-review';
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
      <p>Save and restore Leyra data in your own Drive. Auto-sync is optional and runs only while this tab is connected.</p>
      <div class="actions">
        <button type="button" class="button" data-drive-connect>Connect Google Drive</button>
        <button type="button" class="button" data-drive-save hidden>Save to Drive</button>
        <button type="button" class="button" data-drive-disconnect hidden>Disconnect</button>
      </div>
      <label data-drive-auto-controls hidden><input type="checkbox" data-drive-auto> Auto-sync in this tab</label>
      <p role="status" data-drive-sync-status></p>
      <button type="button" class="button" data-drive-review hidden>Review newer Drive data</button>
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
let driveConnection;
let noticeTimer, lastDriveNotice;
function notifyDrive(info) {
  lastDriveNotice = info.message;
  window.dispatchEvent(new Event('leyra:drive-status'));
  if (!['limited','review','reconnect'].includes(info.state) || document.querySelector('[data-drive-backup]')) return;
  let notice = document.querySelector('#drive-sync-notice');
  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'drive-sync-notice';
    notice.className = 'refresh-toast';
    notice.setAttribute('role','status');
    const text = document.createElement('span');
    text.className = 'refresh-toast-inner';
    notice.append(text);
    document.body.append(notice);
  }
  notice.firstElementChild.textContent = info.message;
  notice.setAttribute('data-visible','');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(()=>notice.removeAttribute('data-visible'),7500);
}
function closeDriveConnection({ revoke = false } = {}) {
  const prior = driveConnection;
  if (!prior) return;
  driveConnection = undefined;
  clearInterval(prior.timer);
  prior.abort.abort();
  prior.sync.stop();
  if (revoke) prior.oauth.revoke(prior.session.token,()=>{});
}
function startDriveConnection(session, oauth, getOwner) {
  closeDriveConnection();
  const owner = getOwner();
  lastDriveNotice = '';
  const abort = new AbortController();
  const valid = () => !abort.signal.aborted && getOwner() === owner && session.expires > Date.now();
  const files = connectDriveFiles(session,(url,options)=>{
    if (!valid()) throw Object.assign(new Error('Reconnect Google Drive for this session.'),{code:'drive-expired'});
    return fetch(url,{...options,signal:abort.signal});
  });
  const state = {session,oauth,owner,abort,valid,files,enabled:false,info:{state:'off',message:''},timer:null};
  state.sync = createDriveSync({
    valid,
    readLocal:async ()=>{
      const {document} = await loadWishes();
      if (!valid()) throw Object.assign(new Error('Reconnect Google Drive for this session.'),{code:'drive-expired'});
      const backup = makeBackup(localStorage,document,owner);
      if (new Blob([JSON.stringify(backup)]).size > backupMaxBytes) throw new Error('This backup exceeds 48 MiB.');
      return {backup,fingerprint:await driveFingerprint(backup)};
    },
    latest:async () => (await files.list({autoOnly:true}))[0],
    upload:(backup,fingerprint)=>files.save(backup,filename(backup),{fingerprint}),
    publish:info=>{
      if (driveConnection !== state) return;
      if (info.state === 'reconnect') {
        state.enabled = false;
        abort.abort();
        clearInterval(state.timer);
      }
      state.info = info;
      notifyDrive(info);
    },
  });
  state.timer = setInterval(()=>{
    if (getOwner() !== owner || session.expires <= Date.now()) {
      if (state.enabled) void state.sync.tick();
      else {
        closeDriveConnection();
        notifyDrive({state:'reconnect',message:'Drive disconnected. Your data stays in this browser.'});
      }
    } else if (state.enabled && !document.hidden) void state.sync.tick();
  },30_000);
  driveConnection = state;
  return state;
}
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
  let plan, planOwner, reviewedDrive, restoring = false, busy = false;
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
  async function preview(value, reviewed) {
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
    reviewedDrive = reviewed;
    const rows = getPlanLines(plan.summary).map(label => {
      const row = document.createElement('li');
      row.textContent = label;
      return row;
    });
    get('[data-leyra-backup-preview]').replaceChildren(...rows);
    restoreStatus.textContent = '';
    const noChanges = !plan.writes.size && !plan.wishesChanged;
    apply.disabled = noChanges && !reviewed;
    apply.textContent = noChanges && reviewed ? 'Keep local data and resume sync' : 'Restore data';
    if (noChanges) restoreStatus.textContent = 'There is nothing new to restore.';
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
  dialog.addEventListener('close',() => { plan = undefined; reviewedDrive = undefined; });
  apply.onclick = async () => {
    if (!plan || restoring) return;
    if (getOwner() !== planOwner) { restoreStatus.textContent = 'The active account changed. Open the backup again.'; apply.disabled = true; return; }
    restoring = apply.disabled = cancel.disabled = true;
    restoreStatus.textContent = 'Restoring…';
    try {
      await applyBackup(plan,localStorage,saveWishes);
      if (reviewedDrive && driveConnection === reviewedDrive.connection && driveConnection.valid()) {
        driveConnection.sync.accept(reviewedDrive.id);
        void driveConnection.sync.tick();
      }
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
  const auto = get('[data-drive-auto]');
  const autoControls = get('[data-drive-auto-controls]');
  const syncStatus = get('[data-drive-sync-status]');
  const review = get('[data-drive-review]');
  let oauth, driveFiles = [];
  const connection = () => driveConnection?.owner === getOwner() ? driveConnection : undefined;
  function paintDrive() {
    const current = connection(), connected = Boolean(current?.valid());
    connect.hidden = connected;
    disconnect.hidden = save.hidden = autoControls.hidden = !connected;
    restore.hidden = fileLabel.hidden = !connected || !driveFiles.length;
    review.hidden = !connected || current.info.state !== 'review';
    auto.checked = connected && current.enabled;
    syncStatus.textContent = current?.info.message ?? lastDriveNotice ?? '';
  }
  async function refreshList(current = connection()) {
    if (!current?.valid()) return;
    const listed = await current.files.list();
    if (!active() || connection() !== current) return;
    driveFiles = listed;
    const options = driveFiles.map(file => new Option(file.name,file.id));
    choices.replaceChildren(...options);
    paintDrive();
  }
  async function prepare() {
    if (!drive.open) return;
    if (connection()?.valid()) {
      try { await refreshList(); } catch (error) { message(status,error); }
      return;
    }
    if (oauth) return;
    connect.disabled = true;
    try { oauth = await loadDriveSignIn(); }
    catch (error) { message(status,error); }
    finally { connect.disabled = false; }
  }
  drive.addEventListener('toggle',() => void prepare());
  // Detach panel listeners as soon as the settings view is removed.
  window.addEventListener('leyra:drive-status',paintDrive);
  const lifecycle = new MutationObserver(()=>{
    if (!active()) {
      lifecycle.disconnect();
      window.removeEventListener('leyra:drive-status',paintDrive);
    }
  });
  lifecycle.observe(root.parentNode ?? root,{childList:true,subtree:true});
  if (connection()?.valid()) drive.open = true;
  paintDrive();
  connect.onclick = () => {
    if (!oauth) { void prepare(); return; }
    void run(connect,async () => {
      const owner = getOwner(), session = await authorizeDrive(oauth);
      if (!active() || getOwner() !== owner) {
        oauth.revoke(session.token,()=>{});
        return;
      }
      const current = startDriveConnection(session,oauth,getOwner);
      paintDrive();
      await refreshList(current);
      status.textContent = driveFiles.length ? 'Google Drive connected.' : 'Google Drive connected. No Leyra backups yet.';
    });
  };
  disconnect.onclick = () => {
    if (busy) return;
    closeDriveConnection({revoke:true});
    driveFiles = []; choices.replaceChildren();
    paintDrive();
    status.textContent = 'Google Drive disconnected. Existing backups were not deleted.';
  };
  auto.onchange = () => {
    const current = connection();
    if (!current?.valid()) return;
    current.enabled = auto.checked;
    if (current.enabled) {
      current.sync.start();
      void current.sync.tick();
    } else current.sync.stop();
    paintDrive();
  };
  save.onclick = () => void run(save,async () => {
    const current = connection();
    if (!current?.valid()) throw new Error('Reconnect Google Drive.');
    const backup = await snapshot();
    if (new Blob([JSON.stringify(backup)]).size > backupMaxBytes) throw new Error('This backup exceeds 48 MiB.');
    await current.files.save(backup, filename(backup));
    status.textContent = 'Backup saved to My Drive → leyra.org → Backups.';
    try { await refreshList(current); } catch { /* The upload still succeeded. */ }
  });
  restore.onclick = () => void run(restore,async () => {
    const current = connection();
    if (!current?.valid()) throw new Error('Reconnect Google Drive.');
    const selected = driveFiles.find(f => f.id === choices.value);
    const data = await current.files.download(selected,backupMaxBytes);
    await preview(data,current.sync.accepts(selected.id) ? {connection:current,id:selected.id} : undefined);
  });
  review.onclick = () => void run(review,async () => {
    const current = connection(), selected = current?.info.file;
    if (!current?.valid() || !selected || !current.sync.accepts(selected.id)) return;
    await preview(await current.files.download(selected,backupMaxBytes),{connection:current,id:selected.id});
  });
}
