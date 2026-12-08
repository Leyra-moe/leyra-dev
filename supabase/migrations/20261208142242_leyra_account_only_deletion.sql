-- Account deletion never cascades into public Genshin Showcase removal.
-- UID-specific moderation and player opt-out functions are intentionally unchanged.
do $migration$
declare
  definition text := pg_get_functiondef('public.leyra_admin_prepare_account_removal(uuid,uuid,uuid,text,boolean)'::regprocedure);
  prior constant text := $previous$  insert into leyra_private.account_deletions(user_id,remove_showcases) values(requested.user_id,requested.remove_showcases)
    on conflict(user_id) do nothing;
  if (select remove_showcases from leyra_private.account_deletions where user_id=requested.user_id) then
    for owned_id in select profile_id from leyra_private.showcase_owners where user_id=requested.user_id order by profile_id loop
      perform public.leyra_approve_removal(owned_id);
    end loop;
  end if;$previous$;
  replacement constant text := $replacement$  insert into leyra_private.account_deletions(user_id, remove_showcases) values(requested.user_id,false)
    on conflict (user_id) do update set remove_showcases=false;$replacement$;
begin
  if position(prior in definition)=0 then raise exception 'Review leyra_admin_prepare_account_removal before applying Showcase retention'; end if;
  execute replace(replace(definition,prior,replacement), E'  owned_id text;\n','');
end
$migration$;

do $migration$
declare
  definition text := pg_get_functiondef('public.leyra_account_change(uuid,uuid,text,text,text,text,boolean)'::regprocedure);
  prior constant text := $previous$    insert into leyra_private.account_deletions(user_id, remove_showcases) values(p_user,p_remove)
      on conflict (user_id) do nothing;
    if (select remove_showcases from leyra_private.account_deletions where user_id = p_user) then
      for owned_id in select profile_id from leyra_private.showcase_owners where user_id = p_user order by profile_id loop
        perform public.leyra_approve_removal(owned_id);
      end loop;
    end if;$previous$;
  replacement constant text := $replacement$    insert into leyra_private.account_deletions(user_id, remove_showcases) values(p_user,false)
      on conflict (user_id) do update set remove_showcases=false;$replacement$;
begin
  if position(prior in definition)=0 then raise exception 'Review leyra_account_change before applying Showcase retention'; end if;
  execute replace(replace(definition,prior,replacement), E'  owned_id text;\n','');
end
$migration$;

create function public.leyra_admin_prepare_delete_account(p_user uuid,p_session uuid,p_target uuid,p_reason text,p_confirm boolean,p_typed text) returns jsonb language plpgsql set search_path to '' as $$
declare prior boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended('leyra-admin-mutations',0));
  if leyra_private.admin_role(p_user,p_session) is distinct from 'Owner' then return '{"error":"forbidden"}'; end if;
  if leyra_private.session_created(p_user,p_session) <= now()-interval '10 minutes' then return '{"error":"recent_admin_auth_required"}'; end if;
  if p_target is null or p_confirm is distinct from true or p_typed is distinct from p_target::text or p_reason is null or not leyra_private.admin_text(btrim(p_reason),5,320) then return '{"error":"invalid_request"}'; end if;
  if p_target=p_user then return '{"error":"protected_account"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended('leyra-account:'||p_target::text,0));
  if not exists(select from auth.users where id=p_target) then return '{"error":"not_found"}'; end if;
  if exists(select from leyra_private.user_profile_roles where user_id=p_target and role='Owner') then return '{"error":"protected_account"}'; end if;
  select remove_showcases into prior from leyra_private.account_deletions where user_id=p_target;
  if prior is true then return '{"error":"conflicting_account_deletion"}'; end if;
  if exists(select from leyra_private.saved_builds where owner_id=p_target and is_public) then return '{"error":"showcase_snapshot_present"}'; end if;
  insert into leyra_private.account_deletions(user_id,remove_showcases) values(p_target,false) on conflict(user_id) do nothing;
  insert into leyra_private.admin_audit(actor,action,target,reason,next) values(p_user,'delete-account',p_target::text,btrim(p_reason),jsonb_build_object('prepared',true,'removeShowcases',false,'retry',prior is not null));
  return jsonb_build_object('userId',p_target);
end; $$;
revoke all on function public.leyra_admin_prepare_delete_account(uuid,uuid,uuid,text,boolean,text) from public, anon, authenticated;
grant execute on function public.leyra_admin_prepare_delete_account(uuid,uuid,uuid,text,boolean,text) to service_role;
