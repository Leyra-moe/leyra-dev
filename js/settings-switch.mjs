import { icon } from './icons.mjs?v=20261205.achievement-checklist';

export const settingsCategories = Object.freeze({
  account: {label:'Account',glyph:'nav-portrait',description:'Edit your Leyra profile, view your Discord connection and manage your account.'},
  appearance: {label:'Appearance',glyph:'spark',description:'Tune how Leyra looks and moves.'},
  linked: {label:'Linked Accounts',glyph:'users',description:'Verify and manage the Genshin UIDs connected to your Leyra account.'},
  privacy: {label:'Privacy',glyph:'shield',description:'Choose what appears on your Build Cards and what others can see on your profile.'},
  data: {label:'Data',glyph:'notes',description:'Back up your progress and move it to another browser.'},
});

export function settingsSwitch(active = 'appearance', loading = false) {
  return `<nav class="calendar-switch section-switch settings-tabs-switch" aria-label="Settings sections"${loading ? ' inert aria-hidden="true"' : ''}>
    ${Object.entries(settingsCategories).map(([key,{label,glyph}]) => `<a href="#settings/${key}" data-settings-tab="${key}"${key === active ? ' aria-current="page"' : ''}>${icon(glyph,16)}<span>${label}</span></a>`).join('')}
  </nav>`;
}

export function settingsHeader(key, placeholder) {
  const {label,glyph,description} = settingsCategories[key];
  const text = placeholder || (value => value);
  return `<header class="settings-section-heading settings-hero" data-settings-tone="${key}">
    <span class="settings-section-icon">${placeholder ? '<span class="skeleton-shape skeleton-settings-icon"></span>' : icon(glyph,25)}</span>
    <div><h1 class="settings-kicker">${text('Settings')}</h1>
      <h2 id="settings-heading">${text(label)}</h2><p>${text(description)}</p></div>
    <span class="settings-hero-mark" aria-hidden="true">${icon(glyph,122)}</span>
  </header>`;
}
