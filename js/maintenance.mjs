import { betaEntryLinks } from './beta-entry.mjs?v=20261208.beta-main';

const staff = new Set(['Owner', 'Developer']);
export const isMaintenanceStaff = ({role, suspended} = {}, signedIn) => Boolean(signedIn && !suspended && staff.has(role));

export function serviceScreen(state, signedIn, preview = false) {
  if (preview) return 'beta-preview';
  if (!state?.flags || typeof state.maintenance !== 'boolean') return 'unavailable';
  if (isMaintenanceStaff(state, signedIn)) return null;
  if (state.betaMode && !(signedIn && !state.suspended && state.betaTester === true)) return 'beta';
  return null;
}

export function renderServiceScreen(root, mode, { message, signedIn, signIn, signOut, retry } = {}) {
  const page = root.ownerDocument;
  page.body.dataset.serviceScreen = mode;
  for (const dialog of page.querySelectorAll('dialog[open]')) dialog.close();
  root.removeAttribute('aria-busy');
  root.removeAttribute('data-page');
  root.removeAttribute('data-tool');
  const offline = mode === 'unavailable';
  const preview = mode === 'beta-preview';
  const closedBeta = mode === 'beta' || preview;
  root.innerHTML = `<section class="service-screen" aria-labelledby="service-heading">
    <img src="assets/leyra.svg" width="68" height="68" alt="" aria-hidden="true">
    <p class="service-kicker">Leyra${preview ? ' · Beta preview' : ''}</p>
    <h1 id="service-heading" tabindex="-1">${offline ? 'Temporarily unavailable' : closedBeta ? 'Coming soon' : 'Under maintenance'}</h1>
    <p class="service-message"></p>
    <p class="service-status" role="status"></p>
    <div class="service-actions"></div>
    ${closedBeta ? betaEntryLinks() : ''}
  </section>`;
  root.querySelector('.service-message').textContent = offline
    ? 'We could not check the site status. Please try again in a moment.'
    : (closedBeta ? 'Leyra is currently in closed beta. Have beta access? Sign in with Discord.' :
      typeof message === 'string' && message.trim() ? message.trim() : 'Leyra is temporarily unavailable for maintenance.');
  const addButton = (label, action) => {
    const button = page.createElement('button');
    button.type = 'button'; button.className = 'button'; button.textContent = label;
    button.addEventListener('click', async () => {
      button.disabled = true;
      const notice = root.querySelector('.service-status');
      try { await action?.(); if (notice) notice.textContent = page.querySelector('#auth-status')?.textContent ?? ''; }
      finally { if (button.isConnected) button.disabled = false; }
    });
    root.querySelector('.service-actions').append(button);
  };
  if (offline) addButton('Try again', retry);
  else if (!preview && signedIn) {
    root.querySelector('.service-status').textContent = closedBeta
      ? 'This account does not have beta access.' : 'Only team accounts can access Leyra right now.';
    addButton('Sign out', signOut);
  } else if (!preview) addButton(closedBeta ? 'Sign in with Discord' : 'Team sign-in', signIn);
  page.title = offline ? 'Leyra · Temporarily unavailable' : 'Leyra · Coming soon';
}
