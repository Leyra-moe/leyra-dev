import { wishItemDetails } from './wish-item-identity.mjs?v=20261208.wish-names';

// 5★ characters of the Standard Wish "Wanderlust Invocation" and the version that added each.
// Sources: HoYoverse notice "Standard Wish Wanderlust Invocation Now Available" (1.0),
// Version 3.0 / 3.5 / 5.4 update details ("will be available in the standard wish in the next Version"),
// checked against the Version 7.1 "Across the Frozen Wilds, Honing One's Edge" standard 5★ selector.
// `since` is the release date of the version that added the character.
export const standardFiveStars = Object.freeze([
  { id:'10000003', name:'Jean', version:'1.0', since:'2020-09-28' },
  { id:'10000016', name:'Diluc', version:'1.0', since:'2020-09-28' },
  { id:'10000041', name:'Mona', version:'1.0', since:'2020-09-28' },
  { id:'10000042', name:'Keqing', version:'1.0', since:'2020-09-28' },
  { id:'10000035', name:'Qiqi', version:'1.0', since:'2020-09-28' },
  { id:'10000069', name:'Tighnari', version:'3.1', since:'2022-09-28' },
  { id:'10000079', name:'Dehya', version:'3.6', since:'2023-04-12' },
  { id:'10000109', name:'Yumemizuki Mizuki', version:'5.5', since:'2025-03-26' },
]);
// Version updates go live the evening before on the America server (UTC-5), so pulls are compared
// from the day before release. None of these characters was on an event banner in that window.
const dayBefore = date => new Date(Date.parse(date + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const standardById = new Map(standardFiveStars.map(entry => [entry.id, { ...entry, from:dayBefore(entry.since) }]));

// Only the Character Event Wish uses the 50:50 that this module classifies.
export const fiftyFiftyBanner = '301';

export function isStandardFiveStar(wish) {
  const entry = standardById.get(String(wishItemDetails(wish)?.id ?? wish?.itemId ?? ''));
  return Boolean(entry && typeof wish?.time === 'string' && wish.time.slice(0, 10) >= entry.from);
}

// Walks Character Event pulls oldest first. Returns pull id -> 'won' | 'lost' | 'guaranteed'.
// A 5★ that cannot be identified gets no result and makes the next featured 5★ unknown too.
// The first recorded 5★ is treated as a fresh 50:50 because older history is not known.
export function fiftyFiftyResults(pulls) {
  const results = new Map();
  let guaranteed = false;
  for (const wish of pulls) {
    if (wish.rank !== 5) continue;
    const known = wishItemDetails(wish);
    if (!known) { guaranteed = null; continue; }
    if (isStandardFiveStar(wish)) {
      // A guarantee never gives a standard 5★, so this is always a lost 50:50.
      results.set(wish.id, 'lost');
      guaranteed = true;
      continue;
    }
    if (guaranteed !== null) results.set(wish.id, guaranteed ? 'guaranteed' : 'won');
    guaranteed = false;
  }
  return results;
}

export function fiftyFiftySummary(results) {
  let won = 0, lost = 0, guaranteed = 0;
  for (const value of results.values()) {
    if (value === 'won') won++;
    else if (value === 'lost') lost++;
    else if (value === 'guaranteed') guaranteed++;
  }
  return { won, lost, guaranteed, played: won + lost };
}
