// Genshin's official character website media; URL provenance in docs/home-wish-artwork.md.
const chars = new Map([
  ['10000136', {slug:'mitya'}],
  ['10000137', {slug:'valeriy'}],
  ['10000149', {slug:'anastasya', icon:'Anastasya', profile:{title:'Frostcrown Revival', description:'The Tsaritsa of Snezhnaya, sovereign of the northern peoples under the Pale Star.', introduced:'7.3'}}],
  ['10000147', {slug:'danica', icon:'Danica', profile:{title:"Winter Palace’s Attendant Shadow", description:'The head maid of Zapolyarny Palace and a steadfast protector of the Tsaritsa.', introduced:'7.3'}}],
]);
export function officialCharacterVisuals(id) {
  const entry = chars.get(String(id).replace(/^c-/, ''));
  if (!entry) return {};
  return {
    art: new URL('../assets/character-art/' + entry.slug + '.webp', import.meta.url).href,
    portrait: entry.icon ? new URL('../assets/game/UI_AvatarIcon_' + entry.icon + '.webp', import.meta.url).href : '',
    profile: entry.profile,
  };
}
