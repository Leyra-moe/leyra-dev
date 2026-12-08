-- Players may request UID removal; only the separate administrative path can perform it.
do $migration$
declare
  definition text := pg_get_functiondef('public.leyra_account_change(uuid,uuid,text,text,text,text,boolean)'::regprocedure);
  prior constant text := $prior$  elsif p_action = 'remove' then
    perform public.leyra_approve_removal(p_id);$prior$;
  replacement constant text := $replacement$  elsif p_action = 'remove' then
    return 'showcase_removal_request_required';$replacement$;
begin
  if position(prior in definition)=0 then
    raise exception 'Review account removal operations before disabling automatic UID deletion';
  end if;
  execute replace(definition,prior,replacement);
end
$migration$;
