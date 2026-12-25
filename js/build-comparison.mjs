import { normalizeProfile } from './scoring-v2.mjs?v=20261206.scoring-v2';
import { rankingStatColumns, rowStat } from './build-score.mjs?v=20261225.card-badge';
import { buildCV, totalArtifactCV } from './cv.mjs?v=20261204.leyra-dev-total-cv-colors';
import { cardText, statGlyph } from './personal-card.mjs?v=20261225.card-badge';

// Compares one build with the average of the best builds on its leaderboard. Values only: no weapons, sets or constellations.
export const minimumBuilds = 10;
const pageSize = 20;
const counted = 0.35;
const critValue = 'Crit Value';
const percent = stat => /DMG Bonus$|Energy Recharge|CRIT /.test(stat);
const title = stat => stat === 'HP' ? 'Max HP' : stat;

// The best 1 %. Below 1,000 builds that would be only a few players, so the ten best count there.
const maximumBuilds = 100;
export function referenceSize(total) {
  const share = Math.ceil(total / 100);
  if (share < minimumBuilds) return { count: minimumBuilds, label: 'Top ' + minimumBuilds };
  return share > maximumBuilds ? { count: maximumBuilds, label: 'Top ' + maximumBuilds } : { count: share, label: 'Top 1%' };
}
// The first page holds 20 builds; larger boards need more pages for their best 1 %.
export async function referenceRows({ rows, total }, readPage) {
  const { count } = referenceSize(total);
  if (!Array.isArray(rows) || rows.length < pageSize || count <= pageSize) return rows;
  const offsets = Array.from({ length: Math.ceil(count / pageSize) - 1 }, (_, i) => (i + 1) * pageSize);
  const pages = await Promise.all(offsets.map(readPage)).catch(() => []);
  return [...rows, ...pages.flatMap(page => page?.rows ?? [])];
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
  // Without every row of the best 1 % the ten best are compared, and labelled as such.
  const wanted = referenceSize(total);
  const { count, label } = rows.length < wanted.count ? referenceSize(minimumBuilds) : wanted;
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
    return `<text data-stat="${i}" x="${x.toFixed(1)}" y="${(y + (Math.abs(side) < .1 ? y < 0 ? 0 : 10 : 5)).toFixed(1)}" text-anchor="${anchor}">${cardText(title(stat).replace(' DMG Bonus', ' DMG'))}</text>`;
  }).join('');
  return `<svg class="build-compare-radar" viewBox="-290 -166 580 332" role="img" aria-label="${cardText(`This build compared with the ${label} average: ` + stats.map(row => `${title(row.stat)} ${row.difference > 0 ? '+' : ''}${row.difference}%`).join(', '))}">
    ${[.33, .66, 1].map(step => `<circle class="build-compare-ring" r="${(radius * step).toFixed(1)}"/>`).join('')}
    ${stats.map((row, i) => { const [x, y] = point(i, count, radius); return `<line class="build-compare-ring" data-stat="${i}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('')}
    <polygon class="build-compare-top" points="${shape(() => 1)}"/><polygon class="build-compare-own" points="${shape(row => row.ratio)}"/>
    ${stats.map((row, i) => { const [x, y] = point(i, count, reach(row.ratio)); return `<circle class="build-compare-dot" data-stat="${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6"/>`; }).join('')}${names}</svg>`;
}

export function comparisonMarkup(result, { element = '', open = false, example = false } = {}) {
  const { stats, label } = result;
  return `<details class="build-compare" data-element="${cardText(String(element).toLowerCase())}"${open ? ' open' : ''}>
    <summary><span class="build-compare-title">Compared to the top players${example ? '<small>Example data</small>' : ''}</span>
      <svg class="build-compare-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
    <div class="build-compare-body"><div class="build-compare-chart">${comparisonRadar(stats, label)}
      ${stats.map((row, i) => `<div class="build-compare-tip" data-stat="${i}" aria-hidden="true" hidden><b>${cardText(title(row.stat))}</b><span class="is-own">This build<strong>${show(row.stat, row.own)}</strong></span><span class="is-top">${label} average<strong>${show(row.stat, row.average)}</strong></span><span>Difference${change(row.difference)}</span></div>`).join('')}</div>
      <table class="build-compare-table"><thead><tr><th scope="col"><span class="sr-only">Stat</span></th><th scope="col" class="is-own"><span class="build-compare-wide">This </span>build</th><th scope="col" class="is-top">${label}<span class="build-compare-wide"> average</span></th><th scope="col"><span class="sr-only">Difference</span></th></tr></thead>
      <tbody>${stats.map((row, i) => `<tr data-stat="${i}"><th scope="row"><span>${glyph(row.stat)}${cardText(title(row.stat))}</span></th><td class="is-own">${show(row.stat, row.own)}</td><td class="is-top">${show(row.stat, row.average)}</td><td>${change(row.difference)}</td></tr>`).join('')}</tbody></table>
    </div></details>`;
}

const openKey = 'leyra.build-comparison.open';
export function connectComparison(host) {
  const panel = host.querySelector('.build-compare');
  panel?.addEventListener('toggle', () => { try { localStorage.setItem(openKey, panel.open ? '1' : '0'); } catch { /* Optional. */ } });
  const chart = panel?.querySelector('.build-compare-chart');
  if (chart) connectChart(panel, chart, chart.querySelector('svg'));
}
// The point closest to the pointer, or -1 when none is within reach.
export function nearestPoint(x, y, points, reach) {
  let nearest = -1, distance = reach;
  points.forEach(([px, py], index) => {
    const away = Math.hypot(x - px, y - py);
    if (away <= distance) { nearest = index; distance = away; }
  });
  return nearest;
}
// Mouse or finger on the diagram, or mouse on a table row, brings out one stat in both places.
function connectChart(panel, chart, svg) {
  const points = [...svg.querySelectorAll('.build-compare-dot')].map(dot => [Number(dot.getAttribute('cx')), Number(dot.getAttribute('cy'))]);
  let active = -1;
  const select = index => {
    if (index === active) return;
    active = index;
    for (const item of panel.querySelectorAll('[data-stat]')) item.classList.toggle('is-active', Number(item.dataset.stat) === index);
    chart.classList.toggle('has-active', index >= 0);
    for (const tip of chart.querySelectorAll('.build-compare-tip')) tip.hidden = Number(tip.dataset.stat) !== index;
    const tip = chart.querySelector('.build-compare-tip:not([hidden])');
    if (!tip) return;
    // The label opens beside the point, away from the shape, and stays within the panel.
    const box = chart.getBoundingClientRect(), dot = svg.querySelector(`.build-compare-dot[data-stat="${index}"]`).getBoundingClientRect();
    const x = dot.left + dot.width / 2 - box.left, y = dot.top + dot.height / 2 - box.top;
    const left = x < box.width / 2 - 2 ? x - tip.offsetWidth - 18 : x + 18;
    tip.style.left = Math.max(-14, Math.min(box.width + 22 - tip.offsetWidth, left)) + 'px';
    tip.style.top = Math.max(0, Math.min(box.height - tip.offsetHeight, y - tip.offsetHeight / 2)) + 'px';
  };
  const point = event => {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    // The mouse has to be on the point itself; a finger gets more room and may use the name.
    const mouse = event.pointerType === 'mouse', label = !mouse && event.target.closest?.('text[data-stat]');
    select(label ? Number(label.dataset.stat) : nearestPoint(x, y, points, mouse ? 10 : 38));
  };
  svg.addEventListener('pointermove', point);
  svg.addEventListener('pointerdown', point);
  svg.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') select(-1); });
  for (const row of panel.querySelectorAll('tr[data-stat]')) {
    row.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') select(Number(row.dataset.stat)); });
    row.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') select(-1); });
  }
  panel.addEventListener('pointerdown', event => { if (!svg.contains(event.target)) select(-1); });
}
export function comparisonOpen() { try { return localStorage.getItem(openKey) === '1'; } catch { return false; } }
