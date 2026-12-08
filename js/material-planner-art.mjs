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
});

const localMaterialIcons = new Set(Object.values(plannerMaterialIconOverrides));
const materialIconRoot = new URL('../assets/planner-materials/', import.meta.url);
export function localPlannerMaterialIcon(name) {
  return localMaterialIcons.has(name) ? new URL(name + '.webp', materialIconRoot).href : null;
}
