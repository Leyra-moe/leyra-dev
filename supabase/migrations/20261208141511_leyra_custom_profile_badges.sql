-- Optional public decorations on already-visible Leyra profiles; never used for permissions.
create table leyra_private.profile_badge_catalogue (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(label) between 2 and 30 and label = btrim(label)
    and label ~ '^[[:alpha:][:digit:]][[:alpha:][:digit:] _.-]*[[:alpha:][:digit:]]$'
    and lower(label) not in ('owner','developer','admin','moderator','supporter','beta','member','verified','staff')),
  tone text not null check (tone in ('purple','blue','gold','green')),
  icon text not null check (icon in ('star','heart','trophy','spark')),
  min_years integer check (min_years between 1 and 10),
  created_at timestamptz not null default now()
);
create unique index profile_badge_unique_label on leyra_private.profile_badge_catalogue (lower(label));
create table leyra_private.profile_badge_grants (
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_id uuid not null references leyra_private.profile_badge_catalogue(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id,badge_id)
);
create index profile_badge_by_badge on leyra_private.profile_badge_grants (badge_id);
alter table leyra_private.profile_badge_catalogue enable row level security;
alter table leyra_private.profile_badge_grants enable row level security;
revoke all on leyra_private.profile_badge_catalogue,leyra_private.profile_badge_grants from public, anon, authenticated, service_role;
-- Existing profile function runs with service-role table SELECT privileges; the tables stay in leyra_private.
grant select on leyra_private.profile_badge_catalogue,leyra_private.profile_badge_grants to service_role;

create function public.leyra_admin_profile_badges(p_user uuid,p_session uuid,p_operation text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  label_input text := btrim(coalesce(p_data->>'label',''));
  handle_input text := lower(btrim(coalesce(p_data->>'account','')));
  badge uuid;
  target_user uuid;
  change_count integer;
  minimum_years integer;
begin
  if leyra_private.admin_role(p_user,p_session) is distinct from 'Owner' then
    return jsonb_build_object('error','forbidden');
  end if;
  if p_operation='read' then
    return (select jsonb_build_object('badges',coalesce(jsonb_agg(jsonb_build_object('id',id,'label',label,'tone',tone,'icon',icon,'minYears',min_years) order by lower(label),id),'[]'::jsonb))
      from leyra_private.profile_badge_catalogue);
  end if;
  if p_operation not in ('create','assign','revoke') or p_operation is null or jsonb_typeof(p_data) is distinct from 'object' then
    return jsonb_build_object('error','invalid_request');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('leyra-custom-profile-badges',0));
  if p_operation='create' then
    if jsonb_typeof(p_data->'label') is distinct from 'string' or label_input !~ '^[[:alpha:][:digit:]][[:alpha:][:digit:] _.-]{0,28}[[:alpha:][:digit:]]$'
      or lower(label_input) in ('owner','developer','admin','moderator','supporter','beta','member','verified','staff')
      or coalesce(p_data->>'tone','') not in ('purple','blue','gold','green')
      or coalesce(p_data->>'icon','') not in ('star','heart','trophy','spark') then
      return jsonb_build_object('error','invalid_request');
    end if;
    if p_data ? 'minYears' and p_data->'minYears' is distinct from 'null'::jsonb then
      if jsonb_typeof(p_data->'minYears') is distinct from 'number' or (p_data->>'minYears') !~ '^([1-9]|10)$' then
        return jsonb_build_object('error','invalid_request');
      end if;
      minimum_years := (p_data->>'minYears')::integer;
      if (select count(*) from leyra_private.profile_badge_catalogue where min_years is not null)>=12 then
        return jsonb_build_object('error','invalid_request');
      end if;
    end if;
    if exists(select 1 from leyra_private.profile_badge_catalogue where lower(label)=lower(label_input)) then
      return jsonb_build_object('error','invalid_request');
    end if;
    if (select count(*) from leyra_private.profile_badge_catalogue)>=100 then
      return jsonb_build_object('error','invalid_request');
    end if;
    insert into leyra_private.profile_badge_catalogue (label,tone,icon,min_years)
      values(label_input,p_data->>'tone',p_data->>'icon',minimum_years) returning id into badge;
    insert into leyra_private.admin_audit(actor,action,target,reason,previous,next)
      values(p_user,'badge-create',badge::text,'Create a profile badge',null,jsonb_build_object('label',label_input,'minYears',minimum_years));
    return jsonb_build_object('ok',true,'id',badge);
  end if;
  if handle_input !~ '^[a-z0-9][a-z0-9_.-]{2,23}$'
     or jsonb_typeof(p_data->'id') is distinct from 'string'
     or coalesce(p_data->>'id','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then
    return jsonb_build_object('error','invalid_request');
  end if;
  badge := (p_data->>'id')::uuid;
  if not exists(select from leyra_private.profile_badge_catalogue where id=badge) then
    return jsonb_build_object('error','not_found');
  end if;
  if exists(select from leyra_private.profile_badge_catalogue where id=badge and min_years is not null) then
    return jsonb_build_object('error','invalid_request');
  end if;
  select u.user_id into target_user from leyra_private.user_profiles u
    where u.username=handle_input and not exists(select from leyra_private.account_deletions d where d.user_id=u.user_id);
  if target_user is null then return jsonb_build_object('error','not_found'); end if;
  if p_operation='assign' then
    if not exists(select from leyra_private.profile_badge_grants where user_id=target_user and badge_id=badge) and
      (select count(*) from leyra_private.profile_badge_grants where user_id=target_user)>=12 then
      return jsonb_build_object('error','invalid_request');
    end if;
    insert into leyra_private.profile_badge_grants(user_id,badge_id) values(target_user,badge) on conflict do nothing;
  else
    delete from leyra_private.profile_badge_grants where user_id=target_user and badge_id=badge;
  end if;
  get diagnostics change_count = row_count;
  if change_count > 0 then
    insert into leyra_private.admin_audit(actor,action,target,reason,previous,next)
      values(p_user,'badge-'||p_operation,target_user::text,'Update a decorative profile badge',
        jsonb_build_object('badgeId',badge,'assigned',p_operation='revoke'),
        jsonb_build_object('badgeId',badge,'assigned',p_operation='assign'));
  end if;
  return jsonb_build_object('ok',true,'changed',change_count>0);
end
$function$;
revoke all on function public.leyra_admin_profile_badges(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.leyra_admin_profile_badges(uuid,uuid,text,jsonb) to service_role;

do $migration$
declare
  definition text := pg_get_functiondef('public.leyra_user_profile(text,uuid,uuid)'::regprocedure);
  anchor constant text := $anchor$'role',coalesce(r.role,'Member'),$anchor$;
  addition constant text := $part$'badges',coalesce((select jsonb_agg(jsonb_build_object('label',b.label,'tone',b.tone,'icon',b.icon) order by b.created_at,b.id)
    from leyra_private.profile_badge_catalogue b where
      (b.min_years is null and exists(select from leyra_private.profile_badge_grants g where g.user_id=u.user_id and g.badge_id=b.id))
      or (b.min_years is not null and ((a.created_at at time zone 'UTC') + make_interval(years => b.min_years)) <= (statement_timestamp() at time zone 'UTC'))),'[]'::jsonb),
    $part$;
begin
  if (length(definition)-length(replace(definition,anchor,'')))<>length(anchor) or position('''badges''' in definition)>0 then
    raise exception 'Leyra user profile changed: review the decorative badge migration';
  end if;
  execute replace(definition,anchor,anchor||addition);
end
$migration$;
