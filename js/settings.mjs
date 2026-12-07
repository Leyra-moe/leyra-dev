import { backupSettings, connectBackupSettings } from './settings-backup.mjs?v=20261207.dev-account-parity';
import { motionPreference, setReducedMotion, userReducedMotion } from './motion-preference.mjs?v=20261205.reduce-motion';
import { linkRoute, navigate } from './routes.mjs?v=20261207.profile-url-reload';
import { escapeText } from './views.mjs?v=20261207.card-stable-cv';
import { connectPrivacy } from './account-privacy.mjs?v=20261207.dev-account-parity';
import { userEditor, connectUserEditor, connectFeatured, connectFeaturedTeam } from './user-profile.mjs?v=20261207.profile-url-reload';

import { icon } from './icons.mjs?v=20261205.achievement-checklist';

import { settingsCategories as categories, settingsHeader, settingsSwitch, paintSettingsSwitch } from './settings-switch.mjs?v=20261207.dev-account-parity';

const checkbox = (field, label, active, description) => `<label class="settings-switch-row">
  <span class="settings-switch-copy"><strong>${label}</strong>${description ? `<small>${description}</small>` : ''}</span>
  <input class="settings-switch-input" type="checkbox" name="${field}"${active ? ' checked' : ''}>
  <span class="settings-switch" aria-hidden="true"></span></label>`;
const settingsGroup = (title, description, glyph, rows, locked = false) =>
  `<fieldset class="settings-card${locked ? ' is-locked' : ''}"${locked ? ' disabled' : ''}>
    <legend class="sr-only">${title}</legend><div class="settings-card-heading">
      <span class="settings-card-icon">${icon(glyph,18)}</span><div><h3>${title}</h3><p>${description}</p></div>
      ${locked ? '<span class="settings-state">Sign-in required</span>' : ''}
    </div><div class="settings-switch-list">${rows.join('')}</div></fieldset>`;
const settingsForm = (groups, locked = false, grouped = false) => `<form class="account-form settings-form" id="settings-form">
  <div class="settings-group-grid${grouped ? ' has-columns' : ''}">${groups.join('')}</div>
  <div class="settings-save-row"><p role="status"></p><button class="button primary" type="submit"${locked ? ' disabled' : ''}>Save Changes</button></div></form>`;
const profileCardHeading = (title, help, glyph) => `<div class="settings-card-heading">
  <span class="settings-card-icon">${icon(glyph,18)}</span><div><h3>${title}</h3><p>${help}</p></div>
</div>`;

export function profileSettingsContent(profile, guest = false) {
  if (guest || !profile?.username) return `<section class="settings-card settings-profile-unavailable">
    ${profileCardHeading('Leyra profile', guest ? 'Sign in to edit your Leyra profile.' : 'Your Leyra profile is unavailable right now.', 'nav-portrait')}
  </section>`;
  const team=profile.featuredTeam;
  return `<div class="settings-profile-layout" data-settings-profile-editor>
    <section class="settings-card settings-profile-main">
      ${profileCardHeading('Profile appearance', 'Edit the name, bio, profile picture and banner shown on Leyra.', 'nav-portrait')}
      ${userEditor(profile)}
      <a class="button" href="#myprofile">${icon('eye',17)} View my profile</a>
    </section>
    <div class="settings-profile-features">
      <section class="settings-card profile-showcase-settings" id="featured-build-settings" tabindex="-1">
        ${profileCardHeading('Featured Builds', 'Choose up to three public Build Cards and set their order.', 'builds')}
        <ol class="profile-edit-order"></ol>
        <div class="actions"><select aria-label="Public build"></select><button class="button" type="button" data-add>Add build</button></div>
        <button class="button primary" type="button" data-save>Save Featured Builds</button><p role="status"></p>
      </section>
      <section class="settings-card profile-showcase-settings">
        ${profileCardHeading('Featured Team', 'Choose four characters for your public profile.', 'users')}
        <form class="account-form" id="featured-team-form">
          <label>Team name (optional)<input name="name" maxlength="48" value="${escapeText(team?.name??'')}"></label>
          <label>Description (optional)<input name="description" maxlength="120" value="${escapeText(team?.description??'')}"></label>
          <ol class="profile-edit-order"></ol>
          <div class="actions"><select name="character" aria-label="Team character"></select><button class="button" type="button" data-add>Add character</button></div>
          <div class="actions"><button class="button primary" type="submit">Save Featured Team</button><button type="button" class="button" data-remove-team>Remove Team</button></div>
          <p role="status"></p>
        </form>
      </section>
    </div>
  </div>`;
}

function connectProfileSettings(root, profile, request, setDirty, loadCharacters, savedBuilds) {
  const team=profile.featuredTeam;
  const dirty=new Set();
  const track=section=>value=>{
    if(value)dirty.add(section);
    else dirty.delete(section);
    setDirty(dirty.size>0);
  };
  connectUserEditor(root, profile, request, track('profile'));
  connectFeatured(root.querySelector('#featured-build-settings'), profile, request, track('builds'), { savedBuilds });
  connectFeaturedTeam(root.querySelector('#featured-team-form'), team, request, loadCharacters, track('team'));
}

export function settingsPage(root, key, profile, account, request, cardSettings, saveCardSettings, setDirty, {guest = false, signIn, linkedAccounts, loadCharacters, savedBuilds = true, getDriveRole} = {}) {
  key = Object.hasOwn(categories, key) ? key : 'account';
  const identity = !guest && key === 'account' ? account.identity() : {};
  const content = {
    appearance: () => {
      const motion = settingsGroup('Motion', 'Applies immediately in this browser.', 'spark', [
        checkbox('reduceMotion','Reduce motion',userReducedMotion(),
          'Pause rotating icons and artwork and reduce visual effects. Your device’s reduced-motion setting is always respected.'),
      ]);
      return `<div class="settings-group-grid settings-appearance-groups">
        <div class="settings-motion-panel">${motion}<p class="settings-motion-status" data-motion-status role="status"></p></div>
      </div>`;
    },
    linked: () => `<div class="settings-card settings-management-card settings-linked-card">
      <div id="account-management"></div></div>`,
    privacy: () => settingsForm([
      settingsGroup('Build Card privacy','These preferences are saved in this browser.','builds',[
        checkbox('showName','Show player name',cardSettings.showName,'Include the name on Build Cards and PNG exports.'),
        checkbox('showUid','Show UID',cardSettings.showUid,'Include the UID on Build Cards and PNG exports.'),
      ]),
      settingsGroup('Profile visibility','Control what other players can see.','shield',[
        checkbox('showAccounts','Show verified Genshin accounts and profile links',profile.showAccounts),
        checkbox('showFeatured','Show Featured Builds that visitors can access',profile.showFeatured),
      ],guest),
    ],false,true),
    account: () => `<div class="settings-account-unified">
      <section class="settings-card settings-identity-card" aria-labelledby="settings-identity-title" id="settings-discord-section" tabindex="-1">
        <div class="settings-card-heading"><span class="settings-card-icon">${icon('discord',20)}</span>
          <div><h3 id="settings-identity-title">Discord connection</h3><p>Your sign-in method for Leyra.</p></div></div>
        <div class="settings-discord">
          ${guest || !identity.avatar ? `<span class="settings-identity-fallback" aria-hidden="true">${icon('nav-portrait',22)}</span>`
            : `<img class="avatar" src="${escapeText(identity.avatar)}" alt="" referrerpolicy="no-referrer">`}
          <div><strong>${guest ? 'Not connected' : escapeText(identity.name)}</strong>
            <p>${guest ? 'Sign in to manage your account.'
              : `Joined ${profile.joinedAt ? new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(profile.joinedAt)) : '—'}`}</p></div>
        </div>
        ${guest ? `<button type="button" class="button" data-guest-sign-in>${icon('discord',17)} Sign in</button>` : ''}
      </section>
      ${guest ? '' : `<div id="settings-profile-section" tabindex="-1">${profileSettingsContent(profile)}</div>
        <div class="settings-card settings-account-actions" id="account-management"></div>`}
    </div>`,
    data: backupSettings,
  };
  const markup = `<div class="settings-tabs-view console-layout settings-console-layout">
    ${settingsSwitch(key)}
    <div class="settings-layout settings-redesign settings-tabs-layout">
      <section class="settings-content settings-workspace" aria-labelledby="settings-heading">
        ${settingsHeader(key)}
        ${content[key]()}
        ${guest && !['data','account'].includes(key) ? `<div class="settings-guest-note settings-guest-footer">
          <div><strong>Account settings</strong><p>Sign in with Discord to change settings tied to your Leyra account.</p></div>
          <button type="button" class="button" data-guest-sign-in>${icon('discord',17)} Sign in</button>
        </div>` : ''}
      </section>
    </div>
  </div>`;
  const currentPanel = root.querySelector(':scope > .settings-tabs-view .settings-tabs-layout > .settings-workspace');
  if (currentPanel) {
    const next = document.createElement('template');
    next.innerHTML = markup;
    currentPanel.replaceWith(next.content.querySelector('.settings-workspace'));
    paintSettingsSwitch(root.querySelector('[data-settings-sidebar]'), key);
    const panel = root.querySelector('.settings-workspace');
    if (!motionPreference.matches)
      panel.animate([{ opacity:0.65, transform:'translateY(3px)' },{ opacity:1, transform:'none' }],
        { duration:180, easing:'ease-out' });
  } else {
    root.innerHTML = markup;
    root.querySelector('[data-settings-sidebar]').addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      const route = link && linkRoute(link);
      if (!route) return;
      event.preventDefault();
      navigate(route, { replace: true });
    });
  }
  root.querySelector('[data-guest-sign-in]')?.addEventListener('click', () => void signIn?.());
  const motionSwitch = root.querySelector('input[name="reduceMotion"]');
  motionSwitch?.addEventListener('change', () => {
    const stored = setReducedMotion(motionSwitch.checked);
    root.querySelector('[data-motion-status]').textContent = stored ? 'Saved in this browser.' :
      'Applied for this visit. Browser storage is unavailable.';
  });
  if (key === 'account' && !guest && request && root.querySelector('[data-settings-profile-editor]')) {
    connectProfileSettings(root,profile,request,setDirty,loadCharacters,savedBuilds);
  }
  if (key === 'data') connectBackupSettings(root, {getOwner:() => guest ? undefined : account?.currentUser(), getDriveRole, linkedAccounts});
  if (key === 'linked' || key === 'account') {
    const management = root.querySelector('#account-management');
    if (!management) return;
    management.append(document.querySelector('#account-settings-panels').content.cloneNode(true));
    management.querySelector(`[data-account-panel="${key === 'linked' ? 'link' : 'account'}"]`).hidden = false;
    if (guest) {
      management.classList.add('settings-locked');
      management.inert = true;
      for (const control of management.querySelectorAll('button, input, select, textarea')) control.disabled = true;
      return;
    }
    const privacy = connectPrivacy(management, account);
    if (key === 'linked') void privacy.loadOwnership();
  } else if (key === 'privacy') {
    const form = root.querySelector('#settings-form');
    if (!form) return;
    form.addEventListener('change', () => setDirty(true));
    form.onsubmit = async event => {
      event.preventDefault();
      if (guest) {
        const stored = saveCardSettings({showName:form.elements.showName.checked,showUid:form.elements.showUid.checked});
        setDirty(false);
        form.querySelector('[role=status]').textContent = stored ? 'Saved in this browser.' : 'Applied for this visit. Browser storage is unavailable.';
        return;
      }
      const submit = event.submitter;
      submit.disabled = true;
      const status = form.querySelector('[role=status]');
      const checks = Object.fromEntries([...form.querySelectorAll('input')].map(input => [input.name,input.checked]));
      try {
        const { showName,showUid,...privacy } = checks;
        const owner = account?.currentUser();
        const { profile: latest } = await request('me');
        if (typeof latest?.public !== 'boolean' || account?.currentUser() !== owner)
          throw new Error('Could not confirm your profile visibility. Try again.');
        await request('patch', { category: 'privacy', ...privacy, public:latest.public });
        saveCardSettings({ showName,showUid });
        if (form.isConnected) { setDirty(false); status.textContent = 'Settings saved.'; }
      } catch (error) {
        status.textContent = error.message;
      } finally { submit.disabled = false; }
    };
  }
}
