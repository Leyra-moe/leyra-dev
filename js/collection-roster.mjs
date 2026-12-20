import { travelerId, travelerIdentity } from './traveler-planning.mjs?v=20261204.planner-merged-traveler';

export function collectionCharacterIdentity(id) {
  const key = String(id);
  const normalized = key.startsWith('c-') ? key : 'c-' + key;
  return travelerIdentity(normalized).replace(/^(c-1000011[78])-\d+$/, '$1');
}

export function collectionRosterIds(catalogue) {
  return new Set(catalogue.map(row => collectionCharacterIdentity(row.id)));
}

export function collectionCharacterProgress(characters = {}, showcase = []) {
  const observations = new Set(showcase.filter(row => row?.characterId).map(row => collectionCharacterIdentity(row.characterId)));
  const manual = new Map();
  const levels = new Map();
  for (const [id, row] of Object.entries(characters)) {
    const key = collectionCharacterIdentity(id);
    const prior = manual.get(key);
    // An explicit choice on the base entry overrides older form entries.
    if (id === key || !prior || (!prior.isBase && row.owned)) {
      manual.set(key, { owned: row.owned, isBase: id === key });
    }
    if ((row.owned || key === travelerId) && Number.isInteger(row.level)) {
      levels.set(key, Math.max(levels.get(key) ?? 0, row.level));
    }
  }
  return {
    owned: id => id === travelerId || (manual.get(id)?.owned ?? observations.has(id)),
    level: id => levels.get(id),
    knownIds: new Set([travelerId, ...manual.keys(), ...observations]),
  };
}
