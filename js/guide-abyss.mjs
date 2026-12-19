import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';
import { calendarTime, servers, timeLeft } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { withElements } from './guide-onslaught.mjs?v=20261219.endgame-leyra2';
import { endgameSchedule } from './event-endgame.mjs?v=20261205.reward-event-art';

const heroArt = new URL('../assets/event-art/spiral-abyss.webp', import.meta.url).href;
const abyssEmblem = new URL('../assets/event-art/spiral-abyss-emblem.webp', import.meta.url).href;
const asset = path => new URL('../assets/' + path, import.meta.url).href;
// In-game enemy icons (UI_MonsterIcon, synced to assets/abyss by the asset workflow). Enemies without a
// published icon show their initial instead of a stand-in picture.
const enemyIcons = {
  'Chimeric Winged Lion': 'abyss/UI_MonsterIcon_Chimera_Manticore.webp',
  // The Open-Eyed is archived in game as Watcher: Fallen Vigil.
  'The Open-Eyed': 'abyss/UI_MonsterIcon_Watcher_Primo_01.webp',
  'Immortal Construct': 'abyss/UI_MonsterIcon_Zharptitsa_02.webp',
  'Battle-Hardened Glacial Wolf': 'onslaught/glacial-wolf-icon.webp',
  'Primo Geovishap (Cryo)': 'abyss/UI_MonsterIcon_Drake_Primo_Rock.webp',
};
const half = (label, name) => {
  const icon = enemyIcons[name];
  return `<div class="abyss-half" data-initial="${e(name.charAt(0))}">${icon ? `<img class="abyss-enemy-icon" src="${e(asset(icon))}" alt="" width="44" height="44" loading="lazy" decoding="async">` : ''}<dt>${label}</dt><dd>${e(name)}</dd></div>`;
};
const localTime = day => day + 'T04:00';
const rotations = [
  {
    start: '2026-12-16', end: '2027-01-16', blessing: 'Glistening Moon',
    // Buffs: HoYoverse 7.2 update details, December 16 reset (news/167187).
    effect: 'Stellar-Conduct and Stellar Swirl damage builds stacks. Every six stacks triggers a True DMG shockwave, at most once every 6 seconds.',
    floor11: '+60% Cryo DMG and +60% Anemo DMG for the party.',
    first: '+75% Stellar Glimmer DMG.',
    second: '+75% Anemo DMG for the active character.',
    // Lineup checked against in-game captures from the December rotation.
    chambers: [
      [95, 'Chimeric Winged Lion', 'The Open-Eyed'],
      [98, 'Immortal Construct', 'Battle-Hardened Glacial Wolf'],
      [100, 'Battle-Hardened Chimeric Volkodlak Archer', 'Primo Geovishap (Cryo)'],
    ],
  },
  {
    start: '2027-01-16', end: '2027-02-16', blessing: 'Crowning Moon',
    // Only effects announced for January in HoYoverse 7.3 update details (news/168359).
    effect: 'When the active character is shielded, their hits can trigger a True DMG shockwave once every 3 seconds.',
    floor11: '+60% Pyro DMG and +60% Cryo DMG for the party.',
    first: '+200% Superconduct DMG and +75% Stellar-Conduct DMG.',
    second: 'Swirl grants +75% DMG to the swirled elements for 4 seconds. It cannot retrigger while active.',
  },
];

export function abyssStatus(server = 'europe', now = Date.now()) {
  const startsAt = rotation => calendarTime(localTime(rotation.start), server);
  const current = rotations.find(rotation => startsAt(rotation) <= now && now < calendarTime(localTime(rotation.end), server));
  const announced = rotations.find(rotation => rotation.blessing === 'Crowning Moon' && startsAt(rotation) > now);
  const reset = endgameSchedule([], server, now).find(mode => mode.id === 'abyss').timing.target;
  return { current, announced, reset };
}

const format = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const date = value => format.format(new Date(localTime(value) + 'Z'));
const countdown = (reset, now) => {
  const [d, h, m, s] = timeLeft(reset, now);
  return (d ? d + 'd ' : '') + [h, m, s].map((n, i) => String(n).padStart(2, '0') + 'hms'[i]).join(' ');
};

const floors = rotation => [['11', 'Floor 11', rotation.floor11], ['12·1', 'Floor 12 · First half', rotation.first], ['12·2', 'Floor 12 · Second half', rotation.second]];
const bonusList = rotation => `<dl class="abyss-bonuses">${floors(rotation).map(([mark, label, text]) => `<div><span class="abyss-floor-mark" aria-hidden="true">${mark}</span><dt>${label}</dt><dd>${withElements(text)}</dd></div>`).join('')}</dl>`;
const stars = '<span class="abyss-stars" aria-hidden="true"><i></i><i></i><i></i></span>';

export function abyssContent(server = 'europe', now = Date.now()) {
  const { current, announced, reset } = abyssStatus(server, now);
  return `<div class="abyss-rotation">
    <div class="abyss-reset endgame-timer">
      <div><p class="onslaught-kicker">Next reset · ${e((servers[server] ?? servers.europe).name)} server</p><p class="abyss-reset-time" data-abyss-countdown role="timer" aria-live="off">${countdown(reset, now)}</p></div>
      ${current ? `<p class="abyss-reset-dates">${date(current.start)} → ${date(current.end)}<small>Resets at 04:00 server time</small></p>` : '<p class="abyss-reset-dates">Resets on the 16th at 04:00 server time.</p>'}
    </div>
    ${current ? `<section class="abyss-blessing" aria-labelledby="abyss-blessing-title">
      <span class="abyss-blessing-emblem"><img src="${e(abyssEmblem)}" width="56" height="56" alt="" decoding="async"></span>
      <div><p class="onslaught-kicker">Blessing of the Abyssal Moon</p><h2 id="abyss-blessing-title">${e(current.blessing)}</h2><p>${withElements(current.effect)}</p></div>
    </section>
    <section class="abyss-section" aria-labelledby="abyss-bonuses"><h2 class="endgame-heading" id="abyss-bonuses">Ley Line Disorders</h2>
      ${bonusList(current)}
    </section>
    <section class="abyss-section" aria-labelledby="abyss-chambers"><h2 class="endgame-heading" id="abyss-chambers">Floor 12 · Chambers</h2>
      ${current.chambers ? `<ol class="abyss-chambers">${current.chambers.map(([level, first, second], i) => `<li>
        <div class="abyss-chamber-title"><h3>Chamber ${i + 1}</h3>${stars}<span>Lv. ${level}</span></div>
        <dl class="abyss-halves">${half('First half', first)}${half('Second half', second)}</dl>
      </li>`).join('')}</ol>` : '<p>The chamber lineup has not been verified yet.</p>'}
    </section>` : '<p class="abyss-section">The active rotation has not been verified yet.</p>'}
    ${announced ? `<details class="abyss-upcoming endgame-details"><summary>Next rotation · ${e(announced.blessing)} · ${date(announced.start)}</summary>
      <p>${withElements(announced.effect)}</p>
      ${bonusList(announced)}
    </details>` : ''}
  </div>`;
}

export function showAbyss(content, { back = '#guides', server = 'europe', now = Date.now } = {}) {
  let stamp = now();
  let reset = abyssStatus(server, stamp).reset;
  content.innerHTML = `<section class="guides-page endgame-page endgame-abyss" aria-labelledby="abyss-title">
    <nav class="character-detail-nav" aria-label="Guide navigation"><a class="back" href="${e(back)}">← Back to Guides</a></nav>
    <div class="endgame-hero abyss-page-hero">
      <img class="endgame-hero-art" src="${e(heroArt)}" alt="" width="780" height="360" decoding="async">
            <div class="endgame-hero-copy abyss-page-copy"><img class="endgame-emblem" src="${e(abyssEmblem)}" alt="" width="64" height="64" decoding="async"><p class="onslaught-kicker">Genshin Impact · Endgame</p>
        <h1 id="abyss-title">Spiral Abyss</h1>
        <p>Rotation buffs and encounters for the Abyssal Moon Spire.</p>
      </div>
    </div>
    <div data-abyss-body>${abyssContent(server, stamp)}</div>
  </section>`;
  const body = content.querySelector('[data-abyss-body]');
  // An enemy icon that has not been synced yet falls back to its initial.
  content.addEventListener?.('error', event => { if (event.target?.matches?.('.abyss-enemy-icon')) event.target.remove(); }, true);
  const timer = setInterval(() => {
    if (!body.isConnected) return clearInterval(timer);
    stamp = now();
    if (stamp >= reset) {
      reset = abyssStatus(server, stamp).reset;
      body.innerHTML = abyssContent(server, stamp);
    } else {
      const clock = body.querySelector('[data-abyss-countdown]');
      const value = countdown(reset, stamp);
      if (clock.textContent !== value) clock.textContent = value;
    }
  }, 1000);
  return () => clearInterval(timer);
}
