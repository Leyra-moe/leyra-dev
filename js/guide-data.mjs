// Published Guides shipped with Leyra Dev.
// Every recommendation carries a source key; sources state the game version
// they were checked against. Nothing here is estimated by Leyra.

export const guideSchemaVersion = 1;

const zibaiSources = [
  { id: 'kqm', label: 'KQM Zibai Quick Guide', url: 'https://keqingmains.com/q/zibai-quickguide/',
    version: 'Luna VI', checked: '2026-10-05' },
  { id: 'icy', label: 'Icy Veins Zibai Guide', url: 'https://www.icy-veins.com/genshin-impact/zibai-guide-best-builds',
    version: '6.4', checked: '2026-03-13' },
];

const sharedArtifacts = {
  sets: [
    { name: "Night of the Sky's Unveiling", pieces: 4, rank: 'Best',
      note: '80 EM, 30% CRIT Rate and a team Lunar DMG bonus through Moonsign.', src: 'kqm' },
    { name: 'Husk of Opulent Dreams', pieces: 4, rank: 'Placeholder',
      note: 'Use until you have Night of the Sky\'s Unveiling.', src: 'kqm' },
  ],
  main: { sands: 'DEF%', goblet: 'DEF%', circlet: 'CRIT Rate or CRIT DMG', src: 'kqm' },
  mainNote: { text: 'Prefer a DEF% Goblet over Geo DMG%: Geo DMG does not affect Lunar-Crystallize.', src: 'icy' },
  subs: { list: ['CRIT Rate / CRIT DMG', 'DEF%', 'Elemental Mastery', 'Energy Recharge'], src: 'kqm' },
};

const sharedTalents = {
  order: { list: ['Elemental Skill', 'Character Level 90', 'Elemental Burst', 'Normal Attack'], src: 'kqm' },
  targets: [
    { talent: 'Elemental Skill', level: '10', note: 'Level first. Her Geo Normal Attack scaling lives in the Skill.', src: 'kqm' },
    { talent: 'Elemental Burst', level: 'After Lv 90', note: 'Level 90 and Burst share the second priority.', src: 'kqm' },
    { talent: 'Normal Attack', level: '1', note: 'Not needed.', src: 'kqm' },
  ],
};

const sharedRotation = [
  { text: 'C0: E, then 4× (N4 E). When Burst is ready, replace an N4 with N1 Q.', src: 'kqm' },
  { text: 'C1: E E, then 4× (N4 E), with the same N1 Q swap.', src: 'kqm' },
];

const sharedWhy = [
  { text: 'She scales on DEF: her weapons and set effects turn DEF into damage, so DEF% Sands and Goblet beat ATK or Geo DMG.', src: 'icy' },
  { text: 'Normal and Charged Attacks build Phase Shift Radiance; each Lunar-Crystallize reaction adds 35, so two reactions fill her enhanced Skill. Hydro application keeps that going.', src: 'icy' },
  { text: 'Night of the Sky\'s Unveiling raises Moonsign, which unlocks the Gleam CRIT Rate and Lunar Reaction bonuses for the whole team.', src: 'icy' },
];

export const publishedGuides = [
  {
    id: 'guide-zibai',
    slug: 'zibai',
    character: 'Zibai',
    patch: '7.2',
    title: 'Zibai Guide',
    tagline: 'On-field Geo DPS who turns Hydro teammates into Lunar-Crystallize damage.',
    author: 'Leyra Guides',
    updatedAt: '2026-12-14',
    revision: 1,
    sources: zibaiSources,
    weapons: [
      { name: 'Lightbearing Moonshard', rarity: 5, rank: 'Best', note: 'Signature. CRIT DMG, DEF% and Lunar-Crystallize DMG Bonus.', src: 'kqm' },
      { name: 'Uraku Misugiri', rarity: 5, rank: 'Great', note: 'CRIT DMG, DEF% and some Normal Attack and Skill DMG.', src: 'kqm' },
      { name: 'Harbinger of Dawn', rarity: 3, rank: 'Budget', note: 'Best non-5★. Keep HP above 90% for the CRIT Rate passive; pair with a shielder.', src: 'kqm' },
      { name: 'Peak Patrol Song', rarity: 5, rank: 'Alternative', note: 'Large DEF% and a small team Elemental DMG buff.', src: 'kqm' },
      { name: 'Light of Foliar Incision', rarity: 5, rank: 'Alternative', note: 'CRIT Rate and CRIT DMG.', src: 'kqm' },
      { name: 'Flute of Ezpitzal', rarity: 4, rank: 'Budget', note: 'Best 4★ and craftable. 69% DEF main stat plus a DEF effect.', src: 'icy' },
    ],
    constellations: [
      { level: 'C6', note: 'Strongest. Skill uses all Radiance for about 48% elevation with near-full uptime.', src: 'kqm' },
      { level: 'C2', note: '+30% team Lunar-Crystallize DMG during Lunar Phase Shift.', src: 'kqm' },
      { level: 'C1', note: 'Extra Skill charge and instant full Radiance. Suggested upgrade order: C1, signature weapon, then C2.', src: 'icy' },
      { level: 'C3–C5', note: 'Talent levels and smaller upgrades. C3 boosts nearly all her damage.', src: 'kqm' },
    ],
    playstyles: [
      {
        id: 'triple-geo',
        name: 'Triple Geo',
        summary: 'Zibai with two Geo and one Hydro unit. Her strongest setup once Illuga or Linnea is available.',
        teams: [
          { name: 'Premium', members: ['Zibai', 'Illuga', 'Linnea', 'Columbina'], note: 'Linnea in Super or Ultimate Mode.', src: 'kqm' },
          { name: 'Shielded', members: ['Zibai', 'Illuga', 'Zhongli', 'Columbina'], swapSlot: '3', alternatives: ['Chiori'], alt: 'Chiori instead of Zhongli for off-field damage.', note: 'Zhongli keeps Harbinger of Dawn active.', src: 'kqm' },
          { name: 'Linnea core', members: ['Zibai', 'Linnea', 'Gorou', 'Columbina'], swapSlot: '3', alternatives: ['Xilonen'], alt: 'C2 Xilonen instead of Gorou.', note: 'C6 Gorou is strong here.', src: 'kqm' },
          { name: 'Affordable', members: ['Zibai', 'Illuga', 'Gorou', 'Aino'], swapSlot: '4', alternatives: ['Yelan'], alt: 'Yelan instead of Aino.', note: 'Most affordable Triple Geo option.', src: 'kqm' },
        ],
        artifacts: sharedArtifacts,
        statTargets: {
          note: 'Example targets for this build, not minimum requirements. Energy needs vary by team; see Energy Recharge for details.',
          rows: [
            { stat: 'DEF', value: '2,500+' },
            { stat: 'CRIT Rate', value: '40–50%', note: 'Before the CRIT Rate bonus from Night of the Sky’s Unveiling.' },
            { stat: 'CRIT DMG', value: '175%+' },
            { stat: 'Elemental Mastery', value: '100–200' },
            { stat: 'Energy Recharge', value: '110–130%', note: 'Example range, not a requirement for every rotation.' },
          ],
        },
        talents: sharedTalents,
        er: [
          { label: 'Burst when available', value: '100%', src: 'kqm' },
          { label: 'Burst every rotation', value: '105–140%', src: 'kqm' },
          { label: 'With Linnea', value: '105–125%', src: 'kqm' },
        ],
        rotation: [
          ...sharedRotation,
          { text: 'Premium team: Linnea N1 E → Columbina E Q → Illuga Q E → Zibai combo.', src: 'kqm' },
        ],
        why: [
          ...sharedWhy,
          { text: 'Prefer Triple Geo unless Zibai is C0, Illuga is below C2, and you do not have Linnea.', src: 'kqm' },
        ],
      },
      {
        id: 'double-geo',
        name: 'Double Geo',
        summary: 'Zibai with one Geo support and two Hydro or flex units. Better only at C0 without Linnea and with Illuga below C2.',
        teams: [
          { name: 'Xilonen', members: ['Zibai', 'Xilonen', 'Columbina', 'Furina'], swapSlot: '4', alternatives: ['Aino'], alt: 'Aino instead of Furina.', src: 'kqm' },
          { name: 'Double Lunar', members: ['Zibai', 'Xilonen', 'Columbina', 'Ineffa'], swapSlot: '2', alternatives: ['Linnea'], alt: 'Linnea instead of Xilonen.', note: 'Runs two Lunar reactions; Ineffa also covers sustain.', src: 'kqm' },
        ],
        artifacts: sharedArtifacts,
        talents: sharedTalents,
        er: [
          { label: 'Burst when available', value: '100%', src: 'kqm' },
          { label: 'Burst every rotation', value: '130–145%', src: 'kqm' },
        ],
        rotation: sharedRotation,
        why: [
          ...sharedWhy,
          { text: 'Use this when Zibai is C0, Illuga is below C2, and you do not have Linnea. Otherwise Triple Geo is stronger.', src: 'kqm' },
        ],
      },
      {
        id: 'limited-roster',
        name: 'Limited roster',
        summary: 'For accounts without Columbina, Illuga or Linnea. Aino supplies Hydro and Ascendant Gleam.',
        teams: [
          { name: 'Starter', members: ['Zibai', 'Aino', 'Gorou', 'Kachina'], alt: 'Geo Traveler in either Geo slot.', note: 'Aino is required in this setup.', src: 'kqm' },
        ],
        artifacts: sharedArtifacts,
        talents: sharedTalents,
        er: [
          { label: 'Burst when available', value: '100%', src: 'kqm' },
        ],
        rotation: sharedRotation,
        why: [
          ...sharedWhy,
          { text: 'Aino is the one teammate here who provides both Hydro application and Ascendant Gleam, so she stays fixed.', src: 'kqm' },
        ],
      },
    ],
  },
];
