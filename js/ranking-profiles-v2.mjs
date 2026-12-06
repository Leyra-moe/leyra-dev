// Starting profiles for scoring v2, derived from the v1 explainer data.
// Production keeps these in the ranking_profiles table; this file seeds it and
// powers the Dev Console editor. `review: true` marks values to check by hand.
import { rankingProfiles } from './ranking-profile-data.mjs?v=20261205.yelan-leaderboard';
import { statName } from './scoring-v2.mjs?v=20261206.leaderboard-editor';

// ER target (incl. 100 % base) and CRIT Rate without artifacts (5 % + ascension/passives).
const tuning = {
  'Yelan': { erTarget: 170, critBase: 24.2 },
  'Arlecchino': { erTarget: 110, critBase: 5 },
  'Kaedehara Kazuha': { erTarget: 160, critBase: 5 },
  'Kamisato Ayaka': { erTarget: 130, critBase: 60, note: 'Freeze: Cryo-Resonanz +15 %, Blizzard Strayer +40 %.' },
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
};

const keys = Object.keys(rankingProfiles);
const slug = text => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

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
    slug: slug(key), character, mode, role: v1.role ?? '', status: 'active', review: !tuned,
    profile: {
      weights, mains, offMainFactor: 0.6,
      erTarget: tuned?.erTarget ?? 130, critBase: tuned?.critBase ?? 5, critCap: 100, sets: [],
      explainer: tuned?.note ?? '',
    },
  };
}

export const defaultRankingProfiles = keys.map(key => convertV1Profile(key, rankingProfiles[key]))
  .sort((a, b) => a.character.localeCompare(b.character) || a.mode.localeCompare(b.mode));
