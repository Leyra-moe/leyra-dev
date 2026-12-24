import { devProject } from './dev-supabase.mjs?v=20261220.moe-host';
import { uidRegion } from './regions.mjs';

// Opens a public showcase live from Enka.Network through the Leyra Dev function. Nothing is written to a database;
// opened profiles stay in this browser tab so a build link and the Back button keep working.
export const devEnkaEndpoint = `${devProject}/functions/v1/enka-showcase`;
const storageKey = 'leyra-dev.enka-showcases.v1';
const keepFor = 60 * 60 * 1000, limit = 6;
const messages = {
  invalid_uid: 'Enter a valid Genshin UID.',
  profile_not_found: 'Enka.Network could not find a player with this UID.',
  profile_unavailable: 'This player’s showcase is not available right now.',
  rate_limited: 'Too many searches. Please try again in a minute.',
  upstream_busy: 'Enka.Network is busy. Please try again in a minute.',
};
const offline = 'Enka.Network can’t be reached right now. Please try again later.';
let opened;

// Recently viewed and favorite cards outlive the tab, so their three endgame values stay in this browser as well.
const endgameKey = 'leyra-dev.enka-endgame.v1', endgameLimit = 60;
function readEndgame() {
  try {
    const rows = JSON.parse(globalThis.localStorage?.getItem(endgameKey) ?? '[]');
    return Array.isArray(rows) ? rows.filter(row => typeof row?.id === 'string') : [];
  } catch { return []; }
}
function rememberEndgame({ id, stats, namecard }) {
  const { abyss, theater, stygian } = stats ?? {};
  try {
    globalThis.localStorage?.setItem(endgameKey, JSON.stringify([{ id, namecard, stats: { abyss, theater, stygian } },
      ...readEndgame().filter(row => row.id !== id)].slice(0, endgameLimit)));
  } catch { /* Optional, browser-local. */ }
}
export const enkaEndgameRow = id => readEndgame().find(row => row.id === id);

function store() { try { return globalThis.sessionStorage; } catch { return undefined; } }
function read() {
  if (!opened) {
    try { opened = JSON.parse(store()?.getItem(storageKey) ?? '[]'); } catch { opened = []; }
    if (!Array.isArray(opened)) opened = [];
  }
  return opened = opened.filter(entry => entry?.profile?.id && entry.savedAt > Date.now() - keepFor);
}
function remember(profile) {
  rememberEndgame(profile);
  opened = [{ profile, savedAt: Date.now() }, ...read().filter(entry => entry.profile.uid !== profile.uid)].slice(0, limit);
  try { store()?.setItem(storageKey, JSON.stringify(opened)); } catch { /* This tab still remembers it in memory. */ }
}
const publicProfile = ({ builds, ...player }) => ({ ...player, initialShowcaseBuild: null, devPublicReadOnly: true });

export const openedEnkaProfile = id => {
  const entry = read().find(entry => entry.profile.id === id);
  return entry ? publicProfile(entry.profile) : null;
};
export const openedEnkaBuild = id => {
  const build = read().flatMap(entry => entry.profile.builds ?? []).find(build => build.id === id);
  return build ? { ...build, devPublicReadOnly: true } : null;
};

export async function loadEnkaUid(uid, fetcher = globalThis.fetch) {
  if (!uidRegion(uid)) return null;
  const known = read().find(entry => entry.profile.uid === uid);
  if (known && Date.parse(known.profile.nextRefreshAt) > Date.now()) return publicProfile(known.profile);
  let response, result;
  try {
    response = await fetcher(devEnkaEndpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid }),
      credentials: 'omit', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(25000),
    });
    result = await response.json();
  } catch {
    if (known) return publicProfile(known.profile);
    throw new Error(offline);
  }
  if (!response.ok) {
    if (known && response.status !== 404) return publicProfile(known.profile);
    throw new Error(messages[result?.error] ?? offline);
  }
  if (result?.uid !== uid || !/^p-[0-9a-f]{32}$/.test(result.id ?? '') || !Array.isArray(result.showcase) || !Array.isArray(result.builds)) throw new Error(offline);
  remember(result);
  return publicProfile(result);
}
