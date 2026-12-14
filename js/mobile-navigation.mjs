import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { currentRoute, linkRoute, navigate, routeHref } from './routes.mjs?v=20261207.profile-wish-release';
import { icon } from './icons.mjs?v=20261206.release-v2';

import { navigationGroups } from './desktop-navigation.mjs?v=20261208.beta-rollout2';

export function connectMobileNavigation({ nav }) {
  const breakpoint = matchMedia('(max-width: 890px)');
  const drawer = document.querySelector('#mobile-drawer');
  const title = drawer.querySelector('h2');
  const body = drawer.querySelector('.mobile-drawer-content');
  const tabBar = document.querySelector('.mobile-tab-bar');
  const menuButton = tabBar.querySelector('[data-mobile-more]');
  const tabs = [...tabBar.querySelectorAll('[data-mobile-tab]')];
  const closeButton = drawer.querySelector('[data-close-drawer]');
  const backButton = drawer.querySelector('[data-menu-back]');
  const panel = drawer.querySelector('.mobile-drawer-panel');
  let mainPane, subPane, subTrigger, accountPane;
  let trigger, accountMenu, accountParent, accountPosition, scroll, afterBack;
  const reducedMotion = motionPreference;
  let closeTimer;

  function finish() {
    clearTimeout(closeTimer);
    drawer.classList.remove('closing');
    if (!drawer.open) return;
    if (accountMenu) {
      accountMenu.hidden = true;
      accountParent.insertBefore(accountMenu,accountPosition);
      accountMenu = accountParent = accountPosition = undefined;
    }
    drawer.close();
    body.replaceChildren();
    mainPane = subPane = subTrigger = accountPane = undefined;
    backButton.hidden = true;
    delete drawer.dataset.view;
    document.documentElement.removeAttribute('data-mobile-drawer');
    document.documentElement.style.removeProperty('--mobile-scroll-offset');
    window.scrollTo(0,scroll);
    trigger?.setAttribute('aria-expanded','false');
    if (trigger && breakpoint.matches) trigger.focus({ preventScroll:true });
    trigger = undefined;
  }

  function dismiss(next) {
    if (!drawer.open) { next?.(); return; }
    if (drawer.classList.contains('closing')) return;
    const complete = () => {
      finish();
      if (history.state?.leyraMobileDrawer) {
        afterBack = next;
        history.back();
      } else next?.();
    };
    drawer.classList.add('closing');
    closeTimer = setTimeout(complete,reducedMotion.matches ? 0 : 160);
  }

  function open(control, label, view) {
    if (!breakpoint.matches || drawer.open || history.state?.leyraMobileDrawer) return false;
    title.textContent = label;
    drawer.dataset.view = view;
    panel.scrollTop = 0;
    scroll=window.scrollY;
    history.pushState({ ...history.state, leyraMobileDrawer:true },'');
    drawer.showModal();
    trigger=control;
    trigger.setAttribute('aria-expanded','true');
    document.documentElement.style.setProperty('--mobile-scroll-offset',`-${scroll}px`);
    document.documentElement.setAttribute('data-mobile-drawer','');
    title.focus({ preventScroll:true });
    return true;
  }

  function decorate(link, route = linkRoute(link)) {
    if (!route) return;
    link.href = routeHref(route);
    link.addEventListener('click',event=>{
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      dismiss(()=>navigate(route));
    });
  }

  function showSubmenu(label, pane, from) {
    if (subPane) subPane.hidden = true;
    if (subPane && subPane !== accountPane) subPane.remove();
    subPane = pane;
    subTrigger = from;
    mainPane.hidden = true;
    pane.hidden = false;
    body.append(pane);
    title.textContent = label;
    backButton.hidden = false;
    panel.scrollTop = 0;
    title.focus({ preventScroll: true });
  }

  backButton.addEventListener('click', () => {
    if (!subPane) return;
    subPane.hidden = true;
    if (subPane !== accountPane) subPane.remove();
    subPane = undefined;
    mainPane.hidden = false;
    backButton.hidden = true;
    title.textContent = 'More';
    panel.scrollTop = 0;
    subTrigger?.focus({ preventScroll: true });
    subTrigger = undefined;
  });

  function groupButton(contents) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mobile-menu-next';
    button.append(...contents);
    return button;
  }

  function buildMenu() {
    mainPane = document.createElement('div');
    mainPane.className = 'mobile-menu-root';
    const links = document.createElement('nav');
    links.className = 'mobile-menu-list';
    links.setAttribute('aria-label', 'More pages');
    const active = currentRoute().split('?')[0];
    const isActive = path => active === path || active.startsWith(path + '/');
    for (const original of nav.children) {
      if (original.tagName !== 'A' || original.hidden) continue;
      const path = original.getAttribute('href') === '/leaderboard' ? '#leaderboards' : linkRoute(original);
      if (['#home', '#players', '#leaderboards'].includes(path)) continue;
      const group = navigationGroups[path.slice(1)];
      const clone = original.cloneNode(true);
      if (!group) {
        clone.removeAttribute('aria-current');
        if (path && isActive(path)) clone.setAttribute('aria-current', 'page');
        decorate(clone, path);
        links.append(clone);
        continue;
      }
      const label = clone.textContent.trim();
      const button = groupButton(clone.childNodes);
      if (isActive(path) || group.some(([key]) => isActive(key))) button.dataset.current = '';
      button.addEventListener('click', () => {
        const pane = document.createElement('nav');
        pane.className = 'mobile-menu-list';
        pane.setAttribute('aria-label', label);
        const homeIcon = path === '#tools' ? 'nav-progress' : 'nav-book';
        for (const [key, name, glyph] of [[path, 'Overview', homeIcon], ...group]) {
          const link = document.createElement('a');
          link.innerHTML = icon(glyph, 18);
          const caption = document.createElement('span');
          caption.textContent = name;
          link.append(caption);
          if (key === active || (key !== path && isActive(key))) link.setAttribute('aria-current', 'page');
          decorate(link, key);
          pane.append(link);
        }
        showSubmenu(label, pane, button);
      });
      links.append(button);
    }

    const secondary = document.createElement('div');
    secondary.className = 'mobile-menu-list mobile-menu-secondary';
    const accountSection = document.createElement('div');
    accountSection.className = 'mobile-menu-list mobile-menu-account';
    if (document.querySelector('#account-toggle')?.closest('[hidden]')) {
      for (const item of document.querySelectorAll('.desktop-guest-actions a')) {
        if (item.closest('li[hidden]')) continue;
        const link = item.cloneNode(true);
        const path = linkRoute(item);
        decorate(link, path === '#settings/privacy' ? '#settings/account' : path);
        accountSection.append(link);
      }
      const login = document.querySelector('#discord-account');
      const signIn = document.createElement('button');
      signIn.type = 'button';
      signIn.disabled = login.disabled;
      signIn.innerHTML = icon('discord', 18) + '<span>Sign in with Discord</span>';
      signIn.onclick = () => dismiss(() => login.click());
      accountSection.append(signIn);
      const label = document.createElement('span');
      label.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/></svg><span>Account</span>';
      const accountButton = groupButton(label.childNodes);
      accountButton.addEventListener('click', () => {
        showSubmenu('Account', accountSection, accountButton);
      });
      secondary.append(accountButton);
    }
    const community = document.querySelector('[data-header-community]:not([hidden])')?.cloneNode(true);
    if (community) {
      community.removeAttribute('data-header-community');
      community.className = 'mobile-community-link';
      secondary.append(community);
    }
    mainPane.append(links);
    if (secondary.childElementCount) mainPane.append(secondary);
    body.append(mainPane);
    accountPane = accountSection;
    accountPane.hidden = true;
    body.append(accountPane);
  }

  function updateTabs() {
    const active = currentRoute().split(/[/?]/)[0] || '#home';
    for (const tab of tabs) {
      const match = tab.dataset.mobileTab === active ||
        (tab.dataset.mobileTab === '#players' && ['#builds', '#saved', '#build-score'].includes(active));
      if (match) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
    menuButton.toggleAttribute('data-current', !tabs.some(tab => tab.hasAttribute('aria-current')));
  }
  for (const tab of tabs) tab.href = routeHref(tab.dataset.mobileTab);
  updateTabs();
  menuButton.addEventListener('click',() => {
    if (open(menuButton, 'More', 'more')) buildMenu();
  });

  closeButton.addEventListener('click',()=>dismiss());
  drawer.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  drawer.addEventListener('click',event=>{ if(event.target===drawer)dismiss(); });
  breakpoint.addEventListener('change',event=>{if(!event.matches)dismiss();});
  window.addEventListener('popstate',()=>{
    if(history.state?.leyraMobileDrawer){
      history.replaceState({ leyraRoute:currentRoute(), leyraPrevious:history.state.leyraPrevious },'');
      return;
    }
    finish();
    const next=afterBack;
    afterBack=undefined;
    next?.();
  });
  window.addEventListener('leyra:routechange', () => {
    finish();
    updateTabs();
  });

  // A reload can leave a closed drawer's history marker behind.
  if(history.state?.leyraMobileDrawer)history.replaceState({leyraRoute:currentRoute(),leyraPrevious:history.state.leyraPrevious},'');
  return {
    isMobile:()=>breakpoint.matches,
    hasAccount:()=>Boolean(accountMenu),
    dismiss,
    openAccount(menu,control) {
      if (!open(control, 'Account', 'account')) return;
      accountMenu = menu;
      accountParent = menu.parentNode;
      accountPosition = menu.nextSibling;
      body.append(menu);
      menu.hidden = false;
    },
  };
}

