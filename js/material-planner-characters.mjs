import { travelerBase, travelerCollectionLevel } from './traveler-planning.mjs?v=20261204.planner-merged-traveler';

const favoriteKey = 'leyra.planner.favorite-characters.v1';
export const plannerSearchKey = value => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
export function plannerCharacterMatches(character, query) {
  const term = plannerSearchKey(query);
  return plannerSearchKey(character?.name).includes(term) ||
    (character?.id === 'c-10000137' && 'valerie'.includes(term));
}
const validCharacter = id => typeof id === 'string' && /^c-\d{1,10}(?:-\d{1,10})?$/.test(id);
const validProfile = id => typeof id === 'string' && /^p-[a-f0-9]{32}$/.test(id);

export function readPlannerFavorites(storage = localStorage) {
  const values = JSON.parse(storage.getItem(favoriteKey) ?? '[]');
  return new Set(Array.isArray(values) ? values.filter(validCharacter) : []);
}

export function writePlannerFavorites(favorites, storage = localStorage) {
  storage.setItem(favoriteKey, JSON.stringify([...favorites].filter(validCharacter)));
}

export async function readPlannerShowcase(request, active) {
  if (!active()) return null;
  const state = await request('account', { operation: 'state' });
  if (!active()) return null;
  if (!Array.isArray(state?.owned)) throw new Error('Links unavailable');
  const ids = [...new Set(state.owned.filter(link =>
    link?.published && !link.removed && !link.banned && validProfile(link.id)).map(link => link.id))];
  const profiles = [];
  let failed = false;
  // Only current public showcases from verified links, not saved or visited builds.
  for (let at = 0; at < ids.length && active(); at += 3) {
    const results = await Promise.allSettled(ids.slice(at, at + 3).map(id => request('profile', { id })));
    for (const result of results) {
      if (result.status === 'fulfilled' && Array.isArray(result.value?.showcase)) profiles.push(...result.value.showcase);
      else failed = true;
    }
  }
  return active() ? { profiles, failed } : null;
}

export function matchPlannerShowcase(characters, showcase) {
  const owned = new Set();
  for (const entry of showcase) {
    const raw = entry?.characterId;
    const id = typeof raw === 'number' || typeof raw === 'string' && /^\d{1,10}(?:-\d{1,10})?$/.test(raw) ? 'c-' + raw : raw;
    if (validCharacter(id) && characters.has(id) && !/^c-1000000[57]$/.test(id)) {
      owned.add(id);
      continue;
    }
    const name = plannerSearchKey(entry?.name);
    const element = plannerSearchKey(entry?.element);
    const traveler = /^c-1000000[57]$/.test(id ?? '') || /^(traveler|traveller|aether|lumine)$/.test(name);
    if (traveler && element) {
      const match = [...characters.values()].filter(row => /^c-1000000[57]-/.test(row.id) &&
        plannerSearchKey(row.name).endsWith('(' + element + ')'));
      const portraitFile = typeof entry?.portrait === 'string' ? entry.portrait.split('/').pop()?.split('.')[0] : '';
      const gendered = match.find(row => validCharacter(id) && row.id.startsWith(id + '-')) ??
        match.find(row => portraitFile && row.portrait === portraitFile);
      if (gendered || match.length === 1) owned.add((gendered ?? match[0]).id);
      continue;
    }
    const matches = [...characters.values()].filter(row => plannerSearchKey(row.name) === name);
    if (name && matches.length === 1) owned.add(matches[0].id);
  }
  return owned;
}

export function plannerCharacterBase(id) {
  return typeof id === 'string' ? id.match(/^(c-1000000[57])(?:-\d{1,10})?$/)?.[1] ?? id : '';
}

export function plannerTravelerOptions(characters, id) {
  const base = plannerCharacterBase(id);
  if (!/^c-1000000[57]$/.test(base)) return [];
  const order = ['Anemo','Geo','Electro','Dendro','Hydro','Pyro','Cryo'];
  return [...characters.values()].flatMap(row => {
    if (!row.id.startsWith(base + '-')) return [];
    const element = row.name.match(/\(([^)]+)\)$/)?.[1];
    return order.includes(element) ? [{id:row.id, element}] : [];
  }).sort((a,b) => order.indexOf(a.element) - order.indexOf(b.element));
}

// Only marked records can seed the planner. Unmarked records may retain stats
// from a previous import or after manually removing a character.
export function markedPlannerCollection(collection) {
  return Object.fromEntries(Object.entries(collection?.characters ?? {})
    .filter(([id, row]) => validCharacter(id) && row?.owned === true));
}

export function collectionPlannerProgression(rows, id) {
  const row = rows?.[id];
  const base = travelerBase(id);
  const level = base ? travelerCollectionLevel(rows ?? {}) : row?.level;
  const talents = ['normal', 'skill', 'burst'].map(key => {
    const rank = row?.talents?.[key];
    return Number.isInteger(rank) && rank >= 1 && rank <= 10 ? rank : undefined;
  });
  return { level, talents };
}

export function plannerScopeStorage(scope, storage = localStorage) {
  if (!scope) return storage;
  return {
    getItem: key => storage.getItem(key + ':' + scope),
    setItem: (key, value) => storage.setItem(key + ':' + scope, value),
  };
}
