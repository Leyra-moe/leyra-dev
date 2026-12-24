// Individual artifact ratings use substat CV, in percentage points.
export const slots = ['Flower','Plume','Sands','Goblet','Circlet'];
export function artifactCV(artifact) {
  if (!Array.isArray(artifact?.substats)) return null;
  let cv = 0;
  const seen = new Set();
  for (const entry of artifact.substats) {
    if (!Array.isArray(entry) || typeof entry[0] !== 'string' || entry.length < 2) return null;
    const [label, raw] = entry;
    const key = String(label).toUpperCase().replace(/[^A-Z]/g,'');
    const weight = key === 'CRITRATE' ? 2 : key === 'CRITDMG' || key === 'CRITDAMAGE' ? 1 : 0;
    if (!weight) continue;
    if (seen.has(weight)) return null;
    seen.add(weight);
    const value = Number(String(raw).trim().replace(/%$/, ''));
    if (!Number.isFinite(value) || value < 0 || raw == null || String(raw).trim() === '') return null;
    cv += weight * value;
  }
  return Math.round(cv * 10) / 10;
}
// Crit circlets cannot roll both crit substats. Use a separate scale without changing the displayed CV.
export function artifactRating(cv, mainStat, slot) {
  if (cv == null) return '—';
  const critCirclet = slot === 'Circlet' && /^CRIT\s+(?:Rate|DMG|Damage)\s+\d+(?:\.\d+)?\s*%$/i.test(String(mainStat ?? '').trim());
  const [godlike, elite, excellent, good, average] = critCirclet ? [36, 31, 27, 21, 12] : [48, 40, 35, 28, 18];
  return cv >= godlike ? 'Godlike' : cv >= elite ? 'Elite' : cv >= excellent ? 'Excellent' : cv >= good ? 'Good' : cv >= average ? 'Average' : 'Poor';
}
export function buildCV(build) {
  const values = slots.map(slot => artifactCV(build?.artifacts?.[slot]));
  return values.some(value => value === null) ? null : Math.round(values.reduce((a,b)=>a+b,0)*10)/10;
}
export function totalArtifactCV(build) {
  const substatCV = buildCV(build);
  if (substatCV === null) return null;
  let total = substatCV;
  for (const slot of slots) {
    const mainStat = build.artifacts[slot].mainStat;
    if (typeof mainStat !== 'string' || !mainStat.trim()) return null;
    const crit = mainStat.trim().match(/^CRIT (Rate|DMG|Damage) (\d+(?:\.\d+)?)\s*%$/i);
    if (crit) total += Number(crit[2]) * (crit[1].toLowerCase() === 'rate' ? 2 : 1);
  }
  return Math.round(total * 10) / 10;
}
// Build Card total includes Crit main stats by design; this is display-only.
export function totalCVRating(cv) {
  if (!Number.isFinite(cv)) return 'unrated';
  return cv >= 250 ? 'ruby' : cv >= 230 ? 'bright-gold' : cv >= 210 ? 'gold' : cv >= 185 ? 'purple' : cv >= 155 ? 'blue' : 'unrated';
}

export function rankBuilds(builds) {
  const ranked = builds.map(build => ({ build, cv: buildCV(build) }))
    .filter(row => row.cv !== null).sort((a, b) => b.cv - a.cv);
  let rank = 0;
  return ranked.map((row, index) => {
    if (row.cv !== ranked[index - 1]?.cv) rank = index + 1;
    return { ...row, rank };
  });
}

