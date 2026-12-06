// Paths are relative to the site's <base>, including on GitHub Pages project routes.
export const standardElements = Object.freeze(['Pyro', 'Hydro', 'Anemo', 'Electro', 'Dendro', 'Cryo', 'Geo']);
export const standardWeaponTypes = Object.freeze(['Sword', 'Claymore', 'Polearm', 'Bow', 'Catalyst']);
const statFiles = Object.freeze({
  "HP": "hp",
  "ATK": "atk",
  "DEF": "def",
  "Elemental Mastery": "elemental-mastery",
  "Energy Recharge": "energy-recharge",
  "CRIT Rate": "crit-rate",
  "CRIT DMG": "crit-dmg",
  "Healing Bonus": "healing-bonus",
  "Incoming Healing Bonus": "incoming-healing-bonus",
  "Shield Strength": "shield-strength",
  "Physical DMG Bonus": "physical-dmg-bonus",
  "Pyro DMG Bonus": "pyro-dmg-bonus",
  "Hydro DMG Bonus": "hydro-dmg-bonus",
  "Electro DMG Bonus": "electro-dmg-bonus",
  "Cryo DMG Bonus": "cryo-dmg-bonus",
  "Anemo DMG Bonus": "anemo-dmg-bonus",
  "Geo DMG Bonus": "geo-dmg-bonus",
  "Dendro DMG Bonus": "dendro-dmg-bonus"
});
export const elementIcon = name => standardElements.includes(name) ? 'assets/icons/elements/'+name.toLowerCase()+'.webp' : undefined;
export const weaponTypeIcon = name => standardWeaponTypes.includes(name) ? 'assets/icons/weapon-types/'+name.toLowerCase()+'.webp' : undefined;
export const onslaughtMedal = rank => Number.isInteger(rank) && rank >= 1 && rank <= 6 ? 'assets/icons/endgame/onslaught/medal-'+rank+'.webp' : undefined;
export function statIcon(label) {
  const name = String(label).replace(/%$/, '');
  const key = name === 'Max HP' ? 'HP' : name;
  return Object.hasOwn(statFiles, key) ? 'assets/icons/stats/'+statFiles[key]+'.webp' : undefined;
}
