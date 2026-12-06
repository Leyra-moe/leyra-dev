-- Reviewed ER targets and base CRIT Rate for the 16 newer leaderboards.
-- Run once in the Supabase SQL editor (Dev first), then press Recalculate in Console › Leaderboards.
-- Each change is saved as a new version, so it can be restored from the Console.
begin;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 120, 'critBase', 24.2), version = version + 1, updated_at = now() where slug = 'columbina-dps' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 160, 'critBase', 24.2), version = version + 1, updated_at = now() where slug = 'columbina' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 120, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'cryo-traveler' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 180, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'cryo-traveler-support' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 160, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'durin' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 140, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'flins' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 140, 'critBase', 24.2), version = version + 1, updated_at = now() where slug = 'ineffa' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 140, 'critBase', 24.2), version = version + 1, updated_at = now() where slug = 'linnea' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 120, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'lohen' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 120, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'mitya' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 110, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'nefer' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 140, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'odette' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 120, 'critBase', 24.2), version = version + 1, updated_at = now() where slug = 'sandrone' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 110, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'varka' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 120, 'critBase', 24.2), version = version + 1, updated_at = now() where slug = 'vesna' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
with updated as (update ranking_profiles set profile = profile || jsonb_build_object('erTarget', 110, 'critBase', 5), version = version + 1, updated_at = now() where slug = 'zibai' returning id, version, profile, status)
insert into ranking_profile_versions (profile_id, version, profile, status, note) select id, version, profile, status, 'Reviewed ER target and base CRIT Rate' from updated;
commit;
