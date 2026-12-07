import { routeHref } from './routes.mjs?v=20261206.dev-review';
import { bannerImageUrl } from './banner-image.mjs';
import { escapeText } from './views.mjs?v=20261207.card-stable-cv';
import { maskedUid } from './data.mjs?v=20261205.alpha-031';
import { regionLabel } from './regions.mjs';
import { gameAsset, gameImage, isGameAsset } from './game.mjs?v=20261207.tier-icons';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';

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

function featuredCard(build) {
  const section = build.kind === 'Saved' ? 'saved' : 'builds';
  return `<li class="user-build-entry">
    <div class="user-build-entry-heading"><h3>${escapeText(build.name)}${build.public ? '' : ' · Private'}</h3>
      <a class="button" href="#${section}/${encodeURIComponent(build.id)}">Open full build</a></div>
    <div data-featured-build="${escapeText(build.id)}" aria-busy="true"><p>Loading build card…</p></div>
  </li>`;
}

function featuredTeam(team) {
  if (team?.characters?.length !== 4 || team.characters.some(character=>!character.name)) return '';
  return `<section class="panel details user-profile-section user-featured-team">
    <h2>Featured Team</h2>
    ${team.name ? `<strong>${escapeText(team.name)}</strong>` : ''}
    ${team.description ? `<p>${escapeText(team.description)}</p>` : ''}
    <ul>${team.characters.map(character=>`<li><a href="#characters/c-${encodeURIComponent(character.id)}">
      ${art(gameAsset(character.icon),'team-portrait')}<span>${escapeText(character.name)}</span></a></li>`).join('')}</ul>
  </section>`;
}

export function userProfile(profile, discordName, { savedBuilds = true } = {}) {
  const { displayName, bio, role, isOwner, memberSince } = profile;
  const since = memberMonth(memberSince);
  const accounts = profile.accounts ?? [];
  const featured = profile.featured.filter(build => savedBuilds || !build.id.startsWith('s-'));
  const visibleBuilds = isOwner ? featured.slice(0,3) : (profile.showFeatured===false?[]:featured.filter(build=>build.public).slice(0,3));
  const banner = bannerSource(profile.banner);
  return `<section class="user-profile">
    <header class="panel leyra-profile-header">
      ${banner ? `<div class="leyra-profile-banner">${art(banner, 'user-cover-art')}</div>` : ''}
      <div class="leyra-profile-identity">${art(profile.avatar, 'user-profile-avatar')}
        <div class="user-identity"><h1>${escapeText(displayName)}</h1>
          <div class="leyra-profile-badges">
            ${isOwner && discordName ? `<small>${escapeText(discordName)}</small>` : ''}
            <span class="user-role">${escapeText(role)}</span>
            ${profile.showAccounts && accounts.length ? '<span class="user-role leyra-profile-verified">✓ Verified</span>' : ''}
            ${isOwner && !profile.public ? '<span class="user-role">Private profile</span>' : ''}
          </div>
          ${since ? `<p class="leyra-member-since">Member since ${escapeText(since)}</p>` : ''}
        </div>
        <div class="actions">
          ${isOwner ? '<a class="button" href="#settings/account?section=profile">Profile Settings</a>' : ''}
          ${profile.public ? '<button class="button" id="share-profile" type="button">Share Profile</button>' : ''}
        </div>
      </div>
      ${bio ? `<p class="user-bio">${escapeText(bio)}</p>` : ''}
      <p id="user-share-status" role="status"></p>
    </header>
    ${(profile.showAccounts || isOwner) && accounts.length ? `<section class="panel details user-profile-section">
      <h2>${accounts.length===1 ? 'Genshin Account' : 'Genshin Accounts'}</h2>
      ${isOwner && !profile.showAccounts ? '<p>Hidden from visitors.</p>' : ''}
      <ul class="user-profile-list leyra-genshin-accounts">${accounts.map(account => `<li>
        <a class="user-feature-card user-account-card" href="#players/${encodeURIComponent(account.id)}">
          ${isGameAsset(account.namecard) ? art(account.namecard, 'user-account-namecard') : ''}
          ${art(account.avatar, 'avatar')}
          <div class="leyra-genshin-details">
            <div class="leyra-genshin-name"><strong>${escapeText(account.name)}</strong>${account.primary ? '<span>Primary</span>' : ''}</div>
            <dl class="leyra-genshin-meta">
              <div><dt>UID</dt><dd>${maskedUid(account.uidLastFour)}</dd></div>
              <div><dt>Region</dt><dd>${escapeText(regionLabel(account.region))}</dd></div>
              ${account.rank != null ? `<div><dt>Adventure Rank</dt><dd>${escapeText(account.rank)}</dd></div>` : ''}
            </dl>
          </div>
        </a></li>`).join('')}</ul>
    </section>` : ''}
    ${visibleBuilds.length || isOwner ? `<section class="panel details user-profile-section">
      <div class="user-section-heading"><h2>Featured Builds</h2>${isOwner ? '<a class="button" href="#settings/account?section=featured-builds">Manage Builds</a>' : ''}</div>
      ${isOwner && !profile.showFeatured ? '<p>Hidden from visitors.</p>' : ''}
      ${visibleBuilds.length ? `<ul class="user-profile-list user-build-grid">${visibleBuilds.map(featuredCard).join('')}</ul>` : '<p>No featured builds yet.</p>'}
    </section>` : ''}
    ${featuredTeam(profile.featuredTeam)}

  </section>`;
}

export function connectProfileBuildCards(root, load, render, active) {
  for (const card of root.querySelectorAll('[data-featured-build]')) {
    const id=card.dataset.featuredBuild;
    void load(id).then(build=>{
      if(!active()||!card.isConnected)return;
      if(build) card.innerHTML=render(build, 'featured-card-title-'+id);
      else card.textContent='Build card unavailable.';
    }).catch(()=>{
      if(active()&&card.isConnected)card.textContent='Build card unavailable.';
    }).finally(()=>{
      if(active()&&card.isConnected)card.removeAttribute('aria-busy');
    });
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

export function connectFeaturedTeam(form, team, request, loadCharacters, setDirty) {
  const select=form.elements.character, list=form.querySelector('ol');
  const add=form.querySelector('[data-add]'), remove=form.querySelector('[data-remove-team]');
  const save=form.querySelector('[type=submit]'), status=form.querySelector('[role=status]');
  const selected=(team?.characters??[]).map(character=>character.id);
  let stored=Boolean(team), busy=false, ready=false;
  const entries=new Map((team?.characters??[]).map(character=>[character.id,character]));
  function paint(){
    list.innerHTML=selected.map((id,index)=>`<li><span>${escapeText(entries.get(id)?.name??'Unavailable character')}</span>
      <div class="actions">${moveControls(index,selected.length)}</div></li>`).join('');
    select.replaceChildren(new Option('Choose a character',''), ...[...entries.values()]
      .filter(character=>character.name&&!selected.some(id=>id.split('-')[0]===character.id.split('-')[0]))
      .map(character=>new Option(character.name,character.id)));
    select.disabled=add.disabled=!ready||busy||selected.length>=4||select.options.length===1;
    remove.disabled=!stored||busy;
    save.disabled=!ready||busy||selected.length!==4;
  }
  add.onclick=()=>{
    if(!select.value||selected.length>=4)return;
    selected.push(select.value);setDirty(true);paint();
  };
  list.addEventListener('click',event=>{
    const button=event.target.closest('button[data-move]');
    if(!button||busy)return;
    const index=Number(button.dataset.index), delta=Number(button.dataset.move);
    reorder(selected,button);setDirty(true);paint();
    const row=list.children[Math.min(index+delta,selected.length-1)];
    (row?.querySelector(`button[data-move="${delta}"]:not(:disabled)`)??row?.querySelector('[data-move="0"]')??add).focus();
  });
  form.addEventListener('input',event=>{ if(event.target!==select)setDirty(true); });
  async function persist(value) {
    busy=true;paint();
    form.elements.name.disabled=form.elements.description.disabled=true;
    try {
      await request('patch',{category:'team',team:value});
      stored=value!==null;
      if(!stored) {selected.length=0; form.elements.name.value=form.elements.description.value='';}
      setDirty(false);status.textContent=stored?'Featured team saved.':'Featured team removed.';
    } catch(error){status.textContent=error.message;}
    finally{busy=false;form.elements.name.disabled=form.elements.description.disabled=false;paint();}
  }
  form.onsubmit=event=>{
    event.preventDefault();
    if(ready&&!busy&&selected.length===4)void persist({characters:[...selected],name:form.elements.name.value,description:form.elements.description.value});
  };
  remove.onclick=()=>void persist(null);
  paint();
  void loadCharacters().then(characters=>{
    entries.clear();
    for(const character of characters)entries.set(character.id,character);
    ready=true;paint();
  }).catch(error=>{status.textContent=error.message;});
}
