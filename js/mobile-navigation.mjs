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
  // Cached pages may still put the button inside the heading. The header overlay
  // has to be outside the scrolling panel to stay tappable.
  if (closeButton.parentElement !== drawer) drawer.prepend(closeButton);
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
    delete drawer.dataset.placement;
    trigger?.removeAttribute('data-mobile-close-aligned');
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

  function alignCloseButton() {
    if (!trigger || !drawer.open || drawer.dataset.placement !== 'header') return;
    const glyph = trigger.querySelector('.desktop-menu-icon') ?? trigger.querySelector('svg');
    const rect = (glyph ?? trigger).getBoundingClientRect();
    const sheet = drawer.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    drawer.style.setProperty('--mobile-close-x', `${rect.left + rect.width / 2 - sheet.left}px`);
    drawer.style.setProperty('--mobile-close-y', `${rect.top + rect.height / 2 - sheet.top}px`);
    trigger.setAttribute('data-mobile-close-aligned', '');
  }

  function open(label, control, placement = 'bottom') {
    if (!breakpoint.matches || drawer.open || history.state?.leyraMobileDrawer) return false;
    title.textContent = label;
    scroll=window.scrollY;
    history.pushState({ ...history.state, leyraMobileDrawer:true },'');
    drawer.dataset.placement = placement;
    drawer.showModal();
    trigger=control;
    trigger.setAttribute('aria-expanded','true');
    document.documentElement.style.setProperty('--mobile-scroll-offset',`-${scroll}px`);
    document.documentElement.setAttribute('data-mobile-drawer','');
    title.focus({ preventScroll:true });
    alignCloseButton();
    requestAnimationFrame(alignCloseButton);
    return true;
  }

  function decorate(link) {
    link.addEventListener('click',event=>{
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      dismiss(()=>navigate(linkRoute(link)));
    });
  }

  function buildMenu(menu) {
    const accountSection = document.createElement('section');
    accountSection.className = 'mobile-menu-account';
    accountSection.setAttribute('aria-labelledby','mobile-menu-account-label');
    accountSection.innerHTML = '<h3 id="mobile-menu-account-label">Account</h3>';
    if (menu) {
      accountMenu=menu;
      accountParent=menu.parentNode;
      accountPosition=menu.nextSibling;
      accountSection.append(menu);
      menu.hidden=false;
    } else {
      const guest = document.createElement('div');
      guest.className = 'mobile-guest-actions mobile-menu-group';
      for (const item of document.querySelectorAll('.desktop-guest-actions a')) {
        if (item.closest('li[hidden]')) continue;
        const link = item.cloneNode(true);
        if (linkRoute(item) === '#settings/privacy') link.href = routeHref('#settings/account');
        decorate(link);
        guest.append(link);
      }
      const login = document.querySelector('#discord-account');
      const signIn = document.createElement('button');
      signIn.type = 'button';
      signIn.className = 'mobile-menu-sign-in';
      signIn.disabled = login.disabled;
      signIn.setAttribute('aria-label','Sign in with Discord');
      signIn.innerHTML = icon('discord', 18) + '<span>Sign in</span>';
      signIn.onclick = () => dismiss(()=>login.click());
      guest.append(signIn);
      accountSection.append(guest);
    }
    const links=document.createElement('nav');
    links.className='mobile-page-links mobile-menu-group';
    links.setAttribute('aria-label','Main navigation');
    const route = currentRoute().split('?')[0];
    for (const original of nav.children) {
      if (original.tagName !== 'A') continue;
      const key = linkRoute(original);
      const group = navigationGroups[key.slice(1)];
      const clone = original.cloneNode(true);
      if (!group) {
        decorate(clone);
        links.append(clone);
        continue;
      }
      const section = document.createElement('details');
      section.className = 'mobile-nav-category';
      section.setAttribute('name', 'leyra-mobile-section');
      if (route === key || group.some(([path]) => route === path || route.startsWith(path + '/'))) section.dataset.current = '';
      const summary = document.createElement('summary');
      summary.className = 'mobile-nav-category-heading';
      summary.append(...clone.childNodes);
      const entries = document.createElement('ul');
      entries.className = 'mobile-nav-entries';
      const overview = key === '#tools' ? 'Progress Home' : 'Database Home';
      const overviewIcon = key === '#tools' ? 'nav-progress' : 'nav-book';
      for (const [path, name, glyph] of [[key, overview, overviewIcon], ...group]) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = routeHref(path);
        const label = document.createElement('span');
        label.textContent = name;
        link.innerHTML = icon(glyph, 16);
        link.append(label);
        if (route === path || (path !== key && route.startsWith(path + '/'))) link.setAttribute('aria-current','page');
        decorate(link);
        item.append(link);
        entries.append(item);
      }
      section.append(summary, entries);
      links.append(section);
    }
    // The external invite uses the same state and updates as the header and
    // footer. Leave the anchor native rather than routing it through the SPA.
    const community = document.querySelector('[data-header-community]')?.cloneNode(true);
    if (community) {
      community.removeAttribute('data-header-community');
      community.className = 'mobile-community-link';
      links.append(community);
    }
    body.append(links);
    body.append(accountSection);
  }

  menuButton.addEventListener('click',() => {
    if (open('Menu',menuButton,'header')) buildMenu();
  });

  closeButton.addEventListener('click',()=>dismiss());
  drawer.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  drawer.addEventListener('click',event=>{ if(event.target===drawer)dismiss(); });
  breakpoint.addEventListener('change',event=>{if(!event.matches)dismiss();});
  window.addEventListener('resize',alignCloseButton);
  window.visualViewport?.addEventListener('resize',alignCloseButton);
  window.visualViewport?.addEventListener('scroll',alignCloseButton);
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
      if (open('Menu',control,'header')) buildMenu(menu);
    },
  };
}

