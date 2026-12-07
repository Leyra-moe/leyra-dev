# Optional Google Drive backups
Leyra's JSON backup works without Google or a Leyra login. Drive is optional. Saving manually always remains available. Users can also
opt in to auto-sync for the current connected tab; it does not persist Google
credentials or run with the browser closed. It checks for changes and does not
upload unchanged data. Auto-uploads are at least two minutes apart.
The browser uploads directly to Google after the user clicks **Save to Drive**.
Restoring always shows Leyra's regular import preview before it writes anything.
On the first save, Leyra creates **My Drive → leyra.org → Backups**. On later saves it reuses
its own folders and creates a new dated JSON without overwriting existing files.
Auto-sync writes dated snapshots too. If a different automated snapshot appears
from another device, the tab pauses and asks the user to review before resuming.
Remote data never silently overwrites local data. Drive throttling keeps local data
intact and retries with backoff. Older backups outside that folder remain where they are and can still be restored.

## Enable on Dev
1. In a Google Cloud project you control, enable **Google Drive API**.
2. Configure Google Auth Platform branding and audience. While the app is in
   Testing, add the Google accounts that should test it as test users.
3. Create an OAuth client of type **Web application**. Add
   `https://leyra-org.github.io` to **Authorized JavaScript origins** (no path).
4. Set `driveClientId` in `js/settings-backup-drive.mjs` to the public client ID
   ending in `.apps.googleusercontent.com`. Do not add a client secret or tokens.
   Bump the Drive module URL in `js/settings-backup.mjs` and refresh the
   module import chain through `index.html` when deploying this configuration.
5. On Dev, check **Settings → Data → Google Drive** using a test
   account: connect, save, find the dated file in My Drive → leyra.org → Backups, review that backup
   and disconnect. Leave Production's unrelated auth and hosting unchanged.

Leyra requests only `drive.file`; it lists backup files tagged by this app.
The access token is temporary and kept only in the open settings view, not
stored in Leyra, browser storage or the backup. **Disconnect** also asks
Google to revoke it. Users can delete their backups in Drive directly.

[OAuth setup](https://developers.google.com/workspace/drive/api/quickstart/js)
· [Google Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
