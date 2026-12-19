import { navigate, routeHref } from './routes.mjs?v=20261219.endgame-pages';
import { gameImage, isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { icon } from './icons.mjs?v=20261206.release-v2';

import { linkedShowcaseRoute } from './account-showcase-route.mjs';

export function availableProfileLinks(accounts) {
  const links = (Array.isArray(accounts) ? accounts : []).flatMap(row => {
    const route = linkedShowcaseRoute([row], { requirePublished: true });
    if (!route) return [];
    const detail = row.uid ? 'UID ' + row.uid : /^\d{4}$/.test(row.lastFour ?? '') ? 'UID ending in ' + row.lastFour : '';
    return [{ route, profileId: row.id, name: row.name?.trim(), detail, primary: row.primary === true }];
  });
  return links.sort((a, b) => Number(b.primary) - Number(a.primary));
}

export function linkedAvatarSources(source) {
  if (!isGameAsset(source)) return [];
  const square = source.replace('/ui/UI_AvatarIcon_Side_', '/ui/UI_AvatarIcon_');
  return [...new Set([gameImage(square), square])];
}

function setLinkedAvatar(target, sources, current) {
  if (!sources.length || !current()) return;
  const image = target.ownerDocument.createElement('img');
  image.alt = '';
  image.width = image.height = 32;
  image.referrerPolicy = 'no-referrer';
  let index = 0;
  image.onload = () => { if (current() && target.isConnected) target.replaceChildren(image); };
  image.onerror = () => { if (current() && ++index < sources.length) image.src = sources[index]; };
  image.src = sources[index];
}

function renderAvatar(target, avatar) {
  if (target.dataset.url === (avatar ?? '')) return;
  target.dataset.url = avatar ?? '';
  target.innerHTML = icon('discord');
  if (!avatar) return;
  const image = new Image(28, 28);
  image.alt = '';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('load', () => {
    if (target.dataset.url === avatar) target.replaceChildren(image);
  }, { once: true });
  image.src = avatar;
}

export function connectAccountMenu({ signOut, mobile, loadProfiles, loadProfileAvatar, canUseGuideStudio = () => false }) {
  const nav = document.querySelector('#account-nav');
  const login = nav.querySelector('#discord-account');
  const guestSettings = document.querySelector('#guest-settings');
  const controls = nav.querySelector('.account-controls');
  const toggle = nav.querySelector('#account-toggle');
  const menu = nav.querySelector('#account-menu');
  const guideStudio = menu.querySelector('#guide-studio-menu-entry');
  const logout = menu.querySelector('#account-sign-out');
  const guestToggle = document.querySelector('#desktop-guest-menu');
  const guestActions = menu.querySelector('.desktop-guest-actions');
  const userActions = menu.querySelector('.signed-in-actions');
  const identityLabel = menu.querySelector('.account-identity');
  const profileUsername = menu.querySelector('[data-profile-username]');
  const profileButton = menu.querySelector('[data-account-view="profile"]');
  const picker = document.createElement('li');
  picker.id = 'account-showcase-picker';
  picker.hidden = true;
  profileButton.closest('li').after(picker);
  profileButton.setAttribute('aria-controls', picker.id);
  profileButton.setAttribute('aria-expanded', 'false');
  let user;
  let profileLoad = 0;
  const portraitCache = new Map();
  function readAvatar(id) {
    if (!loadProfileAvatar || !/^p-[0-9a-f]{32}$/.test(id ?? '')) return Promise.resolve([]);
    const cached = portraitCache.get(id);
    if (cached?.expires > Date.now()) return cached.promise;
    if (portraitCache.size >= 12) portraitCache.clear();
    const record = { expires: Date.now() + 120000 };
    record.promise = Promise.resolve().then(() => loadProfileAvatar(id)).then(linkedAvatarSources).catch(() => {
      if (portraitCache.get(id) === record) portraitCache.delete(id);
      return [];
    });
    portraitCache.set(id, record);
    return record.promise;
  }

  function resetPicker() {
    profileLoad++;
    picker.hidden = true;
    picker.replaceChildren();
    profileButton.setAttribute('aria-expanded', 'false');
  }

  function setOpen(open, restoreFocus = false) {
    menu.hidden = !open;
    if (!open) resetPicker();
    toggle.setAttribute('aria-expanded', String(open && Boolean(user)));
    guestToggle?.setAttribute('aria-expanded', String(open && !user));
    if (restoreFocus) (user ? toggle : guestToggle)?.focus();
  }

  toggle.addEventListener('click', () => {
    if (!user) return;
    if (mobile.isMobile()) {
      resetPicker();
      mobile.openAccount(menu,toggle);
    }
    else setOpen(menu.hidden);
  });
  guestToggle?.addEventListener('click', () => {
    if (!user && !mobile.isMobile()) setOpen(menu.hidden);
  });
  const desktopViewport = matchMedia('(min-width: 891px)');
  function updateControls() {
    toggle.setAttribute('aria-controls', desktopViewport.matches ? 'account-menu' : 'mobile-drawer');
  }
  desktopViewport.addEventListener('change', () => { setOpen(false); updateControls(); });
  updateControls();
  document.addEventListener('click', event => {
    if (!mobile.hasAccount() && !nav.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !mobile.hasAccount() && !menu.hidden) {
      event.preventDefault();
      setOpen(false, true);
    }
  });
  window.addEventListener('leyra:routechange', () => setOpen(false));
  function openView(route) {
    const go = () => navigate(route);
    if (mobile.hasAccount()) mobile.dismiss(go);
    else {
      setOpen(false, true);
      go();
    }
  }

  profileButton.addEventListener('click', async () => {
    if (!user) return;
    if (!picker.hidden) { resetPicker(); return; }
    const owner = user.id;
    const version = ++profileLoad;
    const current = () => profileLoad === version && user?.id === owner && !menu.hidden;
    picker.hidden = false;
    profileButton.setAttribute('aria-expanded', 'true');
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = 'Loading linked Showcases…';
    picker.replaceChildren(status);
    let links;
    try {
      links = availableProfileLinks(await loadProfiles(owner, current));
    } catch {
      if (current()) status.textContent = 'Could not load your Showcases. Open My Profile again to retry.';
      return;
    }
    if (!current()) return;
    if (links.length < 2) {
      resetPicker();
      openView(links[0]?.route ?? 'settings/linked');
      return;
    }
    const list = document.createElement('ul');
    list.setAttribute('aria-label', 'Linked Genshin Showcases');
    for (const [index, choice] of links.entries()) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = routeHref(choice.route);
      const label = document.createElement('strong');
      label.textContent = choice.name || choice.detail || `Genshin Showcase ${index + 1}`;
      const avatar = document.createElement('span');
      avatar.className = 'account-showcase-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = (choice.name || 'G').slice(0, 1).toUpperCase();
      const details = document.createElement('span');
      details.className = 'account-showcase-label';
      details.append(label);
      link.append(avatar, details);
      void readAvatar(choice.profileId).then(sources => setLinkedAvatar(avatar, sources, current));
      const subtitle = [choice.name && choice.detail, choice.primary && 'Primary'].filter(Boolean).join(' · ');
      if (subtitle) {
        const small = document.createElement('small');
        small.textContent = subtitle;
        details.append(small);
      }
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openView(choice.route);
      });
      row.append(link);
      list.append(row);
    }
    picker.replaceChildren(list);
    if (document.activeElement === profileButton) list.querySelector('a').focus();
  });

  window.addEventListener('leyra:ownership', resetPicker);
  const destinations = { settings: 'settings/account', support: 'support', admin: 'admin/dashboard', 'guide-studio': 'studio' };
  for (const link of menu.querySelectorAll('[data-account-view]:not([data-account-view="profile"])')) {
    link.addEventListener('click', () => {
      const view = link.dataset.accountView;
      if (user && (view !== 'guide-studio' || canUseGuideStudio())) openView(destinations[view]);
    });
  }
  logout.addEventListener('click', () => {
    if (!user) return;
    if (mobile.hasAccount()) mobile.dismiss(()=>void signOut(logout));
    else {
      setOpen(false,true);
      void signOut(logout);
    }
  });

  return (nextUser, identity, displayName, username) => {
    const accountChanged = user?.id !== nextUser?.id;
    user = nextUser;
    controls.hidden = !user;
    login.hidden = Boolean(user);
    if (guestSettings) guestSettings.hidden = Boolean(user);
    if (guestToggle) guestToggle.hidden = Boolean(user);
    if (guestActions) guestActions.hidden = Boolean(user);
    if (userActions) userActions.hidden = !user;
    if (guideStudio) guideStudio.hidden = !user || !canUseGuideStudio();
    if (identityLabel) identityLabel.hidden = !user;
    if (profileUsername) {
      const handle = user && /^[a-z0-9][a-z0-9_]{2,23}$/.test(username ?? '') ? '@' + username : '';
      profileUsername.textContent = handle ? ' · ' + handle : '';
      profileUsername.hidden = !handle;
    }
    if (accountChanged) {
      if (mobile.hasAccount()) mobile.dismiss();
      setOpen(false);
      menu.querySelector('#admin-menu-entry').hidden = true;
    }
    if (!user) return;
    const discordName = identity.name.replace(/#0$/, '').trim() || 'Discord account';
    menu.querySelector('#account-menu-name').textContent = discordName;
    const name = nav.querySelector('#header-account-name');
    const headerName = displayName?.trim() || discordName;
    name.hidden = false;
    name.textContent = headerName;
    name.title = headerName;
    toggle.setAttribute('aria-label', `Account options for ${headerName}`);
    for (const avatar of nav.querySelectorAll('[data-account-avatar]')) renderAvatar(avatar, identity.avatar);
  };
}

