import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';

import { calendarTime, eventTiming, servers, timeLeft } from './event-calendar-data.mjs?v=20261205.reward-event-art';

export const onslaughtRotation = {
  version: '7.3',
  start: '2026-12-23T10:00',
  end: '2027-01-26T03:59',
  outbreakEnd: '2027-01-02T03:59',
  bosses: [
    {
      id: 'shellspinner', tone: 'amber', name: 'Chimeric Shellspinner', title: 'Immutable Chitin',
      menacingHp: 10281600, hp: [12780284, 37738913],
      advantages: ['Cryo damage', 'Stellar Glimmer', 'High-frequency hits'],
      disadvantage: 'Low-frequency damage',
      previewNotes: ['All RES: 130% at the start, then 80% after the first Rage threshold.', 'While exposed: −30% Cryo RES and 10% other RES.'],
      mechanics: [
        ['Hardened shell', 'The boss starts with very high resistance. Hits build Rage, with Cryo damage and Cryo Stellar Glimmer building it faster. Slow, infrequent hits take longer to open the shell.'],
        ['Interrupt the spin', 'The second Rage buildup triggers a spinning attack. Stellar Glimmer can cut it short, cause backlash damage and force the boss to expose its underside early.'],
        ['Damage window', 'The boss loses the shell’s resistance bonus while enraged and becomes especially vulnerable to Cryo. The shell closes again as Rage drains.'],
      ],
    },
    {
      id: 'guardian', tone: 'violet', name: 'Guardian Blade of Drifting Snow', title: 'Endless Reverberation',
      menacingHp: 5958678, hp: [10335042, 21871490],
      advantages: ['Stellar Glimmer', 'Pyro against the Cryo Ward'],
      previewNotes: ['Breaking the ward drops all RES to −40% for 10 seconds.', 'A surviving ward can restore HP after 20 seconds.'],
      mechanics: [
        ['Ice Coffin', 'The boss retreats into an Ice Coffin guarded by a Cryo Ward. While protected, it sends out icy storms. If the coffin survives, the boss heals and retaliates.'],
        ['Convert the Ward', 'Stellar Glimmer transforms the Cryo Ward into a damage-absorbing barrier. Breaking that barrier inflicts additional backlash damage.'],
        ['Damage window', 'Destroying the coffin weakens the boss and deals backlash damage. Prepare for a second coffin after the first one breaks.'],
      ],
    },
    {
      id: 'glacial-wolf', tone: 'teal', name: 'Battle-Hardened Glacial Wolf', title: 'Glacial Soul',
      menacingHp: 5320342, hp: [9996869, 20201855],
      advantages: ['Pyro Swirl', 'Electro Swirl', 'Pyro and Anemo backlash bonus'],
      previewNotes: ['The boss starts immune to damage while the spirit is active.', 'Breaking the ward applies a 13-second resistance debuff in the preview data.'],
      mechanics: [
        ['Ancestral Wolf Spirit', 'The spirit appears at the start and makes the boss invulnerable. Its special Cryo Ward can be depleted with Pyro or Electro Swirl.'],
        ['Break the Ward', 'Breaking it dispels the spirit, temporarily stuns the boss and deals backlash damage.'],
        ['Backlash bonus', 'More damage absorbed during the spirit phase increases the backlash. Absorbed Pyro and Anemo damage contribute more than other damage types.'],
      ],
    },
  ],
};

const asset = path => new URL('../assets/onslaught/' + path, import.meta.url).href;
const hp = new Intl.NumberFormat('en-US');

const difficultyNames = ['Menacing', 'Fearless', 'Dire'];
const serverDate = value => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value + 'Z')) + ' · ' + value.slice(11);
const countdown = (target, now) => {
  const [days, hours, mins, secs] = timeLeft(target, now);
  const two = value => String(value).padStart(2, '0');
  return `${days ? days + 'd ' : ''}${two(hours)}h ${two(mins)}m ${two(secs)}s`;
};

export function onslaughtCountdown(server, now) {
  const rotation = eventTiming(onslaughtRotation, server, now);
  if (rotation.state === 'ended') return { label: 'Rotation ended', time: '', outbreak: '' };
  if (rotation.state === 'upcoming') return { label: 'Rotation starts in', time: countdown(rotation.target, now), outbreak: '' };
  const outbreak = calendarTime(onslaughtRotation.outbreakEnd, server) + 60000;
  return { label: 'Rotation ends in', time: countdown(rotation.target, now),
    outbreak: now < outbreak ? 'Outbreak ends in ' + countdown(outbreak, now) : 'Outbreak ended' };
}

// Element words get the in-game element icon in front of them (chips and mechanics).
const elementFiles = { Anemo: 'Wind', Geo: 'Rock', Electro: 'Electric', Dendro: 'Grass', Hydro: 'Water', Pyro: 'Fire', Cryo: 'Ice' };
const elementIcon = name => new URL('../assets/game/UI_Buff_Element_' + elementFiles[name] + '.webp', import.meta.url).href;
export const withElements = text => e(text).replace(/\b(Anemo|Geo|Electro|Dendro|Hydro|Pyro|Cryo)\b/g,
  word => `<span class="element-word"><img class="element-icon" src="${e(elementIcon(word))}" alt="" width="18" height="18" decoding="async">${word}</span>`);
const eventArt = path => new URL('../assets/event-art/' + path, import.meta.url).href;
const tierMarks = ['menacing', 'fearless', 'dire'];

export function onslaughtPage(server = 'europe', back = '#guides') {
  const { version, start, end, outbreakEnd, bosses } = onslaughtRotation;
  return `<section class="guides-page endgame-page endgame-onslaught" aria-labelledby="onslaught-title">
    <a class="endgame-back" href="${e(back)}">← Back to Guides</a>
    <div class="onslaught-page" data-onslaught-page>
      <header class="endgame-hero onslaught-header">
        <img class="endgame-hero-art" src="${e(eventArt('stygian-onslaught.webp'))}" alt="" width="780" height="360" decoding="async">
        <span class="endgame-frame" aria-hidden="true"><i></i><i></i></span>
        <div class="endgame-hero-copy">
          <img class="endgame-emblem" src="${e(eventArt('stygian-onslaught-emblem.webp'))}" alt="" width="64" height="64" decoding="async">
          <p class="onslaught-kicker">ENDGAME INTEL <span aria-hidden="true">◆</span> VERSION ${version}</p>
          <h1 id="onslaught-title">Stygian Onslaught</h1>
          <p>Three encounters. Select a boss to see its mechanics and advantages.</p>
        </div>
        <div class="onslaught-clock endgame-timer">
          <p data-onslaught-clock-label>Rotation countdown</p><p data-onslaught-clock-time role="timer" aria-live="off"></p><small data-onslaught-clock-outbreak></small>
        </div>
      </header>
      <dl class="onslaught-dates endgame-dates" aria-label="Rotation dates in server time">
        <div><dt>Rotation · ${e((servers[server] ?? servers.europe).name)} server</dt><dd>${serverDate(start)} → ${serverDate(end)}</dd></div>
        <div><dt>Disturbance Outbreak ends</dt><dd>${serverDate(outbreakEnd)}</dd></div>
      </dl>
      <div class="onslaught-layout">
        <div class="onslaught-enemies" role="group" aria-label="Choose an opponent">
          ${bosses.map((boss, i) => `<button type="button" data-onslaught-boss="${boss.id}" data-tone="${boss.tone}" aria-pressed="${i === 0}">
            <span class="onslaught-enemy-icon"><img src="${e(asset(boss.id + '-icon.webp'))}" width="72" height="72" alt="" decoding="async"></span>
            <span><small>Encounter 0${i + 1}</small><strong>${e(boss.name)}</strong></span>
          </button>`).join('')}
        </div>
        <div class="onslaught-stage">
        ${bosses.map((boss, i) => `<section class="onslaught-boss" data-onslaught-detail="${boss.id}" data-tone="${boss.tone}" aria-labelledby="onslaught-${boss.id}"${i ? ' hidden' : ''}>
          <div class="onslaught-boss-hero">
            <div class="onslaught-portrait"><img src="${e(asset(boss.id + '.webp'))}" width="416" height="416" alt="" loading="lazy" decoding="async"></div>
            <div class="onslaught-boss-intro"><p class="onslaught-kicker">${e(boss.title)}</p><h2 id="onslaught-${boss.id}">${e(boss.name)}</h2>
              <h3 class="endgame-label">Combat advantages</h3><ul class="onslaught-buffs">${boss.advantages.map(value => `<li><span>${withElements(value)}</span></li>`).join('')}${boss.disadvantage ? `<li class="onslaught-disadvantage"><span>${withElements(boss.disadvantage)} is less effective</span></li>` : ''}</ul>
              <h3 class="endgame-label onslaught-hp-title">Boss HP by difficulty</h3>
              <dl class="onslaught-hp">${[boss.menacingHp, ...boss.hp].map((value, i) => Number.isFinite(value) && value > 0 ? `<div data-tier="${tierMarks[i]}"><dt>${difficultyNames[i]}</dt><dd>${hp.format(value)}</dd></div>` : '').join('')}</dl>
              <small class="onslaught-note">Preview data · HP may change at launch.</small>
            </div>
          </div>
          <div class="onslaught-mechanics"><h3 class="endgame-heading">Ley Line Disturbances</h3>
            <ol>${boss.mechanics.map(([title, copy]) => `<li><strong>${e(title)}</strong><p>${withElements(copy)}</p></li>`).join('')}</ol>
            <details class="onslaught-preview endgame-details"><summary>Advanced stats · Preview</summary><ul>${boss.previewNotes.map(note => `<li>${withElements(note)}</li>`).join('')}</ul></details>
          </div>
        </section>`).join('')}
        </div>
      </div>
      <footer class="onslaught-footer endgame-panel">
        <h2 class="endgame-heading">Rewards</h2>
        <p>Primogems, Dust of Enlightenment and other rewards from difficulty objectives. During the Outbreak, spend Resin on artifact rewards at Hard or above (Adventure Rank 45+).</p>
        <p><a href="https://genshin.hoyoverse.com/en/news/detail/168316">Official event preview</a></p>
      </footer>
    </div>
  </section>`;
}

export function connectOnslaught(page, { server = 'europe', now = Date.now } = {}) {
  const root = page.querySelector('[data-onslaught-page]');
  if (!root) return;
  const label = root.querySelector('[data-onslaught-clock-label]');
  const time = root.querySelector('[data-onslaught-clock-time]');
  const outbreak = root.querySelector('[data-onslaught-clock-outbreak]');
  let timer;
  const stop = () => { clearInterval(timer); timer = undefined; };
  const update = () => {
    if (!root.isConnected) return stop();
    const status = onslaughtCountdown(server, now());
    if (label.textContent !== status.label) label.textContent = status.label;
    if (time.textContent !== status.time) time.textContent = status.time;
    if (outbreak.textContent !== status.outbreak) outbreak.textContent = status.outbreak;
    if (!status.time) stop();
  };
  timer = setInterval(update, 1000);
  update();
  const buttons = [...root.querySelectorAll('[data-onslaught-boss]')];
  const details = [...root.querySelectorAll('[data-onslaught-detail]')];
  for (const button of buttons) button.addEventListener('click', () => {
    const id = button.dataset.onslaughtBoss;
    for (const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button));
    for (const detail of details) detail.hidden = detail.dataset.onslaughtDetail !== id;
  });
  return stop;
}
