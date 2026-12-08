import { publicProfileBadges } from './profile-badges.mjs?v=20261208.custom-badges';
import { routeHref } from './routes.mjs?v=20261207.profile-url-reload';
import { bannerImageUrl } from './banner-image.mjs';
import { escapeText } from './views.mjs?v=20261208.showcase-archive';
import { publicUid } from './data.mjs?v=20261205.alpha-031';
import { regionLabel } from './regions.mjs';
import { gameAsset, gameImage, isGameAsset } from './game.mjs?v=20261207.tier-icons';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';
import { characterSelector } from './personal-card.mjs?v=20261208.showcase-archive';
import { connectSelector, currentFilter, paintCharacters } from './saved-builds.mjs?v=20261208.showcase-archive';
import { connectLeyraProfileBuildPreview } from './leyra-profile-build-preview.mjs?v=20261208.leyra-profile-showcase';

import { showcaseEndgame } from './showcase-endgame.mjs?v=20261205.showcase-demo-shelves';

const imagePattern = /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/;
const discordAvatar = /^https:\/\/cdn\.discordapp\.com\/(?:avatars\/\d+\/[a-z0-9_]+|embed\/avatars\/\d+)\.(?:png|webp|jpe?g|gif)$/i;
const memberMonth = value => /^\d{4}-(0[1-9]|1[0-2])$/.test(value ?? '')
  ? new Intl.DateTimeFormat('en-GB', { month:'long', year:'numeric', timeZone:'UTC' }).format(new Date(`${value}-01T00:00:00Z`))
  : '';

const bannerSource = value => bannerImageUrl(value) ?? (imagePattern.test(value ?? '') ? value : null);

function art(source, className) {
  return isGameAsset(source) || imagePattern.test(source ?? '') || (className === 'user-cover-art' && bannerImageUrl(source))
    ? `<img class="${className}" data-fallback src="${escapeText(gameImage(source))}" alt="" referrerpolicy="no-referrer">`
    : `<span class="${className} image-placeholder">${icon('star')}</span>`;
}


// Main account rank and Beta membership are independent. Only a server boolean
// can grant the Beta badge; never interpret an arbitrary profile string as a role.
export function accountBadges({role, betaTester} = {}) {
  const rank = ['Owner', 'Developer', 'Supporter'].includes(role) ? role : 'Member';
  const glyph = {Owner:'shield', Developer:'shield', Supporter:'heart', Member:'users'}[rank];
  return `<span class="leyra-profile-chip leyra-profile-chip--role leyra-badge--${rank.toLowerCase()}">${icon(glyph, 12)}${rank}</span>` +
    (betaTester === true ? `<span class="leyra-profile-chip leyra-badge--beta" title="Leyra Beta member">${icon('star', 12)}Beta</span>` : '');
}

export function userProfile(profile, discordName) {
  const { displayName, bio, isOwner, memberSince } = profile;
  const since = memberMonth(memberSince);
  const accounts = [...(profile.accounts ?? [])].sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)));
  const banner = bannerSource(profile.banner);
  const showAccounts = (profile.showAccounts || isOwner) && accounts.length;
  const showcaseAccount = showAccounts ? accounts.find(account => account.primary) ?? accounts[0] : null;
  return `<section class="user-profile leyra-profile">
    <header class="panel leyra-profile-hero">
      <div class="leyra-profile-banner${banner ? '' : ' leyra-profile-banner--empty'}">${banner ? art(banner, 'user-cover-art') : ''}</div>
      <div class="leyra-profile-main">
        <div class="leyra-profile-avatar"><span class="leyra-profile-ring">${art(profile.avatar, 'user-profile-avatar')}</span></div>
        <div class="leyra-profile-name">
          <p class="leyra-profile-kicker">Leyra Profile</p>
          <h1>${escapeText(displayName)}</h1>
          <div class="leyra-profile-badges">
            ${accountBadges(profile)}
            ${publicProfileBadges(profile.badges)}
            ${profile.showAccounts && accounts.length ? '<span class="leyra-profile-chip leyra-profile-chip--verified">✓ Verified</span>' : ''}
            ${isOwner && !profile.public ? `<span class="leyra-profile-chip">${icon('eye', 12)}Not publicly listed</span>` : ''}
          </div>
          <p class="leyra-profile-meta">${[isOwner && discordName ? `<span>${icon('discord', 14)}${escapeText(discordName)}</span>` : '', since ? `<span>${icon('clock', 14)}Member since ${escapeText(since)}</span>` : ''].filter(Boolean).join('')}</p>
        </div>
        <div class="leyra-profile-actions">
          ${isOwner ? '<a class="button" href="#settings/account?section=profile">Edit profile</a>' : ''}
          ${profile.public ? '<button class="button primary" id="share-profile" type="button">Share</button>' : ''}
        </div>
      </div>
      ${bio ? `<p class="user-bio leyra-profile-bio">${escapeText(bio)}</p>` : ''}
      <p id="user-share-status" role="status"></p>
    </header>
    ${showAccounts ? `<section class="leyra-profile-section leyra-profile-accounts-panel" aria-labelledby="profile-accounts-title">
      <div class="leyra-profile-section-heading">
        <h2 id="profile-accounts-title">${accounts.length===1 ? 'Genshin Account' : 'Genshin Accounts'}</h2>
        ${isOwner && !profile.showAccounts ? '<span class="leyra-profile-chip">Hidden from visitors</span>' : ''}
      </div>
      <ul class="leyra-genshin-accounts">${accounts.map(account => `<li data-account-id="${escapeText(account.id)}">
        <a class="leyra-genshin-card" href="#players/${encodeURIComponent(account.id)}">
          ${isGameAsset(account.namecard) ? art(account.namecard, 'leyra-genshin-namecard') : ''}
          <div class="leyra-genshin-top">
            ${art(account.avatar, 'leyra-genshin-avatar')}
            <div class="leyra-genshin-name"><strong>${escapeText(account.name)}</strong>${account.primary ? '<span class="leyra-profile-chip leyra-main-chip">Main</span>' : ''}</div>
            <span class="leyra-genshin-open" aria-hidden="true">→</span>
          </div>
          <dl class="leyra-genshin-stats">
            <div><dt>UID</dt><dd>${publicUid(account.uid)}</dd></div>
            <div><dt>Region</dt><dd>${escapeText(regionLabel(account.region))}</dd></div>
            ${account.rank != null ? `<div><dt><abbr title="Adventure Rank">AR</abbr></dt><dd>${escapeText(account.rank)}</dd></div>` : ''}
          </dl>
          <div class="leyra-genshin-profile-metrics" data-genshin-profile-metrics aria-busy="true">${profileStatsSkeleton()}</div>
        </a>${isOwner && accounts.length > 1 && !account.primary ? `<button class="leyra-main-button" type="button" data-set-main="${escapeText(account.id)}">${icon('star', 13)}Set as main account</button>` : ''}</li>`).join('')}</ul>
      ${isOwner && accounts.length > 1 ? '<p class="leyra-main-status" role="status"></p>' : ''}
    </section>` : ''}
    ${!accounts.length && isOwner ? `<section class="leyra-profile-section leyra-profile-accounts-panel" aria-labelledby="profile-accounts-title">
      <div class="leyra-profile-section-heading"><h2 id="profile-accounts-title">Genshin Account</h2>
        <span class="leyra-profile-chip">Preview · only you see this</span></div>
      <div class="leyra-genshin-accounts"><div class="leyra-genshin-card leyra-genshin-card--preview">
        <div class="leyra-genshin-top">
          <span class="leyra-genshin-avatar leyra-genshin-avatar--empty" aria-hidden="true">${icon('users')}</span>
          <div class="leyra-genshin-name"><strong>Your Genshin account</strong><span class="leyra-profile-chip">Not linked</span></div>
        </div>
        <dl class="leyra-genshin-stats" aria-hidden="true">
          <div><dt>UID</dt><dd>•••••••••</dd></div>
          <div><dt>Region</dt><dd>—</dd></div>
          <div><dt>AR</dt><dd>—</dd></div>
        </dl>
        <div class="leyra-genshin-preview-cta">
          <p>Link your UID to show your account, region and Adventure Rank here.</p>
          <a class="button primary" href="#settings/linked">Link UID</a>
        </div>
      </div></div>
    </section>` : ''}
    ${showcaseAccount ? `<section id="profile-character-builds" class="leyra-profile-section leyra-profile-showcase" data-profile-showcase="${escapeText(showcaseAccount.id)}" aria-labelledby="profile-showcase-title">
      <div class="leyra-profile-section-heading"><h2 id="profile-showcase-title">Genshin Showcase</h2>
        <a class="button leyra-profile-showcase-link" data-profile-showcase-link href="#players/${encodeURIComponent(showcaseAccount.id)}">Open full Showcase <span aria-hidden="true">↗</span></a>
      </div>
      ${accounts.length > 1 ? `<div class="leyra-overview-tabs" role="tablist" aria-label="Genshin account">${accounts.map(account =>
        `<button type="button" role="tab" data-overview-tab="${escapeText(account.id)}" aria-selected="${account === showcaseAccount}" tabindex="${account === showcaseAccount ? 0 : -1}">${art(account.avatar, 'leyra-overview-tab-avatar')}<span>${escapeText(account.name)}</span></button>`).join('')}</div>` : ''}
      <div class="leyra-profile-showcase-content" data-profile-showcase-body aria-busy="true">${showcaseLoading()}</div>
    </section>` : ''}
  </section>`;
}

const count = new Intl.NumberFormat('en-GB');
const tile = (iconMarkup, label, value, extra = '') => `<div class="leyra-overview-tile${extra}"><span class="leyra-overview-icon" aria-hidden="true">${iconMarkup}</span>
  <span><small>${label}</small><strong>${escapeText(value)}</strong></span></div>`;

export function profileShowcaseStats(player) {
  const stats = player.stats ?? {};
  const numbers = [
    ['<b>WL</b>', 'World Level', stats.worldLevel],
    ['<img src="assets/icons/profile/Icon_Profile_Achievement.webp" alt="" width="26" height="26">', 'Achievements', stats.achievements],
    ['<img src="assets/icons/profile/Icon_Profile_Friendship_Level.webp" alt="" width="26" height="26">', 'Friendship', stats.maxFriendship],
  ].map(([mark, label, value]) => Number.isFinite(value) ? tile(mark, label, count.format(value)) : tile(mark, label, '—', ' is-empty'));
  const endgame = showcaseEndgame(stats).map(({ label, icon: art, value, badge }) =>
    tile(`<img src="${escapeText(badge ?? 'assets/event-art/' + art)}" alt="" width="26" height="26" referrerpolicy="no-referrer">`, label, value || '—', value ? '' : ' is-empty'));
  return `<div class="leyra-overview-stats" role="group" aria-label="Genshin account stats">${[...numbers, ...endgame].join('')}</div>`;
}

function profileStatsSkeleton() {
  return `<div class="leyra-overview-stats skeleton-shell" aria-hidden="true">${'<div class="leyra-overview-tile skeleton-shape"></div>'.repeat(6)}</div>`;
}

function showcaseLoading() {
  return `<div class="profile-character-strip skeleton-shell" aria-hidden="true">
    <div class="character-selector">${Array.from({length:6},()=>'<span class="portrait-choice"><span class="leyra-profile-portrait-placeholder skeleton-shape"></span></span>').join('')}</div></div>`;
}

export function profileShowcaseBuilds(player) {
  return (player.showcase ?? []).filter(build => (build?.current === true || build?.current === false) &&
    !build.archivePrivate && /^b-[a-f0-9]{32}$/.test(build.id ?? ''));
}

function profileShowcaseMarkup(builds) {
  if (!builds.length) return '<p class="leyra-profile-showcase-empty">No public builds for this Genshin account yet.</p>';
  return `<div class="leyra-profile-showcase-filter"><label class="current-builds-toggle"><input type="checkbox" data-current-builds> In-game Showcase Only</label></div>
    <div class="profile-character-strip"><nav class="character-selector" aria-label="Showcase characters">${characterSelector(builds)}</nav></div>
    <p class="leyra-profile-showcase-empty" data-profile-build-status role="status" hidden></p>
    <div data-profile-build-preview></div>`;
}

export function connectProfileShowcase(root, api, active) {
  const section = root.querySelector('[data-profile-showcase]');
  if (!section) return;
  const body = section.querySelector('[data-profile-showcase-body]');
  const fullShowcase = section.querySelector('[data-profile-showcase-link]');
  const tabs = [...section.querySelectorAll('[data-overview-tab]')];
  const headers = new Map([...root.querySelectorAll('.leyra-profile-accounts-panel [data-account-id]')]
    .map(item => [item.dataset.accountId, item.querySelector('[data-genshin-profile-metrics]')]));
  const requests = new Map();
  function readProfile(id) {
    if (requests.has(id)) return requests.get(id);
    const header = headers.get(id);
    header?.setAttribute('aria-busy', 'true');
    const pageIsCurrent = () => active() && Boolean(header?.isConnected);
    const pending = Promise.resolve().then(() => api('profile', { id })).then(player => {
      if (!player || player.id !== id) throw new Error('Public Showcase unavailable');
      if (pageIsCurrent()) header.innerHTML = profileShowcaseStats(player);
      return player;
    }).catch(error => {
      requests.delete(id);
      if (pageIsCurrent()) header.innerHTML = '<small class="leyra-profile-stats-unavailable">Genshin stats unavailable.</small>';
      throw error;
    }).finally(() => {
      if (pageIsCurrent()) header.removeAttribute('aria-busy');
    });
    requests.set(id, pending);
    return pending;
  }
  let current = '', revision = 0;
  let disconnectBuilds;
  function show(id) {
    if (!id) return;
    disconnectBuilds?.();
    disconnectBuilds = undefined;
    current = id;
    const turn = ++revision;
    const live = () => active() && section.isConnected && revision === turn;
    fullShowcase.href = routeHref('#players/' + id);
    for (const tab of tabs) {
      const selected = tab.dataset.overviewTab === id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    body.setAttribute('aria-busy','true');
    body.innerHTML = showcaseLoading();
    void readProfile(id).then(player => {
      if (!live()) return;
      const builds = profileShowcaseBuilds(player);
      body.removeAttribute('aria-busy');
      body.innerHTML = profileShowcaseMarkup(builds);
      if (!builds.length) return;
      const nav = body.querySelector('.character-selector');
      const toggle = body.querySelector('[data-current-builds]');
      const status = body.querySelector('[data-profile-build-status]');
      let preview;
      connectSelector(nav);
      const syncFilter = () => {
        const previous = nav.querySelector('[aria-current=true]')?.dataset.portraitBuild;
        const visible = paintCharacters(nav, builds, {id:previous}, status);
        status.hidden = Boolean(visible.length);
        for (const link of nav.querySelectorAll('[data-portrait-build]')) link.dataset.profileBuildChoice = link.dataset.portraitBuild;
        if (!visible.length) {
          preview?.clear();
          return;
        }
        const first = nav.querySelector('[data-profile-build-choice]')?.dataset.profileBuildChoice;
        const selected = visible.some(build => build.id === previous) ? previous : first;
        if (selected) preview?.select?.(selected);
      };
      currentFilter(toggle, syncFilter);
      syncFilter();
      preview = connectLeyraProfileBuildPreview(body, {...player,showcase:builds}, api, live);
      const first = nav.querySelector('[data-profile-build-choice]')?.dataset.profileBuildChoice;
      if (first) preview?.select?.(first);
      disconnectBuilds = () => preview?.disconnect();
    }).catch(() => {
      if (!live()) return;
      body.removeAttribute('aria-busy');
      body.innerHTML = '<div class="leyra-profile-showcase-empty"><p>Could not load this Showcase.</p><button class="button" type="button" data-profile-showcase-retry>Try again</button></div>';
    });
  }
  section.addEventListener('click', event => {
    if (event.target.closest('[data-profile-showcase-retry]')) { show(current); return; }
    const tab = event.target.closest('[data-overview-tab]');
    if (tab && tab.dataset.overviewTab !== current) show(tab.dataset.overviewTab);
  });
  section.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target.closest('[data-overview-tab]'));
    if (index < 0 || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus();
    show(tabs[next].dataset.overviewTab);
  });
  show(section.dataset.profileShowcase);
  for (const id of headers.keys()) {
    if (id !== current) void readProfile(id).catch(() => {});
  }
}

// Lets the owner choose which linked account is shown first and in the overview.
export function connectMainAccount(root, api, active) {
  const list = root.querySelector('.leyra-genshin-accounts');
  const status = root.querySelector('.leyra-main-status');
  if (!list || !status) return;
  list.addEventListener('click', async event => {
    const button = event.target.closest('[data-set-main]');
    if (!button || button.disabled) return;
    const id = button.dataset.setMain;
    for (const other of list.querySelectorAll('[data-set-main]')) other.disabled = true;
    status.textContent = 'Saving…';
    try {
      await api('account', { operation: 'primary', id, confirm: true });
      if (!active()) return;
      const item = button.closest('li');
      const previous = list.querySelector('.leyra-main-chip')?.closest('li');
      list.querySelector('.leyra-main-chip')?.remove();
      item.querySelector('.leyra-genshin-name').insertAdjacentHTML('beforeend', '<span class="leyra-profile-chip leyra-main-chip">Main</span>');
      if (previous) previous.append(button);
      button.dataset.setMain = previous?.dataset.accountId ?? '';
      if (!previous) button.remove();
      list.prepend(item);
      const tabs = root.querySelector('.leyra-overview-tabs');
      const tab = tabs?.querySelector(`[data-overview-tab="${CSS.escape(id)}"]`);
      if (tab) { tabs.prepend(tab); tab.click(); }
      status.textContent = 'Main account updated.';
    } catch (error) {
      if (active()) status.textContent = error.message;
    } finally {
      for (const other of list.querySelectorAll('[data-set-main]')) other.disabled = false;
    }
  });
}

export function connectUserShare(content, username) {
  content.querySelector('#share-profile')?.addEventListener('click', async () => {
    const status = content.querySelector('#user-share-status');
    const address = new URL(routeHref(`#users/${encodeURIComponent(username)}`), location.origin).href;
    try {
      await navigator.clipboard.writeText(address);
      status.textContent = 'Profile link copied.';
    } catch {
      const field = document.createElement('input');
      field.readOnly = true;
      field.setAttribute('aria-label', 'Profile link');
      field.value = address;
      status.replaceChildren(field);
      field.select();
    }
  });
}

function uploadRow(label, key, initial) {
  return `<div class="user-upload">
    <strong>${label}</strong>
    <input hidden aria-label="${label} upload" type="file" name="${key}" accept="image/png,image/jpeg,image/webp,image/gif">
    <button class="user-upload-target ${key}" type="button" data-replace-image="${key}" aria-label="Replace ${label.toLowerCase()}">
      <img class="user-upload-preview ${key}" alt=""${initial ? ` src="${escapeText(initial)}"` : ' hidden'}><span>Replace</span>
    </button>
    <button class="button" type="button" data-clear-image="${key}">Remove ${label.toLowerCase()}</button>
  </div>`;
}

export function userEditor(profile) {
  return `<form class="account-form user-editor" id="user-editor">
    <div class="user-upload">
      <label>Banner image URL<input name="bannerLink" type="url" inputmode="url" maxlength="2048"
        placeholder="https://example.com/banner.jpg" value="${escapeText(bannerImageUrl(profile.banner) ?? '')}"></label>
      <img class="user-banner-link-preview" alt="Banner preview" referrerpolicy="no-referrer"
        ${bannerSource(profile.banner) ? `src="${escapeText(bannerSource(profile.banner))}"` : 'hidden'}>
      <button class="button" type="button" data-clear-banner>Remove banner</button>
      <small id="banner-link-status" role="status"></small>
    </div>
    ${uploadRow('Profile picture','avatar', imagePattern.test(profile.avatar ?? '') ? profile.avatar : '')}
    <div class="user-editor-fields">
      <label>Display name<input name="displayName" required maxlength="48" value="${escapeText(profile.displayName)}"></label>

    </div>
    <label>Biography<textarea name="bio" rows="3" maxlength="320">${escapeText(profile.bio ?? '')}</textarea></label>
    <button type="submit" class="button primary">Save Changes</button>
    <p role="status" id="user-editor-status"></p>
  </form>`;
}

export async function initialAvatar(fallback) {
  if (!discordAvatar.test(fallback ?? '')) return undefined;
  try {
    const response = await fetch(fallback, { signal: AbortSignal.timeout(3000), referrerPolicy: 'no-referrer' });
    if (response.ok) return await prepareImage(await response.blob());
  } catch { /* Accounts with unavailable avatars use Leyra’s default. */ }
}

// Keep the opaque frame only. Browsers may attach a color profile to canvas exports.
function stripWebpMetadata(url) {
  if (!url.startsWith('data:image/webp;base64,')) return '';
  const input = atob(url.slice(23));
  const sizeAt = offset => input.charCodeAt(offset) + 256 * input.charCodeAt(offset + 1) +
    65536 * input.charCodeAt(offset + 2) + 16777216 * input.charCodeAt(offset + 3);
  for (let offset = 12; offset + 8 <= input.length;) {
    const size = sizeAt(offset + 4);
    const end = offset + 8 + size + size % 2;
    if (end > input.length) return '';
    if (input.slice(offset,offset + 4) === 'VP8 ') {
      const chunk = input.slice(offset,end);
      const length = chunk.length + 4;
      const riffSize = String.fromCharCode(length & 255,(length >>> 8) & 255,(length >>> 16) & 255,length >>> 24);
      return 'data:image/webp;base64,' + btoa('RIFF' + riffSize + 'WEBP' + chunk);
    }
    offset = end;
  }
  return '';
}

async function prepareImage(file) {
  if (!file || file.size > 12000000 || !/^image\/(?:png|jpeg|webp|gif)$/.test(file.type)) {
    throw new Error('Choose a PNG, JPEG, GIF, or WebP under 12 MB.');
  }
  const image = await createImageBitmap(file).catch(() => { throw new Error('This image could not be decoded.'); });
  const canvas = document.createElement('canvas');
  const [maxWidth,maxHeight,maxBytes] = [320,320,100000];
  try {
    let scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Image processing is unavailable in this browser.');
    for (const quality of [.84,.65,.49,.35]) {
      canvas.width = Math.max(1, Math.floor(image.width * scale));
      canvas.height = Math.max(1, Math.floor(image.height * scale));
      context.fillStyle = '#211b30';
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(image,0,0,canvas.width,canvas.height);
      const data = stripWebpMetadata(canvas.toDataURL('image/webp',quality));
      if (data && data.length <= Math.floor(maxBytes / 3) * 4 + 23) return data;
      scale *= .8;
    }
  } finally { image.close(); }
  throw new Error('The image could not be compressed to WebP. Try a smaller image.');
}

export function connectUserEditor(root, profile, request, setDirty) {
  const form = root.querySelector('#user-editor');
  const message = form.querySelector('#user-editor-status');
  const uploads = {};
  const submit = form.querySelector('[type=submit]');
  let processing = 0;
  form.addEventListener('input', () => setDirty(true));
  {
    const field = 'avatar';
    const input = form.elements[field];
    const preview = form.querySelector(`.user-upload-preview.${field}`);
    const clear = form.querySelector(`[data-clear-image="${field}"]`);
    const replace = form.querySelector(`[data-replace-image="${field}"]`);
    const show = value => {
      uploads[field] = value;
      preview.hidden = !value;
      if (value) preview.src = value;
      else preview.removeAttribute('src');
      setDirty(true);
    };
    replace.onclick = () => input.click();
    clear.onclick = () => show('');
    input.onchange = async () => {
      if (!input.files.length) return;
      processing++;
      replace.disabled = clear.disabled = submit.disabled = true;
      try { show(await prepareImage(input.files[0])); message.textContent = ''; }
      catch (error) { message.textContent = error.message; }
      finally {
        input.value = '';
        replace.disabled = clear.disabled = false;
        submit.disabled = --processing > 0;
      }
    };
  }
  const banner = form.elements.bannerLink;
  const bannerPreview = form.querySelector('.user-banner-link-preview');
  const bannerNote = form.querySelector('#banner-link-status');
  const updateBanner = () => {
    const value = banner.value.trim();
    const url = bannerImageUrl(value);
    banner.setCustomValidity(value && !url ? 'Enter a direct HTTPS image URL.' : '');
    bannerNote.textContent = banner.validationMessage;
    bannerPreview.hidden = !url;
    if (url) bannerPreview.src = url;
    else bannerPreview.removeAttribute('src');
    uploads.banner = url ?? '';
    setDirty(true);
  };
  banner.addEventListener('input', updateBanner);
  bannerPreview.addEventListener('error', () => { bannerNote.textContent = 'This image could not be loaded.'; });
  bannerPreview.addEventListener('load', () => { bannerNote.textContent = ''; });
  form.querySelector('[data-clear-banner]').onclick = () => {
    banner.value = '';
    updateBanner();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    message.textContent = 'Saving profile…';
    const fields = new FormData(form);
    try {
      await request('patch', { category: 'profile', username: profile.username, displayName: fields.get('displayName'),
        bio: fields.get('bio'), ...uploads });
      if (form.isConnected) { setDirty(false); message.textContent = 'Profile saved.'; }
    } catch (error) {
      message.textContent = error.message;
    } finally { submit.disabled = false; }
  };
}

const moveControls = (index, length) => `<button class="button" type="button" data-move="-1" data-index="${index}" aria-label="Move up"${index ? '' : ' disabled'}>↑</button>
  <button class="button" type="button" data-move="1" data-index="${index}" aria-label="Move down"${index<length-1?'':' disabled'}>↓</button>
  <button class="button" type="button" data-move="0" data-index="${index}">Remove</button>`;

function reorder(list, button) {
  const index=Number(button.dataset.index), delta=Number(button.dataset.move);
  if(!delta)list.splice(index,1);
  else [list[index],list[index+delta]]=[list[index+delta],list[index]];
}

export function connectFeatured(panel, profile, request, setDirty, { savedBuilds = true } = {}) {
  const select=panel.querySelector('select');
  const order=panel.querySelector('ol');
  const save=panel.querySelector('[data-save]');
  const add=panel.querySelector('[data-add]');
  const status=panel.querySelector('[role=status]');
  const available = build => savedBuilds || !build.id.startsWith('s-');
  const featured = profile.featured.filter(available);
  const entries=new Map(featured.map(build=>[build.id,build]));
  const selected=featured.map(build=>build.id);
  let busy=false;
  function paint(){
    order.innerHTML=selected.map((id,index)=>`<li>
      <span>${escapeText(entries.get(id)?.name)}${entries.get(id)?.public?'':' · Private'}</span>
      <div class="actions">${moveControls(index,selected.length)}</div></li>`).join('');
    select.replaceChildren(new Option('Choose a public build',''),
      ...[...entries.values()].filter(build=>build.public&&!selected.includes(build.id)).map(build=>new Option(
        `${build.name} · ${build.kind}`,build.id)));
    select.disabled=add.disabled=busy||selected.length>=3||select.options.length===1;
    save.disabled=busy||selected.length>3;
  }
  async function load(){
    busy=true;paint();
    try {
      const {builds}=await request('options');
      for(const build of builds.filter(available))entries.set(build.id,build);
    } catch(error) { status.textContent=error.message; }
    finally {busy=false;paint();}
  }
  add.onclick=()=>{
    if(!select.value||selected.length>=3)return;
    selected.push(select.value);setDirty(true);paint();
  };
  order.addEventListener('click',event=>{
    const button=event.target.closest('button[data-move]');
    if(!button||busy)return;
    const index=Number(button.dataset.index), delta=Number(button.dataset.move);
    reorder(selected,button);setDirty(true);paint();
    const row=order.children[Math.min(index+delta,selected.length-1)];
    (row?.querySelector(`button[data-move="${delta}"]:not(:disabled)`)??row?.querySelector('[data-move="0"]')??add).focus();
  });
  save.onclick=async()=>{
    busy=true;save.disabled=select.disabled=add.disabled=true;
    try {
      await request('patch',{category:'featured',featured:[...selected]});
      setDirty(false);status.textContent='Featured builds saved.';
    } catch(error){status.textContent=error.message;}
    finally{busy=false;paint();}
  };
  void load();
}
