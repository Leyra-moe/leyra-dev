import { routeHref } from './routes.mjs?v=20261207.profile-url-reload';
import { bannerImageUrl } from './banner-image.mjs';
import { escapeText } from './views.mjs?v=20261207.rank-no-count2';
import { maskedUid } from './data.mjs?v=20261205.alpha-031';
import { regionLabel } from './regions.mjs';
import { gameAsset, gameImage, isGameAsset, catalogue } from './game.mjs?v=20261207.tier-icons';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';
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

const favoriteLimit = 4;
const favoriteIdPattern = /^\d{1,10}(?:-\d{1,10})?$/;
const elementIcons = { Pyro:'Fire', Hydro:'Water', Cryo:'Ice', Electro:'Electric', Anemo:'Wind', Geo:'Rock', Dendro:'Grass' };
const elementIcon = element => elementIcons[element] ? gameImage(gameAsset('UI_Buff_Element_' + elementIcons[element])) : null;
export const favoriteIds = value => Array.isArray(value)
  ? [...new Set(value.filter(id => typeof id === 'string' && favoriteIdPattern.test(id)))].slice(0, favoriteLimit) : [];
// Enka catalogue keyed by the plain character id ("10000089" or "10000005-504").
let favoriteCatalogue;
export function favoriteCharacterCatalogue() {
  favoriteCatalogue ??= catalogue().then(list => new Map(list.map(character => [character.id.slice(2), character])))
    .catch(error => { favoriteCatalogue = undefined; throw error; });
  return favoriteCatalogue;
}

function favoritesSection(profile) {
  const ids = favoriteIds(profile.favoriteCharacters);
  const edit = '#settings/account?section=favorites';
  if (!ids.length) return profile.isOwner ? `<section class="leyra-profile-section leyra-favorites" aria-labelledby="profile-favorites-title">
    <div class="leyra-profile-section-heading"><h2 id="profile-favorites-title">Favorite Characters</h2>
      <span class="leyra-profile-chip">Preview · only you see this</span></div>
    <div class="leyra-favorites-empty">
      <ul class="leyra-favorites-grid" aria-hidden="true">${Array.from({length:favoriteLimit},()=>`<li class="leyra-favorite leyra-favorite--slot"><span>${icon('heart',22)}</span></li>`).join('')}</ul>
      <div class="leyra-genshin-preview-cta"><p>Show off up to four characters you love the most.</p>
        <a class="button primary" href="${edit}">Choose favorites</a></div>
    </div>
  </section>` : '';
  return `<section class="leyra-profile-section leyra-favorites" data-profile-favorites="${escapeText(ids.join(','))}" aria-labelledby="profile-favorites-title">
    <div class="leyra-profile-section-heading"><h2 id="profile-favorites-title">Favorite Characters</h2>
      ${profile.isOwner ? `<a class="leyra-profile-edit-link" href="${edit}">${icon('pencil',14)}Edit</a>` : ''}</div>
    <ul class="leyra-favorites-grid" aria-busy="true">${ids.map(()=>'<li class="leyra-favorite skeleton-shape"></li>').join('')}</ul>
  </section>`;
}

function favoriteCard(character) {
  const element = character.element ?? 'None';
  const badge = elementIcon(character.element);
  return `<li class="leyra-favorite" data-element="${escapeText(element.toLowerCase())}">
    <a href="#characters/${encodeURIComponent(character.id)}">
      <span class="leyra-favorite-art">${art(character.portrait ?? character.artwork, 'leyra-favorite-portrait')}</span>
      <span class="leyra-favorite-info">
        ${badge ? `<img class="leyra-favorite-element" src="${escapeText(badge)}" alt="${escapeText(element)}" width="20" height="20">` : ''}
        <strong>${escapeText(character.name)}</strong>
        <small aria-label="${character.rarity} stars">${'★'.repeat(character.rarity)}</small>
      </span>
    </a></li>`;
}

// Fills the Favorite Characters section once the character catalogue is available.
export function connectProfileFavorites(root, isCurrent = () => true) {
  const section = root.querySelector('[data-profile-favorites]');
  if (!section) return;
  const list = section.querySelector('ul');
  const ids = favoriteIds(section.dataset.profileFavorites.split(','));
  void favoriteCharacterCatalogue().then(characters => {
    if (!isCurrent() || !section.isConnected) return;
    const items = ids.map(id => characters.get(id)).filter(Boolean);
    if (!items.length) { section.hidden = true; return; }
    list.innerHTML = items.map(favoriteCard).join('');
    list.removeAttribute('aria-busy');
  }).catch(() => { if (section.isConnected) section.hidden = true; });
}

export function userProfile(profile, discordName) {
  const { displayName, bio, role, isOwner, memberSince } = profile;
  const since = memberMonth(memberSince);
  const accounts = [...(profile.accounts ?? [])].sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)));
  const banner = bannerSource(profile.banner);
  const showAccounts = (profile.showAccounts || isOwner) && accounts.length;
  const overviewAccount = showAccounts ? accounts.find(account => account.primary) ?? accounts[0] : null;
  return `<section class="user-profile leyra-profile">
    <header class="panel leyra-profile-hero">
      <div class="leyra-profile-banner${banner ? '' : ' leyra-profile-banner--empty'}">${banner ? art(banner, 'user-cover-art') : ''}</div>
      <div class="leyra-profile-main">
        <div class="leyra-profile-avatar"><span class="leyra-profile-ring">${art(profile.avatar, 'user-profile-avatar')}</span></div>
        <div class="leyra-profile-name">
          <h1>${escapeText(displayName)}</h1>
          <div class="leyra-profile-badges">
            <span class="leyra-profile-chip leyra-profile-chip--role">${icon('star', 12)}${escapeText(role)}</span>
            ${profile.showAccounts && accounts.length ? '<span class="leyra-profile-chip leyra-profile-chip--verified">✓ Verified</span>' : ''}
            ${isOwner && !profile.public ? `<span class="leyra-profile-chip">${icon('eye', 12)}Private profile</span>` : ''}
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
    ${showAccounts ? `<section class="leyra-profile-section" aria-labelledby="profile-accounts-title">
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
            <div><dt>UID</dt><dd>${maskedUid(account.uidLastFour)}</dd></div>
            <div><dt>Region</dt><dd>${escapeText(regionLabel(account.region))}</dd></div>
            ${account.rank != null ? `<div><dt><abbr title="Adventure Rank">AR</abbr></dt><dd>${escapeText(account.rank)}</dd></div>` : ''}
          </dl>
        </a>${isOwner && accounts.length > 1 && !account.primary ? `<button class="leyra-main-button" type="button" data-set-main="${escapeText(account.id)}">${icon('star', 13)}Set as main account</button>` : ''}</li>`).join('')}</ul>
      ${isOwner && accounts.length > 1 ? '<p class="leyra-main-status" role="status"></p>' : ''}
    </section>` : ''}
    ${!accounts.length && isOwner ? `<section class="leyra-profile-section" aria-labelledby="profile-accounts-title">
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
    ${favoritesSection(profile)}
    ${overviewAccount ? `<section class="leyra-profile-section" data-profile-overview="${escapeText(overviewAccount.id)}" aria-labelledby="profile-overview-title">
      <div class="leyra-profile-section-heading"><h2 id="profile-overview-title">Teyvat Overview</h2>${accounts.length > 1
        ? `<div class="leyra-overview-tabs" role="tablist" aria-label="Genshin account">${accounts.map(account => `<button type="button" role="tab" data-overview-tab="${escapeText(account.id)}" aria-selected="${account === overviewAccount}" tabindex="${account === overviewAccount ? 0 : -1}">${art(account.avatar, 'leyra-overview-tab-avatar')}<span>${escapeText(account.name)}</span></button>`).join('')}</div>`
        : `<span class="leyra-profile-chip">${escapeText(overviewAccount.name)}</span>`}</div>
      <div class="leyra-overview" data-overview-body aria-busy="true">${overviewSkeleton()}</div>
    </section>` : ''}
  </section>`;
}

const count = new Intl.NumberFormat('en-GB');
const tile = (iconMarkup, label, value, extra = '') => `<div class="leyra-overview-tile${extra}"><span class="leyra-overview-icon" aria-hidden="true">${iconMarkup}</span>
  <span><small>${label}</small><strong>${escapeText(value)}</strong></span></div>`;

function overviewSkeleton() {
  return `<div class="leyra-overview-stats">${Array.from({length:4},()=>'<div class="leyra-overview-tile skeleton-shape"></div>').join('')}</div>
    <div class="leyra-overview-characters">${Array.from({length:8},()=>'<span class="leyra-overview-portrait skeleton-shape"></span>').join('')}</div>`;
}

function overviewMarkup(player) {
  const stats = player.stats ?? {};
  const numbers = [
    ['<b>WL</b>', 'World Level', stats.worldLevel],
    ['<img src="assets/icons/profile/Icon_Profile_Achievement.webp" alt="" width="26" height="26">', 'Achievements', stats.achievements],
    ['<img src="assets/icons/profile/Icon_Profile_Friendship_Level.webp" alt="" width="26" height="26">', 'Friendship', stats.maxFriendship],
  ].filter(([, , value]) => Number.isFinite(value)).map(([mark, label, value]) => tile(mark, label, count.format(value)));
  const endgame = showcaseEndgame(stats).map(({ label, icon: art, value, badge }) =>
    tile(`<img src="${escapeText(badge ?? 'assets/event-art/' + art)}" alt="" width="26" height="26" referrerpolicy="no-referrer">`, label, value || '—', value ? '' : ' is-empty'));
  const builds = (player.showcase ?? []).slice(0, 12);
  return `<div class="leyra-overview-stats">${[...numbers, ...endgame].join('')}</div>
    ${builds.length ? `<div class="leyra-overview-heading"><h3>Showcase characters</h3><a href="#players/${encodeURIComponent(player.id)}">View all <span aria-hidden="true">→</span></a></div>
    <ul class="leyra-overview-characters">${builds.map(build => {
      const c = Number.isInteger(build.constellations) && build.constellations >= 0 && build.constellations <= 6 ? 'C' + build.constellations : '';
      return `<li><a href="#builds/${encodeURIComponent(build.id)}" title="${escapeText(build.name)}${c ? ' · ' + c : ''}">
        <span class="leyra-overview-portrait">${art(build.portrait ?? build.artwork, 'leyra-overview-art')}${c ? `<span class="leyra-overview-cons">${c}</span>` : ''}</span>
        <span class="leyra-overview-name">${escapeText(build.name)}</span></a></li>`;
    }).join('')}</ul>` : ''}`;
}

// Loads the primary Genshin account's public showcase data (endgame, achievements, characters).
export function connectProfileOverview(root, api, active) {
  const section = root.querySelector('[data-profile-overview]');
  if (!section) return;
  const body = section.querySelector('[data-overview-body]');
  const tabs = [...section.querySelectorAll('[data-overview-tab]')];
  const cache = new Map();
  let current = '';
  function show(id) {
    current = id;
    for (const tab of tabs) {
      const selected = tab.dataset.overviewTab === id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    body.setAttribute('aria-busy', 'true');
    if (!cache.has(id)) {
      body.innerHTML = overviewSkeleton();
      cache.set(id, api('profile', { id }).catch(() => null));
    }
    void cache.get(id).then(player => {
      if (!active() || !section.isConnected || current !== id) return;
      body.removeAttribute('aria-busy');
      if (!player || (!player.stats && !player.showcase?.length)) {
        if (!tabs.length) { section.remove(); return; }
        body.innerHTML = '<p class="leyra-overview-empty">No public showcase data for this account yet.</p>';
        return;
      }
      body.innerHTML = overviewMarkup(player);
    });
  }
  section.addEventListener('click', event => {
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
  show(section.dataset.profileOverview);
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


export function favoriteSettingsCard(heading) {
  return `<section class="settings-card profile-showcase-settings favorite-settings" id="favorite-characters-settings" tabindex="-1">
    ${heading}
    <ol class="favorite-picks" aria-label="Your favorite characters"></ol>
    <div class="favorite-toolbar">
      <label class="favorite-search">${icon('search',16)}<span class="sr-only">Search characters</span>
        <input type="search" placeholder="Search characters" autocomplete="off" data-favorite-search></label>
      <div class="favorite-elements" role="group" aria-label="Filter by element" data-favorite-elements></div>
    </div>
    <ul class="favorite-options" data-favorite-options aria-busy="true">${Array.from({length:12},()=>'<li class="favorite-option skeleton-shape"></li>').join('')}</ul>
    <div class="favorite-save-row"><p role="status"></p><button class="button primary" type="button" data-save disabled>Save favorites</button></div>
  </section>`;
}

const favoriteElements = ['Pyro','Hydro','Anemo','Electro','Dendro','Cryo','Geo'];
export function connectFavoriteCharacters(panel, favorites, request, setDirty = () => {}) {
  if (!panel) return;
  const picks=panel.querySelector('.favorite-picks'), options=panel.querySelector('[data-favorite-options]');
  const search=panel.querySelector('[data-favorite-search]'), filters=panel.querySelector('[data-favorite-elements]');
  const save=panel.querySelector('[data-save]'), status=panel.querySelector('[role=status]');
  let selected=favoriteIds(favorites), stored=selected.join(','), characters=new Map(), element='', busy=false;
  const base=id=>id.split('-')[0];
  const changed=()=>selected.join(',')!==stored;
  filters.innerHTML=['', ...favoriteElements].map(name=>`<button type="button" class="favorite-element" data-element="${name}" aria-pressed="${name===''}" title="${name||'All elements'}">
    ${name ? `<img src="${escapeText(elementIcon(name))}" alt="${name}" width="20" height="20">` : 'All'}</button>`).join('');
  function paintPicks() {
    picks.innerHTML=Array.from({length:favoriteLimit},(_,index)=>{
      const id=selected[index], character=id && characters.get(id);
      if(!id)return `<li class="favorite-pick favorite-pick--empty"><span class="favorite-pick-art">${icon('heart',20)}</span><span>Slot ${index+1}</span></li>`;
      const name=character?.name ?? 'Unavailable character';
      return `<li class="favorite-pick" data-element="${escapeText((character?.element??'none').toLowerCase())}">
        <span class="favorite-pick-art">${character ? art(character.portrait ?? character.artwork,'favorite-pick-portrait') : ''}</span>
        <strong>${escapeText(name)}</strong>
        <span class="favorite-pick-actions">
          <button type="button" class="favorite-icon-button" data-move="-1" data-index="${index}" aria-label="Move ${escapeText(name)} left"${index===0||busy?' disabled':''}>‹</button>
          <button type="button" class="favorite-icon-button" data-move="1" data-index="${index}" aria-label="Move ${escapeText(name)} right"${index===selected.length-1||busy?' disabled':''}>›</button>
          <button type="button" class="favorite-icon-button favorite-remove" data-move="0" data-index="${index}" aria-label="Remove ${escapeText(name)}"${busy?' disabled':''}>×</button>
        </span></li>`;
    }).join('');
  }
  function paintOptions() {
    if(!characters.size)return;
    const query=search.value.trim().toLowerCase();
    const rows=[...characters.entries()].filter(([,character])=>(!element||character.element===element)&&(!query||character.name.toLowerCase().includes(query)));
    options.removeAttribute('aria-busy');
    options.innerHTML=rows.length ? rows.map(([id,character])=>{
      const chosen=selected.includes(id);
      const blocked=!chosen&&(selected.length>=favoriteLimit||selected.some(pick=>base(pick)===base(id)));
      return `<li><button type="button" class="favorite-option" data-id="${escapeText(id)}" title="${escapeText(character.name + (character.element ? ' · ' + character.element : ''))}" data-element="${escapeText((character.element??'none').toLowerCase())}" aria-pressed="${chosen}"${blocked||busy?' disabled':''}>
        <img src="${escapeText(gameImage(character.portrait ?? character.artwork))}" alt="" loading="lazy" width="56" height="56" referrerpolicy="no-referrer">
        <span>${escapeText(character.name)}</span>${chosen?`<b class="favorite-option-rank">${selected.indexOf(id)+1}</b>`:''}</button></li>`;
    }).join('') : '<li class="favorite-options-empty">No characters match.</li>';
  }
  function paint() {
    paintPicks(); paintOptions();
    save.disabled=busy||!characters.size||!changed();
  }
  function update() { setDirty(changed()); status.textContent=''; paint(); }
  options.addEventListener('click',event=>{
    const button=event.target.closest('button[data-id]');
    if(!button||button.disabled||busy)return;
    const id=button.dataset.id;
    if(selected.includes(id))selected=selected.filter(pick=>pick!==id);
    else if(selected.length<favoriteLimit&&!selected.some(pick=>base(pick)===base(id)))selected.push(id);
    update();
    options.querySelector(`button[data-id="${CSS.escape(id)}"]`)?.focus();
  });
  picks.addEventListener('click',event=>{
    const button=event.target.closest('button[data-move]');
    if(!button||busy)return;
    reorder(selected,button);update();
    (picks.querySelector('.favorite-pick:not(.favorite-pick--empty) button:not(:disabled)')??search).focus();
  });
  filters.addEventListener('click',event=>{
    const button=event.target.closest('button[data-element]');
    if(!button)return;
    element=button.dataset.element;
    for(const item of filters.children)item.setAttribute('aria-pressed',String(item===button));
    paintOptions();
  });
  search.addEventListener('input',paintOptions);
  save.addEventListener('click',async()=>{
    if(busy||!changed())return;
    busy=true;paint();status.textContent='Saving…';
    try {
      await request('patch',{category:'favorites',favorites:[...selected]});
      stored=selected.join(',');setDirty(false);status.textContent='Favorite characters saved.';
    } catch(error){status.textContent=error.message;}
    finally{busy=false;paint();}
  });
  paint();
  void favoriteCharacterCatalogue().then(list=>{
    characters=list;
    paint();
  }).catch(()=>{options.removeAttribute('aria-busy');options.innerHTML='<li class="favorite-options-empty">The character list is unavailable right now. Try again later.</li>';});
}
