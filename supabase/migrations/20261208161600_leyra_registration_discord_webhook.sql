begin;

-- Private configuration; only the Owner RPC can write it. The URL itself lives in Vault.
create table leyra_private.registration_discord_config (
  singleton boolean primary key default true check (singleton),
  secret_id uuid,
  enabled_at timestamptz,
  check ((secret_id is null) = (enabled_at is null))
);
insert into leyra_private.registration_discord_config default values;
create table leyra_private.registration_discord_claims (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table leyra_private.registration_discord_config enable row level security;
alter table leyra_private.registration_discord_claims enable row level security;
revoke all on leyra_private.registration_discord_config, leyra_private.registration_discord_claims from public, anon, authenticated;

create function public.leyra_admin_registration_webhook(p_user uuid, p_session uuid, p_operation text, p_url text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  secret uuid;
  clean_url text;
begin
  if leyra_private.admin_role(p_user,p_session) is distinct from 'Owner' then
    return pg_catalog.jsonb_build_object('error','forbidden');
  end if;
  if p_operation = 'webhook-read' then
    return pg_catalog.jsonb_build_object('configured',
      exists(select 1 from leyra_private.registration_discord_config where singleton and secret_id is not null));
  end if;
  if p_operation is distinct from 'webhook-save' or p_url is null or pg_catalog.length(p_url) > 280 then
    return pg_catalog.jsonb_build_object('error','invalid_request');
  end if;
  clean_url := pg_catalog.btrim(p_url);
  if clean_url <> '' and clean_url !~* '^https://discord[.]com/api/webhooks/[0-9]{15,22}/[A-Za-z0-9_-]{20,200}$' then
    return pg_catalog.jsonb_build_object('error','invalid_request');
  end if;
  if clean_url <> '' then
    clean_url := 'https://discord.com/api/webhooks/' || pg_catalog.substr(clean_url, 34);
  end if;
  select secret_id into strict secret from leyra_private.registration_discord_config where singleton for update;
  if clean_url = '' then
    update leyra_private.registration_discord_config set secret_id=null, enabled_at=null where singleton;
    if secret is not null then delete from vault.secrets where id=secret; end if;
  elsif secret is null then
    update leyra_private.registration_discord_config set secret_id=vault.create_secret(clean_url), enabled_at=pg_catalog.clock_timestamp() where singleton;
  else
    perform vault.update_secret(secret,clean_url);
    update leyra_private.registration_discord_config set enabled_at=pg_catalog.clock_timestamp() where singleton;
  end if;
  insert into leyra_private.admin_audit(actor,action,target,reason,previous,next)
    values(p_user,'discord-registration-webhook','site','Change the Discord registration webhook',
      pg_catalog.jsonb_build_object('configured',secret is not null),
      pg_catalog.jsonb_build_object('configured',clean_url <> ''));
  return pg_catalog.jsonb_build_object('configured',clean_url <> '');
end;
$$;

-- The Edge Function calls this only after checking a genuine live session.
-- No auth triggers, no historical backfill, and a single atomic claim per Leyra account.
create function public.leyra_claim_registration_webhook(p_user uuid, p_session uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  settings leyra_private.registration_discord_config%rowtype;
  destination text;
  discord_id text;
  discord_name text;
begin
  if leyra_private.session_created(p_user,p_session) is null then return null; end if;
  select * into settings from leyra_private.registration_discord_config where singleton for share;
  if settings.secret_id is null then return null; end if;
  select i.provider_id, coalesce(
      nullif(pg_catalog.btrim(i.identity_data#>>'{custom_claims,global_name}'),''),
      nullif(pg_catalog.btrim(i.identity_data->>'name'),''),
      nullif(pg_catalog.btrim(i.identity_data->>'full_name'),''))
    into discord_id, discord_name
    from auth.users u join auth.identities i on i.user_id=u.id and i.provider='discord'
    where u.id=p_user and u.deleted_at is null
      and u.created_at >= settings.enabled_at and u.created_at >= pg_catalog.now() - interval '24 hours'
      and u.raw_app_meta_data->>'provider'='discord'
      and i.provider_id ~ '^[0-9]{15,22}$'
    order by i.created_at asc limit 1;
  if discord_id is null then return null; end if;
  select decrypted_secret into destination from vault.decrypted_secrets where id=settings.secret_id;
  if destination is null then return null; end if;
  insert into leyra_private.registration_discord_claims(user_id) values(p_user) on conflict do nothing;
  if not found then return null; end if;
  return pg_catalog.jsonb_build_object('url',destination,'discordId',discord_id,'discordName',discord_name);
end;
$$;

revoke all on function public.leyra_admin_registration_webhook(uuid,uuid,text,text),
  public.leyra_claim_registration_webhook(uuid,uuid) from public, anon, authenticated;
grant execute on function public.leyra_admin_registration_webhook(uuid,uuid,text,text),
  public.leyra_claim_registration_webhook(uuid,uuid) to service_role;

commit;
