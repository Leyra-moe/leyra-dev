import { icon } from './icons.mjs?v=20261206.release-v2';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { characters, roles, tiers, tierVersion, compareWithinTier } from './tier-data.mjs?v=20261223.home-tier-picks';
import { applyBoard, effectiveBoard, readTierOverrides } from './tier-overrides.mjs?v=20261218.not-ranked';

const roleIcons = {'Main DPS':'sword','Sub-DPS':'energy',Amplifier:'amplifier',Sustain:'shield'};
const shown = 3;
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// The first characters of the highest tier per role, in the order of the Tier List page (Console edits included).
export function topByRole() {
  const edit = readTierOverrides({ roles, tiers });
  const board = edit?.characters || edit?.removed
    ? applyBoard(characters, effectiveBoard(characters, { roles, tiers }, compareWithinTier, edit), edit.people)
    : { list:characters, compare:compareWithinTier };
  return roles.map(role => ({ role, picks:board.list.filter(c => c.role === role && c.tier === tiers[0]).sort(board.compare).slice(0, shown) }));
}

const pick = c => `<li class="home-tier-pick ranking-element--${e(c.element.toLowerCase())}">
  <span class="home-tier-portrait"><img src="${e(gameImage(gameAsset('UI_AvatarIcon_' + c.asset)))}" alt="" width="72" height="72" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer">${c.constellation > 0 ? `<small>C${c.constellation}</small>` : ''}</span>
  <span class="home-tier-name">${e(c.name)}</span>
</li>`;

export function tierTeaser() {
  return `<section class="home-tier-intro" aria-labelledby="home-tier-intro-title">
    <header class="home-tier-head">
      <div>
        <p class="home-eyebrow"><img src="assets/event-art/spiral-abyss-emblem.webp" alt="" width="18" height="18" draggable="false">Version ${e(tierVersion)}</p>
        <h2 id="home-tier-intro-title">Genshin Character Tier List</h2>
        <p class="home-tier-intro-description">Top picks from the <b class="home-tier-badge">${e(tiers[0])}</b> tier in every role.</p>
      </div>
      <div class="home-tier-links">
        <a class="home-tier-teams" href="#tier-list?view=teams">Teams</a>
        <a class="home-tier-intro-cta" href="#tier-list">View full Tier List <span aria-hidden="true">→</span></a>
      </div>
    </header>
    <div class="home-tier-roles">${topByRole().map(({ role, picks }) => `<section class="home-tier-role">
      <h3><span class="tier-role-icon" aria-hidden="true">${icon(roleIcons[role])}</span>${e(role)}</h3>
      <ul role="list">${picks.map(pick).join('')}</ul>
    </section>`).join('')}</div>
  </section>`;
}
