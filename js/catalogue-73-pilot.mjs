// Leyra's small, reviewed supplement to the bundled Genshin-DB snapshot.
// Add only missing entries/fields; remove records after reviewing an upstream match.
export const pilotSource = 'https://genshin.hoyoverse.com/en/news/detail/168359';
export const pilotVersion = '7.3';
export const pilotWeaponSource = 'https://www.hoyolab.com/article/47722989';
const records = {
  characters: [{
    id: '10000149', name: 'Anastasya', icon: 'UI_AvatarIcon_Anastasya',
    rarity: 5, element: 'Cryo', weapon: 'Bow', region: 'Snezhnaya',
    detail: {
      title: 'Frostcrown Revival', introduced: pilotVersion,
      description: 'The Tsaritsa rules Snezhnaya. She can deal damage on or off the field and enables Stellar-Conduct and Stellar Swirl for her party.',
    },
  }, {
    id: '10000147', name: 'Danica', icon: 'UI_AvatarIcon_Danica',
    rarity: 5, element: 'Electro', weapon: 'Claymore', region: 'Snezhnaya',
    detail: {
      title: "Winter Palace's Attendant Shadow", introduced: pilotVersion,
      description: 'Danica is the head maid of Zapolyarny Palace and supports her party by enabling Stellar-Conduct.',
    },
  }],
  weapons: [{
    id: '15517', name: 'Silverdawn', icon: 'UI_EquipIcon_Bow_Ullr',
    rarity: 5, weapon: 'Bow',
    detail: {
      introduced: pilotVersion,
      description: "Using an Elemental Skill or Burst grants an ATK and Stellar Glimmer reaction CRIT DMG boost. Triggering Stellar Glimmer or dealing its reaction damage extends the buff and restores Energy. The effects can trigger off-field.",
      sources: ['Limited weapon Event Wish · Epitome Invocation'],
    },
  }, {
    id: '12517', name: 'Torrents of Spring', icon: 'UI_EquipIcon_Claymore_Anchor',
    rarity: 5, weapon: 'Claymore',
    detail: {
      introduced: pilotVersion,
      description: "The wielder gains ATK. Electro hits grant the active party member a Stellar-Conduct reaction DMG bonus. While it lasts, the wielder's Stellar-Conduct hits or triggers increase both bonuses. The effects can trigger off-field.",
      sources: ['Limited weapon Event Wish · Epitome Invocation'],
    },
  }, {
    id: '12438', name: 'Blazing Lionfang', icon: 'UI_EquipIcon_Claymore_NatlanEventVennessa',
    rarity: 4, weapon: 'Claymore',
    detail: {
      introduced: pilotVersion,
      description: 'After spending time off-field, the wielder gains ATK. Switching them in during combat deals area damage; the buff expires after time on-field.',
      sources: ["Event reward · The Wind's Refrain, the Flower's Name (event starts December 31, 2026)"],
    },
  }],
  artifacts: [{
    id: '15049', name: 'Epochal Advent', icon: 'UI_RelicIcon_15049_1',
    rarity: 5, rarities: [4, 5], bonus: 'ATK +18% (2-piece)',
    detail: {
      bonuses: [
        { pieces: 2, description: 'ATK +18%.' },
        { pieces: 4, description: 'Using a Skill, Burst or Normal Attack grants a Starspark, up to two. While any remain, Cryo damage gains 20% CRIT Rate; Cryo damage from Stellar Glimmer reactions gains 40% total instead. The wearer loses one Starspark every three seconds on-field.' },
      ],
      sources: ['Shadow-Tarnished Scars — Novokitezhgrad, Snezhnaya'],
    },
  }, {
    id: '15050', name: 'Empyrean Sojourn', icon: 'UI_RelicIcon_15050_1',
    rarity: 5, rarities: [4, 5], bonus: 'Energy Recharge +20% (2-piece)',
    detail: {
      bonuses: [
        { pieces: 2, description: 'Energy Recharge +20%.' },
        { pieces: 4, description: 'Elemental Skill DMG and Elemental Burst DMG both increase by 25%.' },
      ],
      sources: ['Shadow-Tarnished Scars — Novokitezhgrad, Snezhnaya'],
    },
  }],
};

const tidy = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
export const pilotRows = category => Object.hasOwn(records, category) ? records[category] : [];
// The bundled list is sufficient for ordinary browsing; these queries require richer data.
export function requiresRemoteCatalogue(category, {sort,secondary,effect} = {}) {
  return category === 'weapons' && (sort === 'attack' || Boolean(tidy(secondary)))
    || category === 'artifacts' && Boolean(tidy(effect));
}
export const pilotItem = (category, id) => pilotRows(category).find(row => row.id === String(id));
export function pilotMatches(row, base = {}, groups = []) {
  const query = tidy(base.query);
  const names = row.id === '10000149' ? [row.name, 'Tsaritsa'] : [row.name];
  return (!query || row.id === query || names.some(name => tidy(name).includes(query))) &&
    (!base.region || tidy(base.region) === tidy(row.region)) &&
    (!base.secondary || tidy(base.secondary) === tidy(row.secondary)) &&
    (!base.effect || row.detail.bonuses?.some(bonus => tidy(bonus.description).includes(tidy(base.effect)))) &&
    groups.every(([key, choices]) => !choices.length || (
      key === 'rarity' ? (row.rarities ?? [row.rarity]).some(value => choices.includes(String(value))) : choices.includes(row[key])
    ));
}
export function mergePilotRows(category, rows, { base = {}, groups = [], offset = 0, hasMore = false } = {}) {
  const additions = pilotRows(category).filter(row => pilotMatches(row, base, groups));
  if (!additions.length) return rows;
  const byId = new Map(additions.map(row => [row.id, row]));
  const updated = rows.map(row => byId.has(String(row.id)) ? {...row, ...byId.get(String(row.id))} : row);
  const existing = new Set(updated.map(row => String(row.id)));
  const extra = additions.filter(row => !existing.has(row.id));
  if (base.sort === 'release_old' && !base.query) return hasMore ? updated : [...updated, ...extra];
  if (offset > 0) return updated;
  if (!base.sort || base.sort === 'release') return [...extra, ...updated];
  const merged = [...updated, ...extra];
  if (base.sort === 'name') merged.sort((a,b) => a.name.localeCompare(b.name, 'en'));
  if (base.sort === 'rarity') merged.sort((a,b) => b.rarity - a.rarity || a.name.localeCompare(b.name, 'en'));
  return merged;
}
export function pilotWithSnapshot(category, rows) {
  const byId = new Map(pilotRows(category).map(row => [row.id,row]));
  return [...byId.values(), ...rows.filter(row => !byId.has(String(row.id)))];
}
