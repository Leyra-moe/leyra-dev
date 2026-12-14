import { localGameIcons } from './local-game-icons.mjs?v=20261207.build-card-release';

const root = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/';
const elements = { Fire: 'Pyro', Water: 'Hydro', Ice: 'Cryo', Electric: 'Electro', Wind: 'Anemo', Rock: 'Geo', Grass: 'Dendro' };
const weapons = { WEAPON_SWORD_ONE_HAND: 'Sword', WEAPON_CLAYMORE: 'Claymore', WEAPON_POLE: 'Polearm', WEAPON_CATALYST: 'Catalyst', WEAPON_BOW: 'Bow' };
const iconPattern = /^(?:UI_|Skill_)[a-z0-9_]+\.(?:png|jpe?g)$/i;
const cache = new Map();

export function gameAsset(value) {
  if (typeof value !== 'string') return null;
  let file = value.replace(/^\/ui\//, '');
  if (!file.includes('.')) file += '.png';
  return iconPattern.test(file) ? `https://enka.network/ui/${file}` : null;
}

// Small WebP copies of the most used Enka icons live in assets/game (see scripts/sync-game-icons.mjs).
// Data keeps the Enka address; only what is drawn on screen switches to the local copy.
const localIconDir = new URL('../assets/game/', import.meta.url).href;
export function gameImage(value) {
  if (!isGameAsset(value)) return value;
  const name = value.slice('https://enka.network/ui/'.length).replace(/\.(?:png|jpe?g)$/i, '');
  if (localGameIcons.has(name)) return localIconDir + name + '.webp';
  // Round "_Circle" badges fall back to the square portrait when only that is stored.
  const square = name.replace(/_Circle$/, '');
  return square !== name && localGameIcons.has(square) ? localIconDir + square + '.webp' : value;
}

export function isGameAsset(value) {
  const prefix = 'https://enka.network/ui/';
  return typeof value === 'string' && value.startsWith(prefix) && iconPattern.test(value.slice(prefix.length));
}

async function metadataFile(name) {
  const existing = cache.get(name);
  if (existing?.expires > Date.now()) return existing.promise;
  const promise = fetch(`${root}${name}.json`, { signal: AbortSignal.timeout(10000) }).then(response => {
    if (!response.ok) throw new Error('Enka game metadata is unavailable.');
    return response.json();
  });
  const entry = { promise, expires: Date.now() + 60 * 60 * 1000 };
  cache.set(name, entry);
  try {
    return await promise;
  } catch (error) {
    if (cache.get(name) === entry) cache.delete(name);
    throw error;
  }
}

export async function gameMetadata(full = false) {
  const files = ['avatars', 'locs', ...(full ? ['weapons', 'relics', 'pfps', 'namecards'] : [])];
  return Object.fromEntries(await Promise.all(files.map(async name => [name, await metadataFile(name)])));
}

export function characterRecord(key, entry, english) {
  const name = english[entry.NameTextMapHash];
  const weaponType = weapons[entry.WeaponType];
  const rarity = { QUALITY_ORANGE: 5, QUALITY_PURPLE: 4, QUALITY_ORANGE_SP: 5 }[entry.QualityType];
  if (!name || !weaponType || !rarity || !/^\d+(?:-\d+)?$/.test(key)) return null;
  const element = elements[entry.Element] ?? null;
  return {
    id: `c-${key}`, name, element, weaponType, rarity,
    artwork: gameAsset(entry.SideIconName),
    portrait: gameAsset(entry.SideIconName?.replace('UI_AvatarIcon_Side_', 'UI_AvatarIcon_')),
  };
}

export async function catalogue() {
  const { avatars, locs } = await gameMetadata();
  return Object.entries(avatars).map(([key, entry]) => characterRecord(key, entry, locs.en))
    .filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'en') || (a.element ?? '').localeCompare(b.element ?? '', 'en'));
}
