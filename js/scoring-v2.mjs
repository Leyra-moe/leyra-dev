// Leyra scoring v2: artifact quality against a realistic top build (= 100).
// No imports and no DOM: the same file runs in the browser and in the Supabase
// Edge Function (Deno). See docs/rankings-server.md.

export const scoringVersion = 'v2';
export const pieceSlots = ['Flower', 'Plume', 'Sands', 'Goblet', 'Circlet'];
export const mainSlots = ['Sands', 'Goblet', 'Circlet'];
export const substatNames = ['CRIT Rate', 'CRIT DMG', 'ATK%', 'HP%', 'DEF%', 'Elemental Mastery', 'Energy Recharge', 'ATK', 'HP', 'DEF'];

// Highest single 5★ substat roll.
export const maxRoll = {
  'CRIT Rate': 3.89, 'CRIT DMG': 7.77, 'ATK%': 5.83, 'HP%': 5.83, 'DEF%': 7.29,
  'Elemental Mastery': 23.31, 'Energy Recharge': 6.48, ATK: 19.45, HP: 298.75, DEF: 23.15,
};

export const elements = ['Pyro', 'Hydro', 'Anemo', 'Electro', 'Dendro', 'Cryo', 'Geo'];
export const mainStatOptions = {
  Sands: ['ATK%', 'HP%', 'DEF%', 'Elemental Mastery', 'Energy Recharge'],
  Goblet: ['ATK%', 'HP%', 'DEF%', 'Elemental Mastery', ...elements.map(x => x + ' DMG Bonus'), 'Physical DMG Bonus'],
  Circlet: ['ATK%', 'HP%', 'DEF%', 'Elemental Mastery', 'CRIT Rate', 'CRIT DMG', 'Healing Bonus'],
};

// Reference piece: each of its 4 substats starts with 1 roll, `upgradeRolls` of the
// upgrades land on the two best stats, every roll at `rollQuality` of the maximum.
// `upgradeRolls` is the global strictness: 4 = stricter, 3 = more generous.
export const defaults = { upgradeRolls: 3.5, rollQuality: 0.9, offMainFactor: 0.6, capFactor: 0.2, erTarget: 100, critBase: 5, critCap: 100 };

const aliases = {
  CRITRATE: 'CRIT Rate', CR: 'CRIT Rate', CRITDMG: 'CRIT DMG', CRITDAMAGE: 'CRIT DMG', CD: 'CRIT DMG',
  ELEMENTALMASTERY: 'Elemental Mastery', EM: 'Elemental Mastery',
  ENERGYRECHARGE: 'Energy Recharge', ER: 'Energy Recharge',
  FLATATK: 'ATK', FLATHP: 'HP', FLATDEF: 'DEF', HEALINGBONUS: 'Healing Bonus',
};

// Canonical stat name. `percent` tells ATK 5.8% (ATK%) from ATK 19 (flat).
export function statName(label, percent = false) {
  const text = String(label ?? '').trim();
  const key = text.toUpperCase().replace(/[^A-Z%]/g, '');
  if (/^(ATK|ATTACK|HP|DEF|DEFENSE)%$/.test(key)) return key.replace('ATTACK', 'ATK').replace('DEFENSE', 'DEF');
  if (/^(ATK|ATTACK|HP|DEF|DEFENSE)$/.test(key)) return key.replace('ATTACK', 'ATK').replace('DEFENSE', 'DEF') + (percent ? '%' : '');
  const plain = key.replace(/%/g, '');
  if (aliases[plain]) return aliases[plain];
  const bonus = text.match(/^(\w+)\s+DMG\s+Bonus$/i);
  if (bonus) return bonus[1][0].toUpperCase() + bonus[1].slice(1).toLowerCase() + ' DMG Bonus';
  return text;
}

function number(raw) {
  const value = Number(String(raw ?? '').replace(/[%\s]/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

// 'HP% 46.6%' → {stat:'HP%', value:46.6}; 'ATK 311' → {stat:'ATK', value:311}
export function parseMainStat(text) {
  const match = String(text ?? '').trim().match(/^(.*?)\s+([\d.,]+)\s*(%?)$/);
  if (!match) return text ? { stat: statName(text), value: null } : null;
  return { stat: statName(match[1], match[3] === '%'), value: number(match[2]) };
}

export function parseSubstats(list) {
  return (Array.isArray(list) ? list : []).map(entry => {
    const [label, raw] = Array.isArray(entry) ? entry : [entry?.stat ?? entry?.name, entry?.value];
    const value = number(raw);
    return value === null ? null : { stat: statName(label, String(raw).trim().endsWith('%')), value };
  }).filter(Boolean);
}

// Profile with every optional field filled in; unknown weights become 0.
export function normalizeProfile(profile = {}) {
  const weights = {};
  for (const [label, weight] of Object.entries(profile.weights ?? {})) {
    const stat = statName(label);
    if (maxRoll[stat] !== undefined && Number(weight) > 0) weights[stat] = Math.min(1, Number(weight));
  }
  const mains = {};
  for (const slot of mainSlots) {
    mains[slot] = {};
    for (const [label, factor] of Object.entries(profile.mains?.[slot] ?? {})) {
      if (Number(factor) > 0) mains[slot][statName(label, /%$/.test(label))] = Math.min(1, Number(factor));
    }
  }
  const pick = (key, fallback) => Number.isFinite(Number(profile[key])) && profile[key] !== null && profile[key] !== '' ? Number(profile[key]) : fallback;
  return {
    weights, mains,
    offMainFactor: pick('offMainFactor', defaults.offMainFactor),
    erTarget: pick('erTarget', defaults.erTarget),
    critBase: pick('critBase', defaults.critBase),
    critCap: pick('critCap', defaults.critCap),
    sets: Array.isArray(profile.sets) ? profile.sets.map(String) : [],
    explainer: String(profile.explainer ?? ''),
  };
}

export function mainFactor(profile, slot, stat) {
  if (!mainSlots.includes(slot)) return 1;
  const options = profile.mains[slot] ?? {};
  if (!Object.keys(options).length) return 1;
  return options[stat] ?? profile.offMainFactor;
}

// Weighted rolls of a realistic top piece (a substat never repeats its main stat).
export function pieceReference(profile, slot, mainStat, options = {}) {
  const o = { ...defaults, ...options };
  const best = substatNames.filter(stat => stat !== mainStat).map(stat => profile.weights[stat] ?? 0).sort((a, b) => b - a);
  const initial = best.slice(0, 4).reduce((sum, w) => sum + w, 0);
  const upgrades = o.upgradeRolls * (best[0] + best[1]) / 2;
  return o.rollQuality * (initial + upgrades);
}

// Reference = what a realistic top build reaches. Main stats are the profile's best per slot.
export function referencePoints(input, options = {}) {
  const profile = input?.weights && input.mains && 'offMainFactor' in input ? input : normalizeProfile(input);
  const fixedMain = { Flower: 'HP', Plume: 'ATK' };
  return pieceSlots.reduce((sum, slot) => {
    const ranked = Object.entries(profile.mains[slot] ?? {}).sort((a, b) => b[1] - a[1]);
    return sum + pieceReference(profile, slot, fixedMain[slot] ?? ranked[0]?.[0] ?? null, options);
  }, 0);
}

// Score one build: {artifacts:{Flower:{mainStat:'HP 4780', substats:[['CRIT Rate','3.9%'], …]}, …}}
export function scoreBuild(build, input, options = {}) {
  const profile = normalizeProfile(input);
  const o = { ...defaults, ...options };
  const pieces = pieceSlots.map(slot => {
    const artifact = build?.artifacts?.[slot];
    const main = artifact ? parseMainStat(artifact.mainStat) : null;
    return { slot, present: Boolean(artifact), main, factor: artifact ? mainFactor(profile, slot, main?.stat) : 0, substats: parseSubstats(artifact?.substats) };
  });
  // Totals that the caps look at: main stats count towards ER / CRIT Rate before any substat.
  let er = 100, crit = profile.critBase;
  for (const piece of pieces) {
    if (piece.main?.stat === 'Energy Recharge') er += piece.main.value ?? 0;
    if (piece.main?.stat === 'CRIT Rate') crit += piece.main.value ?? 0;
  }
  // Rolls in slot order; the cap applies to whatever lies beyond the target.
  const capped = { 'Energy Recharge': { total: er, limit: profile.erTarget }, 'CRIT Rate': { total: crit, limit: profile.critCap } };
  let points = 0;
  for (const piece of pieces) {
    piece.points = 0;
    piece.lines = piece.substats.map(({ stat, value }) => {
      const weight = profile.weights[stat] ?? 0;
      const rolls = maxRoll[stat] ? value / maxRoll[stat] : 0;
      let usefulRolls = rolls, wasted = 0;
      const cap = capped[stat];
      if (cap && weight > 0) {
        const room = Math.max(0, cap.limit - cap.total);
        const over = Math.max(0, value - room);
        cap.total += value;
        wasted = over / maxRoll[stat];
        usefulRolls = rolls - wasted + wasted * o.capFactor;
      }
      const linePoints = usefulRolls * weight;
      piece.points += linePoints;
      return { stat, value, rolls, weight, wastedRolls: wasted, points: linePoints };
    });
    piece.points *= piece.factor;
    points += piece.points;
  }
  const reference = referencePoints(profile, o);
  const score = reference > 0 ? Math.round(points / reference * 1000) / 10 : 0;
  const cv = pieces.reduce((sum, p) => sum + p.substats.reduce((s, x) => s + (x.stat === 'CRIT Rate' ? 2 * x.value : x.stat === 'CRIT DMG' ? x.value : 0), 0), 0);
  return { version: scoringVersion, score, points: Math.round(points * 100) / 100, reference: Math.round(reference * 100) / 100, cv: Math.round(cv * 10) / 10, er: capped['Energy Recharge'].total, critRate: capped['CRIT Rate'].total, pieces };
}

// Rank rows that carry {score, cv, submittedAt}; returns new objects with rank, percentile and tier.
export const tierSteps = [['Mythic', 1], ['Legendary', 5], ['Epic', 20], ['Rare', 100]];
// Share of the board at or above this rank (in %, one decimal) and its tier.
export function placement(rank, total) {
  const top = Math.max(0.1, Math.ceil(rank / Math.max(1, total) * 1000) / 10);
  return { top, tier: tierSteps.find(([, limit]) => top <= limit)?.[0] ?? 'Rare' };
}
export function rankRows(rows) {
  const sorted = [...rows].sort((a, b) => b.score - a.score || (b.cv ?? 0) - (a.cv ?? 0) || String(a.submittedAt ?? '').localeCompare(String(b.submittedAt ?? '')));
  return sorted.map((row, i) => ({ ...row, rank: i + 1, total: sorted.length, ...placement(i + 1, sorted.length) }));
}

// Profile field check for the editor and the server; returns a list of messages.
export function validateProfile(profile) {
  const problems = [];
  const p = normalizeProfile(profile);
  if (!Object.keys(p.weights).length) problems.push('Give at least one substat a weight above 0.');
  for (const slot of mainSlots) if (!Object.keys(p.mains[slot]).length) problems.push(`${slot}: choose at least one main stat.`);
  if (p.erTarget < 100 || p.erTarget > 400) problems.push('ER target must be between 100 and 400 % (including the 100 % base).');
  if (p.critBase < 0 || p.critBase > 100) problems.push('Base CRIT Rate must be between 0 and 100 %.');
  if (p.offMainFactor < 0 || p.offMainFactor > 1) problems.push('Off-list main stat factor must be between 0 and 1.');
  return problems;
}
