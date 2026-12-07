import { currentRoute, linkRoute, routeHref } from './routes.mjs?v=20261207.profile-url-reload';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';

export const navigationGroups = {
  database: [
    ['#characters', 'Characters', 'nav-portrait'],
    ['#weapons', 'Weapons', 'sword'],
    ['#artifacts', 'Artifacts', 'builds'],
  ],
  tools: [
    ['#achievements', 'Achievement Tracker', 'nav-checklist'],
    ['#tools/wish', 'Wish Counter', 'spark'],
    ['#tools/calculator', 'Upgrade Calculator', 'nav-book'],
    ['#my-collection', 'My Collection', 'bookmark'],
  ],
};

// Unlike Database and Progress, Showcase has no flyout in the mobile drawer.
const showcaseDesktopLinks = [['#players?tab=favorites', 'Favorites']];

export function connectDesktopNavigation(nav) {
  const breakpoint = matchMedia('(min-width: 891px)');
  const hover = matchMedia('(any-hover: hover)');
  let items = [], opened, openMode, hoverCloseTimer;
  const cancelHoverClose = () => {
    clearTimeout(hoverCloseTimer);
    hoverCloseTimer = undefined;
  };
  const setOpen = (item, expanded) => {
    item.link.setAttribute('aria-expanded', String(expanded));
    item.panel.hidden = !expanded;
    item.group.toggleAttribute('data-open', expanded);
  };
  const close = (item = opened, restoreFocus = false) => {
    if (!item || opened !== item) return;
    cancelHoverClose();
    if (restoreFocus && item.group.contains(document.activeElement)) item.link.focus();
    setOpen(item, false);
    opened = openMode = undefined;
  };
  const open = (item, mode) => {
    cancelHoverClose();
    if (item === opened) {
      // Keyboard interaction keeps a hover-open menu open.
      if (mode === 'explicit') openMode = mode;
      return;
    }
    close();
    opened = item;
    openMode = mode;
    setOpen(item, true);
  };
  function updateActive() {
    const [route, query] = currentRoute().split('?');
    const params = new URLSearchParams(query);
    for (const { panel } of items) {
      for (const link of panel.querySelectorAll('a')) {
        const [key, linkQuery] = linkRoute(link).split('?');
        const match = [...new URLSearchParams(linkQuery)].every(([name, value]) => params.get(name) === value);
        if (route === key && match) link.setAttribute('aria-current', 'page');
        else if (!linkQuery && route.startsWith(key + '/')) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
  }
  function mount() {
    close();
    for (const { group, link } of items) {
      link.removeAttribute('aria-controls');
      link.removeAttribute('aria-expanded');
      group.replaceWith(link);
    }
    items = [];
    if (!breakpoint.matches) return;
    for (const link of nav.querySelectorAll(':scope > a')) {
      const key = linkRoute(link).slice(1);
      const entries = key === 'players' ? showcaseDesktopLinks : navigationGroups[key];
      if (!entries) continue;
      const group = document.createElement('div');
      group.className = 'nav-flyout';
      const panel = document.createElement('ul');
      panel.className = 'nav-flyout-panel';
      panel.id = 'nav-flyout-' + key;
      link.setAttribute('aria-controls', panel.id);
      panel.innerHTML = entries.map(([href, label, glyph]) =>
        '<li><a href="' + routeHref(href) + '">' + (glyph ? icon(glyph, 18) : '') + '<span>' + label + '</span></a></li>').join('');
      link.before(group);
      group.append(link, panel);
      const item = { group, panel, link };
      items.push(item);
      setOpen(item, false);
      group.addEventListener('pointerenter', event => {
        if (!hover.matches || event.pointerType === 'touch') return;
        if (opened === item) cancelHoverClose();
        else if (!opened?.panel.contains(document.activeElement)) open(item, 'hover');
      });
      group.addEventListener('pointerleave', () => {
        if (opened !== item || openMode !== 'hover' || panel.contains(document.activeElement)) return;
        cancelHoverClose();
        // Keep the panel reachable while crossing diagonally to its outer links.
        hoverCloseTimer = setTimeout(() => {
          if (openMode === 'hover' && !panel.contains(document.activeElement)) close(item);
        }, 180);
      });
      group.addEventListener('focusout', event => {
        if (!group.contains(event.relatedTarget)) close(item);
      });
      group.addEventListener('click', event => {
        if (event.target.closest('a')) close(item);
      });
      link.addEventListener('focus', () => {
        if (link.matches(':focus-visible')) open(item, 'explicit');
      });
      group.addEventListener('keydown', event => {
        if (event.key !== 'ArrowDown' || event.target !== link) return;
        event.preventDefault();
        open(item, 'explicit');
        panel.querySelector('a').focus();
      });
    }
    updateActive();
  }
  document.addEventListener('pointerdown', event => {
    if (opened && !opened.group.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !opened) return;
    event.preventDefault();
    close(opened, true);
  });
  window.addEventListener('leyra:routechange', () => {
    close();
    queueMicrotask(updateActive);
  });
  breakpoint.addEventListener('change', mount);
  mount();
}
