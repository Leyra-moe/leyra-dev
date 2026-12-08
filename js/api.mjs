import { devProject, isDevWriteLocation } from './dev-supabase.mjs?v=20261206.isolated-dev';

const endpoint = `${devProject}/functions/v1/leyra`;

let sessionProvider;
export function setApiSessionProvider(provider) { sessionProvider = provider; }

const messages = {
  forbidden: 'You do not have permission to access this area.',
  protected_account: 'This account is protected from that action.',
  suspended: 'This Leyra account is suspended.',
  feature_disabled: 'This feature is currently disabled.',
  beta_required: 'Leyra is in closed beta. Sign in with an account that has beta access.',
  maintenance: 'Leyra is temporarily unavailable for maintenance.',
  duplicate_report: 'You already have an active report for this category.',
  ticket_closed: 'This ticket is closed.',
  request_required: 'An existing removal request is required.',
  invalid_target: 'This account or record is unavailable for that action.',
  invalid_request: 'Check the entered values and try again.',
  ranking_conflict: 'Someone saved a newer version of this ranking. Reload it before saving.',
  invalid_ranking_profile: 'This scoring profile is incomplete. Fix the problems shown in the preview.',

  invalid_profile: 'Check the username, display name, and biography. Leave full UIDs out of profile text.',
  username_taken: 'That Leyra username is already taken.',
  invalid_featured: 'A featured build is no longer available. Reload the editor and try again.',
  invalid_profile_image: 'One of the images is invalid or too large. Try choosing it again.',

  build_name_uid: 'Leave full UIDs out of build names.',
  invalid_build_name: 'Enter a build name between 1 and 60 characters.',
  saved_build_limit: 'This profile already has 100 saved builds.',
  build_changed: 'This build was updated. Reopen it before saving a snapshot.',

  account_limit: 'You can link up to five verified Genshin accounts.',
  authentication_required: 'Sign in with Discord to continue.',
  recent_auth_required: 'Sign in again with Discord before deleting your account.',
  ownership_required: 'This action requires verified showcase ownership.',
  already_verified: 'This showcase is already verified with another Leyra account.',
  proof_not_found: 'Request a fresh verification code for this UID.',
  signature_not_found: 'Leyra hasn’t found the verification code in your public signature yet.',
  deletion_pending: 'Account deletion is already in progress.',
  showcase_removal_request_required: 'Use Request removal on the public UID profile. The Leyra team reviews the request.',
  recent_admin_auth_required: 'Sign in again with Discord, then reopen the account in the Console and retry.',
  conflicting_account_deletion: 'This account has a pending request that also removes its showcases. Use the support review to resolve it separately.',
  showcase_snapshot_present: 'This account has a legacy public saved build. Review that build separately before deleting the account.',
  account_delete_retry: 'Leyra could not finish deleting your account. Try Delete Leyra Account again.',
  invalid_uid: 'Enter a valid nine- or ten-digit Genshin Impact UID.',
  uid_required: 'Enter the matching UID once to enable refresh for this older profile.',
  uid_mismatch: 'That UID does not match the profile you are refreshing.',
  profile_not_found: 'Enka could not find a player with that UID.',
  profile_unavailable: 'The game is not returning this player’s public profile.',
  showcase_unavailable: 'The showcase is private or empty. Enable Show Character Details in Genshin Impact and try again after the Enka cache expires.',
  build_data_unavailable: 'Leyra could not match the showcase builds to the available game metadata.',
  opted_out: 'This UID is excluded from imports for privacy reasons.',
  profile_banned: 'This UID is banned from Leyra.',
  pending_removal_request: 'Review the pending privacy removal request before deleting this profile.',
  refresh_wait: 'A recent UID lookup is still on cooldown.',
  upstream_busy: 'Enka is busy. Please try again later.',
  upstream_unavailable: 'Enka is temporarily unavailable. Please try again later.',
  rate_limited: 'Too many requests. Please wait and try again.',
  not_found: 'This profile or build is unavailable. You can try importing the profile from Players.',
};

const previewReads = new Set(['availability', 'discord-invite', 'announcements', 'build', 'build-score', 'leaderboard', 'players', 'profile', 'rankings', 'showcase-endgame']);
export async function api(action, options = {}, accessToken) {
  const operation = options.operation;
  const accountRead = action === 'user' && ['get', 'me', 'options', 'availability'].includes(operation);
  const linkedRead = action === 'account' && operation === 'state';
  const savedRead = action === 'saved' && ['list', 'get'].includes(operation);
  const achievementsRead = action === 'achievements' && ['catalogue', 'read'].includes(operation);
  if (!isDevWriteLocation(globalThis.location) && !previewReads.has(action) && !accountRead && !linkedRead && !savedRead && !achievementsRead) {
    throw new Error('Changes are only available on the Leyra Dev site.');
  }

  let response;
  try {
    accessToken ??= await sessionProvider?.();
    response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
      body: JSON.stringify({ ...options, action }), signal: AbortSignal.timeout(30000) });
  } catch {
    throw new Error('Leyra’s data service could not be reached. Please try again.');
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    const message = (payload?.error === 'maintenance' ? payload.message : undefined) ?? messages[payload?.error] ?? 'Leyra’s data service is temporarily unavailable.';
    const retryAt = Date.parse(payload?.retryAt);
    const seconds = Math.max(1, Math.ceil((retryAt - Date.now()) / 1000));
    const retry = Number.isFinite(seconds)
      ? ` Try again in about ${seconds < 60 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} min`}.`
      : '';
    const error = new Error(message + retry);
    error.code = payload?.error;
    error.retryAt = payload?.retryAt;
    error.requiresUid = payload?.requiresUid;
    throw error;
  }
  return payload;
}
