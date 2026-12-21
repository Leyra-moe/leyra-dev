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
  ...[112122, 112123, 112124, 112134, 112135, 112136, 114021, 114022, 114023, 114024].map(id => 'UI_ItemIcon_' + id),
  // Checked 2026-12-21: Enka returns no image for these planner materials.
  ...[
    101237, 101239, 101240, 101241, 101247, 101248, 101249, 101250, 101252, 101253,
    101257, 101261, 101263, 101266, 101269, 112092, 112093, 112094, 112095, 112096,
    112097, 112107, 112108, 112109, 112110, 112111, 112112, 112113, 112114, 112115,
    112116, 112117, 112118, 112125, 112126, 112127, 112128, 112129, 112130, 112131,
    112132, 112133, 112137, 112138, 112139, 112158, 112159, 112160, 113052, 113053,
    113058, 113064, 113065, 113066, 113071, 113076, 113077, 113078, 113079, 113084,
    113092, 114061, 114062, 114063, 114064, 114069, 114070, 114071, 114073, 114074,
    114075, 114076, 114077, 114078, 114079, 114080, 114081, 114082, 114083, 114084,
  ].map(id => 'UI_ItemIcon_' + id)]);
const materialIconRoot = new URL('../assets/planner-materials/', import.meta.url);
export function localPlannerMaterialIcon(name) {
  return localMaterialIcons.has(name) ? new URL(name + '.webp', materialIconRoot).href : null;
}
