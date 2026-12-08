// Newly released portraits may be present locally before the atlas includes them.
// Use fixed game assets: never build an image URL from imported backup strings.
const mitya = new URL('../assets/game/UI_AvatarIcon_Mitya.webp', import.meta.url).href;
const valeriy = new URL('../assets/game/UI_AvatarIcon_Valeriy.webp', import.meta.url).href;
const byId = new Map([['10000136', mitya], ['10000137', valeriy]]);
const byName = new Map([['mitya', mitya], ['valeriy', valeriy], ['valerie', valeriy]]);

export function wishItemPortrait(wish) {
  if (!wish) return '';
  if (wish.itemId) return byId.get(String(wish.itemId)) ?? '';
  const name = typeof wish.name === 'string' ? wish.name.trim().toLowerCase() : '';
  return byName.get(name) ?? '';
}
