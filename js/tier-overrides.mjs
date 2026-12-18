// Dev preview only: Tier List edits from the Leyra Console, stored in this browser.
// Nothing here is sent to a server; the published lists stay in tier-data.mjs and team-tier-data.mjs.
import { demoAvailable } from './api.mjs?v=20261215.one-version';

export const tierOverrideKey = 'leyra-dev.tier-list.v1';
export const tierOverrideEvent = 'leyra:tier-overrides';
const name = value => typeof value === 'string' && value.trim() && value.length <= 80;

function storage() { try { return globalThis.localStorage; } catch { return undefined; } }

// Keep only well-formed entries: known roles and tiers, short names, no duplicates per role.
export function cleanTierOverrides(raw, { roles, tiers }) {
  if (!raw || typeof raw !== 'object') return null;
  const result = { version: 1, updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt.slice(0, 40) : '' };
  if (raw.characters && typeof raw.characters === 'object') {
    result.characters = {};
    for (const role of roles) {
      const groups = raw.characters[role];
      if (!groups || typeof groups !== 'object') continue;
      const seen = new Set();
      result.characters[role] = Object.fromEntries(tiers.map(tier => [tier,
        (Array.isArray(groups[tier]) ? groups[tier] : []).filter(entry => name(entry) && !seen.has(entry) && seen.add(entry))]));
    }
  }
  if (raw.teams && typeof raw.teams === 'object') {
    const order = Array.isArray(raw.teams.order) ? [...new Set(raw.teams.order.filter(name))] : [];
    const hidden = Array.isArray(raw.teams.hidden) ? [...new Set(raw.teams.hidden.filter(name))] : [];
    result.teams = { order, hidden };
  }
  return result.characters || result.teams ? result : null;
}

export function readTierOverrides(shape) {
  if (!demoAvailable()) return null;
  try { return cleanTierOverrides(JSON.parse(storage()?.getItem(tierOverrideKey) ?? 'null'), shape); }
  catch { return null; }
}

export function writeTierOverrides(value) {
  if (!demoAvailable()) return false;
  try {
    if (value) storage()?.setItem(tierOverrideKey, JSON.stringify({ ...value, version: 1, updatedAt: new Date().toISOString() }));
    else storage()?.removeItem(tierOverrideKey);
    globalThis.dispatchEvent?.(new CustomEvent(tierOverrideEvent));
    return true;
  } catch { return false; }
}

// The published board: role -> tier -> names in their approved order.
export function publishedBoard(characters, { roles, tiers }, compare) {
  return Object.fromEntries(roles.map(role => [role, Object.fromEntries(tiers.map(tier => [tier,
    characters.filter(c => c.role === role && c.tier === tier).sort(compare).map(c => c.name)]))]));
}

// Edited board on top of the published one. Characters missing from an edit keep their published place.
export function effectiveBoard(characters, shape, compare, overrides) {
  const board = publishedBoard(characters, shape, compare);
  for (const role of shape.roles) {
    const edit = overrides?.characters?.[role];
    if (!edit) continue;
    const known = new Set(shape.tiers.flatMap(tier => board[role][tier]));
    const placed = new Set(shape.tiers.flatMap(tier => edit[tier]).filter(entry => known.has(entry)));
    board[role] = Object.fromEntries(shape.tiers.map(tier => [tier, [
      ...edit[tier].filter(entry => known.has(entry)),
      ...board[role][tier].filter(entry => !placed.has(entry)),
    ]]));
  }
  return board;
}

// Characters with their edited tier, plus a comparator that follows the edited order.
export function applyBoard(characters, board) {
  const place = new Map();
  for (const [role, groups] of Object.entries(board))
    for (const [tier, names] of Object.entries(groups)) names.forEach((entry, index) => place.set(role + '|' + entry, { tier, index }));
  const list = characters.map(c => {
    const spot = place.get(c.role + '|' + c.name);
    return spot && c.tier && spot.tier !== c.tier ? { ...c, tier: spot.tier, edited: true } : c;
  });
  const compare = (a, b) => (place.get(a.role + '|' + a.name)?.index ?? 1e6) - (place.get(b.role + '|' + b.name)?.index ?? 1e6) || a.name.localeCompare(b.name);
  return { list, compare };
}

// Teams in edited order; teams added later keep their measured position at the end of the edit.
export function orderTeams(ranked, edit) {
  if (!edit) return ranked;
  const byTitle = new Map(ranked.map(team => [team.title, team]));
  const hidden = new Set(edit.hidden);
  const ordered = edit.order.map(title => byTitle.get(title)).filter(Boolean);
  const rest = ranked.filter(team => !edit.order.includes(team.title));
  return [...ordered, ...rest].filter(team => !hidden.has(team.title));
}
