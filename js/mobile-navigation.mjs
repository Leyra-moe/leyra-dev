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
  let trigger, accountMenu, accountParent, accountPosition, logoutButton, logoutParent, profileLift, scroll, afterBack;

  function finish() {
    if (!drawer.open) return;
    dropProfile();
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
    // Focus the sheet itself, so the close button is not highlighted after a tap.
    // Keyboard users reach it with Tab or close the sheet with Escape.
    panel.focus({ preventScroll:true });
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

  // On mobile the header shows only the menu icon; avatar and name move into
  // the My Profile entry, which sits at the top of the sheet while it is open.
  function liftProfile(menu) {
    const profile = menu.querySelector('[data-account-view="profile"]');
    const item = profile?.closest('li');
    const name = document.querySelector('#header-account-name')?.textContent.trim();
    if (!item || !name) return;
    const picker = menu.querySelector('#account-showcase-picker');
    profileLift = { item, picker, parent: item.parentNode, next: (picker ?? item).nextSibling, profile };
    const avatar = document.querySelector('#account-toggle .account-avatar')?.cloneNode(true) ?? document.createElement('span');
    avatar.className = 'account-avatar mobile-profile-avatar';
    avatar.removeAttribute('data-account-avatar');
    avatar.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.className = 'mobile-profile-text';
    const title = document.createElement('strong');
    title.textContent = name;
    const caption = document.createElement('small');
    caption.textContent = 'My Profile';
    text.append(title, caption);
    const extras = [avatar, text];
    extras.forEach(node => node.setAttribute('data-mobile-profile-extra', ''));
    profile.prepend(...extras);
    profile.classList.add('mobile-profile-card');
    profile.setAttribute('aria-label', `My Profile, ${name}`);
    const section = document.createElement('ul');
    section.className = 'account-list mobile-profile-section';
    section.setAttribute('aria-label', 'Profile');
    section.append(item);
    if (picker) section.append(picker);
    return section;
  }

  function dropProfile() {
    if (!profileLift) return;
    const { item, picker, parent, next, profile } = profileLift;
    profile.querySelectorAll('[data-mobile-profile-extra]').forEach(node => node.remove());
    profile.classList.remove('mobile-profile-card');
    profile.removeAttribute('aria-label');
    parent.insertBefore(item, next);
    if (picker) item.after(picker);
    profileLift = undefined;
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

    let guestCard;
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
      // Guests get a sign-in card at the top, where the profile card sits after login.
      const login = document.querySelector('#discord-account');
      const action = login.getAttribute('aria-label') || 'Sign in';
      const signIn = document.createElement('button');
      signIn.type = 'button';
      signIn.className = 'mobile-signin-card';
      signIn.disabled = login.disabled;
      signIn.setAttribute('aria-label', action === 'Sign in' ? 'Sign in' : `Sign in: ${action}`);
      const badge = document.createElement('span');
      badge.className = 'mobile-signin-icon';
      badge.setAttribute('aria-hidden', 'true');
      badge.innerHTML = icon('users', 20);
      const text = document.createElement('span');
      text.className = 'mobile-profile-text';
      const title = document.createElement('strong');
      title.textContent = 'Sign in';
      const caption = document.createElement('small');
      caption.textContent = login.disabled ? 'Not available right now' : action === 'Sign in' ? 'Save builds and track progress' : action;
      text.append(title, caption);
      signIn.append(badge, text);
      signIn.onclick = () => dismiss(() => login.click());
      guestCard = document.createElement('div');
      guestCard.className = 'mobile-profile-section';
      guestCard.append(signIn);
    }
    const community = document.querySelector('[data-header-community]:not([hidden])')?.cloneNode(true);
    if (community) {
      community.removeAttribute('data-header-community');
      community.className = 'mobile-community-link';
      links.append(community);
    }
    const scroller = document.createElement('div');
    scroller.className = 'mobile-menu-scroll';
    const profileSection = menu && liftProfile(menu);
    if (profileSection) scroller.append(profileSection);
    else if (guestCard) scroller.append(guestCard);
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

