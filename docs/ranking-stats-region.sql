-- Leaderboard rows: equipped sets, server badge and character stats for every current public build.
-- Run once in the Dev Supabase SQL editor. The public board reads display live from this view,
-- so no recalculation is needed afterwards.
--   region: the profile's region key (europe, america, asia, tw-hk-mo, china, …), else derived from the UID.
--   stats:  the build's character stats as saved by the UID import, e.g. [["Max HP", 37716], ["CRIT Rate", "76.3%"], …].
CREATE OR REPLACE VIEW public.ranking_build_source AS
 SELECT b.id,
    c."character",
    p.display_name AS player_name,
    b.updated_at AS submitted_at,
    b.payload -> 'artifacts'::text AS artifacts,
    jsonb_build_object('playerId', p.id, 'playerName', p.display_name, 'playerAvatar', p.avatar, 'characterId', b.character_id, 'characterName', c."character", 'characterArtwork', b.payload -> 'artwork'::text, 'constellations', b.payload -> 'constellations'::text, 'weaponId', b.payload #> '{weapon,itemId}'::text[], 'weaponName', b.payload #> '{weapon,name}'::text[], 'weaponIcon', b.payload #> '{weapon,icon}'::text[], 'weaponLevel', b.payload #> '{weapon,level}'::text[], 'weaponRefinement', b.payload #> '{weapon,refinement}'::text[], 'weaponPromote', b.payload #> '{weapon,promote}'::text[], 'artifactSets', (
      SELECT coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', equipped.set_id::integer,
        'pieces', CASE WHEN equipped.piece_count >= 4 THEN 4 ELSE 2 END,
        'icon', 'https://enka.network/ui/UI_RelicIcon_' || equipped.set_id || '_4.png',
        'name', (
          SELECT saved.value->>'name'
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(b.payload->'artifactSets') = 'array'
            THEN b.payload->'artifactSets' ELSE '[]'::jsonb END) saved
          WHERE saved.value->>'id' = equipped.set_id LIMIT 1
        )
      )) ORDER BY equipped.piece_count DESC, equipped.set_id),'[]'::jsonb)
      FROM (
        SELECT piece.value->>'setId' AS set_id, count(*) AS piece_count
        FROM jsonb_each(CASE WHEN jsonb_typeof(b.payload->'artifacts') = 'object'
          THEN b.payload->'artifacts' ELSE '{}'::jsonb END) piece
        WHERE piece.key IN ('Flower','Plume','Sands','Goblet','Circlet') AND piece.value->>'setId' ~ '^[1-9][0-9]{4}$'
        GROUP BY 1 HAVING count(*) >= 2
      ) equipped
    ), 'setBonuses', b.payload -> 'setBonuses'::text,
    'region', coalesce(nullif(to_jsonb(p) ->> 'region', ''), CASE left(to_jsonb(p) ->> 'uid', greatest(length(to_jsonb(p) ->> 'uid') - 8, 0))
        WHEN '6' THEN 'america' WHEN '7' THEN 'europe' WHEN '8' THEN 'asia' WHEN '18' THEN 'asia' WHEN '9' THEN 'tw-hk-mo'
        WHEN '1' THEN 'china' WHEN '2' THEN 'china' WHEN '3' THEN 'china' WHEN '5' THEN 'china-bilibili' END),
    'stats', CASE WHEN jsonb_typeof(b.payload -> 'stats') IN ('array', 'object') THEN b.payload -> 'stats' END) AS display,
    md5('scoring-v2.0:'::text || ((b.payload -> 'artifacts'::text)::text)) AS source_revision,
    b.player_id
   FROM leyra_builds b
     JOIN leyra_profiles p ON p.id = b.player_id
     CROSS JOIN LATERAL ( SELECT
                CASE
                    WHEN b.character_id = 'c-10000047'::text THEN 'Kaedehara Kazuha'::text
                    WHEN b.character_id = 'c-10000073'::text THEN 'Nahida'::text
                    WHEN b.character_id ~ '^c-1000000[57](-[0-9]+)?$'::text AND (b.payload ->> 'element'::text) = 'Cryo'::text THEN 'Cryo Traveler'::text
                    ELSE btrim(b.payload ->> 'name'::text)
                END AS "character") c
  WHERE b.is_current AND b.total_cv IS NOT NULL AND jsonb_typeof(b.payload -> 'artifacts'::text) = 'object'::text AND c."character" <> ''::text AND NOT (EXISTS ( SELECT
           FROM leyra_opt_outs o
          WHERE o.profile_id = p.id));
