// Set this to the public Web application OAuth client ID to enable Drive for this site.
// Never put a Google client secret in the frontend.
export const driveClientId = globalThis.location?.origin === 'https://leyra.org'
  ? '328353452740-ofo5na1dk0n3i1l7vrcbo5gk56shvork.apps.googleusercontent.com'
  : '';
const scope = 'https://www.googleapis.com/auth/drive.file';
const api = 'https://www.googleapis.com/drive/v3/files';
const upload = 'https://www.googleapis.com/upload/drive/v3/files';
const tag = 'leyra-backup-v1';
const folderType = 'application/vnd.google-apps.folder';
const validId = id => typeof id === 'string' && /^[\w-]{1,200}$/.test(id);
let pendingSdk;
export function maskDriveEmail(value) {
  if (typeof value !== 'string') return '';
  const at = value.lastIndexOf('@');
  if (at < 1 || at === value.length-1) return '';
  const name = Array.from(value.slice(0,at));
  const domain = value.slice(at+1).toLowerCase() === 'gmail.com' ? 'gmail.com' : '…';
  return (name.length >= 2 ? name[0] : '') + '•••••' + (name.length >= 4 ? name.slice(-2).join('') : '') + '@' + domain;
}

export function loadDriveSignIn() {
  if (globalThis.google?.accounts?.oauth2) return Promise.resolve(globalThis.google.accounts.oauth2);
  if (!pendingSdk) pendingSdk = new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      const oauth = globalThis.google?.accounts?.oauth2;
      if (oauth) resolve(oauth); else reject(new Error('Google sign-in is unavailable.'));
    };
    script.onerror = () => { script.remove(); reject(new Error('Google sign-in did not load.')); };
    document.head.append(script);
  }).catch(error => { pendingSdk = undefined; throw error; });
  return pendingSdk;
}

export function authorizeDrive(oauth, clientId = driveClientId) {
  return new Promise((resolve,reject) => {
    if (!clientId) { reject(new Error('Google Drive is not configured for this site.')); return; }
    const client = oauth.initTokenClient({ client_id:clientId, scope, include_granted_scopes:false,
      callback:response => {
        if (response.error || !response.access_token || !oauth.hasGrantedAllScopes(response,scope)) {
          reject(new Error('Google Drive permission was not granted.'));
        } else resolve({ token:response.access_token, expires:Date.now() + Number(response.expires_in) * 1000 });
      },
      error_callback:() => reject(new Error('Google sign-in was closed or blocked.')),
    });
    client.requestAccessToken({prompt:'select_account'});
  });
}

export function connectDriveFiles(session, send = fetch) {
  async function request(url, options = {}) {
    if (!session.token || !Number.isFinite(session.expires) || session.expires <= Date.now()) {
      throw Object.assign(new Error('Your Drive session expired. Connect again.'), {code:'drive-expired'});
    }
    const response = await send(url, {...options, credentials:'omit', redirect:'error',
      headers:{...options.headers, Authorization:'Bearer ' + session.token}});
    if (!response.ok) {
      if (response.status === 401) throw Object.assign(new Error('Your Drive session expired. Connect again. Also keep a local JSON backup if needed.'), {code:'drive-expired'});
      const details = response.status === 403 ? await response.json().catch(() => null) : null;
      const reasons = Array.isArray(details?.error?.errors) ? details.error.errors.map(item => item?.reason) : [];
      if (response.status === 429 || details?.error?.status === 'RESOURCE_EXHAUSTED' ||
          reasons.some(r => ['userRateLimitExceeded','rateLimitExceeded','dailyLimitExceeded'].includes(r))) {
        const retryAfter = response.headers.get('Retry-After');
        const retryMs = !retryAfter ? 0 : /^\d+$/.test(retryAfter) ? Number(retryAfter)*1000 : Math.max(0,Date.parse(retryAfter)-Date.now()) || 0;
        throw Object.assign(new Error('Google Drive is busy. Your Leyra data is still saved in this browser.'), {code:'drive-throttled',retryMs});
      }
      throw new Error('Google Drive could not complete this request. Try again.');
    }
    return response;
  }
  async function findOrCreateFolder(parent, name, role) {
    const query = new URLSearchParams({
      q:`'${parent}' in parents and trashed = false and mimeType = '${folderType}' and appProperties has { key='leyraFolder' and value='${role}' }`,
      pageSize:'100', orderBy:'createdTime', fields:'nextPageToken,files(id)',
    });
    const pages = new Set();
    for (;;) {
      const {files, nextPageToken} = await (await request(api + '?' + query)).json();
      const existing = Array.isArray(files) && files.find(file => validId(file?.id));
      if (existing) return existing.id;
      if (!nextPageToken) break;
      if (pages.has(nextPageToken)) throw new Error('Google Drive could not finish finding the backup folder.');
      pages.add(nextPageToken);
      query.set('pageToken',nextPageToken);
    }
    const folder = await (await request(api + '?fields=id', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name,mimeType:folderType,parents:[parent],appProperties:{leyraFolder:role}}),
    })).json();
    if (!validId(folder?.id)) throw new Error('Google Drive did not return a valid backup folder.');
    return folder.id;
  }
  let folderFlight;
  function backupFolder() {
    if (!folderFlight) folderFlight = findOrCreateFolder('root','leyra.org','leyra-root-v1')
      .then(leyra => findOrCreateFolder(leyra,'Backups','leyra-backups-v1'))
      .finally(() => { folderFlight = undefined; });
    return folderFlight;
  }
  return {
    async maskedAccount() {
      const about = await (await request('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)')).json();
      return maskDriveEmail(about?.user?.emailAddress);
    },
    async list({ autoOnly = false } = {}) {
      const query = new URLSearchParams({ q:`trashed = false and appProperties has { key='leyraType' and value='${tag}' }${autoOnly ? " and appProperties has { key='leyraMode' and value='auto' }" : ''}`,
        pageSize:'30',orderBy:'createdTime desc',fields:'files(id,name,size,createdTime,appProperties)' });
      const {files} = await (await request(api + '?' + query)).json();
      return Array.isArray(files) ? files.filter(f => /^[\w-]{1,200}$/.test(f?.id ?? '') && typeof f.name === 'string') : [];
    },
    async save(backup, filename, { fingerprint, automatic = false } = {}) {
      const parent = await backupFolder();
      const body = new Blob([JSON.stringify(backup)],{type:'application/json'});
      const start = await request(upload + '?uploadType=resumable&fields=id,name', {
        method:'POST', headers:{'Content-Type':'application/json','X-Upload-Content-Type':'application/json',
          'X-Upload-Content-Length':String(body.size)},
        body:JSON.stringify({name:filename,mimeType:'application/json',parents:[parent],appProperties:{leyraType:tag,...(fingerprint ? {leyraMode:automatic ? 'auto' : 'manual',leyraFingerprint:fingerprint} : {})}}),
      });
      const location = start.headers.get('Location');
      const target = location && new URL(location, upload);
      if (!target || !['https://www.googleapis.com','https://content.googleapis.com'].includes(target.origin) ||
          target.username || target.password || target.pathname !== '/upload/drive/v3/files') {
        throw new Error('Google Drive did not return a valid upload address.');
      }
      return (await request(target.href,{method:'PUT',body,headers:{'Content-Type':'application/json'}})).json();
    },
    async download(file, maxBytes) {
      if (!/^[\w-]{1,200}$/.test(file?.id ?? '') || Number(file.size) > maxBytes) throw new Error('This backup is not valid or is too large.');
      const response = await request(api + '/' + encodeURIComponent(file.id) + '?alt=media');
      const reader = response.body.getReader();
      const parts = [];
      let size = 0;
      try {
        for (;;) {
          const {value,done} = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > maxBytes) throw new Error('This backup is too large.');
          parts.push(value);
        }
      } catch (error) {
        try { await reader.cancel(); } catch { /* Preserve original error. */ }
        throw error;
      }
      return JSON.parse(await new Blob(parts).text());
    }
  };
}
