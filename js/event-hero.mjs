import { calendarTime, eventTiming, servers } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { mergeCalendar } from './event-calendar-feed.mjs?v=20261205.reward-event-art';
import { officialCharacterVisuals } from './official-character-art.mjs?v=20261214.website-artwork-guides';
import { guideArtPosition } from './guide-art-framing.mjs?v=20261215.guide-art-framing';
import { escapeText as e } from './views.mjs?v=20261224.profile-larger-card';

// The 5-star characters of the Character Event Wishes running now, for the page header.
// The feed only confirms Asia times. The characters are the same everywhere, so other servers
// keep a phase until its wall-clock end there; no countdown is derived from this.
export function bannerPhase(remote, server, now) {
  const running = mergeCalendar(remote).flatMap(entry => {
    if (entry.kind !== 'banner' || entry.tag !== 'Character wish') return [];
    const lead = entry.characters?.find(character => character.rarity === 5);
    if (!lead) return [];
    const timing = eventTiming(entry, server, now);
    const shift = entry.asiaOnly ? (servers.asia.offset - servers[server].offset) * 3600000 : 0;
    const start = calendarTime(entry.start, server);
    const end = calendarTime(entry.end, server) + shift;
    if (timing.state === 'upcoming' || !(now >= start && now < end)) return [];
    return [{ lead, start, end }];
  });
  // Around a phase change both phases can overlap for a few hours: the older one stays until it ends.
  const first = Math.min(...running.map(item => item.start));
  const phase = running.filter(item => item.start === first);
  const seen = new Set();
  return {
    leads: phase.map(item => item.lead).filter(({ id, name }) => !seen.has(id || name) && seen.add(id || name)).slice(0, 3),
    until: Math.min(...phase.map(item => item.end)),
  };
}

const panel = lead => {
  const { art } = officialCharacterVisuals(lead.id);
  const source = art || lead.icon;
  return source ? `<span class="event-hero-character${art ? '' : ' is-portrait'}"${guideArtPosition(lead.id)}><img src="${e(source)}" alt="" decoding="async" draggable="false" referrerpolicy="no-referrer"></span>` : '';
};
const names = leads => leads.map(({ name }) => e(name)).join(', ').replace(/, ([^,]*)$/, ' &amp; $1');

export const eventHero = ({ summary = '', server }) => `<header class="event-hero" data-event-hero>
    <div class="event-hero-art" aria-hidden="true"></div>
    <div class="event-hero-copy">
      <p class="gold-label">Teyvat Calendar</p>
      <h1>Events &amp; Banners</h1>
      <p class="event-hero-banner" hidden><img src="assets/event-art/hero-fate.webp" alt="" width="28" height="28" draggable="false"><span class="sr-only">Current Event Wishes: </span><strong></strong></p>
      <ul class="calendar-summary" data-calendar-summary aria-live="polite">${summary}</ul>
      <label class="calendar-server calendar-server--inline"><span>Game server</span> ${server}</label>
    </div>
  </header>`;

// Redraws only when the characters change, so a new phase swaps in without a page reload.
export function paintEventHero(hero, leads) {
  const key = leads.map(({ id, name }) => id || name).join();
  if (hero.dataset.leads === key) return;
  hero.dataset.leads = key;
  hero.classList.toggle('has-art', leads.length > 0);
  const art = hero.querySelector('.event-hero-art');
  art.innerHTML = leads.map(panel).join('');
  for (const image of art.querySelectorAll('img')) image.addEventListener('error', () => image.parentElement.remove(), { once: true });
  const line = hero.querySelector('.event-hero-banner');
  line.hidden = !leads.length;
  line.querySelector('strong').innerHTML = names(leads);
}
