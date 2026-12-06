// Prints SQL that seeds ranking_profiles with the starting profiles.
// Usage: node scripts/export-ranking-profiles-sql.mjs > seed.sql
import { defaultRankingProfiles } from '../js/ranking-profiles-v2.mjs';
import { normalizeProfile } from '../js/scoring-v2.mjs';

const text = value => "'" + String(value).replaceAll("'", "''") + "'";
const rows = defaultRankingProfiles.map(entry => (entry.review ? '  -- needs review: ER target / base CRIT Rate\n' : '') + '  (' + [
  text(entry.slug), text(entry.character), text(entry.mode),
  // All current boards stay visible; check the ones marked "needs review" in the Console.
  text(entry.status),
  text(JSON.stringify(normalizeProfile(entry.profile))) + '::jsonb',
].join(', ') + ')');
console.log(`-- ${defaultRankingProfiles.length} starting profiles for scoring v2
insert into ranking_profiles (slug, character, mode, status, profile) values
${rows.join(',\n')}
on conflict (slug) do nothing;

insert into ranking_profile_versions (profile_id, version, profile, status, note)
select id, version, profile, status, 'Imported starting profile' from ranking_profiles
on conflict (profile_id, version) do nothing;`);
