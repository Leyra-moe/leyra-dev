import { escapeText } from './views.mjs?v=20261208.account-uid-separation';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';

export function leyraAccountProfile(profile, {guest = false, loading = false, placeholder = text => text} = {}) {
  const available = !guest && (loading || Boolean(profile?.username));
  const label = loading ? placeholder : escapeText;
  return `<section class="settings-card settings-leyra-profile" aria-labelledby="settings-leyra-profile-title">
    <div class="settings-card-heading"><span class="settings-card-icon">${loading ? '<span class="skeleton-shape skeleton-settings-icon"></span>' : icon('nav-portrait',20)}</span>
      <div><h3 id="settings-leyra-profile-title">${label('Leyra profile')}</h3>
        <p>${label('Manage the name and bio on your Leyra profile, separately from Discord.')}</p></div>
    </div>
    ${available ? `<form class="account-form settings-profile-form" data-settings-profile-form>
      <label>${label('Display name')}<input name="displayName" required maxlength="48" autocomplete="nickname" value="${escapeText(profile?.displayName ?? '')}"${loading ? ' class="skeleton-shape skeleton-settings-field" disabled' : ''}></label>
      <label>${label('Bio')}<textarea name="bio" rows="3" maxlength="320"${loading ? ' class="skeleton-shape skeleton-settings-field" disabled' : ''}>${escapeText(profile?.bio ?? '')}</textarea></label>
      <div class="settings-profile-actions">
        <button type="submit" class="button primary${loading ? ' settings-sk-button' : ''}" disabled>Save profile</button>
        ${loading ? '<span class="button settings-sk-button">Profile Settings</span>' :
          '<a class="button" href="#settings/account?section=profile">Profile Settings</a>'}
      </div>
      <p role="status" data-settings-profile-status></p>
    </form>` : `<p class="settings-profile-note">${label(guest ? 'Sign in to edit your Leyra profile.' : 'Your Leyra profile is unavailable right now.')}</p>`}
  </section>`;
}

export function profilePatch(profile, displayName, bio) {
  const name = displayName.trim();
  if (!name) throw new Error('Enter a display name.');
  if (Array.from(name).length > 48 || Array.from(bio.trim()).length > 320) {
    throw new Error('Keep your name within 48 characters and your bio within 320.');
  }
  return {category:'profile',username:profile.username,displayName:name,bio:bio.trim()};
}

export function connectLeyraAccountProfile(root, profile, request, setDirty, getOwner) {
  const form = root.querySelector('[data-settings-profile-form]');
  const owner = getOwner();
  if (!form || !owner || !request) return;
  const {displayName,bio} = form.elements;
  const status = form.querySelector('[data-settings-profile-status]');
  const submit = form.querySelector('button[type="submit"]');
  let savedName = displayName.value, savedBio = bio.value, saving = false;
  function refresh() {
    const changed = displayName.value !== savedName || bio.value !== savedBio;
    setDirty(changed);
    submit.disabled = saving || !changed;
  }
  form.addEventListener('input', () => { status.textContent = ''; refresh(); });
  form.onsubmit = async event => {
    event.preventDefault();
    if (saving || submit.disabled) return;
    if (getOwner() !== owner) { status.textContent = 'Your Leyra account changed. Open Settings again.'; return; }
    let patch;
    try { patch = profilePatch(profile,displayName.value,bio.value); }
    catch (error) { status.textContent = error.message; return; }
    saving = submit.disabled = displayName.readOnly = bio.readOnly = true;
    status.textContent = 'Saving profile…';
    try {
      await request('patch',patch);
      if (!form.isConnected) return;
      displayName.value = savedName = patch.displayName;
      bio.value = savedBio = patch.bio;
      status.textContent = 'Leyra profile saved.';
    } catch (error) {
      if (form.isConnected) status.textContent = error.message;
    } finally {
      saving = displayName.readOnly = bio.readOnly = false;
      if (form.isConnected) refresh();
    }
  };
}
