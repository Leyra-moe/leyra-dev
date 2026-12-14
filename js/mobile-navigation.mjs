import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { currentRoute, linkRoute, navigate, routeHref } from './routes.mjs?v=20261207.profile-wish-release';
import { icon } from './icons.mjs?v=20261206.release-v2';

import { navigationGroups } from './desktop-navigation.mjs?v=20261208.beta-rollout2';

export function connectMobileNavigation({ nav }) {
  const breakpoint = matchMedia('(max-width: 890px)');
  const drawer = document.querySelector('#mobile-drawer');
  const title = drawer.querySelector('h2');
  const body = drawer.querySelector('.mobile-drawer-content');
  const menuButton = document.querySelector('.mobile-toggle');
  const closeButton = drawer.querySelector('[data-close-drawer]');
  const panel = drawer.querySelector('.mobile-drawer-panel');
  let trigger, accountMenu, accountParent, accountPosition, scroll, afterBack;
  const reducedMotion = motionPreference;
  let closeTimer, completeClose;

  function finish() {
    clearTimeout(closeTimer);
    completeClose = undefined;
    drawer.classList.remove('closing', 'shown');
    if (!drawer.open) return;
    if (accountMenu) {
      accountMenu.hidden = true;
      accountParent.insertBefore(accountMenu,accountPosition);
      accountMenu = accountParent = accountPosition = undefined;
    }
    drawer.close();
    body.replaceChildren();
    document.documentElement.removeAttribute('data-mobile-drawer');
    document.documentElement.style.removeProperty('--mobile-scroll-offset');
    window.scrollTo(0,scroll);
    trigger?.removeAttribute('data-mobile-close-aligned');
    delete drawer.dataset.closeAligned;
    drawer.style.removeProperty('--mobile-close-x');
    drawer.style.removeProperty('--mobile-close-y');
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
    drawer.classList.remove('shown');
    if (reducedMotion.matches || !breakpoint.matches) {
      complete();
      return;
    }
    completeClose = complete;
    // The timer is only a fallback if the browser suppresses transitionend.
    closeTimer = setTimeout(complete, 320);
  }

  function alignCloseButton() {
    if (!drawer.open || !trigger) return;
    const glyph = trigger.querySelector('.desktop-menu-icon') ?? trigger.querySelector('svg') ?? trigger;
    const iconBounds = glyph.getBoundingClientRect();
    const drawerBounds = drawer.getBoundingClientRect();
    if (!iconBounds.width || !iconBounds.height) return;
    drawer.style.setProperty('--mobile-close-x', `${iconBounds.left + iconBounds.width / 2 - drawerBounds.left}px`);
    drawer.style.setProperty('--mobile-close-y', `${iconBounds.top + iconBounds.height / 2 - drawerBounds.top}px`);
    drawer.dataset.closeAligned = '';
    trigger.setAttribute('data-mobile-close-aligned', '');
  }

  function open(control) {
    if (!breakpoint.matches || drawer.open || history.state?.leyraMobileDrawer) return false;
    title.textContent = 'Menu';
    panel.scrollTop = 0;
    scroll=window.scrollY;
    history.pushState({ ...history.state, leyraMobileDrawer:true },'');
    drawer.showModal();
    trigger=control;
    trigger.setAttribute('aria-expanded','true');
    document.documentElement.style.setProperty('--mobile-scroll-offset',`-${scroll}px`);
    document.documentElement.setAttribute('data-mobile-drawer','');
    title.focus({ preventScroll:true });
    alignCloseButton();
    // Commit the offscreen position before starting the transition, also on iOS.
    panel.getBoundingClientRect();
    drawer.classList.add('shown');
    requestAnimationFrame(alignCloseButton);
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

  function buildMenu(menu) {
    const links = document.createElement('nav');
    links.className = 'mobile-menu-list';
    links.setAttribute('aria-label', 'Main navigation');
    const active = currentRoute().split('?')[0];
    const isActive = path => active === path || active.startsWith(path + '/');
    for (const original of nav.children) {
      if (original.tagName !== 'A' || original.hidden) continue;
      const path = original.getAttribute('href') === '/leaderboard' ? '#leaderboards' : linkRoute(original);
      const group = navigationGroups[path.slice(1)];
      const clone = original.cloneNode(true);
      clone.removeAttribute('aria-current');
      if (path && isActive(path)) clone.setAttribute('aria-current', active === path ? 'page' : 'location');
      else if (group?.some(([key]) => isActive(key))) clone.setAttribute('aria-current', 'location');
      decorate(clone, path);
      links.append(clone);
    }

    const accountSection = document.createElement('section');
    accountSection.className = 'mobile-menu-list mobile-menu-secondary';
    accountSection.setAttribute('aria-label', 'Account options');
    if (menu) {
      accountMenu = menu;
      accountParent = menu.parentNode;
      accountPosition = menu.nextSibling;
      accountSection.append(menu);
      menu.hidden = false;
    } else {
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
    }
    const community = document.querySelector('[data-header-community]:not([hidden])')?.cloneNode(true);
    if (community) {
      community.removeAttribute('data-header-community');
      community.className = 'mobile-community-link';
      links.append(community);
    }
    body.append(links, accountSection);
  }

  menuButton.addEventListener('click',() => {
    if (open(menuButton)) buildMenu();
  });

  panel.addEventListener('transitionend', event => {
    if (event.target === panel && event.propertyName === 'transform') completeClose?.();
  });
  closeButton.addEventListener('click',()=>dismiss());
  drawer.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  drawer.addEventListener('click',event=>{ if(event.target===drawer)dismiss(); });
  breakpoint.addEventListener('change',event=>{if(!event.matches)dismiss();});
  window.addEventListener('resize', alignCloseButton);
  window.visualViewport?.addEventListener('resize', alignCloseButton);
  window.visualViewport?.addEventListener('scroll', alignCloseButton);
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
  window.addEventListener('leyra:routechange',finish);

  // A reload can leave a closed drawer's history marker behind.
  if(history.state?.leyraMobileDrawer)history.replaceState({leyraRoute:currentRoute(),leyraPrevious:history.state.leyraPrevious},'');
  return {
    isMobile:()=>breakpoint.matches,
    hasAccount:()=>Boolean(accountMenu),
    dismiss,
    openAccount(menu,control) {
      if (open(control)) buildMenu(menu);
    },
  };
}

