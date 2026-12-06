import { backend } from './config.mjs?v=20261206.dev-config';
import { isDevPreview } from './dev-host.mjs';
const profiles = ['Asterwind', 'Moonlace', 'Glazebloom', 'Velvet Comet', 'Echofern', 'Dawnweaver',
  'Pearl Mist', 'Frost Ember', 'Cinderlark', 'Silver Kite', 'Lotus Halo', 'Cloudberry',
  'Thistlemoon', 'Starling', 'Jade Lantern', 'Solstice', 'Lilac Tide', 'Snowveil',
  'Aurora Finch', 'Sunshard', 'Quiet Nova', 'Rainpetal', 'Amethyst Drift', 'Opal Fox',
  'Sable Sky', 'Moon Harbor', 'Amber Dawn', 'Starpetal', 'Birchglow', 'Violet Rill',
  'Mistral', 'Dewglass', 'Blossom Veil', 'Aubade', 'Arcstone', 'Crescent Vale'];
const avatars = ['raiden','kazuha','furina','skirk','ayaka','mavuika','columbina','nahida'];
const namecards = { raiden:'Shougun', kazuha:'Kazuha', furina:'Furina', skirk:'SkirkNew',
  ayaka:'Ayaka', mavuika:'Mavuika', columbina:'Columbina', nahida:'Nahida' };
const servers = ['europe','america','asia','tw-hk-mo'];
const hints = { europe:'Europe', america:'America', asia:'Asia', 'tw-hk-mo':'TW/HK/MO' };

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function isShowcaseDemoHost({ hostname = '', pathname = '' } = {}) {
  return backend.demoData && isDevPreview({ hostname, pathname });
}

const rand = random(50218);
const fixture = profiles.map((name, i) => {
  const rank = 45 + Math.floor(rand() * 16);
  const achievements = 200 + Math.floor(rand() * 1301);
  const region = servers[Math.floor(rand() * servers.length)];
  const demoAvatar = avatars[Math.floor(rand() * avatars.length)];
  return Object.freeze({
  demoId: 'DEMO-' + String(i + 1).padStart(3, '0'),
  name, rank, achievements, region, demoAvatar,
  namecard: `https://enka.network/ui/UI_NameCardPic_${namecards[demoAvatar]}_P.jpg`,
  stats: Object.freeze({
    abyss: Object.freeze({ floor: 9 + (i % 4), chamber: 1 + ((i + 2) % 3) }),
    theater: Object.freeze({ act: 3 + ((i * 3 + 6) % 8) }),
    stygian: Object.freeze({ difficulty: 2 + ((i * 3 + 2) % 5), seconds: 104 + ((i * 23) % 184) }),
  }),
  });
});

export const showcaseDemoPool = () => [...fixture];

export function showcaseDemoRows(query = '', offset = 0) {
  const needle = query.trim().toLowerCase();
  const selectedServer = Object.keys(hints).find(region => hints[region].toLowerCase() === needle);
  const demoIdQuery = /^demo(?:-\d{0,3})?$/.test(needle);
  const matches = fixture.filter(row => row.name.toLowerCase().includes(needle) ||
    row.region === selectedServer || (demoIdQuery && row.demoId.toLowerCase().startsWith(needle)));
  return { rows: matches.slice(offset, offset + 20), total: matches.length, hasMore: offset + 20 < matches.length };
}

// Fixed, fictional entries for previewing the two personal rows, never persisted.
export function showcaseDemoShelves() {
  const pick = indices => indices.map(index => fixture[index]);
  return { favorites: pick([1, 4, 7, 11]), recent: pick([0, 8, 3, 5, 2, 12, 9, 6]) };
}
