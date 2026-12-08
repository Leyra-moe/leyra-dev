import { settingsCategories, settingsHeader, settingsSwitch } from './settings-switch.mjs?v=20261207.dev-account-parity';

const block = (kind = 'line') => `<span class="skeleton-shape skeleton-${kind}"></span>`;
const repeat = (count, render) => Array.from({ length: count }, render).join('');
const shell = (className, content) => `<div class="skeleton-shell ${className}" aria-hidden="true">${content}</div>`;
const lines = () => `${block('title')}${block()}${block('short')}`;

export function gameTiles() {
  return repeat(24, () => shell('game-tile', `${block('icon')}<span class="game-tile-copy skeleton-copy">${block()}${block('short')}</span>`));
}

export function previewTiles() {
  return repeat(6, () => shell('skeleton-preview', `${block('portrait')}${block('short')}`));
}

export function accountSkeleton() {
  return shell('skeleton-account', `${block('avatar')}<div class="skeleton-copy">${block()}${block('short')}</div>`);
}

const heading = () => `<div class="page-heading skeleton-copy">${lines()}</div>`;
const filters = (count = 3) => `<div class="skeleton-filters">${repeat(count, () => block('filter'))}</div>`;
const rows = (count = 5) => repeat(count, () => `<div class="panel skeleton-list-row">${block('avatar')}<div class="skeleton-copy">${block()}${block('short')}</div></div>`);
const tiles = (count = 8) => `<div class="skeleton-tile-grid">${repeat(count, () => `<div class="panel skeleton-preview">${block('portrait')}${block('short')}</div>`)}</div>`;
const story = () => `<div class="panel skeleton-story skeleton-copy">${lines()}${block()}${block()}${block('short')}</div>`;

export function listSkeleton(kind = 'rows', count = 5) {
  return shell('', kind === 'cards'
    ? `<div class="skeleton-list-grid">${rows(count)}</div>`
    : `<div class="skeleton-list">${rows(count)}</div>`);
}

export function achievementSkeletonParts(detail) {
  const text = value => `<span class="achievement-skeleton-text">${value}</span>`;
  const summary = `<section class="panel details achievement-overview">
    <div class="achievement-title"><div><h2>${detail ? block('achievement-mini-icon') : ''}${text(detail ? 'Wonders of the World' : 'Overall progress')}</h2>
      <p>${text(detail ? '0 of 100 completed · 100 remaining' : '0 of 1500 completed · 1500 remaining')}</p></div><strong>${text('0%')}</strong></div>
    <div class="achievement-progress">${block('achievement-bar')}</div>
    <dl class="achievement-metrics">${['Earned Primogems','Remaining Primogems',...detail ? [] : ['Completed categories']].map((label,i) =>
      `<div><dt>${text(label)}</dt><dd>${i===2 ? text('0 / 65') : `<span class="achievement-gems">${block('achievement-mini-icon')}${text(i===0 ? '0' : '1,500')}</span>`}</dd></div>`).join('')}</dl>
  </section>`;
  const results = detail
    ? `<div class="achievement-list">${repeat(8, () => `<article class="panel achievement-chain">
        <div class="achievement-stage"><span class="achievement-skeleton-check">${block('achievement-mini-icon')}</span>
          <div class="achievement-stage-copy"><strong>${block('short')}</strong><span>${block()}</span></div>
          <div class="achievement-stage-meta">${block('achievement-meta')}</div></div></article>`)}</div>`
    : `<div class="achievement-grid">${repeat(12, () => `<article class="panel achievement-category achievement-skeleton-card">
        <div class="achievement-title"><div class="achievement-skeleton-card-title">${block('achievement-emblem')}<strong>${text('Wonders of the World')}</strong></div></div>
        <p>${block('achievement-count')}</p><div class="achievement-progress">${block('achievement-bar')}</div><p>${block('achievement-gems')}</p>
      </article>`)}</div>`;
  return { summary, results };
}

export function achievementSkeleton(detail, { guest = true, preview = false } = {}) {
  const sidebar = detail ? `<aside class="panel achievement-category-sidebar">
    <div class="achievement-skeleton-category-title">${block('short')}</div>
    <div class="achievement-skeleton-category-links">${repeat(14, () =>
      `<div>${block('achievement-mini-icon')}${block('short')}</div>`)}</div></aside>` : '';
  const { summary, results } = achievementSkeletonParts(detail);
  const filters = `<div class="achievement-filters">
    ${block('achievement-search')}${block('achievement-status')}${block('achievement-options')}
    ${detail ? block('achievement-actions') : ''}</div>`;
  // The text is hidden; it preserves the exact wrapping of the guest notice.
  const note = (guest || preview) ? `<div class="achievement-storage-note achievement-skeleton-storage">
    <span>${guest ? 'Progress is saved in this browser only. Sign in and link a Genshin UID to sync it across devices.' :
    'Progress is saved in this browser only. Account sync is unavailable on this preview.'}</span>
    ${guest ? '<span class="button">Sign in</span>' : ''}</div>` : '';
  const transfers = detail ? '' : `<div class="panel achievement-toolbar"><div class="achievement-transfers"><span class="button">${block('achievement-meta')}</span><span class="button">${block('achievement-meta')}</span></div></div>`;
  return `<div class="skeleton-shell achievement-content${detail ? ' achievement-category-layout' : ''}" aria-hidden="true">
    ${sidebar}<div class="achievement-main">${transfers}${note}${summary}${filters}${results}</div></div>`;
}

export function achievementPageSkeleton(detail, options) {
  return `<section class="achievement-tracker"><header class="page-heading"><h1>Achievements</h1></header>
    ${achievementSkeleton(detail, options)}</section>`;
}

export function pageSkeletonKind(section, detail, gamePage) {
  if (gamePage) return detail ? 'game-detail' : 'directory';
  switch (section) {
    case '': case 'home': return 'homepage';
    case 'players': return detail ? 'player' : 'player-directory';
    case 'builds': case 'saved': return 'build';
    case 'users': case 'myprofile': return 'public-profile';
    case 'profileedit': case 'settings': case 'admin': return 'settings';
    case 'achievements': return detail ? 'achievement-detail' : 'achievements';
    case 'leaderboards': return detail ? 'ranking' : 'catalogue';
    case 'build-score': return 'ranking';
    case 'my-collection': return 'collection';
    case 'announcements': case 'changelog': return detail ? 'announcement-detail' : 'announcements';
    case 'support': return 'support';
    case 'about': return 'about';
    default: return 'generic';
  }
}

function skeletonStat(value = '100%') {
  return `<div><dt><svg class="skeleton-shape" aria-hidden="true"></svg><span class="skeleton-card-stat-label">&nbsp;</span></dt><dd class="skeleton-card-stat-value" style="--skeleton-value:${value}">&nbsp;</dd></div>`;
}

export function buildCardSkeleton() {
  const skill = '<span class="card-skill skeleton-shape"></span>';
  return `<div class="build-card-frame skeleton-build-frame" aria-hidden="true"><article class="personal-card skeleton-personal-card">
    <div class="card-character card-character--with-meta">
      ${block('card-art')}
      <div class="card-character-info">
        <p class="card-element">&nbsp;</p><h2 class="skeleton-uid-label">&nbsp;</h2>
        <div class="card-vitals"><span>&nbsp;</span><span>&nbsp;</span></div>
      </div>
      <div class="card-constellations">${skill.repeat(6)}</div>
      <div class="card-talents">${skill.repeat(3)}</div>
      <div class="card-character-meta"><span class="card-owner-uid skeleton-uid-label">&nbsp;</span><span class="card-character-cv skeleton-uid-label">&nbsp;</span></div>
    </div>
    <div class="card-loadout">
      <div class="card-weapon"><span class="card-weapon-art"><span class="card-weapon-icon skeleton-shape"></span></span><div class="card-weapon-info"><strong class="skeleton-uid-label">&nbsp;</strong><div class="card-weapon-values"><span class="card-weapon-stat skeleton-uid-label">&nbsp;</span></div><div class="card-weapon-tags"><span class="skeleton-uid-label">&nbsp;</span></div></div></div>
      <dl class="card-stats">${repeat(8, () => skeletonStat('4rem'))}</dl>
    </div>
    <div class="card-equipment">
      ${repeat(5, () => `<section class="card-artifact"><span class="card-artifact-icon skeleton-shape"></span><div class="card-artifact-body">
        <div class="card-artifact-main"><span class="skeleton-uid-label">&nbsp;</span></div>
        <dl class="card-substats">${repeat(4, () => skeletonStat('3.2ch'))}</dl>
        <span class="card-artifact-cv skeleton-uid-label">&nbsp;</span>
      </div></section>`)}
    </div>
    <span class="card-footer-brand skeleton-uid-label">&nbsp;</span><footer class="personal-card-foot"><span class="skeleton-uid-label">&nbsp;</span><span class="skeleton-uid-label">&nbsp;</span></footer>
  </article></div>`;
}

export function profileBuildSkeleton({ standalone = false } = {}) {
  return `<div class="build-switcher" aria-hidden="true"></div><div id="build-card-view" aria-hidden="true">${buildCardSkeleton()}</div>
    <div class="actions card-actions skeleton-build-actions" aria-hidden="true">${repeat(4, () => '<span class="button build-action-icon skeleton-uid-label">&nbsp;</span>')}</div>
    ${standalone ? '<div class="panel details artifact-analysis skeleton-build-analysis" aria-hidden="true"><span class="skeleton-shape"></span></div>' : ''}`;
}

function endgameSkeleton() {
  return `<section class="endgame"><div class="endgame-grid">${['abyss','theater','stygian'].map(key =>
    `<article class="endgame-card endgame-card--${key}"><span class="endgame-icon skeleton-shape"></span>
      <div class="endgame-copy"><h3>${block('short')}</h3><p class="endgame-value">${block('filter')}</p><p class="endgame-sub">${block('short')}</p></div></article>`
  ).join('')}</div></section>`;
}

function uidProfileSkeleton() {
  return shell('skeleton-uid-page', `<div class="uid-profile-toolbar skeleton-uid-toolbar">${block('updated')}</div>
    <section class="panel details">
      <div class="uid-banner has-namecard skeleton-player">
        <span class="uid-namecard-back skeleton-uid-back skeleton-shape"></span>
        <div class="skeleton-uid-actions">${block('dot')}${block('dot')}</div>
        <div class="uid-profile-header"><div class="uid-profile-identity">${block('profile-avatar')}<div class="skeleton-copy">${block('title')}${block('short')}${block()}</div></div></div>
        <div class="uid-profile-stats">${repeat(4, () => `<div><span class="uid-stat-icon skeleton-shape"></span><strong class="skeleton-uid-label">&nbsp;</strong><span class="skeleton-uid-label">&nbsp;</span></div>`)}</div>
      </div>
      ${endgameSkeleton()}
      <div class="build-section-heading skeleton-uid-build-heading"><h2 class="skeleton-uid-label">&nbsp;</h2><span class="current-builds-toggle skeleton-uid-label">&nbsp;</span></div>
      <div class="profile-character-strip skeleton-uid-strip"><nav class="character-selector">${repeat(18, () => `<span class="portrait-choice"><span class="portrait-frame"><span class="selector-image skeleton-shape"></span></span><span class="skeleton-uid-label">&nbsp;</span></span>`)}</nav></div>
      <p></p>${profileBuildSkeleton()}
    </section>`);
}

export function collectionGridSkeleton(section = 'characters') {
  const weapon = section === 'weapons';
  return repeat(18, () => `<article class="collection-character${weapon ? ' collection-weapon' : ''}" aria-hidden="true">
    <div class="collection-card-detail"><span class="collection-portrait${weapon ? ' collection-weapon-portrait' : ''} skeleton-shape"></span><span class="skeleton-shape skeleton-collection-name"></span>
    ${weapon ? '<span class="collection-progression"><span class="skeleton-shape skeleton-collection-name"></span></span>' : ''}</div>
  </article>`);
}

function collectionPageSkeleton(back) {
  const shape = cls => `<span class="skeleton-shape skeleton-collection-${cls}"></span>`;
  return shell('skeleton-collection-page', `${back}
    <div class="collection-toolbar">
      <div class="collection-heading"><div>${shape('title')}${shape('caption')}</div><div class="collection-heading-actions">${shape('button')}${shape('button')}</div></div>
      <div class="collection-nav">${shape('tabs')}${shape('caption')}</div>
      <div class="collection-controls">
        <div class="collection-search-tools">${shape('search')}${shape('filter-button')}</div>
        <div class="collection-character-facets">
          <div class="collection-element-filters">${repeat(8, () => shape('facet'))}</div>
          <div class="collection-rarity-filters">${repeat(3, () => shape('facet'))}</div>
        </div>
        ${shape('owned')}
      </div>
      
    </div>
    <div class="collection-grid" data-collection-section="characters">${collectionGridSkeleton()}</div>`);
}

// Keep the real tab chrome and form geometry instead of a generic two-column card.
const settingsSilhouette = words => `<span class="settings-sk-text">${words}</span>`;
const settingsControl = (title, help) => `<div class="settings-switch-row">
  <div class="settings-switch-copy"><strong>${settingsSilhouette(title)}</strong>
  ${help ? `<small>${settingsSilhouette(help)}</small>` : ''}</div>${block('settings-toggle')}</div>`;
const settingsCard = (title, description, rows, locked = false) => `<fieldset class="settings-card">
  <legend class="sr-only">${title}</legend><div class="settings-card-heading">
    <span class="settings-card-icon">${block('settings-icon')}</span>
    <div><h3>${settingsSilhouette(title)}</h3><p>${settingsSilhouette(description)}</p></div>
    ${locked ? `<span class="settings-state">${settingsSilhouette('Sign-in required')}</span>` : ''}
  </div><div class="settings-switch-list">${rows.join('')}</div></fieldset>`;
const settingsButton = label => `<span class="button settings-sk-button">${label}</span>`;
const settingsForm = (cards, grouped = false) => `<div class="account-form settings-form">
  <div class="settings-group-grid${grouped ? ' has-columns' : ''}">${cards.join('')}</div>
  <div class="settings-save-row">${settingsButton('Save Changes')}</div></div>`;

function settingsManagementSkeleton(key) {
  // Reuse the inert account template's geometry. Replace images before the
  // result is mounted, so opening the placeholder never fetches the guide.
  const ownerDocument = globalThis.document;
  const panel = ownerDocument?.querySelector('#account-settings-panels')?.content
    .querySelector(`[data-account-panel="${key}"]`)?.cloneNode(true);
  if (!panel) return '';
  panel.hidden = false;
  panel.querySelectorAll('[hidden]').forEach(node => node.parentNode?.removeChild(node));
  for (const image of panel.querySelectorAll('img')) {
    const placeholder = ownerDocument.createElement('span');
    placeholder.className = 'skeleton-shape skeleton-settings-image';
    image.replaceWith(placeholder);
  }
  for (const input of panel.querySelectorAll('input')) input.classList.add('skeleton-shape', 'skeleton-settings-field');
  for (const button of panel.querySelectorAll('button')) {
    button.classList.add(button.querySelector('.skeleton-settings-image') ? 'settings-sk-image-button' : 'settings-sk-button');
    button.type = 'button';
  }
  const walker = ownerDocument.createTreeWalker(panel, 4); // NodeFilter.SHOW_TEXT.
  const text = [];
  while (walker.nextNode()) {
    if (walker.currentNode.textContent.trim()) text.push(walker.currentNode);
  }
  for (const node of text) {
    if (node.parentElement.closest('button')) continue;
    const silhouette = ownerDocument.createElement('span');
    silhouette.className = 'settings-sk-text';
    node.replaceWith(silhouette);
    silhouette.append(node);
  }
  return `<div id="account-management" inert>${panel.outerHTML}</div>`;
}

function settingsPageSkeleton(key, guest) {
  key = Object.hasOwn(settingsCategories, key) ? key : 'account';
  const panels = {
    appearance: () => {
      const motion = settingsCard('Motion', 'Applies immediately in this browser.', [
        settingsControl('Reduce motion', 'Pause rotating icons and artwork and reduce visual effects. Your device’s reduced-motion setting is always respected.'),
      ]);
      return `<div class="settings-group-grid settings-appearance-groups">
        <div class="settings-motion-panel">${motion}</div>
      </div>`;
    },
    privacy: () => settingsForm([
      settingsCard('Build Card privacy', 'These preferences are saved in this browser.', [
        settingsControl('Show player name','Include the name on Build Cards and PNG exports.'),
        settingsControl('Show UID','Include the UID on Build Cards and PNG exports.'),
      ]),
      settingsCard('Profile visibility','Control what other players can see.', [
        settingsControl('Show verified Genshin accounts and profile links'),
      ], guest),
    ], true),
    linked: () => `<div class="settings-card settings-management-card settings-linked-card">${settingsManagementSkeleton('link')}</div>`,
    account: () => `<div class="settings-account-unified">
      ${guest ? '' : `${profileSettingsBodySkeleton(false)}<div class="settings-card settings-account-actions">${settingsManagementSkeleton('account')}</div>`}
      <div class="settings-card settings-identity-card">
        <div class="settings-card-heading"><span class="settings-card-icon">${block('settings-icon')}</span>
          <div><h3>${settingsSilhouette('Discord connection')}</h3><p>${settingsSilhouette('Your sign-in method for Leyra.')}</p></div></div>
        <div class="settings-discord">${block('settings-icon')}<div><strong>${settingsSilhouette(guest ? 'Not connected' : 'Discord account')}</strong>
          <p>${settingsSilhouette(guest ? 'Sign in to manage your account.' : 'Joined •••••••••')}</p></div></div>
        ${guest ? settingsButton('Sign in') : ''}
      </div>
    </div>`,
    data: () => `<div class="settings-data-grid">
      <div class="settings-card settings-backup-card">
        <div class="settings-card-heading"><span class="settings-card-icon">${block('settings-icon')}</span>
          <div><h3>${settingsSilhouette('Data backup')}</h3><p>${settingsSilhouette('Export one file or review a backup before restoring it.')}</p></div></div>
        <div class="actions settings-backup-actions">${settingsButton('Export JSON')}${settingsButton('Import JSON')}</div>
      </div>
      <div class="settings-card settings-backup-scope">
        <div class="settings-card-heading"><span class="settings-card-icon">${block('settings-icon')}</span>
          <div><h3>${settingsSilhouette('What’s in the file?')}</h3><p>${settingsSilhouette('Progress saved in this browser.')}</p></div></div>
        <ul class="settings-backup-items">${['Wish Counter', 'My Collection', 'Achievements', 'Showcase and Calculator favorites'].map(label => `<li>${settingsSilhouette(label)}</li>`).join('')}</ul>
        <p>${settingsSilhouette('Keep this file private: it may contain Genshin UIDs.')}</p>
      </div>
    </div>`,
  };
  return shell('settings-loading', `<div class="settings-tabs-view console-layout settings-console-layout">
    ${settingsSwitch(key,true)}
    <div class="settings-layout settings-redesign settings-tabs-layout">
      <section class="settings-content settings-workspace">
        ${settingsHeader(key,settingsSilhouette)}
        ${panels[key]()}
        ${guest && !['data','account'].includes(key) ? `<div class="settings-guest-note settings-guest-footer"><div><strong>${settingsSilhouette('Account settings')}</strong>
          <p>${settingsSilhouette('Sign in with Discord to change settings tied to your Leyra account.')}</p></div>
          <span class="button settings-sk-button">${block('settings-discord-icon')} Sign in</span></div>` : ''}
      </section>
    </div>
  </div>`);
}

function profileSettingsBodySkeleton(guest) {
  const title = value => settingsSilhouette(value);
  if (guest) return `<section class="settings-card settings-profile-unavailable"><h3>${title('Leyra profile')}</h3>
    <p>${title('Sign in to edit your Leyra profile.')}</p></section>`;
  const button = label => `<button class="button settings-sk-button" type="button" disabled>${label}</button>`;
  const select = label => `<select class="settings-sk-select" disabled><option>${label}</option></select>`;
  const field = label => `<label>${settingsSilhouette(label)}<input class="skeleton-shape skeleton-settings-field" disabled></label>`;
  const header = (title, help) => `<h3>${settingsSilhouette(title)}</h3><p>${settingsSilhouette(help)}</p>`;
  return `<div class="settings-profile-layout" inert>
      <section class="settings-card settings-profile-main">
        ${header('Profile appearance', 'Edit your name, bio, picture and banner.')}<div class="account-form user-editor">
          <div class="user-upload">${field('Banner image URL')}${button('Remove banner')}<small></small></div>
          <div class="user-upload"><strong>${settingsSilhouette('Profile picture')}</strong>
            <div class="user-upload-target avatar skeleton-shape"></div>${button('Remove profile picture')}</div>
          <div class="user-editor-fields">${field('Display name')}</div>
          <label>${settingsSilhouette('Biography')}<textarea class="skeleton-shape skeleton-settings-field" rows="3" disabled></textarea></label>
          ${button('Save Changes')}<p></p>
        </div>
      </section>
      <div class="settings-profile-features">
      </div>
    </div>`;
}

const loadingHeading = (title, className = '', subtitle = '') =>
  `<header class="page-heading ${className}"><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</header>`;
const routeBackSkeleton = () => '<span class="back skeleton-route-back"><span>←</span> Back</span>';

function calculatorSkeleton() {
  const silhouette = value => `<span class="achievement-skeleton-text">${value}</span>`;
  const level = (label, suggestion = false) => `<div><label>${label}</label><input class="skeleton-shape" type="number" disabled>${suggestion ? '<p></p>' : ''}</div>`;
  return `${loadingHeading('Upgrade Calculator', 'game-heading planner-page-heading', 'Pick a character and see exactly what to farm.')}
    ${shell('planner-loading', `<div class="planner-layout" inert>
      <form class="panel planner-inputs"><div class="planner-choice">
        <button type="button" class="planner-portrait-trigger" disabled><span class="planner-portrait skeleton-shape"></span><span class="planner-swap">⇄</span></button>
        <div class="planner-character-summary"><span class="planner-character-caption">Character</span>
          <div class="planner-character-name-row"><strong class="planner-character-name">${silhouette('Choose a character')}</strong></div>
          <p class="planner-character-hint">${silhouette('Select the portrait to switch.')}</p><p>${silhouette('Loading character data…')}</p>
        </div></div>
        <div class="planner-progression">${level('Current level',true)}<span class="planner-arrow">→</span>${level('Target level')}
          <div class="planner-presets">${[70,80,90].map(value=>`<button type="button" class="skeleton-shape" disabled>${value}</button>`).join('')}</div></div>
        <section class="planner-talent-plan"><h2>Talents</h2><p class="planner-talent-intro">${silhouette('Choose a character to plan talents.')}</p></section><p></p>
      </form>
      <section class="panel planner-result"><div class="planner-result-heading"><h2>Materials needed</h2></div>
        <div><p class="planner-empty planner-result-empty">${silhouette('Choose a character to see what you need.')}</p></div></section>
    </div>`)}`;
}

function announcementsSkeleton(detail, back) {
  const meta = `<p class="home-news-meta">${block('route-short-line')}</p>`;
  if (detail) return shell('', `${back}<section class="panel details prose route-article-loading">${meta}
    <h1>${block('route-title')}</h1><p>${block('line')}</p><div class="announcement-body skeleton-copy">${block()} ${block()} ${block('short')}</div>
    ${block('route-short-line')}</section>`);
  return `${shell('',back)}${loadingHeading('Announcements')}${shell('', `<div class="home-announcement-list">
    ${repeat(5, () => `<article class="home-news-card route-news-loading">${meta}<h3>${block('route-card-title')}</h3>
      <p>${block('line')}</p><span class="home-text-link">${block('route-short-line')}</span></article>`)}</div>`)}`;
}

function supportPageSkeleton(guest, back) {
  const card = (linesCount, buttons) => `<section class="panel details settings-content route-support-loading">
    <h2>${block('route-card-title')}</h2><p>${repeat(linesCount, () => block('line'))}</p>
    <div class="actions">${repeat(buttons, () => block('route-action'))}</div></section>`;
  return `${shell('',back)}${loadingHeading('Support')}${shell('', guest
    ? `<div class="guest-settings-layout">${card(2, 2)}${card(1, 1)}</div>`
    : `<div class="route-support-tickets">${block('route-action')}<div class="admin-results">${rows(4)}</div></div>`)}`;
}

function aboutSkeleton(back) {
  return `${shell('',back)}${loadingHeading('About Leyra', '', 'Beyond your build.')}${shell('', `
    <section class="panel details prose route-about-loading">${repeat(3, () => `
      <h2>${block('route-card-title')}</h2><p>${block('line')}${block('line')}${block('short')}</p>`)}</section>`)}`;
}

function publicProfileLoading() {
  return shell('', `<section class="user-profile leyra-profile">
    <header class="panel leyra-profile-hero"><div class="leyra-profile-banner leyra-profile-banner--empty skeleton-shape"></div>
      <div class="leyra-profile-main"><div class="leyra-profile-avatar"><span class="user-profile-avatar skeleton-shape"></span></div>
        <div class="leyra-profile-name"><div class="leyra-profile-kicker">${block('route-short-line')}</div><h1>${block('route-title')}</h1><div class="leyra-profile-badges">${block('route-chip')}</div>
          <p class="leyra-profile-meta">${block('route-short-line')}</p></div>
        <div class="leyra-profile-actions">${block('route-action')}</div>
      </div></header>
    <section class="leyra-profile-section leyra-profile-accounts-panel"><div class="leyra-profile-section-heading"><h2>${block('route-card-title')}</h2></div>
      <ul class="leyra-genshin-accounts"><li><div class="leyra-genshin-card">
        <div class="leyra-genshin-top"><span class="leyra-genshin-avatar skeleton-shape"></span><div class="leyra-genshin-name">${block('route-short-line')}</div></div>
        <div class="leyra-genshin-stats">${repeat(3, () => '<div>' + block('route-chip') + '</div>')}</div>
        <div class="leyra-genshin-profile-metrics"><div class="leyra-overview-stats">${repeat(6, () => '<div class="leyra-overview-tile skeleton-shape"></div>')}</div></div>
      </div></li></ul></section>
    <section class="leyra-profile-section leyra-profile-showcase"><div class="leyra-profile-section-heading"><h2>${block('route-card-title')}</h2>${block('route-action')}</div>
      <div class="leyra-profile-showcase-filter">${block('route-chip')}</div>
      <div class="profile-character-strip"><div class="character-selector">${repeat(6,()=> '<span class="portrait-choice"><span class="leyra-profile-portrait-placeholder skeleton-shape"></span></span>')}</div></div></section>
  </section>`);
}

function databaseDetailLoading(back, category) {
  return shell('database-detail-loading', `${back}<div class="game-detail">
    <section class="game-banner"><div class="game-banner-art skeleton-shape"></div><div>
      <p class="game-kicker">${block('route-short-line')}</p><h1>${block('route-title')}</h1>
      <p>${block('line')}</p><p>${block('short')}</p>
      <dl class="game-facts">${repeat(category === 'characters' ? 5 : category === 'weapons' ? 2 : 0,
        () => `<div><dt>${block('route-short-line')}</dt><dd>${block('short')}</dd></div>`)}</dl>
    </div></section>
    <section class="game-section"><h2>${block('route-card-title')}</h2>
      <div class="skeleton-copy">${block('line')}${block('short')}</div></section></div>`);
}

export function pageSkeleton(kind, { withBack = true, settingsTab, settingsGuest = true, achievementsPreview = false, gameCategory } = {}) {
  const back = withBack ? block('back') : '';
  const routeBack = withBack ? routeBackSkeleton() : '';
  switch (kind) {
    case 'player-directory':
      return shell('', `${back}${heading()}${filters(2)}<div class="skeleton-list-grid">${rows(8)}</div>`);
    case 'build':
      return shell('', `${back}${heading()}${profileBuildSkeleton({ standalone:true })}`);
    case 'collection':
      return collectionPageSkeleton(back);
    case 'calculator':
      return calculatorSkeleton();
    case 'ranking':
      return shell('', `${back}${heading()}${filters(3)}<div class="skeleton-list">${rows(8)}</div>`);
    case 'catalogue':
      return shell('', `${back}${heading()}${filters(2)}${tiles(12)}`);
    case 'achievements':
    case 'achievement-detail':
      return (withBack ? '<span class="back achievement-skeleton-back" aria-hidden="true"><span>←</span> Back</span>' : '') +
        achievementPageSkeleton(kind === 'achievement-detail', { guest: settingsGuest, preview: achievementsPreview });
    case 'profile-settings':
      return settingsPageSkeleton('profile',settingsGuest);
    case 'settings-layout':
      return settingsPageSkeleton(settingsTab, settingsGuest);
    case 'settings':
      return shell('', `${back}${heading()}<div class="skeleton-settings-layout"><div class="panel skeleton-story skeleton-copy">${lines()}${block('short')}</div>${story()}</div>`);
    case 'support':
      return supportPageSkeleton(settingsGuest, routeBack);
    case 'announcements':
    case 'announcement-detail':
      return announcementsSkeleton(kind === 'announcement-detail', routeBack);
    case 'about':
      return aboutSkeleton(routeBack);
    case 'article':
      return shell('', `${back}${heading()}${story()}`);
    case 'directory':
      return shell('', `${back}<div class="page-heading game-heading">${block('title')}</div><div class="skeleton-filters">${repeat(5, () => block('filter'))}</div><div class="game-grid">${gameTiles()}</div>`);
    case 'game-detail':
      return databaseDetailLoading(routeBack, gameCategory);
    case 'player':
      return uidProfileSkeleton();
    case 'public-profile':
      return publicProfileLoading();
    default:
      return shell('', `${back}${heading()}${story()}`);
  }
}

/* Mirror the selected leaderboard shell without pulling in artwork or fake scores. */
export function buildScoreSkeleton(selected, markup) {
  if (markup) return rankingLayoutSkeleton(markup,selected);
  const back = '<div class="ranking-skeleton-back skeleton-shape" aria-hidden="true"></div>';
  if (!selected) return pageSkeleton('ranking',{withBack:false});
  const picker = `<aside class="panel ranking-desktop-picker ranking-skeleton-picker" aria-hidden="true">${block('short')}${block('filter')}<div>${repeat(8, () => block('filter'))}</div>${repeat(14, () => block('line'))}</aside>`;
  const header = `<div class="ranking-toolbar ranking-character-header ranking-skeleton-header"><div class="skeleton-copy">${block('title')}${block('filter')}<div class="ranking-skeleton-stats">${repeat(3, () => block('filter'))}</div>${block('short')}</div></div>`;
  const columns = ['rank','player','weapon','constellation','artifact','rv','cv'];
  const sample = value => columns.map(c => `<${value} class="ranking-${c}-cell ${c === 'rv' ? 'ranking-score-cell ranking-rv-cell' : c === 'cv' ? 'ranking-score-cell ranking-cv-cell' : ''}">${block(c === 'player' ? 'short' : 'line')}</${value}>`).join('');
  return back + `<div class="page-heading ranking-skeleton-heading" aria-hidden="true"><h1><span class="skeleton-shape">Character Leaderboards</span></h1><p><span class="skeleton-shape">Compare builds for the same character using role-specific Roll Value scores.</span></p></div>
    <div class="build-ranking-layout character-rankings-selected" aria-hidden="true">${picker}<section class="panel details build-ranking-results">${header}<div class="table-wrap"><table class="ranking-table"><colgroup><col class="ranking-col-rank"><col class="ranking-col-player"><col class="ranking-col-character ranking-col-weapon"><col class="ranking-col-cons"><col class="ranking-col-artifact"><col class="ranking-col-value ranking-col-rv"><col class="ranking-col-value ranking-col-cv"></colgroup><thead><tr>${sample('th')}</tr></thead><tbody>${repeat(20, () => '<tr>'+sample('td')+'</tr>')}</tbody></table></div></section></div>`;
}

/* Reuse the real heading, picker, breakpoints and table shell, without loading assets. */
function rankingLayoutSkeleton(markup,selected) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const fragment = template.content;
  fragment.querySelector('dialog.character-filter-dialog')?.remove();
  const body = fragment.querySelector('.ranking-table tbody');
  const extraStats = fragment.querySelectorAll('.ranking-table thead .ranking-stat-cell').length;
  if (body) body.innerHTML = repeat(20, i => `<tr class="ranking-build-row ranking-loading-row"><td class="ranking-rank-cell"><button class="ranking-open-build" type="button">${i + 1}</button></td><td class="ranking-player-cell"><span class="identity"><span class="avatar skeleton-shape"></span><span class="ranking-player-name skeleton-shape" style="width:${50 + (i * 13) % 46}px"></span></span></td><td class="ranking-weapon-cell"><span class="ranking-loadout"><span class="ranking-loading-gear skeleton-shape"></span><span class="ranking-loading-word skeleton-shape"></span></span></td><td class="ranking-constellation-cell"><span class="ranking-loading-number skeleton-shape"></span></td><td class="ranking-artifact-cell"><span class="ranking-loading-gear skeleton-shape"></span></td><td class="ranking-score-cell ranking-rv-cell"><span class="ranking-loading-number skeleton-shape"></span></td><td class="ranking-score-cell ranking-cv-cell"><span class="ranking-loading-number skeleton-shape"></span></td>${repeat(extraStats, () => '<td class="ranking-stat-cell"><span class="ranking-loading-number skeleton-shape"></span></td>')}</tr>`);
  for (const node of fragment.querySelectorAll('[src],[srcset],[href],[id],[aria-controls],[aria-labelledby],[data-fallback]')) {
    for (const attr of ['src','srcset','href','id','aria-controls','aria-labelledby','data-fallback']) node.removeAttribute(attr);
  }
  fragment.querySelector('.ranking-character-header')?.style.removeProperty('--ranking-artwork');
  const back = selected ? '<a class="back ranking-loading-back" aria-hidden="true" inert><span>←</span> Back</a>' : '';
  for (const node of fragment.children) {
    node.classList.add('ranking-loading-layout');
    node.setAttribute('inert', '');
    node.setAttribute('aria-hidden', 'true');
  }
  return back + template.innerHTML;
}
