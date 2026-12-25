import { normalizeProfile } from './scoring-v2.mjs?v=20261206.scoring-v2';
import { rankingStatColumns, rowStat } from './build-score.mjs?v=20261225.build-comparison';
import { buildCV, totalArtifactCV } from './cv.mjs?v=20261204.leyra-dev-total-cv-colors';
import { cardText, statGlyph } from './personal-card.mjs?v=20261225.build-comparison';

// Compares one build with the average of the best builds on its leaderboard. Values only: no weapons, sets or constellations.
export const minimumBuilds = 10;
const pageSize = 20;
const counted = 0.35;
const critValue = 'Crit Value';
const percent = stat => /DMG Bonus$|Energy Recharge|CRIT /.test(stat);
const title = stat => stat === 'HP' ? 'Max HP' : stat;

// The best 1 %, but never fewer than ten builds, so one unusual build cannot set the average.
export function referenceSize(total) {
  const share = Math.ceil(total / 100);
  return share >= minimumBuilds && share <= pageSize ? { count: share, label: 'Top 1%' }
    : { count: total > pageSize * 100 ? pageSize : minimumBuilds, label: 'Top ' + (total > pageSize * 100 ? pageSize : minimumBuilds) };
}

export function comparedStats(profile) {
  if (!profile) return [];
  const p = normalizeProfile(profile);
  const total = stat => stat.replace(/%$/, '');
  const stats = [];
  const add = stat => { if (stat && !stats.includes(stat)) stats.push(stat); };
  for (const [stat, weight] of Object.entries(p.weights).sort((a, b) => b[1] - a[1])) if (weight >= counted) add(total(stat));
  const bonus = rankingStatColumns(profile).find(stat => / DMG Bonus$/.test(stat));
  if (p.mains.Goblet?.[bonus] >= 1) add(bonus);
  const crit = stats.includes('CRIT Rate') && stats.includes('CRIT DMG');
  // Two values make no shape. Pure Elemental Mastery boards also show these.
  if (!crit) for (const stat of ['ATK', 'CRIT Rate', 'CRIT DMG']) if (stats.length < 5) add(stat);
  const order = ['CRIT DMG', 'CRIT Rate', 'HP', 'ATK', 'DEF', 'Elemental Mastery'];
  const place = stat => { const i = order.indexOf(stat); return i < 0 ? stat === 'Energy Recharge' ? 7 : 6 : i; };
  stats.sort((a, b) => place(a) - place(b));
  return crit ? [...stats, critValue] : stats;
}

const valueOf = (row, stat, cv) => stat === critValue ? cv : rowStat(row, stat);
export function compareBuild(build, board, rows, total = rows?.length ?? 0) {
  if (!Array.isArray(rows) || rows.length < minimumBuilds || total < minimumBuilds) return null;
  const { count, label } = referenceSize(total);
  const best = rows.slice(0, count);
  // The board states whether its Crit Value contains main stats; the build is counted the same way.
  const cv = best.some(row => row.cvIncludesMain) ? totalArtifactCV(build) : buildCV(build);
  const stats = comparedStats(board?.profile).map(stat => {
    const values = best.map(row => valueOf(row, stat, row.cv)).filter(Number.isFinite);
    const own = valueOf(build, stat, cv);
    if (!Number.isFinite(own) || values.length < minimumBuilds) return null;
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    return average > 0 ? { stat, own, average, ratio: own / average, difference: Math.round((own / average - 1) * 100) } : null;
  }).filter(Boolean);
  return stats.length >= 3 ? { label, stats } : null;
}

// Dev has no ranked builds. These rows only show the layout and are always labelled as example data.
export function exampleRows(build, board) {
  const factors = { 'CRIT DMG': .98, 'CRIT Rate': 1.03, HP: .92, ATK: .94, DEF: .95, 'Elemental Mastery': 1.12, 'Energy Recharge': 1.24, [critValue]: 1.18 };
  const cv = totalArtifactCV(build);
  const stats = comparedStats(board?.profile);
  return Array.from({ length: minimumBuilds }, () => ({ cvIncludesMain: true, cv: Number.isFinite(cv) ? cv * factors[critValue] : null,
    stats: stats.filter(stat => stat !== critValue).map(stat => {
      const own = rowStat(build, stat);
      return [stat, own === null ? null : (own || (percent(stat) ? 46.6 : 100)) * (factors[stat] ?? 1.05)];
    }).filter(([, value]) => value !== null) }));
}

const show = (stat, value) => stat === critValue ? value.toFixed(1) : percent(stat) ? value.toFixed(1) + '%' : Math.round(value).toLocaleString('en-GB');
const change = difference => `<em class="${difference > 0 ? 'is-above' : difference < 0 ? 'is-below' : ''}">${difference > 0 ? '+' : difference < 0 ? '−' : '±'}${Math.abs(difference)}%</em>`;
const glyph = stat => stat === critValue ? '<b class="build-compare-cv" aria-hidden="true">CV</b>' : statGlyph(stat);
const radius = 130, limit = 1.25;
const point = (index, count, distance) => {
  const angle = -Math.PI / 2 + index * 2 * Math.PI / count;
  return [Math.cos(angle) * distance, Math.sin(angle) * distance];
};
const numbers = values => values.map(value => value.toFixed(1)).join(',');

export function comparisonRadar(stats, label) {
  const count = stats.length;
  const reach = ratio => radius * Math.min(limit, Math.max(0, ratio)) / limit;
  const shape = ratio => stats.map((row, i) => numbers(point(i, count, reach(ratio(row))))).join(' ');
  const names = stats.map(({ stat }, i) => {
    const [x, y] = point(i, count, radius + 18);
    const side = Math.cos(-Math.PI / 2 + i * 2 * Math.PI / count);
    const anchor = Math.abs(side) < .1 ? 'middle' : side > 0 ? 'start' : 'end';
    return `<text x="${x.toFixed(1)}" y="${(y + (Math.abs(side) < .1 ? y < 0 ? 0 : 10 : 5)).toFixed(1)}" text-anchor="${anchor}">${cardText(title(stat).replace(' DMG Bonus', ' DMG'))}</text>`;
  }).join('');
  return `<svg class="build-compare-radar" viewBox="-290 -166 580 332" role="img" aria-label="${cardText(`This build compared with the ${label} average: ` + stats.map(row => `${title(row.stat)} ${row.difference > 0 ? '+' : ''}${row.difference}%`).join(', '))}">
    ${[.33, .66, 1].map(step => `<circle class="build-compare-ring" r="${(radius * step).toFixed(1)}"/>`).join('')}
    ${stats.map((row, i) => { const [x, y] = point(i, count, radius); return `<line class="build-compare-ring" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('')}
    <polygon class="build-compare-top" points="${shape(() => 1)}"/><polygon class="build-compare-own" points="${shape(row => row.ratio)}"/>
    ${stats.map((row, i) => { const [x, y] = point(i, count, reach(row.ratio)); return `<circle class="build-compare-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6"/>`; }).join('')}${names}</svg>`;
}

export function comparisonMarkup(result, { element = '', open = false, example = false } = {}) {
  const { stats, label } = result;
  const sorted = [...stats].sort((a, b) => b.difference - a.difference);
  const best = sorted[0], gap = sorted.at(-1);
  const highlight = (text, row) => `<span>${text} <b>${cardText(title(row.stat))}</b> ${change(row.difference)}</span>`;
  return `<details class="build-compare" data-element="${cardText(String(element).toLowerCase())}"${open ? ' open' : ''}>
    <summary><span class="build-compare-title">Compared to the top players${example ? '<small>Example data</small>' : ''}</span>
      <span class="build-compare-short">${highlight('Best', best)}${gap.difference < 0 && gap !== best ? highlight('Biggest gap', gap) : ''}</span>
      <svg class="build-compare-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
    <div class="build-compare-body">${comparisonRadar(stats, label)}
      <table class="build-compare-table"><thead><tr><th scope="col"><span class="sr-only">Stat</span></th><th scope="col" class="is-own"><span class="build-compare-wide">This </span>build</th><th scope="col" class="is-top">${label}<span class="build-compare-wide"> average</span></th><th scope="col"><span class="sr-only">Difference</span></th></tr></thead>
      <tbody>${stats.map(row => `<tr><th scope="row"><span>${glyph(row.stat)}${cardText(title(row.stat))}</span></th><td class="is-own">${show(row.stat, row.own)}</td><td class="is-top">${show(row.stat, row.average)}</td><td>${change(row.difference)}</td></tr>`).join('')}</tbody></table>
    </div></details>`;
}

const openKey = 'leyra.build-comparison.open';
export function connectComparison(host) {
  const panel = host.querySelector('.build-compare');
  panel?.addEventListener('toggle', () => { try { localStorage.setItem(openKey, panel.open ? '1' : '0'); } catch { /* Optional. */ } });
}
export function comparisonOpen() { try { return localStorage.getItem(openKey) === '1'; } catch { return false; } }
