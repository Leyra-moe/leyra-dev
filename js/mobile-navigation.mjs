import { currentRoute, linkRoute, navigate, routeHref } from './routes.mjs?v=20261207.profile-wish-release';
import { icon } from './icons.mjs?v=20261206.release-v2';

import { navigationGroups } from './desktop-navigation.mjs?v=20261208.beta-rollout2';

export function connectMobileNavigation({ nav }) {
  const breakpoint = matchMedia('(max-width: 890px)');
  const drawer = document.querySelector('#mobile-drawer');
  const body = drawer.querySelector('.mobile-drawer-content');
  const menuButton = document.querySelector('.mobile-toggle');
  const closeButton = drawer.querySelector('[data-close-drawer]');
  const panel = drawer.querySelector('.mobile-drawer-panel');
  let trigger, accountMenu, accountParent, accountPosition, logoutButton, logoutParent, scroll, afterBack;

  function finish() {
    if (!drawer.open) return;
    if (logoutButton) {
      logoutParent.append(logoutButton);
      logoutButton = logoutParent = undefined;
    }
    if (accountMenu) {
      accountMenu.hidden = true;
      accountParent.insertBefore(accountMenu,accountPosition);
      accountMenu = accountParent = accountPosition = undefined;
    }
    drawer.close();
    body.replaceChildren();
    document.documentElement.removeAttribute('data-mobile-drawer');
    if (window.scrollY !== scroll) window.scrollTo(0, scroll);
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
    finish();
    if (history.state?.leyraMobileDrawer) {
      afterBack = next;
      history.back();
    } else next?.();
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
    panel.scrollTop = 0;
    scroll=window.scrollY;
    history.pushState({ ...history.state, leyraMobileDrawer:true },'');
    document.documentElement.setAttribute('data-mobile-drawer','');
    drawer.showModal();
    trigger=control;
    trigger.setAttribute('aria-expanded','true');
    alignCloseButton();
    // Focus moves for keyboard and screen reader users without a ring on touch.
    closeButton.focus({ preventScroll:true, focusVisible:false });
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

  function sectionLabel(text) {
    const label = document.createElement('p');
    label.className = 'mobile-menu-label';
    label.setAttribute('aria-hidden', 'true');
    label.textContent = text;
    return label;
  }

  function buildMenu(menu) {
    const links = document.createElement('nav');
    links.className = 'mobile-menu-list';
    links.setAttribute('aria-label', 'Main navigation');
    links.append(sectionLabel('Explore'));
    const active = currentRoute().split('?')[0];
    const isActive = path => active === path || active.startsWith(path + '/');
    const guideIsPublished = [...nav.children].some(link => linkRoute(link) === '#guides');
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
      if (path === '#events' && !guideIsPublished) {
        const upcoming = document.createElement('span');
        upcoming.className = 'mobile-menu-upcoming';
        upcoming.innerHTML = icon('bookmark', 19) + '<span>Guides</span><small>Coming soon</small>';
        links.append(upcoming);
      }
    }

    const accountSection = document.createElement('section');
    accountSection.className = 'mobile-menu-list mobile-menu-secondary';
    accountSection.setAttribute('aria-label', 'Account options');
    accountSection.append(sectionLabel('Account'));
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
      signIn.innerHTML = icon('users', 18);
      const caption = document.createElement('span');
      caption.textContent = login.getAttribute('aria-label') || 'Sign in';
      signIn.append(caption);
      signIn.onclick = () => dismiss(() => login.click());
      accountSection.append(signIn);
    }
    const community = document.querySelector('[data-header-community]:not([hidden])')?.cloneNode(true);
    if (community) {
      community.removeAttribute('data-header-community');
      community.className = 'mobile-community-link';
      links.append(community);
    }
    const scroller = document.createElement('div');
    scroller.className = 'mobile-menu-scroll';
    scroller.append(links, accountSection);
    body.append(scroller);
    if (menu) {
      logoutButton = menu.querySelector('#account-sign-out');
      if (logoutButton) {
        logoutParent = logoutButton.parentNode;
        const footer = document.createElement('div');
        footer.className = 'mobile-menu-list mobile-menu-footer';
        footer.append(logoutButton);
        body.append(footer);
      }
    }
  }

  menuButton.addEventListener('click',() => {
    if (open(menuButton)) buildMenu();
  });

  closeButton.addEventListener('click',()=>dismiss());
  drawer.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  drawer.addEventListener('click',event=>{ if(event.target===drawer)dismiss(); });
  breakpoint.addEventListener('change',event=>{if(!event.matches)dismiss();});
  window.addEventListener('resize', alignCloseButton);
  window.visualViewport?.addEventListener('resize', alignCloseButton);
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

