-- Internal public-ranked row projection for the API, which computes Build Card CV.
-- Service-only RPC: the Edge Function must not forward artifacts or the raw score.
CREATE OR REPLACE FUNCTION public.public_rankings(p_operation text, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
      'total', (select count(*) from ranking_scores s join ranking_build_source src on src.id=s.build_id and src.character=v_row.character and src.source_revision=s.source_revision where s.ranking_slug = v_row.slug and s.profile_version=v_row.version),
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object('id', b.build_id, 'score', b.score, 'cv', b.cv, 'display', b.display, 'artifacts', b.artifacts) order by b.score desc, b.cv desc, b.submitted_at nulls last, b.build_id)
        from (
          select s.build_id, s.score, s.cv, src.submitted_at, src.display, src.artifacts
          from ranking_scores s join ranking_build_source src on src.id = s.build_id and src.character=v_row.character and src.source_revision=s.source_revision
          where s.ranking_slug = v_row.slug and s.profile_version=v_row.version
          order by s.score desc, s.cv desc, src.submitted_at nulls last, s.build_id
          offset v_offset limit v_limit) b), '[]'::jsonb));
  end if;
  return jsonb_build_object('error', 'invalid_request');
end;
$function$;
