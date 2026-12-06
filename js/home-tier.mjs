import { icon } from './icons.mjs?v=20261205.achievement-checklist';

const roleDescriptions = {'Main DPS':'On-field damage','Sub-DPS':'Off-field damage',Amplifier:'Buffs & debuffs',Sustain:'Healing & shields'};
const roleIcons = {'Main DPS':'sword','Sub-DPS':'energy',Amplifier:'amplifier',Sustain:'shield'};

export function tierTeaser() {
  return `<section class="home-tier-intro" aria-labelledby="home-tier-intro-title">
    <div class="home-tier-intro-copy">
      <p class="home-eyebrow"><img src="assets/event-art/spiral-abyss-emblem.webp" alt="" width="18" height="18" draggable="false">Character rankings</p>
      <h2 id="home-tier-intro-title">Genshin Character Tier List</h2>
      <p class="home-tier-intro-description">Compare characters by role and find the right fit for your team.</p>
      <a class="home-tier-intro-cta" href="#tier-list">View full Tier List <span aria-hidden="true">→</span></a>
    </div>
    <ul class="home-tier-intro-roles" aria-label="Tier List roles">${Object.keys(roleDescriptions).map(role => `<li class="home-tier-intro-role"><span class="tier-role-icon" aria-hidden="true">${icon(roleIcons[role])}</span><div><strong>${role}</strong><small>${roleDescriptions[role]}</small></div></li>`).join('')}</ul>
  </section>`;
}
