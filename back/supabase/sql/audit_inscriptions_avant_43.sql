-- ===========================================================================
-- Apercu de la migration 43. NE MODIFIE RIEN.
-- ===========================================================================
-- Une ligne par joueur et par evenement, avec ce que la migration en fera :
--
--   INSCRIT            joue la derniere serie composee, sera inscrit
--   GARDE              s'est inscrit depuis cette serie, reste inscrit
--   RETIRE DE LA LISTE ancienne ligne sans serie, il ne joue pas la derniere
--
-- A relire avant de lancer la 43. Ses series passees ne bougent pas.
-- ===========================================================================

WITH derniere_serie AS (
    SELECT DISTINCT ON (r.event_id) r.event_id, r.id AS round_id, r.round_number, r.created_at
      FROM public.event_rounds r
     WHERE EXISTS (SELECT 1 FROM public.event_players ep WHERE ep.round_id = r.id)
        OR EXISTS (SELECT 1 FROM public.groups g
                     JOIN public.group_players gp ON gp.group_id = g.id
                    WHERE g.round_id = r.id)
     ORDER BY r.event_id, r.round_number DESC
), joueurs AS (
    SELECT d.event_id, ep.profile_id
      FROM derniere_serie d JOIN public.event_players ep ON ep.round_id = d.round_id
    UNION
    SELECT d.event_id, gp.profile_id
      FROM derniere_serie d
      JOIN public.groups g         ON g.round_id = d.round_id
      JOIN public.group_players gp ON gp.group_id = g.id
     WHERE NOT EXISTS (SELECT 1 FROM public.event_players ep WHERE ep.round_id = d.round_id)
), sans_serie AS (
    SELECT ep.event_id, ep.profile_id, ep.registered_at
      FROM public.event_players ep WHERE ep.round_id IS NULL
)
SELECT e.event_name                         AS evenement,
       d.round_number                       AS derniere_serie,
       CASE
         WHEN j.profile_id IS NOT NULL THEN 'INSCRIT'
         WHEN d.event_id IS NULL
           OR coalesce(s.registered_at, '-infinity') > coalesce(d.created_at, 'infinity') THEN 'GARDE'
         ELSE 'RETIRE DE LA LISTE'
       END                                  AS sort,
       p.last_name                          AS nom,
       p.first_name                         AS prenom,
       s.registered_at::date                AS ligne_du
  FROM joueurs j
  FULL JOIN sans_serie s ON s.event_id = j.event_id AND s.profile_id = j.profile_id
  JOIN public.events e          ON e.id = coalesce(j.event_id, s.event_id)
  JOIN public.profiles p        ON p.id = coalesce(j.profile_id, s.profile_id)
  LEFT JOIN derniere_serie d    ON d.event_id = e.id
 ORDER BY e.event_name, 3 DESC, p.last_name, p.first_name;
