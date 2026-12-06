import { isDevWriteLocation } from './dev-supabase.mjs?v=20261206.isolated-dev';
import { resolveIndexedUid } from './uid-profile-route.mjs?v=20261204.leyra-dev-showcase-path';

// The isolated database keeps these six synthetic profiles for ranking tests.
const rankingFixtures = new Set(["p-30ace597b089858fb0f061655267eb95","p-a528eb8363087b7adf4f0207af75722e","p-180ebb571859ab8293a98705013c2b43","p-07ade6348af58329ca5735ecc4de26b6","p-23ef2170c4df8c119831305cae307fa0","p-9f1c56effff8b3b29518980b745fe3c4"]);
export const isDirectoryProfile = row => !rankingFixtures.has(row?.id);
export const directoryProfiles = rows => rows.filter(isDirectoryProfile);

export function openDevShowcaseUid(api, uid, location) {
  return isDevWriteLocation(location) ? api('import', {uid}) : resolveIndexedUid(api, uid);
}
