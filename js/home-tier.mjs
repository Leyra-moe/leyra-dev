import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { characters, roles, tiers, tierVersion, compareWithinTier } from './tier-data.mjs?v=20261223.home-tier-picks';
import { applyBoard, effectiveBoard, readTierOverrides } from './tier-overrides.mjs?v=20261218.not-ranked';

const rows = 3, perRow = 16;
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// The highest tiers in the order of the Tier List page, Console edits included.
// A character rated in several roles appears once, in their best tier.
export function topTiers() {
  const edit = readTierOverrides({ roles, tiers });
  const board = edit?.characters || edit?.removed
    ? applyBoard(characters, effectiveBoard(characters, { roles, tiers }, compareWithinTier, edit), edit.people)
    : { list:characters, compare:compareWithinTier };
  const seen = new Set();
  return tiers.map(tier => ({ tier, picks:board.list.filter(c => c.tier === tier).sort(board.compare)
    .filter(c => !seen.has(c.name) && seen.add(c.name)) })).filter(({ picks }) => picks.length).slice(0, rows);
}

const portrait = c => c.asset.startsWith('Player') ? 'assets/database-category/traveler.webp' : gameImage(gameAsset('UI_AvatarIcon_' + c.asset));
const pick = c => `<li class="ranking-element--${e(c.element.toLowerCase())}"><img src="${e(portrait(c))}" alt="${e(c.name)}" title="${e(c.name)}" width="64" height="64" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer"></li>`;

export function tierTeaser() {
  return `<section class="home-tier-intro" aria-labelledby="home-tier-intro-title">
    <div class="home-tier-intro-copy">
      <p class="home-eyebrow"><img src="assets/event-art/spiral-abyss-emblem.webp" alt="" width="18" height="18" draggable="false">Version ${e(tierVersion)}</p>
      <h2 id="home-tier-intro-title">Character Tier List</h2>
      <p class="home-tier-intro-description">See who is strong right now, ranked for every role.</p>
      <a class="home-tier-intro-cta" href="#tier-list">View full Tier List <span aria-hidden="true">→</span></a>
    </div>
    <div class="home-tier-rows">${topTiers().map(({ tier, picks }) => `<div class="home-tier-row" data-tier="${e(tier)}">
      <strong>${e(tier)}</strong><ul role="list" aria-label="${e(tier)} tier">${picks.slice(0, perRow).map(pick).join('')}</ul>
    </div>`).join('')}</div>
  </section>`;
}
