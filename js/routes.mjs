// Preserve production ranking routes and add the Favorites deep link.
import { leaderboardRouteKey, leaderboardPublicPath } from './leaderboard-paths.mjs';
// Route keys stay hash-shaped for compatibility with existing navigation.
import { uidProfileRoute } from './uid-profile-route.mjs?v=20261204.leyra-dev-showcase-path';
const sections = new Set([
  'home', 'players', 'database', 'characters', 'weapons', 'artifacts', 'achievements',
  'build-score', 'tier-list', 'leaderboards', 'about', 'builds', 'saved',
  'users', 'myprofile', 'profileedit', 'settings', 'announcements', 'changelog',
  'admin', 'support', 'my-collection', 'tools', 'events', 'guides', 'studio', 'guide-studio',
]);

const pagesRoot = '/leyra-dev';
const pagesHost = url => ['leyraindex.github.io','leyra-org.github.io','leyra-moe.github.io'].includes(url.hostname);
export const usesPathRoutes = hostname => hostname.endsWith('.vercel.app') || ['leyraindex.github.io','leyra-org.github.io','leyra-moe.github.io','leyra.moe','leyra.org'].includes(hostname);
const pathMode = () => usesPathRoutes(location.hostname);
const siteRoot = url => pagesHost(url) ? pagesRoot : '';
const cleanRoute = value => String(value ?? '').replace(/^#/, '').replace(/^\/+/, '');
const favoritesPath = 'showcase/favourites';
function routeKey(value) {
  const part = leaderboardRouteKey(cleanRoute(value))
  .replace(/^(?:guides\/studio|studio\/guide|guide-studio)\/?(?=\?|$)/, 'guide-studio')
  .replace(/^guide\/characters\/([^/?]+)\/?(?=\?|$)/, 'guides/$1')
  .replace(/^guide(?=\/|\?|$)/, 'guides')
  .replace(/^guides\/?(?=\?|$)/, 'guides')
  .replace(/^guides\/(characters|stygian-onslaught|spiral-abyss)\/(?=\?|$)/, 'guides/$1')
  .replace(/^studio\/(?=\?|$)/, 'studio')
  .replace(/^showcase(?=\/|\?|$)/, 'players')
  .replace(/^profile(?=\/|\?|$)/, 'users')
  .replace(/^progress\/collection(?=\?|$)/, 'my-collection')
  .replace(/^progress\/achievements(?=\/|\?|$)/, 'achievements')
  .replace(/^progress(?=\/|\?|$)/, 'tools')
  .replace(/^tools\/events(?=\?|$)/, 'events')
  .replace(/^tools\/material-planner(?=\?|$)/, 'tools/calculator')
  .replace(/^tools\/wish-counter(?=\?|$)/, 'tools/wish')
  .replace(/^collection(?=\?|$)/, 'my-collection')
  .replace(/^database\/(characters|weapons|artifacts|achievements)(?=\/|\?|$)/, '$1');
  const [path, query] = part.split(/\?(.*)/s, 2);
  if (path !== 'players/favourites') return part;
  const params = new URLSearchParams(query);
  params.set('tab', 'favorites');
  return 'players?' + params;
}
const knownRoute = value => sections.has(routeKey(value).split(/[/?]/, 1)[0]);
const publicRoute = part => {
  if (/^guides(?:\?|$)/.test(part)) return part.replace(/^guides/, 'guide');
  if (/^guides\/(?:characters|stygian-onslaught|spiral-abyss)(?:\?|$)/.test(part)) return part.replace(/^guides/, 'guide');
  if (part.startsWith('guides/')) return part.replace(/^guides\//, 'guide/characters/');
  if (/^guide-studio(?=\?|$)/.test(part)) return part.replace(/^guide-studio/, 'studio/guide/');
  if (/^studio(?=\?|$)/.test(part)) return part.replace(/^studio/, 'studio/');
  if (/^users\/[^/?]+(?:\?|$)/.test(part)) return part.replace(/^users\//, 'profile/');
  if (part.startsWith('players?')) {
    const params = new URLSearchParams(part.slice('players?'.length));
    if (params.get('tab') === 'favorites') {
      params.delete('tab');
      return favoritesPath + (params.size ? '?' + params : '');
    }
  }
  if (/^players(?:\?|$)/.test(part) || uidProfileRoute(part))
    return part.replace(/^players(?=\/|\?|$)/, 'showcase');
  if (/^(characters|weapons|artifacts)(?=\/|\?|$)/.test(part))
    return 'database/' + part;
  if (/^achievements(?=\/|\?|$)/.test(part)) return 'progress/' + part;
  const leaderboard = leaderboardPublicPath(part);
  if (leaderboard !== null) return leaderboard;
  return part.replace(/^my-collection(?=\?|$)/, 'progress/collection')
    .replace(/^tools(?=\/|\?|$)/, 'progress');
};
const pathPart = url => {
  const root = siteRoot(url);
  if (root && url.pathname !== root && !url.pathname.startsWith(root + '/')) return '';
  return url.pathname.slice(root.length).replace(/^\/+|\/+$/g, '');
};
export const isReturnRoute = value => typeof value === 'string' && value.startsWith('#') && knownRoute(value)
  && !/[#\\\u0000-\u0020]/.test(value.slice(1));

export function routeHref(route, clean = pathMode()) {
  const part = routeKey(route);
  if (!part || part === 'home') return clean ? siteRoot(location) + '/' : part ? '#home' : location.pathname + location.search;
  return clean && knownRoute(part) ? siteRoot(location) + '/' + publicRoute(part) : '#' + part;
}

export function currentRoute(url = location, clean = pathMode()) {
  if (knownRoute(url.hash)) return '#' + routeKey(url.hash);
  if (!clean) return '';
  const part = pathPart(url);
  return knownRoute(part) ? '#' + routeKey(part + url.search) : '';
}

export function linkRoute(link) {
  const href = link.getAttribute('href') ?? '';
  if (href.startsWith('#')) return knownRoute(href) ? '#' + routeKey(href) : '';
  if (!pathMode() || !href.startsWith('/') || href.startsWith('//')) return '';
  const url = new URL(href, location.origin);
  const root = siteRoot(url);
  if (url.pathname === root || url.pathname === root + '/') return '#home';
  return knownRoute(pathPart(url)) ? currentRoute(url, true) : '';
}

export function normalizeLegacyRoute() {
  if (!pathMode()) return;
  const legacy = knownRoute(location.hash);
  if (location.hash && !legacy) return; // Normal anchors and OAuth fragments are not page routes.
  const path = pathPart(location);
  const route = legacy || knownRoute(path) ? currentRoute() : '';
  if (!route) return;
  const url = new URL(routeHref(route), location.origin);
  // Preserve the host query unless the legacy route already supplies the same filter.
  for (const [key, value] of new URLSearchParams(location.search)) {
    if (url.pathname.startsWith('/leaderboard/') && ['character','mode','demo'].includes(key) ||
        url.pathname.startsWith('/leaderboard/') && key === 'offset' && value === '0') continue;
    if (key === 'tab' && url.pathname === siteRoot(location) + '/' + favoritesPath) continue;
    if (!url.searchParams.has(key)) url.searchParams.append(key, value);
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

let beforeNavigate = () => true;
const notify = () => window.dispatchEvent(new Event('leyra:routechange'));

export function navigate(route, { replace = false } = {}) {
  const href = routeHref(route);
  const target = new URL(href, location.origin);
  if (!pathMode()) {
    if (replace) location.replace(href);
    else location.hash = href;
    return;
  }
  if (target.href === location.href || !beforeNavigate()) return;
  history[replace ? 'replaceState' : 'pushState'](replace ? history.state : null, '', target);
  notify();
}

export function connectRoutes({ canNavigate }) {
  beforeNavigate = canNavigate;
  const nativeChange = () => {
    normalizeLegacyRoute();
    notify();
  };
  window.addEventListener('hashchange', nativeChange);
  const clean = pathMode();
  if (!clean) return;
  window.addEventListener('popstate', nativeChange);
  {
    const links = 'a[href^="#"]';
    const updateLink = link => {
      const route = linkRoute(link);
      if (route) link.setAttribute('href', routeHref(route));
    };
    function updateLinks(node) {
      if (node.nodeType !== 1) return;
      if (node.matches(links)) updateLink(node);
      for (const link of node.querySelectorAll(links)) updateLink(link);
    }
    updateLinks(document.documentElement);
    new MutationObserver(records => {
      for (const entry of records) {
        if (entry.type === 'attributes') {
          if (entry.target.matches(links)) updateLink(entry.target);
        } else {
          for (const node of entry.addedNodes) updateLinks(node);
        }
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const route = linkRoute(link);
    if (!route) return;
    event.preventDefault();
    navigate(route);
  });
}

