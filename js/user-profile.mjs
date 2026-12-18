import { publicProfileBadges } from './profile-badges.mjs?v=20261208.beta-main';
import { routeHref } from './routes.mjs?v=20261218.guide-hub';
import { bannerImageUrl } from './banner-image.mjs';
import { avatarImageUrl, discordAvatarUrl, installAvatarFallback } from './avatar-url.mjs';
installAvatarFallback();
import { escapeText } from './views.mjs?v=20261218.showcase-sharp-splash';
import { publicUid } from './data.mjs?v=20261206.release-v2';
import { regionLabel } from './regions.mjs';
import { gameAsset, gameImage, isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { icon } from './icons.mjs?v=20261206.release-v2';
import { characterSelector, showcasePortrait } from './personal-card.mjs?v=20261218.showcase-sharp-splash';
import { connectSelector, currentFilter, paintCharacters } from './saved-builds.mjs?v=20261218.showcase-sharp-splash';
import { connectLeyraProfileBuildPreview } from './leyra-profile-build-preview.mjs?v=20261218.showcase-sharp-splash';

import { showcaseEndgame } from './showcase-endgame.mjs?v=20261205.showcase-demo-shelves';

const imagePattern = /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/;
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

function profileAvatar(profile) {
  const discord = discordAvatarUrl(profile.discordAvatarUrl);
  const source = avatarImageUrl(profile.avatar) ?? discord;
  return source
    ? `<img class="user-profile-avatar" data-account-avatar data-discord-fallback="${escapeText(discord ?? '')}" src="${escapeText(source)}" alt="" referrerpolicy="no-referrer">`
    : `<span class="user-profile-avatar image-placeholder">${icon('star')}</span>`;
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
        <div class="leyra-profile-avatar"><span class="leyra-profile-ring">${profileAvatar(profile)}</span></div>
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
            ${showcasePortrait(account.avatar, 'leyra-genshin-avatar')}
            <div class="leyra-genshin-name"><strong>${escapeText(account.name)}</strong>${account.primary ? '<span class="leyra-profile-chip leyra-main-chip">Main</span>' : ''}</div>
            <span class="leyra-genshin-open" aria-hidden="true">→</span>
          </div>
          <dl class="leyra-genshin-stats">
            <div><dt>UID</dt><dd>${publicUid(account.uid)}</dd></div>
            <div><dt>Region</dt><dd>${escapeText(regionLabel(account.region))}</dd></div>
            ${account.rank != null ? `<div><dt><abbr title="Adventure Rank">AR</abbr></dt><dd>${escapeText(account.rank)}</dd></div>` : ''}
          </dl>
          <div class="leyra-genshin-profile-metrics" data-genshin-profile-metrics aria-busy="true">${profileStatsSkeleton()}</div>
        </a></li>`).join('')}</ul>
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
    <div class="user-upload">
      <label>Profile picture URL<input name="avatarLink" type="url" inputmode="url" maxlength="2048"
        placeholder="https://i.imgur.com/…" value="${escapeText(avatarImageUrl(profile.customAvatarUrl) ?? '')}"></label>
      <small>Leave blank to use your Discord picture. Supports Discord CDN, Imgur, Postimages and Unsplash links.</small>
      <img class="user-upload-preview avatar" alt="Profile picture preview" referrerpolicy="no-referrer"
        ${avatarImageUrl(profile.avatar) ? `src="${escapeText(avatarImageUrl(profile.avatar))}"` : 'hidden'}>
      <button class="button" type="button" data-clear-avatar>Use Discord picture</button>
      <small id="avatar-link-status" role="status"></small>
    </div>
    <div class="user-editor-fields">
      <label>Display name<input name="displayName" required maxlength="48" value="${escapeText(profile.displayName)}"></label>

    </div>
    <label>Biography<textarea name="bio" rows="3" maxlength="320">${escapeText(profile.bio ?? '')}</textarea></label>
    <button type="submit" class="button primary">Save Changes</button>
    <p role="status" id="user-editor-status"></p>
  </form>`;
}

export function connectUserEditor(root, profile, request, setDirty) {
  const form = root.querySelector('#user-editor');
  const message = form.querySelector('#user-editor-status');
  const uploads = {};
  const submit = form.querySelector('[type=submit]');
  form.addEventListener('input', () => setDirty(true));
  const avatarInput = form.elements.avatarLink;
  const avatarPreview = form.querySelector('.user-upload-preview.avatar');
  const avatarNote = form.querySelector('#avatar-link-status');
  const discord = discordAvatarUrl(profile.discordAvatarUrl);
  const updateAvatar = () => {
    const value = avatarInput.value.trim();
    const url = avatarImageUrl(value);
    avatarInput.setCustomValidity(value && !url ? 'Enter a direct HTTPS image URL from a supported host.' : '');
    avatarNote.textContent = avatarInput.validationMessage;
    if (url || discord) { avatarPreview.hidden = false; avatarPreview.src = url ?? discord; }
    else { avatarPreview.hidden = true; avatarPreview.removeAttribute('src'); }
    uploads.avatarUrl = url ?? '';
    setDirty(true);
  };
  avatarInput.addEventListener('input', updateAvatar);
  avatarPreview.addEventListener('error', () => {
    avatarNote.textContent = 'This image could not be loaded.';
    if (discord && avatarPreview.src !== discord) avatarPreview.src = discord;
    else avatarPreview.hidden = true;
  });
  form.querySelector('[data-clear-avatar]').onclick = () => { avatarInput.value = ''; updateAvatar(); };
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
