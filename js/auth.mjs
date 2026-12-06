import { currentRoute, isReturnRoute, normalizeLegacyRoute } from './routes.mjs?v=20261206.dev-review';
import { api } from './api.mjs?v=20261206.dev-config';
import { connectAccountMenu } from './account-menu.mjs?v=20261206.dev-review';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';
import { isDevPreviewHost } from './dev-host.mjs';
import { backend } from './config.mjs?v=20261206.dev-config';
import { forgetVerification, readVerification } from './uid-verification.mjs?v=20261203.uid-resume1';

const project = backend.url;
const publishableKey = backend.publishableKey;
// Return to whichever preview host started sign-in; both must be allowed in Supabase Auth.
const redirectTo = new URL('/leyra-dev/', isDevPreviewHost(location.hostname) ? location.origin : 'https://leyra-org.github.io').href;
const returnKey = 'leyra-dev.discord.return';
const callbackFields = ['code', 'error', 'error_code', 'error_description', 'error_uri'];

function returnRoute() {
  try {
    const route = sessionStorage.getItem(returnKey);
    sessionStorage.removeItem(returnKey);
    return isReturnRoute(route) ? route : '';
  } catch {
    return '';
  }
}

function takeCallback() {
  const url = new URL(location.href);
  const fragment = new URLSearchParams(url.hash.slice(1));
  const code = url.searchParams.get('code');
  const error = callbackFields.slice(1).some(field => url.searchParams.has(field) || fragment.has(field));
  if (!code && !error) return null;
  for (const field of callbackFields) url.searchParams.delete(field);
  if (error && fragment.has('error')) url.hash = '';
  url.hash = returnRoute() || url.hash;
  history.replaceState(history.state, '', url);
  normalizeLegacyRoute();
  return { code, error };
}

function accountIdentity(user) {
  const identity = user?.identities?.find(item => item.provider === 'discord')?.identity_data;
  const profile = identity ?? user?.user_metadata;
  const name = [profile?.preferred_username, profile?.user_name, profile?.name, profile?.full_name]
    .find(value => typeof value === 'string' && value.trim())?.trim().slice(0, 80) ?? 'Discord account';
  let avatar;
  try {
    const url = new URL(profile?.avatar_url ?? profile?.picture);
    if (url.protocol === 'https:' && url.hostname === 'cdn.discordapp.com' && !url.port &&
        /^\/(?:avatars\/\d+\/[a-z0-9_]+|embed\/avatars\/\d+)\.(?:png|webp|jpe?g|gif)$/i.test(url.pathname)) {
      avatar = url.href;
    }
  } catch {
    // The local fallback covers Discord accounts without a usable avatar.
  }
  return { name, avatar };
}

let authClient;
export let suggestedProfileAvatar;
export let accountSettings;
export async function accessToken() {
  const { data } = await authClient?.getSession() ?? {};
  return data?.session?.access_token;
}

export async function connectAccount(mobile) {
  const button = document.querySelector('#discord-account');
  if (!button) return;
  const notice = document.querySelector('#auth-status');
  let user = null;
  let auth;
  let initializing = true;
  const showError = message => { notice.textContent = message; };

  let headerProfile;
  function render() {
    const identity = user ? accountIdentity(user) : null;
    suggestedProfileAvatar = identity?.avatar;
    renderMenu(user, identity, headerProfile?.owner === user?.id ? headerProfile?.name : undefined);
  }

  accountSettings = {
    currentUser: () => user?.id,
    identity: () => user ? { ...accountIdentity(user), joinedAt: user.created_at, headerName: user.user_metadata?.leyra_show_header_name !== false } : null,
    leaderboardSyncEnabled: backend.ownBackend || !isDevPreviewHost(new URL(redirectTo).hostname),
    async fetchLeaderboardFavorites(owner) {
      if (!user || owner !== user.id) throw new Error('Sign in again to sync favorites.');
      const { data, error } = await auth.getUser();
      if (error || data?.user?.id !== owner || user?.id !== owner) throw new Error('Could not load account favorites.');
      return Object.fromEntries(Object.entries(data.user.user_metadata ?? {}).filter(([key, value]) =>
        key.startsWith('leyra_board_') && value === true));
    },
    setHeaderName(name, owner) {
      if (!user || owner !== user.id) return;
      headerProfile = { owner, name };
      render();
    },
    async update(data, owner) {
      if (!user || user.id !== owner) throw new Error('Sign in again to update your account.');
      const result = await auth.updateUser({ data });
      if (result.error) throw new Error('Leyra could not save your account changes. Please try again.');
      if (user?.id === owner && result.data.user?.id === owner) {
        user = result.data.user;
        render();
      }
    },
    async privacyRequest(operation, options, owner) {
      if (!user || user.id !== owner) throw new Error('Sign in with Discord to continue.');
      const { data } = await auth.getSession();
      if (!data.session || data.session.user.id !== owner) throw new Error('Sign in again with Discord.');
      const response = await api('account', { operation, ...options }, data.session.access_token);
      if (['verify', 'unlink', 'remove', 'restore'].includes(operation)) window.dispatchEvent(new Event('leyra:ownership'));
      return response;
    },
    reauthenticate: beginSignIn,
    async accountDeleted() {
      try {
        await auth.signOut({ scope: 'local' });
      } finally {
        forgetVerification();
        user = null;
        render();
        location.replace(redirectTo);
      }
    },
  };
  const renderMenu = connectAccountMenu({
    mobile,
    async signOut(control) {
      control.disabled = true;
      showError('');
      try {
        const { error } = await auth.signOut({ scope: 'local' });
        if (error) throw error;
        forgetVerification();
        user = null;
        render();
        (mobile.isMobile() ? button : document.querySelector('#desktop-guest-menu') ?? button).focus();
      } catch {
        showError('Could not sign out. Please try again.');
      } finally {
        control.disabled = false;
      }
    },
  });
  button.querySelector('.account-art').innerHTML = icon('discord');
  render();
  const callback = takeCallback();
  async function beginSignIn() {
    if (initializing) return;
    if (!auth) {
      showError('Discord sign-in could not load. Reload Leyra and try again.');
      return;
    }
    button.disabled = true;
    showError('');
    try {
      sessionStorage.setItem(returnKey, currentRoute());
      const { error } = await auth.signInWithOAuth({ provider: 'discord', options: { redirectTo } });
      if (error) throw error;
    } catch {
      returnRoute();
      showError('Could not start Discord sign-in. Please try again.');
    } finally {
      button.disabled = false;
    }
  }
  button.addEventListener('click', () => { if (!user) void beginSignIn(); });
  button.disabled = true;
  try {
    const { default: sdk } = await import('./vendor/supabase.mjs');
    ({ auth } = sdk.createClient(project, publishableKey, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'leyra-dev-discord-session' },
    }));
    if (callback?.error) showError('Discord sign-in was cancelled or failed. Please try again.');
    else if (callback?.code) {
      const { error } = await auth.exchangeCodeForSession(callback.code);
      if (error) showError('Discord sign-in could not be completed. Start sign-in again in this browser.');
    }
    authClient = auth;
    auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') forgetVerification();
      const previous = user?.id;
      user = session?.user ?? null;
      if (previous !== user?.id) {
        headerProfile = undefined;
        if (user) readVerification(user.id);
      }
      render();
      if (!initializing && previous !== user?.id) window.dispatchEvent(new Event('leyra:ownership'));
    });
    const { data, error } = await auth.getSession();
    if (error) throw error;
    user = data.session?.user ?? null;
    if (user) readVerification(user.id);
    else forgetVerification();
    render();
  } catch {
    showError('Leyra could not restore your sign-in. Public browsing is available.');
  } finally {
    initializing = false;
    button.disabled = false;
  }
}
