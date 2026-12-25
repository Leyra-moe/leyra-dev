// Dev preview only: Tier List edits from the Leyra Console, stored in this browser.
// Nothing here is sent to a server; the published lists stay in tier-data.mjs and team-tier-data.mjs.
import { demoAvailable } from './api.mjs?v=20261225.build-comparison';

export const tierOverrideKey = 'leyra-dev.tier-list.v1';
export const tierOverrideEvent = 'leyra:tier-overrides';
const elements = ['Anemo', 'Geo', 'Electro', 'Dendro', 'Hydro', 'Pyro', 'Cryo'];
const name = value => typeof value === 'string' && value.trim() && value.length <= 80;

function storage() { try { return globalThis.localStorage; } catch { return undefined; } }

const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
// One team as typed in the Console: a name, four different characters, optional measured DPS and note.
export function cleanTeam(team) {
  if (!team || typeof team !== 'object') return null;
  const title = text(team.title, 60);
  const members = Array.isArray(team.members) ? team.members.map(member => text(member, 60)) : [];
  if (!title || members.length !== 4 || members.some(member => !member) || new Set(members).size !== 4) return null;
  const dps = team.dps === null || team.dps === undefined || team.dps === '' ? null : Number(team.dps);
  return { title, reaction: text(team.reaction, 40), members, dps: Number.isFinite(dps) && dps >= 0 && dps <= 9999 ? Math.round(dps * 10) / 10 : null, note: text(team.note, 240) };
}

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
  if (raw.removed && typeof raw.removed === 'object') {
    result.removed = Object.fromEntries(roles.map(role => [role, Array.isArray(raw.removed[role]) ? [...new Set(raw.removed[role].filter(name))] : []]).filter(([, names]) => names.length));
  }
  // Characters that are not in the published data yet (for example a new release): element and icon only.
  if (raw.people && typeof raw.people === 'object') {
    result.people = Object.fromEntries(Object.entries(raw.people).flatMap(([key, person]) =>
      name(key) && elements.includes(person?.element) && /^[A-Za-z0-9_]{1,60}$/.test(person?.asset ?? '') ? [[key, { element: person.element, asset: person.asset }]] : []).slice(0, 300));
  }
  if (raw.teams && typeof raw.teams === 'object') {
    const order = Array.isArray(raw.teams.order) ? [...new Set(raw.teams.order.filter(name))] : [];
    const hidden = Array.isArray(raw.teams.hidden) ? [...new Set(raw.teams.hidden.filter(name))] : [];
    const edits = {};
    for (const [key, team] of Object.entries(raw.teams.edits && typeof raw.teams.edits === 'object' ? raw.teams.edits : {})) {
      const clean = cleanTeam(team);
      if (name(key) && clean) edits[key] = clean;
    }
    const ids = new Set();
    const added = (Array.isArray(raw.teams.added) ? raw.teams.added : []).flatMap(team => {
      const clean = cleanTeam(team);
      const id = typeof team?.id === 'string' && /^[a-z0-9]{4,24}$/.test(team.id) ? team.id : '';
      return clean && id && !ids.has(id) && ids.add(id) ? [{ id, ...clean }] : [];
    }).slice(0, 200);
    result.teams = { order, hidden, edits, added };
  }
  return result.characters || result.teams || result.removed || result.people ? result : null;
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

// Edited board on top of the published one. Characters missing from an edit keep their published place,
// unless they were moved to "Not ranked" (removed) for that role.
export function effectiveBoard(characters, shape, compare, overrides) {
  const board = publishedBoard(characters, shape, compare);
  const known = new Set([...characters.map(c => c.name), ...Object.keys(overrides?.people ?? {})]);
  for (const role of shape.roles) {
    const edit = overrides?.characters?.[role];
    const removed = new Set(overrides?.removed?.[role] ?? []);
    if (!edit && !removed.size) continue;
    const placed = new Set(edit ? shape.tiers.flatMap(tier => edit[tier]).filter(entry => known.has(entry)) : []);
    board[role] = Object.fromEntries(shape.tiers.map(tier => [tier, [
      ...(edit?.[tier] ?? []).filter(entry => known.has(entry) && !removed.has(entry)),
      ...board[role][tier].filter(entry => !placed.has(entry) && !removed.has(entry)),
    ]]));
  }
  return board;
}

// Characters with their edited tier, plus a comparator that follows the edited order.
// Rows that left the board are dropped; characters placed in a new role get a new row.
export function applyBoard(characters, board, people = {}) {
  const place = new Map();
  for (const [role, groups] of Object.entries(board))
    for (const [tier, names] of Object.entries(groups)) names.forEach((entry, index) => place.set(role + '|' + entry, { tier, index }));
  const list = characters.flatMap(c => {
    if (!c.tier) return [c];
    const spot = place.get(c.role + '|' + c.name);
    if (!spot) return [];
    return [spot.tier !== c.tier ? { ...c, tier: spot.tier, edited: true } : c];
  });
  const rows = new Set(characters.map(c => c.role + '|' + c.name));
  for (const [key, { tier }] of place) {
    if (rows.has(key)) continue;
    const [role, entry] = [key.slice(0, key.indexOf('|')), key.slice(key.indexOf('|') + 1)];
    const base = characters.find(c => c.name === entry) ?? people[entry];
    if (base) list.push({ name: entry, element: base.element, role, tier, score: 0, constellation: null, asset: base.asset, added: true });
  }
  const compare = (a, b) => (place.get(a.role + '|' + a.name)?.index ?? 1e6) - (place.get(b.role + '|' + b.name)?.index ?? 1e6) || a.name.localeCompare(b.name);
  return { list, compare };
}

// Published teams with Console edits applied, plus new teams, in edited order.
// Each team keeps a stable key: its published title, or custom:<id> for a new team.
export function buildTeams(ranked, edit, elementOf = () => undefined, { includeHidden = false } = {}) {
  const base = ranked.map(team => ({ ...team, key: team.key ?? team.title }));
  if (!edit) return base;
  const changed = base.map(team => {
    const change = edit.edits?.[team.key];
    if (!change) return team;
    const sameMembers = change.members.join('|') === team.members.join('|');
    return { ...team, ...change, element: elementOf(change.members[0]) ?? team.element, edited: true,
      loadoutKey: sameMembers ? team.loadoutKey : undefined, alternatives: sameMembers ? team.alternatives : [], cryoFromShorthand: sameMembers && team.cryoFromShorthand };
  });
  const added = (edit.added ?? []).map(team => ({ ...team, key: 'custom:' + team.id, custom: true, element: elementOf(team.members[0]), alternatives: [], source: '' }));
  const all = [...changed, ...added];
  const byKey = new Map(all.map(team => [team.key, team]));
  const order = (edit.order ?? []).filter(key => byKey.has(key));
  const listed = new Set(order);
  const hidden = new Set(edit.hidden ?? []);
  return [...order.map(key => byKey.get(key)), ...all.filter(team => !listed.has(team.key))]
    .map(team => hidden.has(team.key) ? { ...team, hidden: true } : team)
    .filter(team => includeHidden || !team.hidden);
}
export const orderTeams = (ranked, edit, elementOf) => buildTeams(ranked, edit, elementOf);
