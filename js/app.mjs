import { settingsEntryRoute } from './settings-switch.mjs?v=20261207.account-settings';
import { pageMetadata } from './public-page-meta.mjs?v=20261221.dev-wish-tracker';
import { leaderboardHeading, leaderboardTitle, leaderboardPublicIntro } from './leaderboard-public.mjs?v=20261207.page-titles';
import { connectShowcaseHero } from './showcase-hero.mjs?v=20261205.showcase-help';
import { createShowcaseDiscovery } from './showcase-discovery.mjs?v=20261205.showcase-discover';
import { connectShowcaseShelfDrag } from './showcase-shelf-drag.mjs?v=20261205.showcase-live-search';
import { paintShowcaseNamecard } from './showcase-namecard.mjs?v=20261205.showcase-namecards';
import { connectRecentShowcases, rememberShowcase, recentShowcases } from './showcase-recent.mjs?v=20261207.uid-links';
import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { connectLeaderboardFavorites } from './leaderboard-favorites.mjs?v=20261208.public-skeleton-parity';
import { connectRoutes, currentRoute, isReturnRoute, linkRoute, navigate, normalizeLegacyRoute, routeHref } from './routes.mjs?v=20261220.moe-host';
import { uidProfileRoute } from './uid-profile-route.mjs?v=20261204.leyra-dev-showcase-path';
import { skyForRoute } from './page-sky.mjs?v=20261205.quiet-route-skies';
import { connectArtifactAnalyzer } from './artifact-analyzer.mjs?v=20261218.dev-public-showcase-rebase';
import { rankingPageFor, buildScorePage, connectRankingLeaders, isBuildScoreCharacter, connectCharacterFilter, replaceRankingResults, boardForKey, firstModeKey, rankingBoards, setRankingBoards, characterBuildScoreLink } from './build-score.mjs?v=20261208.leaderboard-square-portraits';
import { clearShowcase, loadBuild, loadShowcase } from './showcase-cache.mjs?v=20261218.dev-public-showcase-rebase';
import { personalCard } from './personal-card.mjs?v=20261215.test-fixes';
import { leaderboardsEnabled } from './features.mjs';
import { connectShowcaseBuildsInfo } from './showcase-builds-info.mjs?v=20261209.inline-showcase-save';
import { connectProfileRefresh, createRefreshToast } from './profile-refresh.mjs?v=20261221.showcase-refresh-badges';
import { createShowcaseRefreshBadges, paintShowcaseRefreshBadges } from './showcase-refresh-badges.mjs?v=20261221.showcase-refresh-badges';
import { looksLikeUid, uidRegion } from './regions.mjs';
import { connectAccount, accessToken, accountSettings } from './auth.mjs?v=20261218.studio-draft-import';
import { api, setApiSessionProvider } from './api.mjs?v=20261215.one-version';
import { loadDevShowcaseUid, readDevShowcaseProfile, readPublicDevShowcase } from './dev-public-showcase.mjs?v=20261218.dev-public-showcase-rebase';
import { isPublicId } from './data.mjs?v=20261206.release-v2';
import { connectDirectoryTools } from './showcase-directory-tools.mjs?v=20261206.directory-tools';
import { catalogue } from './game.mjs?v=20261207.build-card-release';
import { readCollectionAccounts } from './collection-accounts.mjs?v=20261205.uid-collections';
import { icon } from './icons.mjs?v=20261206.release-v2';
import { downloadCard, placeDesktopCV, updateBuildCardDisplay } from './card.mjs?v=20261219.leyra-dev';
import { connectLocalSplashControls, paintLocalSplash } from './card-local-splash.mjs?v=20261218.clean-card-backdrop';
import { connectWeaponTitleFit } from './weapon-title-fit.mjs?v=20261204.leyra-dev-weapon-inset';
import { connectSavedActions, connectSelector, connectPortraitConstellations, revealMobileSelection, currentFilter, paintCharacters, paintSaved } from './saved-builds.mjs?v=20261210.archive-privacy';
import { connectArchivePrivacy } from './showcase-archive-privacy.mjs?v=20261210.archive-privacy';
import { connectRetentionAction, createShowcaseRetention } from './showcase-retention.mjs?v=20261209.inline-showcase-save';
import { linkedShowcaseRoute, legacyShowcaseRoute } from './account-showcase-route.mjs';
import { consoleAccessTtl, consolePageSkeleton } from './console-skeleton.mjs?v=20261208.public-skeleton-parity';
const consoleModule = () => import('./administration.mjs?v=20261220.console-account-tabs');
const settingsModule = () => import('./settings.mjs?v=20261221.dev-wish-tracker');
const achievementsModule = () => import('./achievements.mjs?v=20261219.leyra-dev');
import { connectMobileNavigation } from './mobile-navigation.mjs?v=20261221.dev-wish-tracker';
import { connectDesktopNavigation } from './desktop-navigation.mjs?v=20261221.dev-wish-tracker';
import * as views from './views.mjs?v=20261218.dev-public-showcase-rebase';
import { isLeyraUsername } from './username.mjs';
import { connectProfileLink } from './profile-link.mjs?v=20261208.square-account-portraits';
import { watchVerificationRefresh } from './signature-refresh.mjs?v=20261204.uid-auto-signature1';
import { connectProfileFavorite, connectPlayerFavorites, readPlayerFavorites } from './player-favorites.mjs?v=20261208.public-skeleton-parity';
import { home, connectHomepage, announcementPage, announcementList } from './home.mjs?v=20261221.dev-wish-tracker';

import { databaseHome, databaseSwitch, connectDatabaseArt } from './database-home.mjs?v=20261221.dev-database-compact-title';
import { wishPageSkeleton } from './wish-skeleton.mjs?v=20261221.dev-wish-tracker';
import { connectProgressHub, progressHome, progressSwitch } from './progress-home.mjs?v=20261221.dev-wish-tracker';
import { categories as gameCategories, gameDirectory, gameDirectorySkeleton, gameDetail, linkBuildDatabase, connectRankingDetails, publishedCharacterOptions } from './game-database.mjs?v=20261219.leyra-dev';

import { listSkeleton, pageSkeleton, pageSkeletonKind, profileBuildSkeleton, buildCardSkeleton, buildScoreSkeleton } from './skeleton.mjs?v=20261221.dev-wish-tracker';


import { tierList, switchTierListView, tierListSkeleton } from './tier-list.mjs?v=20261218.not-ranked';

import { connectDesktopCardScale } from './desktop-card-scale.mjs?v=20261209.ranking-card-parity';

import { eventCalendarSkeleton } from './event-calendar-skeleton.mjs?v=20261208.public-skeleton-parity';

import { isMaintenanceStaff, serviceScreen, renderServiceScreen } from './maintenance.mjs?v=20261208.beta-main';
import { isPublicAboutRoute } from './beta-entry.mjs?v=20261208.beta-main';
import { paintDiscordInvites, refreshDiscordInvite } from './discord-invite.mjs?v=20261208.beta-rollout2';

// Hide the rotating public directory, while leaving direct name/UID search available.
const showcasePlayerDirectoryEnabled = false;
const discovery = createShowcaseDiscovery();
const content = document.querySelector('#content');
// Active leaderboards come from the server (Console › Leaderboards); the built-in list stays if it is unavailable.
let rankingBoardsRequest;
// The overview shows each newest board's #1; reuse those reads for a few minutes.
const rankingLeaderReads = new Map();
function readRankingLeader(slug) {
  const cached = rankingLeaderReads.get(slug);
  if (cached && cached.expires > Date.now()) return cached.request;
  const request = api('rankings', { operation: 'board', slug, offset: 0 });
  rankingLeaderReads.set(slug, { request, expires: Date.now() + 5 * 60 * 1000 });
  request.catch(() => rankingLeaderReads.delete(slug));
  return request;
}
function loadRankingBoards() {
  rankingBoardsRequest ??= api('rankings', { operation: 'boards' }).then(async data => {
    const rows = Array.isArray(data?.rows) ? data.rows : [];
    if (!rows.length) return;
    const known = new Set(rankingBoards().map(board => board.character));
    setRankingBoards(rows, rows.some(row => !known.has(row.character)) ? await catalogue().catch(() => []) : []);
  }).catch(() => {});
  return rankingBoardsRequest;
}
// Use the same markup before and after the app starts, including on return to Home.
const homeBoot = content.querySelector(':scope > .skeleton-boot');
const homeSkeleton = document.querySelector('#home-boot-template')?.content.firstElementChild?.cloneNode(true);
homeSkeleton?.classList.remove('skeleton-boot');
connectDesktopCardScale(content);
if (showcasePlayerDirectoryEnabled) connectDirectoryTools(content);
connectWeaponTitleFit(content);
// Stop native image/link dragging without swallowing intentional clicks or touch scrolling.
const gameIconPage = () => content.matches('[data-page="players-directory"], [data-page="build-score"], [data-page="tier-list"], [data-page="characters"], [data-page="weapons"], [data-page="artifacts"], [data-page="tools"], [data-page="achievements"]');
const homeArt = '.home-landscape img, .home-wish-portraits img';
content.addEventListener('dragstart', event => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.matches(homeArt) || target.closest('.character-selector .portrait-choice, .build-card-frame img') ||
      (gameIconPage() && target.matches('img, a:has(img)'))) event.preventDefault();
});
content.addEventListener('contextmenu', event => {
  if (event.target instanceof HTMLImageElement && (event.target.matches(homeArt) ||
      (gameIconPage() && !event.target.matches('.png-preview-image')))) event.preventDefault();
});
const refreshToast = createRefreshToast(document.querySelector('#refresh-toast'));
const nav = document.querySelector('#navigation');
const pages = ['home', 'players', 'database', 'characters', 'weapons', 'artifacts', 'achievements', 'build-score', 'tier-list', 'leaderboards', 'about', 'my-collection', 'tools', 'events', 'guides'];
let routeVersion = 0;
let renderedHash;
let renderedUser;
let disconnectTooltips;
let disconnectRefresh;
let disconnectRefreshBadges;
const showcaseRefreshBadges = createShowcaseRefreshBadges({
  storage: (() => { try { return window.sessionStorage; } catch { return undefined; } })(),
});
let disconnectPortraitConstellations;
let disconnectAchievements;
let disconnectHomepage;
let disconnectDatabaseArt;
let disconnectFavorites;
let disconnectLeaderboardFavorites;
let disconnectBannerActions;
let openRefreshFor;
const cardSettings = { showName: true, showUid: true };
try {
  const saved = JSON.parse(localStorage.getItem('leyra.card-settings'));
  for (const key of Object.keys(cardSettings)) if (typeof saved?.[key] === 'boolean') cardSettings[key] = saved[key];
} catch { /* Local preferences are optional. */ }
function saveCardSettings(settings) {
  Object.assign(cardSettings, settings);
  try { localStorage.setItem('leyra.card-settings', JSON.stringify(cardSettings)); return true; } catch { return false; }
}

// Per-build edits stay in this browser; global card settings provide defaults.
const buildCardOverrides = new Map();
const buildCardStorageKey = id => 'leyra.build-card-edit:' + id;
const editableBuildCardFields = ['showName', 'showUid', 'showCv'];
function settingsForBuild(build) {
  const id = build?.id;
  if (!id) return { ...cardSettings, showCv: true };
  if (!buildCardOverrides.has(id)) {
    const overrides = {};
    try {
      const saved = JSON.parse(localStorage.getItem(buildCardStorageKey(id)));
      for (const key of editableBuildCardFields) {
        if (typeof saved?.[key] === 'boolean') overrides[key] = saved[key];
      }
    } catch { /* Local preferences are optional. */ }
    buildCardOverrides.set(id, overrides);
  }
  return { ...cardSettings, showCv: true, ...buildCardOverrides.get(id) };
}
function saveBuildCardEdit(build, field, value) {
  if (!build?.id || !editableBuildCardFields.includes(field) || typeof value !== 'boolean') return false;
  settingsForBuild(build);
  const overrides = buildCardOverrides.get(build.id);
  overrides[field] = value;
  try { localStorage.setItem(buildCardStorageKey(build.id), JSON.stringify(overrides)); } catch {}
  return true;
}

setApiSessionProvider(accessToken);
let availability = { flags: {} };
let availabilityCheckedAt = 0;
let availabilityCheckedUser;
let availabilityRequest;
const previewComingSoon = new URLSearchParams(location.search).get('preview') === 'closed-beta';
function checkAvailability(viewer) {
  if (availabilityRequest && availabilityRequest.viewer === viewer) return availabilityRequest.promise;
  const pending = { viewer, promise: api('availability').catch(() => null) };
  availabilityRequest = pending;
  void pending.promise.then(() => { if (availabilityRequest === pending) availabilityRequest = undefined; });
  return pending.promise;
}
function publicToolsRoute(section, rawId, extra) {
  if (extra !== undefined) return false;
  if (section === 'tools') return rawId === undefined || ['wish', 'wish-counter', 'calculator'].includes(rawId);
  if (section === 'achievements' || ['characters', 'weapons', 'artifacts'].includes(section)) return true;
  return rawId === undefined && ['', 'home', 'events', 'tier-list', 'database', 'my-collection'].includes(section);
}
const publicToolsState = Object.freeze({ maintenance: false, betaMode: false,
  flags: Object.freeze({ imports: false, refresh: false, profiles: false, saved: false, reports: false, support: false, verification: false }) });
const mainOutage = status => !status && location.hostname === 'leyra.org';
const enabled = feature => availability.flags[feature] !== false;
const headerBetaBadge = document.querySelector('[data-beta-brand]');
const paintHeaderBeta = state => { if (headerBetaBadge && state) headerBetaBadge.hidden = state.betaMode !== true && location.hostname !== 'leyra.org'; };
let dirtyPage = false;
let activeHash = currentRoute();
let activeUrl = location.href;
let activeHistory = history.state;

const isCharacterLeaderboard = route => /^#build-score(?:\?|$)/.test(route ?? '');
const isRankingOriginProfile = route => /^#players\/(?:p-[a-f0-9]{32}|[1-9]\d{8,9})(?:\?[^#\\]*)?$/.test(route ?? '');

const isSettingsRoute = route => /^#settings(?:[/?]|$)/.test(route ?? '');
const isSettingsOrigin = route => isReturnRoute(route) && !isSettingsRoute(route);

function clearTopBackLinks() {
  content.querySelectorAll(':scope > a.back, :scope > .character-detail-nav').forEach(node => node.remove());
}
function showBackLink(fallback, direct = false, goBackInHistory = false, characterGuideRoute = '') {
  if (direct || characterGuideRoute) clearTopBackLinks();
  const link = document.createElement('a');
  link.className = 'back';
  link.href = fallback;
  link.innerHTML = '<span aria-hidden="true">←</span> Back';
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (dirtyPage && !confirm('Discard unsaved changes?')) {
      event.preventDefault();
      return;
    }
    setDirty(false);
    if (direct) {
      event.preventDefault();
      if (goBackInHistory) history.back();
      else navigate(fallback, { replace: true });
      return;
    }
    if (activeHistory?.leyraPrevious) {
      event.preventDefault();
      history.back();
    }
  });
  const toolbar = content.querySelector('[data-profile-toolbar]');
  const namecard = toolbar && content.querySelector('.uid-banner.has-namecard');
  if (namecard) link.classList.add('uid-namecard-back');
  if (characterGuideRoute) {
    const row = document.createElement('nav');
    row.className = 'character-detail-nav';
    row.setAttribute('aria-label', 'Character navigation');
    const guide = document.createElement('a');
    guide.className = 'back';
    guide.href = routeHref(characterGuideRoute);
    guide.textContent = 'View Guide';
    row.append(link, guide);
    content.prepend(row);
  } else (namecard ?? toolbar ?? content).prepend(link);
}
const setDirty = value => { dirtyPage = value; };

function routeKey(rawId, extra) {
  try {
    const id = rawId && !extra ? decodeURIComponent(rawId) : '';
    return isPublicId(id) ? id : null;
  } catch {
    return null;
  }
}

async function route(moveFocus = false, refreshedPlayerId = null) {
  const settingsTarget = settingsEntryRoute(currentRoute());
  if (settingsTarget) {
    navigate(settingsTarget, { replace:true });
    return;
  }
  if (currentRoute().split('?')[0] === '#changelog') {
    navigate('#announcements', { replace: true });
    return;
  }
  refreshToast.hide();
  document.querySelector('#ranking-card-dialog')?.close();
  disconnectDatabaseArt?.();
  disconnectDatabaseArt = undefined;
  disconnectHomepage?.();
  disconnectHomepage = undefined;
  disconnectFavorites?.();
  disconnectLeaderboardFavorites?.();
  disconnectLeaderboardFavorites = undefined;
  disconnectFavorites = undefined;
  disconnectBannerActions?.();
  disconnectBannerActions = undefined;
  disconnectAchievements?.();
  disconnectAchievements = undefined;
  disconnectRefresh?.();
  disconnectRefresh = undefined;
  disconnectRefreshBadges?.();
  disconnectRefreshBadges = undefined;
  disconnectPortraitConstellations?.();
  disconnectPortraitConstellations = undefined;
  disconnectTooltips?.();
  disconnectTooltips = undefined;
  const previousRoute = activeHash;
  const previousState = activeHistory;
  activeHash = currentRoute();
  activeUrl = location.href;
  let nextState = history.state?.leyraRoute === activeHash ? history.state : { leyraRoute: activeHash };
  if (isCharacterLeaderboard(activeHash) && !Object.hasOwn(nextState, 'leyraRankingOrigin')) {
    const source = isCharacterLeaderboard(previousRoute) ? previousState?.leyraRankingOrigin : previousRoute;
    nextState = { ...nextState, leyraRankingOrigin: isRankingOriginProfile(source) ? source : '' };
  }
  if (isSettingsRoute(activeHash) && !Object.hasOwn(nextState, 'leyraSettingsOrigin')) {
    const fromSettings = isSettingsRoute(previousRoute);
    const previousPage = previousRoute || '#home';
    const origin = fromSettings ? previousState?.leyraSettingsOrigin :
      nextState.leyraPrevious && isSettingsOrigin(previousPage) ? previousPage : '';
    nextState = { ...nextState, leyraSettingsOrigin: origin || '', leyraSettingsHistoryBack: !fromSettings && Boolean(origin) };
  }
  if (nextState !== history.state) history.replaceState(nextState, '');
  activeHistory = history.state;
  const version = ++routeVersion;
  const [path, query] = currentRoute().slice(1).split('?');
  const params = new URLSearchParams(query);
  const [section, rawId, extra] = path.split('/');
  const homeRoute = section === '' || section === 'home';
  document.body.dataset.sky = skyForRoute(section, rawId, document.documentElement.dataset.skyStyle === 'classic');
  const page = pages.includes(section) ? section : ['builds', 'saved'].includes(section) ? 'players' : 'home';
  const gamePage = Object.hasOwn(gameCategories, page);
  const databasePage = section === 'database' || gamePage;
  const progressSection = section === 'my-collection' ? 'collection' : section === 'achievements' ? 'achievements' :
    section !== 'tools' ? '' : !rawId ? 'progress' :
    ['wish','wish-counter'].includes(rawId) ? 'wish' : rawId;
  const overviewWithoutTabs = section === 'database' || progressSection === 'progress';
  const sectionNav = (loading = false) => overviewWithoutTabs ? '' : databasePage ? databaseSwitch(page, Boolean(rawId), loading) :
    progressSection ? progressSwitch(progressSection, section === 'achievements' && Boolean(rawId), loading) : '';
  let databaseView;
  let characterGuideRoute = '';
  const attachSectionNav = () => {
    if (!databasePage && !progressSection) return;
    let switcher = content.querySelector(':scope > .section-switch');
    if (overviewWithoutTabs) {
      switcher?.remove();
      return;
    }
    if (!switcher) {
      content.insertAdjacentHTML('afterbegin', sectionNav());
      switcher = content.firstElementChild;
    }
    if (databasePage) {
      for (const link of switcher.querySelectorAll('a[href]')) {
        if (linkRoute(link) === '#' + page) link.setAttribute('aria-current', rawId ? 'location' : 'page');
        else link.removeAttribute('aria-current');
      }
    }
    const selected = switcher.querySelector('[aria-current]');
    if (selected && switcher.scrollWidth > switcher.clientWidth) {
      const rail = switcher.getBoundingClientRect();
      const tab = selected.getBoundingClientRect();
      if (tab.right > rail.right - 4) switcher.scrollLeft += tab.right - rail.right + 4;
    }
  };
  // Set the Wish Tracker's shell before either the placeholder or the dashboard is rendered.
  if (progressSection === 'wish' && !extra) content.dataset.tool = 'wish';
  else delete content.dataset.tool;
  const playerDirectory = section === 'players' && rawId === undefined;
  const favoritesTab = playerDirectory && params.get('tab') === 'favorites';
  content.dataset.page = playerDirectory ? 'players-directory' :
    (gamePage || ['database','build-score','tier-list','achievements','my-collection','tools','settings','admin','events','guides'].includes(section) ? section : '');
  const id = routeKey(rawId, extra);
  let backTo = gamePage ? '#database' : ['achievements','my-collection'].includes(section) ? '#tools' : '#home';
  if (section === 'build-score') {
    backTo = isRankingOriginProfile(activeHistory?.leyraRankingOrigin) ? activeHistory.leyraRankingOrigin :
      params.get('character') ? '#build-score' : '#home';
  } else if (['builds', 'saved'].includes(section)) backTo = '#players';
  if (rawId && (['players', ...Object.keys(gameCategories)].includes(section) || (section === 'leaderboards' && leaderboardsEnabled))) {
    backTo = `#${section}`;
  }
  const isCurrent = () => version === routeVersion;
  const navPage = gamePage ? 'database' : ['my-collection','achievements'].includes(page) ? 'tools' :
    page === 'home' && !homeRoute ? section : page;
  for (const link of nav.querySelectorAll(':scope > a, :scope > .nav-flyout > a')) {
    if (linkRoute(link) === `#${navPage}`) link.setAttribute('aria-current', page === navPage ? 'page' : 'location');
    else link.removeAttribute('aria-current');
  }
  const currentUser = accountSettings?.currentUser();
  const samePage = renderedHash === activeHash && renderedUser === currentUser;
  const switchTierView = section === 'tier-list' && rawId === undefined && !samePage &&
    renderedHash?.split('?')[0] === '#tier-list' && renderedUser === currentUser;
  const reuseTierAvailability = switchTierView && Date.now() - availabilityCheckedAt < 60_000;
  const keepTierShell = switchTierView && Boolean(content.querySelector(':scope > .tier-controls .tier-view-switch'));
  const switchRanking = section === 'build-score' && !samePage &&
    renderedHash?.split('?')[0] === '#build-score' && renderedUser === currentUser &&
    Boolean(content.querySelector('.build-ranking-results')) && Boolean(params.get('character'));
  const reuseRankingAvailability = switchRanking && Date.now() - availabilityCheckedAt < 60_000;
  const previousDatabaseView = databasePage && content.querySelector(':scope > [data-database-view]');
  const reuseDatabaseAvailability = previousDatabaseView && availabilityCheckedUser === currentUser &&
    Date.now() - availabilityCheckedAt < 60_000;
  const preserveDatabaseTabFocus = previousDatabaseView &&
    content.querySelector(':scope > .database-switch')?.contains(document.activeElement);
  let keptRankingShell = false;
  const requestedSkeletonCharacter = params.get('character') === 'Arlecchino Vaporize' ? 'Arlecchino' : params.get('character');
  const switchSettingsTab = section === 'settings' && !extra &&
    isSettingsRoute(renderedHash) && renderedUser === currentUser &&
    Boolean(content.querySelector('.settings-tabs-layout > .settings-workspace'));
  const adminShell = content.querySelector(':scope > .console-layout > .admin-workspace-shell');
  const switchAdminTab = section === 'admin' && Boolean(currentUser) &&
    renderedUser === currentUser && /^#admin(?:[/?]|$)/.test(renderedHash ?? '') &&
    ['owner','developer'].includes(adminShell?.dataset.consoleShell);
  const reuseAdminStatus = switchAdminTab && availabilityCheckedUser === currentUser &&
    Date.now() - availabilityCheckedAt < consoleAccessTtl;
  const holdContent = switchAdminTab || samePage || keepTierShell || reuseTierAvailability || switchRanking || switchSettingsTab;
  const standaloneOverview = ['settings','admin','users','myprofile'].includes(section) || playerDirectory || gamePage && rawId === undefined || section === 'events' || ['guides','studio','guide-studio'].includes(section) || section === 'tier-list' || section === 'database' ||
    ['collection','calculator','wish','achievements'].includes(progressSection) ||
    section === 'build-score' && !requestedSkeletonCharacter || !rawId && ['tools','leaderboards'].includes(section);
  const pagePlaceholder = switchAdminTab || samePage || keepTierShell || reuseTierAvailability || switchRanking || reuseDatabaseAvailability || switchSettingsTab ? '' :
    homeRoute ? homeSkeleton?.outerHTML ?? '' :
    section==='admin' ? consolePageSkeleton(rawId) :
    section==='events' ? eventCalendarSkeleton() :
    section==='database' ? databaseHome(true) :
    gamePage && rawId === undefined ? gameDirectorySkeleton(page) :
    section==='tools' && !rawId ? progressHome(true) :
    section==='tools' && rawId==='calculator' && !extra ? pageSkeleton('calculator') :
    section==='tools' && ['wish','wish-counter'].includes(rawId) && !extra ? wishPageSkeleton() :
    playerDirectory ? views.players({favoritesTab,loading:true,playerDirectoryEnabled:showcasePlayerDirectoryEnabled,
      favoriteCount:readPlayerFavorites().length,
      recentCount:!favoritesTab || !showcasePlayerDirectoryEnabled ? recentShowcases().length : 0}) :
    section==='tier-list' ? tierListSkeleton(params.get('view')) :
    section==='build-score' ? buildScoreSkeleton(Boolean(requestedSkeletonCharacter),
      !requestedSkeletonCharacter || isBuildScoreCharacter(requestedSkeletonCharacter) ?
        buildScorePage([], requestedSkeletonCharacter ?? '') : undefined) :
    pageSkeleton(section === 'settings' ? 'settings-layout' : pageSkeletonKind(section, rawId !== undefined, gamePage),
      {withBack:!standaloneOverview,settingsTab:rawId,settingsGuest:!currentUser,gameCategory:page});
  const placeholder = pagePlaceholder ? sectionNav(true) + pagePlaceholder : '';
  const previous = content.firstElementChild;
  if (switchAdminTab) {
    const rows = adminShell.querySelector('.admin-results');
    if (rows) {
      rows.setAttribute('aria-busy','true');
      rows.innerHTML = listSkeleton();
    }
  } else content.setAttribute('aria-busy','true');
  if (databasePage) {
    databaseView = previousDatabaseView || document.createElement('div');
    if (!previousDatabaseView) {
      databaseView.dataset.databaseView = '';
      content.replaceChildren(databaseView);
    }
    clearTopBackLinks();
    attachSectionNav();
    if (pagePlaceholder) databaseView.innerHTML = pagePlaceholder;
  } else if (!holdContent && !(homeRoute && homeBoot?.isConnected && document.documentElement.hasAttribute('data-home-boot'))) {
    content.innerHTML = placeholder;
  }
  const loadingTimer = !databasePage && holdContent && !samePage && placeholder ? setTimeout(()=>{
    if(isCurrent() && previous===content.firstElementChild) content.innerHTML = placeholder;
  },160) : undefined;
  if (moveFocus && !switchAdminTab && !keepTierShell && !switchRanking && !preserveDatabaseTabFocus && !switchSettingsTab) {
    content.focus({ preventScroll: true });
    if (!holdContent) window.scrollTo(0, 0);
  }
  // A static privacy notice does not require the availability API or an account.
  if (isPublicAboutRoute(section, rawId, extra)) {
    clearTimeout(loadingTimer);
    delete document.body.dataset.serviceScreen;
    content.innerHTML = views.about();
    content.removeAttribute('aria-busy');
    showBackLink('#home');
    const privacy = params.has('privacy');
    document.title = privacy ? 'Leyra | Privacy' : 'Leyra | About Leyra';
    renderedHash = activeHash;
    renderedUser = accountSettings?.currentUser();
    if (privacy) content.querySelector('#privacy-information')?.scrollIntoView();
    return;
  }
  let publicToolsOnly = false;
  try {
    await authReady;
    if (!isCurrent()) return;
    const viewer = accountSettings?.currentUser();
    const cacheValid = (reuseAdminStatus && availabilityCheckedUser === viewer) || (reuseTierAvailability || reuseRankingAvailability || reuseDatabaseAvailability) &&
      availabilityCheckedUser === viewer && Date.now() - availabilityCheckedAt < 8000;
    const observed = previewComingSoon ? null : cacheValid ? availability : await checkAvailability(viewer);
    publicToolsOnly = !previewComingSoon && mainOutage(observed) && publicToolsRoute(section, rawId, extra);
    const state = publicToolsOnly ? publicToolsState : observed;
    if (!isCurrent()) return;
    // Do not reuse a staff result after switching accounts.
    if (viewer !== accountSettings?.currentUser()) {
      clearTimeout(loadingTimer);
      queueMicrotask(() => void route(moveFocus));
      return;
    }
    const blocked = serviceScreen(state, Boolean(viewer), previewComingSoon);
    paintHeaderBeta(publicToolsOnly ? { betaMode: true } : state);
    if (blocked) {
      clearTimeout(loadingTimer);
      renderedHash = renderedUser = undefined;
      availabilityCheckedAt = 0;
      renderServiceScreen(content, blocked, {
        message: state?.message, signedIn: Boolean(viewer),
        signIn: () => accountSettings?.reauthenticate(),
        signOut: () => document.querySelector('#account-sign-out')?.click(),
        retry: () => route(true),
      });
      if (blocked === 'unavailable' && mainOutage(observed)) {
        const message = content.querySelector('.service-message');
        if (message) message.textContent = 'Showcase, leaderboards and account services are temporarily offline. You can still use the public tools.';
        const actions = content.querySelector('.service-actions');
        const link = document.createElement('a');
        link.className = 'button';
        link.href = routeHref('#home');
        link.textContent = 'Back to public tools';
        actions?.append(link);
      }
      paintDiscordInvites(content);
      if (blocked === 'beta' && !previewComingSoon) {
        const meta = pageMetadata(location.pathname);
        if (meta?.indexable || location.pathname === '/') document.title = meta?.title ?? 'Leyra';
      }
      if (blocked === 'beta' && section === 'build-score' && !rawId) {
        content.querySelector('#service-heading').textContent = leaderboardHeading;
        content.insertAdjacentHTML('beforeend', leaderboardPublicIntro({image:true,secondary:true}));
        document.title = leaderboardTitle;
      }
      if (moveFocus) content.querySelector('#service-heading')?.focus();
      return;
    }
    delete document.body.dataset.serviceScreen;
    availability = state;
    if (publicToolsOnly) availabilityCheckedAt = 0;
    else if (!cacheValid) { availabilityCheckedAt = Date.now(); availabilityCheckedUser = viewer; }
    document.querySelector('#admin-menu-entry').hidden = !isMaintenanceStaff(state, Boolean(viewer));
    const essential = section==='support' || (section==='settings' && ['linked','account'].includes(rawId));
    if (section === 'events') {
      const { showEventCalendar } = await import('./event-calendar.mjs?v=20261220.moe-host');
      if (isCurrent()) showEventCalendar(content, isCurrent);
    } else if (['guides','studio','guide-studio'].includes(section)) {
      const { showGuides, showStudioHome, showStudio } = await import('./guides.mjs?v=20261220.archer-icon');
      if (isCurrent()) {
        const options = { params, isCurrent, rerender: () => void route(false) };
        const disconnect = await (section === 'studio' ? showStudioHome(content) : section === 'guide-studio' ? showStudio(content, options) : showGuides(content, rawId, options));
        if (isCurrent()) disconnectTooltips = disconnect;
        else disconnect?.();
      }
    } else if (section === 'tools') {
      if (rawId === 'calculator' && !extra) {
        backTo = '#tools';
        const { showMaterialPlanner } = await import('./material-planner.mjs?v=20261218.dev-public-showcase-rebase');
        if (isCurrent()) {
          const loaded = showMaterialPlanner(content, isCurrent, reader => publicToolsOnly ? Promise.resolve(null) : readLinkedPreview(reader, isCurrent),
            {collectionOwner:()=>accountSettings?.currentUser()});
          attachSectionNav();
          await loaded;
        }
      } else if (['wish','wish-counter'].includes(rawId) && !extra) {
        backTo = '#tools';
        const { showWishCounter } = await import('./wish-counter.mjs?v=20261221.dev-wish-tracker');
        if (isCurrent()) showWishCounter(content, isCurrent);
      } else if (!rawId) {
        content.innerHTML = progressHome();
        connectProgressHub(content, { api, userId:publicToolsOnly ? null : accountSettings?.currentUser(), active:isCurrent,
          loadLinked:publicToolsOnly ? undefined : reader=>readLinkedPreview(reader,isCurrent) });
      } else {
        backTo = '#tools';
        content.innerHTML = '<div class="empty-state"><h1>Tool not found</h1><p>Choose an available tool from Tools.</p></div>';
      }
    } else if (availability.maintenance && availability.role !== 'Owner' && !essential && section !== 'admin') {
      (databaseView ?? content).innerHTML = `<section class="panel details maintenance-screen"><h1>Maintenance</h1><p>${views.escapeText(availability.message)}</p>
        <a class="button" href="#support">Support</a></section>`;
    } else if (section === 'admin') {
      if (!isMaintenanceStaff(availability, Boolean(viewer))) {
        content.innerHTML = views.errorPage('The Leyra Console is available only to authorized staff.');
      } else {
        const adminRoute = query ? (rawId ?? '') + '?' + query : rawId;
        const { showAdmin } = await consoleModule();
        if (!isCurrent()) return;
        await showAdmin(content, adminRoute, api, isCurrent, {viewer,role:availability.role,reuse:switchAdminTab});
      }
    } else if (section === 'achievements') {
      if(rawId)backTo='#achievements';
      const { showAchievements } = await achievementsModule();
      if (!isCurrent()) return;
      const loadingAchievements = showAchievements(content,rawId,{api,userId:publicToolsOnly ? null : accountSettings?.currentUser(),active:isCurrent,initialCompletion:params.get('completion')});
      attachSectionNav();
      const cleanup = await loadingAchievements;
      if(isCurrent()) disconnectAchievements=cleanup;
      else cleanup?.();
    } else if (section === 'database') {
      databaseView.innerHTML = databaseHome();
      disconnectDatabaseArt = connectDatabaseArt(databaseView, isCurrent);
    } else if (section === 'my-collection') {
      const { showCollection } = await import('./collection.mjs?v=20261220.collection-roster');
      if (!isCurrent()) return;
      const loaded = showCollection(content,{active:isCurrent,collectionOwner:()=>accountSettings?.currentUser(),
        loadLinked:reader=>publicToolsOnly ? Promise.resolve(null) : readLinkedPreview(reader,isCurrent)});
      attachSectionNav();
      await loaded;
    } else if (section === 'announcements') {
      const offset = Math.min(10000, Math.max(0, Math.floor((Number(params.get('offset')) || 0) / 20) * 20));
      const data = await api('announcements', rawId ? { id:rawId } : { offset });
      if (isCurrent()) content.innerHTML = rawId ? announcementPage(data) : announcementList(data, offset);
      if (rawId) backTo = '#announcements';
    } else if (section === 'support') {
      const token = await accessToken();
      if (!isCurrent()) return;
      const { showSupport } = await consoleModule();
      if (!isCurrent()) return;
      await showSupport(content,api,isCurrent,enabled('support') && !availability.suspended,
        {signedIn:Boolean(accountSettings?.currentUser()),signIn:() => void accountSettings?.reauthenticate(),
          topic:params.get('topic') ?? '',from:previousRoute});
    } else if (['users', 'myprofile', 'settings'].includes(section)) {
      await openUserPage(section, rawId, extra, isCurrent, params.get('uid'));
    } else if (section === 'tier-list') {
      if (keepTierShell) switchTierListView(content,isCurrent,params.get('view'));
      else tierList(content,isCurrent,params.get('view'));
      if (switchTierView && moveFocus) content.querySelector('.tier-view-switch [aria-current="page"]')?.focus({preventScroll:true});
    } else if (section === 'build-score') {
      const requested = params.get('character') === 'Arlecchino Vaporize' ? 'Arlecchino' : params.get('character');
      // This deterministic fixture is only available by explicit opt-in on GitHub Pages.
      const showPreviewInPicker = false;
      await loadRankingBoards();
      const demo = null;
      const selected = demo?.demoVodyanitsa.name ?? (isBuildScoreCharacter(requested) ? requested : '');
      // A character tile with several modes opens its first mode.
      const board = demo ? demo.vodyanitsaBoard : selected ? boardForKey(selected) ?? boardForKey(firstModeKey(selected)) : null;
      const offset = demo ? Math.min(40, Math.max(0, Math.floor((Number(params.get('offset')) || 0) / 20) * 20)) :
        Math.min(100000, Math.max(0, Math.floor(Number(params.get('offset')) || 0)));
      const ranking = demo ? { rows: demo.vodyanitsaRowsV2.slice(offset, offset + 20), total: demo.vodyanitsaRowsV2.length } :
        board ? await api('rankings', { operation: 'board', slug: board.slug, offset }) : null;
      if (!isCurrent()) return;
      const markup = buildScorePage(ranking?.rows ?? [], selected, ranking?.total ?? 0, offset, demo?.demoVodyanitsa, showPreviewInPicker, board ? { ...board, ...(ranking?.ranking ?? {}) } : null);
      keptRankingShell = switchRanking && replaceRankingResults(content, markup);
      if (!keptRankingShell) content.innerHTML = markup;
      connectCharacterFilter(content);
      if (!selected) void connectRankingLeaders(content, readRankingLeader, isCurrent);
      if (!demo) disconnectLeaderboardFavorites = connectLeaderboardFavorites(content, () => accountSettings, selected);
      void authReady.then(() => {
        if (!isCurrent()) return;
        // Public rankings do not wait for Discord session restoration.
        content.dispatchEvent(new Event('leyra:leaderboard-session-ready'));
      });
      if (ranking) {
        connectRankingFind(content, { slug: board?.slug, selected, highlight: Number(params.get('highlight')) || 0, demoRows: demo?.vodyanitsaRowsV2 });
        connectRankingCards(isCurrent, demo?.getVodyanitsaDemoBuild);
        disconnectTooltips = connectRankingDetails(content);
      }
    } else if (section === 'leaderboards' && !leaderboardsEnabled) {
      content.innerHTML = views.errorPage('Leaderboards are temporarily unavailable.');
    } else if (section === 'saved' && !enabled('saved')) {
      content.innerHTML = views.errorPage('Saved builds are no longer available. You can still view current builds in Showcase.');
    } else if (section === 'builds' || section === 'saved') {
      const build = id ? await (section === 'saved' ? savedRequest('get', { id }) : loadBuild(id)) : null;
      if (!isCurrent()) return;
      content.innerHTML = views.build(build, settingsForBuild(build));
      if (build) {
        if (isPublicId(build.playerId)) backTo = `#players/${encodeURIComponent(build.playerId)}`;
        connectBuild(build, isCurrent);
      }
    } else if (page === 'players' && rawId !== undefined) {
      const requestedUid = uidProfileRoute(activeHash);
      const cachedId = requestedUid && history.state?.leyraProfileUid === requestedUid && isPublicId(history.state?.leyraProfileId) ?
        history.state.leyraProfileId : '';
      const resolved = id || cachedId ? await readDevShowcaseProfile(id || cachedId) :
        requestedUid ? await loadDevShowcaseUid(requestedUid) : null;
      if (!isCurrent()) return;
      const player = requestedUid && resolved?.uid !== requestedUid ? null : resolved;
      if (player) rememberShowcase(player);
      if (player && uidRegion(player.uid)) {
        const profileRoute = '#players/' + player.uid + (query ? '?' + query : '');
        const href = new URL(routeHref(profileRoute), location.href);
        for (const [key, value] of new URLSearchParams(location.search)) {
          if (!href.searchParams.has(key)) href.searchParams.append(key, value);
        }
        activeHash = currentRoute(href);
        activeHistory = { ...history.state, leyraRoute: activeHash, leyraProfileUid: player.uid, leyraProfileId: player.id };
        history.replaceState(activeHistory, '', href);
      }
      content.innerHTML = views.profile(player, { canLinkAccount: !player?.devPublicReadOnly && enabled('verification') && !availability.suspended });
      if (player) {
        disconnectFavorites = connectProfileFavorite(content, player);
        connectProfile(player, isCurrent, params.get('tab'));
        if (player.devPublicReadOnly) {
          content.querySelector('#profile-refresh')?.remove();
          content.querySelector('.uid-refresh-control')?.remove();
          content.querySelector('#request-removal')?.parentElement?.remove();
          const source = document.createElement('a');
          source.className = 'button';
          source.textContent = 'Open on leyra.org ↗';
          source.href = 'https://leyra.org/showcase/' + encodeURIComponent(uidRegion(player.uid) ? player.uid : player.id);
          source.target = '_blank';
          source.rel = 'noopener';
          content.querySelector('#profile-character-builds')?.before(source);
        } else {
          connectProfileLink(content, player.uid, authReady, () => accountSettings, () => { if (isCurrent()) void route(); }, player.name);
          const refreshForm = content.querySelector('#profile-refresh');
          if (!enabled('refresh')) refreshForm.hidden = true;
          else if (player.id === refreshedPlayerId) {
            requestAnimationFrame(() => {
              if (isCurrent()) refreshToast.show();
            });
          }
          disconnectBannerActions = connectProfileBannerActions(content);
          if (openRefreshFor === player.id) focusRefresh();
        }
      }
      openRefreshFor = undefined;
    } else if (page === 'home') {
      content.innerHTML = home({ enabled, signedIn: publicToolsOnly || Boolean(accountSettings?.currentUser()) });
      if (publicToolsOnly) {
        content.querySelector('#home-search')?.remove();
        content.querySelector('.home-hero-hint')?.remove();
      } else connectImport(content.querySelector('#home-search'), isCurrent, content.querySelector('.home-import-status'));
      disconnectHomepage = connectHomepage(content, { api, active:isCurrent,
        signIn: () => void accountSettings?.reauthenticate() });
    } else if (page === 'players') {
      content.innerHTML = views.players({favoritesTab,playerDirectoryEnabled:showcasePlayerDirectoryEnabled});
      const stopFavorites = connectPlayerFavorites(content, views.showcaseCards);
      const stopShowcaseEndgame = connectShowcaseEndgame(content, isCurrent);
      const stopRecent = connectRecentShowcases(content, rows => views.showcaseCards(rows, false, {recent:true}), {
        loadUid:async id => {
          const player = await readDevShowcaseProfile(id);
          return player?.id === id ? player.uid : null;
        },
      });
      const stopDragging = [...content.querySelectorAll('[data-showcase-shelf-scroll]')].map(connectShowcaseShelfDrag);
      const stopPlayers = connectPlayers(isCurrent, favoritesTab);
      const stopShowcaseHero = connectShowcaseHero(content);
      disconnectFavorites = () => { stopFavorites?.(); stopRecent?.(); stopDragging.forEach(stop => stop?.()); stopPlayers?.(); stopShowcaseHero?.(); stopShowcaseEndgame?.(); };
    } else if (Object.hasOwn(gameCategories,page)) {
      if (rawId === undefined) gameDirectory(databaseView, page, params, isCurrent);
      else if (!extra && /^(?:c-)?\d{1,10}(?:-\d{1,10})?$/.test(rawId)) {
        if (!pagePlaceholder) databaseView.innerHTML = pageSkeleton('game-detail', {withBack:false,gameCategory:page});
        characterGuideRoute = await gameDetail(databaseView,page,rawId,isCurrent) || '';
      } else databaseView.innerHTML = views.errorPage('This game database item is unavailable.');
    } else if (page === 'leaderboards') {
      const characters = await catalogue();
      if (!isCurrent()) return;
      const character = characters.find(entry => entry.id === id);
      if (id && character) {
        content.innerHTML = views.leaderboard(character);
        connectLeaderboard(character, isCurrent);
      } else {
        content.innerHTML = views.leaderboards(characters);
      }
    } else {
      content.innerHTML = views[page]();
      if (section === 'about' && params.has('privacy')) content.querySelector('#privacy-information')?.scrollIntoView();
    }
  } catch (error) {
    if (isCurrent()) (databaseView ?? content).innerHTML = views.errorPage(error.message, { retry: true });
  }
  clearTimeout(loadingTimer);
  if (isCurrent()) {
    renderedHash = activeHash;
    renderedUser = accountSettings?.currentUser();
    if (standaloneOverview) clearTopBackLinks();
    else if (section === 'build-score') showBackLink(backTo, true);
    else if (section && section !== 'home' && !(keepTierShell && content.querySelector(':scope > a.back'))) showBackLink(backTo, false, false, characterGuideRoute);
    attachSectionNav();
    const switcher = content.querySelector(':scope > .section-switch');
    if (switcher && switcher !== content.firstElementChild) content.prepend(switcher);
    content.querySelector(':scope > [data-public-tools-notice]')?.remove();
    if (publicToolsOnly) {
      const notice = document.createElement('p');
      notice.dataset.publicToolsNotice = '';
      notice.className = 'service-status';
      notice.textContent = 'Open Beta · Public tools are available. Showcase, leaderboards and account services are temporarily offline.';
      content.prepend(notice);
    }
    content.removeAttribute('aria-busy');
    if (holdContent && moveFocus && !switchAdminTab && !keepTierShell && !keptRankingShell && !switchSettingsTab) window.scrollTo(0, 0);
    if (switchSettingsTab && moveFocus && window.scrollY > content.offsetTop) {
      window.scrollTo(0, Math.max(0, content.offsetTop - siteHeader.offsetHeight - 8));
    }
    const settingsSection = section === 'settings' && rawId === 'account' && params.get('section');
    if (['profile','featured-builds','favorites'].includes(settingsSection)) {
      requestAnimationFrame(() => {
        if (!isCurrent()) return;
        const target = content.querySelector('#settings-profile-section') || content.querySelector('#settings-discord-section');
        target?.focus({preventScroll:true});
        target?.scrollIntoView({block:'start'});
      });
    }
    if (favoritesTab && !showcasePlayerDirectoryEnabled) {
      requestAnimationFrame(() => {
        if (!isCurrent()) return;
        const heading = content.querySelector('[data-favorites-heading]');
        if (!heading) return;
        heading.focus({ preventScroll: true });
        window.scrollTo(0, window.scrollY + heading.getBoundingClientRect().top - siteHeader.offsetHeight - 16);
      });
    }
    const title = content.querySelector('h1')?.textContent?.trim().replace(/\s+/g, ' ');
    document.title = section === 'build-score' && !params.has('character') ? leaderboardTitle : section === 'admin' && title === 'Leyra Console' ? title : !section || section === 'home' ? 'Leyra' : (pageMetadata(new URL(routeHref(currentRoute()), location.origin).pathname.replace(/^\/leyra-dev(?=\/)/, ''))?.title ?? (title ? `Leyra | ${title}` : 'Leyra'));
  }
}

function connectDirectory({ form, result, fetchRows, render, isCurrent, onSubmit, loadOnConnect = true, skeletonKind = 'rows', renderSkeleton = () => listSkeleton(skeletonKind) }) {
  let request = 0;
  let offset = 0;
  const update = async (reset = true, showSkeleton = true) => {
    if (reset) offset = 0;
    const token = ++request;
    result.setAttribute('aria-busy','true');
    if (showSkeleton && renderSkeleton) result.innerHTML = renderSkeleton();
    try {
      const rows = await fetchRows(offset);
      if (isCurrent() && token === request) result.innerHTML = render(rows, offset);
    } catch (error) {
      if (isCurrent() && token === request) {
        result.innerHTML = views.status(error.message, { retry: true });
        result.querySelector('[data-retry]')?.addEventListener('click', () => void update(reset, showSkeleton), { once: true });
      }
    } finally {
      if (isCurrent() && token === request) result.removeAttribute('aria-busy');
    }
  };
  form.addEventListener('submit', event => { event.preventDefault(); if (!onSubmit?.()) void update(); });
  form.addEventListener('change', event => {
    if (event.target instanceof HTMLSelectElement) void update();
  });
  result.addEventListener('click', event => {
    const button = event.target.closest('button[data-offset]');
    if (!button) return;
    offset = Number(button.dataset.offset);
    void update(false);
  });
  update.invalidate = () => { request++; result.removeAttribute('aria-busy'); };
  if (loadOnConnect) void update();
  return update;
}

function connectShowcaseEndgame(root, isCurrent) {
  const directory = root.querySelector('.showcase-directory');
  if (!directory) return;
  const cached = new Map(), pending = new Set();
  const cards = () => directory.querySelectorAll('[data-endgame-profile]:not([data-load-state])');
  const paint = (card, row) => {
    const target = card.querySelector('[data-endgame-result]');
    card.dataset.loadState = 'loaded';
    target.removeAttribute('aria-busy');
    target.innerHTML = views.showcaseEndgameResults(row?.stats);
    paintShowcaseNamecard(card.closest('.showcase-player-card'), row?.namecard);
  };
  let queued = false;
  const schedule = () => {
    if (queued || !isCurrent()) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (!isCurrent()) return;
      const ids = new Set();
      for (const card of cards()) {
        const id = card.dataset.endgameProfile;
        if (!isPublicId(id)) continue;
        if (cached.has(id)) paint(card, cached.get(id));
        else if (!pending.has(id)) ids.add(id);
      }
      const unique = [...ids];
      for (const id of unique) pending.add(id);
      void (async () => {
        for (let offset = 0; isCurrent() && offset < unique.length; offset += 20) {
          const batch = unique.slice(offset, offset + 20);
          try {
            const response = await api('showcase-endgame', { ids: batch });
            const rows = new Map((response.rows ?? []).map(row => [row.id, row]));
            for (const id of batch) cached.set(id, rows.get(id));
          } catch {
            if (isCurrent()) for (const card of cards()) {
              if (!batch.includes(card.dataset.endgameProfile)) continue;
              card.dataset.loadState = 'error';
              const target = card.querySelector('[data-endgame-result]');
              target.removeAttribute('aria-busy');
              target.textContent = 'Endgame stats are unavailable right now.';
            }
          } finally {
            for (const id of batch) pending.delete(id);
          }
          schedule();
        }
      })();
    });
  };
  const observer = new MutationObserver(schedule);
  observer.observe(directory, { childList: true, subtree: true });
  schedule();
  return () => observer.disconnect();
}

function connectPlayers(isCurrent, favoritesTab = false) {
  const form = content.querySelector('#player-filters');
  const message = form.querySelector('#player-search-status');
  const button = form.querySelector('button[type="submit"]');
  const hint = message.textContent;
  const field = form.elements.search;
  let searchTimer;
  let queuedQuery = null;
  let directoryQuery = form.elements.search.value.trim();
  let lookingUp = false;

  async function searchUid(uid) {
    if (lookingUp) return;
    if (!uidRegion(uid)) {
      message.textContent = 'Enter a valid Genshin UID.';
      return;
    }
    lookingUp = true;
    button.disabled = true;
    form.elements.search.readOnly = true;
    message.textContent = 'Searching for this UID…';
    try {
      const result = await loadDevShowcaseUid(uid);
      if (!isCurrent()) return;
      if (result?.id) navigate(`players/${uid}`);
      else message.textContent = 'This UID is not in the public directory on leyra.org. Dev does not import or refresh real profiles.';
    } catch (error) {
      if (isCurrent()) message.textContent = error.message;
    } finally {
      lookingUp = false;
      button.disabled = false;
      form.elements.search.readOnly = false;
    }
  }

  const result = content.querySelector('#player-results');
  const directory = form.closest('.showcase-directory');
  const browseDirectory = showcasePlayerDirectoryEnabled && !favoritesTab;
  const setSearchView = query => {
    if (browseDirectory) return;
    result.hidden = !query;
    if (!query) result.replaceChildren();
    else if (!result.childElementCount) result.innerHTML = views.showcaseResultSkeleton({ count:4 });
  };
  const help = directory.querySelector('#showcase-help');
  directory.querySelector('[data-showcase-help-open]').addEventListener('click', () => {
    if (!help.open) help.showModal();
  });
  const update = connectDirectory({
    form, result, isCurrent, loadOnConnect: browseDirectory, renderSkeleton: () => views.showcaseResultSkeleton({ count:directoryQuery ? 4 : undefined }),
    onSubmit: () => {
      if (lookingUp) return true;
      clearTimeout(searchTimer);
      queuedQuery = null;
      const query = field.value.trim();
      if (looksLikeUid(query)) {
        void searchUid(query);
        return true;
      }
      directoryQuery = query;
      message.textContent = hint;
      setSearchView(query);
      if (!browseDirectory && !query) {
        update.invalidate();
        return true;
      }
      return false;
    },
    fetchRows: async () => {
      if (!directoryQuery) return browseDirectory ? discovery.live(page => api('players', { query: '', ...page })) : { rows: [] };
      const demo = await api('players', { query: directoryQuery, sort: 'achievements', offset: 0 });
      if (directoryQuery.length < 2 || demo.rows?.some(row => row.name?.toLowerCase() === directoryQuery.toLowerCase())) return demo;
      const live = await readPublicDevShowcase('players',{query:directoryQuery});
      return {...live,rows:[...(demo.rows ?? []),...live.rows]};
    },
    render: result => {
      const knownCards = new Map(recentShowcases().map(player => [player.id, player.namecard]));
      return views.playerResults({ ...result, rows: result.rows.map(player => ({
        ...player, namecard: player.namecard ?? knownCards.get(player.id),
      })) }, false, Boolean(directoryQuery));
    },
  });
  const input = event => {
    if (event.isComposing || lookingUp) return;
    const query = field.value.trim();
    button.hidden = !uidRegion(query);
    if (query === queuedQuery) return;
    clearTimeout(searchTimer);
    queuedQuery = null;
    if (looksLikeUid(query)) {
      if (!browseDirectory) {
        directoryQuery = '';
        update.invalidate();
        setSearchView('');
      }
      message.textContent = '';
      return; // A full UID only opens or imports a profile after an explicit submit.
    }
    message.textContent = hint;
    setSearchView(query);
    if (!browseDirectory && !query) {
      directoryQuery = '';
      update.invalidate();
      return;
    }
    update.invalidate();
    queuedQuery = query;
    searchTimer = setTimeout(() => {
      queuedQuery = null;
      if (!isCurrent()) return;
      directoryQuery = query;
      void update(true, false);
    }, 300);
  };
  field.addEventListener('input', input);
  field.addEventListener('compositionend', input);
  return () => {
    clearTimeout(searchTimer);
    field.removeEventListener('input', input);
    field.removeEventListener('compositionend', input);
  };
}

function connectImport(form, isCurrent, message = form.querySelector('[role="status"]')) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const uid = form.elements.uid.value.trim();
    const button = form.querySelector('button');
    if (button.disabled) return;
    button.disabled = true;
    message.textContent = 'Looking up this UID…';
    try {
      const result = await api('import', { uid });
      if (!isCurrent()) return;
      form.elements.uid.value = '';
      navigate(`players/${result.id}`);
    } catch (error) {
      if (isCurrent()) message.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}

async function readLinkedPreview(reader, isCurrent) {
  await authReady;
  const owner = accountSettings?.currentUser();
  const active = () => isCurrent() && accountSettings?.currentUser() === owner;
  if (!owner || !active()) return null;
  const token = await accessToken();
  if (!active()) return null;
  return reader((action, options) => api(action, options, token), active);
}
let initializingProfile;
async function userRequest(operation, options = {}, owner = accountSettings.currentUser()) {
  const token = await accessToken();
  if (accountSettings.currentUser() !== owner) throw new Error('Restart the demo.');
  const data = await api('user', { operation, ...options }, token);
  if (operation === 'me' || operation === 'initialize') accountSettings.setHeaderName(data.profile?.displayName, owner, data.profile?.username);
  if (operation === 'patch' && options.category === 'profile') accountSettings.setHeaderName(options.displayName.trim(), owner, options.username);
  return data;
}

async function ownProfile(owner = accountSettings.currentUser()) {
  if (!owner || accountSettings.currentUser() !== owner) throw new Error('Restart the demo.');
  if (initializingProfile?.owner === owner) return initializingProfile.pending;
  const pending = (async () => {
    const { profile } = await userRequest('me', {}, owner);
    if (accountSettings.currentUser() !== owner) throw new Error('Restart the demo.');
    if (profile) return profile;
    return (await userRequest('initialize', {}, owner)).profile;
  })();
  initializingProfile = { owner, pending };
  try { return await pending; }
  finally { if (initializingProfile?.pending === pending) initializingProfile = undefined; }
}

async function openUserPage(section, value, extra, isCurrent, requestedUid) {
  await authReady;
  if (!isCurrent()) return;
  if (section === 'myprofile') {
    const owner = accountSettings?.currentUser();
    if (!owner) {
      navigate('#settings/linked', { replace: true });
      return;
    }
    const active = () => isCurrent() && accountSettings.currentUser() === owner;
    const token = await accessToken();
    if (!active()) return;
    if (!owner) {
      navigate('#settings/linked', { replace: true });
      return;
    }
    const links = await readCollectionAccounts((action, options) => api(action, options, token), active);
    if (active()) navigate(linkedShowcaseRoute(links, { requirePublished: true }) || '#settings/linked', { replace: true });
    return;
  }
  if (section === 'users') {
    // Older shared profile links keep working only for publicly shared linked accounts.
    let target = '#players';
    if (!extra && isLeyraUsername(value)) {
      try {
        const { profile } = await userRequest('get', { username: value });
        if (profile?.isOwner === true && accountSettings.currentUser()) target = '#myprofile';
        else target = legacyShowcaseRoute(profile);
      } catch {
        // Private or deleted profiles disclose nothing and go to Showcase.
      }
    }
    if (isCurrent()) navigate(target, { replace: true });
    return;
  }
  if (!accountSettings?.currentUser()) {
    const { settingsPage } = !extra ? await settingsModule() : {};
    if (!isCurrent()) return;
    if (!extra) settingsPage(content, value ?? 'account', {}, accountSettings, null, cardSettings, saveCardSettings, setDirty,
      { guest:true, signIn:() => accountSettings?.reauthenticate() });
    else content.innerHTML = views.errorPage('Start the demo to open your Leyra account.');
    return;
  }
  const essentialSettings = section === 'settings' && ['linked','account'].includes(value);
  const profile = value === 'data' ? {} :
    essentialSettings && (availability.suspended || (availability.maintenance && availability.role !== 'Owner'))
      ? { joinedAt: accountSettings.identity()?.joinedAt } : await ownProfile();
  if (!isCurrent()) return;
  const { settingsPage } = await settingsModule();
  if (!isCurrent()) return;
  settingsPage(content, value, profile, accountSettings, userRequest, cardSettings, saveCardSettings, setDirty,
    {linkedAccounts:active => readCollectionAccounts(api, active), loadCharacters:publishedCharacterOptions, savedBuilds:enabled('saved'),
      getDriveRole:async () => availability.suspended ? null : ['Owner','Developer','Supporter'].includes(availability.role) ? availability.role : (await userRequest('me')).profile?.role});
  const verification = content.querySelector('#ownership-form');
  if (!enabled('verification') || availability.suspended) {
    verification?.setAttribute('hidden','');
  } else if (value === 'linked' && uidRegion(requestedUid) && verification) {
    const field = verification.elements.uid;
    if (!field.readOnly && field.value !== requestedUid) {
      field.value = requestedUid;
      field.dispatchEvent(new Event('input'));
    }
  }
}

async function savedRequest(operation, options) {
  await authReady;
  return api('saved', { operation, ...options }, await accessToken());
}

let archiveSelection;
const showcaseRetention = createShowcaseRetention({
  currentUser: () => accountSettings?.currentUser(),
  request: (...args) => accountSettings.privacyRequest(...args),
});
for (const event of ['leyra:ownership', 'leyra:showcase-retention']) {
  window.addEventListener(event, showcaseRetention.invalidate);
}

function connectProfile(player, isCurrent, initialTab) {
  if (['characters', 'ranking', 'saved'].includes(initialTab)) requestAnimationFrame(() => {
    if (isCurrent()) content.querySelector('#profile-character-builds')?.scrollIntoView({ block: 'start' });
  });
  const panel = content.querySelector('#profile-builds');
  if (panel) {
    const target = panel.querySelector('#profile-build-content');
    const selector = panel.querySelector('nav');
    const toggle = content.querySelector('[data-current-builds]');
    const status = panel.querySelector('#profile-characters-status');
    connectSelector(selector);
    selector.scrollLeft = 0;
    disconnectPortraitConstellations = connectPortraitConstellations(selector, id => loadBuild(id, player.id), isCurrent);
    let badgeTimer;
    const paintBadges = () => {
      clearTimeout(badgeTimer);
      const expiry = paintShowcaseRefreshBadges(selector, showcaseRefreshBadges.read(player.id));
      if (Number.isFinite(expiry)) badgeTimer = setTimeout(paintBadges, Math.max(0, expiry - Date.now()));
    };
    disconnectRefreshBadges = () => clearTimeout(badgeTimer);
    const markSeen = id => {
      showcaseRefreshBadges.markSeen(player.id,id);
      paintBadges();
    };
    let selection = 0;
    let visibleBuild = 0;
    let activeId;
    let pendingId, pendingCharacterId;
    const warm = new Map();
    const prepare = id => {
      if (warm.has(id)) return warm.get(id);
      const promise = loadBuild(id, player.id).then(async build => {
        if (!build) return build;
        const template = document.createElement('template');
        template.innerHTML = personalCard(build, settingsForBuild(build));
        await Promise.race([
          Promise.all([...template.content.querySelectorAll('img')].map(img => {
            const preload = new Image();
            preload.src = img.getAttribute('src');
            return preload.decode().catch(() => {});
          })),
          new Promise(resolve => setTimeout(resolve, 700))
        ]);
        return build;
      }).catch(error => { warm.delete(id); throw error; });
      warm.set(id, promise);
      return promise;
    };
    let explicitSelection;
    const select = async (id, opened = false) => {
      if (id === pendingId) {
        if (opened) explicitSelection = id;
        return;
      }
      explicitSelection = opened ? id : undefined;
      if (id === activeId) {
        if (opened) { markSeen(id); explicitSelection = undefined; }
        if (pendingId) {
          selection++;
          pendingId = pendingCharacterId = undefined;
          target.removeAttribute('aria-busy');
        }
        return;
      }
      pendingId = id;
      pendingCharacterId = id;
      const token = ++selection;
      const current = () => isCurrent() && token === selection;
      target.setAttribute('aria-busy', 'true');
      if (!activeId && !target.querySelector('.skeleton-build-frame')) target.innerHTML = profileBuildSkeleton();
      try {
        const build = await prepare(id);
        if (!current()) return;
        if (!build) throw new Error('Build unavailable.');
        const html = views.build(build, settingsForBuild(build), true);
        const replacing = Boolean(activeId);
        const buildView = ++visibleBuild;
        const isVisible = () => isCurrent() && buildView === visibleBuild;
        disconnectTooltips?.(); disconnectTooltips = undefined;
        activeId = id;
        for (const link of selector.querySelectorAll('a')) {
          if (linkRoute(link) === '#builds/' + encodeURIComponent(id)) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        }
        revealMobileSelection(selector,true);
        target.innerHTML = html;
        if (explicitSelection === id) { markSeen(id); explicitSelection = undefined; }
        if (replacing) target.querySelector('.build-card-frame')?.classList.add('build-card-arrived');
        connectBuild(build, isVisible, true, player.showcase?.some(row => row.id === id && row.current === true));
      } catch (error) {
        if (current()) {
          const status = target.querySelector('#build-status');
          if (status) status.textContent = error.message;
          else target.innerHTML = views.status(error.message);
        }
      } finally {
        if (current()) { pendingId = pendingCharacterId = undefined; target.removeAttribute('aria-busy'); }
      }
    };
    selector.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const id = routeKey(linkRoute(link).split('/')[1]);
      if (id) void select(id,true);
    });
    const updateSelection = () => {
      const visible = paintCharacters(selector, player.showcase ?? [], { id: activeId }, status, {showPrivateBadges:Boolean(accountSettings?.currentUser())}).map(build => build.id);
      paintBadges();
      if (pendingCharacterId && !visible.includes(pendingCharacterId)) {
        selection++;
        pendingId = pendingCharacterId = undefined;
        target.removeAttribute('aria-busy');
      }
      if (!visible.length) {
        selection++;
        visibleBuild++;
        pendingId = pendingCharacterId = activeId = undefined;
        target.removeAttribute('aria-busy');
        target.replaceChildren();
        if (!player.showcase?.length) {
          target.innerHTML = '<div class="empty-state profile-empty-builds"><h3>No character builds available</h3><p>This Genshin profile is saved on Leyra, but the player has no characters currently displayed in their public in-game showcase. Builds will appear here after characters are added to the showcase and the profile is refreshed.</p></div>';
        } else if (toggle?.checked) {
          target.innerHTML = '<div class="empty-state profile-empty-builds"><h3>No builds in the latest in-game showcase</h3><p>Turn off “In-game Showcase Only” to view previously imported builds.</p></div>';
        }
        disconnectTooltips?.();
      } else if (!visible.includes(activeId)) {
        if (activeId) {
          visibleBuild++;
          activeId = undefined;
          disconnectTooltips?.(); disconnectTooltips = undefined;
          target.innerHTML = profileBuildSkeleton();
        }
        // The selector groups and sorts portraits; the API order is not the display order.
        const restore = archiveSelection?.profile === player.id && visible.includes(archiveSelection.id) ? archiveSelection.id : null;
        archiveSelection = undefined;
        const first = restore ?? selector.querySelector('[data-portrait-build]')?.dataset.portraitBuild;
        if (!pendingCharacterId && first) void select(first);
      }
    };
    if (toggle) currentFilter(toggle, updateSelection);
    updateSelection();
    void (async () => {
      for (const sibling of (player.showcase ?? []).slice(1, 6)) {
        if (!isCurrent()) break;
        await prepare(sibling.id).catch(() => {});
      }
    })();
  }
  if (player.devPublicReadOnly) return;
  disconnectRefresh = connectProfileRefresh(content.querySelector('#profile-refresh'), player, async result => {
    showcaseRefreshBadges.record(player.id,result?.buildChanges);
    clearShowcase(player.id);
    await route(false, player.id);
  });
  content.querySelector('#request-removal').addEventListener('click', async event => {
    const button = event.currentTarget;
    const status = content.querySelector('#removal-status');
    button.disabled = true;
    try {
      await api('remove', { id: player.id });
      if (isCurrent()) status.textContent = 'Removal request submitted for review.';
    } catch (error) {
      if (isCurrent()) status.textContent = error.message;
      button.disabled = false;
    }
  });
}

function connectLeaderboard(character, isCurrent) {
  const form = content.querySelector('#leaderboard-filters');
  connectDirectory({
    form, result: content.querySelector('#leaderboard-results'), isCurrent,
    fetchRows: offset => {
      const query = form.elements.search.value.trim();
      if (looksLikeUid(query)) throw new Error('Search by player name or the last four digits of a UID.');
      return api('leaderboard', { id: character.id, query, offset, region: form.elements.region.value });
    },
    render: (result, offset) => views.rankedResults(result, offset, character),
  });
}

function connectRankingCards(isCurrent, demoBuild) {
  const dialog = document.createElement('dialog');
  dialog.id = 'ranking-card-dialog';
  dialog.className = 'ranking-card-dialog';
  dialog.setAttribute('aria-labelledby','ranking-card-heading');
  dialog.innerHTML = '<div class="ranking-card-header"><div class="ranking-card-title"><h2 id="ranking-card-heading">Build Card</h2><span class="ranking-card-place" hidden></span></div><form method="dialog"><button class="button" type="submit" aria-label="Close build card">Close</button></form></div><div class="ranking-card-body" aria-live="polite"></div><nav class="ranking-card-actions" aria-label="Build links" hidden></nav>';
  content.append(dialog);
  if (demoBuild) dialog.querySelector('#ranking-card-heading').textContent = 'Preview Build Card';
  const body = dialog.querySelector('.ranking-card-body');
  let request = 0;
  let previousFocus, openedRow, viewedRow;
  let keyboardOpen = false, cardLoaded = false;
  let disconnectCardDetails;
  dialog.addEventListener('close', () => {
    disconnectCardDetails?.(); disconnectCardDetails=undefined;
    request++;
    body.replaceChildren();
    if (!isCurrent()) return;
    if (cardLoaded && openedRow?.isConnected) {
      viewedRow?.classList.remove('ranking-build-viewed');
      openedRow.classList.add('ranking-build-viewed');
      viewedRow = openedRow;
    }
    if (previousFocus?.isConnected) {
      previousFocus.toggleAttribute('data-rank-pointer-restore', !keyboardOpen);
      previousFocus.focus({preventScroll:true});
    }
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) { const bounds=dialog.getBoundingClientRect(); if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom) dialog.close(); } });
  async function open(row, fromKeyboard = false) {
    const id = row.dataset.buildId;
    if (!(demoBuild ? /^demo-vodyanitsa-\d{1,2}$/ : /^b-[a-f0-9]{32}$/).test(id) || !isCurrent() || dialog.open) return;
    previousFocus = row.querySelector('.ranking-open-build');
    openedRow = row;
    keyboardOpen = fromKeyboard;
    cardLoaded = false;
    const ticket=++request;
    // Header: rank and placement from the row; links to the full build and the player.
    const rank = Number(row.dataset.rank) || null;
    const player = row.querySelector('.ranking-player-name')?.textContent.trim() ?? '';
    const placement = row.querySelector('.ranking-rv-cell')?.textContent.trim() ?? '';
    const placeTone = row.querySelector('.ranking-rv-cell .ranking-score')?.className.match(/ranking-score--\w+/)?.[0] ?? '';
    dialog.querySelector('#ranking-card-heading').textContent = demoBuild ? 'Preview Build Card' : rank ? `#${rank} · ${player}` : 'Build Card';
    const place = dialog.querySelector('.ranking-card-place');
    place.hidden = !placement || Boolean(demoBuild);
    place.textContent = placement;
    place.className = 'ranking-card-place ranking-score ' + placeTone;
    const actions = dialog.querySelector('.ranking-card-actions');
    const profileId = row.querySelector('.ranking-player-link')?.getAttribute('href')?.match(/p-[a-f0-9]{32}/)?.[0];
    const profile = profileId ? '#players/' + profileId : '';
    actions.hidden = Boolean(demoBuild);
    actions.innerHTML = demoBuild ? '' : `<a class="button" href="${routeHref('#builds/' + id)}">Full build &amp; artifact analysis →</a>${profile ? `<a class="button" href="${routeHref(profile)}">Player profile →</a>` : ''}`;
    body.innerHTML = '<p class="sr-only" role="status">Loading build card…</p>' + buildCardSkeleton();
    dialog.showModal();
    try {
      const build = demoBuild ? demoBuild(id) : await loadBuild(id);
      if (ticket!==request || !dialog.open || !isCurrent()) return;
      if (!build) throw new Error('Build unavailable.');
      body.innerHTML = personalCard(build,settingsForBuild(build),true,'ranking-personal-card-title');
      placeDesktopCV(body);
      void paintLocalSplash(body, build);
      cardLoaded = true;
      if (!demoBuild) void linkBuildDatabase(null,build,body);
      disconnectCardDetails = connectRankingDetails(dialog);
    } catch (error) {
      if (ticket===request && dialog.open && isCurrent()) body.textContent = error?.message || 'Build unavailable.';
    }
  }
  for(const row of content.querySelectorAll('.ranking-build-row')) {
    row.addEventListener('click',event=>{ if(event.target.closest('a,button')) return; void open(row); });
    const trigger = row.querySelector('.ranking-open-build');
    trigger.addEventListener('click',event=>void open(row, event.detail === 0));
    trigger.addEventListener('blur',()=>trigger.removeAttribute('data-rank-pointer-restore'));
  }
}

function connectBuild(build, isCurrent, embedded = false, activeShowcaseBuild = false) {
  const downloadControl = content.querySelector('.card-actions #export-card');
  downloadControl?.parentElement.prepend(downloadControl);
  connectArtifactAnalyzer(content, () => build.savedName || build.id?.startsWith('s-') ?
    savedRequest('get', { id:build.id, analysis:true }) : api('build', { id:build.id, analysis:true, includePrivate:true }), isCurrent);
  let disconnectCard = connectRankingDetails(content.querySelector('#build-card-view'));
  disconnectTooltips = () => { disconnectCard?.(); };
  const card = content.querySelector('#build-card-view');
  placeDesktopCV(card);
  void paintLocalSplash(card, build);
  void linkBuildDatabase(null,build,card);
  if (!build.archivePrivate) void showBuildPlacement(build, isCurrent);
  const settings = content.querySelector('#card-settings');
  const status = content.querySelector('#build-status');
  let splashEditor;
  const desktopEdit = matchMedia('(min-width: 891px) and (hover: hover) and (pointer: fine)');
  const positionEdit = () => {
    settings.style.removeProperty('--card-editor-x');
    if (!settings.open || !desktopEdit.matches || !card?.isConnected) return;
    const frame = card.querySelector('.build-card-frame') ?? card;
    const viewport = document.documentElement.clientWidth;
    const width = settings.getBoundingClientRect().width;
    const side = Math.min(frame.getBoundingClientRect().right + 18, viewport - width - 18);
    settings.style.setProperty('--card-editor-x', Math.round(Math.max(0,side - (viewport - width) / 2)) + 'px');
  };
  content.querySelector('#display-card').addEventListener('click', () => {
    settings.showModal();
    positionEdit();
    window.addEventListener('resize',positionEdit);
    settings.addEventListener('close',()=>window.removeEventListener('resize',positionEdit),{once:true});
    splashEditor?.refreshPreviewAspect();
  });
  settings.addEventListener('change', event => {
    const field = event.target.name;
    if (!saveBuildCardEdit(build, field, event.target.checked)) return;
    if (field === 'showCv') disconnectCard?.();
    updateBuildCardDisplay(card, build, settingsForBuild(build), field);
    if (field === 'showCv') disconnectCard = connectRankingDetails(card);
  });
  let exportVersion = 0;
  let pngDialog;
  const closePngDialog = () => {
    pngDialog?.close();
    pngDialog?.remove();
    pngDialog = undefined;
  };
  const invalidateExport = () => {
    exportVersion++;
    closePngDialog();
    if (status.querySelector('[data-png-actions]')) status.replaceChildren();
  };
  settings.addEventListener('change', event => {
    if (event.target.matches('.account-form input[type="checkbox"]')) invalidateExport();
  });
  settings.classList.add('card-edit-dialog');
  const visibility = settings.querySelector('.account-form');
  const footer = settings.querySelector(':scope > p');
  if (visibility) {
    visibility.setAttribute('role', 'group');
    visibility.setAttribute('aria-label', 'Card details');
    const heading = document.createElement('h3');
    heading.className = 'card-edit-heading';
    heading.textContent = 'Card details';
    visibility.before(heading);
    const labels = { showName: 'Player name', showUid: 'UID', showCv: 'Crit Value' };
    for (const label of visibility.querySelectorAll('label')) {
      const input = label.querySelector('input');
      if (!input || !Object.hasOwn(labels, input.name)) continue;
      const title = document.createElement('span');
      title.textContent = labels[input.name];
      label.replaceChildren(title, input);
    }
  }
  splashEditor = connectLocalSplashControls(settings, card, build, invalidateExport);
  if (footer) {
    footer.className = 'card-edit-note';
    footer.textContent = 'Changes save automatically in this browser and apply to PNG exports.';
    settings.append(footer);
  }
  content.querySelector('#export-card').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    await splashEditor?.flushAdjustments();
    if (!isCurrent()) return;
    const version = ++exportVersion;
    closePngDialog();
    status.textContent = 'Preparing high-resolution PNG…';
    try {
      const { download, file } = await downloadCard(build, settingsForBuild(build));
      if (!isCurrent() || version !== exportVersion) {
        URL.revokeObjectURL(download.href);
        if (isCurrent() && status.textContent === 'Preparing high-resolution PNG…') status.replaceChildren();
        return;
      }
      const touchDevice = matchMedia('(pointer: coarse)').matches || /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const shareData = { files: [file] };
      const canShareFile = typeof navigator.share === 'function' && typeof navigator.canShare === 'function' &&
        navigator.canShare(shareData);
      const actions = document.createElement('span');
      actions.dataset.pngActions = '';
      if (touchDevice) {
        const preview = document.createElement('a');
        preview.href = download.href;
        preview.target = '_blank';
        preview.rel = 'noopener';
        preview.className = 'button png-preview-action';
        preview.innerHTML = `${icon('eye')}<span>Open image</span>`;
        download.className = 'button png-preview-action';
        download.setAttribute('aria-label', 'Download PNG');
        download.innerHTML = `${icon('download')}<span>Download</span>`;
        if (canShareFile) {
          const share = document.createElement('button');
          share.type = 'button';
          share.className = 'button primary png-preview-action png-preview-main';
          share.innerHTML = `${icon('share')}<span>Share PNG</span>`;
          share.addEventListener('click', () => {
            // Call directly from the click so iOS still has user activation.
            navigator.share(shareData).catch(error => {
              if (error.name !== 'AbortError' && actions.isConnected) hint.textContent = 'Open the image and touch and hold it to save. ';
            });
          });
          actions.append(share);
        }
        actions.append(preview, download);
      } else {
        actions.append(download);
      }
      const hint = document.createElement('span');
      hint.textContent = touchDevice && canShareFile ? 'Choose Save Image in the share menu. ' :
        touchDevice ? 'Open the image and touch and hold it to save. ' : 'PNG ready. ';
      let dialog;
      if (touchDevice) {
        dialog = document.createElement('dialog');
        dialog.className = 'png-preview-dialog';
        dialog.setAttribute('aria-labelledby', 'png-preview-title');
        if (typeof dialog.showModal === 'function') {
          const image = new Image();
          image.alt = 'Build Card PNG preview';
          image.className = 'png-preview-image';
          image.src = download.href;
          await image.decode().catch(() => {});
          if (!isCurrent() || version !== exportVersion) {
            URL.revokeObjectURL(download.href);
            if (isCurrent()) status.replaceChildren();
            return;
          }
          dialog.innerHTML = '<form method="dialog" class="dialog-close"><button type="submit" class="button" aria-label="Close PNG preview">×</button></form><h2 id="png-preview-title">Build Card PNG</h2>';
          const instructions = document.createElement('p');
          hint.textContent = canShareFile ? 'Touch and hold the image to save it, or use Share PNG.' : 'Touch and hold the image to save it.';
          instructions.append(hint);
          dialog.append(image, instructions, actions);
          dialog.addEventListener('close', () => {
            if (pngDialog === dialog) pngDialog = undefined;
            dialog.remove();
          });
          pngDialog = dialog;
          status.parentElement.append(dialog);
          status.replaceChildren();
          dialog.showModal();
        } else {
          status.replaceChildren(hint, actions);
        }
      } else {
        status.replaceChildren(hint, actions);
        download.click();
      }
      setTimeout(() => {
        if (dialog?.open) {
          dialog.addEventListener('close', () => URL.revokeObjectURL(download.href), { once: true });
          return;
        }
        URL.revokeObjectURL(download.href);
        if (actions.isConnected) status.textContent = 'PNG link expired. Select Download to create it again.';
      }, 120_000);
    } catch {
      if (isCurrent() && version === exportVersion) status.textContent = 'PNG export is unavailable in this browser.';
    } finally {
      button.disabled = false;
    }
  });
  content.querySelector('#share-build')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(new URL(routeHref(`#${build.savedName ? 'saved' : 'builds'}/${encodeURIComponent(build.id)}`), location.origin).href);
      status.textContent = 'Build link copied.';
    } catch {
      status.textContent = 'Unable to copy the build link.';
    }
  });
  if (!build.playerId) return;
  const selector = content.querySelector('#build-characters');
  let showcase;
  if (selector) connectSelector(selector);
  if (!embedded && !build.savedName && selector) {
    disconnectPortraitConstellations = connectPortraitConstellations(selector, id => loadBuild(id, build.playerId), isCurrent);
    let characters = [build];
    const renderCharacters = () => paintCharacters(selector, characters, build, undefined, {showPrivateBadges:Boolean(accountSettings?.currentUser())});
    currentFilter(content.querySelector('[data-current-builds]'), renderCharacters);
    renderCharacters();
    showcase = loadShowcase(build);
    void showcase.then(result => {
      if (isCurrent()) {
        characters = result;
        renderCharacters();
      }
    }).catch(() => {});
  }

  const actions = content.querySelector('#saved-build-actions');
  if (actions && build.canManageArchive === true) {
    connectArchivePrivacy(actions,status,build,{
      currentUser:()=>accountSettings?.currentUser(), active:isCurrent,
      request:(...args)=>accountSettings.privacyRequest(...args),
      updated:()=>{
        clearShowcase();
        if (embedded) archiveSelection = {id:build.id,profile:build.playerId};
        void route();
      },
    });
  }
  if (actions && !build.savedName && (build.current === true || activeShowcaseBuild || showcase)) {
    void (async () => {
      const current = build.current === true || activeShowcaseBuild ||
        (await showcase)?.some(row => row.id === build.id && row.current === true);
      if (!current || !isCurrent()) return;
      await authReady;
      if (isCurrent()) await connectRetentionAction(actions, status, build, showcaseRetention, isCurrent);
    })().catch(() => { /* An unsupported or unavailable account must not show a save control. */ });
  }

  // Legacy snapshot controls are only for old snapshot links, never standard Showcase cards.
  if (!build.savedName || !enabled('saved')) return;
  void savedRequest('list', { id: build.playerId }).then(result => {
    if (!isCurrent()) return;
    if (build.savedName && selector) paintSaved(selector, result.builds, build);
    if (!result.canManage || (build.savedName && !build.canManage)) return;
    connectSavedActions(content.querySelector('#saved-build-actions'), build, savedRequest, action => {
      if (!isCurrent()) return;
      if (action === 'delete') navigate(`players/${build.playerId}`);
      else void route();
    });
  }).catch(() => {});
}

content.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.dataset.fallback !== undefined) {
    if (event.target.dataset.gameIconFallback) {
      const alternate = event.target.dataset.gameIconFallback;
      delete event.target.dataset.gameIconFallback;
      event.target.src = alternate;
      return;
    }
    const alternatives = event.target.dataset.portraitFallback?.split(' ').filter(Boolean);
    if (alternatives?.length) {
      const [next, ...remaining] = alternatives;
      event.target.dataset.portraitFallback = remaining.join(' ');
      event.target.classList.add('card-portrait-fallback');
      event.target.src = next;
      return;
    }
    if (event.target.dataset.portraitFallback !== undefined) {
      event.target.remove();
      return;
    }
    const placeholder = document.createElement('span');
    placeholder.className = `${event.target.className} image-placeholder`;
    placeholder.innerHTML = icon('star');
    event.target.replaceWith(placeholder);
  }
}, true);
const shareSite = document.querySelector('#share-site');
const shareLabel = shareSite.querySelector('span');
let shareFeedback;
shareSite.addEventListener('click', async () => {
  const url = new URL('/', location.origin).href;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Leyra', url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    shareLabel.textContent = 'Copied';
    shareSite.setAttribute('aria-label','Leyra link copied');
    clearTimeout(shareFeedback);
    shareFeedback = setTimeout(() => {
      shareLabel.textContent = 'Share';
      shareSite.setAttribute('aria-label','Share Leyra');
    },1800);
  } catch {
    const dialog = document.querySelector('#share-site-dialog');
    const input = dialog.querySelector('input');
    input.value = url;
    dialog.showModal();
    input.select();
  }
});
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  content.focus();
});
const backToTop = document.querySelector('#back-to-top');
const updateBackToTop = () => backToTop.toggleAttribute('data-visible', window.scrollY >= 400);
window.addEventListener('scroll', updateBackToTop, { passive:true });
backToTop.addEventListener('click', event => {
  if (event.detail === 0) content.focus({ preventScroll:true });
  window.scrollTo({ top:0, behavior:motionPreference.matches?'instant':'smooth' });
});
updateBackToTop();

const siteHeader = document.querySelector('.site-header');
const updateHeaderHeight = () => document.documentElement.style.setProperty(
  '--site-header-height', `${siteHeader.getBoundingClientRect().height}px`,
);
updateHeaderHeight();
new ResizeObserver(updateHeaderHeight).observe(siteHeader);
const mobile=connectMobileNavigation({nav});
connectDesktopNavigation(nav);
const authReady = connectAccount(mobile);
void authReady.then(() => watchVerificationRefresh(() => accountSettings)).catch(() => {});
normalizeLegacyRoute();
let headerOwner;
// Provision after OAuth/session restoration even on Home and other public routes.
void authReady.then(() => {
  headerOwner = accountSettings?.currentUser();
  if (headerOwner) return ownProfile(headerOwner);
}).catch(() => { /* The account pages can retry without blocking public browsing. */ });
window.addEventListener('leyra:ownership', () => {
  clearShowcase();
  archiveSelection = undefined;
  const owner=accountSettings.currentUser();
  if (owner && owner === headerOwner && content.querySelector('.uid-link-dialog[open]')) return;
  if (owner && owner !== headerOwner) {
    // Defer Supabase session reads until its auth-state callback has returned.
    setTimeout(() => { void ownProfile(owner).catch(() => {}); }, 0);
  }
  headerOwner=owner;
  if (!currentRoute() || currentRoute() === '#home' || /^#(?:tools(?:\/calculator)?|my-collection)(?:\?|$)/.test(currentRoute()) || /^#achievements(?:\/|$)/.test(currentRoute()) || /^#(?:players|builds|saved|users)\//.test(currentRoute()) || /^#(?:myprofile|profileedit|settings(?:\/.*)?)$/.test(currentRoute()) && !accountSettings.currentUser()) {
    setDirty(false);
    queueMicrotask(() => void route());
  }
});
// Warm only overview thumbnails on deliberate navigation intent.
const guidesLink = document.querySelector('#navigation a[href="#guides"]');
function warmGuideCards() {
  guidesLink.removeEventListener('pointerenter', warmGuideCards);
  guidesLink.removeEventListener('focus', warmGuideCards);
  if (navigator.connection?.saveData || currentRoute().startsWith('#guides')) return;
  for (const id of [10000149, 10000147, 10000137, 10000136]) {
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = new URL('../assets/guide-cards/v1/' + id + '.webp', import.meta.url).href;
  }
}
guidesLink?.addEventListener('pointerenter', warmGuideCards);
guidesLink?.addEventListener('focus', warmGuideCards);

connectRoutes({ canNavigate() {
  if (dirtyPage && !confirm('Discard unsaved changes?')) return false;
  setDirty(false);
  return true;
} });
window.addEventListener('leyra:routechange', () => {
  if (currentRoute() === activeHash) return;
  if (dirtyPage && !confirm('Discard unsaved changes?')) {
    history.replaceState(activeHistory,'',activeUrl);
    return;
  }
  if (history.state?.leyraRoute !== currentRoute()) {
    const state = history.state;
    const replacedSettingsTab = isSettingsRoute(activeHash) && isSettingsRoute(currentRoute()) &&
      state?.leyraRoute === activeHash && Object.hasOwn(state, 'leyraSettingsOrigin');
    history.replaceState({
      ...(replacedSettingsTab ? state : {}),
      leyraRoute: currentRoute(),
      leyraPrevious: replacedSettingsTab ? state.leyraPrevious : currentRoute() !== activeHash,
    }, '');
  }
  setDirty(false);
  void route(true);
});
// "Try again" on a failed page load re-runs the current route.
document.addEventListener('click', event => {
  if (event.target.closest?.('[data-retry-route]')) void route(true);
});
window.addEventListener('beforeunload', event => {
  if (!dirtyPage) return;
  event.preventDefault();
  event.returnValue = '';
});
function connectProfileBannerActions(root) {
  const toolbar = root.querySelector('[data-profile-toolbar]');
  const banner = root.querySelector('[data-profile-banner-actions]');
  const form = root.querySelector('#profile-refresh');
  if (!toolbar || !banner || !form) return;
  const info = connectShowcaseBuildsInfo(root);
  const refresh = form.querySelector('.uid-refresh-control');
  const cooldown = form.querySelector('[data-refresh-cooldown]');
  const favorite = toolbar.querySelector('[data-player-favorite]');
  const feedback = toolbar.querySelector('[data-favorite-feedback]');
  const desktop = matchMedia('(min-width: 891px)');
  function place() {
    if (desktop.matches) {
      if (info) banner.append(info);
      if (refresh && !form.hidden) banner.append(refresh);
      if (favorite) banner.append(favorite);
    } else {
      if (info) (form.hidden ? toolbar : form).insertBefore(info, form.hidden ? feedback : cooldown);
      if (refresh) form.insertBefore(refresh, cooldown);
      if (favorite) toolbar.insertBefore(favorite, feedback);
    }
  }
  place();
  desktop.addEventListener('change', place);
  return () => desktop.removeEventListener('change', place);
}

function focusRefresh() {
  const button = content.querySelector('#refresh-profile');
  if (!button || button.form?.hidden) return;
  button.scrollIntoView({ block: 'center' });
  button.focus({ preventScroll: true });
}

window.addEventListener('leyra:open-refresh', event => {
  const hash = `#players/${event.detail}`;
  if (currentRoute() === hash) focusRefresh();
  else {
    openRefreshFor = event.detail;
    navigate(hash);
  }
});
void route();
void refreshDiscordInvite(api);

// Recheck when visitors return to an existing tab, without background requests.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || previewComingSoon || content.hasAttribute('aria-busy') || dirtyPage) return;
  if (currentRoute().split('?', 1)[0] === '#about') return;
  const viewer = accountSettings?.currentUser();
  void checkAvailability(viewer).then(state => {
    if (viewer !== accountSettings?.currentUser() || content.hasAttribute('aria-busy') || dirtyPage) return;
    const showingPublicTools = Boolean(content.querySelector(':scope > [data-public-tools-notice]'));
    if (mainOutage(state) && showingPublicTools) return;
    paintHeaderBeta(state);
    if (showingPublicTools || serviceScreen(state, Boolean(viewer)) !== (document.body.dataset.serviceScreen ?? null)) void route();
  });
});

// Leaderboard search: name or Genshin UID → that player's page, with the row highlighted.
function connectRankingFind(root, { slug, selected, highlight, demoRows }) {
  if (highlight) {
    const row = root.querySelector(`.ranking-build-row[data-rank="${highlight}"]`);
    if (row) { row.classList.add('ranking-row-found'); row.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }
  const form = root.querySelector('[data-ranking-find]');
  if (!form) return;
  const status = form.querySelector('.ranking-find-status');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const query = form.elements.query.value.trim();
    if (!query) return;
    status.textContent = 'Searching…';
    try {
      let rank = 0;
      if (demoRows) {
        const index = demoRows.findIndex(row => row.playerName?.toLowerCase().includes(query.toLowerCase()));
        rank = index + 1;
      } else {
        const filter = /^\d{9,10}$/.test(query) ? { uid: query } : { name: query };
        const result = await api('rankings', { operation: 'find', slug, ...filter });
        rank = Number(result?.rank) || 0;
      }
      if (!rank) { status.textContent = 'This player has no build on this leaderboard.'; return; }
      const next = new URLSearchParams(currentRoute().split('?')[1] ?? '');
      next.set('character', selected);
      next.set('offset', String(rankingPageFor(rank)));
      next.set('highlight', String(rank));
      navigate('#build-score?' + next.toString());
    } catch (error) {
      status.textContent = error.message || 'Search is unavailable right now.';
    }
  });
}

// Shows "Top x%" on the build's Leaderboard button when this player's build is ranked.
async function showBuildPlacement(build, isCurrent) {
  const slot = content.querySelector('[data-build-placement]');
  if (!slot) return;
  await loadRankingBoards();
  if (!isCurrent() || !slot.isConnected) return;
  const target = characterBuildScoreLink(build.name, build.element, build.characterId ?? build.id);
  if (!target) { slot.remove(); return; }
  const params = new URLSearchParams(target.split('?')[1]);
  const name = params.get('character');
  const board = boardForKey(name) ?? boardForKey(firstModeKey(name)) ?? rankingBoards().find(row => row.character === name);
  if (board) params.set('character', board.key);
  const href = () => routeHref('#build-score?' + params);
  const link = slot.matches('template') ? slot.content.firstElementChild : slot;
  link.setAttribute('href', href());
  if (slot !== link) slot.replaceWith(link);
  if (!board || !isPublicId(build.playerId)) return;
  try {
    const result = await api('rankings', { operation: 'find', slug: board.slug, buildId: build.id });
    if (!isCurrent() || !result?.rank || !result?.total) return;
    const top = Math.max(1, Math.ceil(result.rank / result.total * 100));
    const label = link.querySelector('.build-action-label');
    if (label) label.textContent = `Top ${top}%`;
    link.title = `Rank #${result.rank} on the ${board.character} leaderboard`;
    params.set('offset', String(rankingPageFor(result.rank)));
    params.set('highlight', String(result.rank));
    link.setAttribute('href', href());
  } catch {}
}

