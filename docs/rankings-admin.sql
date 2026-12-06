-- Leyra · Console › Leaderboards (scoring v2)
-- Run once in the Supabase SQL editor. Afterwards seed the profiles with
-- `node scripts/export-ranking-profiles-sql.mjs > seed.sql` from leyra-dev.

create table if not exists ranking_profiles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  character text not null,
  mode text not null,
  status text not null default 'draft' check (status in ('draft','active','hidden')),
  profile jsonb not null,
  version int not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create table if not exists ranking_profile_versions (
  id bigint generated always as identity primary key,
  profile_id uuid not null references ranking_profiles on delete cascade,
  version int not null,
  profile jsonb not null,
  status text not null,
  note text,
  created_at timestamptz not null default now(),
  created_by uuid,
  unique (profile_id, version)
);

-- v2 scores per ranking. The public leaderboard can switch to this table later.
create table if not exists ranking_scores (
  ranking_slug text not null references ranking_profiles(slug) on delete cascade on update cascade,
  build_id text not null,
  score numeric(6,1) not null,
  cv numeric(6,1) not null,
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (ranking_slug, build_id)
);
create index if not exists ranking_scores_order on ranking_scores (ranking_slug, score desc, cv desc, submitted_at);

alter table ranking_profiles enable row level security;
alter table ranking_profile_versions enable row level security;
alter table ranking_scores enable row level security;

-- ADAPT THIS VIEW to the table that stores leaderboard builds.
-- One row per build:
--   id           text  — the build id the site opens ('b-…')
--   character    text  — as in ranking_profiles.character
--   player_name  text
--   submitted_at timestamptz
--   artifacts    jsonb — {"Flower":{"mainStat":"HP 4780","substats":[["CRIT Rate","3.9%"], …]}, "Plume":…, "Sands":…, "Goblet":…, "Circlet":…}
--   display      jsonb — table fields of the public leaderboard: playerName, playerId, playerAvatar,
--                        characterId, characterArtwork, weaponId, weaponName, weaponIcon, weaponLevel,
--                        weaponRefinement, constellations, artifactSets [{id,name,pieces,icon}], setBonuses
--                        region ('EU', 'ASIA', 'NA', 'TW/HK/MO'), stats: the character's totals as on the
--                        build card, e.g. {"HP": 18042, "ATK": 2207, "Elemental Mastery": 261,
--                        "Energy Recharge": "105.2%", "CRIT Rate": "78.3%", "CRIT DMG": "272.1%",
--                        "Pyro DMG Bonus": "46.6%"}
-- Until it is adapted it returns no rows, so saving works and recalculates 0 builds.
create or replace view ranking_build_source as
  select null::text as id, null::text as character, null::text as player_name,
         null::timestamptz as submitted_at, null::jsonb as artifacts, null::jsonb as display
  where false;

create or replace function admin_rankings(p_user uuid, p_operation text, p_data jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text := p_data->>'slug';
  v_row ranking_profiles%rowtype;
  v_version int;
  v_old ranking_profile_versions%rowtype;
  v_limit int := least(greatest(coalesce((p_data->>'limit')::int, 500), 1), 500);
begin
  if p_operation = 'list' then
    return jsonb_build_object('rows', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', p.slug, 'character', p.character, 'mode', p.mode, 'status', p.status,
        'version', p.version, 'updatedAt', p.updated_at, 'profile', p.profile,
        'builds', (select count(*) from ranking_scores s where s.ranking_slug = p.slug))
        order by p.character, p.mode)
      from ranking_profiles p), '[]'::jsonb));
  end if;

  select * into v_row from ranking_profiles where slug = v_slug;

  if p_operation = 'get' then
    if not found then return jsonb_build_object('error', 'not_found'); end if;
    return jsonb_build_object(
      'ranking', jsonb_build_object('slug', v_row.slug, 'character', v_row.character, 'mode', v_row.mode,
        'status', v_row.status, 'version', v_row.version, 'updatedAt', v_row.updated_at, 'profile', v_row.profile),
      -- Preview set: the current top 20, or the 20 newest builds before the first calculation.
      'builds', coalesce((
        select jsonb_agg(jsonb_build_object('id', b.id, 'playerName', b.player_name, 'submittedAt', b.submitted_at, 'artifacts', b.artifacts))
        from (
          select src.* from ranking_build_source src
          left join ranking_scores s on s.ranking_slug = v_slug and s.build_id = src.id
          where src.character = v_row.character
          order by s.score desc nulls last, src.submitted_at desc
          limit 20) b), '[]'::jsonb));
  end if;

  if p_operation = 'versions' then
    if not found then return jsonb_build_object('error', 'not_found'); end if;
    return jsonb_build_object('rows', coalesce((
      select jsonb_agg(jsonb_build_object('version', v.version, 'status', v.status, 'note', v.note, 'at', v.created_at) order by v.version desc)
      from (select * from ranking_profile_versions where profile_id = v_row.id order by version desc limit 50) v), '[]'::jsonb));
  end if;

  if p_operation = 'save' then
    -- Lock the row so two editors cannot both save on top of the same version.
    select * into v_row from ranking_profiles where slug = v_slug for update;
    if coalesce(v_row.version, 0) <> (p_data->>'baseVersion')::int then
      return jsonb_build_object('error', 'ranking_conflict');
    end if;
    v_version := coalesce(v_row.version, 0) + 1;
    insert into ranking_profiles (slug, character, mode, status, profile, version, updated_at, updated_by)
      values (v_slug, p_data->>'character', p_data->>'mode', p_data->>'status', p_data->'profile', v_version, now(), p_user)
      on conflict (slug) do update set character = excluded.character, mode = excluded.mode, status = excluded.status,
        profile = excluded.profile, version = excluded.version, updated_at = excluded.updated_at, updated_by = excluded.updated_by
      returning * into v_row;
    insert into ranking_profile_versions (profile_id, version, profile, status, note, created_by)
      values (v_row.id, v_version, v_row.profile, v_row.status, nullif(p_data->>'note', ''), p_user);
    return jsonb_build_object('version', v_version);
  end if;

  if p_operation = 'restore' then
    select * into v_row from ranking_profiles where slug = v_slug for update;
    if not found then return jsonb_build_object('error', 'not_found'); end if;
    select * into v_old from ranking_profile_versions where profile_id = v_row.id and version = (p_data->>'version')::int;
    if not found then return jsonb_build_object('error', 'not_found'); end if;
    v_version := v_row.version + 1;
    update ranking_profiles set profile = v_old.profile, status = v_old.status, version = v_version, updated_at = now(), updated_by = p_user
      where id = v_row.id;
    insert into ranking_profile_versions (profile_id, version, profile, status, note, created_by)
      values (v_row.id, v_version, v_old.profile, v_old.status, 'Restored v' || v_old.version, p_user);
    return jsonb_build_object('version', v_version, 'profile', v_old.profile);
  end if;

  if p_operation = 'builds' then
    if not found then return jsonb_build_object('error', 'not_found'); end if;
    return jsonb_build_object('rows', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'submittedAt', b.submitted_at, 'artifacts', b.artifacts) order by b.id)
      from (select * from ranking_build_source where character = v_row.character and id > coalesce(p_data->>'after', '')
            order by id limit v_limit) b), '[]'::jsonb));
  end if;

  if p_operation = 'scores' then
    if not found then return jsonb_build_object('error', 'not_found'); end if;
    if coalesce((p_data->>'reset')::boolean, false) then
      delete from ranking_scores where ranking_slug = v_slug;
    end if;
    insert into ranking_scores (ranking_slug, build_id, score, cv, submitted_at, updated_at)
      select v_slug, s->>'id', (s->>'score')::numeric, (s->>'cv')::numeric, (s->>'submittedAt')::timestamptz, now()
      from jsonb_array_elements(coalesce(p_data->'scores', '[]'::jsonb)) s
      on conflict (ranking_slug, build_id) do update set score = excluded.score, cv = excluded.cv,
        submitted_at = excluded.submitted_at, updated_at = excluded.updated_at;
    return jsonb_build_object('ok', true);
  end if;

  return jsonb_build_object('error', 'invalid_request');
end;
$$;

-- Only the Edge Function (service role) may call it; the role check happens there.
revoke all on function admin_rankings(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function admin_rankings(uuid, text, jsonb) to service_role;

-- Public leaderboard reads (active rankings only).
create or replace function public_rankings(p_operation text, p_data jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_row ranking_profiles%rowtype;
  v_offset int := least(greatest(coalesce((p_data->>'offset')::int, 0), 0), 100000);
  v_limit int := least(greatest(coalesce((p_data->>'limit')::int, 20), 1), 50);
begin
  if p_operation = 'boards' then
    return jsonb_build_object('rows', coalesce((
      select jsonb_agg(jsonb_build_object('slug', slug, 'character', character, 'mode', mode, 'profile', profile) order by character, mode)
      from ranking_profiles where status = 'active'), '[]'::jsonb));
  end if;
  if p_operation = 'board' then
    select * into v_row from ranking_profiles where slug = p_data->>'slug' and status = 'active';
    if not found then return jsonb_build_object('error', 'not_found'); end if;
    return jsonb_build_object(
      'ranking', jsonb_build_object('slug', v_row.slug, 'character', v_row.character, 'mode', v_row.mode, 'version', v_row.version, 'profile', v_row.profile),
      'total', (select count(*) from ranking_scores where ranking_slug = v_row.slug),
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object('id', b.build_id, 'score', b.score, 'cv', b.cv, 'display', b.display) order by b.score desc, b.cv desc, b.submitted_at nulls last, b.build_id)
        from (
          select s.build_id, s.score, s.cv, s.submitted_at, src.display
          from ranking_scores s left join ranking_build_source src on src.id = s.build_id
          where s.ranking_slug = v_row.slug
          order by s.score desc, s.cv desc, s.submitted_at nulls last, s.build_id
          offset v_offset limit v_limit) b), '[]'::jsonb));
  end if;
  if p_operation = 'find' then
    -- Rank of a player's best build on an active board, by player id or exact name (case-insensitive).
    select * into v_row from ranking_profiles where slug = p_data->>'slug' and status = 'active';
    if not found then return jsonb_build_object('error', 'not_found'); end if;
    return jsonb_build_object('total', (select count(*) from ranking_scores where ranking_slug = v_row.slug), 'rank', (
      select min(r.rank) from (
        select row_number() over (order by s.score desc, s.cv desc, s.submitted_at nulls last, s.build_id) as rank, src.display
        from ranking_scores s left join ranking_build_source src on src.id = s.build_id
        where s.ranking_slug = v_row.slug) r
      where (p_data ? 'playerId' and r.display->>'playerId' = p_data->>'playerId')
         or (p_data ? 'name' and lower(r.display->>'playerName') = lower(p_data->>'name'))));
  end if;
  return jsonb_build_object('error', 'invalid_request');
end;
$$;

revoke all on function public_rankings(text, jsonb) from public, anon, authenticated;
grant execute on function public_rankings(text, jsonb) to service_role;
