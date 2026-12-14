import { uidRegion } from './regions.mjs';
const profileId = /^p-[0-9a-f]{32}$/;
export function linkedShowcaseRoute(accounts, { requirePublished = false } = {}) {
  const available = (Array.isArray(accounts) ? accounts : []).filter(row =>
    row && !row.removed && !row.banned && row.published !== false &&
    (!requirePublished || row.published === true) &&
    (uidRegion(row.uid) || profileId.test(row.id ?? '')));
  const selected = available.find(row => row.primary === true) ?? available[0];
  return selected ? '#players/' + (uidRegion(selected.uid) ? selected.uid : selected.id) : '';
}
export function legacyShowcaseRoute(profile) {
  return profile?.public === true && profile.showAccounts === true
    ? linkedShowcaseRoute(profile.accounts) || '#players' : '#players';
}
