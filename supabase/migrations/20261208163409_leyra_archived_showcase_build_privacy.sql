begin;

-- A private import can exist only while it is outside the last verified in-game Showcase.
alter table public.leyra_builds add column archive_private boolean not null default false;
alter table public.leyra_builds add constraint leyra_build_archive_private_inactive check (not archive_private or not is_current);
create function leyra_private.reset_showcase_archive_privacy() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.is_current then new.archive_private := false; end if;
  return new;
end;
$$;
revoke all on function leyra_private.reset_showcase_archive_privacy() from public, anon, authenticated;
create trigger leyra_clear_current_archive_privacy
  before update of is_current on public.leyra_builds
  for each row when (new.is_current and old.archive_private)
  execute function leyra_private.reset_showcase_archive_privacy();

-- This view replaces only the public-facing readers. The V2 ranking source is
-- already restricted to current builds; the constraint above makes private rows ineligible.
create view leyra_private.visible_showcase_builds with (security_invoker = true) as
  select * from public.leyra_builds where not archive_private;
revoke all on leyra_private.visible_showcase_builds from public, anon, authenticated;
grant select on leyra_private.visible_showcase_builds to service_role;

CREATE OR REPLACE FUNCTION public.leyra_read(p_action text, p_id text DEFAULT ''::text, p_query text DEFAULT ''::text, p_sort text DEFAULT ''::text, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  result jsonb;
  character_key text;
  page_offset integer := greatest(0, least(p_offset, 100000));
begin
  if p_action = 'home' then
    select jsonb_build_object(
      'players', (select count(*) from public.leyra_profiles),
      'builds', (select count(*) from leyra_private.visible_showcase_builds b join public.leyra_profiles p on p.id = b.player_id),
      'recent', coalesce((select jsonb_agg(item) from (
        select id, last_four as "uidLastFour", display_name as name, avatar, region, adventure_rank as rank, updated_at as "updatedAt",
          (select count(*) from leyra_private.visible_showcase_builds where player_id = p.id) as "buildCount"
        from public.leyra_profiles p order by updated_at desc, id limit 5
      ) item), '[]'::jsonb)) into result;
  elsif p_action = 'players' then
    with matches as (
      select id, last_four as "uidLastFour", display_name as name, avatar, region, adventure_rank as rank, updated_at as "updatedAt",
        case when jsonb_typeof(p.profile_stats->'achievements') = 'number' then p.profile_stats->'achievements' end as achievements,
        (select count(*) from leyra_private.visible_showcase_builds where player_id = p.id) as "buildCount"
      from public.leyra_profiles p
      where (strpos(lower(display_name), lower(p_query)) > 0 or last_four = p_query)
    ), rows as (
      select * from matches order by
        case when p_sort = 'rank' then rank end desc nulls last,
        case when p_sort = 'builds' then "buildCount" end desc nulls last,
        case when p_sort = 'name' then lower(name) end asc nulls last,
        "updatedAt" desc, id limit 20 offset page_offset
    )
    select jsonb_build_object('total', (select count(*) from matches),
      'rows', coalesce((select jsonb_agg(rows) from rows), '[]'::jsonb)) into result;
  elsif p_action = 'profile' then
    select jsonb_build_object('id', p.id, 'uidLastFour', p.last_four, 'name', p.display_name,
      'avatar', p.avatar, 'region', p.region, 'namecard', p.namecard, 'rank', p.adventure_rank,
      'updatedAt', p.updated_at, 'stats', p.profile_stats,
      'requiresUid', not exists (select from leyra_private.profile_uids u where u.profile_id = p.id),
      'nextRefreshAt', greatest(p.refresh_after, (select expires_at from public.leyra_limits where key = 'uid:' || p.id)),
      'showcase', coalesce((select jsonb_agg(jsonb_build_object('id', b.id,
        'name', b.payload->'name', 'portrait', b.payload->'portrait', 'current', b.is_current, 'updatedAt', b.updated_at, 'artwork', b.payload->'artwork', 'element', b.payload->'element',
        'rarity', b.payload->'rarity', 'weaponType', b.payload->'weaponType', 'friendship', b.payload->'friendship') order by b.is_current desc, b.updated_at desc, b.id)
        from leyra_private.visible_showcase_builds b where b.player_id = p.id), '[]'::jsonb))
    into result from public.leyra_profiles p where p.id = p_id;
  elsif p_action = 'build' then
    select b.character_id into character_key from leyra_private.visible_showcase_builds b where b.id = p_id;
    select b.payload || jsonb_build_object('id', b.id, 'playerId', p.id, 'playerName', p.display_name,
      'uidLastFour', p.last_four, 'region', p.region, 'updatedAt', b.updated_at, 'current', b.is_current, 'totalCv', b.total_cv, 'rank', r.place,
      'topPercent', ceil(1000 * r.place::numeric / nullif(r.population, 0)) / 10)
    into result from leyra_private.visible_showcase_builds b join public.leyra_profiles p on p.id = b.player_id
    left join public.leyra_ranked(character_key) r on r.build_id = b.id
    where b.id = p_id;
  elsif p_action = 'leaderboard' then
    with ranked as (select * from public.leyra_regional_ranking(p_id, p_sort)),
    matches as (select * from ranked where strpos(lower(player_name), lower(p_query)) > 0 or last_four = p_query),
    rows as (select * from matches order by place, build_id limit 20 offset page_offset)
    select jsonb_build_object('eligible', coalesce((select max(population) from ranked), 0),
      'total', (select count(*) from matches), 'rows', coalesce((select jsonb_agg(jsonb_build_object(
        'id', build_id, 'playerName', player_name, 'uidLastFour', last_four, 'totalCv', cv,
        'region', region, 'rank', place, 'topPercent', ceil(1000 * place::numeric / population) / 10) order by place, build_id) from rows), '[]'::jsonb))
    into result;
  end if;
  return result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.leyra_ranked(p_character text)
 RETURNS TABLE(build_id text, player_name text, last_four text, cv numeric, place bigint, population bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select b.id, p.display_name, p.last_four, b.total_cv,
    rank() over (order by b.total_cv desc), count(*) over ()
  from leyra_private.visible_showcase_builds b join public.leyra_profiles p on p.id = b.player_id
  where b.character_id = p_character and b.total_cv is not null;
$function$;

CREATE OR REPLACE FUNCTION public.leyra_regional_ranking(p_character text, p_region text)
 RETURNS TABLE(build_id text, player_name text, last_four text, region text, cv numeric, place bigint, population bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select b.id, p.display_name, p.last_four, p.region, b.total_cv,
    rank() over (order by b.total_cv desc), count(*) over ()
  from leyra_private.visible_showcase_builds b join public.leyra_profiles p on p.id = b.player_id
  where b.character_id = p_character and b.total_cv is not null
    and (p_region in ('global', 'updated', '') or p.region = p_region);
$function$;

CREATE OR REPLACE FUNCTION public.leyra_build_score(p_character text DEFAULT ''::text, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
-- Useful roll ceiling per slot: one initial roll per possible useful line, plus five upgrades.
-- Each of the five artifact slots contributes equally to the normalized substat score.
with candidates as (
 select distinct on (b.player_id,b.character_id) b.id,b.player_id,b.character_id,b.payload,b.total_cv,p.display_name,p.avatar
 from leyra_private.visible_showcase_builds b join public.leyra_profiles p on p.id=b.player_id
 where (p_character='' or (p_character='Arlecchino Vaporize' and b.payload->>'name'='Arlecchino') or (p_character='Kaedehara Kazuha' and b.payload->>'name'='Kazuha') or b.payload->>'name'=p_character)
 order by b.player_id,b.character_id,b.updated_at desc,b.id
), ranked as (
 select c.*,s.*,rank() over(order by s.score desc) as place
 from candidates c cross join lateral leyra_private.evaluate_artifact_score(c.payload,false) s
), page as (
 select * from ranked order by place,id limit 20 offset greatest(0,least(p_offset,100000))
)
select jsonb_build_object('scoreVersion',3,'total',(select count(*) from ranked),'rows',coalesce((select jsonb_agg(jsonb_build_object('id',id,'rank',place,'playerId',player_id,'playerName',display_name,'playerAvatar',avatar,'characterName',payload->>'name','characterArtwork',payload->>'portrait','score',score,'scoreVersion',3,'statWeights',stat_weights,'scoreModel',score_model,'buildRole',build_role,'teamType',team_type,'em',null::numeric,'er',null::numeric,'emPoints',null::numeric,'erPoints',null::numeric,'substatPoints',round(substat_points,2),'mainstatPoints',round(mainstat_points,2),'substatMaxPoints',substat_max_points,'mainstatMaxPoints',mainstat_max_points,'substatRv',substat_score,'mainstatRv',main_bonus,'totalRv',total_rv,'cv',total_cv,'characterId',character_id,'critRate',(select coalesce(sum(rtrim(st.value->>1,'%')::numeric),0) from jsonb_each(case when jsonb_typeof(payload->'artifacts')='object' then payload->'artifacts' else '{}'::jsonb end) a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.value->'substats')='array' then a.value->'substats' else '[]'::jsonb end) st where st.value->>0='CRIT Rate' and st.value->>1 ~ '^[0-9]+(\.[0-9]+)?%?$'),'critDmg',(select coalesce(sum(rtrim(st.value->>1,'%')::numeric),0) from jsonb_each(case when jsonb_typeof(payload->'artifacts')='object' then payload->'artifacts' else '{}'::jsonb end) a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.value->'substats')='array' then a.value->'substats' else '[]'::jsonb end) st where st.value->>0='CRIT DMG' and st.value->>1 ~ '^[0-9]+(\.[0-9]+)?%?$'),'weaponIcon',payload->'weapon'->>'icon','weaponName',payload->'weapon'->>'name','weaponId',payload->'weapon'->'itemId','weaponLevel',payload->'weapon'->'level','weaponRefinement',payload->'weapon'->'refinement','weaponPromote',payload->'weapon'->'promote','constellations',payload->'constellations','artifactSets',coalesce((select jsonb_agg(jsonb_build_object('id',set_id,'pieces',case when pieces>=4 then 4 else 2 end,'icon',icon) order by pieces desc,set_id) from (select a.value->>'setId' as set_id,count(*) as pieces,coalesce(max(a.value->>'icon') filter(where a.key='Flower'),min(a.value->>'icon')) as icon from jsonb_each(case when jsonb_typeof(payload->'artifacts')='object' then payload->'artifacts' else '{}'::jsonb end) a where a.value->>'setId' ~ '^[1-9][0-9]{0,8}$' group by a.value->>'setId' having count(*)>=2) sets),'[]'::jsonb),'setBonuses',payload->'setBonuses','stats',coalesce((select jsonb_object_agg(st.value->>0,st.value->1) from jsonb_array_elements(case when jsonb_typeof(payload->'stats')='array' then payload->'stats' else '[]'::jsonb end) st where st.value->>0 in ('Max HP','ATK','DEF','Elemental Mastery','Energy Recharge','CRIT Rate','CRIT DMG')),'{}'::jsonb)) order by place,id) from page),'[]'::jsonb));
$function$;

CREATE OR REPLACE FUNCTION leyra_private.profile_builds(p_user uuid)
 RETURNS TABLE(id text, label text, portrait text, kind text, visible boolean)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select b.id, b.payload->>'name', coalesce(b.payload->>'portrait',b.payload->>'artwork'),
    case when b.is_current then 'Current' else 'Retained' end, not b.archive_private
  from leyra_private.showcase_owners o join public.leyra_builds b on b.player_id = o.profile_id
  where o.user_id = p_user
  union all
  select s.id, s.build_name, coalesce(s.snapshot->>'portrait',s.snapshot->>'artwork'), 'Saved', s.is_public
  from leyra_private.showcase_owners o join leyra_private.saved_builds s
    on s.profile_id = o.profile_id and s.owner_id = o.user_id
  where o.user_id = p_user;
$function$;

CREATE OR REPLACE FUNCTION public.leyra_saved_change(p_action text, p_id text, p_build text, p_user uuid, p_session uuid, p_name text DEFAULT NULL::text, p_public boolean DEFAULT NULL::boolean, p_updated timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  target text;
begin
  perform pg_advisory_xact_lock(hashtextextended('leyra-account:' || p_user::text, 0));
  perform pg_advisory_xact_lock(hashtextextended(p_id, 0));
  if not leyra_private.saved_build_owner(p_id,p_user,p_session) then
    return jsonb_build_object('error','ownership_required');
  end if;
  if p_action in ('create','rename') and (p_name is null or char_length(btrim(p_name)) not between 1 and 60 or p_name ~ '[[:cntrl:]]') then
    return jsonb_build_object('error','invalid_build_name');
  end if;
  if p_action in ('create','rename') and p_name ~ '[0-9]{9,}' then
    return jsonb_build_object('error','build_name_uid');
  end if;
  if p_action in ('create','visibility') and p_public is null then
    return jsonb_build_object('error','invalid_request');
  end if;
  if p_action = 'create' then
    if (select count(*) from leyra_private.saved_builds where profile_id = p_id and owner_id = p_user) >= 100 then
      return jsonb_build_object('error','saved_build_limit');
    end if;
    insert into leyra_private.saved_builds(profile_id,owner_id,build_name,is_public,character_id,total_cv,snapshot,build_updated_at)
    select b.player_id,p_user,btrim(p_name),p_public,b.character_id,b.total_cv,b.payload,b.updated_at
    from public.leyra_builds b where b.id = p_build and b.player_id = p_id and b.updated_at = p_updated and not b.archive_private
    returning id into target;
    if target is null then return jsonb_build_object('error','build_changed'); end if;
  elsif p_action = 'delete' then
    delete from leyra_private.saved_builds where id = p_build and profile_id = p_id and owner_id = p_user returning id into target;
  elsif p_action in ('rename','visibility') then
    update leyra_private.saved_builds
    set build_name = case when p_action = 'rename' then btrim(p_name) else build_name end,
      is_public = case when p_action = 'visibility' then p_public else is_public end
    where id = p_build and profile_id = p_id and owner_id = p_user returning id into target;
  else
    return jsonb_build_object('error','invalid_request');
  end if;
  return case when target is null then jsonb_build_object('error','not_found') else jsonb_build_object('id',target) end;
end;
$function$;

create function public.leyra_archive_build(p_user uuid, p_session uuid, p_action text, p_id text,
  p_build text default null, p_private boolean default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  build_row public.leyra_builds%rowtype;
begin
  if p_id is null or p_id !~ '^p-[a-f0-9]{32}$' or p_action is null
    or p_action not in ('list','get','visibility','delete') then
    return jsonb_build_object('error','invalid_request');
  end if;
  if p_action in ('visibility','delete') then
    -- Same per-profile lock as the Enka refresh, so current-state checks and writes can't race.
    perform pg_advisory_xact_lock(hashtextextended(p_id, 0));
    perform 1 from leyra_private.showcase_owners where profile_id=p_id and user_id=p_user for share;
  end if;
  if not leyra_private.saved_build_owner(p_id,p_user,p_session)
    or exists (select from public.leyra_opt_outs where profile_id=p_id) then
    return jsonb_build_object('error','not_found');
  end if;
  if p_action='list' then
    return jsonb_build_object('canManage',true,'builds',coalesce((
      select jsonb_agg(jsonb_build_object('id',b.id,'name',b.payload->'name','portrait',b.payload->'portrait',
        'artwork',b.payload->'artwork','element',b.payload->'element','rarity',b.payload->'rarity',
        'weaponType',b.payload->'weaponType','friendship',b.payload->'friendship',
        'updatedAt',b.updated_at,'current',false,'archivePrivate',true) order by b.updated_at desc,b.id)
      from public.leyra_builds b where b.player_id=p_id and b.archive_private and not b.is_current
    ),'[]'::jsonb));
  end if;
  if p_build is null or p_build !~ '^b-[a-f0-9]{32}$' or (p_action='visibility' and p_private is null) then
    return jsonb_build_object('error','invalid_request');
  end if;
  select * into build_row from public.leyra_builds where id=p_build and player_id=p_id;
  if not found then return jsonb_build_object('error','not_found'); end if;
  if build_row.is_current then return jsonb_build_object('error','active_showcase_build'); end if;
  if p_action='get' then
    if not build_row.archive_private then return jsonb_build_object('error','not_found'); end if;
    return (
      select build_row.payload || jsonb_build_object('id',build_row.id,'playerId',p.id,
        'playerName',p.display_name,'uidLastFour',p.last_four,'region',p.region,
        'updatedAt',build_row.updated_at,'current',false,'totalCv',build_row.total_cv,'archivePrivate',true)
      from public.leyra_profiles p where p.id=p_id);
  elsif p_action='visibility' then
    update public.leyra_builds set archive_private=p_private where id=p_build and player_id=p_id and not is_current;
    if not found then return jsonb_build_object('error','active_showcase_build'); end if;
    return jsonb_build_object('ok',true,'archivePrivate',p_private);
  else
    delete from public.leyra_builds where id=p_build and player_id=p_id and not is_current;
    if not found then return jsonb_build_object('error','active_showcase_build'); end if;
    return jsonb_build_object('ok',true,'deleted',true);
  end if;
end;
$$;

revoke all on function public.leyra_archive_build(uuid,uuid,text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.leyra_archive_build(uuid,uuid,text,text,text,boolean) to service_role;

commit;
