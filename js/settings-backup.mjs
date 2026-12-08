import { icon } from './icons.mjs?v=20261205.achievement-checklist';
import { applyBackup, backupMaxBytes, importBackupJson, makeBackup, parseBackup, planBackup, planLinkedAchievements, restoreLinkedAchievements } from './settings-backup-data.mjs?v=20261208.native-wishes-compact-upcoming';
import { authorizeDrive, connectDriveFiles, driveClientId, loadDriveSignIn } from './settings-backup-drive.mjs?v=20261207.dev-account-parity';
import { createDriveSync, driveFingerprint, driveSyncDecision, manualSyncCooldown, usesDriveAutoSync } from './settings-drive-sync.mjs?v=20261207.dev-account-parity';
import { loadWishes, saveWishes } from './wish-storage.mjs?v=20261208.native-wishes-compact-upcoming';
import { api } from './api.mjs?v=20261207.leaderboard-start';
import { currentRoute } from './routes.mjs?v=20261207.profile-url-reload';
import { readLeyraWishSnapshot } from './wish-paimon-export.mjs?v=20261205.leyra-wish-export';
import { assignPaimonUids, readPaimonExport } from './wish-paimon.mjs?v=20261208.native-wishes-compact-upcoming';
import { wishItems } from './wish-items.mjs?v=20261205.wish-item-ids';

const requestAchievements = (operation, data) => api('achievements',{operation,...data});


export function backupSettings() {
  return `<div class="settings-data-grid"><section class="settings-card settings-backup-card" data-leyra-backup aria-labelledby="leyra-backup-heading">
    <div class="settings-card-heading"><span class="settings-card-icon">${icon('download',20)}</span>
      <div><h3 id="leyra-backup-heading">Data backup</h3><p>Save your Wishes, My Collection and checked Achievements in a single JSON file. Importing shows a preview first.</p></div>
      <span class="settings-state">JSON</span>
    </div>
    <div class="actions settings-backup-actions">
      <button type="button" class="button primary" data-leyra-export>${icon('download',17)} Export JSON</button>
      <button type="button" class="button" data-leyra-import>${icon('share',17)} Import JSON</button>
      <input type="file" accept=".json,application/json" hidden data-leyra-file>
    </div>
    ${driveClientId ? `<details data-drive-backup><summary>Google Drive backup</summary>
      <p data-drive-intro>Connect your Google account to save backups to your own Drive. Available to approved Google test accounts.</p>
      <section class="drive-sync-overview" aria-label="Google Drive backup status">
        <p><strong class="drive-sync-badge" data-drive-state="disconnected" data-drive-status-label role="status">Not connected</strong><strong hidden data-drive-account-row data-drive-account></strong></p>
        <p data-drive-last-row hidden><span>Last sync</span><time data-drive-last-sync>Not yet</time></p>
        <p data-drive-sync-status class="drive-sync-detail"></p>
      </section>
      <div class="actions">
        <button type="button" class="button primary" data-drive-connect>Connect Google Drive</button>
        <button type="button" class="button primary" data-drive-save hidden>Sync now</button>
        <button type="button" class="button primary" data-drive-review hidden>Resolve sync difference</button>
        <button type="button" class="button" data-drive-disconnect hidden>Disconnect</button>
      </div>
      <label class="drive-auto-control" data-drive-auto-controls hidden><input type="checkbox" data-drive-auto> Auto-sync while this tab is open (up to every 5 min)</label>
      <details class="drive-previous" data-drive-previous hidden>
        <summary>Restore a previous backup</summary>
        <div class="actions">
          <label>Backup <select data-drive-choices></select></label>
          <button type="button" class="button" data-drive-restore>Preview backup</button>
        </div>
      </details>
    </details>
    <dialog class="collection-dialog" aria-labelledby="drive-choice-heading" data-drive-choice>
      <h2 id="drive-choice-heading">Your backups differ</h2>
      <p>Which data do you want to use? Nothing has been replaced.</p>
      <div class="drive-choice-options">
        <section>
          <h3>From Google Drive</h3><p data-drive-choice-remote></p>
          <p>Add missing progress to this browser without replacing what’s already here.</p>
          <button type="button" class="button primary" data-drive-use-remote>Preview what will be added</button>
        </section>
        <section>
          <h3>From this browser</h3><p data-drive-choice-local></p>
          <p>Save this browser’s progress as a new Drive backup. Older backups are kept.</p>
          <button type="button" class="button" data-drive-use-local>Save this browser’s data</button>
        </section>
      </div>
      <p role="status" data-drive-choice-status></p>
      <button type="button" class="button" data-drive-choice-cancel>Decide later</button>
    </dialog>` : '<p class="muted" data-drive-unconfigured>Google Drive is not configured for this Dev site. JSON backup is available here.</p>'}
    <p role="status" data-leyra-backup-status></p>
    <dialog class="collection-dialog" aria-labelledby="leyra-restore-heading" data-leyra-restore>
      <h2 id="leyra-restore-heading">Review backup</h2>
      <p>New data is added. Existing collection entries stay unchanged, and wish duplicates are skipped.</p>
      <ul data-leyra-backup-preview></ul>
      <p role="status" data-leyra-restore-status></p>
      <div class="actions">
        <button type="button" class="button" data-leyra-cancel>Cancel</button>
        <button type="button" class="button primary" data-leyra-apply>Add to this browser</button>
      </div>
    </dialog>
  </section>
  <section class="settings-card settings-backup-scope" aria-labelledby="leyra-backup-scope-title">
    <div class="settings-card-heading"><span class="settings-card-icon">${icon('shield',20)}</span>
      <div><h3 id="leyra-backup-scope-title">What’s in the file?</h3><p>Your progress, in one file.</p></div>
    </div>
    <ul class="settings-backup-items">
      <li>${icon('star',16)} Wish Counter</li><li>${icon('builds',16)} My Collection</li>
      <li>${icon('nav-medal',16)} Achievements</li><li>${icon('bookmark',16)} Showcase and Calculator favorites</li>
    </ul>
    <p>Keep this file private: it may contain Genshin UIDs. It never includes logins. A JSON export also includes achievement progress for your linked Genshin profiles when you’re signed in. To restore linked progress, sign in with the Leyra account that owns those links. Google Drive backs up browser data.</p>
  </section></div>`;
}
const filename = backup => 'Leyra-Backup-' + backup.createdAt.replace(/[:.]/g,'-') + '.json';
let driveConnection;
const manualCooldownKey = 'leyra.drive.manual-cooldown.v1';
let manualCooldownUntil = 0;
function manualRemaining() {
  let stored = 0;
  try { stored = Number(localStorage.getItem(manualCooldownKey)) || 0; } catch { /* Storage can be unavailable. */ }
  return Math.max(0,Math.ceil((Math.max(manualCooldownUntil,stored) - Date.now())/1000));
}
function beginManualCooldown() {
  manualCooldownUntil = Date.now() + manualSyncCooldown;
  try { localStorage.setItem(manualCooldownKey,String(manualCooldownUntil)); } catch { /* Keep the tab-local cooldown. */ }
}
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
function startDriveConnection(session, oauth, getOwner, autoAllowed) {
  closeDriveConnection();
  const owner = getOwner();
  lastDriveNotice = '';
  const abort = new AbortController();
  const valid = () => !abort.signal.aborted && getOwner() === owner && session.expires > Date.now();
  const files = connectDriveFiles(session,(url,options)=>{
    if (!valid()) throw Object.assign(new Error('Reconnect Google Drive for this session.'),{code:'drive-expired'});
    return fetch(url,{...options,signal:abort.signal});
  });
  const state = {session,oauth,owner,abort,valid,files,enabled:false,autoAllowed,maskedAccount:'',manualChoice:null,lastSyncedAt:null,info:{state:'off',message:''},timer:null};
  state.sync = createDriveSync({
    valid,
    readLocal:async ()=>{
      const {document} = await loadWishes();
      if (!valid()) throw Object.assign(new Error('Reconnect Google Drive for this session.'),{code:'drive-expired'});
      const backup = makeBackup(localStorage,document,owner);
      if (new Blob([JSON.stringify(backup)]).size > backupMaxBytes) throw new Error('This backup exceeds 48 MiB.');
      return {backup,fingerprint:await driveFingerprint(backup)};
    },
    latest:async () => (await files.list())[0],
    upload:(backup,fingerprint)=>files.save(backup,filename(backup),{fingerprint,automatic:true}),
    publish:info=>{
      if (driveConnection !== state) return;
      if (info.state === 'reconnect') {
        state.enabled = false;
        abort.abort();
        clearInterval(state.timer);
      }
      if (Number.isFinite(info.syncedAt)) state.lastSyncedAt = info.syncedAt;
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

export function connectBackupSettings(root, { getOwner = () => undefined, getDriveRole = () => null, linkedAccounts = async () => [] } = {}) {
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
    finally { busy = button.disabled = false; if (driveConnection) window.dispatchEvent(new Event('leyra:drive-status')); }
  }
  async function snapshot(includeLinkedAchievements = false) {
    const owner = getOwner();
    const {document} = await loadWishes();
    if (!active() || getOwner() !== owner) throw new Error('The active settings page or account changed. Try again.');
    const current = () => active() && getOwner() === owner;
    let linked = [];
    if (owner && includeLinkedAchievements) {
      const links = await linkedAccounts(current) ?? [];
      if (!current()) throw new Error('The active settings page or account changed. Try again.');
      linked = await Promise.all(links.filter(link => !link.banned && !link.removed).map(async ({id:profile}) => {
        const {completed} = await requestAchievements('read',{profile});
        if (!Array.isArray(completed)) throw new Error('Could not read linked achievement progress. Try again.');
        return {profile,completed};
      }));
    }
    if (!current()) throw new Error('The active settings page or account changed. Try again.');
    return makeBackup(localStorage,document,owner,linked);
  }
  async function preview(value, reviewed, sourceDialog) {
    const backup = parseBackup(value);
    const owner = getOwner();
    const wishes = await loadWishes();
    let links = [];
    const achievementRows = backup.data.achievements.linked ?? [];
    if (owner && (backup.data.collection.linked.length || achievementRows.length)) {
      links = await linkedAccounts(active) ?? [];
    }
    if (!active() || getOwner() !== owner) return;
    const current = () => active() && getOwner() === owner;
    const remote = await planLinkedAchievements(achievementRows,links.filter(link => !link.banned && !link.removed).map(link => link.id),requestAchievements,current);
    if (!current()) return;
    plan = planBackup(backup,localStorage,wishes,{owner,linkedProfiles:links.map(link => link.id)});
    plan.remote = remote;
    planOwner = owner;
    reviewedDrive = reviewed;
    const labels = getPlanLines(plan.summary);
    for (const row of plan.wishPreview) labels.push(`UID ${row.uid}: ${row.added} new wishes, ${row.duplicates} already saved`);
    if (plan.wishPreview.some(row => row.unmatchedOverlap))
      labels.push('Some overlapping Paimon.moe wishes were kept because they could not be matched reliably. Totals may include duplicates.');
    if (remote.count) labels.push(`${remote.count} new achievement completions for linked Genshin profiles`);
    if (remote.skipped) labels.push(`${remote.skipped} linked achievement profiles skipped. Sign in to the account that owns those links.`);
    const rows = labels.map(label => {
      const row = document.createElement('li');
      row.textContent = label;
      return row;
    });
    get('[data-leyra-backup-preview]').replaceChildren(...rows);
    restoreStatus.textContent = '';
    const noChanges = !plan.writes.size && !plan.wishesChanged && !remote.count;
    apply.disabled = noChanges && !reviewed;
    apply.textContent = noChanges && reviewed ? 'Keep this browser’s data' : 'Add to this browser';
    if (noChanges) restoreStatus.textContent = 'There is nothing new to restore.';
    if (sourceDialog?.open) sourceDialog.close();
    if (!dialog.open) dialog.showModal();
    cancel.focus();
  }
  const exportButton = get('[data-leyra-export]');
  exportButton.onclick = () => void run(exportButton,async () => {
    download(await snapshot(true));
    status.textContent = 'Backup download started.';
  });
  const importButton = get('[data-leyra-import]');
  importButton.onclick = () => file.click();
  const intent = new URLSearchParams(currentRoute().split('?')[1]).get('action');
  if (intent === 'import' || intent === 'export') {
    (intent === 'import' ? importButton : exportButton).focus();
  }
  file.onchange = () => {
    const selected = file.files[0]; file.value = '';
    if (!selected) return;
    void run(importButton,async () => {
      if (selected.size > backupMaxBytes) throw new Error('Choose a JSON backup up to 48 MiB.');
      let backup;
      try { backup = JSON.parse((await selected.text()).replace(/^\uFEFF/,'')); }
      catch { throw new Error('This is not a valid JSON file.'); }
      const owner = getOwner();
      let source = backup;
      if (!source?.format && !Array.isArray(source?.wishes)) {
        const original = await readLeyraWishSnapshot(source);
        const paimon = original ? null : readPaimonExport(source,wishItems);
        if (paimon?.some(account => !account.uid))
          throw new Error('This Paimon.moe file needs a UID. Open Wish Counter → Import to assign it.');
        source = original ?? (paimon ? assignPaimonUids(paimon,[]) : source);
      }
      if (!active() || getOwner() !== owner) throw new Error('The active settings page or account changed. Try again.');
      await preview(importBackupJson(source,owner));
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
      try {
        await restoreLinkedAchievements(plan.remote.changes,requestAchievements,() => active() && getOwner() === planOwner);
      } catch {
        dialog.close();
        status.textContent = 'Browser data was restored. Some linked achievements could not be saved. Reopen the same backup to retry.';
        return;
      }
      if (reviewedDrive && driveConnection === reviewedDrive.connection && driveConnection.valid()) {
        const current = driveConnection;
        if (current.manualChoice?.id === reviewedDrive.id) {
          current.manualChoice = null;
          beginManualCooldown();
        }
        current.lastSyncedAt = Date.now();
        current.sync.accept(reviewedDrive.id);
        window.dispatchEvent(new Event('leyra:drive-status'));
        if (current.enabled) void current.sync.tick();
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
  const previous = get('[data-drive-previous]');
  const intro = get('[data-drive-intro]');
  const lastRow = get('[data-drive-last-row]');
  const auto = get('[data-drive-auto]');
  const autoControls = get('[data-drive-auto-controls]');
  const syncStatus = get('[data-drive-sync-status]');
  const syncLabel = get('[data-drive-status-label]');
  const lastSync = get('[data-drive-last-sync]');
  const driveAccountRow = get('[data-drive-account-row]');
  const driveAccount = get('[data-drive-account]');
  const localTime = new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});
  const labels = {off:'Connected',ready:'Waiting',syncing:'Syncing…',synced:'Synced',review:'Review needed',limited:'Retry scheduled',reconnect:'Reconnect',disconnected:'Not connected'};
  const review = get('[data-drive-review]');
  const choice = get('[data-drive-choice]');
  const chooseLocal = get('[data-drive-use-local]');
  const chooseRemote = get('[data-drive-use-remote]');
  const choiceStatus = get('[data-drive-choice-status]');
  let choiceBusy = false;
  let oauth, driveFiles = [];
  const role = Promise.resolve().then(getDriveRole).catch(()=>null);
  const connection = () => driveConnection?.owner === getOwner() ? driveConnection : undefined;
  function paintDrive() {
    const current = connection(), connected = Boolean(current?.valid());
    connect.hidden = connected;
    driveAccountRow.hidden = !connected || !current.maskedAccount;
    if (driveAccount.textContent !== (connected ? current.maskedAccount : '')) driveAccount.textContent = connected ? current.maskedAccount : '';
    intro.hidden = connected;
    disconnect.hidden = !connected;
    autoControls.hidden = !connected || !current?.autoAllowed;
    previous.hidden = !connected || !driveFiles.length;
    lastRow.hidden = !connected || !Number.isFinite(current?.lastSyncedAt);
    const candidate = current?.manualChoice ?? current?.info.file;
    review.hidden = !connected || !candidate;
    save.hidden = !connected || Boolean(candidate);
    auto.checked = connected && current.enabled;
    const remaining = manualRemaining();
    save.disabled = busy || choiceBusy || remaining > 0;
    const syncLabelText = remaining ? 'Sync now · ' + Math.floor(remaining/60) + ':' + String(remaining%60).padStart(2,'0') : 'Sync now';
    if (save.textContent !== syncLabelText) save.textContent = syncLabelText;
    const syncState = connected ? (candidate ? 'review' : current.info.state) : current?.info.state === 'reconnect' ? 'reconnect' : 'disconnected';
    if (syncLabel.dataset.driveState !== syncState) {
      syncLabel.dataset.driveState = syncState;
      syncLabel.textContent = labels[syncState];
    }
    if (Number.isFinite(current?.lastSyncedAt)) {
      const date = new Date(current.lastSyncedAt);
      lastSync.dateTime = date.toISOString();
      lastSync.textContent = localTime.format(date);
    } else {
      lastSync.removeAttribute('datetime');
      lastSync.textContent = 'Not yet';
    }
    const message = current?.manualChoice ? 'This browser and Drive have different data. Choose which to use.' : (current?.info.message ?? lastDriveNotice ?? '');
    if (syncStatus.textContent !== message) syncStatus.textContent = message;
  }
  async function refreshList(current = connection()) {
    if (!current?.valid()) return;
    const listed = await current.files.list();
    if (!active() || connection() !== current) return;
    driveFiles = listed;
    const options = driveFiles.map((file,index) => {
      const stamp = Date.parse(file.createdTime);
      const label = Number.isFinite(stamp) ? localTime.format(stamp) : file.name;
      return new Option(index === 0 ? 'Latest · ' + label : label,file.id);
    });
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
  const cooldownTimer = setInterval(paintDrive,1000);
  const lifecycle = new MutationObserver(()=>{
    if (!active()) {
      lifecycle.disconnect();
      clearInterval(cooldownTimer);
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
      const autoAllowed = usesDriveAutoSync(await role);
      if (!active() || getOwner() !== owner) { oauth.revoke(session.token,()=>{}); return; }
      const current = startDriveConnection(session,oauth,getOwner,autoAllowed);
      void current.files.maskedAccount().then(masked=>{
        if (driveConnection !== current || !current.valid()) return;
        current.maskedAccount = masked;
        window.dispatchEvent(new Event('leyra:drive-status'));
      }).catch(()=>{});
      if (autoAllowed) { current.enabled = true; current.sync.start(); }
      paintDrive();
      await refreshList(current);
      if (current.enabled) void current.sync.tick();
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
    if (!current?.valid() || !current.autoAllowed) return;
    current.enabled = auto.checked;
    if (current.enabled) {
      current.sync.start();
      void current.sync.tick();
    } else current.sync.stop();
    paintDrive();
  };
  const candidate = current => current?.manualChoice ?? current?.info.file;
  function showChoice(current) {
    const remote = candidate(current);
    if (!remote || !active()) return;
    const stamp = Date.parse(remote.createdTime);
    get('[data-drive-choice-remote]').textContent = Number.isFinite(stamp)
      ? 'Last backed up ' + localTime.format(stamp) : 'Latest backup';
    choiceStatus.textContent = '';
    const localSummary = get('[data-drive-choice-local]');
    localSummary.textContent = 'Current data on this device';
    void snapshot().then(data=>{
      if (!choice.open || !active() || connection() !== current || candidate(current)?.id !== remote.id) return;
      const wishes = data.data.wishes.accounts.reduce((count,account)=>count+account.pulls.length,0);
      const plain = new Intl.NumberFormat();
      localSummary.textContent = `${plain.format(wishes)} wishes saved on this browser`;
    }).catch(()=>{});
    if (!choice.open) choice.showModal();
  }
  async function manualUpload(current, data, fingerprint) {
    const uploaded = await current.files.save(data,filename(data),{fingerprint});
    if (!uploaded?.id) throw new Error('Google Drive did not confirm the upload.');
    current.manualChoice = null;
    current.lastSyncedAt = Date.now();
    status.textContent = 'Backup saved to My Drive → leyra.org → Backups.';
    paintDrive();
    try { await refreshList(current); } catch { /* The upload still succeeded. */ }
  }
  async function localData() {
    const data = await snapshot();
    if (new Blob([JSON.stringify(data)]).size > backupMaxBytes) throw new Error('This backup exceeds 48 MiB.');
    return {data,fingerprint:await driveFingerprint(data)};
  }
  save.onclick = () => void run(save,async () => {
    const current = connection();
    if (!current?.valid()) throw new Error('Reconnect Google Drive.');
    if (candidate(current)) { showChoice(current); return; }
    if (manualRemaining()) return;
    beginManualCooldown();
    const {data,fingerprint} = await localData();
    const [remote] = await current.files.list();
    if (!active() || connection() !== current) return;
    const decision = driveSyncDecision(remote,fingerprint);
    if (decision === 'review') {
      current.manualChoice = remote;
      paintDrive(); showChoice(current);
    } else if (decision === 'current') {
      current.lastSyncedAt = Date.now();
      status.textContent = 'Local data and Google Drive already match.';
    } else await manualUpload(current,data,fingerprint);
  });
  async function runChoice(work) {
    if (choiceBusy) return;
    choiceBusy = chooseLocal.disabled = chooseRemote.disabled = true;
    try { await work(); }
    catch (error) { message(choiceStatus,error); }
    finally { choiceBusy = chooseLocal.disabled = chooseRemote.disabled = false; paintDrive(); }
  }
  get('[data-drive-choice-cancel]').onclick = () => { if (!choiceBusy) choice.close(); };
  choice.addEventListener('cancel',event=>{ if (choiceBusy) event.preventDefault(); });
  chooseLocal.onclick = () => void runChoice(async () => {
    const current = connection(), picked = candidate(current);
    if (!current?.valid() || !picked?.id) return;
    if (current.sync.keepLocal(picked.id)) {
      current.manualChoice = null;
      choice.close();
      if (current.enabled) void current.sync.tick();
      status.textContent = 'Local data selected for the next auto-sync. Previous Drive backups are kept.';
      return;
    }
    const {data,fingerprint} = await localData();
    const [latest] = await current.files.list();
    if (!active() || connection() !== current) return;
    const decision = driveSyncDecision(latest,fingerprint,picked.id);
    if (decision === 'review') {
      current.manualChoice = latest;
      showChoice(current);
      choiceStatus.textContent = 'The Drive backup changed. Review the latest version before choosing.';
      return;
    }
    beginManualCooldown();
    if (decision === 'current') {
      current.manualChoice = null;
      current.lastSyncedAt = Date.now();
      status.textContent = 'Local data and Google Drive already match.';
    } else await manualUpload(current,data,fingerprint);
    choice.close();
  });
  chooseRemote.onclick = () => void runChoice(async () => {
    const current = connection(), picked = candidate(current);
    if (!current?.valid() || !picked?.id) return;
    const data = await current.files.download(picked,backupMaxBytes);
    if (!active() || connection() !== current) return;
    // Keep the choice dialog open if preparing the restore fails.
    await preview(data,{connection:current,id:picked.id},choice);
  });
  restore.onclick = () => void run(restore,async () => {
    const current = connection();
    if (!current?.valid()) throw new Error('Reconnect Google Drive.');
    const selected = driveFiles.find(f => f.id === choices.value);
    const data = await current.files.download(selected,backupMaxBytes);
    await preview(data,candidate(current)?.id === selected.id ? {connection:current,id:selected.id} : undefined);
  });
  review.onclick = () => { const current = connection(); if (current?.valid()) showChoice(current); };
}
