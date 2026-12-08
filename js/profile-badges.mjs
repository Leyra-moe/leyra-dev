import { icon } from './icons.mjs?v=20261205.achievement-checklist';

export const badgeTones = Object.freeze(['purple','blue','gold','green']);
export const badgeIcons = Object.freeze(['star','heart','trophy','spark']);
const reserved = new Set(['owner','developer','admin','moderator','supporter','beta','member','verified','staff']);
const safeLabel = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{0,28}[\p{L}\p{N}]$/u;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const colors = Object.freeze({purple:'#d8c4ff',blue:'#aee2fc',gold:'#f0d79a',green:'#ade5bc'});

export function readBadge(row) {
  if (!row || typeof row.label !== 'string' || !safeLabel.test(row.label) || reserved.has(row.label.toLowerCase()) ||
      !badgeTones.includes(row.tone) || !badgeIcons.includes(row.icon)) return null;
  return {label:row.label,tone:row.tone,icon:row.icon};
}

export function badgeCreateData({label,tone,icon,minYears} = {}) {
  const badge = readBadge({label: typeof label==='string' ? label.trim() : label,tone,icon});
  if (!badge) throw new Error('Use a unique 2–30 character name, a listed color and icon. Staff and membership names are reserved.');
  if (minYears !== null && !(Number.isInteger(minYears) && minYears >= 1 && minYears <= 10)) {
    throw new Error('Choose 1–10 whole years for an account anniversary, or choose Manual.');
  }
  return {...badge,minYears};
}

export function badgeAssignmentData({id,account} = {}) {
  const username = typeof account==='string' ? account.trim().toLowerCase() : '';
  if (typeof id !== 'string' || !uuid.test(id) || !/^[a-z0-9][a-z0-9_.-]{2,23}$/.test(username)) {
    throw new Error('Choose a manual badge and enter the exact Leyra username.');
  }
  return {id,account:username};
}

export function publicProfileBadges(rows) {
  if (!Array.isArray(rows)) return '';
  return rows.slice(0,24).map(readBadge).filter(Boolean).map(badge => {
    const color = colors[badge.tone];
    // Interpolation only uses a strictly validated plain label and constant color/icon values.
    return `<span class="leyra-profile-chip leyra-custom-badge" style="color:${color};border-color:${color}66;background:${color}1a">${icon(badge.icon,12)}${badge.label}</span>`;
  }).join('');
}
