import { readDevShowcaseProfile, readDevShowcaseBuild } from './dev-public-showcase.mjs?v=20261218.dev-public-showcase-rebase';

const builds = new Map();
const lifetimes = new Map();
const freshness = 45000;

export function clearShowcase(playerId) {
  if (playerId === undefined) {
    builds.clear();
    lifetimes.clear();
    return;
  }
  lifetimes.delete(playerId);
  for (const [id, entry] of builds) {
    if (entry.playerId === playerId) builds.delete(id);
  }
}

export function loadBuild(id, playerId) {
  if (!playerId) {
    const known = builds.get(id);
    if (known && known.expires > Date.now()) return known.promise;
    return readDevShowcaseBuild(id);
  }
  const known = builds.get(id);
  if (known && known.expires > Date.now()) return known.promise;
  const entry = { playerId, expires: Date.now() + freshness };
  entry.promise = readDevShowcaseBuild(id).catch(error => {
    if (builds.get(id) === entry) builds.delete(id);
    throw error;
  });
  builds.set(id, entry);
  return entry.promise;
}

export async function loadShowcase(build) {
  const playerId = build.playerId;
  const known = lifetimes.get(playerId);
  if (known && known.expires > Date.now()) return known.promise;
  for (const [key, entry] of lifetimes) {
    if (entry.expires <= Date.now()) clearShowcase(key);
  }
  const entry = { expires: Date.now() + freshness };
  builds.set(build.id, { playerId, expires: entry.expires, promise: Promise.resolve(build) });
  entry.promise = readDevShowcaseProfile(playerId).then(profile => {
    if (lifetimes.get(playerId) !== entry) return [];
    const showcase = profile.showcase ?? [];
    for (const sibling of showcase.slice(0, 6)) {
      if (sibling.id !== build.id) void loadBuild(sibling.id, playerId).catch(() => {});
    }
    return showcase;
  }).catch(error => {
    if (lifetimes.get(playerId) === entry) clearShowcase(playerId);
    throw error;
  });
  lifetimes.set(playerId, entry);
  return entry.promise;
}


