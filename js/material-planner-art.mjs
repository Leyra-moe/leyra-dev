// Verified against the Genshin 7.2 avatar/material config. Genshin-DB 5.2.15
// supplies the costs and names, but leaves these icon fields empty.
export const plannerPortraitOverrides = Object.freeze({
  'c-10000136': 'UI_AvatarIcon_Mitya',
  'c-10000137': 'UI_AvatarIcon_Valeriy',
});
export const plannerMaterialIconOverrides = Object.freeze({
  101273: 'UI_ItemIcon_101273',
  101274: 'UI_ItemIcon_101274',
  113093: 'UI_ItemIcon_113093',
  // Enka has no copy of these two; the local files are cut from the game icons.
  101238: 'UI_ItemIcon_101238',
  113057: 'UI_ItemIcon_113057',
});

const localPortraitNames = new Set(Object.values(plannerPortraitOverrides));
const portraitRoot = new URL('../assets/game/', import.meta.url);

export function plannerPortraitName(character) {
  return character?.portrait || (Object.hasOwn(plannerPortraitOverrides, character?.id)
    ? plannerPortraitOverrides[character.id] : null);
}

export function localPlannerPortraitIcon(name) {
  return localPortraitNames.has(name) ? new URL(name + '.webp', portraitRoot).href : null;
}

// Sharp local copies of Mora, Hero's Wit and Mystic Enhancement Ore, shown on every plan,
// and of weapon materials that Enka does not serve.
const localMaterialIcons = new Set([...Object.values(plannerMaterialIconOverrides),
  'UI_ItemIcon_202', 'UI_ItemIcon_104003', 'UI_ItemIcon_104013',
  ...[112122, 112123, 112124, 112134, 112135, 112136, 114021, 114022, 114023, 114024].map(id => 'UI_ItemIcon_' + id)]);
const materialIconRoot = new URL('../assets/planner-materials/', import.meta.url);
export function localPlannerMaterialIcon(name) {
  return localMaterialIcons.has(name) ? new URL(name + '.webp', materialIconRoot).href : null;
}
