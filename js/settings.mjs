import { backupSettings, connectBackupSettings } from './settings-backup.mjs?v=20261206.backup';
import { motionPreference, setReducedMotion, userReducedMotion } from './motion-preference.mjs?v=20261205.reduce-motion';
import { linkRoute, navigate } from './routes.mjs?v=20261206.dev-review';
import { escapeText } from './views.mjs?v=20261206.showcase-single';
import { connectPrivacy } from './account-privacy.mjs?v=20261206.scoring-v2';
import { userEditor, connectUserEditor, connectFeatured, connectFeaturedTeam } from './user-profile.mjs?v=20261206.showcase-single';

import { icon } from './icons.mjs?v=20261205.achievement-checklist';

import { settingsCategories as categories, settingsSwitch } from './settings-switch.mjs?v=20261205.settings-switch';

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
export function profileSettingsPage(root, profile, request, setDirty, loadCharacters, { savedBuilds = true } = {}) {
  const team=profile.featuredTeam;
  root.innerHTML = `<div class="page-heading"><h1>Profile Settings</h1></div>
    <div class="profile-settings-sections">
      <section class="panel details settings-content"><h2>Profile</h2>${userEditor(profile)}</section>
      <section class="panel details profile-showcase-settings" id="featured-build-settings">
        <h2>Featured Builds</h2><p>Choose up to three public Build Cards.</p>
        <ol class="profile-edit-order"></ol>
        <div class="actions"><select aria-label="Public build"></select><button class="button" type="button" data-add>Add build</button></div>
        <button class="button primary" type="button" data-save>Save Featured Builds</button><p role="status"></p>
      </section>
      <section class="panel details profile-showcase-settings">
        <h2>Featured Team</h2><p>Choose four characters for your public profile.</p>
        <form class="account-form" id="featured-team-form">
          <label>Team name (optional)<input name="name" maxlength="48" value="${escapeText(team?.name??'')}"></label>
          <label>Description (optional)<input name="description" maxlength="120" value="${escapeText(team?.description??'')}"></label>
          <ol class="profile-edit-order"></ol>
          <div class="actions"><select name="character" aria-label="Team character"></select><button class="button" type="button" data-add>Add character</button></div>
          <div class="actions"><button class="button primary" type="submit">Save Featured Team</button><button type="button" class="button" data-remove-team>Remove Team</button></div>
          <p role="status"></p>
        </form>
      </section>
    </div>`;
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

export function settingsPage(root, key, profile, account, request, cardSettings, saveCardSettings, setDirty, {guest = false, signIn, linkedAccounts} = {}) {
  key = Object.hasOwn(categories, key) ? key : 'appearance';
  const identity = guest ? {} : account.identity();
  const tab = categories[key];
  const content = {
    appearance: () => {
      const motion = settingsGroup('Motion', 'Applies immediately in this browser.', 'spark', [
        checkbox('reduceMotion','Reduce motion',userReducedMotion(),
          'Pause rotating icons and artwork and reduce visual effects. Your device’s reduced-motion setting is always respected.'),
      ]);
      const navigation = settingsGroup('Navigation', 'Customize your account button.', 'nav-portrait', [
        checkbox('headerName','Show my Leyra display name',identity.headerName,'Display your Leyra name next to your profile picture.'),
      ],guest);
      return `<div class="settings-group-grid settings-appearance-groups">${motion}
        <p class="settings-motion-status" data-motion-status role="status"></p>
        ${guest ? navigation : settingsForm([navigation])}
      </div>`;
    },
    linked: () => '<div class="settings-card settings-management-card"><div id="account-management"></div></div>',
    privacy: () => settingsForm([
      settingsGroup('Build Card privacy','These preferences are saved in this browser.','builds',[
        checkbox('showName','Show player name',cardSettings.showName,'Include the name on Build Cards and PNG exports.'),
        checkbox('showUid','Show UID',cardSettings.showUid,'Include the UID on Build Cards and PNG exports.'),
      ]),
      settingsGroup('Profile visibility','Control what other players can see.','shield',[
        checkbox('public','Make my Leyra profile public',profile.public),
        checkbox('showAccounts','Show verified Genshin accounts and profile links',profile.showAccounts),
        checkbox('showFeatured','Show Featured Builds that visitors can access',profile.showFeatured),
      ],guest),
    ],false,true),
    account: () => `<div class="settings-card settings-management-card">${guest
      ? '<div class="settings-discord settings-locked"><strong>No Discord account connected</strong></div>'
      : `<div class="settings-discord">${identity.avatar ? `<img class="avatar" src="${escapeText(identity.avatar)}" alt="" referrerpolicy="no-referrer">` : ''}
      <div><strong>${escapeText(identity.name)}</strong><p>Connected Discord account</p></div></div>
      <p>Joined ${profile.joinedAt ? new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(profile.joinedAt)) : '—'}</p>`}
      <div id="account-management"></div></div>${backupSettings()}`,
  };
  const markup = `<div class="settings-tabs-view">
    ${settingsSwitch(key)}
    <div class="page-heading settings-page-heading"><h1>Settings</h1></div>
    <div class="settings-layout settings-redesign settings-tabs-layout">
      <section class="settings-content settings-workspace" aria-labelledby="settings-heading">
        <header class="settings-section-heading"><span class="settings-section-icon">${icon(tab.glyph,22)}</span>
          <div><h2 id="settings-heading">${tab.label}</h2><p>${tab.description}</p></div></header>
        ${content[key]()}
        ${guest ? `<div class="settings-guest-note settings-guest-footer">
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
    for (const link of root.querySelectorAll('.settings-tabs-switch a')) {
      if (linkRoute(link) === '#settings/' + key) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    const panel = root.querySelector('.settings-workspace');
    if (!motionPreference.matches)
      panel.animate([{ opacity:0.65, transform:'translateY(3px)' },{ opacity:1, transform:'none' }],
        { duration:180, easing:'ease-out' });
  } else {
    root.innerHTML = markup;
    root.querySelector('.settings-tabs-switch').addEventListener('click', event => {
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
  if (key === 'account') connectBackupSettings(root, {getOwner:() => account?.currentUser(), linkedAccounts});
  if (key === 'linked' || key === 'account') {
    const management = root.querySelector('#account-management');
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
  } else {
    const form = root.querySelector('#settings-form');
    if (!form) return;
    if (!guest || key === 'privacy') form.addEventListener('change', () => setDirty(true));
    form.onsubmit = async event => {
      event.preventDefault();
      if (guest) {
        if (key !== 'privacy') return;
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
        if (key === 'appearance') await account.update({ leyra_show_header_name: checks.headerName }, account.currentUser());
        else {
          const { showName,showUid,...privacy } = checks;
          await request('patch', { category: 'privacy', ...privacy });
          saveCardSettings({ showName,showUid });
        }
        if (form.isConnected) { setDirty(false); status.textContent = 'Settings saved.'; }
      } catch (error) {
        status.textContent = error.message;
      } finally { submit.disabled = false; }
    };
  }
}
