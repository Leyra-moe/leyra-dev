export const syncCooldown = 5 * 60_000;
export const manualSyncCooldown = 2 * 60_000;
export const usesDriveAutoSync = role => ['supporter','developer','owner'].includes(String(role ?? '').trim().toLowerCase());
export function driveSyncDecision(remote, fingerprint, chosenRemoteId) {
  if (!remote?.id) return 'upload';
  if (remote.appProperties?.leyraFingerprint === fingerprint) return 'current';
  return remote.id === chosenRemoteId ? 'upload' : 'review';
}
const remotePoll = syncCooldown;
const retryCap = 30 * 60_000;

export async function driveFingerprint(backup) {
  const bytes = new TextEncoder().encode(JSON.stringify(backup.data));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return [...digest].map(n=>n.toString(16).padStart(2,'0')).join('');
}

// Each upload creates an immutable restore point. Never replace a remote file or apply it silently.
export function createDriveSync({ readLocal, latest, upload, publish = () => {}, now = Date.now, jitter = Math.random, valid = () => true }) {
  let state = 'off', lastFingerprint, lastRemote, conflict, nextLocal = 0, nextRemote = 0, retryAt = 0, failures = 0, running = false, enabled = false, generation = 0;
  const report = (next, message, file, syncedAt) => {
    if (state !== next || next === 'limited' || Number.isFinite(syncedAt)) publish({state:next,message,file,syncedAt});
    state = next;
  };
  return {
    start() {
      if (enabled) return;
      enabled = true; generation++; nextRemote = 0;
      if (conflict) report('review','A different backup is on Drive. Review it in Settings → Data before syncing. Nothing was overwritten.',conflict);
      else report('ready','Auto-sync is on for this tab.');
    },
    stop(message = 'Auto-sync is off. Your data stays saved in this browser.') {
      enabled = false; generation++; report('off',message);
    },
    accepts(id) { return Boolean(conflict && conflict.id === id); },
    accept(id) {
      if (!conflict || conflict.id !== id) return false;
      lastRemote = id; conflict = null; nextRemote = 0;
      report('ready','Drive backup reviewed. Auto-sync can continue.');
      return true;
    },
    keepLocal(id) {
      if (!this.accepts(id)) return false;
      lastFingerprint = undefined;
      return this.accept(id);
    },
    async tick() {
      if (!enabled || running || now() < retryAt || conflict) return;
      if (!valid()) { enabled = false; report('reconnect','Drive auto-sync paused. Reconnect in Settings → Data. Your data is still saved here.'); return; }
      if (now() < nextLocal && now() < nextRemote) return;
      running = true;
      const current = generation, live = () => enabled && generation === current && valid();
      try {
        const {backup,fingerprint} = await readLocal();
        if (!live()) return;
        const changed = fingerprint !== lastFingerprint;
        if (changed && now() < nextLocal && now() < nextRemote) return;
        if (!changed && now() < nextRemote) return;
        report('syncing','Checking Google Drive…');
        const remote = await latest();
        if (!live()) return;
        nextRemote = now() + remotePoll;
        const decision = driveSyncDecision(remote,fingerprint,lastRemote);
        if (decision === 'review') {
          conflict = remote;
          report('review','A different backup is on Drive. Review it in Settings → Data before syncing. Nothing was overwritten.',remote);
          return;
        }
        let syncedAt;
        if (decision === 'current') {
          if (remote.id !== lastRemote || lastFingerprint !== fingerprint) syncedAt = now();
          lastRemote = remote.id; lastFingerprint = fingerprint;
        } else if (changed && now() >= nextLocal) {
          const result = await upload(backup,fingerprint);
          if (!live()) return;
          if (!result?.id) throw new Error('Google Drive did not confirm the upload.');
          lastRemote = result.id; lastFingerprint = fingerprint; syncedAt = now(); nextLocal = syncedAt + syncCooldown;
        }
        failures = 0; retryAt = 0;
        if (lastFingerprint === fingerprint) report('synced','Drive sync is up to date.',undefined,syncedAt);
        else report('ready','Changes are queued for the next sync.');
      } catch (error) {
        if (generation !== current || !enabled) return;
        if (error?.code === 'drive-expired') {
          enabled = false;
          report('reconnect','Drive auto-sync paused. Reconnect in Settings → Data. Your data is still saved here.');
        } else {
          failures++;
          retryAt = now() + Math.max(error?.retryMs || 0, Math.min(retryCap,syncCooldown * 2 ** Math.min(failures-1,4))) + Math.floor(jitter()*30_000);
          report('limited',error?.code === 'drive-throttled'
            ? 'Google Drive is busy. Your data is saved in this browser. Leyra will retry automatically.'
            : 'Could not sync to Google Drive. Your data is saved in this browser. Leyra will retry automatically.');
        }
      } finally { running = false; }
    }
  };
}
