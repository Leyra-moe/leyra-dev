-- Existing profiles retain their visibility. Only new rows use the neutral public default.
do $migration$
declare
  definition text := pg_get_functiondef('public.leyra_user_initialize(uuid,uuid,text)'::regprocedure);
  start_declare integer := strpos(definition,E'\ndeclare\n');
  start_begin integer := strpos(definition,E'\nbegin\n');
  start_public integer := strpos(definition,'  select coalesce(created_at >= timestamptz ');
  start_loop integer := strpos(definition,'    loop');
  end_public integer := strpos(definition,E'  end if;\n  select coalesce(nullif(raw_user_meta_data');
  end_body integer := strpos(definition,E'\nend;\n$function$');
begin
  if start_declare < 1 or start_begin <= start_declare or start_public <= start_begin or start_loop <= start_public or end_public <= start_loop or end_body <= end_public
     or position($anchor$values(p_user,candidate,'Leyra member',null,true,false,false)$anchor$ in definition) = 0
     or position($anchor$values(p_user,candidate,label,p_avatar,false,false,false)$anchor$ in definition) = 0 then
    raise exception 'Review profile initializer before applying public-only initialization';
  end if;
  definition := substring(definition from 1 for start_declare - 1)
    || E'\ndeclare\n  candidate text;'
    || substring(definition from start_begin for start_public - start_begin)
    || substring(definition from start_loop for end_public - start_loop)
    || substring(definition from end_body);
  execute definition;
end
$migration$;
