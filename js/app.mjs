import { paintDiscordInvites, refreshDiscordInvite } from './discord-invite.mjs?v=20261208.discord-short-links';
import { settingsEntryRoute } from './settings-switch.mjs?v=20261207.dev-account-parity';
import { canOpenConsole } from './console-access.mjs?v=20261206.console-staff';
import { isDevPreview } from './dev-host.mjs';
import { betaEntryPreview, isBetaEntryPreview, isPublicAboutRoute } from './beta-entry.mjs?v=20261208.beta-entry';
import { connectShowcaseHero } from './showcase-hero.mjs?v=20261205.showcase-help';
import { createShowcaseDiscovery } from './showcase-discovery.mjs?v=20261205.showcase-discover';
import { connectShowcaseShelfDrag } from './showcase-shelf-drag.mjs?v=20261205.showcase-live-search';
import { paintShowcaseNamecard } from './showcase-namecard.mjs?v=20261205.showcase-namecards';
import { connectRecentShowcases, rememberShowcase, recentShowcases } from './showcase-recent.mjs?v=20261207.dev-account-parity';
import { directoryProfiles, isDirectoryProfile, openDevShowcaseUid } from './dev-showcase.mjs?v=20261206.dev-uid-import';
import { isDevWriteLocation } from './dev-supabase.mjs?v=20261206.isolated-dev';
import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { connectLeaderboardFavorites } from './leaderboard-favorites.mjs?v=20261207.rank-no-count2';
import { connectRoutes, currentRoute, isReturnRoute, linkRoute, navigate, normalizeLegacyRoute, routeHref } from './routes.mjs?v=20261207.profile-url-reload';
import { resolveIndexedUid, uidProfileRoute } from './uid-profile-route.mjs?v=20261204.leyra-dev-showcase-path';
import { skyForRoute } from './page-sky.mjs?v=20261205.quiet-route-skies';
import { connectArtifactAnalyzer } from './artifact-analyzer.mjs?v=20261208.build-card-beta';
import { rankingPageFor, buildScorePage, connectRankingLeaders, isBuildScoreCharacter, connectCharacterFilter, replaceRankingResults, boardForKey, firstModeKey, rankingBoards, setRankingBoards } from './build-score.mjs?v=20261207.leaderboard-start';
import { connectArchiveBuildControls } from './archive-build-controls.mjs?v=20261208.archive-confirm-dialog';
import { clearShowcase, loadBuild, loadShowcase } from './showcase-cache.mjs?v=20261208.showcase-archive';
import { personalCard } from './personal-card.mjs?v=20261208.showcase-archive';
import { leaderboardsEnabled } from './features.mjs';
import { connectProfileRefresh, createRefreshToast } from './profile-refresh.mjs?v=20261206.scoring-v2';
import { looksLikeUid, uidRegion } from './regions.mjs';
import { connectAccount, accessToken, suggestedProfileAvatar, accountSettings } from './auth.mjs?v=20261207.profile-url-reload';
import { api, setApiSessionProvider } from './api.mjs?v=20261208.account-uid-separation';
import { isPublicId } from './data.mjs?v=20261205.alpha-031';
import { connectDirectoryTools } from './showcase-directory-tools.mjs?v=20261206.directory-tools';
import { catalogue } from './game.mjs?v=20261207.tier-icons';
import { readCollectionAccounts } from './collection-accounts.mjs?v=20261205.uid-collections';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';
import { downloadCard, placeDesktopCV, updateBuildCardDisplay } from './card.mjs?v=20261208.custom-art-fades';
import { connectLocalSplashControls, paintLocalSplash } from './card-local-splash.mjs?v=20261208.custom-art-fades';
import { connectWeaponTitleFit } from './weapon-title-fit.mjs?v=20261204.leyra-dev-weapon-inset';
import { connectSavedActions, connectSelector, connectPortraitConstellations, revealMobileSelection, currentFilter, paintCharacters, savedBuildShowcaseRoute } from './saved-builds.mjs?v=20261208.showcase-archive';
import { userProfile, connectUserShare, connectProfileShowcase, connectMainAccount, initialAvatar } from './user-profile.mjs?v=20261208.leyra-profile-loading';
import { consoleAccessTtl, consolePageSkeleton } from './console-skeleton.mjs?v=20261208.skeleton-parity';
// Page modules that only some visitors need load when their page opens.
const consoleModule = () => import('./administration.mjs?v=20261208.registration-webhook');
const settingsModule = () => import('./settings.mjs?v=20261208.leyra-profile-loading');
const achievementsModule = () => import('./achievements.mjs?v=20261208.build-card-beta');
import { connectMobileNavigation } from './mobile-navigation.mjs?v=20261208.showcase-header-link';
import { connectDesktopNavigation } from './desktop-navigation.mjs?v=20261208.showcase-header-link';
import * as views from './views.mjs?v=20261208.showcase-archive';
import { connectProfileLink } from './profile-link.mjs?v=20261208.account-uid-separation';
import { watchVerificationRefresh } from './signature-refresh.mjs?v=20261204.uid-auto-signature1';
import { connectProfileFavorite, connectPlayerFavorites, readPlayerFavorites } from './player-favorites.mjs?v=20261207.showcase-favorite-fix';
import { home, connectHomepage, announcementPage, announcementList } from './home.mjs?v=20261208.build-card-beta';

import { databaseHome, databaseSwitch, connectDatabaseArt } from './database-home.mjs?v=20261208.events-banner';
import { wishPageSkeleton } from './wish-skeleton.mjs?v=20261208.skeleton-parity';
import { connectProgressHub, progressHome, progressSwitch } from './progress-home.mjs?v=20261208.wish-names';
import { categories as gameCategories, gameDirectory, gameDirectorySkeleton, gameDetail, linkBuildDatabase, connectRankingDetails, publishedCharacterOptions } from './game-database.mjs?v=20261208.showcase-archive';

import { listSkeleton, pageSkeleton, pageSkeletonKind, profileBuildSkeleton, buildCardSkeleton, buildScoreSkeleton } from './skeleton.mjs?v=20261208.leyra-profile-loading';


import { tierList, switchTierListView, tierListSkeleton } from './tier-list.mjs?v=20261207.profile-url-reload';

import { connectDesktopCardScale } from './desktop-card-scale.mjs?v=20261207.uid-keep-card';

import { eventCalendarSkeleton } from './event-calendar-skeleton.mjs?v=20261208.skeleton-parity2';

// Dev: hide the rotating public directory, while leaving direct name/UID search available.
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
const pages = ['home', 'players', 'database', 'characters', 'weapons', 'artifacts', 'achievements', 'build-score', 'tier-list', 'leaderboards', 'about', 'my-collection', 'tools', 'events'];
let routeVersion = 0;
let renderedHash;
let renderedUser;
let disconnectTooltips;
let disconnectRefresh;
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
let databaseAvailabilityRequest;
const previewUnavailable = new Set(['support', 'reports', 'saved']);
const enabled = feature => !previewUnavailable.has(feature) && availability.flags[feature] !== false;
let dirtyPage = false;
let activeHash = currentRoute();
let activeUrl = location.href;
let activeHistory = history.state;

const isCharacterLeaderboard = route => /^#build-score(?:\?|$)/.test(route ?? '');
const isRankingOriginProfile = route => /^#players\/(?:p-[a-f0-9]{32}|[1-9]\d{8,9})(?:\?[^#\\]*)?$/.test(route ?? '');

const isSettingsRoute = route => /^#settings(?:[/?]|$)/.test(route ?? '');
const isSettingsOrigin = route => isReturnRoute(route) && !isSettingsRoute(route);

function showBackLink(fallback, direct = false, goBackInHistory = false) {
  if (direct) content.querySelector(':scope > a.back')?.remove();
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
  (namecard ?? toolbar ?? content).prepend(link);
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
  if (isBetaEntryPreview(location.search, section, rawId, extra)) {
    content.innerHTML = betaEntryPreview();
    paintDiscordInvites(content);
    content.removeAttribute('aria-busy');
    content.removeAttribute('data-page');
    content.removeAttribute('data-tool');
    renderedHash = renderedUser = undefined;
    document.title = 'Leyra · Beta preview';
    if (moveFocus) content.querySelector('#beta-entry-heading')?.focus();
    return;
  }
  const homeRoute = section === '' || section === 'home';
  document.body.dataset.sky = skyForRoute(section, rawId, document.documentElement.dataset.skyStyle === 'classic');
  const page = pages.includes(section) ? section : ['builds', 'saved'].includes(section) ? 'players' : 'home';
  const gamePage = Object.hasOwn(gameCategories, page);
  const databasePage = section === 'database' || gamePage;
  const progressSection = section === 'my-collection' ? 'collection' : section === 'achievements' ? 'achievements' :
    section !== 'tools' ? '' : !rawId ? 'progress' :
    ['wish','wish-counter'].includes(rawId) ? 'wish' : rawId;
  const sectionNav = (loading = false) => databasePage ? databaseSwitch(page, Boolean(rawId), loading) :
    progressSection ? progressSwitch(progressSection, section === 'achievements' && Boolean(rawId), loading) : '';
  let databaseView;
  const attachSectionNav = () => {
    if (!databasePage && !progressSection) return;
    let switcher = content.querySelector(':scope > .section-switch');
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
  // Set the Wish Counter's shell before either the placeholder or the dashboard is rendered.
  if (progressSection === 'wish' && !extra) content.dataset.tool = 'wish';
  else delete content.dataset.tool;
  const playerDirectory = section === 'players' && rawId === undefined;
  const favoritesTab = playerDirectory && params.get('tab') === 'favorites';
  content.dataset.page = playerDirectory ? 'players-directory' :
    (gamePage || ['database','build-score','tier-list','achievements','my-collection','tools','settings','admin','events'].includes(section) ? section : '');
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
  const standaloneOverview = ['settings','admin','users','myprofile'].includes(section) || playerDirectory || gamePage && rawId === undefined || section === 'events' || section === 'tier-list' || section === 'database' ||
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
      favoriteCount:directoryProfiles(readPlayerFavorites()).length,
      recentCount:!favoritesTab || !showcasePlayerDirectoryEnabled ? directoryProfiles(recentShowcases()).length : 0}) :
    section==='tier-list' ? tierListSkeleton(params.get('view')) :
    section==='build-score' ? buildScoreSkeleton(Boolean(requestedSkeletonCharacter),
      !requestedSkeletonCharacter || isBuildScoreCharacter(requestedSkeletonCharacter) ?
        buildScorePage([], requestedSkeletonCharacter ?? '') : undefined) :
    pageSkeleton(section === 'settings' ? 'settings-layout' : pageSkeletonKind(section, rawId !== undefined, gamePage),
      {withBack:!standaloneOverview,settingsTab:rawId,settingsGuest:!currentUser,achievementsPreview:true,gameCategory:page});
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
    content.querySelector(':scope > a.back')?.remove();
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
  try {
    let consoleStateKnown = availabilityCheckedUser === currentUser && Date.now() - availabilityCheckedAt < consoleAccessTtl;
    if (!reuseAdminStatus && (isDevWriteLocation(location) || !['tools','events'].includes(section)) && !reuseTierAvailability && !reuseRankingAvailability && !reuseDatabaseAvailability && !(switchSettingsTab && availabilityCheckedUser === currentUser && Date.now() - availabilityCheckedAt < 60_000)) {
      await authReady;
      if (!isCurrent()) return;
      const viewer = accountSettings?.currentUser();
      let check;
      if (databasePage && databaseAvailabilityRequest && databaseAvailabilityRequest.viewer === viewer) {
        check = databaseAvailabilityRequest.promise;
      } else {
        check = api('availability').catch(() => null);
        if (databasePage) {
          const pending = { viewer, promise:check };
          databaseAvailabilityRequest = pending;
          void check.then(() => { if (databaseAvailabilityRequest === pending) databaseAvailabilityRequest = undefined; });
        }
      }
      const state = await check;
      if (!isCurrent()) return;
      consoleStateKnown = Boolean(state?.flags);
      if (!consoleStateKnown) availabilityCheckedAt = 0;
      if (state?.flags) {
        availability = state;
        availabilityCheckedAt = Date.now();
        availabilityCheckedUser = viewer;
      }
    }
    const adminEntry = document.querySelector('#admin-menu-entry');
    const staffViewer = accountSettings?.currentUser();
    const isAdminStaff = canOpenConsole(availability, staffViewer, availabilityCheckedUser, consoleStateKnown);
    adminEntry.hidden = !isAdminStaff;
    const essential = isPublicAboutRoute(section, rawId, extra) || section==='support' ||
      (section==='settings' && ['linked','account'].includes(rawId));
    const betaPage = isDevWriteLocation(location) && availability.betaMode === true && !essential;
    const betaMember = staffViewer && availabilityCheckedUser === staffViewer && availability.session === true &&
      !availability.suspended && (['Owner','Developer'].includes(availability.role) || availability.betaTester === true);
    if (betaPage && !betaMember && !(availability.maintenance && availability.role !== 'Owner')) {
      clearTimeout(loadingTimer);
      renderedHash = renderedUser = undefined;
      availabilityCheckedAt = 0;
      content.removeAttribute('aria-busy');
      content.removeAttribute('data-page');
      content.removeAttribute('data-tool');
      content.innerHTML = `<section class="panel details maintenance-screen" aria-labelledby="dev-beta-heading">
        <h1 id="dev-beta-heading" tabindex="-1">Closed Beta</h1>
        <p>${staffViewer ? 'This account does not have beta access.' : 'Join the Leyra Discord, then sign in to join the beta.'}</p>
        <button class="button primary" id="dev-beta-auth" type="button">${staffViewer ? 'Sign out' : 'Sign in with Discord'}</button>
      </section>`;
      content.querySelector('#dev-beta-auth').addEventListener('click', () => {
        if (staffViewer) document.querySelector('#account-sign-out')?.click();
        else void accountSettings?.reauthenticate();
      });
      if (moveFocus) content.querySelector('#dev-beta-heading')?.focus();
      return;
    }
    if (section === 'events') {
      const { showEventCalendar } = await import('./event-calendar.mjs?v=20261208.build-card-beta');
      if (isCurrent()) showEventCalendar(content, isCurrent);
    } else if (section === 'tools') {
      if (rawId === 'calculator' && !extra) {
        backTo = '#tools';
        const { showMaterialPlanner } = await import('./material-planner.mjs?v=20261208.build-card-beta');
        if (isCurrent()) {
          const loaded = showMaterialPlanner(content, isCurrent, reader => readLinkedPreview(reader, isCurrent),
            {collectionOwner:()=>accountSettings?.currentUser()});
          attachSectionNav();
          await loaded;
        }
      } else if (['wish','wish-counter'].includes(rawId) && !extra) {
        backTo = '#tools';
        const { showWishCounter } = await import('./wish-counter.mjs?v=20261208.build-card-beta');
        if (isCurrent()) showWishCounter(content, isCurrent);
      } else if (!rawId) {
        content.innerHTML = progressHome();
        connectProgressHub(content, { api, userId:accountSettings?.currentUser(), active:isCurrent });
      } else {
        backTo = '#tools';
        content.innerHTML = '<div class="empty-state"><h1>Tool not found</h1><p>Choose an available tool from Progress.</p></div>';
      }
    } else if (availability.maintenance && availability.role !== 'Owner' && !essential && section !== 'admin') {
      (databaseView ?? content).innerHTML = `<section class="panel details maintenance-screen"><h1>Maintenance</h1><p>${views.escapeText(availability.message)}</p>
        <a class="button" href="#support">Support</a></section>`;
    } else if (section === 'admin') {
      if (!isAdminStaff) {
        content.innerHTML = views.errorPage('The Leyra Console is available only to authorized staff.');
      } else {
        const adminRoute = query ? (rawId ?? '') + '?' + query : rawId;
        const { showAdmin } = await consoleModule();
        if (!isCurrent()) return;
        await showAdmin(content, adminRoute, api, isCurrent, {viewer:staffViewer,role:availability.role,reuse:switchAdminTab});
      }
    } else if (section === 'achievements') {
      if(rawId)backTo='#achievements';
      const { showAchievements } = await achievementsModule();
      if (!isCurrent()) return;
      const loadingAchievements = showAchievements(content,rawId,{api,userId:accountSettings?.currentUser(),active:isCurrent,initialCompletion:params.get('completion'),preview:true});
      attachSectionNav();
      const cleanup = await loadingAchievements;
      if(isCurrent()) disconnectAchievements=cleanup;
      else cleanup?.();
    } else if (section === 'database') {
      databaseView.innerHTML = databaseHome();
      disconnectDatabaseArt = connectDatabaseArt(databaseView, isCurrent);
    } else if (section === 'my-collection') {
      const { showCollection } = await import('./collection.mjs?v=20261208.build-card-beta');
      if (!isCurrent()) return;
      const loaded = showCollection(content,{active:isCurrent,collectionOwner:()=>accountSettings?.currentUser(),
        loadLinked:reader=>readLinkedPreview(reader,isCurrent)});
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
        {signedIn:Boolean(token),signIn:() => void accountSettings?.reauthenticate(),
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
      const showPreviewInPicker = isDevPreview(location);
      await loadRankingBoards();
      const demo = showPreviewInPicker && params.get('demo') === 'vodyanitsa' && requested === 'Vodyanitsa' ?
        await import('./vodyanitsa-demo.mjs?v=20261206.leaderboard-card-cv') : null;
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
    } else if (section === 'saved') {
      // Retire only the standalone screen. An old link can resolve its owner
      // through the existing privacy-checked endpoint, never from untrusted URL data.
      const snapshot = id?.startsWith('s-') && enabled('saved')
        ? await savedRequest('get', { id }).catch(() => null) : null;
      if (isCurrent()) navigate(savedBuildShowcaseRoute(snapshot), { replace: true });
      return;
    } else if (section === 'builds') {
      const build = id ? await loadBuild(id) : null;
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
      const resolved = id || cachedId ? await api('profile', { id: id || cachedId }) :
        requestedUid ? await resolveIndexedUid(api, requestedUid) : null;
      if (!isCurrent()) return;
      const player = requestedUid && resolved?.uid !== requestedUid ? null : resolved;
      if (player && isDirectoryProfile(player)) rememberShowcase(player);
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
      content.innerHTML = views.profile(player, { canLinkAccount: enabled('verification') && !availability.suspended })
        .replace(/src="https:\/\/leyraindex\.vercel\.app\/(assets\/icons\/profile\/Icon_Profile_(?:Friendship_Level|Spiral_Abyss|Imaginarium_Theater|Stygian_Onslaught)\.webp)"/g, 'src="$1"');
      if (player) {
        disconnectFavorites = connectProfileFavorite(content, player);
        connectProfile(player, isCurrent, params.get('tab'));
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
      openRefreshFor = undefined;
    } else if (page === 'home') {
      content.innerHTML = home({ enabled, signedIn: Boolean(accountSettings?.currentUser()) });
      connectImport(content.querySelector('#home-search'), isCurrent, content.querySelector('.home-import-status'));
      disconnectHomepage = connectHomepage(content, { api, active:isCurrent, include:isDirectoryProfile,
        signIn: () => void accountSettings?.reauthenticate() });
    } else if (page === 'players') {
      content.innerHTML = views.players({favoritesTab,playerDirectoryEnabled:showcasePlayerDirectoryEnabled});
      const stopFavorites = connectPlayerFavorites(content, views.showcaseCards, {include:isDirectoryProfile});
      const stopShowcaseEndgame = connectShowcaseEndgame(content, isCurrent);
      const stopRecent = connectRecentShowcases(content, rows => views.showcaseCards(rows, false, {recent:true}), {
        include:isDirectoryProfile,
        loadUid:async id => {
          const player = await api('profile',{id});
          return player?.id === id && isDirectoryProfile(player) ? player.uid : null;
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
        await gameDetail(databaseView,page,rawId,isCurrent);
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
    if (standaloneOverview) content.querySelector(':scope > a.back')?.remove();
    else if (section === 'build-score') showBackLink(backTo, true);
    else if (section && section !== 'home' && !(keepTierShell && content.querySelector(':scope > a.back'))) showBackLink(backTo);
    attachSectionNav();
    const switcher = content.querySelector(':scope > .section-switch');
    if (switcher && switcher !== content.firstElementChild) content.prepend(switcher);
    content.removeAttribute('aria-busy');
    if (holdContent && moveFocus && !switchAdminTab && !keepTierShell && !keptRankingShell && !switchSettingsTab) window.scrollTo(0, 0);
    if (switchSettingsTab && moveFocus && window.scrollY > content.offsetTop) {
      window.scrollTo(0, Math.max(0, content.offsetTop - siteHeader.offsetHeight - 8));
    }
    const settingsSection = section === 'settings' && rawId === 'account' && params.get('section');
    if (settingsSection === 'profile') {
      requestAnimationFrame(() => {
        if (!isCurrent()) return;
        const target = content.querySelector('#settings-profile-section') ||
          content.querySelector('#settings-profile-section') || content.querySelector('#settings-discord-section');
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
    document.title = section === 'admin' && title === 'Leyra Console' ? title : !section || section === 'home' || !title ? 'Leyra' : `Leyra · ${title}`;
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
    const importsToDev = isDevWriteLocation(location);
    if (!uidRegion(uid)) {
      message.textContent = 'Enter a valid Genshin UID.';
      return;
    }
    if (importsToDev && !enabled('imports')) {
      message.textContent = 'UID lookup is temporarily unavailable. You can still search by player name or the last four UID digits.';
      return;
    }
    lookingUp = true;
    button.disabled = true;
    form.elements.search.readOnly = true;
    message.textContent = 'Searching for this UID…';
    try {
      // The existing import endpoint returns an indexed profile first and only
      // contacts Enka for a missing profile. Its rate limits and opt-outs remain in force.
      const result = await openDevShowcaseUid(api, uid, location);
      if (!isCurrent()) return;
      if (result?.id) navigate(`players/${result.id}`);
      else message.textContent = 'This UID was not found. Check the UID and try again.';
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
    fetchRows: () => {
      const readDirectory = async options => {
        const response = await api('players', options);
        return {...response, rows:directoryProfiles(response.rows)};
      };
      if (!directoryQuery) return browseDirectory ? discovery.live(page => readDirectory({ query: '', ...page })) : { rows: [] };
      return readDirectory({ query: directoryQuery, sort: 'achievements', offset: 0 });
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
  if (!active() || !token) return null;
  // Explicit authentication keeps this read-only preview client independent.
  const { api: readApi } = await import('./api.mjs?v=20261208.account-uid-separation');
  return reader((action, options) => readApi(action, options, token), active);
}
let initializingProfile;
async function userRequest(operation, options = {}) {
  const owner = accountSettings.currentUser();
  const token = await accessToken();
  const data = await api('user', { operation, ...options }, token);
  if (operation === 'me' || operation === 'initialize') accountSettings.setHeaderName(data.profile?.displayName, owner);
  if (operation === 'patch' && options.category === 'profile') accountSettings.setHeaderName(options.displayName.trim(), owner);
  return data;
}

async function ownProfile() {
  const { profile } = await userRequest('me');
  if (profile) return profile;
  const owner = accountSettings.currentUser();
  if (initializingProfile?.owner === owner) return initializingProfile.pending;
  const pending = (async () => {
    const avatar = await initialAvatar(suggestedProfileAvatar);
    if (accountSettings.currentUser() !== owner) throw new Error('Sign in again with Discord.');
    return (await userRequest('initialize', { avatar })).profile;
  })();
  initializingProfile = { owner, pending };
  try { return await pending; }
  finally { if (initializingProfile?.pending === pending) initializingProfile = undefined; }
}

async function openUserPage(section, value, extra, isCurrent, requestedUid) {
  await authReady;
  if (section !== 'users' && !await accessToken()) {
    const { settingsPage } = section === 'settings' && !extra ? await settingsModule() : {};
    if (isCurrent()) {
      if (section === 'settings' && !extra) {
        settingsPage(content, value ?? 'account', {}, accountSettings, null, cardSettings, saveCardSettings, setDirty,
          {guest:true,signIn:() => accountSettings?.reauthenticate()});
      } else {
        content.innerHTML = views.errorPage('Sign in with Discord to open your Leyra account.');
      }
    }
    return;
  }
  if (section === 'users' && (!value || extra)) {
    if (isCurrent()) content.innerHTML = views.errorPage('This Leyra profile is unavailable.');
    return;
  }
  const essentialSettings = section === 'settings' && ['linked','account'].includes(value);
  const profile = section === 'settings' && value === 'data' ? {} :
    section === 'users' ? (await userRequest('get', { username: value })).profile :
    essentialSettings && (availability.suspended || (availability.maintenance && availability.role !== 'Owner'))
      ? { joinedAt: accountSettings.identity()?.joinedAt } : await ownProfile();
  if (!isCurrent()) return;
  if (section === 'settings') {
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
  } else {
    // My Profile is still the account shortcut; only public profiles get a shareable name URL.
    if (section === 'myprofile' && profile.public && /^[a-z0-9][a-z0-9_]{2,23}$/.test(profile.username)) {
      navigate(`#users/${profile.username}`, { replace:true });
      return;
    }
    if (section === 'users' && profile.isOwner && !profile.public) {
      navigate('#myprofile', { replace:true });
      return;
    }
    content.innerHTML = userProfile(profile, profile.isOwner ? accountSettings.identity()?.name : undefined);
    connectUserShare(content, profile.username);
    connectProfileShowcase(content, api, isCurrent);
    if (profile.isOwner) connectMainAccount(content, api, isCurrent);
    if (!enabled('profiles')) content.querySelector('#share-profile')?.setAttribute('hidden','');
    if (availability.role && profile.public && !profile.isOwner && enabled('reports')) void consoleModule().then(({connectReport}) => { if (isCurrent()) connectReport(content,profile,api); });
  }
}

async function savedRequest(operation, options) {
  await authReady;
  return api('saved', { operation, ...options }, await accessToken());
}

function connectProfile(player, isCurrent, initialTab) {
  const savedList = enabled('saved') ? savedRequest('list', { id: player.id }) : Promise.resolve({ builds: [], canManage: false });
  if (['characters', 'ranking', 'saved'].includes(initialTab)) requestAnimationFrame(() => {
    if (isCurrent()) content.querySelector('#profile-character-builds')?.scrollIntoView({ block: 'start' });
  });
  const panel = content.querySelector('#profile-builds');
  if (panel) {
    const target = panel.querySelector('#profile-build-content');
    const selector = panel.querySelector('nav');
    const toggle = content.querySelector('[data-current-builds]');
    const status = panel.querySelector('#profile-characters-status');
    const archiveOwner = accountSettings?.currentUser();
    const sameArchiveOwner = () => isCurrent() && Boolean(archiveOwner) && archiveOwner === accountSettings?.currentUser();
    let builds = player.showcase ?? [];
    let canManageArchive = false;
    let activeBuild;
    const archiveRequest = async (operation, options = {}) => {
      const token = await accessToken();
      if (!token || !sameArchiveOwner()) throw new Error('Sign in to manage archived builds.');
      return api('archive-build', { operation, id: player.id, ...options }, token);
    };
    const archiveAccess = archiveOwner ? archiveRequest('list').catch(() => null) : Promise.resolve(null);
    const mountArchiveControls = build => {
      if (!canManageArchive || !sameArchiveOwner() || build.savedName) return;
      const actions = target.querySelector('[data-archive-build-actions]');
      if (!actions) return;
      actions.hidden = false;
      connectArchiveBuildControls(actions, build, {
        request: archiveRequest,
        active: () => sameArchiveOwner() && activeBuild === build,
        onChanged(operation, result) {
          if (!sameArchiveOwner() || activeBuild !== build) return;
          clearShowcase(player.id);
          warm.delete(build.id);
          if (operation === 'delete') builds = builds.filter(row => row.id !== build.id);
          else builds = builds.map(row => row.id === build.id ? { ...row, archivePrivate: result.archivePrivate === true } : row);
          activeId = activeVariant = activeBuild = undefined;
          pendingId = pendingCharacterId = undefined;
          visibleBuild++;
          selection++;
          if (operation === 'delete') target.replaceChildren();
          updateSelection(operation === 'delete' ? undefined : build.id);
        },
      });
    };
    connectSelector(selector);
    disconnectPortraitConstellations = connectPortraitConstellations(selector, id => loadBuild(id, player.id), isCurrent);
    let selection = 0;
    let visibleBuild = 0;
    let activeId;
    let activeVariant;
    let pendingId, pendingCharacterId;
    const warm = new Map();
    const prepare = id => {
      const row = builds.find(entry => entry.id === id);
      // Private payloads never enter the shared public cache. Recheck retained
      // public builds even if a different tab previously warmed the ID.
      if (row?.archivePrivate) return archiveRequest('get', { build:id });
      if (row?.current === false) return api('build', { id });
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
    const select = async (id, variant = null) => {
      const key = variant || id;
      if (key === pendingId) return;
      if (id === activeId && variant === activeVariant) {
        if (pendingId) {
          selection++;
          pendingId = pendingCharacterId = undefined;
          target.removeAttribute('aria-busy');
        }
        return;
      }
      pendingId = key;
      pendingCharacterId = id;
      const token = ++selection;
      const isPrivate = builds.some(row => row.id === id && row.archivePrivate);
      const current = () => isCurrent() && token === selection && (!isPrivate || sameArchiveOwner());
      target.setAttribute('aria-busy', 'true');
      if (!activeId && !target.querySelector('.skeleton-build-frame')) target.innerHTML = profileBuildSkeleton();
      try {
        const build = await (variant ? savedRequest('get', {id:variant}) : prepare(id));
        if (!current()) return;
        if (!build) throw new Error('Build unavailable.');
        const html = views.build(build, settingsForBuild(build), true);
        const replacing = Boolean(activeId);
        const buildView = ++visibleBuild;
        const isVisible = () => isCurrent() && buildView === visibleBuild;
        disconnectTooltips?.(); disconnectTooltips = undefined;
        activeId = id;
        activeVariant = variant;
        activeBuild = build;
        for (const link of selector.querySelectorAll('a[data-portrait-build]')) {
          if (link.dataset.portraitBuild === id) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        }
        revealMobileSelection(selector,true);
        target.innerHTML = html;
        if (replacing) target.querySelector('.build-card-frame')?.classList.add('build-card-arrived');
        connectBuild(build, isVisible, true);
        mountArchiveControls(build);
        void savedList.then(({builds}) => {
          if (!isVisible()) return;
          const variants = builds.filter(b => b.characterId && b.characterId === build.characterId);
          if (!variants.length) return;
          const group = target.querySelector('.build-view-switch');
          const add = (label, value) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'button build-variant';
            button.textContent = label;
            button.setAttribute('aria-pressed',String(value === variant));
            button.addEventListener('click', () => void select(id,value));
            group.append(button);
          };
          add('Imported Build',null);
          for (const b of variants) add(b.savedName,b.id);
        }).catch(() => {});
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
      const id = routeKey(link.dataset.portraitBuild);
      if (id) void select(id);
    });
    const updateSelection = (preferId = undefined) => {
      if (toggle?.closest('label')) toggle.closest('label').hidden = !builds.length;
      const visible = paintCharacters(selector, builds, { id: activeId }, status).map(build => build.id);
      if (pendingCharacterId && !visible.includes(pendingCharacterId)) {
        selection++;
        pendingId = pendingCharacterId = undefined;
        target.removeAttribute('aria-busy');
      }
      if (!visible.length) {
        selection++;
        visibleBuild++;
        pendingId = pendingCharacterId = activeId = activeVariant = activeBuild = undefined;
        target.removeAttribute('aria-busy');
        target.replaceChildren();
        if (!builds.length) {
          target.innerHTML = '<div class="empty-state profile-empty-builds"><h3>No character builds available</h3><p>This Genshin profile is saved on Leyra, but the player has no characters currently displayed in their public in-game showcase. Builds will appear here after characters are added to the showcase and the profile is refreshed.</p></div>';
        } else if (toggle?.checked) {
          target.innerHTML = '<div class="empty-state profile-empty-builds"><h3>No builds in the latest in-game showcase</h3><p>Turn off “In-game Showcase Only” to view previously imported builds.</p></div>';
        }
        disconnectTooltips?.();
      } else if (!visible.includes(activeId)) {
        if (activeId) {
          visibleBuild++;
          activeId = activeVariant = activeBuild = undefined;
          disconnectTooltips?.(); disconnectTooltips = undefined;
          target.innerHTML = profileBuildSkeleton();
        }
        if (!pendingCharacterId) void select(visible.includes(preferId) ? preferId : visible[0]);
      }
    };
    if (toggle) currentFilter(toggle, updateSelection);
    updateSelection();
    void archiveAccess.then(result => {
      if (!sameArchiveOwner() || result?.canManage !== true) return;
      canManageArchive = true;
      const byId = new Map(builds.map(row => [row.id, row]));
      for (const row of result.builds ?? []) {
        if (row?.archivePrivate === true && row.current === false && /^b-[a-f0-9]{32}$/.test(row.id)) byId.set(row.id, row);
      }
      builds = [...byId.values()];
      updateSelection();
      if (activeBuild) mountArchiveControls(activeBuild);
    });
    void (async () => {
      for (const sibling of builds.filter(row => row.current === true).slice(1, 6)) {
        if (!isCurrent()) break;
        await prepare(sibling.id).catch(() => {});
      }
    })();
  }
  void savedList.catch(() => {});
  disconnectRefresh = connectProfileRefresh(content.querySelector('#profile-refresh'), player, async () => {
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
      body.innerHTML = personalCard(build,settingsForBuild(build),true);
      placeDesktopCV(body);
      void paintLocalSplash(body, build);
      cardLoaded = true;
      if (demoBuild) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'button';
        button.textContent = 'Download PNG';
        button.addEventListener('click', async () => {
          button.disabled = true;
          button.textContent = 'Preparing PNG…';
          try {
            const { download } = await downloadCard(build, settingsForBuild(build));
            if (ticket === request && dialog.open && isCurrent()) {
              actions.replaceChildren(download);
              download.click();
            } else URL.revokeObjectURL(download.href);
          } catch {
            if (ticket === request && dialog.open && isCurrent()) {
              button.disabled = false;
              button.textContent = 'Retry PNG download';
            }
          }
        });
        actions.replaceChildren(button);
        actions.hidden = false;
      } else void linkBuildDatabase(null,build,body);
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

function connectBuild(build, isCurrent, embedded = false) {
  const downloadControl = content.querySelector('.card-actions #export-card');
  downloadControl?.parentElement.prepend(downloadControl);
  connectArtifactAnalyzer(content, () => build.savedName || build.id?.startsWith('s-') ?
    savedRequest('get', { id:build.id, analysis:true }) : api('build', { id:build.id, analysis:true, githubSetScoring: isDevPreview(location) }), isCurrent);
  let disconnectCard = connectRankingDetails(content.querySelector('#build-card-view'));
  disconnectTooltips = () => { disconnectCard?.(); };
  const card = content.querySelector('#build-card-view');
  placeDesktopCV(card);
  void paintLocalSplash(card, build);
  void linkBuildDatabase(null,build,card);
  void showBuildPlacement(build, isCurrent);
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
  if (selector) connectSelector(selector);
  if (!embedded && !build.savedName && selector) {
    disconnectPortraitConstellations = connectPortraitConstellations(selector, id => loadBuild(id, build.playerId), isCurrent);
    let characters = [build];
    const renderCharacters = () => paintCharacters(selector, characters, build);
    currentFilter(content.querySelector('[data-current-builds]'), renderCharacters);
    renderCharacters();
    void loadShowcase(build).then(result => {
      if (isCurrent()) {
        characters = result;
        renderCharacters();
      }
    }).catch(() => {});
  }

  if (!enabled('saved')) return;
  void savedRequest('list', { id: build.playerId }).then(result => {
    if (!isCurrent()) return;
    if (!result.canManage || (build.savedName && !build.canManage)) return;
    connectSavedActions(content.querySelector('#saved-build-actions'), build, savedRequest, action => {
      if (!isCurrent()) return;
      if (action === 'create') navigate(savedBuildShowcaseRoute(build));
      else if (action === 'delete') navigate(`players/${build.playerId}`);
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
void authReady.then(async () => {
  headerOwner=accountSettings.currentUser();
  if (!headerOwner) return;
  if (currentRoute().split(/[/?]/, 1)[0] === '#tools') {
    // Wish Counter stays browser-only even on direct entry. Other desktop Progress pages can read the Leyra account name.
    if (!mobile.isMobile() && !/^#tools\/wish(?:\?|$)/.test(currentRoute())) await userRequest('me');
    return;
  }
  if (currentRoute() && currentRoute() !== '#home') await ownProfile();
  else await userRequest('me');
}).catch(() => { /* The account pages retry initialization on demand. */ });
window.addEventListener('leyra:ownership', () => {
  const owner=accountSettings.currentUser();
  if (owner && owner === headerOwner && content.querySelector('.uid-link-dialog[open]')) return;
  if (owner && owner!==headerOwner) void userRequest('me').catch(()=>{});
  headerOwner=owner;
  if (!currentRoute() || currentRoute() === '#home' || /^#(?:tools(?:\/calculator)?|my-collection)(?:\?|$)/.test(currentRoute()) || /^#achievements(?:\/|$)/.test(currentRoute()) || /^#(?:players|builds|saved|users)\//.test(currentRoute()) || /^#(?:myprofile|profileedit|settings(?:\/.*)?)$/.test(currentRoute()) && !accountSettings.currentUser()) {
    setDirty(false);
    queueMicrotask(() => void route());
  }
});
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
  const refresh = form.querySelector('.uid-refresh-control');
  const cooldown = form.querySelector('[data-refresh-cooldown]');
  const favorite = toolbar.querySelector('[data-player-favorite]');
  const feedback = toolbar.querySelector('[data-favorite-feedback]');
  const desktop = matchMedia('(min-width: 891px)');
  function place() {
    if (desktop.matches) {
      if (refresh && !form.hidden) banner.append(refresh);
      if (favorite) banner.append(favorite);
    } else {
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
        let playerId;
        if (/^\d{9,10}$/.test(query)) {
          const found = await api('players', { query, offset: 0 });
          playerId = found?.rows?.find(row => String(row.uid) === query)?.id;
          if (!playerId) { status.textContent = 'No showcase for this UID yet. Search it in Showcase first.'; return; }
        }
        const result = await api('rankings', { operation: 'find', slug, ...(playerId ? { playerId } : { name: query }) });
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
  const link = content.querySelector('[data-build-placement]');
  if (!link || !isPublicId(build.playerId)) return;
  await loadRankingBoards();
  const name = link.dataset.buildPlacement;
  const board = boardForKey(name) ?? boardForKey(firstModeKey(name));
  if (!board || !isCurrent()) return;
  try {
    const result = await api('rankings', { operation: 'find', slug: board.slug, playerId: build.playerId });
    if (!isCurrent() || !result?.rank || !result?.total) return;
    const top = Math.max(1, Math.ceil(result.rank / result.total * 100));
    const label = link.querySelector('.build-action-label');
    if (label) label.textContent = `Top ${top}%`;
    link.title = `Rank #${result.rank} on the ${board.character} leaderboard`;
    const base = link.getAttribute('href').split('&offset=')[0];
    link.setAttribute('href', `${base}&offset=${rankingPageFor(result.rank)}&highlight=${result.rank}`);
  } catch {}
}
