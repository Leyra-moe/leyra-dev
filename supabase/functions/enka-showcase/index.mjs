// Leyra Dev only: opens one public Genshin showcase live from Enka.Network by UID.
// It has no database access, uses no secrets and stores no players. Results stay in memory for Enka's own TTL.
import { enkaError, normalizeShowcase } from './enka.mjs';
import { gameMetadata } from './shared-game.mjs';
import { uidRegion } from './shared-regions.mjs';

const allowedOrigin = 'https://leyra-moe.github.io';
const maxEntries = 200, perMinute = 12;
const cache = new Map();   // uid -> { promise, expires }
const visitors = new Map(); // address -> { used, expires }
let pausedUntil = 0;

const headers = {
  'Access-Control-Allow-Origin': allowedOrigin,
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  Vary: 'Origin',
};
const send = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });
const failure = (error, status) => ({ body: { error }, status });

async function opaque(prefix, value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`leyra-dev-enka:${value}`));
  return `${prefix}-${[...new Uint8Array(digest)].slice(0, 16).map(byte => byte.toString(16).padStart(2, '0')).join('')}`;
}

function trim(map, now) {
  for (const [key, entry] of map) if (entry.expires <= now) map.delete(key);
  while (map.size >= maxEntries) map.delete(map.keys().next().value);
}

function limited(address, now) {
  const entry = visitors.get(address);
  if (entry && entry.expires > now) return ++entry.used > perMinute;
  trim(visitors, now);
  visitors.set(address, { used: 1, expires: now + 60000 });
  return false;
}

async function lookup(uid, entry) {
  const metadata = await gameMetadata(true).catch(() => null);
  if (!metadata) return failure('upstream_unavailable', 502);
  let upstream;
  try {
    upstream = await fetch(`https://enka.network/api/uid/${uid}/`, {
      headers: { Accept: 'application/json', 'User-Agent': 'Leyra-Dev/1.0 (https://leyra-moe.github.io/leyra-dev/)' },
      signal: AbortSignal.timeout(12000), redirect: 'error',
    });
  } catch { return failure('upstream_unavailable', 502); }
  if (!upstream.ok) {
    const detail = await upstream.json().catch(() => null);
    if (upstream.status === 429) pausedUntil = Date.now() + Math.max(60, Number(upstream.headers.get('retry-after')) || 0) * 1000;
    return failure(enkaError(upstream.status, detail?.code), [400, 404, 429].includes(upstream.status) ? upstream.status : 502);
  }
  const raw = await upstream.json().catch(() => null);
  const profile = raw && normalizeShowcase(raw, uid, metadata);
  if (!profile) return failure('profile_unavailable', 404);
  const ttl = Math.max(60, Math.min(3600, Number(raw.ttl) || 60));
  entry.expires = Date.now() + ttl * 1000;
  const id = await opaque('p', uid);
  const { builds, currentCharacters, uidLastFour, ...player } = profile;
  const complete = await Promise.all(builds.filter(build => build.complete).map(async ({ characterId, payload, totalCv }) => ({
    ...payload, id: await opaque('b', `${uid}:${characterId}`), characterId, totalCv, current: true,
    playerId: id, playerName: player.name, uid, region: player.region,
  })));
  return { status: 200, body: {
    ...player, id, uid, updatedAt: new Date().toISOString(), nextRefreshAt: new Date(entry.expires).toISOString(),
    showcase: complete.map(({ id, name, characterId, element, portrait, level, constellations }) =>
      ({ id, name, characterId, element, portrait, level, constellations, current: true })),
    builds: complete,
  } };
}

export async function handle(request) {
  if (request.headers.get('origin') !== allowedOrigin) return send({ error: 'origin_not_allowed' }, 403);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return send({ error: 'method_not_allowed' }, 405);
  const text = await request.text().catch(() => '');
  let uid;
  try { uid = text.length <= 200 ? JSON.parse(text)?.uid : null; } catch { uid = null; }
  if (!uidRegion(uid)) return send({ error: 'invalid_uid' }, 400);
  const now = Date.now();
  if (limited(request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown', now)) return send({ error: 'rate_limited' }, 429);
  let entry = cache.get(uid);
  if (!entry || entry.expires <= now) {
    if (pausedUntil > now) return send({ error: 'upstream_busy' }, 429);
    trim(cache, now);
    // Failures are kept briefly too, so repeated clicks do not hit Enka again.
    entry = { expires: now + 30000 };
    entry.promise = lookup(uid, entry).catch(() => failure('upstream_unavailable', 502));
    cache.set(uid, entry);
  }
  const { body, status } = await entry.promise;
  return send(body, status);
}

if (typeof Deno !== 'undefined') Deno.serve(handle);
