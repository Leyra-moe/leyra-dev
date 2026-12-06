// Starting profiles for scoring v2, derived from the v1 explainer data.
// Production keeps these in the ranking_profiles table; this file seeds it and
// powers the Dev Console editor. `review: true` marks values to check by hand.
import { rankingProfiles } from './ranking-profile-data.mjs?v=20261205.yelan-leaderboard';
import { statName } from './scoring-v2.mjs?v=20261206.scoring-v2';

// ER target (incl. 100 % base) and CRIT Rate without artifacts (5 % + ascension/passives).
const tuning = {
  'Yelan': { erTarget: 170, critBase: 24.2 },
  'Arlecchino': { erTarget: 110, critBase: 5 },
  'Kaedehara Kazuha': { erTarget: 160, critBase: 5 },
  'Kamisato Ayaka': { erTarget: 130, critBase: 20 }, // 5 % + Cryo Resonance 15 %, as on the v1 board
  'Klee': { erTarget: 120, critBase: 5 },
  'Mavuika': { erTarget: 110, critBase: 5 },
  'Mualani': { erTarget: 110, critBase: 5 },
  'Nahida': { erTarget: 110, critBase: 5 },
  'Nahida Off-field': { erTarget: 120, critBase: 5 },
  'Neuvillette': { erTarget: 120, critBase: 5 },
  'Venti': { erTarget: 140, critBase: 5 },
  'Venti Support': { erTarget: 180, critBase: 5 },
  'Wriothesley': { erTarget: 110, critBase: 5 },
  'Wriothesley Reverse Melt': { erTarget: 110, critBase: 5 },
  'Yae Miko': { erTarget: 130, critBase: 24.2 },
  'Yae Miko Stellar-Conduct': { erTarget: 130, critBase: 24.2 },
  'Yumemizuki Mizuki': { erTarget: 110, critBase: 5 },
  'Escoffier': { erTarget: 160, critBase: 24.2 },
  'Furina': { erTarget: 170, critBase: 24.2 },
  'Hu Tao': { erTarget: 100, critBase: 5 },
  'Raiden Shogun': { erTarget: 250, critBase: 5 },
  'Cyno': { erTarget: 130, critBase: 5 },
  'Skirk': { erTarget: 110, critBase: 5 },
  'Varesa': { erTarget: 120, critBase: 24.2 },
  // Newer characters, checked against the Database ascension stat (24.2 % = 5 % + CRIT Rate ascension).
  'Columbina': { erTarget: 160, critBase: 24.2 },
  'Columbina DPS': { erTarget: 120, critBase: 24.2 },
  'Cryo Traveler': { erTarget: 120, critBase: 5 },
  'Cryo Traveler Support': { erTarget: 180, critBase: 5 },
  'Durin': { erTarget: 160, critBase: 5 },
  'Flins': { erTarget: 140, critBase: 5 },
  'Ineffa': { erTarget: 140, critBase: 24.2 },
  'Linnea': { erTarget: 140, critBase: 24.2 },
  'Lohen': { erTarget: 120, critBase: 5 },
  'Mitya': { erTarget: 120, critBase: 5 },
  'Nefer': { erTarget: 110, critBase: 5 },
  'Odette': { erTarget: 140, critBase: 5 },
  'Sandrone': { erTarget: 120, critBase: 24.2 },
  'Varka': { erTarget: 110, critBase: 5 },
  'Vesna': { erTarget: 120, critBase: 24.2 },
  'Zibai': { erTarget: 110, critBase: 5 },
};

// Short notes shown in “How scoring works”, carried over from the v1 boards.
const notes = {
  "Raiden Shogun": "This board evaluates Burst DPS, not Hyperbloom. ER and ATK% Sands both qualify; Electro DMG Bonus is preferred on Goblet.",
  "Furina": "HP%, CRIT, and ER support Furina’s off-field damage and Burst uptime. HP% and ER Sands are viable; Hydro DMG Bonus is an alternative Goblet.",
  "Escoffier": "This board is for Freeze off-field damage. ATK%, CRIT and ER count; ATK% is a viable alternative on Goblet or Circlet.",
  "Hu Tao": "This board evaluates Vaporize Hu Tao. HP% and EM Sands both qualify, with a Pyro DMG Goblet and CRIT Circlet preferred.",
  'Venti Support': 'Venti Support requires at least four equipped pieces of Viridescent Venerer. The set requirement determines eligibility.',
  Arlecchino: 'This is one shared ranking, regardless of equipped weapon. EM counts for Vaporize. A Pyro Goblet is preferred; an ATK% Goblet gets partial credit.',
  Durin: 'This ranking evaluates Durin as White Support. ATK% and Energy Recharge count; EM does not.',
  Columbina: 'The default off-field mode values Energy Recharge more strongly. A qualifying 4-piece support set places the build here; mixed builds can qualify for both modes.',
  'Columbina DPS': 'This mode evaluates on-field Lunar damage. Four pieces of Night of the Sky’s Unveiling place the build here; mixed builds can qualify for both modes.',
  Mualani: 'This Vaporize ranking prioritizes offensive rolls. Energy Recharge does not score.',
  'Cryo Traveler': 'This Stellar-Conduct ranking combines Aether and Lumine in their Cryo form only. ATK% or EM on Sands and Goblet, and CRIT on Circlet. Cryo DMG Bonus does not score.',
  'Cryo Traveler Support': 'This off-field mode prioritizes Burst uptime. The 4-piece support sets belong here; suitable mixed sets can qualify for both modes.',
  Cyno: 'This category is Stellar-Conduct only. ATK% is preferred on Sands and Goblet, CRIT on Circlet. EM is an alternative, and ER substats count. Electro DMG Bonus does not score.',
  Neuvillette: 'Charged Attack DPS favors HP% Sands, Hydro DMG Bonus Goblet, and CRIT Circlet. HP% Goblet and Circlet are close alternatives. ATK does not score.',
  'Kamisato Ayaka': 'Freeze favors ATK% Sands, Cryo DMG Bonus Goblet, and CRIT DMG Circlet. CRIT Rate and CRIT DMG substats have equal weight until the CRIT Rate cap. Ayaka’s Freeze RV uses 5% base CRIT Rate and 15 percentage points from assumed Cryo Resonance to check that cap. Only up to 80% CRIT Rate from artifacts can count. A separate Cryo Resonance bonus adds RV. Weapon CRIT Rate and Blizzard Strayer are excluded.',
  Wriothesley: 'Stellar-Conduct: ATK% or EM on Sands or Goblet, and CRIT on Circlet. One EM main stat gets 95% credit. If both Sands and Goblet have EM, each gets 47.5%. Cryo DMG Bonus and ER do not score.',
  'Yae Miko Stellar-Conduct': 'Stellar-Conduct: ATK% or EM on Sands or Goblet, and CRIT on Circlet. One EM main stat gets 95% credit. If both Sands and Goblet have EM, each gets 47.5%. Electro DMG Bonus and ER do not score.',
  'Nahida Off-field': 'EM is preferred on Sands, Goblet, and Circlet. Dendro DMG Bonus Goblets and CRIT Circlets are close alternatives.',
  Klee: 'ATK% Sands and Pyro DMG Bonus Goblets are preferred. ATK% Goblets are an alternative. ER Sands receive partial credit.',
};

const keys = Object.keys(rankingProfiles);
export const slug = text => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function split(key, profile) {
  const parent = keys.filter(other => other !== key && key.startsWith(other + ' ')).sort((a, b) => b.length - a.length)[0];
  return parent ? { character: parent, mode: key.slice(parent.length + 1) } : { character: key, mode: profile.mode || profile.role || 'Standard' };
}

export function convertV1Profile(key, v1) {
  const weights = Object.fromEntries(Object.entries(v1.weights ?? {}).map(([stat, w]) => [statName(stat), w]));
  const mains = Object.fromEntries(['Sands', 'Goblet', 'Circlet'].map(slot => [slot,
    Object.fromEntries((v1.slots?.[slot] ?? []).map(([stat, factor]) => [statName(stat, /%$/.test(stat)), factor]))]));
  const tuned = tuning[key];
  const { character, mode } = split(key, v1);
  return {
    key, slug: slug(key), character, mode, role: v1.role ?? '', status: 'active', review: !tuned,
    profile: {
      weights, mains, offMainFactor: 0.6,
      erTarget: tuned?.erTarget ?? 130, critBase: tuned?.critBase ?? 5, critCap: 100, sets: [],
      explainer: [notes[key], tuned?.note].filter(Boolean).join(' '),
    },
  };
}

export const defaultRankingProfiles = keys.map(key => convertV1Profile(key, rankingProfiles[key]))
  .sort((a, b) => a.character.localeCompare(b.character) || a.mode.localeCompare(b.mode));
