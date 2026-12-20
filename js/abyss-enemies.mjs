// Spiral Abyss enemy details for the guide's enemy window (rotation Dec 16, 2026 – Jan 16, 2027).
// Resistances and mechanics: in-game enemy data and tutorial tips via Project Amber (gi.yatta.moe).
// Glacial Wolf: official Stygian Onslaught preview. Volkodlak Archer (in-game Voywolf Hunter): wiki stats and guides.
// Team ideas: genshin-build.com Spiral Abyss page (checked 17 Dec 2026), given per half.
// Abyss HP is left out until a source that is not a leak publishes it.

export const resistanceOrder = ['Physical', 'Pyro', 'Hydro', 'Electro', 'Cryo', 'Dendro', 'Anemo', 'Geo'];
const res = (values) => Object.fromEntries(resistanceOrder.map((name, i) => [name, values[i]]));

const amber = id => ({ label: 'Game data · Project Amber', url: `https://gi.yatta.moe/api/v2/en/monster/${id}` });
const wiki = page => ({ label: 'Genshin Impact Wiki', url: `https://genshin-impact.fandom.com/wiki/${page}` });
const teamsSource = { label: 'Team ideas · genshin-build.com', url: 'https://genshin-build.com/events/spiral-abyss' };

export const halfTeams = {
  'First half': ['Cryo Stellar-Conduct (Tsaritsa)', 'Cryo Stellar Swirl (Tsaritsa)', 'Anemo Stellar Swirl (Vesna)'],
  'Second half': ['Anemo Swirl (Varka)', 'Anemo Swirl (Wanderer)', 'Anemo Plunge (Xiao)'],
};
export const challengeTarget = 'Clear with more than 180 / 300 / 420 s left for 1 / 2 / 3 stars.';

export const abyssEnemies = {
  'Chimeric Winged Lion': {
    elements: ['Anemo', 'Electro'],
    resistances: res([10, 10, 10, 50, 10, 10, 50, 10]),
    mechanics: [
      ['Two states', 'Switches between Thundercall and Galeforce during the fight.'],
      ['Thundercall', 'Breaking its Elemental Ward weakens it. Stellar Glimmer reactions also stop it spreading its thunder blades.'],
      ['Galeforce', 'It absorbs Anemo Orbs on the field to charge an attack. Destroy the orbs or use Stellar Glimmer to stop the charge and weaken it.'],
    ],
    sources: [amber(26310501), wiki('Chimeric_Winged_Lion')],
  },
  'The Open-Eyed': {
    alias: 'Watcher: Fallen Vigil',
    elements: ['Geo'],
    resistances: res([10, 10, 10, 10, 10, 10, 10, 10]),
    mechanics: [
      ['Supreme Overseer', 'Counts Pyro, Hydro, Electro and Cryo hits. After 3 hits of one element it records that element.'],
      ['Phenomena’s Delirium', 'After two records it summons two Elemental Stars of those elements, or hard-to-break Inert Stars if nothing was recorded.'],
      ['Interrupt it', 'Break every Elemental Star to stop the attack.'],
    ],
    sources: [amber(24111101), wiki('The_Open-Eyed')],
  },
  'Immortal Construct': {
    elements: ['Pyro'],
    resistances: res([10, 50, 10, 10, 10, 10, 10, 10]),
    mechanics: [
      ['Lifeflare', 'Burns its life to gain several HP shields. Damage it deals in this state heals it.'],
      ['Scorching Radiance', 'When few shields are left or Lifeflare runs long, it prepares this attack. Break all HP shields to stop it.'],
      ['Stellar Glimmer', 'Stellar Glimmer reactions stop it from recovering HP.'],
    ],
    sources: [amber(25140101), wiki('Immortal_Construct')],
  },
  'Battle-Hardened Glacial Wolf': {
    mechanics: [
      ['Ancestral Wolf Spirit', 'The spirit makes the boss invulnerable at the start. Its Cryo Ward can be depleted with Pyro or Electro Swirl.'],
      ['Break the Ward', 'Breaking it dispels the spirit, stuns the boss and deals backlash damage.'],
      ['Backlash bonus', 'Damage absorbed during the spirit phase raises the backlash; Pyro and Anemo count more.'],
    ],
    note: 'Mechanics from the official Stygian Onslaught preview for the same boss.',
    sources: [{ label: 'Official Stygian Onslaught preview', url: 'https://genshin.hoyoverse.com/en/news/detail/168316' }, wiki('Battle-Hardened_Glacial_Wolf')],
  },
  'Battle-Hardened Chimeric Volkodlak Archer': {
    alias: 'Voywolf Hunter (Local Legend Furiosa)',
    elements: ['Cryo'],
    resistances: res([10, -20, 10, 10, 40, 40, 10, 40]),
    mechanics: [
      ['Hindering Roots', 'Creates one root while burrowing, or two roots that set up a rain of arrows.'],
      ['Damage window', 'Destroy the roots quickly to break the pattern and open a damage window. Area damage and fast target switching help.'],
      ['Arrow Shower', 'Her resistances rise by 150% during the arrow shower. Destroying the roots cancels it and stuns her for 13 seconds.'],
      ['Ranged pressure', 'Strong ranged attacks; dodge them when you can. Stellar Glimmer teams work well here.'],
    ],
    sources: [
      { label: 'The Click · Imaginarium Theater bosses', url: 'https://www.theclick.gg/genshin-imaginarium-theater-october-2026-bosses/' },
      { label: 'Insider Gaming · Spiral Abyss 7.3', url: 'https://insider-gaming.com/genshin-impact-spiral-abyss-7-3-december/' },
      wiki('Voywolf_Hunter'),
    ],
  },
  'Primo Geovishap (Cryo)': {
    elements: ['Cryo'],
    resistances: res([30, 10, 10, 10, 10, 10, 10, 50]),
    mechanics: [
      ['Primordial Shower', 'Absorbs elemental power and unleashes a Cryo Primordial Shower.'],
      ['Shield reflect', 'If the attack hits a shielded character, the boss takes damage back.'],
      ['Bigger reflect', 'Geo shields, or shields matching the shower’s element, reflect more damage.'],
    ],
    sources: [amber(26050301), wiki('Primo_Geovishap_(Cryo)')],
  },
};
export const abyssTeamsSource = teamsSource;
