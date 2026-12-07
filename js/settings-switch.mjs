import { icon } from './icons.mjs?v=20261205.achievement-checklist';

export const settingsCategories = Object.freeze({
  account: {label:'Account',glyph:'nav-portrait',description:'Edit your Leyra profile, view your Discord connection and manage your account.'},
  appearance: {label:'Appearance',glyph:'spark',description:'Choose how much motion Leyra uses.'},
  linked: {label:'Linked Accounts',glyph:'users',description:'Verify and manage the Genshin UIDs connected to your Leyra account.'},
  privacy: {label:'Privacy',glyph:'shield',description:'Choose what appears on your Build Cards and what others can see on your profile.'},
  data: {label:'Data',glyph:'notes',description:'Back up your progress and move it to another browser.'},
});

export function settingsEntryRoute(route) {
  const match = route.match(/^#(settings|settings\/profile|profileedit)(?:\?(.*))?$/);
  if (!match) return '';
  const params = new URLSearchParams(match[2]);
  if (match[1] !== 'settings' && !['profile','featured-builds'].includes(params.get('section')))
    params.set('section','profile');
  return '#settings/account' + (params.size ? '?' + params : '');
}
const settingsLinks = active => `<div class="console-nav-group"><p>Sections</p>
  ${Object.entries(settingsCategories).map(([key,{label,glyph}]) => `<a class="console-section-link" href="#settings/${key}" data-settings-tab="${key}"${key === active ? ' aria-current="page"' : ''}>${icon(glyph,16)}<span>${label}</span></a>`).join('')}
</div>`;

export function settingsSwitch(active = 'account', loading = false) {
  const {label,glyph} = settingsCategories[active];
  const links = settingsLinks(active);
  return `<aside class="console-sidebar settings-sidebar-panel" data-settings-sidebar${loading ? ' inert aria-hidden="true"' : ''}>
    <div class="console-brand"><span class="console-brand-mark">${icon('spark',16)}</span>
      <div><strong>Leyra Settings</strong><span>Account and preferences</span></div></div>
    <details class="console-menu"><summary><span data-settings-current-icon>${icon(glyph,16)}</span><span data-settings-current>${label}</span></summary>
      <nav aria-label="Settings sections">${links}</nav></details>
    <nav class="console-nav" aria-label="Settings sections">${links}</nav>
  </aside>`;
}

export function paintSettingsSwitch(sidebar, active) {
  if (!sidebar) return;
  for (const link of sidebar.querySelectorAll('[data-settings-tab]')) {
    if (link.dataset.settingsTab === active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const menu = sidebar.querySelector('.console-menu');
  const summary = menu.querySelector('summary');
  const {label,glyph} = settingsCategories[active];
  menu.querySelector('[data-settings-current]').textContent = label;
  menu.querySelector('[data-settings-current-icon]').innerHTML = icon(glyph,16);
  if (menu.open && menu.contains(sidebar.ownerDocument.activeElement)) summary.focus({preventScroll:true});
  menu.open = false;
}

export function settingsHeader(key, placeholder) {
  const {label,glyph,description} = settingsCategories[key];
  const title = label;
  const text = placeholder || (value => value);
  return `<header class="settings-section-heading settings-hero" data-settings-tone="${key}">
    <span class="settings-section-icon">${placeholder ? '<span class="skeleton-shape skeleton-settings-icon"></span>' : icon(glyph,25)}</span>
    <div><h1 class="settings-kicker">${text('Settings')}</h1>
      <h2 id="settings-heading">${text(title)}</h2><p>${text(description)}</p></div>
    <span class="settings-hero-mark" aria-hidden="true">${icon(glyph,122)}</span>
  </header>`;
}
