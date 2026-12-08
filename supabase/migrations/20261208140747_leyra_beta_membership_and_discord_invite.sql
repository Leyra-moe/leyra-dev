-- Expose only the persistent membership bit on profiles already visible to the viewer.
-- Existing membership, primary roles, closed-beta mode, and RPC grants are unchanged.
do $migration$
declare
  definition text := pg_get_functiondef('public.leyra_user_profile(text,uuid,uuid)'::regprocedure);
  anchor constant text := $anchor$'role',coalesce(r.role,'Member'),$anchor$;
  addition constant text := $part$'betaTester',exists(select 1 from leyra_private.beta_testers beta where beta.user_id=u.user_id),
    $part$;
begin
  if strpos(definition, addition) > 0 then return; end if;
  if (length(definition) - length(replace(definition, anchor, ''))) <> length(anchor)
     or position('''betaTester''' in definition) > 0 then
    raise exception 'Leyra user profile changed: review the beta badge migration before applying it';
  end if;
  execute replace(definition, anchor, anchor || addition);
end
$migration$;

create table if not exists leyra_private.discord_community_link (
  singleton boolean primary key default true check (singleton),
  url text check (url is null or url ~ '^https://discord[.]gg/[A-Za-z0-9_-]{1,64}$')
);
alter table leyra_private.discord_community_link enable row level security;
revoke all on table leyra_private.discord_community_link from public, anon, authenticated, service_role;
insert into leyra_private.discord_community_link (singleton) values (true) on conflict (singleton) do nothing;

create or replace function public.leyra_discord_invite()
returns jsonb language sql stable security definer set search_path = ''
as $function$
  select pg_catalog.jsonb_build_object('url', url) from leyra_private.discord_community_link where singleton;
$function$;
revoke all on function public.leyra_discord_invite() from public, anon, authenticated;
grant execute on function public.leyra_discord_invite() to service_role;

create or replace function public.leyra_admin_discord(
  p_user uuid, p_session uuid, p_operation text, p_url text default null
) returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  old_url text;
  new_url text := nullif(p_url, '');
begin
  if leyra_private.admin_role(p_user,p_session) is distinct from 'Owner' then
    return pg_catalog.jsonb_build_object('error','forbidden');
  end if;
  if p_operation = 'read' then return public.leyra_discord_invite(); end if;
  if p_operation is distinct from 'save' or p_url is null or (
    new_url is not null and (pg_catalog.length(new_url) > 87 or new_url !~ '^https://discord[.]gg/[A-Za-z0-9_-]{1,64}$')
  ) then
    return pg_catalog.jsonb_build_object('error','invalid_request');
  end if;
  select url into strict old_url from leyra_private.discord_community_link where singleton for update;
  if old_url is distinct from new_url then
    update leyra_private.discord_community_link set url = new_url where singleton;
    insert into leyra_private.admin_audit(actor,action,target,reason,previous,next)
      values(p_user,'discord-invite','site','Change the public Discord community link',
        pg_catalog.jsonb_build_object('configured',old_url is not null),
        pg_catalog.jsonb_build_object('configured',new_url is not null));
  end if;
  return pg_catalog.jsonb_build_object('url',new_url);
end
$function$;
revoke all on function public.leyra_admin_discord(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.leyra_admin_discord(uuid,uuid,text,text) to service_role;
