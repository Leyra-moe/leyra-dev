// Homepage teaser: the top tier of the Character Tier List, drawn with the Tier List's own markup and styles.
import { gameAsset, catalogue } from './game.mjs';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';
import { characterRarity } from './tier-rarity.mjs?v=20261204.tier-rarity';

const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roleDescriptions = {'Main DPS':'On-field damage','Sub-DPS':'Off-field damage',Amplifier:'Buffs & debuffs',Sustain:'Healing & shields'};
const roleIcons = {'Main DPS':'sword','Sub-DPS':'energy',Amplifier:'amplifier',Sustain:'shield'};
const descriptions = {SS:'Meta-defining','S+':'Excellent',S:'Competitive',A:'Strong options'};
const tierClass = tier => tier.replace('+','plus').toLowerCase();
const perRole = 4;

export function tierTeaser() {
  return `<section class="home-tier-intro" aria-labelledby="home-tier-intro-title">
    <div class="home-tier-intro-copy">
      <p class="home-eyebrow"><img src="assets/event-art/spiral-abyss-emblem.webp" alt="" width="18" height="18" draggable="false">Character rankings</p>
      <h2 id="home-tier-intro-title">Genshin Character Tier List</h2>
      <p class="home-tier-intro-description">Compare characters by role and find the right fit for your team.</p>
      <a class="home-tier-intro-cta" href="#tier-list">View full Tier List <span aria-hidden="true">→</span></a>
    </div>
    <ul class="home-tier-intro-roles" aria-label="Tier List roles">${Object.keys(roleDescriptions).map(role => `<li class="home-tier-intro-role"><span class="tier-role-icon" aria-hidden="true">${icon(roleIcons[role])}</span><div><strong>${role}</strong><small>${roleDescriptions[role]}</small></div></li>`).join('')}</ul>
  </section>
  <section class="home-tier" aria-labelledby="home-tier-title">
    <header class="home-directory-head"><div>
      <p class="home-eyebrow"><img src="assets/event-art/spiral-abyss-emblem.webp" alt="" width="18" height="18" draggable="false">Tier List</p>
      <h2 id="home-tier-title">Top of the meta</h2></div>
      <a class="home-text-link" href="#tier-list">Full Tier List <span aria-hidden="true">→</span></a></header>
    <div class="tier-board home-tier-board" data-home-tier><div class="skeleton-shape home-tier-skeleton"></div></div>
  </section>`;
}

function tile(c, lookup) {
  const m = lookup.get(c.name.toLowerCase() + '|' + c.element) ?? lookup.get(c.name.toLowerCase());
  const art = m?.portrait || gameAsset('UI_AvatarIcon_' + c.asset);
  const id = m?.id?.replace(/^c-/, '');
  const label = `${c.name} · ${c.element} · C${c.constellation} · ${c.role} · ${c.tier}`;
  const content = `<span class="tier-avatar"><img src="${e(art)}" alt="" width="68" height="68" loading="lazy" referrerpolicy="no-referrer"><small class="tier-constellation">C${e(c.constellation)}</small></span><strong class="tier-character-name">${e(c.name)}</strong>`;
  const href = /^\d+(?:-\d+)?$/.test(id ?? '') ? '#characters/' + id : '#tier-list';
  return `<article class="tier-character ranking-element--${e(c.element.toLowerCase())}" data-rarity="${characterRarity(c) ?? m?.rarity ?? ''}" title="${e(label)}"><a class="tier-character-main" href="${href}" aria-label="${e(label)}">${content}</a></article>`;
}

export async function connectHomeTier(root, active) {
  const board = root.querySelector('[data-home-tier]');
  if (!board) return;
  try {
    const { characters, roles, tiers, compareWithinTier } = await import('./tier-data.mjs?v=20261205.mavuika-after-vesna');
    const lookup = new Map();
    for (const item of await catalogue().catch(() => [])) {
      lookup.set(item.name.toLowerCase(), item);
      lookup.set(item.name.toLowerCase() + '|' + item.element, item);
    }
    if (!active()) return;
    const tier = tiers.find(t => characters.some(c => c.tier === t));
    board.innerHTML = `<div class="tier-column-head"><span class="tier-column-label">Tier</span>${roles.map(r => `<div class="tier-role-heading"><span class="tier-role-icon">${icon(roleIcons[r])}</span><div><strong>${r}</strong><small>${roleDescriptions[r]}</small></div></div>`).join('')}</div>
      <section class="tier-band tier-band-${tierClass(tier)}" aria-label="${tier} tier"><div class="tier-rank"><strong>${tier}</strong><small>${descriptions[tier] ?? ''}</small></div>${roles.map(r => {
        const entries = characters.filter(c => c.tier === tier && c.role === r).sort(compareWithinTier).slice(0, perRole);
        return `<div class="tier-role-column"><h3>${icon(roleIcons[r])} ${r}</h3><div class="tier-character-grid">${entries.map(c => tile(c, lookup)).join('') || '<span class="tier-no-role">—</span>'}</div></div>`;
      }).join('')}</section>`;
  } catch {
    if (active()) root.querySelector('.home-tier').hidden = true;
  }
}
