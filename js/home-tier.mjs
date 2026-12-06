// Homepage teaser: the top characters per role from the current Tier List.
import { gameAsset, catalogue } from './game.mjs';

const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roleLabels = {'Main DPS':'Main DPS','Sub-DPS':'Sub-DPS',Amplifier:'Support',Sustain:'Healer & Shield'};
const tierClass = tier => tier.replace('+','plus').toLowerCase();

export function tierTeaser() {
  return `<section class="home-tier" aria-labelledby="home-tier-title">
    <a class="home-tier-card" href="#tier-list">
      <div class="home-tier-copy">
        <p class="home-eyebrow"><img src="assets/event-art/spiral-abyss-emblem.webp" alt="" width="18" height="18" draggable="false">Tier List</p>
        <h2 id="home-tier-title">Who’s on top right now?</h2>
        <p data-home-tier-patch>The strongest characters in every role, reviewed each version.</p>
        <span class="home-featured-cta">Open Tier List <span aria-hidden="true">→</span></span>
      </div>
      <div class="home-tier-roles" data-home-tier>${Array.from({length:4},() => '<div class="home-tier-role skeleton-shape"></div>').join('')}</div>
    </a>
  </section>`;
}

const portrait = (character, lookup) => {
  const known = lookup.get(character.name.toLowerCase() + '|' + character.element) ?? lookup.get(character.name.toLowerCase());
  const art = known?.portrait || gameAsset('UI_AvatarIcon_' + (character.asset ?? character.name));
  const element = String(character.element ?? '').toLowerCase();
  return `<li class="home-tier-char" title="${e(character.name)} · ${e(character.tier)}">
    <span class="home-tier-avatar home-tier-avatar--${e(element)}">${art ? `<img src="${e(art)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">` : ''}
      <span class="home-tier-badge home-tier-badge--${e(tierClass(character.tier))}">${e(character.tier)}</span></span>
    <span class="home-tier-name">${e(character.name.split(' ').at(-1))}</span>
  </li>`;
};

export async function connectHomeTier(root, active) {
  const board = root.querySelector('[data-home-tier]');
  if (!board) return;
  try {
    const { characters, roles, compareWithinTier, tiers } = await import('./tier-data.mjs?v=20261205.mavuika-after-vesna');
    // Same portraits as the Tier List page; the asset name is the fallback.
    const lookup = new Map();
    for (const item of await catalogue().catch(() => [])) {
      lookup.set(item.name.toLowerCase(), item);
      lookup.set(item.name.toLowerCase() + '|' + item.element, item);
    }
    if (!active()) return;
    const rank = tier => tiers.indexOf(tier);
    board.innerHTML = roles.map(role => {
      const top = characters.filter(c => c.role === role && c.tier)
        .sort((a, b) => rank(a.tier) - rank(b.tier) || compareWithinTier(a, b)).slice(0, 3);
      return `<div class="home-tier-role"><h3>${e(roleLabels[role] ?? role)}</h3><ol role="list">${top.map(c => portrait(c, lookup)).join('')}</ol></div>`;
    }).join('');
  } catch {
    if (active()) board.hidden = true;
  }
}
