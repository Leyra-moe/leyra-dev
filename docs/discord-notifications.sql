-- Discord message when a new report or support ticket arrives.
-- Run in the Supabase SQL editor after these two steps:
--   1. Discord: channel settings › Integrations › Webhooks › New Webhook › Copy Webhook URL.
--   2. Supabase: Project Settings › Vault › Add new secret, name it discord_staff_webhook and paste the URL.
--      (The URL stays in the Vault; never put it in this file or in the website.)
-- Replace leyra_reports and leyra_support_tickets below if your tables are named differently.
-- The message contains only the category and a link to the Console, no user content.

create extension if not exists pg_net;

create or replace function public.notify_staff_discord()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_url text;
  v_kind text := case when tg_table_name like '%report%' then 'report' else 'support ticket' end;
  v_section text := case when tg_table_name like '%report%' then 'reports' else 'support' end;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'discord_staff_webhook' limit 1;
  if v_url is null then return new; end if;
  perform net.http_post(
    url := v_url,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object(
      'username', 'Leyra Console',
      'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb),
      'content', format('New %s · %s · https://leyra-moe.github.io/leyra-dev/admin/%s',
        v_kind, coalesce(to_jsonb(new)->>'category', 'Other'), v_section)));
  return new;
exception when others then
  return new; -- A failed notification never blocks the report or ticket.
end;
$$;

revoke all on function public.notify_staff_discord() from public, anon, authenticated;

drop trigger if exists notify_staff_discord on public.leyra_reports;
create trigger notify_staff_discord after insert on public.leyra_reports
  for each row execute function public.notify_staff_discord();

drop trigger if exists notify_staff_discord on public.leyra_support_tickets;
create trigger notify_staff_discord after insert on public.leyra_support_tickets
  for each row execute function public.notify_staff_discord();
