export const homeDescription = 'Discover, showcase and explore your Genshin Impact builds.';
const pages = {
  "/showcase": [
    "Showcase",
    "Find Genshin Impact players by UID and explore their public character builds, weapons, and artifacts."
  ],
  "/events": [
    "Events",
    "See current Genshin Impact events, featured wishes, upcoming updates, and endgame reset times."
  ],
  "/tier-list": [
    "Tier List",
    "Compare Genshin Impact characters by role, element, and rarity, and explore ranked team compositions."
  ],
  "/leaderboard": [
    "Leaderboards",
    "Compare Genshin Impact artifact builds by character and role. See Crit Value (CV) and equipped artifact sets."
  ],
  "/progress": [
    "Progress",
    "Track Genshin Impact achievements and wishes, plan upgrades, and manage your collection."
  ],
  "/progress/wish": [
    "Wish Counter",
    "Track your Genshin Impact wishes and pity by banner in Leyra’s browser-based Wish Counter."
  ],
  "/progress/achievements": [
    "Achievements",
    "Track your Genshin Impact achievements and see your progress by category."
  ],
  "/progress/calculator": [
    "Calculator",
    "Calculate the Genshin Impact materials you need to level up characters, weapons, and talents."
  ],
  "/progress/collection": [
    "Collection",
    "Keep track of your Genshin Impact characters, weapons, and upgrades."
  ],
  "/database": [
    "Database",
    "Browse Genshin Impact characters, weapons, and artifact sets in the Leyra database."
  ],
  "/database/characters": [
    "Characters",
    "Look up Genshin Impact character stats, talents, constellations, and ascension materials."
  ],
  "/database/weapons": [
    "Weapons",
    "Compare Genshin Impact weapons, stats, effects, and ascension materials."
  ],
  "/database/artifacts": [
    "Artifacts",
    "Look up Genshin Impact artifact sets and their two-piece and four-piece bonuses."
  ],
  "/settings": [
    "Settings",
    "Manage your Leyra account, profile, appearance, and data preferences."
  ],
  "/showcase/favourites": [
    "Showcase Favourites",
    "Find the Genshin Impact showcases you’ve saved on Leyra."
  ]
};

export function pageMetadata(path) {
  const key = path.replace(/\/+$/, '');
  if (!Object.hasOwn(pages,key)) return null;
  const [name, description] = pages[key];
  return { path:key, name, title:'Leyra | ' + name, description,
    indexable:key !== '/settings' && key !== '/showcase/favourites' && key !== '/progress/collection' };
}
