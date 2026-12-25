import { characters, roles, tiers, tierVersion, compareWithinTier } from './tier-data.mjs?v=20261223.home-tier-picks';
import { applyBoard, effectiveBoard, readTierOverrides } from './tier-overrides.mjs?v=20261225.build-comparison';

// Characters with a prepared artwork crop in assets/home/tier (face centred). Others are skipped here.
const crops = new Set(['MarionetteNew', 'Columbina', 'Ineffa', 'Mitya', 'Odette', 'Escoffier', 'Vesna', 'Vodyanitsa', 'Mavuika', 'Yae', 'Lauma', 'Wriothesley', 'Linnea', 'Nicole', 'Zibai', 'Durin', 'Sucrose', 'Nefer', 'Bennett', 'Flins']);
const shown = 4;
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// The strongest characters of the Tier List page, one per element, in its order; Console edits included.
export function topPicks() {
  const edit = readTierOverrides({ roles, tiers });
  const board = edit?.characters || edit?.removed
    ? applyBoard(characters, effectiveBoard(characters, { roles, tiers }, compareWithinTier, edit), edit.people)
    : { list:characters, compare:compareWithinTier };
  const seen = new Set(), elements = new Set();
  const ranked = tiers.flatMap(tier => board.list.filter(c => c.tier === tier).sort(board.compare))
    .filter(c => crops.has(c.asset) && !seen.has(c.name) && seen.add(c.name));
  const picks = ranked.filter(c => !elements.has(c.element) && elements.add(c.element));
  return [...picks, ...ranked.filter(c => !picks.includes(c))].slice(0, shown);
}

export function tierTeaser() {
  return `<section class="home-tier-intro" aria-labelledby="home-tier-intro-title">
    <div class="home-tier-intro-copy">
      <p class="home-eyebrow">Version ${e(tierVersion)}</p>
      <h2 id="home-tier-intro-title">Tier List</h2>
      <p class="home-tier-intro-description">Characters ranked for every role, updated each version.</p>
      <a class="home-tier-intro-cta" href="#tier-list">View full Tier List <span aria-hidden="true">→</span></a>
    </div>
    <div class="home-tier-strips">${topPicks().map(c => `<div class="home-tier-strip ranking-element--${e(c.element.toLowerCase())}"><img src="assets/home/tier/${e(c.asset)}.webp" alt="${e(c.name)}" width="520" height="520" loading="lazy" decoding="async" draggable="false"></div>`).join('')}</div>
  </section>`;
}
