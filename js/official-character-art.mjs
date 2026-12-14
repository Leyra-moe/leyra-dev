import { websiteArtwork } from './official-character-website-sources.mjs?v=20261214.website-artwork-guides';
// Genshin's official website artwork and two matching in-game portraits.
const chars = new Map([
  ['10000136', {slug:'mitya'}],
  ['10000137', {slug:'valeriy'}],
  ['10000149', {slug:'anastasya', icon:'Anastasya', profile:{title:'Frostcrown Revival', description:'The Tsaritsa of Snezhnaya, sovereign of the northern peoples under the Pale Star.', introduced:'7.3'}}],
  ['10000147', {slug:'danica', icon:'Danica', profile:{title:"Winter Palace’s Attendant Shadow", description:'The head maid of Zapolyarny Palace and a steadfast protector of the Tsaritsa.', introduced:'7.3'}}],
]);
export function officialCharacterVisuals(id) {
  const key = String(id ?? '').replace(/^c-/, '');
  const entry = chars.get(key);
  const asset = websiteArtwork.get(key);
  const local = entry?.slug ? `../assets/character-art/${entry.slug}.webp` : asset?.local ? `../assets/character-art/${key}.webp` : '';
  return {
    art: local ? new URL(local, import.meta.url).href : asset?.url ?? '',
    portrait: entry?.icon ? new URL('../assets/game/UI_AvatarIcon_' + entry.icon + '.webp?v=20261214.website-artwork-guides', import.meta.url).href : '',
    profile: entry?.profile,
  };
}
