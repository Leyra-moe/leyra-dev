import { rvDisplayPoints, rvDisplayScore } from './rv-display.mjs?v=20261204.leyra-dev-rv-cap99';
import { escapeText as e } from './views.mjs?v=20261206.directory-achievements-live';

const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits:2 });
const points = value => number.format(value);
const displayPoints = value => points(rvDisplayPoints(value));

function improvement(slots, role, isKazuha) {
  const target = slots.reduce((best, slot) => {
    const gap = slot.maxPoints-slot.mainPoints-slot.subPoints;
    return gap > best.gap ? { slot, gap } : best;
  }, { gap:0.005 }).slot;
  if (!target) return '';
  const { slot } = target;
  if (!target.equipped) return `Equip a ${slot} with substats that contribute to this build’s RV score.`;
  if (!target.mainWeight && ['Sands','Goblet','Circlet'].includes(slot) && target.mainStat) {
    const stat = target.mainStat.replace(/ [\d.]+%?$/, '');
    return `This ${slot}’s ${stat} main stat doesn’t contribute to ${isKazuha ? 'Kazuha’s support score' : `the ${role} score`}.`;
  }
  if (target.mainMaxPoints-target.mainPoints >= 1) return `Level this ${slot} to gain more points from its ${target.mainStat.replace(/ [\d.]+%?$/, '')} main stat.`;
  const preferred=target.eligibleSubstats?.slice(0,2).join(' or ');
  return `Look for more ${preferred || 'useful substat'} rolls on this ${slot}.`;
}
export function artifactAnalysisMarkup(analysis) {
  if (!Number.isFinite(analysis?.score) || !Array.isArray(analysis.slots)) return '<p>RV analysis is unavailable for this build.</p>';
  const hint = improvement(analysis.slots, analysis.role, analysis.mainstatMaxPoints === 40);
  return `<header class="artifact-analysis-heading"><div><strong>${e(analysis.role)}</strong><small>${e(analysis.teamType)}</small></div>
    <div><strong>${points(rvDisplayScore(analysis.score))} RV</strong>${analysis.resonanceBonusPoints > 0 ? `<small>Includes +${displayPoints(analysis.resonanceBonusPoints)} RV from Cryo Resonance</small>` : ''}${analysis.setBonusPoints > 0 ? `<small>Includes +${points(analysis.setBonusPoints)} RV for active artifact sets</small>` : ''}</div></header>
    ${analysis.role === 'On-field DPS' && analysis.teamType === 'Freeze' ? '<p>For Ayaka Freeze, artifact CRIT Rate above 80% does not contribute to RV (5% base + 15 percentage points from Cryo Resonance). The resonance bonus is separate from the artifacts below. Weapon bonuses and stats granted by set effects are excluded.</p>' : ''}
    ${hint ? `<p class="artifact-analysis-hint"><strong>Best improvement</strong> ${e(hint)}</p>` : ''}
    <div class="artifact-analysis-grid">${analysis.slots.map(slot => `<article>
      <h3>${e(slot.slot)} <small>${displayPoints(slot.mainPoints+slot.subPoints)} RV</small></h3>
      ${slot.equipped ? `<dl><div><dt>${e(slot.mainStat || 'Main stat unavailable')}</dt><dd>${displayPoints(slot.mainPoints)} pts</dd></div>
        ${slot.substats.map(stat=>`<div><dt>${e(stat.name)} ${e(stat.value)}</dt><dd title="${points(stat.weight*100)}% weight">${displayPoints(stat.points)} pts</dd></div>`).join('')}</dl>`
        : '<p>No artifact equipped.</p>'}
    </article>`).join('')}</div>`;
}

export function connectArtifactAnalyzer(root, request, active) {
  const panel = root.querySelector('[data-artifact-analysis]');
  if (!panel) return;
  const target = panel.querySelector('[data-analysis-content]');
  let loaded = false, pending = false;
  panel.addEventListener('toggle', async () => {
    if (!panel.open || loaded || pending) return;
    pending = true;
    target.textContent = 'Loading artifact analysis…';
    try {
      const { analysis } = await request();
      if (!active() || !panel.isConnected) return;
      target.innerHTML = artifactAnalysisMarkup(analysis);
      loaded = true;
    } catch {
      if (active() && panel.isConnected) target.textContent = 'Artifact analysis could not load. Close and reopen to retry.';
    } finally { pending = false; }
  });
}
