import { navigate } from './routes.mjs?v=20261207.profile-url-reload';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';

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

export function connectAccountMenu({ signOut, mobile }) {
  const nav = document.querySelector('#account-nav');
  const login = nav.querySelector('#discord-account');
  const guestSettings = document.querySelector('#guest-settings');
  const controls = nav.querySelector('.account-controls');
  const toggle = nav.querySelector('#account-toggle');
  const menu = nav.querySelector('#account-menu');
  const logout = menu.querySelector('#account-sign-out');
  const guestToggle = document.querySelector('#desktop-guest-menu');
  const guestActions = menu.querySelector('.desktop-guest-actions');
  const userActions = menu.querySelector('.signed-in-actions');
  const identityLabel = menu.querySelector('.account-identity');
  let user;

  function setOpen(open, restoreFocus = false) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open && Boolean(user)));
    guestToggle?.setAttribute('aria-expanded', String(open && !user));
    if (restoreFocus) (user ? toggle : guestToggle)?.focus();
  }

  toggle.addEventListener('click', () => {
    if (!user) return;
    if (mobile.isMobile()) mobile.openAccount(menu,toggle);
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
  const destinations = { profile: 'myprofile', settings: 'settings/account', support: 'support', admin: 'admin/dashboard' };
  for (const link of menu.querySelectorAll('[data-account-view]')) {
    link.addEventListener('click', () => {
      if (!user) return;
      const navigateToView = () => navigate(destinations[link.dataset.accountView]);
      if (mobile.hasAccount()) mobile.dismiss(navigateToView);
      else {
        setOpen(false,true);
        navigateToView();
      }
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

  return (nextUser, identity, displayName) => {
    const accountChanged = user?.id !== nextUser?.id;
    user = nextUser;
    controls.hidden = !user;
    login.hidden = Boolean(user);
    if (guestSettings) guestSettings.hidden = Boolean(user);
    if (guestToggle) guestToggle.hidden = Boolean(user);
    if (guestActions) guestActions.hidden = Boolean(user);
    if (userActions) userActions.hidden = !user;
    if (identityLabel) identityLabel.hidden = !user;
    if (accountChanged) {
      if (mobile.hasAccount()) mobile.dismiss();
      setOpen(false);
      menu.querySelector('#admin-menu-entry').hidden = true;
    }
    if (!user) return;
    // Discord's migrated usernames sometimes include the obsolete #0 discriminator.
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
