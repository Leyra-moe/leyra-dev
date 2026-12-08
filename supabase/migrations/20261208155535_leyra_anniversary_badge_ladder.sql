-- These five preset badges are a single ladder. Other decorative badges stay independent.
set local lock_timeout = '4s';
alter table leyra_private.profile_badge_catalogue
  add column anniversary_series boolean not null default false,
  add constraint profile_badge_anniversary_tiers check (
    not anniversary_series or (min_years is not null and min_years between 1 and 5)
  );
create unique index profile_badge_anniversary_year
  on leyra_private.profile_badge_catalogue(min_years) where anniversary_series;

-- Reuse the pre-existing one-year badge if this environment has the original preset.
update leyra_private.profile_badge_catalogue
  set label='1 Year', anniversary_series=true
  where lower(label)='anniversary' and min_years=1 and tone='purple' and icon='star'
    and not exists(select from leyra_private.profile_badge_catalogue where lower(label)='1 year');

insert into leyra_private.profile_badge_catalogue(label,tone,icon,min_years,anniversary_series) values
  ('1 Year', 'purple', 'star', 1, true),
  ('2 Years', 'blue', 'star', 2, true),
  ('3 Years', 'green', 'spark', 3, true),
  ('4 Years', 'purple', 'trophy', 4, true),
  ('5 Years', 'gold', 'trophy', 5, true)
on conflict (lower(label)) do nothing;

do $migration$
declare
  definition text := pg_get_functiondef('public.leyra_user_profile(text,uuid,uuid)'::regprocedure);
  anchor constant text := $anchor$or (b.min_years is not null and ((a.created_at at time zone 'UTC') + make_interval(years => b.min_years)) <= (statement_timestamp() at time zone 'UTC'))$anchor$;
  addition constant text := $part$or (b.min_years is not null
        and ((a.created_at at time zone 'UTC') + make_interval(years => b.min_years)) <= (statement_timestamp() at time zone 'UTC')
        and (not b.anniversary_series or not exists(
          select 1 from leyra_private.profile_badge_catalogue later
          where later.anniversary_series and later.min_years > b.min_years
            and ((a.created_at at time zone 'UTC') + make_interval(years => later.min_years)) <= (statement_timestamp() at time zone 'UTC')
        )))$part$;
begin
  if (select count(*) from leyra_private.profile_badge_catalogue where anniversary_series) <> 5 then
    raise exception 'An anniversary badge name is already in use; no changes were made';
  end if;
  if (length(definition)-length(replace(definition,anchor,''))) <> length(anchor) then
    raise exception 'Review the profile badge lookup before enabling the anniversary ladder';
  end if;
  execute replace(definition,anchor,addition);
end
$migration$;
