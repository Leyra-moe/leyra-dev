import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';
import { calendarTime, servers, timeLeft } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { abyssEnemies, abyssTeamsSource, challengeTarget, halfTeams, resistanceOrder } from './abyss-enemies.mjs?v=20261220.archer-icon';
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
  // In game this is the Voywolf Hunter's Local Legend form.
  'Battle-Hardened Chimeric Volkodlak Archer': 'abyss/UI_MonsterIcon_Volkodlak_Greyhound.webp',
};
const half = (label, name, chamber = 0, level = '') => {
  const icon = enemyIcons[name];
  const open = abyssEnemies[name] ? `<button type="button" class="abyss-half-open" data-abyss-enemy="${e(name)}" data-chamber="${chamber}" data-half="${e(label)}" data-level="${e(level)}" aria-haspopup="dialog"><span class="sr-only">More about ${e(name)}</span></button>` : '';
  return `<div class="abyss-half${open ? ' has-details' : ''}" data-initial="${e(name.charAt(0))}">${open}${icon ? `<img class="abyss-enemy-icon" src="${e(asset(icon))}" alt="" width="44" height="44" loading="lazy" decoding="async">` : ''}<dt>${label}</dt><dd>${e(name)}</dd></div>`;
};

// Enemy detail window: game data, mechanics, team ideas for the half and sources.
const elementGlyph = name => name === 'Physical' ? '<span class="abyss-res-phys" aria-hidden="true">✦</span>' : withElements(name).replace(/>(\w+)<\/span>$/, '></span>');
export function enemyDetails(name, { chamber, half: halfLabel, level } = {}) {
  const enemy = abyssEnemies[name];
  if (!enemy) return '';
  const icon = enemyIcons[name];
  const resist = enemy.resistances ? `<ul class="abyss-res">${resistanceOrder.map(key => `<li${enemy.resistances[key] >= 30 ? ' class="is-high"' : ''}><span>${elementGlyph(key)}${key}</span><strong>${enemy.resistances[key]}%</strong></li>`).join('')}</ul>`
    : '<p class="abyss-dialog-muted">Not published in a source we could verify yet.</p>';
  const teams = halfTeams[halfLabel];
  return `<div class="abyss-dialog-head">
      <span class="abyss-dialog-icon" data-initial="${e(name.charAt(0))}">${icon ? `<img src="${e(asset(icon))}" alt="" width="120" height="120" decoding="async">` : ''}</span>
      <div><p class="onslaught-kicker">Chamber ${e(chamber)} · ${e(halfLabel)} · Lv. ${e(level)}</p><h2 id="abyss-dialog-title">${e(name)}</h2>
        ${enemy.alias ? `<p class="abyss-dialog-muted">In-game archive: ${e(enemy.alias)}</p>` : ''}
        ${enemy.elements?.length ? `<p class="abyss-dialog-elements">${enemy.elements.map(withElements).join(' ')}</p>` : ''}</div>
    </div>
    <section><h3 class="endgame-label">Mechanics and tips</h3><ol class="abyss-dialog-mechanics">${enemy.mechanics.map(([title, copy]) => `<li><strong>${e(title)}</strong><p>${withElements(copy)}</p></li>`).join('')}</ol>${enemy.note ? `<p class="abyss-dialog-muted">${e(enemy.note)}</p>` : ''}</section>
    <section><h3 class="endgame-label">Resistances</h3>${resist}</section>
    <section><h3 class="endgame-label">HP in the Abyss</h3><p class="abyss-dialog-muted">Not published in a source we could verify yet. Leaked numbers are left out.</p><p class="abyss-dialog-muted">${e(challengeTarget)}</p></section>
    ${teams ? `<section><h3 class="endgame-label">Team ideas for the ${e(halfLabel.toLowerCase())}</h3><ul class="abyss-dialog-teams">${teams.map(team => `<li>${withElements(team)}</li>`).join('')}</ul></section>` : ''}
    <footer class="abyss-dialog-sources"><span>Sources</span>${[...enemy.sources, ...(teams ? [abyssTeamsSource] : [])].map(source => `<a href="${e(source.url)}" target="_blank" rel="noopener noreferrer">${e(source.label)}</a>`).join('')}</footer>`;
}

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
        <dl class="abyss-halves">${half('First half', first, i + 1, level)}${half('Second half', second, i + 1, level)}</dl>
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
    <div class="abyss-dialog-layer" data-abyss-layer hidden><div class="abyss-dialog" role="dialog" aria-modal="true" aria-labelledby="abyss-dialog-title" tabindex="-1"><button type="button" class="abyss-dialog-close" data-abyss-close aria-label="Close">×</button><div data-abyss-dialog-body></div></div></div>
  </section>`;
  const body = content.querySelector('[data-abyss-body]');
  // An enemy icon that has not been synced yet falls back to its initial.
  const page = content.querySelector?.('.endgame-abyss');
  const layer = content.querySelector?.('[data-abyss-layer]');
  let opener = null;
  const close = () => {
    if (!layer || layer.hidden) return;
    layer.hidden = true;
    globalThis.document?.documentElement.classList.remove('abyss-dialog-open');
    opener?.focus?.();
  };
  const onKey = event => { if (event.key === 'Escape') close(); };
  page?.addEventListener?.('error', event => { if (event.target?.matches?.('.abyss-enemy-icon, .abyss-dialog-icon img')) event.target.remove(); }, true);
  page?.addEventListener?.('click', event => {
    const button = event.target.closest?.('[data-abyss-enemy]');
    if (button && layer) {
      opener = button;
      layer.querySelector('[data-abyss-dialog-body]').innerHTML = enemyDetails(button.dataset.abyssEnemy, { chamber: button.dataset.chamber, half: button.dataset.half, level: button.dataset.level });
      layer.hidden = false;
      globalThis.document?.documentElement.classList.add('abyss-dialog-open');
      layer.querySelector('.abyss-dialog').scrollTop = 0;
      layer.querySelector('[data-abyss-close]').focus();
      return;
    }
    if (event.target.closest?.('[data-abyss-close]') || event.target === layer) close();
  });
  globalThis.addEventListener?.('keydown', onKey);
  const timer = setInterval(() => {
    if (!body.isConnected) { globalThis.removeEventListener?.('keydown', onKey); return clearInterval(timer); }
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
  return () => { clearInterval(timer); globalThis.removeEventListener?.('keydown', onKey); globalThis.document?.documentElement.classList.remove('abyss-dialog-open'); };
}
